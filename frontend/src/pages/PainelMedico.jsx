import { useEffect, useState } from 'react';
import { FaCalendarAlt } from 'react-icons/fa';
import api, { mensagemDeErro } from '../api';
import Cabecalho from '../components/Cabecalho.jsx';
import Aviso from '../components/Aviso.jsx';
import { formatarDataHora, NOMES_STATUS } from '../formatar';

// RF09: o médico vê a própria agenda e registra o atendimento das suas consultas
export default function PainelMedico() {
  const [consultas, setConsultas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [observacoes, setObservacoes] = useState({}); // texto digitado por consulta
  const [avisos, setAvisos] = useState({}); // aviso por consulta
  const [avisoGeral, setAvisoGeral] = useState(null);

  async function carregarAgenda() {
    const { data } = await api.get('/consultas/medico'); // o id do médico vem do token
    setConsultas(data.consultas);
  }

  // RNF04: a agenda é carregada com useEffect na montagem
  useEffect(() => {
    api.get('/consultas/medico')
      .then(({ data }) => setConsultas(data.consultas))
      .catch((erro) => setAvisoGeral({ tipo: 'erro', texto: mensagemDeErro(erro) }))
      .finally(() => setCarregando(false));
  }, []);

  async function registrarAtendimento(evento, id) {
    evento.preventDefault();
    setAvisos({ ...avisos, [id]: null });
    try {
      await api.patch(`/consultas/${id}/atendimento`, { observacoes: observacoes[id] || '' });
      setAvisoGeral({ tipo: 'sucesso', texto: 'Atendimento registrado com sucesso.' });
      await carregarAgenda();
    } catch (erro) {
      setAvisos({ ...avisos, [id]: { tipo: 'erro', texto: mensagemDeErro(erro) } });
    }
  }

  return (
    <>
      <Cabecalho titulo="Painel do médico" />
      <main className="painel">
        <section className="cartao">
          <h2><FaCalendarAlt aria-hidden="true" /> Minha agenda</h2>
          <Aviso aviso={avisoGeral} />
          {carregando ? (
            <p className="vazio">Carregando...</p>
          ) : consultas.length === 0 ? (
            <p className="vazio">Você não tem consultas.</p>
          ) : (
            <ul className="lista-consultas">
              {consultas.map((c) => (
                <li key={c.id} className="item-consulta">
                  <div className="item-cabecalho">
                    <strong>{formatarDataHora(c.data_hora)}</strong>
                    <span>{c.paciente_nome}</span>
                    <span className={`etiqueta etiqueta-${c.status}`}>{NOMES_STATUS[c.status]}</span>
                  </div>

                  {c.status === 'agendada' ? (
                    <form className="formulario-atendimento" onSubmit={(e) => registrarAtendimento(e, c.id)}>
                      <label>
                        Observações / diagnóstico
                        <textarea
                          rows={2}
                          value={observacoes[c.id] || ''}
                          onChange={(e) => setObservacoes({ ...observacoes, [c.id]: e.target.value })}
                          placeholder="Descreva o atendimento"
                        />
                      </label>
                      <button type="submit" className="botao-primario">Registrar atendimento</button>
                      <Aviso aviso={avisos[c.id]} />
                    </form>
                  ) : (
                    c.observacoes && <p className="observacoes">{c.observacoes}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
