require('dotenv').config();
const express = require('express');
const cors = require('cors');
const pool = require('./db');
const { mensagemDuplicado } = require('./erros');

const app = express();

// RNF03: CORS liberado apenas para o frontend (Vite)
app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/consultas', require('./routes/consultas'));
app.use('/api/usuarios', require('./routes/usuarios'));

// Rota inexistente → 404 em JSON
app.use((req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada.' });
});

// Tratamento central de erros: respostas em JSON e sem detalhes internos (RNF02)
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição.' });
  }
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(400).json({ erro: mensagemDuplicado(err) });
  }
  console.error(err); // o detalhe fica só no console do servidor
  return res.status(500).json({ erro: 'Erro interno no servidor.' });
});

const PORT = process.env.PORT || 5000;

// RN03: testa a conexão e só começa a ouvir depois que o MySQL responde
pool.query('SELECT 1')
  .then(() => {
    console.log('MySQL conectado');
    app.listen(PORT, () => console.log(`API na porta ${PORT}`));
  })
  .catch((err) => {
    console.error('Erro ao conectar ao MySQL:', err.message);
    process.exit(1);
  });
