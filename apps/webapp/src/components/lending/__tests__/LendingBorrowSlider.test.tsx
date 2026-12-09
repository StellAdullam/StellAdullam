import { describe, it, expect } from "bun:test";
import {
  parseSimulateTransactionResponse,
  simulateBorrowTransaction,
  hasInsufficientFeeBalance,
  stroopsToXlm,
} from "@/lib/sorobanSimulation";

describe("LendingBorrowSlider Soroban simulation preview", () => {
  it("parses Soroban RPC simulateTransaction response into stroops, XLM, CPU, and footprint", () => {
    const est = parseSimulateTransactionResponse({
      result: {
        minResourceFee: "50000",
        cost: { cpuInsns: "3200000", memBytes: "10000" },
        latestLedger: 987654,
      },
    });
    expect(est.minFeeStroops).toBe(50100);
    expect(est.maxFeeStroops).toBe(60120);
    expect(est.minFeeXlm).toBeCloseTo(stroopsToXlm(50100), 6);
    expect(est.cpuInstructions).toBe(3200000);
    expect(est.readBytes + est.writeBytes).toBe(10000);
    expect(est.estimatedRefundStroops).toBe(15000);
  });

  it("throws explanatory error when RPC simulation reverts", () => {
    expect(() =>
      parseSimulateTransactionResponse({
        result: { error: "HostError: Error(Contract, #4)" },
      }),
    ).toThrow("Simulation reverted");
  });

  it("flags insufficient XLM balance when balance < max simulated fee", () => {
    expect(hasInsufficientFeeBalance(0.001, 0.006)).toBe(true);
    expect(hasInsufficientFeeBalance(5.0, 0.006)).toBe(false);
    expect(hasInsufficientFeeBalance(null, 0.006)).toBe(false);
  });

  it("calls Soroban RPC simulateTransaction when txXdr is provided", async () => {
    const fakeFetch = (async () => ({
      ok: true,
      json: async () => ({
        result: { minResourceFee: "80000", cost: { cpuInsns: "4100000", memBytes: "8000" }, latestLedger: 12345 },
      }),
    })) as unknown as typeof fetch;

    const est = await simulateBorrowTransaction(
      { txXdr: "AAAAAgAAA...", borrowAmountUsd: 500, rpcUrl: "https://soroban-testnet.stellar.org" },
      fakeFetch,
    );
    expect(est.source).toBe("rpc");
    expect(est.minFeeStroops).toBe(80100);
  });
});
