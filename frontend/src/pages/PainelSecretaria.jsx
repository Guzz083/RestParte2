import { useEffect, useState } from 'react';
import { FaCalendarPlus, FaUserPlus, FaListUl } from 'react-icons/fa';
import api, { mensagemDeErro } from '../api';
import Cabecalho from '../components/Cabecalho.jsx';
import Aviso from '../components/Aviso.jsx';
import { formatarDataHora, NOMES_STATUS, paraApi, paraInput } from '../formatar';

const PACIENTE_VAZIO = { nome: '', email: '', senha: '', cpf: '', telefone: '' };
const AGENDAMENTO_VAZIO = { paciente_id: '', medico_id: '', data_hora: '' };

// RF08: a secretária cadastra pacientes e agenda, remarca e cancela consultas
export default function PainelSecretaria() {
  const [consultas, setConsultas] = useState([]);
  const [pacientes, setPacientes] = useState([]);
  const [medicos, setMedicos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  const [novoPaciente, setNovoPaciente] = useState(PACIENTE_VAZIO);
  const [agendamento, setAgendamento] = useState(AGENDAMENTO_VAZIO);
  const [avisoPaciente, setAvisoPaciente] = useState(null);
  const [avisoAgenda, setAvisoAgenda] = useState(null);
  const [avisoLista, setAvisoLista] = useState(null);

  // Remarcação/cancelamento em andamento: { id, acao: 'remarcar' | 'cancelar', data_hora }
  const [edicao, setEdicao] = useState(null);

  async function carregarConsultas() {
    const { data } = await api.get('/consultas');
    setConsultas(data.consultas);
  }

  async function carregarPacientes() {
    const { data } = await api.get('/usuarios', { params: { perfil: 'paciente' } });
    setPacientes(data.usuarios);
  }

  // RNF04: os dados da tela são carregados com useEffect na montagem
  useEffect(() => {
    async function carregarTudo() {
      try {
        const [resConsultas, resPacientes, resMedicos] = await Promise.all([
          api.get('/consultas'),
          api.get('/usuarios', { params: { perfil: 'paciente' } }),
          api.get('/usuarios', { params: { perfil: 'medico' } }),
        ]);
        setConsultas(resConsultas.data.consultas);
        setPacientes(resPacientes.data.usuarios);
        setMedicos(resMedicos.data.usuarios);
      } catch (erro) {
        setAvisoLista({ tipo: 'erro', texto: mensagemDeErro(erro) });
      } finally {
        setCarregando(false);
      }
    }
    carregarTudo();
  }, []);

  async function cadastrarPaciente(evento) {
    evento.preventDefault();
    setAvisoPaciente(null);
    try {
      const { data } = await api.post('/auth/register', { ...novoPaciente, perfil: 'paciente' });
      setAvisoPaciente({ tipo: 'sucesso', texto: `${data.usuario.nome} foi cadastrado(a) como paciente.` });
      setNovoPaciente(PACIENTE_VAZIO);
      await carregarPacientes();
    } catch (erro) {
      setAvisoPaciente({ tipo: 'erro', texto: mensagemDeErro(erro) });
    }
  }

  async function agendarConsulta(evento) {
    evento.preventDefault();
    setAvisoAgenda(null);
    try {
      await api.post('/consultas', {
        paciente_id: Number(agendamento.paciente_id),
        medico_id: Number(agendamento.medico_id),
        data_hora: paraApi(agendamento.data_hora),
      });
      setAvisoAgenda({ tipo: 'sucesso', texto: 'Consulta agendada com sucesso.' });
      setAgendamento(AGENDAMENTO_VAZIO);
      await carregarConsultas();
    } catch (erro) {
      setAvisoAgenda({ tipo: 'erro', texto: mensagemDeErro(erro) });
    }
  }

  async function salvarRemarcacao(id) {
    setAvisoLista(null);
    try {
      await api.patch(`/consultas/${id}`, { data_hora: paraApi(edicao.data_hora) });
      setAvisoLista({ tipo: 'sucesso', texto: 'Consulta remarcada com sucesso.' });
      setEdicao(null);
      await carregarConsultas();
    } catch (erro) {
      setAvisoLista({ tipo: 'erro', texto: mensagemDeErro(erro) });
    }
  }

  async function confirmarCancelamento(id) {
    setAvisoLista(null);
    try {
      await api.patch(`/consultas/${id}`, { status: 'cancelada' });
      setAvisoLista({ tipo: 'sucesso', texto: 'Consulta cancelada com sucesso.' });
      setEdicao(null);
      await carregarConsultas();
    } catch (erro) {
      setAvisoLista({ tipo: 'erro', texto: mensagemDeErro(erro) });
    }
  }

  const alterarPaciente = (campo) => (e) => setNovoPaciente({ ...novoPaciente, [campo]: e.target.value });
  const alterarAgendamento = (campo) => (e) => setAgendamento({ ...agendamento, [campo]: e.target.value });

  return (
    <>
      <Cabecalho titulo="Painel da secretária" />
      <main className="painel">
        <div className="grade-formularios">
          <section className="cartao">
            <h2><FaUserPlus aria-hidden="true" /> Cadastrar paciente</h2>
            <form onSubmit={cadastrarPaciente} className="formulario">
              <label>Nome<input value={novoPaciente.nome} onChange={alterarPaciente('nome')} required /></label>
              <label>E-mail<input type="email" value={novoPaciente.email} onChange={alterarPaciente('email')} required /></label>
              <label>Senha (mínimo 6 caracteres)<input type="password" value={novoPaciente.senha} onChange={alterarPaciente('senha')} required /></label>
              <div className="linha-dupla">
                <label>CPF (opcional)<input value={novoPaciente.cpf} onChange={alterarPaciente('cpf')} placeholder="Só números" /></label>
                <label>Telefone (opcional)<input value={novoPaciente.telefone} onChange={alterarPaciente('telefone')} /></label>
              </div>
              <button type="submit" className="botao-primario">Cadastrar paciente</button>
              <Aviso aviso={avisoPaciente} />
            </form>
          </section>

          <section className="cartao">
            <h2><FaCalendarPlus aria-hidden="true" /> Agendar consulta</h2>
            <form onSubmit={agendarConsulta} className="formulario">
              <label>
                Paciente
                <select value={agendamento.paciente_id} onChange={alterarAgendamento('paciente_id')} required>
                  <option value="">Selecione o paciente</option>
                  {pacientes.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
                </select>
              </label>
              <label>
                Médico
                <select value={agendamento.medico_id} onChange={alterarAgendamento('medico_id')} required>
                  <option value="">Selecione o médico</option>
                  {medicos.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nome}{m.especialidade ? ` (${m.especialidade})` : ''}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Data e hora
                <input type="datetime-local" value={agendamento.data_hora} onChange={alterarAgendamento('data_hora')} required />
              </label>
              <button type="submit" className="botao-primario">Agendar consulta</button>
              <Aviso aviso={avisoAgenda} />
            </form>
          </section>
        </div>

        <section className="cartao">
          <h2><FaListUl aria-hidden="true" /> Todas as consultas</h2>
          <Aviso aviso={avisoLista} />
          {carregando ? (
            <p className="vazio">Carregando...</p>
          ) : consultas.length === 0 ? (
            <p className="vazio">Nenhuma consulta cadastrada.</p>
          ) : (
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr><th>Data e hora</th><th>Paciente</th><th>Médico</th><th>Situação</th><th>Ações</th></tr>
                </thead>
                <tbody>
                  {consultas.map((c) => (
                    <tr key={c.id}>
                      <td>{formatarDataHora(c.data_hora)}</td>
                      <td>{c.paciente_nome}</td>
                      <td>{c.medico_nome}</td>
                      <td><span className={`etiqueta etiqueta-${c.status}`}>{NOMES_STATUS[c.status]}</span></td>
                      <td>
                        <div className="acoes">
                        {c.status !== 'agendada' ? (
                          <span className="sem-acao">—</span>
                        ) : edicao?.id === c.id && edicao.acao === 'remarcar' ? (
                          <>
                            <input
                              type="datetime-local"
                              aria-label="Nova data e hora"
                              value={edicao.data_hora}
                              onChange={(e) => setEdicao({ ...edicao, data_hora: e.target.value })}
                            />
                            <button type="button" className="botao-primario botao-pequeno" onClick={() => salvarRemarcacao(c.id)}>Salvar</button>
                            <button type="button" className="botao-secundario botao-pequeno" onClick={() => setEdicao(null)}>Voltar</button>
                          </>
                        ) : edicao?.id === c.id && edicao.acao === 'cancelar' ? (
                          <>
                            <span>Cancelar esta consulta?</span>
                            <button type="button" className="botao-perigo botao-pequeno" onClick={() => confirmarCancelamento(c.id)}>Sim, cancelar</button>
                            <button type="button" className="botao-secundario botao-pequeno" onClick={() => setEdicao(null)}>Não</button>
                          </>
                        ) : (
                          <>
                            <button type="button" className="botao-secundario botao-pequeno" onClick={() => setEdicao({ id: c.id, acao: 'remarcar', data_hora: paraInput(c.data_hora) })}>Remarcar</button>
                            <button type="button" className="botao-perigo botao-pequeno" onClick={() => setEdicao({ id: c.id, acao: 'cancelar' })}>Cancelar</button>
                          </>
                        )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
