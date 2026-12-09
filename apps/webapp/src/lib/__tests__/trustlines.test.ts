import { describe, it, expect } from "bun:test";
import {
  DEFAULT_REQUIRED_ASSETS,
  evaluateTrustlines,
  fetchAccountTrustlines,
} from "../trustlines";

describe("trustlines", () => {
  it("detects missing and active USDC and LAND trustlines", () => {
    const [usdc, land] = DEFAULT_REQUIRED_ASSETS;
    const result = evaluateTrustlines([
      { asset_type: "native", balance: "100.0000000" },
      {
        asset_type: "credit_alphanum4",
        asset_code: "USDC",
        asset_issuer: usdc.issuer,
        balance: "250.50",
        limit: "922337203685.4775807",
      },
    ]);
    expect(result).toHaveLength(2);
    expect(result[0].hasTrustline).toBe(true);
    expect(result[0].balance).toBe("250.50");
    expect(result[1].asset.code).toBe(land.code);
    expect(result[1].hasTrustline).toBe(false);
  });

  it("handles 404 unfunded accounts gracefully without throwing", async () => {
    const fakeFetch = (async () => ({ status: 404, ok: false })) as unknown as typeof fetch;
    const res = await fetchAccountTrustlines(
      "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",
      "https://horizon-testnet.stellar.org",
      DEFAULT_REQUIRED_ASSETS,
      fakeFetch,
    );
    expect(res.every((r) => !r.hasTrustline)).toBe(true);
  });
});
