const express = require('express');
const Usuario = require('../models/Usuario');
const { auth, permitir } = require('../middleware/auth');

const router = express.Router();

// GET /api/usuarios?perfil=medico  (ou paciente)
// Usada pela tela da secretária para escolher o paciente e o médico ao agendar.
router.get('/', auth, permitir('secretaria'), async (req, res) => {
  const { perfil } = req.query;
  if (!['medico', 'paciente'].includes(perfil)) {
    return res.status(400).json({ erro: 'Informe o perfil: medico ou paciente.' });
  }
  const usuarios = await Usuario.listarPorPerfil(perfil);
  return res.status(200).json({ total: usuarios.length, usuarios });
});

module.exports = router;
