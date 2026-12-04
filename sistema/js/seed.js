// Dados de exemplo para o modo demonstração (sem Supabase configurado).
// As credenciais abaixo são fictícias e só existem neste navegador.

export const USUARIOS_DEMO = [
  { id: 'u-gerente', nome: 'Carla Mendes', email: 'gerente@autopatio.demo', senha: 'gerente123', papel: 'gerente' },
  { id: 'u-rafael', nome: 'Rafael Souza', email: 'vendedor@autopatio.demo', senha: 'vendedor123', papel: 'vendedor' },
  { id: 'u-juliana', nome: 'Juliana Prado', email: 'juliana@autopatio.demo', senha: 'vendedor123', papel: 'vendedor' },
];

const diasAtras = (d, h = 10) => {
  const x = new Date();
  x.setDate(x.getDate() - d);
  x.setHours(h, 0, 0, 0);
  return x.toISOString();
};

// gera um CPF válido a partir de 9 dígitos
function cpf(base) {
  const d = base.split('').map(Number);
  for (let t = 9; t < 11; t++) {
    let s = 0;
    for (let i = 0; i < t; i++) s += d[i] * (t + 1 - i);
    d.push(((s * 10) % 11) % 10);
  }
  return d.join('');
}

export function seed() {
  const clientes = [
    ['c1', 'Marcos Antônio Ribeiro', '529982247', '11987654321', 'marcos.ribeiro@email.com', 'São Paulo', 'SUV automático até R$ 150 mil', 60],
    ['c2', 'Fernanda Lima Costa', '153509460', '11991234567', 'fernanda.costa@email.com', 'Guarulhos', 'Hatch econômico', 45],
    ['c3', 'João Pedro Almeida', '714602380', '11976543210', '', 'Osasco', 'Picape para trabalho', 30],
    ['c4', 'Beatriz Nogueira', '305617290', '11955550101', 'bia.nogueira@email.com', 'São Paulo', 'Sedã seminovo', 20],
    ['c5', 'Ricardo Tavares Neto', '867430125', '1132104455', 'rtavares@empresa.com.br', 'Santo André', 'Elétrico / híbrido', 12],
    ['c6', 'Aline Ferreira Santos', '492018736', '11940028922', '', 'São Bernardo do Campo', 'Primeiro carro', 4],
  ].map(([id, nome, base, telefone, email, cidade, interesse, d]) => ({
    id, nome, cpf: cpf(base), telefone, email, cidade, interesse, created_at: diasAtras(d),
  }));

  const V = (id, condicao, marca, modelo, versao, ano_fab, ano_modelo, km, cor, combustivel, cambio, placa, chassi, preco, dias, extra = {}) => ({
    id, condicao, marca, modelo, versao, ano_fab, ano_modelo, km, cor, combustivel, cambio, placa, chassi, preco,
    status: 'disponivel', reservado_para: null, reservado_ate: null, created_at: diasAtras(dias), ...extra,
  });

  const amanha = new Date(Date.now() + 20 * 3600e3).toISOString();

  const veiculos = [
    V('v1', 'seminovo', 'Volkswagen', 'T-Cross', '1.0 TSI Comfortline', 2022, 2023, 31850, 'Branco', 'Flex', 'Automático', 'FTC2B41', '9BWBH6BF4P4012345', 118900, 12),
    V('v2', 'seminovo', 'Chevrolet', 'Onix', '1.0 Turbo LTZ', 2021, 2022, 42300, 'Prata', 'Flex', 'Automático', 'GHO5C22', '9BGEB48A0NG104567', 79900, 125),
    V('v3', 'novo', 'Hyundai', 'Creta', '1.0 TGDI Platinum', 2025, 2026, 8, 'Cinza', 'Flex', 'Automático', null, '9BHPC81BBTP220318', 164990, 8),
    V('v4', 'seminovo', 'Toyota', 'Corolla', '2.0 XEi', 2020, 2021, 58700, 'Preto', 'Flex', 'Automático', 'BRA3E19', '9BRBDWHE5M0187654', 119500, 34),
    V('v5', 'seminovo', 'Fiat', 'Strada', '1.3 Freedom Cabine Dupla', 2023, 2023, 22100, 'Vermelho', 'Flex', 'Manual', 'RTE7F80', '9BD281A3DPYA51234', 98900, 6, { status: 'reservado', reservado_para: 'c3', reservado_ate: amanha }),
    V('v6', 'novo', 'BYD', 'Dolphin', 'EV 95 cv', 2025, 2025, 3, 'Azul', 'Elétrico', 'Automático', null, 'LGXCE4CB2S0012784', 149800, 18),
    V('v7', 'seminovo', 'Jeep', 'Compass', '1.3 T270 Longitude', 2021, 2022, 47900, 'Cinza', 'Flex', 'Automático', 'QXJ4G56', '98861113XNK234567', 139900, 98),
    V('v8', 'seminovo', 'Renault', 'Kwid', '1.0 Zen', 2020, 2021, 61200, 'Branco', 'Flex', 'Manual', 'KWD1A02', '93YRBB00XMJ765432', 45900, 141),
    V('v9', 'seminovo', 'Honda', 'HR-V', '1.5 EXL', 2023, 2024, 18400, 'Prata', 'Flex', 'CVT', 'HRV8J71', '93HRV2860RZ100234', 154900, 22),
    V('v10', 'novo', 'Fiat', 'Mobi', '1.0 Trekking', 2025, 2026, 0, 'Verde', 'Flex', 'Manual', null, '9BD341A5XTY876543', 79990, 3),
    // vendidos
    V('v11', 'seminovo', 'Hyundai', 'HB20', '1.0 Comfort', 2021, 2022, 38900, 'Branco', 'Flex', 'Manual', 'HBB2C03', '9BHBG51CANP345678', 68900, 170, { status: 'vendido' }),
    V('v12', 'seminovo', 'Volkswagen', 'Polo', '1.0 TSI Highline', 2022, 2022, 29900, 'Azul', 'Flex', 'Automático', 'PLO6D45', '9BWAH5BZ1NP567890', 92900, 150, { status: 'vendido' }),
    V('v13', 'novo', 'Toyota', 'Yaris', '1.5 XLS', 2024, 2025, 12, 'Prata', 'Flex', 'CVT', null, '9BRKB3F37S8123456', 121990, 120, { status: 'vendido' }),
    V('v14', 'seminovo', 'Chevrolet', 'Tracker', '1.2 Turbo Premier', 2022, 2023, 27800, 'Preto', 'Flex', 'Automático', 'TRK9E88', '9BGEP76H0PB234567', 128900, 95, { status: 'vendido' }),
    V('v15', 'seminovo', 'Nissan', 'Kicks', '1.6 SV', 2021, 2021, 45200, 'Vermelho', 'Flex', 'CVT', 'KCK3F21', '94DFCAP15MB345678', 94500, 70, { status: 'vendido' }),
    V('v16', 'seminovo', 'Fiat', 'Argo', '1.3 Drive', 2022, 2023, 24100, 'Cinza', 'Flex', 'Manual', 'ARG4H12', '9BD358A4NPY456789', 76900, 40, { status: 'vendido' }),
    V('v17', 'novo', 'Volkswagen', 'Nivus', '1.0 TSI Highline', 2025, 2026, 5, 'Branco', 'Flex', 'Automático', null, '9BWCH6CH1TP567891', 152490, 25, { status: 'vendido' }),
  ];

  // Fotos reais (Wikimedia Commons, ver img/carros/CREDITOS.txt); a cor acompanha a foto.
  const FOTOS = {
    'T-Cross': ['tcross', 'Azul'], Onix: ['onix', 'Branco'], Creta: ['creta', 'Cinza'], Corolla: ['corolla', 'Cinza'],
    Strada: ['strada', 'Cinza'], Dolphin: ['dolphin', 'Branco'], Compass: ['compass', 'Prata'], Kwid: ['kwid', 'Branco'],
    'HR-V': ['hrv', 'Branco'], Mobi: ['mobi', 'Branco'], HB20: ['hb20', 'Branco'], Polo: ['polo', 'Vermelho'],
    Yaris: ['yaris', 'Branco'], Tracker: ['tracker', 'Preto'], Kicks: ['kicks', 'Vermelho'], Argo: ['argo', 'Prata'], Nivus: ['nivus', 'Cinza'],
  };
  for (const v of veiculos) {
    const f = FOTOS[v.modelo];
    if (f) Object.assign(v, { foto: `img/carros/${f[0]}.jpg`, cor: f[1] });
  }

  const venda = (id, veiculo_id, cliente_id, vend, valor_final, forma, entrada, parcelas, dias) => {
    const v = veiculos.find((x) => x.id === veiculo_id);
    const u = USUARIOS_DEMO.find((x) => x.id === vend);
    return {
      id, veiculo_id, cliente_id, vendedor_id: u.id, vendedor_nome: u.nome,
      preco_tabela: v.preco, valor_final,
      desconto_pct: Math.round(((v.preco - valor_final) / v.preco) * 10000) / 100,
      forma_pagamento: forma, entrada, parcelas,
      comissao: Math.round(valor_final * 1) / 100,
      status: 'concluida', created_at: diasAtras(dias, 15), cancelada_em: null, motivo_cancelamento: null,
    };
  };

  const vendas = [
    venda('s1', 'v11', 'c2', 'u-rafael', 66500, 'financiamento', 20000, 48, 150),
    venda('s2', 'v12', 'c4', 'u-juliana', 90000, 'avista', 0, null, 118),
    venda('s3', 'v13', 'c1', 'u-gerente', 115900, 'financiamento', 40000, 36, 88),
    venda('s4', 'v14', 'c5', 'u-rafael', 125000, 'consorcio', 0, null, 60),
    venda('s5', 'v15', 'c6', 'u-juliana', 92000, 'financiamento', 25000, 60, 31),
    venda('s6', 'v16', 'c2', 'u-rafael', 74900, 'avista', 0, null, 9),
    venda('s7', 'v17', 'c1', 'u-juliana', 149990, 'financiamento', 50000, 48, 2),
  ];

  return { usuarios: USUARIOS_DEMO, clientes, veiculos, vendas };
}
