// Ícones (traço estilo Lucide) e ilustração do carro colorida pela cor do veículo.
const ICONES = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  car: '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9L18 10l-2.7-3.6A2 2 0 0 0 13.7 6H7.4a2 2 0 0 0-1.7.9L3 11l-.8.2C1.5 11.5 1 12.2 1 13v3c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  pencil: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" x2="9" y1="12" y2="12"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>',
  ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  unlock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>',
};

export const icon = (nome) =>
  `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONES[nome] || ''}</svg>`;

export const CORES = {
  Branco: '#F2F1EE', Preto: '#1E1F24', Prata: '#BFC4CA', Cinza: '#6E737B', Vermelho: '#B3261E',
  Azul: '#1F4E9C', Verde: '#2F6B4F', Bege: '#CDBB9A', Amarelo: '#E3B22B', Marrom: '#6B4A33',
};

// Silhueta lateral simples de um carro; a carroceria usa a cor do veículo.
export function carArt(cor = 'Prata') {
  const fill = CORES[cor] || CORES.Prata;
  return `<svg class="car-svg" viewBox="0 0 220 80" aria-hidden="true">
    <ellipse cx="110" cy="70" rx="96" ry="5" fill="rgba(0,0,0,.12)"/>
    <path d="M14 56 L17 42 Q19 35 28 33 L64 29 L88 14 Q95 9 106 9 L142 9 Q153 9 161 15 L181 30 L198 33 Q207 35 207 45 L207 56 Q207 60 203 60 L18 60 Q14 60 14 56 Z" fill="${fill}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/>
    <path d="M72 30 L92 17 Q97 14 104 14 L120 14 L120 30 Z" fill="rgba(20,24,32,.55)"/>
    <path d="M126 14 L141 14 Q150 14 157 19 L172 30 L126 30 Z" fill="rgba(20,24,32,.55)"/>
    <path d="M20 46 L204 46" stroke="rgba(0,0,0,.12)" stroke-width="1"/>
    <rect x="196" y="38" width="9" height="5" rx="2" fill="#F6D78B"/>
    <rect x="15" y="40" width="7" height="5" rx="2" fill="#C94A3A"/>
    <g fill="#16171B"><circle cx="54" cy="60" r="13"/><circle cx="166" cy="60" r="13"/></g>
    <g fill="#9AA0A8"><circle cx="54" cy="60" r="6"/><circle cx="166" cy="60" r="6"/></g>
  </svg>`;
}

export const logo = () =>
  `<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="#E4572E"/><path d="M7 21 L10 14 Q11 12 13 12 L19 12 Q21 12 22 14 L25 21" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><circle cx="11" cy="22" r="2.2" fill="#fff"/><circle cx="21" cy="22" r="2.2" fill="#fff"/></svg>`;
