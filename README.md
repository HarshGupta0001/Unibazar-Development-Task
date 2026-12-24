# Unibazar Development Task

Multi-marketplace seller management prototype for Amazon India SP-API (Orders v0) and Flipkart Seller API v3.

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Modes

- **Mock / Live API**: `MARKETPLACE_MODE=auto` uses live APIs when credentials are present in `.env.local`, otherwise runs in labeled mock mode. Set `MARKETPLACE_MODE=live` to disable mock fallback.
- **Storage**: Leaving `DATABASE_URL` empty stores data locally in `.data/prototype-store.json`. To use PostgreSQL, set `DATABASE_URL` and `ENCRYPTION_KEY` in `.env.local`, then run:

```bash
npm run db:generate
npm run db:push
```

## Credentials

- **Amazon India SP-API**: `AMAZON_LWA_CLIENT_ID`, `AMAZON_LWA_CLIENT_SECRET`, `AMAZON_LWA_REFRESH_TOKEN`
- **Flipkart Seller API v3**: `FLIPKART_CLIENT_ID`, `FLIPKART_CLIENT_SECRET`, `FLIPKART_REDIRECT_URI` (or `FLIPKART_ACCESS_TOKEN` / `FLIPKART_REFRESH_TOKEN`)

## Scripts

```bash
npm run typecheck
npm test
npm run build
```
