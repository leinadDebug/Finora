// Fixed, invented prices and exchange rates. Nothing here is market data.
export const STOCKS = {
  AAPL: { name: 'Apple', priceMinor: 36_700_000, change: 124 },
  NVDA: { name: 'Nvidia', priceMinor: 22_100_000, change: 480 },
  VOO: { name: 'Vanguard S&P 500 ETF', priceMinor: 85_000_000, change: 62 },
  MSFT: { name: 'Microsoft', priceMinor: 69_500_000, change: -35 },
  AMZN: { name: 'Amazon', priceMinor: 33_000_000, change: 187 },
  TSLA: { name: 'Tesla', priceMinor: 51_400_000, change: -214 },
  GOOGL: { name: 'Alphabet', priceMinor: 27_600_000, change: 90 },
} as const;
export type Symbol = keyof typeof STOCKS;
/** Kobo per 1 whole unit of foreign currency. */
export const RATES = { USD: 155_000, GBP: 196_000, EUR: 171_000 } as const;
export type Currency = keyof typeof RATES;
