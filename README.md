# Site de cabeleireira com agendamento (React + Supabase + Cloudflare)

Site de apresentação do salão/cabeleireira com agendamento online. É um **site demo**: textos, preços, endereço e telefone são exemplos.

**Seções do site (nesta ordem):** Início, Serviços e preços, Agende seu horário, Equipe, Produtos, Cursos, Sobre, faixa com foto de fundo, Galeria e rodapé com contato. Há um botão flutuante de WhatsApp.
**Entrada (`/entrar`):** página única de login, ligada ao botão "Área da equipe" do cabeçalho (no celular, dentro do menu) e ao link do rodapé. Depois do login, o administrador vai para `/admin` e o funcionário para `/funcionarios`. Quem tenta abrir `/admin` ou `/funcionarios` sem estar conectado também cai nessa página.
**Painel admin (`/admin`):** login, agenda completa (veja abaixo), serviços, profissionais, horários de trabalho, acessos dos funcionários e configurações.

**Agenda (painel e equipe):** quatro visões, **Dia**, **Semana**, **Mês** e **Próximos**, com botões anterior/próximo, "Hoje" e escolha de data. Dá para filtrar por situação (ativos, pendentes, confirmados, cancelados), buscar por nome ou telefone e, no admin, filtrar por profissional. Clicar num agendamento abre os detalhes, com confirmar, cancelar e WhatsApp com mensagem pronta. A tela se atualiza sozinha a cada minuto. O código está em `src/components/Agenda.jsx`.

**Área da equipe (`/funcionarios`):** cada funcionário entra com e-mail e senha e vê só a agenda do próprio profissional, com a mesma agenda do painel (veja abaixo), podendo confirmar, cancelar e chamar no WhatsApp. Não consegue mudar horário, serviço nem dados do cliente.

**Efeitos ao rolar:** elementos que aparecem suavemente, barra de progresso no cabeçalho, parallax nas fotos de fundo e menu destacando a seção atual (`src/lib/scrollFx.js`). Quem ativa "reduzir movimento" no sistema não vê animações.

## Estrutura do projeto

```
src/
  content.js          <- TEXTOS, LOGO, FOTOS, PRODUTOS, CURSOS (edite aqui)
  site/               <- seções do site (Hero, Services, Booking, Team, Products, ...)
  admin/              <- painel administrativo
  staff/              <- área da equipe (/funcionarios)
  components/         <- logotipo, placa do hero, ícones, desenhos de produto, Agenda (painel e equipe)
  lib/                <- Supabase, dados compartilhados, utilitários
  styles/base.css     <- cores e fontes (variáveis no topo)
public/img/           <- coloque aqui logo e fotos
supabase/             <- schema.sql, patch-seguranca.sql e patch-funcionarios.sql
wrangler.jsonc        <- configuração do deploy na Cloudflare
```

## Como personalizar para outro salão

Quase tudo está em **`src/content.js`**:

- **Logotipo:** o arquivo fica em `public/img/logo.webp` e é indicado em `logo` no `content.js` (PNG, WebP ou SVG com fundo transparente). Ele aparece no cabeçalho e no rodapé, ao lado do nome, e também vira o ícone da aba do navegador (`public/favicon.png` e `public/apple-touch-icon.png`). O rodapé usa `logoFull`.
- **Textos, telefone, e-mail, endereço, horários, Instagram:** campos no topo do arquivo.
- **Produtos e especialidades:** listas `products` e `specialties`. Use `image: '/img/produto.jpg'` para colocar foto no lugar do desenho.
- **Fotos de fundo:** `hero.image` é o fundo do banner principal e `cta.image` é o fundo da faixa entre "Sobre" e "Galeria". Em `hero.image` com foto, a placa do logotipo some do início (o logo continua no cabeçalho e no rodapé); com `image: null`, a placa volta.
- **Galeria:** lista `gallery` com `{ src, label, alt }` para cada foto (`label` é a categoria que aparece sobre a foto). A grade tem 3 colunas no computador e 2 no celular, e a foto abre ampliada ao clicar. Quantidades múltiplas de 3 (6, 9, 12) fecham a grade certinho. O botão "Ver mais no Instagram" usa o campo `instagram`. As fotos que vêm no projeto são só recortes de demonstração.
- **Equipe:** `team.photos` (fotos da equipe, pelo nome cadastrado no admin).
- **Ligar/desligar seções:** `show: { specialties, team, products, cta, gallery, testimonials }`.
- **Cores:** variáveis no começo de `src/styles/base.css`.

**Nome e WhatsApp** vêm do painel admin (aba Configurações). **Serviços, preços, profissionais e horários** também são cadastrados no painel, e o site se atualiza sozinho.

## 1. Banco de dados (Supabase)

1. Crie um projeto em https://supabase.com.
2. No **SQL Editor**, rode `supabase/schema.sql`, depois `supabase/patch-seguranca.sql` (troque `SEU-EMAIL-ADMIN` pelo e-mail do admin) e por último `supabase/patch-funcionarios.sql` (acesso da equipe).
3. Em **Authentication → Users**, crie o usuário admin (marque "Auto Confirm User") e desative o cadastro público em Sign In / Providers.
4. Copie a **Project URL** e a **Publishable key** (Connect, ou Project Settings → API Keys).

### Liberar um funcionário
1. Em **Authentication → Users → Add user**, crie o usuário com e-mail e senha e marque "Auto Confirm User".
2. No painel `/admin`, aba **Acessos**, informe o mesmo e-mail e escolha o profissional.
3. Passe ao funcionário o endereço `/funcionarios`, o e-mail e a senha. Para trocar a senha, use o usuário em Authentication → Users.

## 2. Rodar localmente

```bash
cp .env.example .env     # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

Site: http://localhost:5173 · Entrada: http://localhost:5173/entrar · Admin: http://localhost:5173/admin · Equipe: http://localhost:5173/funcionarios

## 3. Deploy na Cloudflare

O deploy é automático: a cada `git push` na branch `main`, a Cloudflare faz o build e publica.

Na Cloudflare, o projeto usa:

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Variáveis de **build** (Build variables and secrets): `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`

Depois de mudar uma variável, faça um novo deploy (Retry build), porque elas são embutidas durante o build.

## Observações

- O WhatsApp funciona por link `wa.me`: o cliente abre a conversa com a mensagem pronta. Envio 100% automático exige a API oficial do WhatsApp Business.
- Produtos e cursos são pedidos e inscrições pelo WhatsApp (não há loja online).
- A seção de depoimentos fica escondida até haver avaliações reais em `content.js`.
- Os horários usam o fuso do navegador do cliente; para uma loja em um único fuso funciona sem ajustes.


> Rodapé "Site demo": ao entregar para o cliente final, defina `demo: false` no `content.js`.
