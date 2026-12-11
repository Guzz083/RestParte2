const pool = require('../db');
const Usuario = require('./Usuario');

const STATUS = ['agendada', 'realizada', 'cancelada'];
const REGEX_DATA_HORA = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/;

// RF03 — consulta com os nomes do paciente e do médico (JOIN com usuarios)
const SELECT_CONSULTA = `
  SELECT c.id,
         c.paciente_id, p.nome AS paciente_nome,
         c.medico_id,   m.nome AS medico_nome, m.especialidade AS medico_especialidade,
         c.data_hora, c.status, c.observacoes, c.criado_em, c.atualizado_em
    FROM consultas c
    JOIN usuarios p ON p.id = c.paciente_id
    JOIN usuarios m ON m.id = c.medico_id`;

const ehId = (v) => /^\d+$/.test(String(v)) && Number(v) > 0;

/** Aceita 'AAAA-MM-DD HH:MM[:SS]' (ou com T) e devolve 'AAAA-MM-DD HH:MM:SS', ou null se inválida. */
function normalizarDataHora(valor) {
  const m = REGEX_DATA_HORA.exec(String(valor || '').trim());
  if (!m) return null;
  const [, a, mes, d, h, min, s = '00'] = m;
  const data = new Date(+a, +mes - 1, +d, +h, +min, +s);
  const confere = data.getFullYear() === +a && data.getMonth() === +mes - 1 && data.getDate() === +d
    && +h < 24 && +min < 60 && +s < 60;
  return confere ? `${a}-${mes}-${d} ${h}:${min}:${s}` : null;
}

/** A data e hora (no formato 'AAAA-MM-DD HH:MM:SS') ainda não passou? */
function ehFutura(dataHora) {
  return new Date(dataHora.replace(' ', 'T')) > new Date();
}

async function listar({ medicoId, pacienteId, status } = {}) {
  const condicoes = [];
  const valores = [];
  if (medicoId)   { condicoes.push('c.medico_id = ?');   valores.push(medicoId); }
  if (pacienteId) { condicoes.push('c.paciente_id = ?'); valores.push(pacienteId); }
  if (status)     { condicoes.push('c.status = ?');      valores.push(status); }
  const where = condicoes.length ? ` WHERE ${condicoes.join(' AND ')}` : '';
  const [linhas] = await pool.execute(`${SELECT_CONSULTA}${where} ORDER BY c.data_hora`, valores);
  return linhas;
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute(`${SELECT_CONSULTA} WHERE c.id = ?`, [id]);
  return linhas[0] || null;
}

// RN02 — o mesmo médico não tem duas consultas no mesmo horário
async function existeConflito(medicoId, dataHora, ignorarId = 0) {
  const [linhas] = await pool.execute(
    'SELECT id FROM consultas WHERE medico_id = ? AND data_hora = ? AND id <> ?',
    [medicoId, dataHora, ignorarId]
  );
  return linhas.length > 0;
}

/**
 * RN02 — valida os dados de uma NOVA consulta antes do INSERT.
 * Devolve { erro, status } ou { dados }.
 */
async function validarNova(entrada = {}) {
  const { paciente_id, medico_id, data_hora, status = 'agendada', observacoes = null } = entrada;

  if (paciente_id == null || medico_id == null || !data_hora) {
    return { erro: 'Informe paciente_id, medico_id e data_hora.' };
  }
  if (!ehId(paciente_id) || !ehId(medico_id)) {
    return { erro: 'paciente_id e medico_id devem ser números inteiros positivos.' };
  }
  const dataHora = normalizarDataHora(data_hora);
  if (!dataHora) return { erro: 'data_hora inválida. Use o formato AAAA-MM-DD HH:MM:SS.' };
  if (!STATUS.includes(status)) {
    return { erro: 'Status inválido. Use agendada, realizada ou cancelada.' };
  }
  if (status !== 'agendada') {
    return { erro: 'Uma consulta nova sempre começa como agendada.' };
  }
  if (!ehFutura(dataHora)) {
    return { erro: 'A consulta deve ser agendada para uma data e hora futuras.' };
  }
  if (observacoes != null && typeof observacoes !== 'string') {
    return { erro: 'observacoes deve ser um texto.' };
  }

  const paciente = await Usuario.buscarPorId(paciente_id);
  if (!paciente || paciente.perfil !== 'paciente') {
    return { erro: 'paciente_id não corresponde a um usuário com perfil paciente.' };
  }
  const medico = await Usuario.buscarPorId(medico_id);
  if (!medico || medico.perfil !== 'medico') {
    return { erro: 'medico_id não corresponde a um usuário com perfil médico.' };
  }
  if (await existeConflito(medico_id, dataHora)) {
    return { erro: 'O médico já tem uma consulta neste horário.' };
  }

  return {
    dados: {
      pacienteId: Number(paciente_id), medicoId: Number(medico_id),
      dataHora, status, observacoes,
    },
  };
}

async function criar({ pacienteId, medicoId, dataHora, status, observacoes }) {
  const [resultado] = await pool.execute(
    `INSERT INTO consultas (paciente_id, medico_id, data_hora, status, observacoes)
     VALUES (?, ?, ?, ?, ?)`,
    [pacienteId, medicoId, dataHora, status, observacoes]
  );
  return buscarPorId(resultado.insertId);
}

/**
 * Altera situação, observações e/ou data_hora (remarcar ou cancelar; o atendimento usa a mesma função).
 * Só as colunas desta lista podem ser alteradas; os VALORES vão sempre como parâmetro.
 */
async function atualizar(id, campos) {
  const permitidos = { status: 'status', observacoes: 'observacoes', dataHora: 'data_hora' };
  const sets = [];
  const valores = [];
  for (const [chave, coluna] of Object.entries(permitidos)) {
    if (campos[chave] !== undefined) {
      sets.push(`${coluna} = ?`);
      valores.push(campos[chave]);
    }
  }
  if (sets.length) {
    await pool.execute(`UPDATE consultas SET ${sets.join(', ')} WHERE id = ?`, [...valores, id]);
  }
  return buscarPorId(id);
}

module.exports = {
  STATUS, ehId, normalizarDataHora, ehFutura,
  listar, buscarPorId, existeConflito, validarNova, criar, atualizar,
};
