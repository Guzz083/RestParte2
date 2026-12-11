const pool = require('../db');

// Colunas devolvidas pela API: a senha (hash) NUNCA sai do backend.
const CAMPOS_PUBLICOS =
  'id, nome, email, perfil, crm, especialidade, cpf, telefone, criado_em, atualizado_em';

const PERFIS = ['medico', 'secretaria', 'paciente'];
const REGEX_EMAIL = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/;

// Confere os 11 dígitos e os dois dígitos verificadores do CPF
function cpfValido(cpf) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  for (let pos = 9; pos <= 10; pos++) {
    let soma = 0;
    for (let i = 0; i < pos; i++) soma += Number(cpf[i]) * (pos + 1 - i);
    if ((soma * 10) % 11 % 10 !== Number(cpf[pos])) return false;
  }
  return true;
}

/**
 * RN01 — valida e normaliza os dados ANTES do INSERT.
 * Devolve { erro } com a mensagem em português, ou { dados } prontos para gravar.
 */
function validar(entrada = {}) {
  const nome = typeof entrada.nome === 'string' ? entrada.nome.trim() : '';
  const email = typeof entrada.email === 'string' ? entrada.email.trim().toLowerCase() : '';
  const senha = typeof entrada.senha === 'string' ? entrada.senha : '';
  const perfil = entrada.perfil;

  if (!nome) return { erro: 'O nome é obrigatório.' };
  if (nome.length > 120) return { erro: 'O nome deve ter no máximo 120 caracteres.' };
  if (!email) return { erro: 'O e-mail é obrigatório.' };
  if (!REGEX_EMAIL.test(email) || email.length > 160) return { erro: 'E-mail inválido.' };
  if (senha.length < 6) return { erro: 'A senha deve ter no mínimo 6 caracteres.' };
  if (!PERFIS.includes(perfil)) {
    return { erro: 'Perfil inválido. Use medico, secretaria ou paciente.' };
  }

  // Campos próprios de cada perfil (opcionais; validados quando informados)
  const dados = { nome, email, senha, perfil, crm: null, especialidade: null, cpf: null, telefone: null };

  if (perfil === 'medico') {
    if (entrada.crm != null && String(entrada.crm).trim().length > 20) {
      return { erro: 'O CRM deve ter no máximo 20 caracteres.' };
    }
    if (entrada.especialidade != null && String(entrada.especialidade).length > 80) {
      return { erro: 'A especialidade deve ter no máximo 80 caracteres.' };
    }
    dados.crm = entrada.crm ? String(entrada.crm).trim() : null;
    dados.especialidade = entrada.especialidade ? String(entrada.especialidade).trim() : null;
  }

  if (perfil === 'paciente') {
    if (entrada.cpf) {
      const cpf = String(entrada.cpf).replace(/\D/g, '');
      if (!cpfValido(cpf)) return { erro: 'CPF inválido.' };
      dados.cpf = cpf;
    }
    if (entrada.telefone != null && String(entrada.telefone).length > 20) {
      return { erro: 'O telefone deve ter no máximo 20 caracteres.' };
    }
    dados.telefone = entrada.telefone ? String(entrada.telefone).trim() : null;
  }

  return { dados };
}

async function buscarPorId(id) {
  const [linhas] = await pool.execute(
    `SELECT ${CAMPOS_PUBLICOS} FROM usuarios WHERE id = ?`,
    [id]
  );
  return linhas[0] || null;
}

// Usada no login: é a única função que devolve o hash da senha (que nunca sai da API)
async function buscarPorEmail(email) {
  const [linhas] = await pool.execute(
    'SELECT * FROM usuarios WHERE email = ?',
    [String(email).trim().toLowerCase()]
  );
  return linhas[0] || null;
}

// Recebe os dados já validados e a senha já em hash
async function criar({ nome, email, senhaHash, perfil, crm, especialidade, cpf, telefone }) {
  const [resultado] = await pool.execute(
    `INSERT INTO usuarios (nome, email, senha, perfil, crm, especialidade, cpf, telefone)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [nome, email, senhaHash, perfil, crm, especialidade, cpf, telefone]
  );
  return buscarPorId(resultado.insertId);
}

// Lista os usuários de um perfil (sem a senha), em ordem de nome
async function listarPorPerfil(perfil) {
  const [linhas] = await pool.execute(
    `SELECT ${CAMPOS_PUBLICOS} FROM usuarios WHERE perfil = ? ORDER BY nome`,
    [perfil]
  );
  return linhas;
}

module.exports = { PERFIS, validar, buscarPorId, buscarPorEmail, listarPorPerfil, criar };
