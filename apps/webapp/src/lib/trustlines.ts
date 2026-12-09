export interface RequiredAssetSpec {
  code: string;
  issuer: string;
  label: string;
}

export interface HorizonBalanceEntry {
  asset_type: string;
  asset_code?: string;
  asset_issuer?: string;
  balance: string;
  limit?: string;
}

export interface TrustlineStatus {
  asset: RequiredAssetSpec;
  hasTrustline: boolean;
  balance: string;
  limit: string | null;
}

export const DEFAULT_REQUIRED_ASSETS: RequiredAssetSpec[] = [
  {
    code: "USDC",
    issuer:
      process.env.NEXT_PUBLIC_USDC_ISSUER ||
      "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5",
    label: "USDC (Stellar)",
  },
  {
    code: "LAND",
    issuer:
      process.env.NEXT_PUBLIC_LAND_ISSUER ||
      "GCZST3XVCDTUJ76ZAV2HA72KYQM4Y2J6Y6A6B2N4J4X5V2Q3N4P5L6M7",
    label: "LAND Protocol Token",
  },
];

export function evaluateTrustlines(
  balances: HorizonBalanceEntry[],
  requiredAssets: RequiredAssetSpec[] = DEFAULT_REQUIRED_ASSETS,
): TrustlineStatus[] {
  return requiredAssets.map((asset) => {
    const match = (balances || []).find(
      (b) =>
        b.asset_type !== "native" &&
        b.asset_code?.toUpperCase() === asset.code.toUpperCase() &&
        (!asset.issuer || b.asset_issuer === asset.issuer),
    );
    return {
      asset,
      hasTrustline: Boolean(match),
      balance: match?.balance ?? "0",
      limit: match?.limit ?? null,
    };
  });
}

export async function fetchAccountTrustlines(
  accountAddress: string,
  horizonUrl: string =
    process.env.NEXT_PUBLIC_HORIZON_URL ||
    "https://horizon-testnet.stellar.org",
  requiredAssets: RequiredAssetSpec[] = DEFAULT_REQUIRED_ASSETS,
  fetchImpl: typeof fetch = fetch,
): Promise<TrustlineStatus[]> {
  if (!accountAddress || !accountAddress.startsWith("G")) {
    return evaluateTrustlines([], requiredAssets);
  }
  const base = horizonUrl.replace(/\/+$/, "");
  const res = await fetchImpl(`${base}/accounts/${encodeURIComponent(accountAddress)}`);
  if (res.status === 404) {
    // Unfunded account has no trustlines yet
    return evaluateTrustlines([], requiredAssets);
  }
  if (!res.ok) {
    throw new Error(`Horizon account lookup failed (${res.status})`);
  }
  const data = (await res.json()) as { balances?: HorizonBalanceEntry[] };
  return evaluateTrustlines(data.balances ?? [], requiredAssets);
}
