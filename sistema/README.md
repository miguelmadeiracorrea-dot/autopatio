# AutoPátio — Gestão de Concessionária

Sistema web para controlar o **estoque de veículos**, os **clientes** e as **vendas** de uma concessionária, com as regras de desconto, reserva e comissão aplicadas automaticamente.

## MVP (3 funcionalidades)

1. **Estoque de veículos:** cadastro, edição, busca e filtros; status *Disponível → Reservado → Vendido*; reserva de 48 h; alerta de veículo parado há mais de 90 dias.
2. **Cadastro de clientes:** CPF validado e único, telefone com DDD e interesse de compra.
3. **Registro de vendas:** escolhe veículo + cliente + pagamento; limita o desconto pelo perfil (vendedor 5%, gerente 10%), calcula a comissão (1%) e tira o veículo do estoque na hora.

Extra: painel com indicadores do mês, faturamento dos últimos 6 meses, reservas ativas e veículos parados.

## Tecnologias

- HTML, CSS e JavaScript puro (ES Modules), sem etapa de build
- **Supabase** (PostgreSQL + Auth + RLS) como banco de dados online
- **Vercel** para hospedagem com deploy automático a cada commit
- Fontes Space Grotesk e Manrope (Google Fonts)

## Rodar no computador

O sistema já funciona em **modo demonstração** (sem banco): os dados ficam salvos no navegador.

```powershell
cd sistema
python -m http.server 5173
```

Abra http://localhost:5173 e clique em **Entrar como gerente** ou **Entrar como vendedor**.

## Ligar ao Supabase

1. Crie um projeto em https://supabase.com.
2. Em **SQL Editor**, cole o conteúdo de `supabase/schema.sql` e clique em **Run**.
3. Em **Authentication → Users → Add user**, crie os usuários (ex.: um gerente e um vendedor).
4. Promova o gerente rodando no SQL Editor:
   ```sql
   update public.perfis set papel = 'gerente', nome = 'Nome do Gerente'
   where id = (select id from auth.users where email = 'email-do-gerente@exemplo.com');
   ```
5. Em **Project Settings → API**, copie a *Project URL* e a chave *anon public* para `js/config.js`.

Com o `config.js` preenchido, o login passa a usar o Supabase Auth e os dados ficam no PostgreSQL. As regras críticas (venda, cancelamento, reserva) rodam em funções do banco, em transação, e as políticas RLS impedem, por exemplo, que um vendedor exclua veículos ou cancele vendas.

## Publicar na Vercel

1. Suba a pasta do projeto para um repositório no GitHub.
2. Na Vercel: **Add New → Project → Import** o repositório.
3. Em **Root Directory**, escolha `sistema`. Framework Preset: **Other**. Não precisa de comando de build.
4. Clique em **Deploy**. A cada `git push` a Vercel publica de novo sozinha.

## Estrutura

```
sistema/
├── index.html
├── css/styles.css
├── js/
│   ├── app.js      # telas, formulários e navegação
│   ├── rules.js    # regras de negócio e validações
│   ├── db.js       # camada de dados (Supabase ou modo demonstração)
│   ├── seed.js     # dados de exemplo
│   ├── ui.js       # ícones e ilustração dos carros
│   └── config.js   # URL e chave do Supabase
└── supabase/schema.sql
```
