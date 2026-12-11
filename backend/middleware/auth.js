const jwt = require('jsonwebtoken');

/**
 * RN07 — Autenticação.
 * Lê o cabeçalho "Authorization: Bearer <token>" e valida o token com jwt.verify.
 * Sem token, ou com token inválido ou expirado → 401.
 * Se o token for válido, guarda { id, perfil } em req.usuario para as rotas usarem.
 */
function auth(req, res, next) {
  const cabecalho = req.headers.authorization || '';
  const [tipo, token] = cabecalho.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ erro: 'Acesso negado: faça login para continuar.' });
  }

  try {
    const { id, perfil } = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id, perfil };
    return next();
  } catch (err) {
    const erro = err.name === 'TokenExpiredError'
      ? 'Sua sessão expirou: faça login novamente.'
      : 'Token inválido: faça login novamente.';
    return res.status(401).json({ erro });
  }
}

/**
 * RN08 — Autorização.
 * permitir('secretaria') ou permitir('medico', 'paciente')...
 * Usado sempre DEPOIS do auth. Perfil fora da lista → 403.
 */
function permitir(...perfis) {
  return (req, res, next) => {
    if (!req.usuario || !perfis.includes(req.usuario.perfil)) {
      return res.status(403).json({ erro: 'Você não tem permissão para esta ação.' });
    }
    return next();
  };
}

module.exports = { auth, permitir };
