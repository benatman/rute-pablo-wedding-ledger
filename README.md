# Rute Pablo Wedding Ledger

Crie um novo aplicativo full-stack separado chamado "Painel Administrativo — Rute & Pablo". É um painel privado dos noivos, NÃO é o site público. Não modifique nem publique o site público.

Idioma pt-BR. Design editorial italiano/Toscana, off-white #fffdfa, oliva #596047, dourado discreto #b79a68, títulos serifados e interface limpa/responsiva. Título: "Painel dos Noivos — Rute & Pablo • 21.05.2027".

Backend: use Supabase gerenciado pelo Lovable (PostgreSQL, Auth, Edge Functions). Autenticação por e-mail e senha, sem cadastro público. Apenas dois administradores autorizados (Rute e Pablo), cada um com conta própria; não invente e-mails, deixe allowlist/configuração pendente até fornecermos os endereços. RLS em todas as tabelas privadas; sem acesso anônimo; segredos somente no backend. Auditoria para alterações.

O PDF oficial de convidados será anexado na próxima mensagem. Importar exatamente 134 pessoas em 49 convites familiares, todos com status inicial pending (0 confirmados, 134 pendentes, 0 recusas), ignorando confirmações antigas que constem no PDF. Preservar grupos, homônimos em famílias diferentes, nomes, categorias e mesas quando constarem; não inventar dados. Separar tabela de convites e tabela de membros. Busca por nome e grupo, mostrando grupo/mesa para diferenciar homônimos. RSVP por pessoa com pending/confirmed/declined, telefone, data/hora, respondido por e observações. Permitir edição manual apenas a admins, com auditoria.

Módulos:
1. Dashboard com contadores reais de convidados, confirmados, pendentes, recusas, taxa de resposta, presentes pagos e total efetivamente recebido; valores financeiros iniciais zero, sem dados fictícios.
2. Convidados/RSVP: tabela com busca e filtros por status, grupo, mesa e categoria; detalhe por convite e por pessoa; edição manual; exportação CSV.
3. Presentes: catálogo/categorias/valor/disponibilidade e histórico, mas NÃO invente nomes nem preços. Deixe pronto para sincronizar com a lista do site público numa etapa posterior; aceitar contribuição parcial.
4. Financeiro/PIX: controle híbrido automático quando disponível e manual. Ledger com statuses pending, paid, refunded, canceled, failed, manual_review; valor em centavos; método PIX/cartão/manual; pagador, presente, order_nsu, transaction_nsu, slug, recibo, origem, timestamps e admin responsável. Lançamento manual com upload privado de comprovante e revisão explícita. Não contar pendentes como receita, não apagar transações, evitar duplicidade/idempotência.
5. InfinitePay: preparar integração server-side do Checkout Integrado. O site atual usa InfinitePay para cartão e chave PIX estática. Criar Edge Function para gerar checkout com order_nsu único e webhook para paid/settled/canceled/refunded/payment_failed. Webhook da InfinitePay não tem assinatura: validar cada evento com POST /payment_check usando handle, order_nsu, transaction_nsu e slug antes de marcar pago; verificar pedido, valor esperado e idempotência. API Key apenas em Secrets do backend. Estado inicial "Aguardando credenciais"; não criar cobranças reais nem simular pagamentos. Criar tela de status/diagnóstico e conferência manual.
6. Relatórios RSVP por grupo/mesa/status e financeiro com recebidos, pendentes de verificação, cancelados e estornados; exportação CSV.

Criar migrations, constraints, índices, RLS, Edge Functions, testes básicos de contagem (134/49), permissões e idempotência. README em português com setup dos dois admins, secrets InfinitePay, arquitetura e como conectar o site público depois.

Primeira entrega: dashboard, autenticação preparada, banco, importação de convidados quando PDF for anexado, RSVP, ledger financeiro, catálogo preparado e tela InfinitePay. Não publicar. Se não for possível extrair todos os convidados do PDF, sinalize claramente e não invente dados.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/a65f96d7-efa7-4fba-9d09-ea5f19322bb2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
