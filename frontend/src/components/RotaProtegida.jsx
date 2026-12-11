import { Navigate } from 'react-router-dom';
import { obterToken, obterUsuario, painelDoPerfil } from '../sessao';

/**
 * Só deixa abrir a tela quem está logado e tem o perfil certo.
 * Sem login → tela de login. Perfil errado → o próprio painel.
 * (A proteção de verdade é o middleware da API; isto só organiza a navegação.)
 */
export default function RotaProtegida({ perfil, children }) {
  const usuario = obterUsuario();
  if (!obterToken() || !usuario) {
    return <Navigate to="/login" replace />;
  }
  if (usuario.perfil !== perfil) {
    return <Navigate to={painelDoPerfil(usuario.perfil)} replace />;
  }
  return children;
}
