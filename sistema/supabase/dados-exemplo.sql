-- =====================================================================
-- AutoPátio — dados de exemplo para a apresentação
-- Rode DEPOIS do schema.sql e depois de criar os usuários
-- gerente@autopatio.com e vendedor@autopatio.com. Pode rodar mais de uma vez.
-- =====================================================================

-- remove a venda criada durante o teste do sistema
delete from public.vendas where motivo_cancelamento = 'Teste do sistema';

insert into public.clientes (nome, cpf, telefone, email, cidade, interesse, created_at) values
  ('Marcos Antônio Ribeiro', '52998224725', '11987654321', 'marcos.ribeiro@email.com', 'São Paulo', 'SUV automático até R$ 150 mil', now() - interval '60 days'),
  ('Fernanda Lima Costa',    '15350946056', '11991234567', 'fernanda.costa@email.com', 'Guarulhos', 'Hatch econômico', now() - interval '45 days'),
  ('João Pedro Almeida',     '71460238001', '11976543210', null, 'Osasco', 'Picape para trabalho', now() - interval '30 days'),
  ('Beatriz Nogueira',       '30561729000', '11955550101', 'bia.nogueira@email.com', 'São Paulo', 'Sedã seminovo', now() - interval '20 days'),
  ('Ricardo Tavares Neto',   '86743012580', '1132104455',  'rtavares@empresa.com.br', 'Santo André', 'Elétrico / híbrido', now() - interval '12 days'),
  ('Aline Ferreira Santos',  '49201873603', '11940028922', null, 'São Bernardo do Campo', 'Primeiro carro', now() - interval '4 days'),
  ('Paulo Henrique Duarte',  '28157390460', '11962345678', 'paulo.duarte@email.com', 'Barueri', 'Sedã automático', now() - interval '2 days')
on conflict (cpf) do nothing;

insert into public.veiculos (condicao, marca, modelo, versao, ano_fab, ano_modelo, km, cor, combustivel, cambio, placa, chassi, preco, status, created_at) values
  -- no pátio
  ('seminovo', 'Volkswagen', 'T-Cross', '1.0 TSI Comfortline', 2022, 2023, 31850, 'Branco', 'Flex', 'Automático', 'FTC2B41', '9BWBH6BF4P4012345', 118900, 'disponivel', now() - interval '12 days'),
  ('seminovo', 'Chevrolet', 'Onix', '1.0 Turbo LTZ', 2021, 2022, 42300, 'Prata', 'Flex', 'Automático', 'GHO5C22', '9BGEB48A0NG104567', 79900, 'disponivel', now() - interval '125 days'),
  ('novo', 'Hyundai', 'Creta', '1.0 TGDI Platinum', 2025, 2026, 8, 'Cinza', 'Flex', 'Automático', null, '9BHPC81BBTP220318', 164990, 'disponivel', now() - interval '8 days'),
  ('seminovo', 'Toyota', 'Corolla', '2.0 XEi', 2020, 2021, 58700, 'Preto', 'Flex', 'Automático', 'BRA3E19', '9BRBDWHE5M0187654', 119500, 'disponivel', now() - interval '34 days'),
  ('seminovo', 'Fiat', 'Strada', '1.3 Freedom Cabine Dupla', 2023, 2023, 22100, 'Vermelho', 'Flex', 'Manual', 'RTE7F80', '9BD281A3DPYA51234', 98900, 'disponivel', now() - interval '6 days'),
  ('novo', 'BYD', 'Dolphin', 'EV 95 cv', 2025, 2025, 3, 'Azul', 'Elétrico', 'Automático', null, 'LGXCE4CB2S0012784', 149800, 'disponivel', now() - interval '18 days'),
  ('seminovo', 'Jeep', 'Compass', '1.3 T270 Longitude', 2021, 2022, 47900, 'Cinza', 'Flex', 'Automático', 'QXJ4G56', '98861113XNK234567', 139900, 'disponivel', now() - interval '98 days'),
  ('seminovo', 'Renault', 'Kwid', '1.0 Zen', 2020, 2021, 61200, 'Branco', 'Flex', 'Manual', 'KWD1A02', '93YRBB00XMJ765432', 45900, 'disponivel', now() - interval '141 days'),
  ('seminovo', 'Honda', 'HR-V', '1.5 EXL', 2023, 2024, 18400, 'Prata', 'Flex', 'CVT', 'HRV8J71', '93HRV2860RZ100234', 154900, 'disponivel', now() - interval '22 days'),
  ('novo', 'Fiat', 'Mobi', '1.0 Trekking', 2025, 2026, 0, 'Verde', 'Flex', 'Manual', null, '9BD341A5XTY876543', 79990, 'disponivel', now() - interval '3 days'),
  -- já vendidos (histórico)
  ('seminovo', 'Hyundai', 'HB20', '1.0 Comfort', 2021, 2022, 38900, 'Branco', 'Flex', 'Manual', 'HBB2C03', '9BHBG51CANP345678', 68900, 'vendido', now() - interval '170 days'),
  ('seminovo', 'Volkswagen', 'Polo', '1.0 TSI Highline', 2022, 2022, 29900, 'Azul', 'Flex', 'Automático', 'PLO6D45', '9BWAH5BZ1NP567890', 92900, 'vendido', now() - interval '150 days'),
  ('novo', 'Toyota', 'Yaris', '1.5 XLS', 2024, 2025, 12, 'Prata', 'Flex', 'CVT', null, '9BRKB3F37S8123456', 121990, 'vendido', now() - interval '120 days'),
  ('seminovo', 'Chevrolet', 'Tracker', '1.2 Turbo Premier', 2022, 2023, 27800, 'Preto', 'Flex', 'Automático', 'TRK9E88', '9BGEP76H0PB234567', 128900, 'vendido', now() - interval '95 days'),
  ('seminovo', 'Nissan', 'Kicks', '1.6 SV', 2021, 2021, 45200, 'Vermelho', 'Flex', 'CVT', 'KCK3F21', '94DFCAP15MB345678', 94500, 'vendido', now() - interval '70 days'),
  ('seminovo', 'Fiat', 'Argo', '1.3 Drive', 2022, 2023, 24100, 'Cinza', 'Flex', 'Manual', 'ARG4H12', '9BD358A4NPY456789', 76900, 'vendido', now() - interval '40 days'),
  ('novo', 'Volkswagen', 'Nivus', '1.0 TSI Highline', 2025, 2026, 5, 'Branco', 'Flex', 'Automático', null, '9BWCH6CH1TP567891', 152490, 'vendido', now() - interval '25 days')
on conflict (chassi) do nothing;

-- fotos reais (arquivos em img/carros, créditos em img/carros/CREDITOS.txt); a cor acompanha a foto
update public.veiculos ve
set foto = 'img/carros/' || x.arquivo || '.jpg', cor = x.cor
from (values
  ('9BWBH6BF4P4012345', 'tcross', 'Azul'),   ('9BGEB48A0NG104567', 'onix', 'Branco'),
  ('9BHPC81BBTP220318', 'creta', 'Cinza'),   ('9BRBDWHE5M0187654', 'corolla', 'Cinza'),
  ('9BD281A3DPYA51234', 'strada', 'Cinza'),  ('LGXCE4CB2S0012784', 'dolphin', 'Branco'),
  ('98861113XNK234567', 'compass', 'Prata'), ('93YRBB00XMJ765432', 'kwid', 'Branco'),
  ('93HRV2860RZ100234', 'hrv', 'Branco'),    ('9BD341A5XTY876543', 'mobi', 'Branco'),
  ('9BHBG51CANP345678', 'hb20', 'Branco'),   ('9BWAH5BZ1NP567890', 'polo', 'Vermelho'),
  ('9BRKB3F37S8123456', 'yaris', 'Branco'),  ('9BGEP76H0PB234567', 'tracker', 'Preto'),
  ('94DFCAP15MB345678', 'kicks', 'Vermelho'), ('9BD358A4NPY456789', 'argo', 'Prata'),
  ('9BWCH6CH1TP567891', 'nivus', 'Cinza')
) as x (chassi, arquivo, cor)
where ve.chassi = x.chassi;

-- o T-Cross cadastrado no teste fica com data de 12 dias atrás
update public.veiculos set created_at = now() - interval '12 days' where chassi = '9BWBH6BF4P4012345';

-- Strada reservada para o João Pedro (vence em 20 h)
update public.veiculos
set status = 'reservado',
    reservado_para = (select id from public.clientes where cpf = '71460238001'),
    reservado_ate = now() + interval '20 hours'
where chassi = '9BD281A3DPYA51234' and status = 'disponivel';

-- vendas dos últimos 6 meses
insert into public.vendas (veiculo_id, cliente_id, vendedor_id, vendedor_nome, preco_tabela, valor_final,
                           desconto_pct, forma_pagamento, entrada, parcelas, comissao, created_at)
select ve.id, c.id, s.id, s.nome, ve.preco, x.valor,
       round((ve.preco - x.valor) / ve.preco * 100, 2), x.forma, x.entrada, x.parcelas,
       round(x.valor * 0.01, 2), now() - x.dias * interval '1 day'
from (values
  ('9BHBG51CANP345678', '15350946056', 'vendedor', 66500::numeric,  'financiamento', 20000::numeric, 48::int, 150),
  ('9BWAH5BZ1NP567890', '30561729000', 'vendedor', 90000,           'avista',        0,              null,    118),
  ('9BRKB3F37S8123456', '52998224725', 'gerente',  115900,          'financiamento', 40000,          36,      88),
  ('9BGEP76H0PB234567', '86743012580', 'vendedor', 125000,          'consorcio',     0,              null,    60),
  ('94DFCAP15MB345678', '49201873603', 'vendedor', 92000,           'financiamento', 25000,          60,      31),
  ('9BD358A4NPY456789', '15350946056', 'vendedor', 74900,           'avista',        0,              null,    9),
  ('9BWCH6CH1TP567891', '28157390460', 'gerente',  149990,          'financiamento', 50000,          48,      2)
) as x (chassi, cpf, quem, valor, forma, entrada, parcelas, dias)
join public.veiculos ve on ve.chassi = x.chassi
join public.clientes c on c.cpf = x.cpf
join auth.users u on u.email = x.quem || '@autopatio.com'
join public.perfis s on s.id = u.id
where not exists (select 1 from public.vendas vd where vd.veiculo_id = ve.id and vd.status = 'concluida');

select
  (select count(*) from public.veiculos where status <> 'vendido') as no_patio,
  (select count(*) from public.veiculos where status = 'vendido')  as vendidos,
  (select count(*) from public.clientes) as clientes,
  (select count(*) from public.vendas)   as vendas;
