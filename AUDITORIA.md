# Auditoria de entrega — Nosso Dia

Data: 21 de outubro de 2026. Escopo: aplicação existente, preservada e ampliada para uso real. Nenhum deploy foi feito e nenhuma alteração foi aplicada a um banco remoto de produção.

## Resultado funcional

| Fluxo | Implementação e verificação |
| --- | --- |
| Login e administração | Argon2id, sessão persistida, expiração, logout e autorização no servidor. Testados login incorreto, ausência de sessão, cookie forjado, sessão expirada, exportação e repetição direta de uma ação administrativa sem credencial válida. |
| Convidados | Cadastro, edição, exclusão, contato e limite de acompanhantes persistidos. A exclusão remove o RSVP e mantém o histórico de presentes. |
| Convites | Geração, cópia, recuperação do mesmo link após recarregar, substituição e revogação. O token não é salvo em texto aberto. Links inválidos e revogados retornam 404. |
| WhatsApp | Mensagem personalizável no painel, nome do convidado, nomes do casal, telefone com DDI e link individual codificados na URL `wa.me`. URL e conteúdo verificados; nenhum envio real foi feito. |
| Envelope | Verde-sálvia, marfim, folhagens e nome em dourado sobre verde-floresta. Abertura com animação da aba e revelação do conteúdo. Teclado, movimento reduzido e viewport de 320 px testados. |
| RSVP | Vínculo com o convite, uma resposta por convidado, alteração da resposta anterior, preenchimento a partir da resposta salva, limite de acompanhantes e prazo validados no backend. Administração pode corrigir respostas. |
| Presentes | Cadastro, edição, publicação, ocultação, arquivamento e exclusão sem histórico. Reservas e cancelamentos persistidos. |
| Concorrência | UPDATE condicional de estoque em transação, CHECK no banco e índice parcial por convidado/presente. Apenas uma pessoa consegue a última unidade; tentativas repetidas do mesmo convite não consomem mais unidades. |
| Estatísticas | Consultadas no PostgreSQL; respostas, acompanhantes, reservas e cancelamentos alteram os indicadores. As ações invalidam as telas administrativas relevantes. |
| Conteúdo | Nomes, data, horários, endereços, mapas, textos, fotos, história, galeria e mensagem do WhatsApp editáveis pelo painel. `APP_URL` define o domínio oficial de compartilhamento. |
| Imagens | Upload real pelo painel, validação do conteúdo, limite de tamanho/pixels, normalização WebP, remoção de EXIF e persistência no PostgreSQL. Upload também testado no navegador. |

## Problemas encontrados e corrigidos

- **P1 — Ausência de convidados e convites individuais:** a tela anterior apenas listava respostas de RSVP. Foram criados modelo, migration, serviços, ações protegidas, formulários, links e envelope.
- **P1 — Escritas públicas sem vínculo com convite:** reserva e RSVP agora exigem convite válido no serviço de backend. Revogação e operações usam bloqueio da linha do convidado para ordenar escritas concorrentes.
- **P1 — RSVP duplicável e acompanhantes irrestritos:** upsert com chave única por convidado, validação do limite e atualização de resposta existente.
- **P1 — Dados fictícios no seed normal:** exemplos exigem habilitação explícita em desenvolvimento/teste. Nomes de produção começam vazios; fotografias padrão foram substituídas por arte botânica sem retrato inventado. Presentes fictícios não aparecem no catálogo de produção.
- **P1 — Proteção baseada parcialmente no layout:** todas as páginas administrativas agora verificam a sessão antes de ler dados. As ações administrativas e o CSV também verificam autorização.
- **P1 — Repetição de reserva do mesmo convidado:** proteção na transação e índice parcial impedem reserva comprometida repetida do mesmo presente, mesmo quando há várias unidades disponíveis.
- **P2 — Identidade antiga:** substituída por Nosso Dia na interface, títulos, metadados, compartilhamento e pacote. Nomes de bancos locais preexistentes foram preservados para não alterar conexões sem necessidade.
- **P2 — Contraste e movimento:** corrigidos textos do catálogo e do rodapé, removida redução de opacidade de todo o cartão esgotado e mantido conteúdo legível durante animações. O movimento reduzido tem uma alternativa direta.
- **P2 — Navegação móvel:** menus usam gerenciamento de foco e fechamento por Escape do Radix. Alvos de toque e estados de foco foram reforçados.
- **P2 — Mensagem de sucesso perdida:** corrigida a remontagem do editor de convidados após salvar.
- **P2 — Datas e valores:** datas impossíveis são rejeitadas; valores como `199.90` e `199,90` representam o mesmo preço. A contagem regressiva considera o horário da cerimônia em Brasília.
- **P2 — Limpeza de mídia concorrente:** arquivos recentes recebem carência antes da remoção de órfãos; fotos referenciadas pelo conteúdo são preservadas. Prévias locais liberam seus object URLs.
- **P2 — Configuração e operação:** criação administrativa exige senha de 12 caracteres, rate limit só pode ser desabilitado no ambiente de teste, reset é restrito ao banco de testes e foram adicionados procedimentos de backup/recuperação.
- **P2 — Migrations:** esquema aplicado foi comparado ao schema Prisma; a comparação final não produziu alterações pendentes.

## Testes executados

Ambiente: Windows, Node.js 24, PostgreSQL 18 local isolado e Chromium do Playwright. Os testes não usaram dados reais do casal.

O banco local originalmente configurado não estava disponível; foi preparado um cluster descartável e isolado para executar a auditoria. Dados fictícios ficaram apenas no banco de testes. Os arquivos do cluster e das recuperações foram preservados fora do Git, e o serviço temporário foi encerrado ao concluir os ensaios.

| Comando / verificação | Resultado |
| --- | --- |
| `npm test` | **29 testes aprovados**, em quatro arquivos de integração. |
| `npm run test:e2e` | **26 testes aprovados**, incluindo desktop, emulação Pixel 7, largura de 320 px, autenticação, CRUD, convites, RSVP, upload e concorrência em dois contextos de navegador. |
| axe WCAG A/AA nas telas avaliadas | **Sem violações detectadas** no envelope, site e login em desktop e mobile. Não equivale a certificação completa de acessibilidade. |
| `npm run typecheck` | Aprovado. |
| `npm run lint` | Aprovado. |
| `npm run build` | Build de produção aprovado. |
| `prisma migrate deploy` no banco de teste | Quatro migrations aplicadas, preservando a estrutura existente. |
| `prisma migrate diff` entre banco de teste e schema | Diff vazio. |
| Concorrência no serviço | 25 tentativas para uma unidade: uma reserva; 30 tentativas para três unidades: três reservas; repetição do mesmo convite: uma reserva. |
| Backend inválido | Convite ausente/forjado/revogado, payload inválido, SQL injection em token, excesso de acompanhantes e prazo vencido recusados. |
| Ação administrativa direta | Requisição repetida com cookie forjado recusada; origem externa rejeitada pelo Next.js. |
| `npm audit --omit=dev` | Nenhuma vulnerabilidade reportada nas dependências de produção. |
| `git diff --check` | Sem erros de whitespace. |
| Reinício do processo de produção | Aplicação iniciada, encerrada e iniciada novamente. Rotas administrativas, convite e imagem persistida conferidos, com checksums das tabelas preservados. |
| Backup e recuperação | `pg_dump` e `pg_restore` executados em PostgreSQL local. Recuperação em banco novo; contagens e conteúdo das tabelas comparados. Nenhum banco original foi sobrescrito. |

O detector mecânico do Impeccable não apontou ocorrências nos componentes analisados. As capturas desktop/mobile foram inspecionadas; os testes verificaram ausência de scroll horizontal nas superfícies selecionadas. Os primeiros testes que falharam foram corrigidos e executados novamente; falhas iniciais não foram contabilizadas como aprovações.

## Segurança e limites restantes

- O `npm audit` completo ainda aponta **cinco entradas altas na cadeia de ferramentas de desenvolvimento do ESLint**, decorrentes de um advisory de `braces`. A consulta ao npm não mostrou uma versão corrigida de `braces`; não foi aplicado downgrade incompatível do Next/ESLint. O audit de produção está limpo. Referência: [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm).
- Os links de convite e de reserva funcionam como credenciais pessoais. Quem recebe um link pode exercer os poderes associados a ele. A revogação é feita pelo painel; o segredo da aplicação deve ser protegido e mantido estável.
- O ensaio não substitui pentest independente, revisão operacional do provedor ou monitoramento após publicação.
- Não foram testados Safari/iOS nativo, aparelhos físicos, tráfego real nem métricas de Core Web Vitals de campo.
- Não houve envio de mensagem a convidados, pagamento ou teste de infraestrutura Vercel real. A reserva é de presente físico, sem checkout financeiro.

## Antes da publicação

1. Configurar PostgreSQL definitivo e um ambiente separado de homologação, com TLS, credenciais restritas e conexão direta para migrations/backup.
2. Configurar `APP_ENV=production`, `APP_URL`, `DATABASE_URL` e `SESSION_SECRET` na Vercel; usar Node.js 24 e preservar a separação de Preview/Production.
3. Fazer backup de qualquer banco existente e testar as migrations em homologação. Aplicação no banco definitivo e publicação dependem da autorização do responsável.
4. Criar as contas administrativas com senhas reais e cadastrar nomes, fotografias, data, locais, contatos e presentes verdadeiros pelo painel.
   Se reutilizar um banco antigo que recebeu exemplos, revisar também história e galeria pelo painel, com backup prévio. Não foi feita limpeza automática de registros legados para evitar apagar dados do usuário.
5. Definir agenda, destino seguro e retenção dos backups, monitoramento e alertas. Os scripts estão preparados; serviços externos não foram agendados na conta do usuário.
6. Executar smoke test no domínio HTTPS oficial, incluindo convite compartilhado por WhatsApp e teste em aparelhos do casal.

O procedimento local, as variáveis e os comandos de deploy, backup e recuperação estão no [README](README.md).
