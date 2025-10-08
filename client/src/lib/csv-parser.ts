import Papa from 'papaparse';
import type { NormalizedTransaction, CsvFieldMapping } from '@shared/schema';

export interface CSVRow {
  [key: string]: string;
}

export async function parseCSV(file: File): Promise<CSVRow[]> {
  return new Promise((resolve, reject) => {
    Papa.parse<CSVRow>(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        resolve(results.data);
      },
      error: (error) => {
        reject(error);
      },
    });
  });
}

export function detectEtherscanFormat(headers: string[]): boolean {
  const etherscanHeaders = ['Txhash', 'Blockno', 'UnixTimestamp', 'DateTime', 'From', 'To'];
  const matchCount = etherscanHeaders.filter(h => 
    headers.some(header => header.toLowerCase().includes(h.toLowerCase()))
  ).length;
  
  return matchCount >= 4;
}

export function detectERC20Format(headers: string[]): boolean {
  const erc20Headers = ['TokenSymbol', 'TokenValue', 'TokenName'];
  return erc20Headers.some(h => 
    headers.some(header => header.toLowerCase().includes(h.toLowerCase()))
  );
}

export function mapEtherscanCSV(rows: CSVRow[]): Partial<NormalizedTransaction>[] {
  return rows.map((row, index) => {
    const timestamp = parseInt(row['UnixTimestamp'] || row['TimeStamp'] || '0');
    const blockNumber = parseInt(row['Blockno'] || row['BlockNumber'] || '0');
    const txHash = row['Txhash'] || row['Hash'] || '';
    
    return {
      id: `${txHash}-${index}`,
      txHash,
      logIndex: index,
      timestamp,
      blockNumber,
      from: row['From'] || '',
      to: row['To'] || '',
      type: 'eth' as const,
      assetSymbol: 'ETH',
      decimals: 18,
      amount: row['Value'] || row['Value_IN(ETH)'] || row['Value_OUT(ETH)'] || '0',
      gasUsed: row['GasUsed'] || '',
      gasPrice: row['GasPrice'] || '',
      gasFeeEth: row['TxnFee(ETH)'] || '',
      direction: determineDirection(row),
    };
  });
}

export function mapERC20CSV(rows: CSVRow[]): Partial<NormalizedTransaction>[] {
  return rows.map((row, index) => {
    const timestamp = parseInt(row['UnixTimestamp'] || row['TimeStamp'] || '0');
    const blockNumber = parseInt(row['Blockno'] || row['BlockNumber'] || '0');
    const txHash = row['Txhash'] || row['Hash'] || '';
    
    return {
      id: `${txHash}-${index}`,
      txHash,
      logIndex: index,
      timestamp,
      blockNumber,
      from: row['From'] || '',
      to: row['To'] || '',
      type: 'erc20' as const,
      assetSymbol: row['TokenSymbol'] || row['Symbol'] || '',
      assetAddress: row['ContractAddress'] || row['TokenAddress'] || '',
      decimals: 18,
      amount: row['TokenValue'] || row['Value'] || '0',
      gasUsed: row['GasUsed'] || '',
      gasPrice: row['GasPrice'] || '',
      gasFeeEth: row['TxnFee(ETH)'] || '',
      direction: determineDirection(row),
    };
  });
}

export function mapCustomCSV(
  rows: CSVRow[], 
  mapping: CsvFieldMapping,
  userAddresses: string[]
): Partial<NormalizedTransaction>[] {
  return rows.map((row, index) => {
    const timestamp = parseDateField(row, mapping);
    const from = row[mapping.fromField || ''] || '';
    const to = row[mapping.toField || ''] || '';
    const txHash = row[mapping.txHashField || ''] || `custom-${Date.now()}-${index}`;
    
    return {
      id: `${txHash}-${index}`,
      txHash,
      logIndex: index,
      timestamp,
      blockNumber: 0,
      from,
      to,
      type: 'eth' as const,
      assetSymbol: row[mapping.tokenField || ''] || 'ETH',
      decimals: 18,
      amount: row[mapping.amountField || ''] || '0',
      gasFeeEth: row[mapping.feeField || ''] || '0',
      direction: determineTxDirection(from, to, userAddresses),
      notes: row[mapping.notesField || ''],
    };
  });
}

function determineDirection(row: CSVRow): 'in' | 'out' | 'self' {
  const status = row['Status'] || row['Direction'] || '';
  if (status.toLowerCase().includes('in')) return 'in';
  if (status.toLowerCase().includes('out')) return 'out';
  return 'out';
}

function determineTxDirection(from: string, to: string, userAddresses: string[]): 'in' | 'out' | 'self' {
  const fromIsUser = userAddresses.some(addr => addr.toLowerCase() === from.toLowerCase());
  const toIsUser = userAddresses.some(addr => addr.toLowerCase() === to.toLowerCase());
  
  if (fromIsUser && toIsUser) return 'self';
  if (toIsUser) return 'in';
  return 'out';
}

function parseDateField(row: CSVRow, mapping: CsvFieldMapping): number {
  const dateStr = row[mapping.dateField || ''] || '';
  const timeStr = row[mapping.timeField || ''] || '';
  
  if (!dateStr) return Date.now() / 1000;
  
  const fullDateStr = timeStr ? `${dateStr} ${timeStr}` : dateStr;
  const date = new Date(fullDateStr);
  
  return Math.floor(date.getTime() / 1000);
}

// Export to CSV
export function exportTransactionsToCSV(transactions: NormalizedTransaction[]): string {
  const csv = Papa.unparse(transactions.map(tx => ({
    date: new Date(tx.timestamp * 1000).toISOString(),
    type: tx.classification || 'unknown',
    asset: tx.assetSymbol,
    qty: tx.amount,
    fee_asset: 'ETH',
    fee_qty: tx.gasFeeEth || '0',
    price_gbp: tx.priceGBP || '',
    proceeds_gbp: '',
    cost_gbp: '',
    notes: tx.notes || '',
    tx_hash: tx.txHash,
  })));
  
  return csv;
}

export function downloadCSV(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  
  URL.revokeObjectURL(url);
}
