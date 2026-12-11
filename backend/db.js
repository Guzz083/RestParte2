const mysql = require('mysql2/promise');

// Pool de conexões com o MySQL, lendo as variáveis do .env
module.exports = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 10,
  dateStrings: true, // DATETIME volta como 'AAAA-MM-DD HH:MM:SS', sem conversão de fuso
});
