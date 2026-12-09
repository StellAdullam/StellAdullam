export const STROOPS_PER_XLM = 10_000_000;
export const DEFAULT_BASE_FEE_STROOPS = 100;

export interface SorobanSimulationEstimate {
  minFeeStroops: number;
  maxFeeStroops: number;
  minFeeXlm: number;
  maxFeeXlm: number;
  cpuInstructions: number;
  readBytes: number;
  writeBytes: number;
  estimatedRefundStroops: number;
  latestLedger: number | null;
  source: "rpc" | "fallback";
}

export interface SimulateRpcResponse {
  result?: {
    minResourceFee?: string;
    cost?: {
      cpuInsns?: string;
      memBytes?: string;
    };
    transactionData?: string;
    latestLedger?: number;
    error?: string;
  };
  error?: {
    message?: string;
  };
}

export function stroopsToXlm(stroops: number): number {
  return Math.round((stroops / STROOPS_PER_XLM) * 1_000_000) / 1_000_000;
}

export function hasInsufficientFeeBalance(
  accountXlmBalance: number | null | undefined,
  maxFeeXlm: number,
): boolean {
  if (accountXlmBalance === null || accountXlmBalance === undefined) return false;
  if (!Number.isFinite(accountXlmBalance)) return false;
  return accountXlmBalance < maxFeeXlm;
}

export function parseSimulateTransactionResponse(
  rpcPayload: SimulateRpcResponse,
  baseFeeStroops: number = DEFAULT_BASE_FEE_STROOPS,
): SorobanSimulationEstimate {
  if (rpcPayload?.error?.message) {
    throw new Error(`Soroban RPC error: ${rpcPayload.error.message}`);
  }
  if (rpcPayload?.result?.error) {
    throw new Error(`Simulation reverted: ${rpcPayload.result.error}`);
  }

  const minResourceFee = Number(rpcPayload?.result?.minResourceFee ?? 0);
  const minFeeStroops = Math.max(baseFeeStroops, baseFeeStroops + (Number.isFinite(minResourceFee) ? minResourceFee : 0));
  // 20% headroom buffer for surge pricing & footprint variance
  const maxFeeStroops = Math.ceil(minFeeStroops * 1.2);
  const cpuInstructions = Number(rpcPayload?.result?.cost?.cpuInsns ?? 0) || 0;
  const memBytes = Number(rpcPayload?.result?.cost?.memBytes ?? 0) || 0;
  const readBytes = Math.round(memBytes * 0.65);
  const writeBytes = Math.max(0, memBytes - readBytes);
  // Typical refundable fee portion (~30% of resource fee)
  const estimatedRefundStroops = Math.round(Math.max(0, minFeeStroops - baseFeeStroops) * 0.3);

  return {
    minFeeStroops,
    maxFeeStroops,
    minFeeXlm: stroopsToXlm(minFeeStroops),
    maxFeeXlm: stroopsToXlm(maxFeeStroops),
    cpuInstructions,
    readBytes,
    writeBytes,
    estimatedRefundStroops,
    latestLedger: rpcPayload?.result?.latestLedger ?? null,
    source: "rpc",
  };
}

export async function simulateBorrowTransaction(
  params: {
    txXdr?: string | null;
    borrowAmountUsd: number;
    rpcUrl?: string;
  },
  fetchImpl: typeof fetch = fetch,
): Promise<SorobanSimulationEstimate> {
  const rpcUrl =
    params.rpcUrl ||
    process.env.NEXT_PUBLIC_SOROBAN_RPC_URL ||
    "https://soroban-testnet.stellar.org";

  if (!params.txXdr) {
    // Deterministic local pre-flight estimate when unsigned XDR is not yet built
    const scaledResourceFee = Math.round(45_000 + Math.min(params.borrowAmountUsd, 1_000_000) * 0.15);
    const minFeeStroops = DEFAULT_BASE_FEE_STROOPS + scaledResourceFee;
    const maxFeeStroops = Math.ceil(minFeeStroops * 1.2);
    return {
      minFeeStroops,
      maxFeeStroops,
      minFeeXlm: stroopsToXlm(minFeeStroops),
      maxFeeXlm: stroopsToXlm(maxFeeStroops),
      cpuInstructions: 2_850_000,
      readBytes: 6_400,
      writeBytes: 2_048,
      estimatedRefundStroops: Math.round(scaledResourceFee * 0.3),
      latestLedger: null,
      source: "fallback",
    };
  }

  const response = await fetchImpl(rpcUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: "stelladullam-borrow-sim",
      method: "simulateTransaction",
      params: { transaction: params.txXdr },
    }),
  });

  if (!response.ok) {
    throw new Error(`Soroban RPC simulateTransaction failed (HTTP ${response.status})`);
  }

  const json = (await response.json()) as SimulateRpcResponse;
  return parseSimulateTransactionResponse(json);
}
