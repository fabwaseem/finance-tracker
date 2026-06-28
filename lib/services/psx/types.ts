export const PSX_BASE_URL = "https://dps.psx.com.pk";

export const PSX_ENDPOINTS = {
  symbols: "/symbols",
  marketWatch: "/market-watch",
  tradingBoard: "/trading-board/REG/main",
  eodTimeseries: (symbol: string) => `/timeseries/eod/${symbol}`,
  intradayTimeseries: (symbol: string) => `/timeseries/int/${symbol}`,
} as const;

export type PsxSymbolRecord = {
  symbol: string;
  name: string;
  sectorName: string | null;
  isETF: boolean;
  isDebt: boolean;
};

export type PsxMarketQuote = {
  symbol: string;
  ldcp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  change: number;
  changePct: number;
  volume: number;
};

export type PsxEodBar = {
  timestamp: number;
  open: number;
  volume: number;
  close: number;
};

export function getHourBucket(date = new Date()) {
  const d = new Date(date);
  d.setMinutes(0, 0, 0);
  return d.toISOString().slice(0, 13);
}

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
