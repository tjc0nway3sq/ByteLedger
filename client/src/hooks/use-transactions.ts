import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  getAllTransactions, 
  saveTransactions,
  getAllLots,
  getAllDisposals,
  getAllTaxYearSummaries,
  saveLots,
  saveDisposals,
  saveTaxYearSummaries,
  getAllImportSources,
  saveImportSource,
  getSettings,
} from '@/lib/db';
import { fetchWalletTransactions } from '@/lib/etherscan';
import { parseCSV, mapEtherscanCSV, mapERC20CSV, detectEtherscanFormat, detectERC20Format } from '@/lib/csv-parser';
import { classifyTransactions, deduplicateTransactions } from '@/lib/classification';
import { calculateFifoGains } from '@/lib/fifo-engine';
import { calculateHmrcGains } from '@/lib/hmrc-engine';
import { getHistoricalPriceGBP } from '@/lib/pricing';
import type { NormalizedTransaction, ImportSource } from '@shared/schema';
import { v4 as uuidv4 } from 'uuid';

export function useTransactions() {
  return useQuery({
    queryKey: ['/api/transactions'],
    queryFn: getAllTransactions,
  });
}

export function useImportWallet() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (address: string) => {
      const transactions = await fetchWalletTransactions(address);
      
      // Deduplicate
      const deduplicated = deduplicateTransactions(transactions);
      
      // Save to IndexedDB
      await saveTransactions(deduplicated);
      
      // Save import source
      const importSource: ImportSource = {
        id: uuidv4(),
        type: 'etherscan',
        walletAddress: address,
        importedAt: Date.now() / 1000,
        transactionCount: deduplicated.length,
      };
      await saveImportSource(importSource);
      
      return {
        success: true,
        transactionCount: deduplicated.length,
        importId: importSource.id,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/imports'] });
    },
  });
}

export function useImportCSV() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (file: File) => {
      const rows = await parseCSV(file);
      
      if (rows.length === 0) {
        throw new Error('CSV file is empty');
      }
      
      const headers = Object.keys(rows[0]);
      let transactions: Partial<NormalizedTransaction>[] = [];
      
      // Detect format
      if (detectEtherscanFormat(headers)) {
        if (detectERC20Format(headers)) {
          transactions = mapERC20CSV(rows);
        } else {
          transactions = mapEtherscanCSV(rows);
        }
      } else {
        // For now, try Etherscan format as fallback
        // In production, show field mapping UI
        transactions = mapEtherscanCSV(rows);
      }
      
      // Convert to normalized format
      const normalized = transactions.map(tx => ({
        ...tx,
        type: tx.type || 'eth',
        assetSymbol: tx.assetSymbol || 'ETH',
        decimals: tx.decimals || 18,
        amount: tx.amount || '0',
        direction: tx.direction || 'out',
      })) as NormalizedTransaction[];
      
      // Deduplicate
      const deduplicated = deduplicateTransactions(normalized);
      
      // Save to IndexedDB
      await saveTransactions(deduplicated);
      
      // Save import source
      const importSource: ImportSource = {
        id: uuidv4(),
        type: 'csv',
        fileName: file.name,
        importedAt: Date.now() / 1000,
        transactionCount: deduplicated.length,
      };
      await saveImportSource(importSource);
      
      return {
        success: true,
        transactionCount: deduplicated.length,
        importId: importSource.id,
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
      queryClient.invalidateQueries({ queryKey: ['/api/imports'] });
    },
  });
}

export function useClassifyTransactions() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (userAddresses: string[]) => {
      const transactions = await getAllTransactions();
      const classified = classifyTransactions(transactions, userAddresses);
      await saveTransactions(classified);
      return classified;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/transactions'] });
    },
  });
}

export function useCalculateGains() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async () => {
      const transactions = await getAllTransactions();
      const settings = await getSettings();
      
      // Fetch prices for all transactions
      const withPrices = await Promise.all(
        transactions.map(async (tx) => {
          let updatedTx = { ...tx };
          
          // Fetch asset price if needed
          if (!tx.priceGBP && !tx.priceOverride) {
            const priceResult = await getHistoricalPriceGBP(
              tx.assetSymbol,
              tx.assetAddress,
              tx.timestamp
            );
            if (priceResult) {
              updatedTx.priceGBP = priceResult.price;
              updatedTx.priceSource = priceResult.source;
            }
          }
          
          // Calculate gas fee in GBP if not already set
          if (!updatedTx.gasFeeGBP && tx.gasFeeEth) {
            const ethPriceResult = await getHistoricalPriceGBP('ETH', undefined, tx.timestamp);
            if (ethPriceResult) {
              updatedTx.gasFeeGBP = parseFloat(tx.gasFeeEth) * ethPriceResult.price;
            }
          }
          
          return updatedTx;
        })
      );
      
      // Save updated transactions with prices
      await saveTransactions(withPrices);
      
      // Calculate gains using selected method
      const calculationMethod = settings?.calculationMethod || 'hmrc';
      const result = calculationMethod === 'hmrc' 
        ? calculateHmrcGains(withPrices)
        : calculateFifoGains(withPrices);
      
      // Save results
      await saveLots(result.lots);
      await saveDisposals(result.disposals);
      await saveTaxYearSummaries(result.taxYearSummaries);
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/lots'] });
      queryClient.invalidateQueries({ queryKey: ['/api/disposals'] });
      queryClient.invalidateQueries({ queryKey: ['/api/tax-years'] });
    },
  });
}

export function useLots() {
  return useQuery({
    queryKey: ['/api/lots'],
    queryFn: getAllLots,
  });
}

export function useDisposals() {
  return useQuery({
    queryKey: ['/api/disposals'],
    queryFn: getAllDisposals,
  });
}

export function useTaxYearSummaries() {
  return useQuery({
    queryKey: ['/api/tax-years'],
    queryFn: getAllTaxYearSummaries,
  });
}

export function useImportSources() {
  return useQuery({
    queryKey: ['/api/imports'],
    queryFn: getAllImportSources,
  });
}
