import { resolveStorageMode } from "@/lib/config/env";
import { MemoryMarketplaceRepository } from "./memory-store";
import { PrismaMarketplaceRepository } from "./prisma-store";
import type { MarketplaceRepository } from "./repository";

const globalForRepo = globalThis as unknown as {
  unibazarRepo?: MarketplaceRepository;
};

export function getRepository(): MarketplaceRepository {
  if (!globalForRepo.unibazarRepo) {
    const mode = resolveStorageMode();
    globalForRepo.unibazarRepo =
      mode === "prisma"
        ? new PrismaMarketplaceRepository()
        : new MemoryMarketplaceRepository();
  }
  return globalForRepo.unibazarRepo;
}

export type { MarketplaceRepository, OrderFilter, UpsertOrderOutcome } from "./repository";
export { MemoryMarketplaceRepository } from "./memory-store";
export { PrismaMarketplaceRepository } from "./prisma-store";
