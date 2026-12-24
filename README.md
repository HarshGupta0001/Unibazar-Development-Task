# Unibazar — Multi-Marketplace Seller Management Prototype

Client demonstration prototype integrating **Amazon India SP-API (Orders v0)** and **Flipkart Seller API v3 (Order Management / Shipments)** with incremental synchronization, unified data normalization, and category-specific product attribute mapping.

## Quick Start (Zero-Setup Demo / Mock Mode)

The prototype works immediately without PostgreSQL or live marketplace credentials. When credentials are missing, integrations run in **explicitly labeled Mock Mode** using realistic Amazon.in and Flipkart v3 payloads.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`:
1. Click **Sync All Marketplaces** (or fetch Amazon / Flipkart individually) to ingest orders.
2. Click **Sync All Marketplaces** again to see idempotent deduplication (`Duplicate Skipped`).
3. Click **Details** on any order to inspect normalized fields, preserved marketplace-specific metadata, and raw API payload.
4. Open **Product Mapping** to see one canonical product mapped independently to Amazon India and Flipkart schemas with mandatory field validation.

## Connecting Live Marketplace APIs

Configure `.env.local` using `.env.example` as a template:

### Amazon India SP-API
- **Endpoint:** `https://sellingpartnerapi-eu.amazon.com` (EMEA / India region)
- **Marketplace ID:** `A21TJRUUN4KGV` (`Amazon.in`)
- **LWA Token URL:** `https://api.amazon.com/auth/o2/token`
- Set `AMAZON_LWA_CLIENT_ID`, `AMAZON_LWA_CLIENT_SECRET`, and `AMAZON_LWA_REFRESH_TOKEN`.
- Set `AMAZON_HAS_PII_ACCESS=true` only if your app is approved for RDT/PII roles.

### Flipkart Seller API v3
- **API Base URL:** `https://api.flipkart.net/sellers`
- **OAuth Base URL:** `https://api.flipkart.net/oauth-service/oauth`
- Set `FLIPKART_CLIENT_ID`, `FLIPKART_CLIENT_SECRET`, and `FLIPKART_REDIRECT_URI` (`http://localhost:3000/api/integrations/flipkart/callback`).
- Click **Authorize OAuth** on the Flipkart card to run the approved Third-Party Application Authorization Code flow, or provide `FLIPKART_ACCESS_TOKEN` / `FLIPKART_REFRESH_TOKEN` directly.

## Enabling PostgreSQL Persistence (Prisma)

By default (`STORAGE_MODE=auto`, empty `DATABASE_URL`), state persists locally in `.data/prototype-store.json`. To switch to PostgreSQL:

1. Set `DATABASE_URL` and a strong `ENCRYPTION_KEY` in `.env.local`.
2. Generate client and push schema:
   ```bash
   npm run db:generate
   npm run db:push
   ```
3. Restart the dev server.

Tables defined in [`prisma/schema.prisma`](prisma/schema.prisma):
`marketplace_connections`, `sync_states`, `orders`, `order_items`, `products`, `marketplace_listings`, `sync_logs`.

## Architecture

```
src/
├── integrations/
│   ├── amazon/         # LWA OAuth manager, SP-API EU Orders v0 client, mock fixtures
│   └── flipkart/       # Third-party OAuth 2.0 flow, v3 shipments filter client, mock fixtures
├── services/
│   ├── normalization/  # Amazon & Flipkart -> unified NormalizedOrder converters
│   ├── sync/           # Incremental sync engine, overlap window, idempotency, cursor safety
│   └── product-mapping/# Category schemas & Amazon/Flipkart attribute mapping/validation
├── lib/
│   ├── config/         # Server-only Zod env loader & live/mock mode resolver
│   ├── database/       # Dual-mode repository (Memory JSON + PostgreSQL Prisma)
│   ├── errors/         # Retry/backoff helper respecting Retry-After & rate limits
│   ├── security/       # AES-256-GCM token encryption, CSRF OAuth state signing, content hash
│   └── types/          # Shared TypeScript domain contracts
├── components/         # Minimal white/slate/blue shadcn/ui dashboard components
└── app/api/            # Next.js App Router Route Handlers
```

## Verification Commands

```bash
npm run typecheck
npm test
npm run build
```
