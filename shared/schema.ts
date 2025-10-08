import { z } from "zod";

// ============================================================================
// TRANSACTION SCHEMAS
// ============================================================================

export const transactionTypeEnum = z.enum([
  'buy',
  'sell', 
  'swap',
  'transfer',
  'income'
]);

export const transactionSourceEnum = z.enum([
  'eth',
  'erc20',
  'internal'
]);

export const directionEnum = z.enum(['in', 'out', 'self']);

// Normalized transaction from Etherscan or CSV
export const normalizedTransactionSchema = z.object({
  id: z.string(), // Composite key: txHash-logIndex (or txHash-0 if no logIndex)
  txHash: z.string(),
  logIndex: z.number().optional(),
  timestamp: z.number(), // Unix timestamp
  blockNumber: z.number(),
  from: z.string(),
  to: z.string(),
  type: transactionSourceEnum,
  assetSymbol: z.string(),
  assetAddress: z.string().optional(),
  decimals: z.number().default(18),
  amount: z.string(), // Keep as string to preserve precision
  gasUsed: z.string().optional(),
  gasPrice: z.string().optional(),
  gasFeeEth: z.string().optional(),
  gasFeeGBP: z.number().optional(), // Calculated using ETH price
  dexHint: z.string().optional(),
  direction: directionEnum,
  classification: transactionTypeEnum.optional(),
  notes: z.string().optional(),
  priceGBP: z.number().optional(),
  priceSource: z.string().optional(),
  priceOverride: z.number().optional(),
  raw: z.any().optional(),
});

export type NormalizedTransaction = z.infer<typeof normalizedTransactionSchema>;
export type TransactionType = z.infer<typeof transactionTypeEnum>;
export type TransactionSource = z.infer<typeof transactionSourceEnum>;
export type Direction = z.infer<typeof directionEnum>;

// ============================================================================
// FIFO LOT SCHEMAS
// ============================================================================

export const fifoLotSchema = z.object({
  id: z.string(),
  assetSymbol: z.string(),
  assetAddress: z.string().optional(),
  acquiredAt: z.number(), // Unix timestamp
  quantity: z.string(), // Remaining quantity (string for precision)
  originalQuantity: z.string(),
  unitCostGBP: z.number(),
  totalCostGBP: z.number(),
  feeGBP: z.number(),
  txHash: z.string(),
});

export type FifoLot = z.infer<typeof fifoLotSchema>;

// ============================================================================
// DISPOSAL & MATCHED LOT SCHEMAS
// ============================================================================

export const matchedLotSchema = z.object({
  acquisitionLotId: z.string(),
  acquisitionDate: z.number(),
  acquisitionTxHash: z.string(),
  quantityMatched: z.string(),
  unitCostGBP: z.number(),
  allocatedCostGBP: z.number(),
});

export type MatchedLot = z.infer<typeof matchedLotSchema>;

export const disposalSchema = z.object({
  id: z.string(),
  txHash: z.string(),
  disposalDate: z.number(),
  assetSymbol: z.string(),
  assetAddress: z.string().optional(),
  quantity: z.string(),
  proceedsGBP: z.number(),
  disposalFeeGBP: z.number(),
  totalCostGBP: z.number(),
  gainLossGBP: z.number(),
  matchedLots: z.array(matchedLotSchema),
});

export type Disposal = z.infer<typeof disposalSchema>;

// ============================================================================
// TAX YEAR SUMMARY SCHEMAS
// ============================================================================

export const assetSummarySchema = z.object({
  assetSymbol: z.string(),
  proceedsGBP: z.number(),
  allowableCostsGBP: z.number(),
  gainsGBP: z.number(),
  lossesGBP: z.number(),
  netGBP: z.number(),
  disposalCount: z.number(),
});

export type AssetSummary = z.infer<typeof assetSummarySchema>;

export const taxYearSummarySchema = z.object({
  taxYear: z.string(), // e.g., "2023/24"
  startDate: z.string(), // ISO date
  endDate: z.string(), // ISO date
  totalProceedsGBP: z.number(),
  totalAllowableCostsGBP: z.number(),
  totalGainsGBP: z.number(),
  totalLossesGBP: z.number(),
  netGainLossGBP: z.number(),
  assetSummaries: z.array(assetSummarySchema),
  disposals: z.array(disposalSchema),
});

export type TaxYearSummary = z.infer<typeof taxYearSummarySchema>;

// ============================================================================
// CSV MAPPING SCHEMAS
// ============================================================================

export const csvFieldMappingSchema = z.object({
  dateField: z.string().optional(),
  timeField: z.string().optional(),
  txHashField: z.string().optional(),
  fromField: z.string().optional(),
  toField: z.string().optional(),
  tokenField: z.string().optional(),
  amountField: z.string().optional(),
  feeField: z.string().optional(),
  directionField: z.string().optional(),
  notesField: z.string().optional(),
});

export type CsvFieldMapping = z.infer<typeof csvFieldMappingSchema>;

// ============================================================================
// PRICE CACHE SCHEMAS
// ============================================================================

export const priceCacheEntrySchema = z.object({
  key: z.string(), // e.g., "ETH_2024-01-15_12"
  assetSymbol: z.string(),
  assetAddress: z.string().optional(),
  timestamp: z.number(),
  priceGBP: z.number(),
  priceUSD: z.number().optional(),
  source: z.string(), // 'coingecko', 'cryptocompare', 'manual'
  fetchedAt: z.number(),
});

export type PriceCacheEntry = z.infer<typeof priceCacheEntrySchema>;

// ============================================================================
// SETTINGS SCHEMAS
// ============================================================================

export const settingsSchema = z.object({
  walletAddresses: z.array(z.string()),
  defaultCurrency: z.literal('GBP'),
  priceProvider: z.enum(['coingecko', 'cryptocompare']),
  calculationMethod: z.enum(['fifo', 'hmrc']).default('hmrc'), // HMRC = same-day/30-day/Section 104
  annualExemptAmount: z.number().default(3000), // UK 2024/25
  basicRateCGT: z.number().default(10),
  higherRateCGT: z.number().default(20),
  theme: z.enum(['light', 'dark']).default('light'),
  unlockToken: z.string().optional(),
  unlockTokenExpiry: z.number().optional(),
});

export type Settings = z.infer<typeof settingsSchema>;

export const insertSettingsSchema = settingsSchema.partial();
export type InsertSettings = z.infer<typeof insertSettingsSchema>;

// ============================================================================
// IMPORT SCHEMAS
// ============================================================================

export const importSourceSchema = z.object({
  id: z.string(),
  type: z.enum(['etherscan', 'csv']),
  walletAddress: z.string().optional(),
  fileName: z.string().optional(),
  importedAt: z.number(),
  transactionCount: z.number(),
  metadata: z.any().optional(),
});

export type ImportSource = z.infer<typeof importSourceSchema>;

// ============================================================================
// EXPORT SCHEMAS
// ============================================================================

export const exportTypeEnum = z.enum([
  'transactions',
  'matched_lots',
  'tax_year_summary'
]);

export type ExportType = z.infer<typeof exportTypeEnum>;

// ============================================================================
// API REQUEST/RESPONSE SCHEMAS
// ============================================================================

export const importWalletRequestSchema = z.object({
  address: z.string(),
  startBlock: z.number().optional(),
  endBlock: z.number().optional(),
});

export type ImportWalletRequest = z.infer<typeof importWalletRequestSchema>;

export const importWalletResponseSchema = z.object({
  success: z.boolean(),
  transactionCount: z.number(),
  importId: z.string(),
  message: z.string().optional(),
});

export type ImportWalletResponse = z.infer<typeof importWalletResponseSchema>;

export const calculateGainsRequestSchema = z.object({
  transactions: z.array(normalizedTransactionSchema),
  settings: settingsSchema,
});

export type CalculateGainsRequest = z.infer<typeof calculateGainsRequestSchema>;

export const calculateGainsResponseSchema = z.object({
  lots: z.array(fifoLotSchema),
  disposals: z.array(disposalSchema),
  taxYearSummaries: z.array(taxYearSummarySchema),
});

export type CalculateGainsResponse = z.infer<typeof calculateGainsResponseSchema>;

// ============================================================================
// STRIPE/UNLOCK SCHEMAS
// ============================================================================

export const unlockTokenSchema = z.object({
  token: z.string(),
  expiresAt: z.number(),
  scope: z.string(),
});

export type UnlockToken = z.infer<typeof unlockTokenSchema>;
