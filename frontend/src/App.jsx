import { Navigate, Route, Routes } from 'react-router-dom';
import Login from './Login.jsx';
import RotaProtegida from './components/RotaProtegida.jsx';
import PainelSecretaria from './pages/PainelSecretaria.jsx';
import PainelMedico from './pages/PainelMedico.jsx';
import PainelPaciente from './pages/PainelPaciente.jsx';
import { obterToken, obterUsuario, painelDoPerfil } from './sessao';

// Quem abre "/" vai para o próprio painel, ou para o login se não estiver logado
function Inicio() {
  const usuario = obterUsuario();
  return <Navigate to={obterToken() && usuario ? painelDoPerfil(usuario.perfil) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/secretaria"
        element={<RotaProtegida perfil="secretaria"><PainelSecretaria /></RotaProtegida>}
      />
      <Route
        path="/medico"
        element={<RotaProtegida perfil="medico"><PainelMedico /></RotaProtegida>}
      />
      <Route
        path="/paciente"
        element={<RotaProtegida perfil="paciente"><PainelPaciente /></RotaProtegida>}
      />
      <Route path="*" element={<Inicio />} />
    </Routes>
  );
}
