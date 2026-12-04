// Camada de dados: usa o Supabase quando config.js estiver preenchido;
// caso contrário roda em modo demonstração, salvando no localStorage.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { seed, USUARIOS_DEMO } from './seed.js';
import * as R from './rules.js';

const CAMPOS_VEICULO = ['condicao', 'marca', 'modelo', 'versao', 'ano_fab', 'ano_modelo', 'km', 'cor', 'combustivel', 'cambio', 'placa', 'chassi', 'preco', 'foto'];
const CAMPOS_CLIENTE = ['nome', 'cpf', 'telefone', 'email', 'cidade', 'interesse'];
const pick = (obj, campos) => Object.fromEntries(campos.map((c) => [c, obj[c] ?? null]));

function garantir(erros) {
  if (R.temErros(erros)) throw new R.ValidationError(erros);
}

/* =========================================================
   Modo demonstração (localStorage)
   ========================================================= */
function localApi() {
  const KEY = 'autopatio:dados:v2';
  const SESSAO = 'autopatio:sessao';
  const carregar = () => {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      try { return JSON.parse(raw); } catch { /* dados corrompidos: recria */ }
    }
    const d = seed();
    localStorage.setItem(KEY, JSON.stringify(d));
    return d;
  };
  let db = carregar();
  const salvar = () => localStorage.setItem(KEY, JSON.stringify(db));
  const novoId = () => crypto.randomUUID();
  const agora = () => new Date().toISOString();
  const semSenha = ({ senha, ...u }) => u;
  const acharVeiculo = (id) => {
    const v = db.veiculos.find((x) => x.id === id);
    if (!v) throw new Error('Veículo não encontrado.');
    return v;
  };

  return {
    modo: 'local',
    usuariosDemo: USUARIOS_DEMO,

    async login(email, senha) {
      const u = db.usuarios.find((x) => x.email === email.trim().toLowerCase() && x.senha === senha);
      if (!u) throw new Error('E-mail ou senha incorretos.');
      sessionStorage.setItem(SESSAO, u.id);
      return semSenha(u);
    },
    async logout() { sessionStorage.removeItem(SESSAO); },
    async usuarioAtual() {
      const u = db.usuarios.find((x) => x.id === sessionStorage.getItem(SESSAO));
      return u ? semSenha(u) : null;
    },

    async expirarReservas() {
      let mudou = false;
      for (const v of db.veiculos) {
        if (R.reservaExpirada(v)) {
          Object.assign(v, { status: 'disponivel', reservado_para: null, reservado_ate: null });
          mudou = true;
        }
      }
      if (mudou) salvar();
    },

    async listar(tabela) {
      return structuredClone(db[tabela]).sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    },

    async salvarVeiculo(dados) {
      garantir(R.validarVeiculo(dados, db.veiculos));
      if (dados.id) {
        const v = acharVeiculo(dados.id);
        if (v.status === 'vendido') throw new Error('Veículo vendido não pode ser alterado.');
        Object.assign(v, pick(dados, CAMPOS_VEICULO));
      } else {
        db.veiculos.push({ id: novoId(), ...pick(dados, CAMPOS_VEICULO), status: 'disponivel', reservado_para: null, reservado_ate: null, created_at: agora() });
      }
      salvar();
    },

    async excluirVeiculo(id, usuario) {
      const v = acharVeiculo(id);
      if (usuario.papel !== 'gerente') throw new Error('Apenas o gerente pode excluir veículos.');
      if (v.status === 'vendido') throw new Error('Veículo vendido não pode ser excluído (histórico de venda).');
      db.veiculos = db.veiculos.filter((x) => x.id !== id);
      salvar();
    },

    async reservar(veiculoId, clienteId) {
      const v = acharVeiculo(veiculoId);
      if (v.status !== 'disponivel') throw new Error('Só é possível reservar veículos disponíveis.');
      if (!db.clientes.some((c) => c.id === clienteId)) throw new R.ValidationError({ cliente_id: 'Escolha o cliente.' });
      Object.assign(v, {
        status: 'reservado',
        reservado_para: clienteId,
        reservado_ate: new Date(Date.now() + R.RESERVA_HORAS * 3600e3).toISOString(),
      });
      salvar();
    },

    async liberarReserva(veiculoId) {
      const v = acharVeiculo(veiculoId);
      if (v.status !== 'reservado') throw new Error('Este veículo não está reservado.');
      Object.assign(v, { status: 'disponivel', reservado_para: null, reservado_ate: null });
      salvar();
    },

    async salvarCliente(dados) {
      garantir(R.validarCliente(dados, db.clientes));
      if (dados.id) {
        const c = db.clientes.find((x) => x.id === dados.id);
        if (!c) throw new Error('Cliente não encontrado.');
        Object.assign(c, pick(dados, CAMPOS_CLIENTE));
      } else {
        db.clientes.push({ id: novoId(), ...pick(dados, CAMPOS_CLIENTE), created_at: agora() });
      }
      salvar();
    },

    async excluirCliente(id, usuario) {
      if (usuario.papel !== 'gerente') throw new Error('Apenas o gerente pode excluir clientes.');
      if (db.vendas.some((s) => s.cliente_id === id)) throw new Error('Cliente com vendas registradas não pode ser excluído.');
      db.veiculos.forEach((v) => {
        if (v.reservado_para === id) Object.assign(v, { status: 'disponivel', reservado_para: null, reservado_ate: null });
      });
      db.clientes = db.clientes.filter((c) => c.id !== id);
      salvar();
    },

    async registrarVenda(dados, usuario) {
      const veiculo = db.veiculos.find((x) => x.id === dados.veiculo_id);
      const cliente = db.clientes.find((x) => x.id === dados.cliente_id);
      garantir(R.validarVenda(dados, { veiculo, cliente, papel: usuario.papel }));
      const calc = R.calcularVenda(veiculo.preco, dados.valor_final);
      db.vendas.push({
        id: novoId(),
        veiculo_id: veiculo.id,
        cliente_id: cliente.id,
        vendedor_id: usuario.id,
        vendedor_nome: usuario.nome,
        preco_tabela: veiculo.preco,
        valor_final: dados.valor_final,
        desconto_pct: calc.descontoPct,
        forma_pagamento: dados.forma_pagamento,
        entrada: dados.entrada,
        parcelas: dados.parcelas,
        comissao: calc.comissao,
        status: 'concluida',
        created_at: agora(),
        cancelada_em: null,
        motivo_cancelamento: null,
      });
      Object.assign(veiculo, { status: 'vendido', reservado_para: null, reservado_ate: null });
      salvar();
    },

    async cancelarVenda(id, motivo, usuario) {
      if (usuario.papel !== 'gerente') throw new Error('Apenas o gerente pode cancelar vendas.');
      if (String(motivo).trim().length < 5) throw new R.ValidationError({ motivo: 'Descreva o motivo (mín. 5 caracteres).' });
      const s = db.vendas.find((x) => x.id === id);
      if (!s || s.status !== 'concluida') throw new Error('Venda não encontrada ou já cancelada.');
      Object.assign(s, { status: 'cancelada', cancelada_em: agora(), motivo_cancelamento: String(motivo).trim() });
      const v = db.veiculos.find((x) => x.id === s.veiculo_id);
      if (v) v.status = 'disponivel';
      salvar();
    },

    async restaurarExemplo() {
      localStorage.removeItem(KEY);
      db = carregar();
    },
  };
}

/* =========================================================
   Supabase (PostgreSQL + Auth) — ver supabase/schema.sql
   ========================================================= */
async function supabaseApi() {
  const { createClient } = await import('https://esm.sh/@supabase/supabase-js@2');
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

  const traduzir = (error) => {
    if (error.code === '23505') {
      if (/chassi/.test(error.message)) return new R.ValidationError({ chassi: 'Já existe um veículo com este chassi.' });
      if (/placa/.test(error.message)) return new R.ValidationError({ placa: 'Esta placa já está cadastrada.' });
      if (/cpf/.test(error.message)) return new R.ValidationError({ cpf: 'Este CPF já está cadastrado.' });
      return new Error('Registro duplicado.');
    }
    if (error.code === '23503') return new Error('Registro em uso por outra tabela (ex.: cliente com venda).');
    if (error.code === '42501') return new Error('Seu perfil não tem permissão para esta ação.');
    return new Error(error.message || 'Erro ao falar com o banco de dados.');
  };
  const ok = ({ data, error }) => {
    if (error) throw traduzir(error);
    return data;
  };
  const perfil = async (user) => {
    const { data } = await sb.from('perfis').select('nome, papel').eq('id', user.id).maybeSingle();
    return { id: user.id, email: user.email, nome: data?.nome || user.email, papel: data?.papel || 'vendedor' };
  };
  const listaAtual = async (tabela) => ok(await sb.from(tabela).select('*'));

  return {
    modo: 'supabase',

    async login(email, senha) {
      const { data, error } = await sb.auth.signInWithPassword({ email: email.trim(), password: senha });
      if (error) throw new Error('E-mail ou senha incorretos.');
      return perfil(data.user);
    },
    async logout() { await sb.auth.signOut(); },
    async usuarioAtual() {
      const { data } = await sb.auth.getSession();
      return data.session ? perfil(data.session.user) : null;
    },

    async expirarReservas() { await sb.rpc('expirar_reservas'); },

    async listar(tabela) {
      return ok(await sb.from(tabela).select('*').order('created_at', { ascending: false }));
    },

    async salvarVeiculo(dados) {
      garantir(R.validarVeiculo(dados, await listaAtual('veiculos')));
      const row = pick(dados, CAMPOS_VEICULO);
      if (dados.id) ok(await sb.from('veiculos').update(row).eq('id', dados.id).neq('status', 'vendido'));
      else ok(await sb.from('veiculos').insert(row));
    },
    async excluirVeiculo(id, usuario) {
      if (usuario.papel !== 'gerente') throw new Error('Apenas o gerente pode excluir veículos.');
      const apagados = ok(await sb.from('veiculos').delete().eq('id', id).neq('status', 'vendido').select('id'));
      if (!apagados.length) throw new Error('Veículo vendido não pode ser excluído.');
    },
    async reservar(veiculoId, clienteId) {
      if (!clienteId) throw new R.ValidationError({ cliente_id: 'Escolha o cliente.' });
      ok(await sb.rpc('reservar_veiculo', { p_veiculo: veiculoId, p_cliente: clienteId }));
    },
    async liberarReserva(veiculoId) {
      ok(await sb.from('veiculos').update({ status: 'disponivel', reservado_para: null, reservado_ate: null }).eq('id', veiculoId).eq('status', 'reservado'));
    },

    async salvarCliente(dados) {
      garantir(R.validarCliente(dados, await listaAtual('clientes')));
      const row = pick(dados, CAMPOS_CLIENTE);
      if (dados.id) ok(await sb.from('clientes').update(row).eq('id', dados.id));
      else ok(await sb.from('clientes').insert(row));
    },
    async excluirCliente(id, usuario) {
      if (usuario.papel !== 'gerente') throw new Error('Apenas o gerente pode excluir clientes.');
      ok(await sb.from('clientes').delete().eq('id', id));
    },

    async registrarVenda(dados) {
      ok(await sb.rpc('registrar_venda', {
        p_veiculo: dados.veiculo_id,
        p_cliente: dados.cliente_id,
        p_valor: dados.valor_final,
        p_forma: dados.forma_pagamento,
        p_entrada: dados.entrada,
        p_parcelas: dados.parcelas,
      }));
    },
    async cancelarVenda(id, motivo) {
      if (String(motivo).trim().length < 5) throw new R.ValidationError({ motivo: 'Descreva o motivo (mín. 5 caracteres).' });
      ok(await sb.rpc('cancelar_venda', { p_venda: id, p_motivo: motivo }));
    },
  };
}

export const api = SUPABASE_URL && SUPABASE_ANON_KEY ? await supabaseApi() : localApi();
