// Regras de negócio do AutoPátio — usadas pela interface e pela camada de dados.

export const LIMITE_DESCONTO = { vendedor: 5, gerente: 10 }; // % sobre o preço de tabela
export const ENTRADA_MIN = 0.2;     // 20% de entrada no financiamento
export const PARCELAS_MIN = 12;
export const PARCELAS_MAX = 60;
export const RESERVA_HORAS = 48;
export const COMISSAO = 0.01;       // 1% do valor final
export const DIAS_PARADO = 90;      // alerta de veículo parado no pátio

export const FORMAS = { avista: 'À vista', financiamento: 'Financiamento', consorcio: 'Consórcio' };
export const STATUS = { disponivel: 'Disponível', reservado: 'Reservado', vendido: 'Vendido' };

export class ValidationError extends Error {
  constructor(fields, message = 'Corrija os campos destacados.') {
    super(message);
    this.fields = fields;
  }
}

export const soDigitos = (v) => String(v ?? '').replace(/\D/g, '');
const txt = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');
const num = (v) => (v === '' || v == null ? NaN : Number(v));
const arred2 = (n) => Math.round(n * 100) / 100;

export function validarCPF(valor) {
  const c = soDigitos(valor);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  for (let t = 9; t < 11; t++) {
    let soma = 0;
    for (let i = 0; i < t; i++) soma += Number(c[i]) * (t + 1 - i);
    if (((soma * 10) % 11) % 10 !== Number(c[t])) return false;
  }
  return true;
}

export const fmtCPF = (v) => soDigitos(v).replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
export function fmtTel(v) {
  const d = soDigitos(v);
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
}

// ABC1234 → ABC-1234 (modelo antigo); Mercosul (ABC1D23) fica como está
export const fmtPlaca = (p) => (/^[A-Z]{3}\d{4}$/.test(p) ? `${p.slice(0, 3)}-${p.slice(3)}` : p);

const PLACA =/^[A-Z]{3}\d[A-Z0-9]\d{2}$/;      // ABC1234 ou ABC1D23 (Mercosul)
const CHASSI = /^[A-HJ-NPR-Z0-9]{17}$/;          // VIN: 17 caracteres, sem I, O e Q
const FOTO = /^(https?:\/\/|img\/)[^\s"'<>]+$/i;   // link externo ou foto do próprio site (img/…)
const EMAIL =/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const reservaExpirada = (v) =>
  v.status === 'reservado' && v.reservado_ate && new Date(v.reservado_ate) < new Date();

/* ---------- Veículos ---------- */
export function normalizarVeiculo(f) {
  return {
    id: f.id || undefined,
    condicao: f.condicao,
    marca: txt(f.marca),
    modelo: txt(f.modelo),
    versao: txt(f.versao),
    ano_fab: num(f.ano_fab),
    ano_modelo: num(f.ano_modelo),
    km: num(f.km),
    cor: txt(f.cor),
    combustivel: txt(f.combustivel),
    cambio: txt(f.cambio),
    placa: String(f.placa ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '') || null,
    chassi: String(f.chassi ?? '').toUpperCase().replace(/\s/g, ''),
    preco: num(f.preco),
    foto: String(f.foto ?? '').trim() || null,
  };
}

export function validarVeiculo(v, todos = []) {
  const e = {};
  const ano = new Date().getFullYear();
  if (!['novo', 'seminovo'].includes(v.condicao)) e.condicao = 'Escolha a condição.';
  if (!v.marca) e.marca = 'Informe a marca.';
  if (!v.modelo) e.modelo = 'Informe o modelo.';
  if (!Number.isInteger(v.ano_fab) || v.ano_fab < 1990 || v.ano_fab > ano + 1)
    e.ano_fab = `Use um ano entre 1990 e ${ano + 1}.`;
  if (!Number.isInteger(v.ano_modelo) || v.ano_modelo < v.ano_fab || v.ano_modelo > v.ano_fab + 1)
    e.ano_modelo = 'Deve ser igual ao ano de fabricação ou o seguinte.';
  if (!Number.isFinite(v.km) || v.km < 0) e.km = 'Informe a quilometragem.';
  else if (v.condicao === 'novo' && v.km > 100) e.km = 'Veículo 0 km pode ter no máximo 100 km.';
  else if (v.condicao === 'seminovo' && v.km === 0) e.km = 'Seminovo precisa ter quilometragem.';
  if (!Number.isFinite(v.preco) || v.preco <= 0) e.preco = 'Informe um preço maior que zero.';
  else if (v.preco > 10_000_000) e.preco = 'Preço acima do limite permitido.';
  if (!CHASSI.test(v.chassi)) e.chassi = 'O chassi tem 17 caracteres (sem I, O e Q).';
  else if (todos.some((o) => o.id !== v.id && o.chassi === v.chassi)) e.chassi = 'Já existe um veículo com este chassi.';
  if (v.condicao === 'seminovo' && !v.placa) e.placa = 'Seminovo precisa de placa.';
  else if (v.placa && !PLACA.test(v.placa)) e.placa = 'Placa inválida (ABC1D23 ou ABC1234).';
  else if (v.placa && todos.some((o) => o.id !== v.id && o.placa === v.placa)) e.placa = 'Esta placa já está cadastrada.';
  if (v.foto && (v.foto.length > 500 || !FOTO.test(v.foto))) e.foto = 'Use um link que comece com https://';
  return e;
}

/* ---------- Clientes ---------- */
export function normalizarCliente(f) {
  return {
    id: f.id || undefined,
    nome: txt(f.nome),
    cpf: soDigitos(f.cpf),
    telefone: soDigitos(f.telefone),
    email: txt(f.email).toLowerCase(),
    cidade: txt(f.cidade),
    interesse: txt(f.interesse),
  };
}

export function validarCliente(c, todos = []) {
  const e = {};
  if (c.nome.length < 5 || !c.nome.includes(' ')) e.nome = 'Informe o nome completo.';
  if (!validarCPF(c.cpf)) e.cpf = 'CPF inválido.';
  else if (todos.some((o) => o.id !== c.id && o.cpf === c.cpf)) e.cpf = 'Este CPF já está cadastrado.';
  if (c.telefone.length < 10 || c.telefone.length > 11) e.telefone = 'Telefone com DDD (10 ou 11 dígitos).';
  if (c.email && !EMAIL.test(c.email)) e.email = 'E-mail inválido.';
  return e;
}

/* ---------- Vendas ---------- */
export function normalizarVenda(f) {
  const fin = f.forma_pagamento === 'financiamento';
  return {
    veiculo_id: f.veiculo_id || '',
    cliente_id: f.cliente_id || '',
    valor_final: num(f.valor_final),
    forma_pagamento: f.forma_pagamento,
    entrada: fin ? num(f.entrada) : 0,
    parcelas: fin ? num(f.parcelas) : null,
  };
}

export function calcularVenda(preco, valor) {
  const descontoPct = preco > 0 && Number.isFinite(valor) ? arred2(((preco - valor) / preco) * 100) : 0;
  return {
    descontoPct,
    descontoValor: Number.isFinite(valor) ? arred2(preco - valor) : 0,
    comissao: Number.isFinite(valor) ? arred2(valor * COMISSAO) : 0,
  };
}

export function validarVenda(v, { veiculo, cliente, papel }) {
  const e = {};
  if (!veiculo) e.veiculo_id = 'Escolha um veículo.';
  else if (veiculo.status === 'vendido') e.veiculo_id = 'Este veículo já foi vendido.';
  else if (veiculo.status === 'reservado' && !reservaExpirada(veiculo) && veiculo.reservado_para !== v.cliente_id)
    e.veiculo_id = 'Veículo reservado para outro cliente.';
  if (!cliente) e.cliente_id = 'Escolha o cliente.';

  if (!Number.isFinite(v.valor_final) || v.valor_final <= 0) e.valor_final = 'Informe o valor da venda.';
  else if (veiculo) {
    if (v.valor_final > veiculo.preco) e.valor_final = 'O valor não pode passar do preço de tabela.';
    else {
      const { descontoPct } = calcularVenda(veiculo.preco, v.valor_final);
      const limite = LIMITE_DESCONTO[papel] ?? 0;
      const pct = descontoPct.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
      if (descontoPct > limite)
        e.valor_final = papel === 'gerente'
          ? `Desconto de ${pct}% passa do máximo de ${limite}%.`
          : `Desconto de ${pct}% precisa do gerente (seu limite: ${limite}%).`;
    }
  }

  if (!FORMAS[v.forma_pagamento]) e.forma_pagamento = 'Escolha a forma de pagamento.';
  if (v.forma_pagamento === 'financiamento' && Number.isFinite(v.valor_final)) {
    const minimo = arred2(v.valor_final * ENTRADA_MIN);
    if (!Number.isFinite(v.entrada) || v.entrada < minimo)
      e.entrada = `Entrada mínima de 20%: ${minimo.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}.`;
    else if (v.entrada >= v.valor_final) e.entrada = 'A entrada deve ser menor que o valor total.';
    if (!Number.isInteger(v.parcelas) || v.parcelas < PARCELAS_MIN || v.parcelas > PARCELAS_MAX)
      e.parcelas = `Entre ${PARCELAS_MIN} e ${PARCELAS_MAX} parcelas.`;
  }
  return e;
}

export const temErros = (e) => Object.keys(e).length > 0;
