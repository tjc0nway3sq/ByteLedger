import { getCachedPrice, saveCachedPrice } from './db';
import type { PriceCacheEntry } from '@shared/schema';

const COINGECKO_API = 'https://api.coingecko.com/api/v3';

export async function getHistoricalPriceGBP(
  assetSymbol: string,
  assetAddress: string | undefined,
  timestamp: number,
  provider: 'coingecko' | 'cryptocompare' = 'coingecko'
): Promise<{ price: number; source: string } | null> {
  const date = new Date(timestamp * 1000);
  const dateKey = `${assetSymbol}_${date.toISOString().slice(0, 13)}`; // Hourly precision
  
  // Check cache first
  const cached = await getCachedPrice(dateKey);
  if (cached) {
    return { price: cached.priceGBP, source: cached.source };
  }
  
  // Fetch from provider
  let price: number | null = null;
  let source = provider;
  
  if (provider === 'coingecko') {
    price = await fetchCoinGeckoPrice(assetSymbol, assetAddress, timestamp);
  } else {
    // CryptoCompare implementation would go here
    price = null;
  }
  
  if (price !== null) {
    // Cache the result
    const cacheEntry: PriceCacheEntry = {
      key: dateKey,
      assetSymbol,
      assetAddress,
      timestamp,
      priceGBP: price,
      source,
      fetchedAt: Date.now() / 1000,
    };
    await saveCachedPrice(cacheEntry);
    
    return { price, source };
  }
  
  return null;
}

async function fetchCoinGeckoPrice(
  assetSymbol: string,
  assetAddress: string | undefined,
  timestamp: number
): Promise<number | null> {
  try {
    // Map symbol to CoinGecko ID
    const coinId = getCoinGeckoId(assetSymbol, assetAddress);
    if (!coinId) return null;
    
    const date = new Date(timestamp * 1000);
    const dateStr = `${date.getDate().toString().padStart(2, '0')}-${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getFullYear()}`;
    
    const url = `${COINGECKO_API}/coins/${coinId}/history?date=${dateStr}`;
    
    const response = await fetch(url);
    if (!response.ok) {
      console.error(`CoinGecko API error: ${response.status}`);
      return null;
    }
    
    const data = await response.json();
    const priceGBP = data.market_data?.current_price?.gbp;
    
    return priceGBP || null;
  } catch (error) {
    console.error('Error fetching CoinGecko price:', error);
    return null;
  }
}

function getCoinGeckoId(symbol: string, address?: string): string | null {
  // Map common symbols to CoinGecko IDs
  const symbolMap: Record<string, string> = {
    'ETH': 'ethereum',
    'WETH': 'weth',
    'USDT': 'tether',
    'USDC': 'usd-coin',
    'DAI': 'dai',
    'LINK': 'chainlink',
    'UNI': 'uniswap',
    'AAVE': 'aave',
    'SNX': 'synthetix-network-token',
    'CRV': 'curve-dao-token',
    'MKR': 'maker',
    'COMP': 'compound-governance-token',
    'YFI': 'yearn-finance',
    'SUSHI': 'sushi',
    '1INCH': '1inch',
    'GRT': 'the-graph',
    'ENS': 'ethereum-name-service',
    'LDO': 'lido-dao',
    'RPL': 'rocket-pool',
    'MATIC': 'matic-network',
    'SHIB': 'shiba-inu',
    'APE': 'apecoin',
    'SAND': 'the-sandbox',
    'MANA': 'decentraland',
    'AXS': 'axie-infinity',
    'CHZ': 'chiliz',
    'GALA': 'gala',
    'ENJ': 'enjincoin',
    'BAT': 'basic-attention-token',
    'ZRX': '0x',
    'BAL': 'balancer',
  };
  
  const id = symbolMap[symbol.toUpperCase()];
  return id || null;
}

// Get current GBP/USD exchange rate for fallback
export async function getUSDtoGBPRate(timestamp: number): Promise<number> {
  // For now, use a static rate. In production, fetch from exchangerate API
  // const date = new Date(timestamp * 1000);
  // const dateStr = date.toISOString().slice(0, 10);
  
  // Placeholder: typical rate
  return 0.79; // 1 USD = 0.79 GBP (approximate)
}

export async function convertUSDtoGBP(usdAmount: number, timestamp: number): Promise<number> {
  const rate = await getUSDtoGBPRate(timestamp);
  return usdAmount * rate;
}
