import type { NormalizedTransaction, TransactionType } from '@shared/schema';

// Known DEX router addresses (lowercase)
const DEX_ROUTERS = new Set([
  '0x7a250d5630b4cf539739df2c5dacb4c659f2488d', // Uniswap V2 Router
  '0xe592427a0aece92de3edee1f18e0157c05861564', // Uniswap V3 Router
  '0xd9e1ce17f2641f24ae83637ab66a2cca9c378b9f', // SushiSwap Router
  '0x1111111254fb6c44bac0bed2854e76f90643097d', // 1inch Router
  '0xdef1c0ded9bec7f1a1670819833240f027b25eff', // 0x Exchange Proxy
  '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45', // Uniswap Universal Router
]);

// Known DEX names by router address
const DEX_NAMES: Record<string, string> = {
  '0x7a250d5630b4cf539739df2c5dacb4c659f2488d': 'Uniswap V2',
  '0xe592427a0aece92de3edee1f18e0157c05861564': 'Uniswap V3',
  '0xd9e1ce17f2641f24ae83637ab66a2cca9c378b9f': 'SushiSwap',
  '0x1111111254fb6c44bac0bed2854e76f90643097d': '1inch',
  '0xdef1c0ded9bec7f1a1670819833240f027b25eff': '0x',
  '0x68b3465833fb72a70ecdf485e0e4c7bd8665fc45': 'Uniswap',
};

export function classifyTransaction(
  tx: NormalizedTransaction,
  userAddresses: Set<string>,
  relatedTxs: NormalizedTransaction[] = []
): { classification: TransactionType; dexHint?: string } {
  const fromIsUser = userAddresses.has(tx.from.toLowerCase());
  const toIsUser = userAddresses.has(tx.to.toLowerCase());
  const toIsDex = DEX_ROUTERS.has(tx.to.toLowerCase());
  
  // Self-transfer (between user's own addresses)
  if (fromIsUser && toIsUser) {
    return { classification: 'transfer' };
  }
  
  // Check for swap patterns
  if (fromIsUser && toIsDex) {
    // User sent to DEX - likely a swap
    const dexName = DEX_NAMES[tx.to.toLowerCase()];
    
    // Look for corresponding token receipt in related transactions
    const hasTokenReceipt = relatedTxs.some(
      related => 
        related.txHash === tx.txHash && 
        related.type === 'erc20' && 
        related.direction === 'in'
    );
    
    if (hasTokenReceipt) {
      return { classification: 'swap', dexHint: dexName };
    }
  }
  
  // ERC-20 specific classification
  if (tx.type === 'erc20') {
    if (toIsUser) {
      // Receiving tokens
      // Could be: buy, swap receipt, airdrop, or income
      
      // Check if there's a corresponding ETH/stablecoin payment
      const hasPayment = relatedTxs.some(
        related => 
          related.txHash === tx.txHash && 
          related.direction === 'out' &&
          (related.assetSymbol === 'ETH' || isStablecoin(related.assetSymbol))
      );
      
      if (hasPayment) {
        return { classification: 'buy' };
      }
      
      // Check if from a DEX
      if (DEX_ROUTERS.has(tx.from.toLowerCase())) {
        return { classification: 'swap', dexHint: DEX_NAMES[tx.from.toLowerCase()] };
      }
      
      // Default to income (could be airdrop, staking reward, etc.)
      return { classification: 'income' };
    } else {
      // Sending tokens out
      return { classification: 'sell' };
    }
  }
  
  // ETH transfers
  if (tx.type === 'eth') {
    if (toIsUser) {
      return { classification: 'buy' };
    } else if (toIsDex) {
      return { classification: 'swap', dexHint: DEX_NAMES[tx.to.toLowerCase()] };
    } else {
      return { classification: 'sell' };
    }
  }
  
  // Default classification
  if (toIsUser) {
    return { classification: 'buy' };
  } else {
    return { classification: 'sell' };
  }
}

function isStablecoin(symbol: string): boolean {
  const stablecoins = ['USDT', 'USDC', 'DAI', 'BUSD', 'TUSD', 'USDP', 'GUSD', 'FRAX'];
  return stablecoins.includes(symbol.toUpperCase());
}

export function classifyTransactions(
  transactions: NormalizedTransaction[],
  userAddresses: string[]
): NormalizedTransaction[] {
  const userAddressSet = new Set(userAddresses.map(a => a.toLowerCase()));
  
  // Group transactions by hash for context
  const txGroups = new Map<string, NormalizedTransaction[]>();
  transactions.forEach(tx => {
    const group = txGroups.get(tx.txHash) || [];
    group.push(tx);
    txGroups.set(tx.txHash, group);
  });
  
  // Classify each transaction with context
  return transactions.map(tx => {
    const relatedTxs = txGroups.get(tx.txHash) || [];
    const { classification, dexHint } = classifyTransaction(tx, userAddressSet, relatedTxs);
    
    return {
      ...tx,
      classification,
      dexHint,
    };
  });
}

export function deduplicateTransactions(
  transactions: NormalizedTransaction[]
): NormalizedTransaction[] {
  const seen = new Set<string>();
  const deduplicated: NormalizedTransaction[] = [];
  
  for (const tx of transactions) {
    const key = `${tx.txHash}-${tx.logIndex || 0}-${tx.assetSymbol}`;
    
    if (!seen.has(key)) {
      seen.add(key);
      deduplicated.push(tx);
    }
  }
  
  return deduplicated;
}
