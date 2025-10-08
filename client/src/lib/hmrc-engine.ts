import type {
  NormalizedTransaction,
  FifoLot,
  Disposal,
  MatchedLot,
  TaxYearSummary,
} from '@shared/schema';
import { getUKTaxYear, formatTaxYearDates, getAllTaxYears } from './tax-years';
import { v4 as uuidv4 } from 'uuid';

interface Section104Pool {
  assetSymbol: string;
  assetAddress?: string;
  totalQuantity: number;
  totalCostGBP: number;
  avgCostPerUnit: number;
  acquisitions: NormalizedTransaction[];
}

interface HmrcCalculationResult {
  lots: FifoLot[];
  disposals: Disposal[];
  taxYearSummaries: TaxYearSummary[];
  pools: Section104Pool[];
}

/**
 * HMRC-compliant share matching for UK capital gains tax
 * 
 * Matching order:
 * 1. Same-day rule: Match with acquisitions on same day
 * 2. 30-day rule (bed-and-breakfast): Match with acquisitions in next 30 days
 * 3. Section 104 pool: Match with pooled shares at average cost
 */
export function calculateHmrcGains(
  transactions: NormalizedTransaction[]
): HmrcCalculationResult {
  // Sort by timestamp
  const sortedTxs = [...transactions].sort((a, b) => a.timestamp - b.timestamp);
  
  // Group by asset
  const assetGroups = groupByAsset(sortedTxs);
  
  const allDisposals: Disposal[] = [];
  const section104Pools: Section104Pool[] = [];
  
  // Process each asset separately
  for (const [assetKey, assetTxs] of Object.entries(assetGroups)) {
    const { disposals, pool } = processAssetHmrc(assetTxs);
    allDisposals.push(...disposals);
    if (pool && pool.totalQuantity > 0) {
      section104Pools.push(pool);
    }
  }
  
  // Convert Section 104 pools to FifoLot format for compatibility
  const lots: FifoLot[] = section104Pools.map(pool => ({
    id: uuidv4(),
    assetSymbol: pool.assetSymbol,
    assetAddress: pool.assetAddress,
    acquiredAt: Math.floor(Date.now() / 1000),
    quantity: pool.totalQuantity.toString(),
    originalQuantity: pool.totalQuantity.toString(),
    unitCostGBP: pool.avgCostPerUnit,
    totalCostGBP: pool.totalCostGBP,
    feeGBP: 0,
    txHash: 'section104-pool',
  }));
  
  // Calculate tax year summaries
  const taxYearSummaries = calculateTaxYearSummaries(allDisposals, sortedTxs);
  
  return {
    lots,
    disposals: allDisposals,
    taxYearSummaries,
    pools: section104Pools,
  };
}

function groupByAsset(transactions: NormalizedTransaction[]): Record<string, NormalizedTransaction[]> {
  const groups: Record<string, NormalizedTransaction[]> = {};
  
  for (const tx of transactions) {
    const key = tx.assetAddress || tx.assetSymbol;
    if (!groups[key]) {
      groups[key] = [];
    }
    groups[key].push(tx);
  }
  
  return groups;
}

function processAssetHmrc(transactions: NormalizedTransaction[]): {
  disposals: Disposal[];
  pool: Section104Pool | null;
} {
  const disposals: Disposal[] = [];
  
  // Separate acquisitions and disposals
  const acquisitions = transactions.filter(
    tx => tx.classification === 'buy' || tx.classification === 'income'
  );
  const disposalTxs = transactions.filter(
    tx => tx.classification === 'sell'
  );
  
  // Initialize Section 104 pool
  const pool: Section104Pool = {
    assetSymbol: transactions[0].assetSymbol,
    assetAddress: transactions[0].assetAddress,
    totalQuantity: 0,
    totalCostGBP: 0,
    avgCostPerUnit: 0,
    acquisitions: [],
  };
  
  // Track remaining quantity and cost for each acquisition
  const remainingQty = new Map<string, number>();
  const remainingCost = new Map<string, number>();
  for (const acq of acquisitions) {
    const qty = parseFloat(acq.amount);
    const cost = (acq.priceGBP || 0) * qty + (acq.gasFeeGBP || 0);
    remainingQty.set(acq.id, qty);
    remainingCost.set(acq.id, cost);
  }
  
  // Process each disposal
  for (const disposalTx of disposalTxs) {
    const disposal = processDisposal(disposalTx, acquisitions, pool, remainingQty, remainingCost);
    if (disposal) {
      disposals.push(disposal);
    }
  }
  
  // Add remaining acquisitions to Section 104 pool
  for (const acq of acquisitions) {
    const remainingQ = remainingQty.get(acq.id) || 0;
    const remainingC = remainingCost.get(acq.id) || 0;
    if (remainingQ > 0 && remainingC > 0) {
      // Add the residual cost directly to pool (no recalculation)
      pool.totalQuantity += remainingQ;
      pool.totalCostGBP += remainingC;
      pool.avgCostPerUnit = pool.totalCostGBP / pool.totalQuantity;
      pool.acquisitions.push(acq);
    }
  }
  
  return { disposals, pool: pool.totalQuantity > 0 ? pool : null };
}

function processDisposal(
  disposalTx: NormalizedTransaction,
  acquisitions: NormalizedTransaction[],
  pool: Section104Pool,
  remainingQty: Map<string, number>,
  remainingCost: Map<string, number>
): Disposal | null {
  let qtyToMatch = parseFloat(disposalTx.amount);
  if (qtyToMatch <= 0) return null;
  
  const matchedLots: MatchedLot[] = [];
  let totalAllocatedCost = 0;
  
  // Step 1: Same-day matching
  const sameDay = getSameDayDate(disposalTx.timestamp);
  const sameDayAcqs = acquisitions.filter(
    acq => (remainingQty.get(acq.id) || 0) > 0 && getSameDayDate(acq.timestamp) === sameDay
  );
  
  for (const acq of sameDayAcqs) {
    if (qtyToMatch <= 0) break;
    
    const availableQty = remainingQty.get(acq.id) || 0;
    const availableCost = remainingCost.get(acq.id) || 0;
    if (availableQty <= 0) continue;
    
    const matchQty = Math.min(qtyToMatch, availableQty);
    const unitCost = availableCost / availableQty;
    const allocatedCost = unitCost * matchQty;
    
    matchedLots.push({
      acquisitionLotId: acq.id,
      acquisitionDate: acq.timestamp,
      acquisitionTxHash: acq.txHash,
      quantityMatched: matchQty.toString(),
      unitCostGBP: unitCost,
      allocatedCostGBP: allocatedCost,
    });
    
    totalAllocatedCost += allocatedCost;
    qtyToMatch -= matchQty;
    remainingQty.set(acq.id, availableQty - matchQty);
    remainingCost.set(acq.id, availableCost - allocatedCost);
  }
  
  // Step 2: 30-day bed-and-breakfast rule
  const next30Days = disposalTx.timestamp + (30 * 24 * 60 * 60);
  const bedBreakfastAcqs = acquisitions.filter(
    acq => (remainingQty.get(acq.id) || 0) > 0 && 
           acq.timestamp > disposalTx.timestamp &&
           acq.timestamp <= next30Days
  ).sort((a, b) => a.timestamp - b.timestamp);
  
  for (const acq of bedBreakfastAcqs) {
    if (qtyToMatch <= 0) break;
    
    const availableQty = remainingQty.get(acq.id) || 0;
    const availableCost = remainingCost.get(acq.id) || 0;
    if (availableQty <= 0) continue;
    
    const matchQty = Math.min(qtyToMatch, availableQty);
    const unitCost = availableCost / availableQty;
    const allocatedCost = unitCost * matchQty;
    
    matchedLots.push({
      acquisitionLotId: acq.id,
      acquisitionDate: acq.timestamp,
      acquisitionTxHash: acq.txHash,
      quantityMatched: matchQty.toString(),
      unitCostGBP: unitCost,
      allocatedCostGBP: allocatedCost,
    });
    
    totalAllocatedCost += allocatedCost;
    qtyToMatch -= matchQty;
    remainingQty.set(acq.id, availableQty - matchQty);
    remainingCost.set(acq.id, availableCost - allocatedCost);
  }
  
  // Step 3: Section 104 pool
  if (qtyToMatch > 0 && pool.totalQuantity > 0) {
    const poolMatchQty = Math.min(qtyToMatch, pool.totalQuantity);
    const allocatedCost = pool.avgCostPerUnit * poolMatchQty;
    
    matchedLots.push({
      acquisitionLotId: 'section104-pool',
      acquisitionDate: 0, // Pool doesn't have single date
      acquisitionTxHash: 'section104-pool',
      quantityMatched: poolMatchQty.toString(),
      unitCostGBP: pool.avgCostPerUnit,
      allocatedCostGBP: allocatedCost,
    });
    
    totalAllocatedCost += allocatedCost;
    pool.totalQuantity -= poolMatchQty;
    pool.totalCostGBP -= allocatedCost;
    if (pool.totalQuantity > 0) {
      pool.avgCostPerUnit = pool.totalCostGBP / pool.totalQuantity;
    }
    qtyToMatch -= poolMatchQty;
  }
  
  // Calculate proceeds and gain/loss
  const priceGBP = disposalTx.priceGBP || 0;
  const disposalQty = parseFloat(disposalTx.amount);
  const gasFeeGBP = disposalTx.gasFeeGBP || 0;
  const proceedsGBP = (disposalQty * priceGBP) - gasFeeGBP;
  const gainLossGBP = proceedsGBP - totalAllocatedCost;
  
  return {
    id: uuidv4(),
    txHash: disposalTx.txHash,
    disposalDate: disposalTx.timestamp,
    assetSymbol: disposalTx.assetSymbol,
    assetAddress: disposalTx.assetAddress,
    quantity: disposalTx.amount,
    proceedsGBP,
    disposalFeeGBP: gasFeeGBP,
    totalCostGBP: totalAllocatedCost,
    gainLossGBP,
    matchedLots,
  };
}

function addToSection104Pool(pool: Section104Pool, acquisition: NormalizedTransaction): void {
  const qty = parseFloat(acquisition.amount);
  const costGBP = (acquisition.priceGBP || 0) * qty + (acquisition.gasFeeGBP || 0);
  
  pool.totalQuantity += qty;
  pool.totalCostGBP += costGBP;
  pool.avgCostPerUnit = pool.totalCostGBP / pool.totalQuantity;
  pool.acquisitions.push(acquisition);
}

function getSameDayDate(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  return date.toISOString().split('T')[0];
}

function calculateTaxYearSummaries(
  disposals: Disposal[],
  transactions: NormalizedTransaction[]
): TaxYearSummary[] {
  // Group disposals by tax year
  const taxYearMap = new Map<string, Disposal[]>();
  
  for (const disposal of disposals) {
    const taxYear = getUKTaxYear(disposal.disposalDate);
    if (!taxYearMap.has(taxYear)) {
      taxYearMap.set(taxYear, []);
    }
    taxYearMap.get(taxYear)!.push(disposal);
  }
  
  const summaries: TaxYearSummary[] = [];
  
  Array.from(taxYearMap.entries()).forEach(([taxYear, yearDisposals]) => {
    const { startDate, endDate } = formatTaxYearDates(taxYear);
    
    let totalProceeds = 0;
    let totalCosts = 0;
    let totalGains = 0;
    let totalLosses = 0;
    
    // Group by asset
    const assetMap = new Map<string, Disposal[]>();
    for (const disposal of yearDisposals) {
      const key = disposal.assetAddress || disposal.assetSymbol;
      if (!assetMap.has(key)) {
        assetMap.set(key, []);
      }
      assetMap.get(key)!.push(disposal);
    }
    
    const assetSummaries: any[] = [];
    assetMap.forEach((assetDisposals, _) => {
      const asset = assetDisposals[0];
      let proceeds = 0;
      let costs = 0;
      let gains = 0;
      let losses = 0;
      
      for (const disposal of assetDisposals) {
        proceeds += disposal.proceedsGBP;
        costs += disposal.totalCostGBP;
        
        if (disposal.gainLossGBP > 0) {
          gains += disposal.gainLossGBP;
        } else {
          losses += Math.abs(disposal.gainLossGBP);
        }
      }
      
      totalProceeds += proceeds;
      totalCosts += costs;
      totalGains += gains;
      totalLosses += losses;
      
      assetSummaries.push({
        assetSymbol: asset.assetSymbol,
        proceedsGBP: proceeds,
        allowableCostsGBP: costs,
        gainsGBP: gains,
        lossesGBP: losses,
        netGBP: gains - losses,
        disposalCount: assetDisposals.length,
      });
    });
    
    summaries.push({
      taxYear,
      startDate,
      endDate,
      totalProceedsGBP: totalProceeds,
      totalAllowableCostsGBP: totalCosts,
      totalGainsGBP: totalGains,
      totalLossesGBP: totalLosses,
      netGainLossGBP: totalGains - totalLosses,
      assetSummaries,
      disposals: yearDisposals,
    });
  });
  
  return summaries.sort((a, b) => a.taxYear.localeCompare(b.taxYear));
}
