import axios from 'axios';
import { limparSessao, obterToken } from './sessao';

// RNF03: o endereço da API vem do .env do frontend
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
});

// RN10: o token vai no cabeçalho Authorization de toda requisição
api.interceptors.request.use((config) => {
  const token = obterToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// RN10: se a API responder 401 (sem token, inválido ou expirado), volta ao login.
// O 401 do próprio login (senha errada) é tratado na tela de login.
api.interceptors.response.use(
  (resposta) => resposta,
  (erro) => {
    const ehLogin = erro.config?.url?.includes('/auth/login');
    if (erro.response?.status === 401 && !ehLogin) {
      limparSessao();
      window.location.href = '/login';
    }
    return Promise.reject(erro);
  },
);

/** Mensagem em português para mostrar na tela (RNF04). */
export function mensagemDeErro(erro) {
  if (!erro.response) {
    return 'Não foi possível falar com o servidor. Verifique se a API está rodando.';
  }
  return erro.response.data?.erro || 'Ocorreu um erro inesperado. Tente novamente.';
}

export default api;
