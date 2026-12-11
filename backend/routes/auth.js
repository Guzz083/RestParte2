const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Usuario = require('../models/Usuario');
const { auth, permitir } = require('../middleware/auth');
const { mensagemDuplicado } = require('../erros');

const router = express.Router();

// RF05 — POST /api/auth/login: rota pública (a única sem token)
router.post('/login', async (req, res) => {
  const { email, senha } = req.body || {};
  if (typeof email !== 'string' || typeof senha !== 'string' || !email.trim() || !senha) {
    return res.status(400).json({ erro: 'Informe o e-mail e a senha.' });
  }

  // RN05: busca pelo e-mail e confere a senha com bcrypt.compare.
  // Mesma mensagem para e-mail inexistente e senha errada, para não revelar qual dos dois falhou.
  // O bcrypt.compare aceita os hashes $2a$ gerados pelo jBCrypt do módulo Java (RN04).
  const usuario = await Usuario.buscarPorEmail(email);
  const senhaConfere = usuario ? await bcrypt.compare(senha, usuario.senha) : false;
  if (!senhaConfere) {
    return res.status(401).json({ erro: 'E-mail ou senha inválidos' });
  }

  // RN06: o token carrega só o id e o perfil, e vale por 1 dia
  const token = jwt.sign(
    { id: usuario.id, perfil: usuario.perfil },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  // RN04: a senha e o hash nunca são devolvidos
  return res.status(200).json({
    mensagem: 'Login realizado com sucesso.',
    token,
    usuario: { id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil },
  });
});

// RF01 — POST /api/auth/register: a secretária cadastra pacientes (tabela 3.1).
// Os médicos e a primeira secretária vêm do dados.sql.
router.post('/register', auth, permitir('secretaria'), async (req, res) => {
  const perfil = req.body?.perfil;
  if (Usuario.PERFIS.includes(perfil) && perfil !== 'paciente') {
    return res.status(403).json({ erro: 'A secretária só pode cadastrar pacientes.' });
  }

  // RN01: valida antes do INSERT
  const { erro, dados } = Usuario.validar(req.body);
  if (erro) return res.status(400).json({ erro });

  // RN04: a senha vira hash bcrypt (custo 10) antes do INSERT.
  // O prefixo é padronizado em $2a$ (mesmo algoritmo), o formato que o jBCrypt
  // do módulo Java lê: quem é cadastrado pela API também entra pelo Java.
  const senhaHash = (await bcrypt.hash(dados.senha, 10)).replace(/^\$2b\$/, '$2a$');

  try {
    const usuario = await Usuario.criar({ ...dados, senhaHash });
    return res.status(201).json({ mensagem: 'Paciente cadastrado com sucesso.', usuario });
  } catch (err) {
    // RN01: e-mail (ou CPF) repetido → ER_DUP_ENTRY → 400
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ erro: mensagemDuplicado(err) });
    }
    throw err;
  }
});

module.exports = router;
