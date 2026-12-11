// Onde a sessão fica guardada (RN10):
//   "Remember me" marcado   → localStorage   (continua depois de fechar o navegador)
//   "Remember me" desmarcado → sessionStorage (some ao fechar a aba)

const CHAVE_TOKEN = 'token';
const CHAVE_USUARIO = 'usuario';

export function salvarSessao(token, usuario, lembrar) {
  limparSessao();
  const armazenamento = lembrar ? localStorage : sessionStorage;
  armazenamento.setItem(CHAVE_TOKEN, token);
  armazenamento.setItem(CHAVE_USUARIO, JSON.stringify(usuario));
}

export function obterToken() {
  return localStorage.getItem(CHAVE_TOKEN) || sessionStorage.getItem(CHAVE_TOKEN);
}

export function obterUsuario() {
  const texto = localStorage.getItem(CHAVE_USUARIO) || sessionStorage.getItem(CHAVE_USUARIO);
  try {
    return texto ? JSON.parse(texto) : null;
  } catch {
    return null;
  }
}

// RF11: ao sair, o token é apagado dos dois lugares
export function limparSessao() {
  [localStorage, sessionStorage].forEach((armazenamento) => {
    armazenamento.removeItem(CHAVE_TOKEN);
    armazenamento.removeItem(CHAVE_USUARIO);
  });
}

// Caminho do painel de cada perfil (RF07)
export function painelDoPerfil(perfil) {
  return { secretaria: '/secretaria', medico: '/medico', paciente: '/paciente' }[perfil] || '/login';
}
