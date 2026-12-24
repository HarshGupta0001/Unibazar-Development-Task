import { z } from "zod";

const ModeSchema = z.enum(["auto", "live", "mock"]).default("auto");
const StorageModeSchema = z.enum(["auto", "memory", "prisma"]).default("auto");

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  APP_URL: z.string().url().default("http://localhost:3000"),

  MARKETPLACE_MODE: ModeSchema,
  AMAZON_MODE: ModeSchema.optional(),
  FLIPKART_MODE: ModeSchema.optional(),
  STORAGE_MODE: StorageModeSchema,
  DATABASE_URL: z.string().optional(),

  ENCRYPTION_KEY: z.string().optional(),
  OAUTH_STATE_SECRET: z.string().optional(),

  SYNC_OVERLAP_MINUTES: z.coerce.number().int().min(0).max(1440).default(15),
  SYNC_INITIAL_LOOKBACK_DAYS: z.coerce.number().int().min(1).max(365).default(14),
  SYNC_MAX_PAGES: z.coerce.number().int().min(1).max(100).default(10),

  API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120000).default(20000),
  API_MAX_RETRIES: z.coerce.number().int().min(0).max(6).default(3),

  AMAZON_SP_API_ENDPOINT: z
    .string()
    .url()
    .default("https://sellingpartnerapi-eu.amazon.com"),
  AMAZON_LWA_TOKEN_URL: z
    .string()
    .url()
    .default("https://api.amazon.com/auth/o2/token"),
  AMAZON_MARKETPLACE_ID: z.string().default("A21TJRUUN4KGV"),
  AMAZON_REGION: z.string().default("eu-west-1"),
  AMAZON_SELLER_ACCOUNT_ID: z.string().default("amazon-in-default"),
  AMAZON_LWA_CLIENT_ID: z.string().optional(),
  AMAZON_LWA_CLIENT_SECRET: z.string().optional(),
  AMAZON_LWA_REFRESH_TOKEN: z.string().optional(),
  AMAZON_HAS_PII_ACCESS: z
    .string()
    .optional()
    .transform((v) => v === "true"),

  FLIPKART_API_BASE_URL: z.string().url().default("https://api.flipkart.net/sellers"),
  FLIPKART_OAUTH_BASE_URL: z
    .string()
    .url()
    .default("https://api.flipkart.net/oauth-service/oauth"),
  FLIPKART_SELLER_ACCOUNT_ID: z.string().default("flipkart-in-default"),
  FLIPKART_CLIENT_ID: z.string().optional(),
  FLIPKART_CLIENT_SECRET: z.string().optional(),
  FLIPKART_REDIRECT_URI: z
    .string()
    .url()
    .default("http://localhost:3000/api/integrations/flipkart/callback"),
  FLIPKART_OAUTH_SCOPE: z.string().default("Seller_Api"),
  FLIPKART_ACCESS_TOKEN: z.string().optional(),
  FLIPKART_REFRESH_TOKEN: z.string().optional(),
  FLIPKART_PAGE_SIZE: z.coerce.number().int().min(1).max(20).default(20),
});

export type AppEnv = z.infer<typeof EnvSchema>;

let cachedEnv: AppEnv | null = null;

function cleanOptional(value: string | undefined): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

export function getEnv(forceReload = false): AppEnv {
  if (cachedEnv && !forceReload) return cachedEnv;

  const raw = {
    NODE_ENV: cleanOptional(process.env.NODE_ENV),
    APP_URL: cleanOptional(process.env.APP_URL),
    MARKETPLACE_MODE: cleanOptional(process.env.MARKETPLACE_MODE),
    AMAZON_MODE: cleanOptional(process.env.AMAZON_MODE),
    FLIPKART_MODE: cleanOptional(process.env.FLIPKART_MODE),
    STORAGE_MODE: cleanOptional(process.env.STORAGE_MODE),
    DATABASE_URL: cleanOptional(process.env.DATABASE_URL),
    ENCRYPTION_KEY: cleanOptional(process.env.ENCRYPTION_KEY),
    OAUTH_STATE_SECRET: cleanOptional(process.env.OAUTH_STATE_SECRET),
    SYNC_OVERLAP_MINUTES: cleanOptional(process.env.SYNC_OVERLAP_MINUTES),
    SYNC_INITIAL_LOOKBACK_DAYS: cleanOptional(process.env.SYNC_INITIAL_LOOKBACK_DAYS),
    SYNC_MAX_PAGES: cleanOptional(process.env.SYNC_MAX_PAGES),
    API_TIMEOUT_MS: cleanOptional(process.env.API_TIMEOUT_MS),
    API_MAX_RETRIES: cleanOptional(process.env.API_MAX_RETRIES),

    AMAZON_SP_API_ENDPOINT: cleanOptional(process.env.AMAZON_SP_API_ENDPOINT),
    AMAZON_LWA_TOKEN_URL: cleanOptional(process.env.AMAZON_LWA_TOKEN_URL),
    AMAZON_MARKETPLACE_ID: cleanOptional(process.env.AMAZON_MARKETPLACE_ID),
    AMAZON_REGION: cleanOptional(process.env.AMAZON_REGION),
    AMAZON_SELLER_ACCOUNT_ID: cleanOptional(process.env.AMAZON_SELLER_ACCOUNT_ID),
    AMAZON_LWA_CLIENT_ID: cleanOptional(process.env.AMAZON_LWA_CLIENT_ID),
    AMAZON_LWA_CLIENT_SECRET: cleanOptional(process.env.AMAZON_LWA_CLIENT_SECRET),
    AMAZON_LWA_REFRESH_TOKEN: cleanOptional(process.env.AMAZON_LWA_REFRESH_TOKEN),
    AMAZON_HAS_PII_ACCESS: cleanOptional(process.env.AMAZON_HAS_PII_ACCESS),

    FLIPKART_API_BASE_URL: cleanOptional(process.env.FLIPKART_API_BASE_URL),
    FLIPKART_OAUTH_BASE_URL: cleanOptional(process.env.FLIPKART_OAUTH_BASE_URL),
    FLIPKART_SELLER_ACCOUNT_ID: cleanOptional(process.env.FLIPKART_SELLER_ACCOUNT_ID),
    FLIPKART_CLIENT_ID: cleanOptional(process.env.FLIPKART_CLIENT_ID),
    FLIPKART_CLIENT_SECRET: cleanOptional(process.env.FLIPKART_CLIENT_SECRET),
    FLIPKART_REDIRECT_URI: cleanOptional(process.env.FLIPKART_REDIRECT_URI),
    FLIPKART_OAUTH_SCOPE: cleanOptional(process.env.FLIPKART_OAUTH_SCOPE),
    FLIPKART_ACCESS_TOKEN: cleanOptional(process.env.FLIPKART_ACCESS_TOKEN),
    FLIPKART_REFRESH_TOKEN: cleanOptional(process.env.FLIPKART_REFRESH_TOKEN),
    FLIPKART_PAGE_SIZE: cleanOptional(process.env.FLIPKART_PAGE_SIZE),
  };

  cachedEnv = EnvSchema.parse(raw);
  return cachedEnv;
}

export function hasAmazonCredentials(env = getEnv()): boolean {
  return Boolean(
    env.AMAZON_LWA_CLIENT_ID &&
      env.AMAZON_LWA_CLIENT_SECRET &&
      env.AMAZON_LWA_REFRESH_TOKEN
  );
}

export function hasFlipkartAppCredentials(env = getEnv()): boolean {
  return Boolean(env.FLIPKART_CLIENT_ID && env.FLIPKART_CLIENT_SECRET);
}

export function hasFlipkartTokenCredentials(
  env = getEnv(),
  hasStoredToken = false
): boolean {
  if (hasStoredToken) return true;
  return Boolean(
    env.FLIPKART_ACCESS_TOKEN ||
      (hasFlipkartAppCredentials(env) && env.FLIPKART_REFRESH_TOKEN)
  );
}

export type RuntimeMode = "live" | "mock";

export function resolveMarketplaceMode(
  marketplace: "AMAZON" | "FLIPKART",
  options?: { hasStoredFlipkartToken?: boolean; env?: AppEnv }
): { mode: RuntimeMode; reason: string } {
  const env = options?.env ?? getEnv();
  const setting =
    marketplace === "AMAZON"
      ? env.AMAZON_MODE ?? env.MARKETPLACE_MODE
      : env.FLIPKART_MODE ?? env.MARKETPLACE_MODE;

  const hasCreds =
    marketplace === "AMAZON"
      ? hasAmazonCredentials(env)
      : hasFlipkartTokenCredentials(env, options?.hasStoredFlipkartToken);

  if (setting === "mock") {
    return {
      mode: "mock",
      reason: `${marketplace}_MODE is explicitly set to mock`,
    };
  }

  if (setting === "live") {
    return {
      mode: "live",
      reason: hasCreds
        ? "Live API credentials configured"
        : `Forced live mode, but ${marketplace} credentials are missing`,
    };
  }

  if (hasCreds) {
    return {
      mode: "live",
      reason: "Live API credentials detected",
    };
  }

  return {
    mode: "mock",
    reason:
      marketplace === "AMAZON"
        ? "Missing AMAZON_LWA_CLIENT_ID, AMAZON_LWA_CLIENT_SECRET, or AMAZON_LWA_REFRESH_TOKEN"
        : "Missing Flipkart OAuth access/refresh token or app credentials",
  };
}

export function resolveStorageMode(env = getEnv()): "prisma" | "memory" {
  if (env.STORAGE_MODE === "memory") return "memory";
  if (env.STORAGE_MODE === "prisma") return "prisma";
  return env.DATABASE_URL ? "prisma" : "memory";
}
