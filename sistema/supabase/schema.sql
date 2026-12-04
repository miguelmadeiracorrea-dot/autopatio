-- =====================================================================
-- AutoPátio — esquema do banco (Supabase / PostgreSQL)
-- Como usar: Supabase → SQL Editor → New query → cole tudo → Run.
-- =====================================================================

-- ---------- Perfis (vendedor / gerente), ligados ao login do Supabase Auth
create table if not exists public.perfis (
  id    uuid primary key references auth.users (id) on delete cascade,
  nome  text not null,
  papel text not null default 'vendedor' check (papel in ('vendedor', 'gerente'))
);

-- ---------- Clientes
create table if not exists public.clientes (
  id         uuid primary key default gen_random_uuid(),
  nome       text not null check (char_length(nome) >= 5),
  cpf        char(11) not null unique check (cpf ~ '^[0-9]{11}$'),
  telefone   text not null check (telefone ~ '^[0-9]{10,11}$'),
  email      text,
  cidade     text,
  interesse  text,
  created_at timestamptz not null default now()
);

-- ---------- Veículos (estoque)
create table if not exists public.veiculos (
  id             uuid primary key default gen_random_uuid(),
  condicao       text not null check (condicao in ('novo', 'seminovo')),
  marca          text not null,
  modelo         text not null,
  versao         text,
  ano_fab        int  not null check (ano_fab >= 1990),
  ano_modelo     int  not null,
  km             int  not null default 0 check (km >= 0),
  cor            text,
  combustivel    text,
  cambio         text,
  placa          text unique check (placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
  chassi         char(17) not null unique check (chassi ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  preco          numeric(12, 2) not null check (preco > 0),
  foto           text check (foto is null or (char_length(foto) <= 500 and foto ~* '^(https?://|img/)')),
  status        text not null default 'disponivel' check (status in ('disponivel', 'reservado', 'vendido')),
  reservado_para uuid references public.clientes (id) on delete set null,
  reservado_ate  timestamptz,
  created_at     timestamptz not null default now(),
  check (ano_modelo between ano_fab and ano_fab + 1),
  check (condicao = 'novo' and km <= 100 or condicao = 'seminovo' and km > 0 and placa is not null)
);
-- bancos criados antes da coluna de foto
alter table public.veiculos add column if not exists foto text
  check (foto is null or (char_length(foto) <= 500 and foto ~* '^(https?://|img/)'));

-- ---------- Vendas
create table if not exists public.vendas (
  id                  uuid primary key default gen_random_uuid(),
  veiculo_id          uuid not null references public.veiculos (id),
  cliente_id          uuid not null references public.clientes (id),
  vendedor_id         uuid references public.perfis (id),
  vendedor_nome       text not null,
  preco_tabela        numeric(12, 2) not null,
  valor_final         numeric(12, 2) not null check (valor_final > 0),
  desconto_pct        numeric(5, 2) not null,
  forma_pagamento     text not null check (forma_pagamento in ('avista', 'financiamento', 'consorcio')),
  entrada             numeric(12, 2) not null default 0,
  parcelas            int,
  comissao            numeric(12, 2) not null,
  status              text not null default 'concluida' check (status in ('concluida', 'cancelada')),
  created_at          timestamptz not null default now(),
  cancelada_em        timestamptz,
  motivo_cancelamento text
);
-- um veículo só pode ter UMA venda ativa
create unique index if not exists vendas_um_ativa_por_veiculo on public.vendas (veiculo_id) where status = 'concluida';

-- =====================================================================
-- Funções de regra de negócio (executam no servidor, com transação)
-- =====================================================================
create or replace function public.papel_atual() returns text
language sql stable security definer set search_path = public as $$
  select papel from perfis where id = auth.uid()
$$;

-- cria o perfil automaticamente quando um usuário é cadastrado no Auth
create or replace function public.criar_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfis (id, nome, papel)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nome', split_part(new.email, '@', 1)), 'vendedor');
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- RN07: reservas vencidas voltam a ficar disponíveis
create or replace function public.expirar_reservas() returns void
language sql security definer set search_path = public as $$
  update veiculos set status = 'disponivel', reservado_para = null, reservado_ate = null
  where status = 'reservado' and reservado_ate < now();
$$;

-- RN06: reserva de 48 h, só para veículo disponível
create or replace function public.reservar_veiculo(p_veiculo uuid, p_cliente uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Faça login.'; end if;
  if not exists (select 1 from clientes where id = p_cliente) then raise exception 'Cliente não encontrado.'; end if;
  update veiculos set status = 'reservado', reservado_para = p_cliente, reservado_ate = now() + interval '48 hours'
  where id = p_veiculo and status = 'disponivel';
  if not found then raise exception 'Só é possível reservar veículos disponíveis.'; end if;
end $$;

-- RN03, RN04, RN05, RN08, RN09: registra a venda e baixa o estoque na mesma transação
create or replace function public.registrar_venda(
  p_veiculo uuid, p_cliente uuid, p_valor numeric, p_forma text,
  p_entrada numeric default 0, p_parcelas int default null
) returns public.vendas
language plpgsql security definer set search_path = public as $$
declare
  v        veiculos;
  perf     perfis;
  limite   numeric;
  desc_pct numeric;
  nova     vendas;
begin
  select * into perf from perfis where id = auth.uid();
  if perf.id is null then raise exception 'Usuário sem perfil. Faça login novamente.'; end if;

  select * into v from veiculos where id = p_veiculo for update;   -- trava o veículo
  if v.id is null then raise exception 'Veículo não encontrado.'; end if;
  if v.status = 'vendido' then raise exception 'Este veículo já foi vendido.'; end if;
  if v.status = 'reservado' and v.reservado_ate > now() and v.reservado_para is distinct from p_cliente then
    raise exception 'Veículo reservado para outro cliente.';
  end if;
  if not exists (select 1 from clientes where id = p_cliente) then raise exception 'Cliente não encontrado.'; end if;
  if p_valor is null or p_valor <= 0 or p_valor > v.preco then raise exception 'Valor da venda inválido.'; end if;

  desc_pct := round((v.preco - p_valor) / v.preco * 100, 2);
  limite := case perf.papel when 'gerente' then 10 else 5 end;
  if desc_pct > limite then
    raise exception 'Desconto de % por cento acima do limite do seu perfil (% por cento).', desc_pct, limite;
  end if;

  if p_forma not in ('avista', 'financiamento', 'consorcio') then raise exception 'Forma de pagamento inválida.'; end if;
  if p_forma = 'financiamento' then
    if p_entrada is null or p_entrada < p_valor * 0.2 or p_entrada >= p_valor then
      raise exception 'A entrada deve ser de no mínimo 20%% e menor que o valor total.';
    end if;
    if p_parcelas is null or p_parcelas not between 12 and 60 then raise exception 'Parcelas entre 12 e 60.'; end if;
  else
    p_entrada := 0;
    p_parcelas := null;
  end if;

  insert into vendas (veiculo_id, cliente_id, vendedor_id, vendedor_nome, preco_tabela, valor_final,
                      desconto_pct, forma_pagamento, entrada, parcelas, comissao)
  values (v.id, p_cliente, perf.id, perf.nome, v.preco, p_valor,
          desc_pct, p_forma, p_entrada, p_parcelas, round(p_valor * 0.01, 2))
  returning * into nova;

  update veiculos set status = 'vendido', reservado_para = null, reservado_ate = null where id = v.id;
  return nova;
end $$;

-- RN10: só o gerente cancela; o veículo volta ao estoque
create or replace function public.cancelar_venda(p_venda uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare vd vendas;
begin
  if papel_atual() is distinct from 'gerente' then raise exception 'Apenas o gerente pode cancelar vendas.'; end if;
  if coalesce(char_length(trim(p_motivo)), 0) < 5 then raise exception 'Informe o motivo do cancelamento.'; end if;
  select * into vd from vendas where id = p_venda for update;
  if vd.id is null or vd.status <> 'concluida' then raise exception 'Venda não encontrada ou já cancelada.'; end if;
  update vendas set status = 'cancelada', cancelada_em = now(), motivo_cancelamento = trim(p_motivo) where id = p_venda;
  update veiculos set status = 'disponivel' where id = vd.veiculo_id;
end $$;

-- =====================================================================
-- Segurança (Row Level Security)
-- =====================================================================
alter table public.perfis   enable row level security;
alter table public.clientes enable row level security;
alter table public.veiculos enable row level security;
alter table public.vendas   enable row level security;

drop policy if exists perfis_ler on public.perfis;
create policy perfis_ler on public.perfis for select to authenticated using (true);

drop policy if exists clientes_ler on public.clientes;
drop policy if exists clientes_inserir on public.clientes;
drop policy if exists clientes_editar on public.clientes;
drop policy if exists clientes_excluir on public.clientes;
create policy clientes_ler     on public.clientes for select to authenticated using (true);
create policy clientes_inserir on public.clientes for insert to authenticated with check (true);
create policy clientes_editar  on public.clientes for update to authenticated using (true) with check (true);
create policy clientes_excluir on public.clientes for delete to authenticated using (papel_atual() = 'gerente');

drop policy if exists veiculos_ler on public.veiculos;
drop policy if exists veiculos_inserir on public.veiculos;
drop policy if exists veiculos_editar on public.veiculos;
drop policy if exists veiculos_excluir on public.veiculos;
create policy veiculos_ler     on public.veiculos for select to authenticated using (true);
create policy veiculos_inserir on public.veiculos for insert to authenticated with check (status = 'disponivel');
-- edição direta não pode marcar como vendido (isso só acontece pela função registrar_venda)
create policy veiculos_editar  on public.veiculos for update to authenticated using (status <> 'vendido') with check (status <> 'vendido');
create policy veiculos_excluir on public.veiculos for delete to authenticated using (status <> 'vendido' and papel_atual() = 'gerente');

-- vendas: só leitura direta; gravação apenas pelas funções acima
drop policy if exists vendas_ler on public.vendas;
create policy vendas_ler on public.vendas for select to authenticated using (true);

grant execute on function public.registrar_venda(uuid, uuid, numeric, text, numeric, int) to authenticated;
grant execute on function public.cancelar_venda(uuid, text) to authenticated;
grant execute on function public.reservar_veiculo(uuid, uuid) to authenticated;
grant execute on function public.expirar_reservas() to authenticated;

-- =====================================================================
-- Depois de criar os usuários em Authentication → Users, promova o gerente:
--   update public.perfis set papel = 'gerente', nome = 'Carla Mendes' where id =
--     (select id from auth.users where email = 'email-do-gerente@exemplo.com');
-- =====================================================================
