import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { FaEnvelope, FaLock, FaUserCircle } from 'react-icons/fa';
import api, { mensagemDeErro } from './api';
import { obterToken, obterUsuario, painelDoPerfil, salvarSessao } from './sessao';
import './Login.css';

export default function Login() {
  // Inputs controlados com useState
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [lembrar, setLembrar] = useState(false);
  const [erro, setErro] = useState('');
  const [dica, setDica] = useState('');
  const [enviando, setEnviando] = useState(false);
  const navigate = useNavigate();

  // Quem já está logado vai direto para o próprio painel
  const usuarioLogado = obterUsuario();
  if (obterToken() && usuarioLogado) {
    return <Navigate to={painelDoPerfil(usuarioLogado.perfil)} replace />;
  }

  async function entrar(evento) {
    evento.preventDefault(); // envia sem recarregar a página
    setErro('');
    setDica('');
    setEnviando(true);
    try {
      const { data } = await api.post('/auth/login', { email, senha });
      salvarSessao(data.token, data.usuario, lembrar); // RN10
      navigate(painelDoPerfil(data.usuario.perfil), { replace: true }); // RF07
    } catch (falha) {
      setErro(mensagemDeErro(falha));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <main className="login-fundo">
      <form className="login-cartao" onSubmit={entrar} noValidate>
        <FaUserCircle className="login-avatar" aria-hidden="true" />
        <h1 className="login-titulo">Atendimento Médico</h1>

        <label className="login-campo">
          <FaEnvelope aria-hidden="true" />
          <input
            type="email"
            placeholder="E-mail"
            aria-label="E-mail"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </label>

        <label className="login-campo">
          <FaLock aria-hidden="true" />
          <input
            type="password"
            placeholder="Senha"
            aria-label="Senha"
            autoComplete="current-password"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </label>

        <div className="login-opcoes">
          <label className="login-lembrar">
            <input
              type="checkbox"
              checked={lembrar}
              onChange={(e) => setLembrar(e.target.checked)}
            />
            Remember me
          </label>
          <button
            type="button"
            className="login-link"
            onClick={() => setDica('Para redefinir a senha, procure a secretária da clínica.')}
          >
            Forgot Password?
          </button>
        </div>

        {erro && <p className="login-erro" role="alert">{erro}</p>}
        {dica && <p className="login-dica" role="status">{dica}</p>}

        <button type="submit" className="login-botao" disabled={enviando}>
          {enviando ? 'ENTRANDO...' : 'LOGIN'}
        </button>
      </form>
    </main>
  );
}
