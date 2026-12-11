const express = require('express');
const Consulta = require('../models/Consulta');
const { auth, permitir } = require('../middleware/auth');
const { mensagemDuplicado } = require('../erros');

const router = express.Router();

// Todas as rotas deste arquivo exigem token (RN07); cada uma diz quais perfis aceita (RN08).
router.use(auth);

/** Consulta realizada ou cancelada não muda mais (mesma regra do módulo Java). */
function erroSeFinalizada(consulta) {
  if (consulta.status !== 'agendada') {
    return `Esta consulta já está ${consulta.status} e não pode mais ser alterada.`;
  }
  return null;
}

// ------------------------------------------------------------------ secretária

// RF02 — POST /api/consultas: a secretária agenda uma consulta
router.post('/', permitir('secretaria'), async (req, res) => {
  // RN02: perfis certos, data e hora futuras e horário livre do médico
  const { erro, dados } = await Consulta.validarNova(req.body);
  if (erro) return res.status(400).json({ erro });

  try {
    const consulta = await Consulta.criar(dados);
    return res.status(201).json({ mensagem: 'Consulta agendada com sucesso.', consulta });
  } catch (err) {
    // UNIQUE (medico_id, data_hora): segunda barreira, caso dois pedidos cheguem juntos
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ erro: mensagemDuplicado(err) });
    }
    throw err;
  }
});

// RF03 — GET /api/consultas: a secretária vê todas as consultas, com os nomes (JOIN)
// Filtros opcionais: ?medico_id=2  ?paciente_id=4  ?status=agendada
router.get('/', permitir('secretaria'), async (req, res) => {
  const { medico_id, paciente_id, status } = req.query;
  if ((medico_id && !Consulta.ehId(medico_id)) || (paciente_id && !Consulta.ehId(paciente_id))) {
    return res.status(400).json({ erro: 'medico_id e paciente_id devem ser números inteiros positivos.' });
  }
  if (status && !Consulta.STATUS.includes(status)) {
    return res.status(400).json({ erro: 'Status inválido. Use agendada, realizada ou cancelada.' });
  }
  const consultas = await Consulta.listar({ medicoId: medico_id, pacienteId: paciente_id, status });
  return res.status(200).json({ total: consultas.length, consultas });
});

// ---------------------------------------------------------- médico e paciente

// RF09 — GET /api/consultas/medico: a agenda do médico logado (o id vem do token)
router.get('/medico', permitir('medico'), async (req, res) => {
  const consultas = await Consulta.listar({ medicoId: req.usuario.id });
  return res.status(200).json({ total: consultas.length, consultas });
});

// RF10 / RN09 — GET /api/consultas/minhas: só as consultas do paciente logado (o id vem do token)
router.get('/minhas', permitir('paciente'), async (req, res) => {
  const consultas = await Consulta.listar({ pacienteId: req.usuario.id });
  return res.status(200).json({ total: consultas.length, consultas });
});

// RF09 / RN09 — PATCH /api/consultas/:id/atendimento: só o médico da consulta registra
router.patch('/:id/atendimento', permitir('medico'), async (req, res) => {
  const { id } = req.params;
  if (!Consulta.ehId(id)) {
    return res.status(400).json({ erro: 'O id da consulta deve ser um número inteiro positivo.' });
  }
  const observacoes = typeof req.body?.observacoes === 'string' ? req.body.observacoes.trim() : '';
  if (!observacoes) {
    return res.status(400).json({ erro: 'As observações são obrigatórias para registrar o atendimento.' });
  }

  const consulta = await Consulta.buscarPorId(id);
  if (!consulta) return res.status(404).json({ erro: 'Consulta não encontrada.' });

  // RN09: o médico só registra atendimento nas consultas em que ele é o médico
  if (consulta.medico_id !== req.usuario.id) {
    return res.status(403).json({ erro: 'Só o médico da consulta pode registrar o atendimento.' });
  }
  const finalizada = erroSeFinalizada(consulta);
  if (finalizada) return res.status(400).json({ erro: finalizada });

  const atualizada = await Consulta.atualizar(Number(id), { status: 'realizada', observacoes });
  return res.status(200).json({ mensagem: 'Atendimento registrado com sucesso.', consulta: atualizada });
});

// ------------------------------------------------------------------ secretária

// RF04 / RF08 — PATCH /api/consultas/:id: a secretária remarca (data_hora) ou cancela (status 'cancelada')
router.patch('/:id', permitir('secretaria'), async (req, res) => {
  const { id } = req.params;
  if (!Consulta.ehId(id)) {
    return res.status(400).json({ erro: 'O id da consulta deve ser um número inteiro positivo.' });
  }

  const { status, observacoes, data_hora } = req.body || {};
  if (status === undefined && data_hora === undefined) {
    return res.status(400).json({ erro: 'Informe data_hora para remarcar ou status "cancelada" para cancelar.' });
  }
  // Registrar atendimento (observações, situação "realizada") é só do médico (tabela 3.1)
  if (status === 'realizada' || observacoes !== undefined) {
    return res.status(403).json({ erro: 'Só o médico da consulta pode registrar o atendimento.' });
  }
  if (status !== undefined && status !== 'cancelada') {
    return res.status(400).json({ erro: 'Para cancelar, envie status "cancelada".' });
  }

  let dataHora;
  if (data_hora !== undefined) {
    dataHora = Consulta.normalizarDataHora(data_hora);
    if (!dataHora) {
      return res.status(400).json({ erro: 'data_hora inválida. Use o formato AAAA-MM-DD HH:MM:SS.' });
    }
    if (!Consulta.ehFutura(dataHora)) {
      return res.status(400).json({ erro: 'A consulta deve ser remarcada para uma data e hora futuras.' });
    }
  }

  const atual = await Consulta.buscarPorId(id);
  if (!atual) return res.status(404).json({ erro: 'Consulta não encontrada.' });

  const finalizada = erroSeFinalizada(atual);
  if (finalizada) return res.status(400).json({ erro: finalizada });

  // RN02: ao remarcar, o novo horário precisa estar livre para o mesmo médico
  if (dataHora && (await Consulta.existeConflito(atual.medico_id, dataHora, Number(id)))) {
    return res.status(400).json({ erro: 'O médico já tem uma consulta neste horário.' });
  }

  try {
    const consulta = await Consulta.atualizar(Number(id), { status, dataHora });
    const mensagem = status === 'cancelada' ? 'Consulta cancelada com sucesso.' : 'Consulta remarcada com sucesso.';
    return res.status(200).json({ mensagem, consulta });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ erro: mensagemDuplicado(err) });
    }
    throw err;
  }
});

module.exports = router;
