import type {
  NormalizedTransaction,
  FifoLot,
  Disposal,
  MatchedLot,
  TaxYearSummary,
  AssetSummary,
} from '@shared/schema';
import { getUKTaxYear, formatTaxYearDates, getAllTaxYears } from './tax-years';
import { v4 as uuidv4 } from 'uuid';

interface AssetLotQueue {
  [assetSymbol: string]: FifoLot[];
}

export interface FifoCalculationResult {
  lots: FifoLot[];
  disposals: Disposal[];
  taxYearSummaries: TaxYearSummary[];
}

export function calculateFifoGains(
  transactions: NormalizedTransaction[]
): FifoCalculationResult {
  // Sort transactions by timestamp (oldest first)
  const sortedTxs = [...transactions].sort((a, b) => a.timestamp - b.timestamp);
  
  const assetQueues: AssetLotQueue = {};
  const allDisposals: Disposal[] = [];
  
  // Process each transaction
  for (const tx of sortedTxs) {
    const asset = tx.assetSymbol;
    
    // Initialize queue for this asset if needed
    if (!assetQueues[asset]) {
      assetQueues[asset] = [];
    }
    
    if (tx.classification === 'buy' || tx.classification === 'income') {
      // Acquisition: add to FIFO queue
      handleAcquisition(tx, assetQueues[asset]);
    } else if (tx.classification === 'sell') {
      // Disposal: pop from FIFO queue
      const disposal = handleDisposal(tx, assetQueues[asset]);
      if (disposal) {
        allDisposals.push(disposal);
      }
    } else if (tx.classification === 'swap') {
      // Swap: both disposal and acquisition
      // This would need more complex logic to handle properly
      // For now, treat as sell/buy pair
    } else if (tx.classification === 'transfer') {
      // Internal transfer: no gain/loss
      // Could move lots between queues if tracking multiple addresses separately
    }
  }
  
  // Collect all remaining lots
  const allLots: FifoLot[] = [];
  for (const queue of Object.values(assetQueues)) {
    allLots.push(...queue);
  }
  
  // Group disposals by tax year
  const taxYearSummaries = calculateTaxYearSummaries(allDisposals, sortedTxs);
  
  return {
    lots: allLots,
    disposals: allDisposals,
    taxYearSummaries,
  };
}

function handleAcquisition(tx: NormalizedTransaction, queue: FifoLot[]): void {
  const qty = parseFloat(tx.amount);
  if (qty <= 0) return;
  
  // Calculate cost including gas fees
  const priceGBP = tx.priceGBP || 0;
  // Use stored gasFeeGBP if available (correctly priced in ETH), fallback to 0
  const gasFeeGBP = tx.gasFeeGBP || 0;
  
  const totalCostGBP = (qty * priceGBP) + gasFeeGBP;
  const unitCostGBP = qty > 0 ? totalCostGBP / qty : 0;
  
  const lot: FifoLot = {
    id: uuidv4(),
    assetSymbol: tx.assetSymbol,
    assetAddress: tx.assetAddress,
    acquiredAt: tx.timestamp,
    quantity: tx.amount,
    originalQuantity: tx.amount,
    unitCostGBP,
    totalCostGBP,
    feeGBP: gasFeeGBP,
    txHash: tx.txHash,
  };
  
  queue.push(lot);
}

function handleDisposal(tx: NormalizedTransaction, queue: FifoLot[]): Disposal | null {
  let qtyToDispose = parseFloat(tx.amount);
  if (qtyToDispose <= 0) return null;
  
  const matchedLots: MatchedLot[] = [];
  let totalAllocatedCost = 0;
  
  // Pop lots from queue (FIFO) until we've matched the disposal quantity
  while (qtyToDispose > 0 && queue.length > 0) {
    const lot = queue[0];
    const lotQty = parseFloat(lot.quantity);
    
    if (lotQty <= qtyToDispose) {
      // Use entire lot
      matchedLots.push({
        acquisitionLotId: lot.id,
        acquisitionDate: lot.acquiredAt,
        acquisitionTxHash: lot.txHash,
        quantityMatched: lot.quantity,
        unitCostGBP: lot.unitCostGBP,
        allocatedCostGBP: lot.totalCostGBP,
      });
      
      totalAllocatedCost += lot.totalCostGBP;
      qtyToDispose -= lotQty;
      queue.shift(); // Remove lot from queue
    } else {
      // Use partial lot
      const matchedQty = qtyToDispose;
      const allocatedCost = lot.unitCostGBP * matchedQty;
      
      matchedLots.push({
        acquisitionLotId: lot.id,
        acquisitionDate: lot.acquiredAt,
        acquisitionTxHash: lot.txHash,
        quantityMatched: matchedQty.toString(),
        unitCostGBP: lot.unitCostGBP,
        allocatedCostGBP: allocatedCost,
      });
      
      totalAllocatedCost += allocatedCost;
      
      // Update lot with remaining quantity
      const remainingQty = lotQty - matchedQty;
      lot.quantity = remainingQty.toString();
      lot.totalCostGBP = lot.unitCostGBP * remainingQty;
      
      qtyToDispose = 0;
    }
  }
  
  // Calculate proceeds (including gas fee reduction)
  const priceGBP = tx.priceGBP || 0;
  const disposalQty = parseFloat(tx.amount);
  // Use stored gasFeeGBP if available (correctly priced in ETH), fallback to 0
  const gasFeeGBP = tx.gasFeeGBP || 0;
  
  const proceedsGBP = (disposalQty * priceGBP) - gasFeeGBP;
  const gainLossGBP = proceedsGBP - totalAllocatedCost;
  
  const disposal: Disposal = {
    id: uuidv4(),
    txHash: tx.txHash,
    disposalDate: tx.timestamp,
    assetSymbol: tx.assetSymbol,
    assetAddress: tx.assetAddress,
    quantity: tx.amount,
    proceedsGBP,
    disposalFeeGBP: gasFeeGBP,
    totalCostGBP: totalAllocatedCost,
    gainLossGBP,
    matchedLots,
  };
  
  return disposal;
}

function calculateTaxYearSummaries(
  disposals: Disposal[],
  allTransactions: NormalizedTransaction[]
): TaxYearSummary[] {
  const taxYears = getAllTaxYears(disposals);
  const summaries: TaxYearSummary[] = [];
  
  for (const taxYear of taxYears) {
    const { startDate, endDate } = formatTaxYearDates(taxYear);
    
    // Filter disposals for this tax year
    const yearDisposals = disposals.filter(d => getUKTaxYear(d.disposalDate) === taxYear);
    
    // Calculate totals
    let totalProceeds = 0;
    let totalCosts = 0;
    let totalGains = 0;
    let totalLosses = 0;
    
    const assetMap = new Map<string, AssetSummary>();
    
    for (const disposal of yearDisposals) {
      totalProceeds += disposal.proceedsGBP;
      totalCosts += disposal.totalCostGBP;
      
      if (disposal.gainLossGBP > 0) {
        totalGains += disposal.gainLossGBP;
      } else {
        totalLosses += Math.abs(disposal.gainLossGBP);
      }
      
      // Update asset summary
      const asset = disposal.assetSymbol;
      if (!assetMap.has(asset)) {
        assetMap.set(asset, {
          assetSymbol: asset,
          proceedsGBP: 0,
          allowableCostsGBP: 0,
          gainsGBP: 0,
          lossesGBP: 0,
          netGBP: 0,
          disposalCount: 0,
        });
      }
      
      const assetSummary = assetMap.get(asset)!;
      assetSummary.proceedsGBP += disposal.proceedsGBP;
      assetSummary.allowableCostsGBP += disposal.totalCostGBP;
      assetSummary.disposalCount++;
      
      if (disposal.gainLossGBP > 0) {
        assetSummary.gainsGBP += disposal.gainLossGBP;
      } else {
        assetSummary.lossesGBP += Math.abs(disposal.gainLossGBP);
      }
      assetSummary.netGBP = assetSummary.gainsGBP - assetSummary.lossesGBP;
    }
    
    summaries.push({
      taxYear,
      startDate,
      endDate,
      totalProceedsGBP: totalProceeds,
      totalAllowableCostsGBP: totalCosts,
      totalGainsGBP: totalGains,
      totalLossesGBP: totalLosses,
      netGainLossGBP: totalGains - totalLosses,
      assetSummaries: Array.from(assetMap.values()),
      disposals: yearDisposals,
    });
  }
  
  return summaries;
}
