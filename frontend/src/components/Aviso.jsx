// Mensagem de sucesso ou de erro mostrada logo abaixo da ação que a causou (RNF04)
export default function Aviso({ aviso }) {
  if (!aviso) return null;
  return (
    <p className={`aviso aviso-${aviso.tipo}`} role={aviso.tipo === 'erro' ? 'alert' : 'status'}>
      {aviso.texto}
    </p>
  );
}
