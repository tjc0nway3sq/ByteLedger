import type { NormalizedTransaction } from '@shared/schema';

const ETHERSCAN_API = 'https://api.etherscan.io/api';
const API_KEY = import.meta.env.VITE_ETHERSCAN_API_KEY;

interface EtherscanTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  from: string;
  to: string;
  value: string;
  gasUsed: string;
  gasPrice: string;
  isError: string;
}

interface EtherscanTokenTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  from: string;
  to: string;
  value: string;
  tokenName: string;
  tokenSymbol: string;
  tokenDecimal: string;
  contractAddress: string;
  gasUsed: string;
  gasPrice: string;
}

export async function fetchWalletTransactions(
  address: string,
  startBlock?: number,
  endBlock?: number
): Promise<NormalizedTransaction[]> {
  const results: NormalizedTransaction[] = [];
  
  try {
    // Fetch normal transactions
    const normalTxs = await fetchNormalTransactions(address, startBlock, endBlock);
    results.push(...normalTxs);
    
    // Fetch internal transactions
    const internalTxs = await fetchInternalTransactions(address, startBlock, endBlock);
    results.push(...internalTxs);
    
    // Fetch ERC-20 token transfers
    const tokenTxs = await fetchERC20Transfers(address, startBlock, endBlock);
    results.push(...tokenTxs);
    
    return results;
  } catch (error) {
    console.error('Error fetching Etherscan transactions:', error);
    throw error;
  }
}

async function fetchNormalTransactions(
  address: string,
  startBlock?: number,
  endBlock?: number
): Promise<NormalizedTransaction[]> {
  const params = new URLSearchParams({
    module: 'account',
    action: 'txlist',
    address,
    startblock: startBlock?.toString() || '0',
    endblock: endBlock?.toString() || '99999999',
    sort: 'asc',
    apikey: API_KEY || '',
  });
  
  const response = await fetch(`${ETHERSCAN_API}?${params}`);
  const data = await response.json();
  
  if (data.status !== '1') {
    throw new Error(data.message || 'Etherscan API error');
  }
  
  return data.result.map((tx: EtherscanTx) => {
    const isIncoming = tx.to.toLowerCase() === address.toLowerCase();
    const gasFee = (BigInt(tx.gasUsed) * BigInt(tx.gasPrice)) / BigInt(10 ** 18);
    
    return {
      id: `${tx.hash}-0`,
      txHash: tx.hash,
      logIndex: 0,
      timestamp: parseInt(tx.timeStamp),
      blockNumber: parseInt(tx.blockNumber),
      from: tx.from,
      to: tx.to,
      type: 'eth' as const,
      assetSymbol: 'ETH',
      decimals: 18,
      amount: (BigInt(tx.value) / BigInt(10 ** 18)).toString(),
      gasUsed: tx.gasUsed,
      gasPrice: tx.gasPrice,
      gasFeeEth: gasFee.toString(),
      direction: isIncoming ? 'in' as const : 'out' as const,
    };
  });
}

async function fetchInternalTransactions(
  address: string,
  startBlock?: number,
  endBlock?: number
): Promise<NormalizedTransaction[]> {
  const params = new URLSearchParams({
    module: 'account',
    action: 'txlistinternal',
    address,
    startblock: startBlock?.toString() || '0',
    endblock: endBlock?.toString() || '99999999',
    sort: 'asc',
    apikey: API_KEY || '',
  });
  
  const response = await fetch(`${ETHERSCAN_API}?${params}`);
  const data = await response.json();
  
  if (data.status !== '1') {
    // Internal txs might return empty array
    if (data.message === 'No transactions found') {
      return [];
    }
    throw new Error(data.message || 'Etherscan API error');
  }
  
  return data.result.map((tx: EtherscanTx, index: number) => {
    const isIncoming = tx.to.toLowerCase() === address.toLowerCase();
    
    return {
      id: `${tx.hash}-internal-${index}`,
      txHash: tx.hash,
      logIndex: index,
      timestamp: parseInt(tx.timeStamp),
      blockNumber: parseInt(tx.blockNumber),
      from: tx.from,
      to: tx.to,
      type: 'internal' as const,
      assetSymbol: 'ETH',
      decimals: 18,
      amount: (BigInt(tx.value) / BigInt(10 ** 18)).toString(),
      direction: isIncoming ? 'in' as const : 'out' as const,
    };
  });
}

async function fetchERC20Transfers(
  address: string,
  startBlock?: number,
  endBlock?: number
): Promise<NormalizedTransaction[]> {
  const params = new URLSearchParams({
    module: 'account',
    action: 'tokentx',
    address,
    startblock: startBlock?.toString() || '0',
    endblock: endBlock?.toString() || '99999999',
    sort: 'asc',
    apikey: API_KEY || '',
  });
  
  const response = await fetch(`${ETHERSCAN_API}?${params}`);
  const data = await response.json();
  
  if (data.status !== '1') {
    if (data.message === 'No transactions found') {
      return [];
    }
    throw new Error(data.message || 'Etherscan API error');
  }
  
  return data.result.map((tx: EtherscanTokenTx, index: number) => {
    const isIncoming = tx.to.toLowerCase() === address.toLowerCase();
    const decimals = parseInt(tx.tokenDecimal) || 18;
    const amount = (BigInt(tx.value) / BigInt(10 ** decimals)).toString();
    const gasFee = (BigInt(tx.gasUsed) * BigInt(tx.gasPrice)) / BigInt(10 ** 18);
    
    return {
      id: `${tx.hash}-${index}`,
      txHash: tx.hash,
      logIndex: index,
      timestamp: parseInt(tx.timeStamp),
      blockNumber: parseInt(tx.blockNumber),
      from: tx.from,
      to: tx.to,
      type: 'erc20' as const,
      assetSymbol: tx.tokenSymbol,
      assetAddress: tx.contractAddress,
      decimals,
      amount,
      gasUsed: tx.gasUsed,
      gasPrice: tx.gasPrice,
      gasFeeEth: gasFee.toString(),
      direction: isIncoming ? 'in' as const : 'out' as const,
    };
  });
}

// Rate limiting helper
export async function withRateLimit<T>(fn: () => Promise<T>, delay: number = 200): Promise<T> {
  await new Promise(resolve => setTimeout(resolve, delay));
  return fn();
}
