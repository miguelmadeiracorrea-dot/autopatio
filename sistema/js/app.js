import { api } from './db.js';
import * as R from './rules.js';
import { icon, carArt, logo, CORES } from './ui.js';

const app = document.getElementById('app');
const state = {
  user: null,
  veiculos: [],
  clientes: [],
  vendas: [],
  filtro: { q: '', status: 'ativos', condicao: '' },
  buscaCliente: '',
  buscaVenda: '',
};

/* ---------------- utilidades ---------------- */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = (n) => {
  const v = Math.round(Number(n || 0) * 100) / 100;
  const casas = Number.isInteger(v) ? 0 : 2;
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: casas, maximumFractionDigits: casas });
};
const numero = (n) => Number(n || 0).toLocaleString('pt-BR');
const dataBR = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');
const dataHoraBR = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const diasDesde = (iso) => Math.max(0, Math.floor((Date.now() - new Date(iso)) / 864e5));
const soma = (arr) => arr.reduce((a, b) => a + Number(b || 0), 0);
const porId = (lista, id) => lista.find((x) => x.id === id);
const ehGerente = () => state.user?.papel === 'gerente';
const nomeVeiculo = (v) => (v ? `${v.marca} ${v.modelo}` : 'Veículo removido');
const iniciais = (nome) => nome.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase();

function toast(msg, tipo = 'ok') {
  document.querySelectorAll('.toast').forEach((x) => x.remove());
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.setAttribute('role', tipo === 'erro' ? 'alert' : 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add('sai'), 3000);
  setTimeout(() => t.remove(), 3400);
}

function campo(rotulo, nome, valor = '', o = {}) {
  const id = `f-${nome}`;
  const req = o.req ? '<span class="req" aria-hidden="true">*</span>' : '';
  let input;
  if (o.opcoes) {
    input = `<select id="${id}" name="${nome}" ${o.attrs || ''}>${o.opcoes
      .map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(valor ?? '') ? 'selected' : ''}>${esc(l)}</option>`)
      .join('')}</select>`;
  } else if (o.tipo === 'textarea') {
    input = `<textarea id="${id}" name="${nome}" rows="3" ${o.attrs || ''}>${esc(valor)}</textarea>`;
  } else {
    input = `<input id="${id}" name="${nome}" type="${o.tipo || 'text'}" value="${esc(valor)}" ${o.attrs || ''}>`;
  }
  return `<div class="campo ${o.inteiro ? 'inteiro' : ''}" data-campo="${nome}">
    <label for="${id}">${esc(rotulo)}${req}</label>${input}
    ${o.dica ? `<small class="dica">${esc(o.dica)}</small>` : ''}
  </div>`;
}

/* ---------------- máscaras ---------------- */
const MASCARAS = {
  cpf: (v) => R.soDigitos(v).slice(0, 11)
    .replace(/^(\d{3})(\d)/, '$1.$2')
    .replace(/^(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1-$2'),
  tel: (v) => {
    const d = R.soDigitos(v).slice(0, 11);
    if (!d) return '';
    if (d.length <= 2) return `(${d}`;
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  },
  upper: (v) => v.toUpperCase(),
};

/* ---------------- painel lateral (drawer) ---------------- */
function fecharDrawer() {
  const d = document.querySelector('.drawer-wrap');
  if (!d) return;
  d.classList.remove('aberto');
  setTimeout(() => d.remove(), 200);
}

function abrirDrawer({ titulo, corpo, botao = 'Salvar', perigo = false, aoEnviar, aoDigitar }) {
  document.querySelector('.drawer-wrap')?.remove();
  const wrap = document.createElement('div');
  wrap.className = 'drawer-wrap';
  wrap.innerHTML = `
    <div class="drawer-fundo" data-fechar></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-titulo">
      <header><h2 id="drawer-titulo">${esc(titulo)}</h2>
        <button type="button" class="icon-btn" data-fechar aria-label="Fechar">${icon('x')}</button></header>
      <form novalidate>
        <div class="drawer-corpo">${corpo}</div>
        <footer>
          <div class="alerta-form" role="alert" hidden></div>
          <div class="acoes">
            <button type="button" class="btn ghost" data-fechar>Cancelar</button>
            <button type="submit" class="btn ${perigo ? 'perigo' : 'primario'}">${esc(botao)}</button>
          </div>
        </footer>
      </form>
    </aside>`;
  document.body.appendChild(wrap);
  const form = wrap.querySelector('form');
  wrap.addEventListener('click', (e) => { if (e.target.closest('[data-fechar]')) fecharDrawer(); });
  form.addEventListener('input', (e) => {
    e.target.closest('.campo')?.classList.remove('invalido');
    e.target.closest('.campo')?.querySelector('.erro')?.remove();
    aoDigitar?.(form, e);
  });
  form.addEventListener('change', (e) => aoDigitar?.(form, e));
  aoDigitar?.(form, null);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    limparErros(form);
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    btn.classList.add('carregando');
    try {
      await aoEnviar(Object.fromEntries(new FormData(form)), form);
      fecharDrawer();
    } catch (err) {
      mostrarErros(form, err);
    } finally {
      btn.disabled = false;
      btn.classList.remove('carregando');
    }
  });
  requestAnimationFrame(() => wrap.classList.add('aberto'));
  setTimeout(() => form.querySelector('input:not([type=hidden]),select,textarea')?.focus(), 60);
}

function limparErros(form) {
  form.querySelectorAll('.campo.invalido').forEach((c) => c.classList.remove('invalido'));
  form.querySelectorAll('.erro').forEach((c) => c.remove());
  const a = form.querySelector('.alerta-form');
  if (a) a.hidden = true;
}

function mostrarErros(form, err) {
  const alerta = form.querySelector('.alerta-form');
  if (err.fields) {
    let primeiro = null;
    for (const [nome, msg] of Object.entries(err.fields)) {
      const c = form.querySelector(`[data-campo="${nome}"]`);
      if (!c) continue;
      c.classList.add('invalido');
      c.insertAdjacentHTML('beforeend', `<small class="erro">${esc(msg)}</small>`);
      primeiro ??= c.querySelector('input,select,textarea');
    }
    primeiro?.focus();
  }
  alerta.textContent = err.message || 'Não foi possível salvar.';
  alerta.hidden = false;
}

function confirmar({ titulo, texto, botao, acao }) {
  abrirDrawer({ titulo, corpo: `<p class="confirm-texto">${texto}</p>`, botao, perigo: true, aoEnviar: acao });
}

/* ---------------- dados ---------------- */
async function carregar() {
  await api.expirarReservas();
  [state.veiculos, state.clientes, state.vendas] = await Promise.all(['veiculos', 'clientes', 'vendas'].map((t) => api.listar(t)));
}
async function recarregar() {
  await carregar();
  render();
}

/* ---------------- login ---------------- */
function renderLogin(erro = '') {
  const demo = api.modo === 'local';
  app.innerHTML = `
  <main class="login">
    <section class="login-arte">
      <a class="marca grande">${logo()}<span>Auto<b>Pátio</b></span></a>
      <h1>Seu pátio, suas vendas e seus clientes no mesmo lugar.</h1>
      <p>Controle de estoque, reservas e vendas para concessionárias — com as regras de desconto e comissão já aplicadas.</p>
      <div class="login-carro">${carArt('Vermelho')}</div>
    </section>
    <section class="login-cartao">
      <form id="form-login" novalidate>
        <h2>Entrar</h2>
        <p class="muted">Use seu e-mail e senha da concessionária.</p>
        ${campo('E-mail', 'email', '', { tipo: 'email', attrs: 'autocomplete="username" required' })}
        ${campo('Senha', 'senha', '', { tipo: 'password', attrs: 'autocomplete="current-password" required' })}
        <div class="alerta-form" role="alert" ${erro ? '' : 'hidden'}>${esc(erro)}</div>
        <button class="btn primario bloco" type="submit">Entrar</button>
        ${demo ? `<div class="demo">
          <strong>Modo demonstração</strong>
          <span>Os dados ficam salvos só neste navegador.</span>
          <div class="demo-botoes">
            <button type="button" class="btn ghost" data-demo="gerente">Entrar como gerente</button>
            <button type="button" class="btn ghost" data-demo="vendedor">Entrar como vendedor</button>
          </div></div>` : ''}
      </form>
    </section>
  </main>`;
  const form = document.getElementById('form-login');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { email, senha } = Object.fromEntries(new FormData(form));
    if (!email.trim() || !senha) return renderLogin('Preencha e-mail e senha.');
    try {
      state.user = await api.login(email, senha);
      await carregar();
      if (!location.hash || location.hash === '#/') location.hash = '#/painel';
      render();
    } catch (err) {
      renderLogin(err.message);
    }
  });
  form.querySelectorAll('[data-demo]').forEach((b) =>
    b.addEventListener('click', () => {
      const u = api.usuariosDemo.find((x) => x.papel === b.dataset.demo);
      form.email.value = u.email;
      form.senha.value = u.senha;
      form.requestSubmit();
    }),
  );
}

/* ---------------- estrutura ---------------- */
const NAV = [
  ['painel', 'Painel', 'grid'],
  ['estoque', 'Estoque', 'car'],
  ['clientes', 'Clientes', 'users'],
  ['vendas', 'Vendas', 'receipt'],
];

function rotaAtual() {
  const r = location.hash.replace(/^#\/?/, '').split('?')[0];
  return NAV.some(([n]) => n === r) ? r : 'painel';
}

function render() {
  if (!state.user) return renderLogin();
  const rota = rotaAtual();
  const paginas = { painel: pgPainel, estoque: pgEstoque, clientes: pgClientes, vendas: pgVendas };
  const u = state.user;
  app.innerHTML = `
  <div class="layout">
    <aside class="lateral">
      <a class="marca" href="#/painel">${logo()}<span>Auto<b>Pátio</b></span></a>
      <nav aria-label="Principal">${NAV.map(([r, l, i]) => `
        <a href="#/${r}" class="${r === rota ? 'ativo' : ''}" ${r === rota ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span></a>`).join('')}
      </nav>
      <div class="usuario">
        <div class="avatar">${esc(iniciais(u.nome))}</div>
        <div class="usuario-info"><strong>${esc(u.nome)}</strong><small>${u.papel === 'gerente' ? 'Gerente' : 'Vendedor'}</small></div>
        <button class="icon-btn" data-acao="sair" title="Sair" aria-label="Sair">${icon('logout')}</button>
      </div>
      ${api.modo === 'local' ? '<button class="link-btn" data-acao="restaurar">Restaurar dados de exemplo</button>' : ''}
    </aside>
    <div class="principal">
      <header class="topo-mobile">
        <a class="marca" href="#/painel">${logo()}<span>Auto<b>Pátio</b></span></a>
        <div class="avatar pequeno" title="${esc(u.nome)}">${esc(iniciais(u.nome))}</div>
        <button class="icon-btn" data-acao="sair" aria-label="Sair">${icon('logout')}</button>
      </header>
      <main class="conteudo" id="conteudo">${paginas[rota]()}</main>
    </div>
  </div>`;
  document.title = `${NAV.find(([n]) => n === rota)[1]} · AutoPátio`;
}

const cabecalho = (titulo, sub, acao = '') => `
  <header class="pg-cabecalho">
    <div><h1>${titulo}</h1>${sub ? `<p class="muted">${sub}</p>` : ''}</div>
    ${acao}
  </header>`;

/* ---------------- Painel ---------------- */
function pgPainel() {
  const ativos = state.veiculos.filter((v) => v.status !== 'vendido');
  const concluidas = state.vendas.filter((s) => s.status === 'concluida');
  const chaveMes = (d) => { const x = new Date(d); return x.getFullYear() * 12 + x.getMonth(); };
  const hoje = new Date();
  const mesAtual = chaveMes(hoje);
  const doMes = concluidas.filter((s) => chaveMes(s.created_at) === mesAtual);
  const fatMes = soma(doMes.map((s) => s.valor_final));
  const minhas = ehGerente() ? doMes : doMes.filter((s) => s.vendedor_id === state.user.id);
  const parados = ativos.filter((v) => diasDesde(v.created_at) >= R.DIAS_PARADO).sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
  const reservas = ativos.filter((v) => v.status === 'reservado').sort((a, b) => new Date(a.reservado_ate) - new Date(b.reservado_ate));

  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(hoje.getFullYear(), hoje.getMonth() - 5 + i, 1);
    const k = chaveMes(d);
    const vs = concluidas.filter((s) => chaveMes(s.created_at) === k);
    return { rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), total: soma(vs.map((s) => s.valor_final)), qtd: vs.length, atual: k === mesAtual };
  });
  const max = Math.max(...meses.map((m) => m.total), 1);
  const compacto = (n) => n >= 1e6 ? `${(n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi` : `${Math.round(n / 1000)} mil`;

  const ultimas = concluidas.slice(0, 5);
  return `
  ${cabecalho(`Olá, ${esc(state.user.nome.split(' ')[0])}`, hoje.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }),
    `<button class="btn primario" data-acao="nova-venda">${icon('tag')}Registrar venda</button>`)}
  <section class="kpis">
    <article class="kpi"><span>Veículos no pátio</span><strong>${ativos.length}</strong><small>${brl(soma(ativos.map((v) => v.preco)))} em estoque</small></article>
    <article class="kpi"><span>Vendas no mês</span><strong>${doMes.length}</strong><small>${brl(fatMes)} faturados</small></article>
    <article class="kpi"><span>Ticket médio no mês</span><strong>${brl(doMes.length ? fatMes / doMes.length : 0)}</strong><small>${concluidas.length} vendas no histórico</small></article>
    <article class="kpi destaque"><span>${ehGerente() ? 'Comissões da equipe' : 'Sua comissão no mês'}</span><strong>${brl(soma(minhas.map((s) => s.comissao)))}</strong><small>1% sobre o valor vendido</small></article>
  </section>
  <section class="painel-grade">
    <article class="cartao grafico">
      <header><h2>Faturamento (R$) — últimos 6 meses</h2></header>
      <div class="barras" role="list">
        ${meses.map((m) => `
          <div class="barra ${m.atual ? 'atual' : ''}" role="listitem" aria-label="${m.rotulo}: ${brl(m.total)} em ${m.qtd} vendas">
            <span class="valor">${m.total ? compacto(m.total) : '—'}</span>
            <div class="trilho"><div class="preenchido" style="height:${Math.round((m.total / max) * 100)}%"></div></div>
            <span class="rotulo">${m.rotulo}</span>
          </div>`).join('')}
      </div>
    </article>
    <article class="cartao">
      <header><h2>${icon('clock')}Reservas ativas</h2><span class="contador">${reservas.length}</span></header>
      ${reservas.length ? `<ul class="lista">${reservas.map((v) => `
        <li><div><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(porId(state.clientes, v.reservado_para)?.nome || 'Cliente')}</small></div>
        <span class="chip aviso">até ${dataHoraBR(v.reservado_ate)}</span></li>`).join('')}</ul>`
        : '<p class="vazio">Nenhuma reserva no momento.</p>'}
    </article>
    <article class="cartao">
      <header><h2>Parados há mais de ${R.DIAS_PARADO} dias</h2><span class="contador ${parados.length ? 'alerta' : ''}">${parados.length}</span></header>
      ${parados.length ? `<ul class="lista">${parados.map((v) => `
        <li><div><strong>${esc(nomeVeiculo(v))} ${v.ano_modelo}</strong><small>${brl(v.preco)} · ${esc(v.placa || '0 km')}</small></div>
        <span class="chip perigo">${diasDesde(v.created_at)} dias</span></li>`).join('')}</ul>
        <p class="nota">Sugestão: revisar preço ou anunciar em destaque.</p>`
        : '<p class="vazio">Nenhum veículo parado. Bom giro de estoque!</p>'}
    </article>
    <article class="cartao largo">
      <header><h2>Últimas vendas</h2><a href="#/vendas" class="link">Ver todas</a></header>
      ${ultimas.length ? `<ul class="lista">${ultimas.map((s) => `
        <li><div><strong>${esc(nomeVeiculo(porId(state.veiculos, s.veiculo_id)))}</strong>
          <small>${esc(porId(state.clientes, s.cliente_id)?.nome || '—')} · ${esc(s.vendedor_nome)} · ${dataBR(s.created_at)}</small></div>
          <span class="valor-forte">${brl(s.valor_final)}</span></li>`).join('')}</ul>`
        : '<p class="vazio">Nenhuma venda registrada ainda.</p>'}
    </article>
  </section>`;
}

/* ---------------- Estoque ---------------- */
function veiculosFiltrados() {
  const { q, status, condicao } = state.filtro;
  const t = q.trim().toLowerCase();
  return state.veiculos.filter((v) =>
    (status === 'todos' || (status === 'ativos' ? v.status !== 'vendido' : v.status === status)) &&
    (!condicao || v.condicao === condicao) &&
    (!t || `${v.marca} ${v.modelo} ${v.versao} ${v.placa || ''} ${v.chassi} ${v.cor} ${v.ano_modelo}`.toLowerCase().includes(t)));
}

function cartaoVeiculo(v) {
  const cliente = v.status === 'reservado' ? porId(state.clientes, v.reservado_para) : null;
  const dias = diasDesde(v.created_at);
  const acoes = [];
  if (v.status !== 'vendido') acoes.push(`<button class="btn primario pequeno" data-acao="vender" data-id="${v.id}">${icon('tag')}Vender</button>`);
  if (v.status === 'disponivel') acoes.push(`<button class="btn ghost pequeno" data-acao="reservar" data-id="${v.id}">${icon('bookmark')}Reservar</button>`);
  if (v.status === 'reservado') acoes.push(`<button class="btn ghost pequeno" data-acao="liberar" data-id="${v.id}">${icon('unlock')}Liberar</button>`);
  if (v.status !== 'vendido') acoes.push(`<button class="icon-btn" data-acao="editar-veiculo" data-id="${v.id}" title="Editar" aria-label="Editar ${esc(nomeVeiculo(v))}">${icon('pencil')}</button>`);
  if (v.status !== 'vendido' && ehGerente()) acoes.push(`<button class="icon-btn perigo" data-acao="excluir-veiculo" data-id="${v.id}" title="Excluir" aria-label="Excluir ${esc(nomeVeiculo(v))}">${icon('trash')}</button>`);
  return `
  <article class="carro st-${v.status}">
    <div class="carro-arte${v.foto ? ' com-foto' : ''}">${carArt(v.cor)}${v.foto ? `<img class="carro-foto" src="${esc(v.foto)}" alt="${esc(nomeVeiculo(v))}" loading="lazy" onerror="this.parentNode.classList.remove('com-foto');this.remove()">` : ''}
      <span class="selo st-${v.status}">${R.STATUS[v.status]}</span>
      <span class="selo cond">${v.condicao === 'novo' ? '0 km' : 'Seminovo'}</span>
    </div>
    <div class="carro-info">
      <h3>${esc(v.marca)} ${esc(v.modelo)}</h3>
      <p class="versao">${esc(v.versao || '—')}</p>
      <dl class="specs">
        <div><dt>Ano</dt><dd>${v.ano_fab}/${v.ano_modelo}</dd></div>
        <div><dt>KM</dt><dd>${numero(v.km)}</dd></div>
        <div><dt>Câmbio</dt><dd>${esc(v.cambio)}</dd></div>
        <div><dt>Cor</dt><dd>${esc(v.cor)}</dd></div>
      </dl>
      <div class="preco">${brl(v.preco)}</div>
      <p class="carro-meta">${esc(v.placa ? R.fmtPlaca(v.placa) : 'Sem placa')} · ${v.status === 'vendido' ? 'vendido' : `${dias} ${dias === 1 ? 'dia' : 'dias'} no pátio`}${dias >= R.DIAS_PARADO && v.status !== 'vendido' ? ' <span class="chip perigo">parado</span>' : ''}</p>
      ${cliente ? `<p class="reserva">${icon('bookmark')}<span>Reservado para <strong>${esc(cliente.nome)}</strong> até ${dataHoraBR(v.reservado_ate)}</span></p>` : ''}
    </div>
    ${acoes.length ? `<div class="carro-acoes">${acoes.join('')}</div>` : ''}
  </article>`;
}

function listaEstoque() {
  const lista = veiculosFiltrados();
  if (!lista.length) return `<div class="vazio grande">${icon('car')}<p>Nenhum veículo encontrado com esses filtros.</p></div>`;
  return `<div class="grade-carros">${lista.map(cartaoVeiculo).join('')}</div>`;
}

function pgEstoque() {
  const f = state.filtro;
  const cont = (s) => state.veiculos.filter((v) => (s === 'todos' ? true : s === 'ativos' ? v.status !== 'vendido' : v.status === s)).length;
  const abas = [['ativos', 'No pátio'], ['disponivel', 'Disponíveis'], ['reservado', 'Reservados'], ['vendido', 'Vendidos'], ['todos', 'Todos']];
  return `
  ${cabecalho('Estoque', `${cont('ativos')} veículos no pátio`, `<button class="btn primario" data-acao="novo-veiculo">${icon('plus')}Novo veículo</button>`)}
  <div class="filtros">
    <label class="busca">${icon('search')}<input type="search" placeholder="Buscar por modelo, placa, chassi…" value="${esc(f.q)}" data-busca="estoque" aria-label="Buscar veículos"></label>
    <div class="segmentos" role="tablist" aria-label="Status">
      ${abas.map(([s, l]) => `<button role="tab" aria-selected="${f.status === s}" class="${f.status === s ? 'ativo' : ''}" data-acao="filtro-status" data-valor="${s}">${l}<span>${cont(s)}</span></button>`).join('')}
    </div>
    <select data-filtro="condicao" aria-label="Condição">
      <option value="">Novos e seminovos</option>
      <option value="novo" ${f.condicao === 'novo' ? 'selected' : ''}>Somente 0 km</option>
      <option value="seminovo" ${f.condicao === 'seminovo' ? 'selected' : ''}>Somente seminovos</option>
    </select>
  </div>
  <div id="lista">${listaEstoque()}</div>`;
}

function formVeiculo(v = {}) {
  const editando = Boolean(v.id);
  const ano = new Date().getFullYear();
  abrirDrawer({
    titulo: editando ? `Editar ${nomeVeiculo(v)}` : 'Novo veículo',
    botao: editando ? 'Salvar alterações' : 'Cadastrar no estoque',
    corpo: `<div class="grade2">
      ${campo('Condição', 'condicao', v.condicao || 'seminovo', { req: 1, opcoes: [['seminovo', 'Seminovo'], ['novo', 'Novo (0 km)']] })}
      ${campo('Preço de venda (R$)', 'preco', v.preco ?? '', { req: 1, tipo: 'number', attrs: 'min="0" step="any" inputmode="decimal" placeholder="Ex.: 89900"' })}
      ${campo('Marca', 'marca', v.marca, { req: 1, attrs: 'list="marcas" autocomplete="off"' })}
      ${campo('Modelo', 'modelo', v.modelo, { req: 1 })}
      ${campo('Versão', 'versao', v.versao, { inteiro: 1, attrs: 'placeholder="Ex.: 1.0 TSI Highline"' })}
      ${campo('Ano de fabricação', 'ano_fab', v.ano_fab ?? ano, { req: 1, tipo: 'number', attrs: `min="1990" max="${ano + 1}"` })}
      ${campo('Ano modelo', 'ano_modelo', v.ano_modelo ?? ano, { req: 1, tipo: 'number', attrs: `min="1990" max="${ano + 2}"` })}
      ${campo('Quilometragem', 'km', v.km ?? '', { req: 1, tipo: 'number', attrs: 'min="0" step="1" inputmode="numeric"' })}
      ${campo('Cor', 'cor', v.cor || 'Branco', { opcoes: Object.keys(CORES).map((c) => [c, c]) })}
      ${campo('Combustível', 'combustivel', v.combustivel || 'Flex', { opcoes: ['Flex', 'Gasolina', 'Diesel', 'Híbrido', 'Elétrico'].map((c) => [c, c]) })}
      ${campo('Câmbio', 'cambio', v.cambio || 'Automático', { opcoes: ['Automático', 'Manual', 'CVT'].map((c) => [c, c]) })}
      ${campo('Placa', 'placa', v.placa || '', { dica: 'Obrigatória para seminovos', attrs: 'maxlength="8" data-mascara="upper" autocomplete="off"' })}
      ${campo('Chassi', 'chassi', v.chassi || '', { req: 1, dica: '17 caracteres', attrs: 'maxlength="17" data-mascara="upper" autocomplete="off"' })}
      ${campo('Foto (link da imagem)', 'foto', v.foto || '', { inteiro: 1, dica: 'Opcional. Cole o endereço de uma foto (https://…). Sem foto, aparece a ilustração na cor do carro.', attrs: 'maxlength="500" placeholder="https://…" autocomplete="off" inputmode="url"' })}
    </div>
    <datalist id="marcas">${['BYD', 'Chevrolet', 'Fiat', 'Ford', 'Honda', 'Hyundai', 'Jeep', 'Nissan', 'Peugeot', 'Renault', 'Toyota', 'Volkswagen'].map((m) => `<option value="${m}">`).join('')}</datalist>`,
    aoEnviar: async (f) => {
      const dados = R.normalizarVeiculo({ ...f, id: v.id });
      const erros = R.validarVeiculo(dados, state.veiculos);
      if (R.temErros(erros)) throw new R.ValidationError(erros);
      await api.salvarVeiculo(dados);
      toast(editando ? 'Veículo atualizado.' : 'Veículo cadastrado no estoque.');
      await recarregar();
    },
  });
}

function formReserva(id) {
  const v = porId(state.veiculos, id);
  if (!state.clientes.length) return toast('Cadastre um cliente antes de reservar.', 'erro');
  abrirDrawer({
    titulo: `Reservar ${nomeVeiculo(v)}`,
    botao: 'Confirmar reserva',
    corpo: `<p class="info">${icon('clock')}A reserva vale por <strong>${R.RESERVA_HORAS} horas</strong>. Depois disso o veículo volta a ficar disponível automaticamente.</p>
      ${campo('Cliente', 'cliente_id', '', { req: 1, opcoes: [['', 'Selecione o cliente…'], ...clientesOrdenados().map((c) => [c.id, `${c.nome} · ${R.fmtCPF(c.cpf)}`])] })}`,
    aoEnviar: async (f) => {
      if (!f.cliente_id) throw new R.ValidationError({ cliente_id: 'Escolha o cliente.' });
      await api.reservar(id, f.cliente_id);
      toast('Reserva registrada por 48 horas.');
      await recarregar();
    },
  });
}

/* ---------------- Clientes ---------------- */
const clientesOrdenados = () => [...state.clientes].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));

function listaClientes() {
  const t = state.buscaCliente.trim().toLowerCase();
  const td = R.soDigitos(t);
  const lista = clientesOrdenados().filter((c) => !t || c.nome.toLowerCase().includes(t) || (td && c.cpf.includes(td)) || c.cidade.toLowerCase().includes(t));
  if (!lista.length) return `<div class="vazio grande">${icon('users')}<p>Nenhum cliente encontrado.</p></div>`;
  return `<div class="tabela-wrap"><table class="tabela">
    <thead><tr><th>Cliente</th><th>CPF</th><th>Telefone</th><th>Cidade</th><th>Interesse</th><th class="num">Compras</th><th><span class="sr">Ações</span></th></tr></thead>
    <tbody>${lista.map((c) => {
      const compras = state.vendas.filter((s) => s.cliente_id === c.id && s.status === 'concluida').length;
      return `<tr>
        <td data-rotulo="Cliente"><strong>${esc(c.nome)}</strong>${c.email ? `<small>${esc(c.email)}</small>` : ''}</td>
        <td data-rotulo="CPF" class="mono">${R.fmtCPF(c.cpf)}</td>
        <td data-rotulo="Telefone">${R.fmtTel(c.telefone)}</td>
        <td data-rotulo="Cidade">${esc(c.cidade || '—')}</td>
        <td data-rotulo="Interesse">${esc(c.interesse || '—')}</td>
        <td data-rotulo="Compras" class="num">${compras ? `<span class="chip ok">${compras}</span>` : '0'}</td>
        <td class="acoes-linha">
          <button class="icon-btn" data-acao="editar-cliente" data-id="${c.id}" aria-label="Editar ${esc(c.nome)}" title="Editar">${icon('pencil')}</button>
          ${ehGerente() ? `<button class="icon-btn perigo" data-acao="excluir-cliente" data-id="${c.id}" aria-label="Excluir ${esc(c.nome)}" title="Excluir">${icon('trash')}</button>` : ''}
        </td></tr>`;
    }).join('')}</tbody></table></div>`;
}

function pgClientes() {
  return `
  ${cabecalho('Clientes', `${state.clientes.length} cadastrados`, `<button class="btn primario" data-acao="novo-cliente">${icon('plus')}Novo cliente</button>`)}
  <div class="filtros"><label class="busca">${icon('search')}<input type="search" placeholder="Buscar por nome, CPF ou cidade…" value="${esc(state.buscaCliente)}" data-busca="clientes" aria-label="Buscar clientes"></label></div>
  <div id="lista">${listaClientes()}</div>`;
}

function formCliente(c = {}) {
  const editando = Boolean(c.id);
  abrirDrawer({
    titulo: editando ? 'Editar cliente' : 'Novo cliente',
    botao: editando ? 'Salvar alterações' : 'Cadastrar cliente',
    corpo: `<div class="grade2">
      ${campo('Nome completo', 'nome', c.nome, { req: 1, inteiro: 1, attrs: 'autocomplete="off"' })}
      ${campo('CPF', 'cpf', c.cpf ? R.fmtCPF(c.cpf) : '', { req: 1, attrs: 'inputmode="numeric" data-mascara="cpf" placeholder="000.000.000-00"' })}
      ${campo('Telefone / WhatsApp', 'telefone', c.telefone ? R.fmtTel(c.telefone) : '', { req: 1, attrs: 'inputmode="tel" data-mascara="tel" placeholder="(11) 90000-0000"' })}
      ${campo('E-mail', 'email', c.email, { tipo: 'email', attrs: 'autocomplete="off"' })}
      ${campo('Cidade', 'cidade', c.cidade)}
      ${campo('Interesse', 'interesse', c.interesse, { inteiro: 1, tipo: 'textarea', attrs: 'placeholder="Ex.: SUV automático até R$ 150 mil"' })}
    </div>`,
    aoEnviar: async (f) => {
      const dados = R.normalizarCliente({ ...f, id: c.id });
      const erros = R.validarCliente(dados, state.clientes);
      if (R.temErros(erros)) throw new R.ValidationError(erros);
      await api.salvarCliente(dados);
      toast(editando ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      await recarregar();
    },
  });
}

/* ---------------- Vendas ---------------- */
function listaVendas() {
  const t = state.buscaVenda.trim().toLowerCase();
  const lista = state.vendas.filter((s) => {
    if (!t) return true;
    const v = porId(state.veiculos, s.veiculo_id);
    const c = porId(state.clientes, s.cliente_id);
    return `${nomeVeiculo(v)} ${v?.placa || ''} ${c?.nome || ''} ${s.vendedor_nome}`.toLowerCase().includes(t);
  });
  if (!lista.length) return `<div class="vazio grande">${icon('receipt')}<p>Nenhuma venda encontrada.</p></div>`;
  return `<div class="tabela-wrap"><table class="tabela">
    <thead><tr><th>Data</th><th>Veículo</th><th>Cliente</th><th>Vendedor</th><th>Pagamento</th><th class="num">Valor</th><th class="num">Desc.</th><th class="num">Comissão</th><th>Status</th><th><span class="sr">Ações</span></th></tr></thead>
    <tbody>${lista.map((s) => {
      const v = porId(state.veiculos, s.veiculo_id);
      const c = porId(state.clientes, s.cliente_id);
      const pag = s.forma_pagamento === 'financiamento' ? `Financ. ${s.parcelas}x<small>entrada ${brl(s.entrada)}</small>` : R.FORMAS[s.forma_pagamento];
      return `<tr class="${s.status === 'cancelada' ? 'cancelada' : ''}">
        <td data-rotulo="Data">${dataBR(s.created_at)}</td>
        <td data-rotulo="Veículo"><strong>${esc(nomeVeiculo(v))}</strong><small>${esc(v ? `${v.ano_fab}/${v.ano_modelo} · ${v.placa || '0 km'}` : '')}</small></td>
        <td data-rotulo="Cliente">${esc(c?.nome || '—')}</td>
        <td data-rotulo="Vendedor">${esc(s.vendedor_nome)}</td>
        <td data-rotulo="Pagamento">${pag}</td>
        <td data-rotulo="Valor" class="num"><strong>${brl(s.valor_final)}</strong></td>
        <td data-rotulo="Desconto" class="num">${Number(s.desconto_pct).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%</td>
        <td data-rotulo="Comissão" class="num">${brl(s.comissao)}</td>
        <td data-rotulo="Status">${s.status === 'concluida' ? '<span class="chip ok">Concluída</span>' : `<span class="chip neutro" title="${esc(s.motivo_cancelamento || '')}">Cancelada</span>`}</td>
        <td class="acoes-linha">${s.status === 'concluida' && ehGerente() ? `<button class="icon-btn perigo" data-acao="cancelar-venda" data-id="${s.id}" title="Cancelar venda" aria-label="Cancelar venda">${icon('ban')}</button>` : ''}</td>
      </tr>`;
    }).join('')}</tbody></table></div>`;
}

function pgVendas() {
  const concl = state.vendas.filter((s) => s.status === 'concluida');
  return `
  ${cabecalho('Vendas', `${concl.length} concluídas · ${brl(soma(concl.map((s) => s.valor_final)))} no total`, `<button class="btn primario" data-acao="nova-venda">${icon('tag')}Registrar venda</button>`)}
  <div class="filtros"><label class="busca">${icon('search')}<input type="search" placeholder="Buscar por veículo, placa, cliente ou vendedor…" value="${esc(state.buscaVenda)}" data-busca="vendas" aria-label="Buscar vendas"></label></div>
  <div id="lista">${listaVendas()}</div>`;
}

function formVenda(veiculoId) {
  const vendaveis = state.veiculos.filter((v) => v.status !== 'vendido');
  if (!vendaveis.length) return toast('Não há veículos disponíveis para venda.', 'erro');
  if (!state.clientes.length) return toast('Cadastre um cliente antes de registrar a venda.', 'erro');
  const pre = veiculoId ? porId(state.veiculos, veiculoId) : null;
  const limite = R.LIMITE_DESCONTO[state.user.papel];

  const atualizar = (form, e) => {
    const veiculo = porId(state.veiculos, form.veiculo_id.value);
    if (e?.target === form.veiculo_id) {
      if (veiculo) form.valor_final.value = veiculo.preco;
      if (veiculo?.status === 'reservado') form.cliente_id.value = veiculo.reservado_para;
    }
    const fin = form.forma_pagamento.value === 'financiamento';
    form.querySelector('.financ').hidden = !fin;
    const valor = Number(form.valor_final.value);
    const resumo = form.querySelector('#resumo');
    if (!veiculo) { resumo.innerHTML = '<p class="muted">Escolha um veículo para ver o resumo.</p>'; return; }
    const c = R.calcularVenda(veiculo.preco, valor);
    const estourou = c.descontoPct > limite;
    const acima = valor > veiculo.preco;
    const entrada = Number(form.entrada.value) || 0;
    resumo.innerHTML = `
      <div class="linha"><span>Preço de tabela</span><strong>${brl(veiculo.preco)}</strong></div>
      <div class="linha ${estourou || acima ? 'ruim' : ''}"><span>Desconto</span><strong>${acima ? 'acima da tabela' : `${brl(Math.max(c.descontoValor, 0))} (${Math.max(c.descontoPct, 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%)`}</strong></div>
      <div class="medidor" aria-hidden="true"><div style="width:${Math.min(Math.max(c.descontoPct, 0) / R.LIMITE_DESCONTO.gerente, 1) * 100}%" class="${estourou ? 'ruim' : ''}"></div><span class="marca-limite" style="left:${(limite / R.LIMITE_DESCONTO.gerente) * 100}%"></span></div>
      <p class="dica-limite">Seu limite de desconto: <strong>${limite}%</strong>${state.user.papel === 'vendedor' ? ' — acima disso, chame o gerente.' : ''}</p>
      ${fin ? `<div class="linha"><span>Valor financiado</span><strong>${brl(Math.max(valor - entrada, 0))}</strong></div>` : ''}
      <div class="linha total"><span>Comissão do vendedor (1%)</span><strong>${brl(c.comissao)}</strong></div>`;
  };

  abrirDrawer({
    titulo: 'Registrar venda',
    botao: 'Confirmar venda',
    corpo: `
      ${campo('Veículo', 'veiculo_id', pre?.id || '', { req: 1, opcoes: [['', 'Selecione o veículo…'], ...vendaveis.map((v) => [v.id, `${nomeVeiculo(v)} ${v.ano_fab}/${v.ano_modelo} · ${v.placa || '0 km'} · ${brl(v.preco)}${v.status === 'reservado' ? ' (reservado)' : ''}`])] })}
      ${campo('Cliente', 'cliente_id', pre?.status === 'reservado' ? pre.reservado_para : '', { req: 1, opcoes: [['', 'Selecione o cliente…'], ...clientesOrdenados().map((c) => [c.id, `${c.nome} · ${R.fmtCPF(c.cpf)}`])] })}
      <div class="grade2">
        ${campo('Valor final (R$)', 'valor_final', pre?.preco ?? '', { req: 1, tipo: 'number', attrs: 'min="0" step="any" inputmode="decimal"' })}
        ${campo('Forma de pagamento', 'forma_pagamento', 'avista', { req: 1, opcoes: Object.entries(R.FORMAS) })}
      </div>
      <div class="grade2 financ" hidden>
        ${campo('Entrada (R$)', 'entrada', '', { req: 1, tipo: 'number', attrs: 'min="0" step="any" inputmode="decimal"', dica: 'Mínimo de 20%' })}
        ${campo('Parcelas', 'parcelas', '48', { req: 1, tipo: 'number', attrs: `min="${R.PARCELAS_MIN}" max="${R.PARCELAS_MAX}" step="1"`, dica: `${R.PARCELAS_MIN} a ${R.PARCELAS_MAX}` })}
      </div>
      <div class="resumo" id="resumo" aria-live="polite"></div>`,
    aoDigitar: atualizar,
    aoEnviar: async (f) => {
      const dados = R.normalizarVenda(f);
      const veiculo = porId(state.veiculos, dados.veiculo_id);
      const cliente = porId(state.clientes, dados.cliente_id);
      const erros = R.validarVenda(dados, { veiculo, cliente, papel: state.user.papel });
      if (R.temErros(erros)) throw new R.ValidationError(erros);
      await api.registrarVenda(dados, state.user);
      toast(`Venda registrada! ${nomeVeiculo(veiculo)} saiu do estoque.`);
      await recarregar();
    },
  });
}

function formCancelarVenda(id) {
  const s = porId(state.vendas, id);
  const v = porId(state.veiculos, s.veiculo_id);
  abrirDrawer({
    titulo: 'Cancelar venda',
    botao: 'Cancelar venda',
    perigo: true,
    corpo: `<p class="confirm-texto">A venda de <strong>${esc(nomeVeiculo(v))}</strong> por <strong>${brl(s.valor_final)}</strong> será cancelada e o veículo voltará ao estoque como disponível. O registro fica no histórico.</p>
      ${campo('Motivo do cancelamento', 'motivo', '', { req: 1, tipo: 'textarea', attrs: 'placeholder="Ex.: financiamento reprovado pelo banco"' })}`,
    aoEnviar: async (f) => {
      await api.cancelarVenda(id, f.motivo, state.user);
      toast('Venda cancelada. Veículo de volta ao estoque.');
      await recarregar();
    },
  });
}

/* ---------------- eventos globais ---------------- */
const ACOES = {
  sair: async () => { await api.logout(); state.user = null; history.replaceState(null, '', location.pathname); renderLogin(); },
  restaurar: () => confirmar({
    titulo: 'Restaurar dados de exemplo',
    texto: 'Todos os veículos, clientes e vendas deste navegador serão substituídos pelos dados de exemplo.',
    botao: 'Restaurar',
    acao: async () => { await api.restaurarExemplo(); toast('Dados de exemplo restaurados.'); await recarregar(); },
  }),
  'novo-veiculo': () => formVeiculo(),
  'editar-veiculo': (id) => formVeiculo(porId(state.veiculos, id)),
  'excluir-veiculo': (id) => {
    const v = porId(state.veiculos, id);
    confirmar({
      titulo: 'Excluir veículo',
      texto: `Excluir <strong>${esc(nomeVeiculo(v))}</strong> (${esc(v.placa || v.chassi)}) do estoque? Essa ação não pode ser desfeita.`,
      botao: 'Excluir veículo',
      acao: async () => { await api.excluirVeiculo(id, state.user); toast('Veículo excluído.'); await recarregar(); },
    });
  },
  reservar: (id) => formReserva(id),
  liberar: async (id) => {
    try { await api.liberarReserva(id); toast('Reserva liberada.'); await recarregar(); } catch (e) { toast(e.message, 'erro'); }
  },
  vender: (id) => formVenda(id),
  'nova-venda': () => formVenda(),
  'cancelar-venda': (id) => formCancelarVenda(id),
  'novo-cliente': () => formCliente(),
  'editar-cliente': (id) => formCliente(porId(state.clientes, id)),
  'excluir-cliente': (id) => {
    const c = porId(state.clientes, id);
    if (state.vendas.some((s) => s.cliente_id === id)) return toast('Cliente com vendas registradas não pode ser excluído.', 'erro');
    confirmar({
      titulo: 'Excluir cliente',
      texto: `Excluir <strong>${esc(c.nome)}</strong>? Reservas em nome dele serão liberadas.`,
      botao: 'Excluir cliente',
      acao: async () => { await api.excluirCliente(id, state.user); toast('Cliente excluído.'); await recarregar(); },
    });
  },
  'filtro-status': (_, el) => {
    state.filtro.status = el.dataset.valor;
    document.getElementById('conteudo').innerHTML = pgEstoque();
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-acao]');
  if (!el) return;
  ACOES[el.dataset.acao]?.(el.dataset.id, el);
});

document.addEventListener('input', (e) => {
  const m = e.target.closest('[data-mascara]');
  if (m) m.value = MASCARAS[m.dataset.mascara](m.value);
  const b = e.target.closest('[data-busca]');
  if (!b) return;
  const alvo = { estoque: () => { state.filtro.q = b.value; return listaEstoque(); }, clientes: () => { state.buscaCliente = b.value; return listaClientes(); }, vendas: () => { state.buscaVenda = b.value; return listaVendas(); } };
  document.getElementById('lista').innerHTML = alvo[b.dataset.busca]();
});

document.addEventListener('change', (e) => {
  if (e.target.matches('[data-filtro="condicao"]')) {
    state.filtro.condicao = e.target.value;
    document.getElementById('lista').innerHTML = listaEstoque();
  }
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharDrawer(); });
window.addEventListener('hashchange', () => { fecharDrawer(); render(); window.scrollTo(0, 0); });

/* ---------------- início ---------------- */
(async function iniciar() {
  try {
    // Links de apresentação (só no modo demonstração): ?demo=gerente&abrir=nova-venda#/vendas
    const qs = new URLSearchParams(location.search);
    if (api.modo === 'local' && qs.get('demo')) {
      const u = api.usuariosDemo.find((x) => x.papel === qs.get('demo'));
      if (u) await api.login(u.email, u.senha);
    }
    state.user = await api.usuarioAtual();
    if (state.user) await carregar();
    render();
    const abrir = qs.get('abrir');
    if (state.user && abrir && ['novo-veiculo', 'novo-cliente', 'nova-venda'].includes(abrir)) {
      if (abrir === 'nova-venda' && qs.get('veiculo')) formVenda(qs.get('veiculo'));
      else ACOES[abrir]();
    }
  } catch (err) {
    console.error(err);
    app.innerHTML = `<div class="erro-geral"><h1>Não foi possível iniciar</h1><p>${esc(err.message)}</p></div>`;
  }
})();
