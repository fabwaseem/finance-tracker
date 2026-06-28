import { PSX_BASE_URL, sleep, type PsxEodBar, type PsxMarketQuote, type PsxSymbolRecord } from "./types";

const DEFAULT_HEADERS = {
  Accept: "text/html,application/json,*/*",
  "User-Agent": "FinanceTracker/1.0 (personal portfolio tracker)",
};

export async function fetchPsxText(path: string, retries = 3): Promise<string> {
  let lastError: unknown;

  for (let attempt = 0; attempt < retries; attempt++) {
    try {
      const response = await fetch(`${PSX_BASE_URL}${path}`, {
        headers: DEFAULT_HEADERS,
        signal: AbortSignal.timeout(45_000),
        next: { revalidate: 0 },
      });

      if (!response.ok) {
        throw new Error(`PSX request failed (${response.status}) for ${path}`);
      }

      return await response.text();
    } catch (error) {
      lastError = error;
      if (attempt < retries - 1) {
        await sleep(1000 * (attempt + 1));
      }
    }
  }

  throw lastError instanceof Error ? lastError : new Error("PSX request failed");
}

export async function fetchPsxJson<T>(path: string, retries = 3): Promise<T> {
  const text = await fetchPsxText(path, retries);
  return JSON.parse(text) as T;
}

export function parseMarketWatchHtml(html: string): PsxMarketQuote[] {
  const quotes: PsxMarketQuote[] = [];
  const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;

  while ((match = rowRegex.exec(html)) !== null) {
    const row = match[1];
    if (!row.includes("tbl__symbol")) continue;

    const symbol = row.match(/<strong>([A-Z0-9]+)<\/strong>/)?.[1];
    if (!symbol) continue;

    const numericValues = [...row.matchAll(/class="right[^"]*"[^>]*data-order="([^"]+)"/g)].map(
      (m) => Number(m[1]),
    );

    if (numericValues.length < 8) continue;

    const [ldcp, open, high, low, close, change, changePct, volume] = numericValues;

    if (!Number.isFinite(close) || close <= 0) continue;

    quotes.push({
      symbol,
      ldcp,
      open,
      high,
      low,
      close,
      change,
      changePct,
      volume: Math.round(volume),
    });
  }

  return quotes;
}

export function parseSymbolsJson(raw: unknown): PsxSymbolRecord[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as Record<string, unknown>;
      const symbol = String(record.symbol ?? "").trim();
      if (!symbol) return null;

      return {
        symbol,
        name: String(record.name ?? symbol),
        sectorName: record.sectorName ? String(record.sectorName) : null,
        isETF: Boolean(record.isETF),
        isDebt: Boolean(record.isDebt),
      };
    })
    .filter((item): item is PsxSymbolRecord => item !== null);
}

export function parseEodTimeseries(raw: unknown): PsxEodBar[] {
  if (!raw || typeof raw !== "object") return [];
  const payload = raw as { data?: unknown };
  if (!Array.isArray(payload.data)) return [];

  return payload.data
    .map((row) => {
      if (!Array.isArray(row) || row.length < 4) return null;
      return {
        timestamp: Number(row[0]),
        open: Number(row[1]),
        volume: Number(row[2]),
        close: Number(row[3]),
      };
    })
    .filter((row): row is PsxEodBar => row !== null && Number.isFinite(row.close));
}

export async function fetchPsxSymbols(): Promise<PsxSymbolRecord[]> {
  const json = await fetchPsxJson<unknown>("/symbols");
  return parseSymbolsJson(json);
}

export async function fetchPsxMarketWatch(): Promise<PsxMarketQuote[]> {
  const html = await fetchPsxText("/market-watch");
  return parseMarketWatchHtml(html);
}

export async function fetchPsxEodHistory(symbol: string): Promise<PsxEodBar[]> {
  const json = await fetchPsxJson<unknown>(`/timeseries/eod/${encodeURIComponent(symbol)}`);
  return parseEodTimeseries(json);
}
