import { useMutation } from '@tanstack/react-query';
import { getAllTransactions, getAllDisposals, getAllTaxYearSummaries } from '@/lib/db';
import { downloadCSV } from '@/lib/csv-parser';
import Papa from 'papaparse';

export function useExportTransactions() {
  return useMutation({
    mutationFn: async () => {
      const transactions = await getAllTransactions();
      
      const csv = Papa.unparse(transactions.map(tx => ({
        date: new Date(tx.timestamp * 1000).toISOString(),
        type: tx.classification || 'unknown',
        asset: tx.assetSymbol,
        qty: tx.amount,
        fee_asset: 'ETH',
        fee_qty: tx.gasFeeEth || '0',
        price_gbp: tx.priceGBP || '',
        notes: tx.notes || '',
        tx_hash: tx.txHash,
      })));
      
      downloadCSV(csv, `byteledger-transactions-${Date.now()}.csv`);
    },
  });
}

export function useExportMatchedLots() {
  return useMutation({
    mutationFn: async () => {
      const disposals = await getAllDisposals();
      
      const rows = disposals.flatMap(disposal => 
        disposal.matchedLots.map(lot => ({
          disposal_hash: disposal.txHash,
          disposal_date: new Date(disposal.disposalDate * 1000).toISOString(),
          asset: disposal.assetSymbol,
          qty_matched: lot.quantityMatched,
          acq_date: new Date(lot.acquisitionDate * 1000).toISOString(),
          acq_unit_cost_gbp: lot.unitCostGBP.toFixed(2),
          allocated_cost_gbp: lot.allocatedCostGBP.toFixed(2),
          proceeds_gbp: (parseFloat(lot.quantityMatched) * (disposal.proceedsGBP / parseFloat(disposal.quantity))).toFixed(2),
          gain_loss_gbp: (parseFloat(lot.quantityMatched) * (disposal.gainLossGBP / parseFloat(disposal.quantity))).toFixed(2),
        }))
      );
      
      const csv = Papa.unparse(rows);
      downloadCSV(csv, `byteledger-matched-lots-${Date.now()}.csv`);
    },
  });
}

export function useExportTaxYearSummary() {
  return useMutation({
    mutationFn: async () => {
      const summaries = await getAllTaxYearSummaries();
      
      const rows = summaries.map(summary => ({
        tax_year: summary.taxYear,
        proceeds_gbp: summary.totalProceedsGBP.toFixed(2),
        allowable_costs_gbp: summary.totalAllowableCostsGBP.toFixed(2),
        gains_gbp: summary.totalGainsGBP.toFixed(2),
        losses_gbp: summary.totalLossesGBP.toFixed(2),
        net_gbp: summary.netGainLossGBP.toFixed(2),
      }));
      
      const csv = Papa.unparse(rows);
      downloadCSV(csv, `byteledger-tax-summary-${Date.now()}.csv`);
    },
  });
}
