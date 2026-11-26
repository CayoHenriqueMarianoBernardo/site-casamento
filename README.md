# Nosso Dia

> Projeto real, em produção, feito para o meu casamento. Este repositório é a versão pública do código para portfólio: não contém credenciais, dados de convidados nem fotos pessoais (as imagens foram trocadas por uma ilustração). Todo o conteúdo do site é cadastrado pelo painel e fica no banco de dados.

Site de casamento em Next.js 16, React 19, TypeScript e PostgreSQL, com painel dos noivos, convites individuais, envelope digital, RSVP e reserva de presentes.

## Executar localmente

Requisitos: Node.js 24, npm e PostgreSQL. Preserve o `.env` existente. Em uma instalação nova, copie `.env.example` para `.env` e preencha as conexões e um `SESSION_SECRET` aleatório com pelo menos 32 caracteres. Não use o banco de produção em testes.

```powershell
npm ci
npm run db:deploy
npm run db:seed
npm run admin:create -- seu-email@exemplo.com "Seu nome"
npm run dev
```

`admin:create` lê `ADMIN_PASSWORD` do ambiente, exige 12 caracteres e revoga sessões anteriores quando redefine a senha. Use uma senha exclusiva e remova `ADMIN_PASSWORD` do ambiente após criar as contas. É possível criar uma conta para cada pessoa do casal.

Acesse `http://localhost:3000/admin`. Em **Conteúdo do site**, informe os nomes reais, fotos, data, locais, endereços e mensagens. A abertura pública permanece em preparação enquanto os nomes não estiverem cadastrados. Nenhum nome ou fotografia de exemplo é usado como identidade de produção.

Ao reutilizar um banco antigo que recebeu seed de demonstração, revise os registros da história e da galeria pelo painel antes de publicar. O sistema não apaga registros legados automaticamente.

Em **Convidados**, cadastre nome, contato e limite de acompanhantes, gere um convite e use **Copiar convite** ou **Abrir WhatsApp**. O WhatsApp abre com a mensagem pronta; o envio é feito pelo administrador. Configure `APP_URL` com o domínio oficial para compartilhar links estáveis. Sem essa variável, é usado o endereço aberto no navegador.

A mensagem do WhatsApp pode ser alterada em **Conteúdo do site**, com os marcadores `{convidado}`, `{casal}` e `{link}`. O marcador `{link}` é obrigatório para preservar o acesso ao convite.

Em **Presentes**, cadastre os itens e suas quantidades reais. A reserva separa um presente físico; o sistema não processa pagamentos. Convidados precisam de um convite válido para reservar ou responder ao RSVP. A página geral pode ser consultada sem convite.

## Testes

Configure `TEST_DATABASE_URL` apontando para um banco separado cujo nome contenha `test`. Os testes apagam o conteúdo desse banco. Não execute integração e E2E simultaneamente no mesmo banco.

`db:reset` também é restrito ao banco de teste e recusa a conexão da aplicação. Não há reset automático de produção.

```powershell
npx playwright install chromium
npm test
npm run test:e2e
npm run typecheck
npm run lint
npm run build
```

O E2E usa build de produção separado em `.next-e2e`, porta 3100, fixtures restritas ao banco de teste, desktop e emulação mobile. Inclui axe para verificações automatizadas de acessibilidade. Capturas locais ficam em `artifacts/` e traces de falhas em `test-results/`, fora do Git.

Dados fictícios só são inseridos pelo seed quando `SEED_EXAMPLES=1` **e** `APP_ENV` é `test` ou `development`. O seed normal cria apenas os campos iniciais vazios e, quando fornecidas, as credenciais administrativas. O catálogo público de produção exclui presentes marcados como fictícios.

## Segurança e integridade

- Senhas Argon2id; sessões aleatórias com hash SHA-256 no banco, cookies HttpOnly/Secure/SameSite e expiração de sete dias.
- A autorização é verificada nas páginas administrativas, exportação CSV e ações de escrita. O Proxy faz somente a barreira inicial.
- Convites usam HMAC-SHA-256 com nonce aleatório e hash de consulta. Gerar outro link invalida o anterior; revogar remove a autorização no servidor. Não compartilhe links pessoais publicamente.
- RSVP usa uma linha por convidado; acompanhantes e prazo são validados no servidor. Administradores podem corrigir respostas pelo painel.
- Estoque usa UPDATE condicional em transação e CHECK no PostgreSQL. Um índice parcial impede reservas comprometidas repetidas do mesmo convidado para o mesmo presente. Cancelamento é idempotente.
- Imagens são validadas pelo conteúdo, limitadas a 4 MiB/40 milhões de pixels, redimensionadas, convertidas para WebP e privadas de metadados EXIF. Elas são persistidas no PostgreSQL, sem dependência do disco da Vercel.
- Formulários validam entradas com Zod, consultas SQL usam parâmetros e CSV neutraliza fórmulas. Tokens pessoais recebem noindex e política sem referrer.

Mantenha `SESSION_SECRET` estável entre instâncias e deployments. Se for comprometido, substitua-o, revogue as sessões administrativas e gere novos convites. Os links pessoais existentes devem ser tratados como credenciais de acesso.

## Backup e recuperação

Instale os utilitários PostgreSQL compatíveis com a versão do servidor. Se não estiverem no PATH, configure `PG_BIN`, por exemplo `C:/Program Files/PostgreSQL/18/bin`. Use conexão **direta**, sem pooler, em `DIRECT_DATABASE_URL`.

```powershell
npm run db:backup
# Ou escolha o arquivo:
npm run db:backup -- backups/antes-da-migration.dump
```

Os dumps incluem imagens, dados pessoais e hashes administrativos. Armazene-os criptografados, com acesso restrito e fora do Git. Defina uma rotina externa de backup diário e retenção; o repositório não agenda serviços na sua conta.

Para recuperar, crie um banco **novo e vazio**, configure `RESTORE_DATABASE_URL` para ele e execute:

```powershell
npm run db:restore -- backups/antes-da-migration.dump
```

O script recusa o mesmo destino configurado para a aplicação e bancos que já contenham tabelas. Não usa `--clean`, não apaga tabelas nem muda a conexão da aplicação. Valide contagens, fotos e fluxos no banco recuperado; só então faça a troca de conexão durante uma janela autorizada. Não rode reset ou recuperação sobre produção.

Para reproduzir os ensaios locais da auditoria após o E2E:

```powershell
npx tsx scripts/verify-persistence.ts
npx tsx scripts/verify-recovery.ts
```

Esses ensaios aceitam somente `TEST_DATABASE_URL` local. A recuperação cria e mantém um banco separado para inspeção.

Nesta máquina, a auditoria preparou um cluster local descartável em `.audit-postgres`, fora do Git. Ele escuta somente em `127.0.0.1:5433`, usa autenticação local de teste e é encerrado ao concluir a auditoria. Para reutilizá-lo exclusivamente em testes, se a porta estiver livre:

```powershell
& "C:/Program Files/PostgreSQL/18/bin/pg_ctl.exe" -D ".audit-postgres" -l ".audit-postgres/server.log" -o "-p 5433 -h 127.0.0.1" start
```

Não use esse cluster como banco definitivo ou para informações reais. O banco da aplicação precisa ser configurado separadamente, com credenciais próprias.

## Preparar a Vercel

1. Configure um PostgreSQL de produção vazio ou uma branch de homologação. Use uma conexão com pool para `DATABASE_URL` e direta para `DIRECT_DATABASE_URL`, com TLS exigido pelo provedor.
2. Configure Node.js 24, preset Next.js, instalação `npm ci` e build `npm run build`. `vercel.json` mantém a região `gru1`; prefira banco em região próxima.
3. Cadastre `APP_ENV=production`, `APP_URL` com o domínio oficial, `DATABASE_URL` e `SESSION_SECRET`. Conexão e segredo devem ser protegidos. Não exponha segredos com prefixo `NEXT_PUBLIC_`. Separe bancos de Preview e Production. Não configure `SEED_EXAMPLES` ou `DISABLE_RATE_LIMIT` em produção.
4. Antes da primeira publicação autorizada, faça backup se já houver dados, teste migrations em homologação e execute `npm run db:deploy` com a conexão direta do destino autorizado. O build não aplica migrations automaticamente.
5. Execute o seed sem exemplos e crie os administradores de forma controlada. Cadastre os dados reais pelo painel.
6. Configure domínio/HTTPS e verifique login, convite, revogação, WhatsApp, RSVP, reserva simultânea e upload no endereço real. Habilite backup, retenção, monitoramento e alertas no provedor.

Não foi feita publicação automática. O comportamento de produção na Vercel precisa ser confirmado após configuração e autorização do ambiente real.

Referências consultadas: [autorização no Next.js](https://nextjs.org/docs/app/guides/authentication), [limites de payload da Vercel](https://vercel.com/docs/functions/limitations) e [Node.js na Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions).
