import { z } from "zod";
const ValueOriginSchema = z.enum([
  "observed",
  "user_assumption",
  "estimated",
  "unknown",
]);

export const MarginInputSchema = z.object({
  skuId: z.string().optional(),
  skuTitle: z.string().optional(),
  sellingPriceUsd: z.number().finite(),
  supplierUnitCostUsd: z.number().finite().min(0),
  moq: z.number().finite().min(0),
  freightPerUnitUsd: z.number().finite().min(0),
  dutyRatePct: z.number().finite().min(0).max(200),
  prepPerUnitUsd: z.number().finite().min(0),
  marketplaceFeePct: z.number().finite().min(0).max(100),
  paymentFeePct: z.number().finite().min(0).max(100),
  adCpaUsd: z.number().finite().min(0),
  returnRatePct: z.number().finite().min(0).max(100),
  otherCostPerUnitUsd: z.number().finite().min(0).optional(),
  origins: z.record(z.string(), ValueOriginSchema).optional(),
});

