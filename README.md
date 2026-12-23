# SocialPilot FG

MVP de automação do Instagram usando **exclusivamente** a [Instagram API with Unified Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-unified-login/) (`graph.facebook.com`).

## Requisitos

- Node.js 20+
- Windows (scripts testados em PowerShell)
- Credenciais Meta no `.env` (não versionar)

## Instalação

```bash
npm install
npm run db:migrate
npm run db:seed
```

## Variáveis de ambiente

Copie `.env.example` para `.env`. O projeto já inclui um `.env` local com credenciais reais — **não compartilhe nem commite**.

| Variável | Descrição |
|----------|-----------|
| `META_APP_ID` | ID do app Meta |
| `META_CONFIG_ID` | Configuration ID (Unified Login) |
| `META_ACCESS_TOKEN` | Business Integration System User Access Token |
| `META_APP_SECRET` | App Secret (painel Meta → Configurações → Básico) |
| `META_GRAPH_VERSION` | Ex.: `v27.0` |
| `META_WEBHOOK_VERIFY_TOKEN` | Token escolhido para verificação GET do webhook |
| `INSTAGRAM_ACCOUNT_ID` | ID da conta profissional |
| `INSTAGRAM_USERNAME` | Username da conta |
| `APP_BASE_URL` | URL pública HTTPS (dev: `http://localhost:5173`) |
| `SESSION_SECRET` | Segredo de sessão (gerado automaticamente) |
| `ADMIN_PASSWORD_HASH` | Hash scrypt `salt:hash` do admin |
| `AUTOMATION_DRY_RUN` | `true` bloqueia envios reais (padrão) |
| `DATABASE_URL` | `file:./prisma/dev.db` (relativo à pasta `backend`) |
| `PORT` | API (padrão `3001`) |
| `FRONTEND_URL` | Origem CORS (padrão `http://localhost:5173`) |

### Senha inicial do painel

Gerada no setup: usuário **`admin`**, senha **`SocialPilot@Setup2026`**. Altere gerando novo hash scrypt e atualizando `ADMIN_PASSWORD_HASH`.

### Obter o Meta App Secret

Meta App Dashboard → **Configurações do app** → **Básico** → **Chave secreta do app**. Cole em `META_APP_SECRET` no `.env`.

## Executar

```bash
npm run dev
```

- Painel (Vite): http://localhost:5173  
- API: http://localhost:3001  

Produção:

```bash
npm run build
npm run start
```

O backend serve o frontend compilado de `frontend/dist`.

## Testar conexão Meta (somente leitura)

```bash
npm run validate:meta
```

Consultas usadas:

- `GET /me/assigned_instagram_accounts?fields=id,username`
- `GET /{INSTAGRAM_ACCOUNT_ID}?fields=id,username,name`
- `GET /me?fields=id,client_business_id`

## Webhooks

### URLs de callback

| Uso | URL |
|-----|-----|
| Verificação + eventos Instagram | `{APP_BASE_URL_HTTPS}/webhooks/instagram` |

No painel Meta (API setup with Unified login → Configure webhooks):

1. **Callback URL**: `https://SEU_DOMINIO/webhooks/instagram`
2. **Verify token**: mesmo valor de `META_WEBHOOK_VERIFY_TOKEN`
3. Campos sugeridos: `messages`, `comments`, `messaging_seen` (conforme [webhook fields](https://developers.facebook.com/documentation/instagram-platform/webhooks/fields))

Depois, assine a conta:

```http
POST https://graph.facebook.com/v27.0/{INSTAGRAM_ACCOUNT_ID}/subscribed_apps
  ?subscribed_fields=messages,comments
  &access_token={META_ACCESS_TOKEN}
```

Ou use o botão em **Configurações** no painel (requer token válido).

### HTTPS em desenvolvimento

Use um túnel HTTPS (ngrok, Cloudflare Tunnel, etc.) apontando para `localhost:3001`. **Não abrimos portas nem criamos túneis automaticamente.**

### Assinatura POST

Validação `X-Hub-Signature-256` com HMAC SHA-256 e `META_APP_SECRET`. Sem o secret, POST é rejeitado em produção.

### Simulador local

Em **Configurações**, envie eventos de teste autenticados sem depender da Meta.

## PWA

Com o app em HTTPS, instale no celular (instruções em Configurações). O service worker **não** cacheia respostas de `/api` nem da Graph API.

## Automações

Quatro regras modelo são criadas **inativas** no seed. Motor com fila SQLite, deduplicação, prioridade, pausa global e `DRY_RUN`.

**Não** há automação de DM para novos seguidores (sem gatilho oficial confirmado).

## Testes

```bash
npm test
```

Cobre assinatura de webhook, palavras-chave normalizadas e utilitários.

## Modo desenvolvimento vs produção

- App em **Development**: apenas contas com papel de teste / conectadas.
- **Advanced Access** pode ser necessário para webhooks de `comments` em produção.
- **Live mode** + App Review para clientes externos.

## Revogar credenciais

1. Meta Dashboard → remover testadores / revogar token.
2. Apague ou rotacione `META_ACCESS_TOKEN`, `META_APP_SECRET`, `SESSION_SECRET` no `.env`.
3. Gere novo login Unified Login.

## Implantação futura (VPS)

1. Node 20, HTTPS (reverse proxy).
2. `npm run build && npm run start` com `NODE_ENV=production`.
3. `APP_BASE_URL` e `FRONTEND_URL` com domínio real.
4. SQLite → opcionalmente PostgreSQL (ajustar `schema.prisma`).
5. Process manager (systemd, PM2).

## Limitações conhecidas

- Token inválido ou expirado impede leitura da Graph API (erro OAuth 190).
- Envios reais exigem `AUTOMATION_DRY_RUN=false` **e** desativar simulação no painel.
- Webhooks reais só após HTTPS público e assinatura confirmada.