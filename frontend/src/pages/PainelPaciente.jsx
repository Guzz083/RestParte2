import { useEffect, useState } from 'react';
import { FaNotesMedical } from 'react-icons/fa';
import api, { mensagemDeErro } from '../api';
import Cabecalho from '../components/Cabecalho.jsx';
import Aviso from '../components/Aviso.jsx';
import { formatarDataHora, NOMES_STATUS } from '../formatar';

// RF10: o paciente vê a lista das próprias consultas
export default function PainelPaciente() {
  const [consultas, setConsultas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [aviso, setAviso] = useState(null);

  // RNF04: as consultas são carregadas com useEffect na montagem
  useEffect(() => {
    api.get('/consultas/minhas') // o id do paciente vem do token
      .then(({ data }) => setConsultas(data.consultas))
      .catch((erro) => setAviso({ tipo: 'erro', texto: mensagemDeErro(erro) }))
      .finally(() => setCarregando(false));
  }, []);

  return (
    <>
      <Cabecalho titulo="Minhas consultas" />
      <main className="painel">
        <section className="cartao">
          <h2><FaNotesMedical aria-hidden="true" /> Minhas consultas</h2>
          <Aviso aviso={aviso} />
          {carregando ? (
            <p className="vazio">Carregando...</p>
          ) : consultas.length === 0 ? (
            <p className="vazio">Você ainda não tem consultas.</p>
          ) : (
            <div className="tabela-rolagem">
              <table className="tabela">
                <thead>
                  <tr><th>Data e hora</th><th>Médico</th><th>Situação</th><th>Observações</th></tr>
                </thead>
                <tbody>
                  {consultas.map((c) => (
                    <tr key={c.id}>
                      <td>{formatarDataHora(c.data_hora)}</td>
                      <td>
                        {c.medico_nome}
                        {c.medico_especialidade && <small className="especialidade"> · {c.medico_especialidade}</small>}
                      </td>
                      <td><span className={`etiqueta etiqueta-${c.status}`}>{NOMES_STATUS[c.status]}</span></td>
                      <td>{c.observacoes || '—'}</td>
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
