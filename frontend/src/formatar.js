// '2026-12-20 14:30:00' → '20/12/2026 14:30'
export function formatarDataHora(texto) {
  if (!texto) return '';
  const [data, hora = ''] = String(texto).split(' ');
  const [ano, mes, dia] = data.split('-');
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`;
}

// Valor do <input type="datetime-local"> ('2026-12-20T14:30') → formato da API
export function paraApi(valorInput) {
  return valorInput ? `${valorInput.replace('T', ' ')}:00` : '';
}

// Formato da API → valor do <input type="datetime-local">
export function paraInput(texto) {
  return texto ? String(texto).slice(0, 16).replace(' ', 'T') : '';
}

export const NOMES_STATUS = {
  agendada: 'Agendada',
  realizada: 'Realizada',
  cancelada: 'Cancelada',
};
