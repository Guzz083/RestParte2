// Traduz o erro ER_DUP_ENTRY do MySQL para uma mensagem em português,
// sem expor o SQL nem detalhes internos (RNF02).
function mensagemDuplicado(err) {
  const texto = String(err.sqlMessage || '');
  if (/email/i.test(texto)) return 'Já existe um usuário com este e-mail.';
  if (/cpf/i.test(texto)) return 'Já existe um usuário com este CPF.';
  if (/medico_id/i.test(texto)) return 'O médico já tem uma consulta neste horário.';
  return 'Registro duplicado.';
}

module.exports = { mensagemDuplicado };
