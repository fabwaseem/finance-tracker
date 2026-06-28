import { describe, it, expect } from "vitest";
import { parseMarketWatchHtml, parseSymbolsJson } from "@/lib/services/psx/client";
import { getHourBucket } from "@/lib/services/psx/types";

const SAMPLE_ROW = `<table><tr><td data-search="ENGRO" data-order="ENGRO"><a class="tbl__symbol" href="/company/ENGRO"><strong>ENGRO</strong></a></td><td>0801</td><td>KSE100</td><td class="right" data-order="350">350.00</td><td class="right" data-order="352">352.00</td><td class="right" data-order="360">360.00</td><td class="right" data-order="351">351.00</td><td class="right" data-order="358.5">358.50</td><td class="right change__text--pos" data-order="8.5">8.50</td><td class="right change__text--pos" data-order="2.43">2.43%</td><td class="right" data-order="1250000">1,250,000</td></tr></table>`;

describe("psx client", () => {
  it("parses market watch rows", () => {
    const quotes = parseMarketWatchHtml(SAMPLE_ROW);
    expect(quotes).toHaveLength(1);
    expect(quotes[0]).toMatchObject({
      symbol: "ENGRO",
      ldcp: 350,
      close: 358.5,
      change: 8.5,
      volume: 1250000,
    });
  });

  it("parses symbols json", () => {
    const symbols = parseSymbolsJson([
      { symbol: "HBL", name: "Habib Bank", sectorName: "Banks", isETF: false, isDebt: false },
    ]);
    expect(symbols[0]?.symbol).toBe("HBL");
  });

  it("creates hourly bucket keys", () => {
    const bucket = getHourBucket(new Date("2026-06-27T10:45:00.000Z"));
    expect(bucket).toBe("2026-06-27T10");
  });
});
