import { useNavigate } from 'react-router-dom';
import { FaSignOutAlt, FaHospitalUser } from 'react-icons/fa';
import { limparSessao, obterUsuario } from '../sessao';

const NOMES_PERFIL = { secretaria: 'Secretária', medico: 'Médico', paciente: 'Paciente' };

export default function Cabecalho({ titulo }) {
  const navigate = useNavigate();
  const usuario = obterUsuario();

  // RF11: apaga o token e volta ao login
  function sair() {
    limparSessao();
    navigate('/login', { replace: true });
  }

  return (
    <header className="cabecalho">
      <div className="cabecalho-titulo">
        <FaHospitalUser aria-hidden="true" />
        <h1>{titulo}</h1>
      </div>
      <div className="cabecalho-usuario">
        <span>
          {usuario?.nome} <small>({NOMES_PERFIL[usuario?.perfil]})</small>
        </span>
        <button type="button" className="botao-sair" onClick={sair}>
          <FaSignOutAlt aria-hidden="true" /> Sair
        </button>
      </div>
    </header>
  );
}
