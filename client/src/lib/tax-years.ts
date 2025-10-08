import { toZonedTime, fromZonedTime } from 'date-fns-tz';
import { format } from 'date-fns';

const UK_TIMEZONE = 'Europe/London';

// UK tax year runs from 6 April to 5 April
export function getUKTaxYear(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  const zonedDate = toZonedTime(date, UK_TIMEZONE);
  
  const year = zonedDate.getFullYear();
  const month = zonedDate.getMonth() + 1; // 1-based
  const day = zonedDate.getDate();
  
  // If date is April 6 or later, it's the current/next tax year
  // Otherwise it's the previous tax year
  if (month > 4 || (month === 4 && day >= 6)) {
    return `${year}/${String(year + 1).slice(2)}`;
  } else {
    return `${year - 1}/${String(year).slice(2)}`;
  }
}

export function getTaxYearBoundaries(taxYear: string): { start: number; end: number } {
  // taxYear format: "2023/24"
  const [startYear] = taxYear.split('/');
  const start = parseInt(startYear);
  const end = start + 1;
  
  // April 6 00:00:00 in UK timezone
  const startDate = fromZonedTime(new Date(`${start}-04-06T00:00:00`), UK_TIMEZONE);
  // April 5 23:59:59 in UK timezone (next year)
  const endDate = fromZonedTime(new Date(`${end}-04-05T23:59:59`), UK_TIMEZONE);
  
  return {
    start: Math.floor(startDate.getTime() / 1000),
    end: Math.floor(endDate.getTime() / 1000),
  };
}

export function formatTaxYearDates(taxYear: string): { startDate: string; endDate: string } {
  const { start, end } = getTaxYearBoundaries(taxYear);
  
  const startDate = format(toZonedTime(new Date(start * 1000), UK_TIMEZONE), 'yyyy-MM-dd');
  const endDate = format(toZonedTime(new Date(end * 1000), UK_TIMEZONE), 'yyyy-MM-dd');
  
  return { startDate, endDate };
}

export function getAllTaxYears(transactions: { timestamp: number }[]): string[] {
  const taxYears = new Set<string>();
  
  transactions.forEach(tx => {
    taxYears.add(getUKTaxYear(tx.timestamp));
  });
  
  return Array.from(taxYears).sort();
}

export function isInTaxYear(timestamp: number, taxYear: string): boolean {
  const { start, end } = getTaxYearBoundaries(taxYear);
  return timestamp >= start && timestamp <= end;
}
