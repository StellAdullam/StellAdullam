"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  simulateBorrowTransaction,
  type SorobanSimulationEstimate,
} from "@/lib/sorobanSimulation";

export interface UseLendingActionsOptions {
  borrowAmountUsd: number;
  txXdr?: string | null;
  rpcUrl?: string;
  debounceMs?: number;
}

export interface UseLendingActionsReturn {
  simulation: SorobanSimulationEstimate | null;
  isSimulating: boolean;
  simulationError: string | null;
  runSimulation: () => Promise<void>;
}

export function useLendingActions({
  borrowAmountUsd,
  txXdr = null,
  rpcUrl,
  debounceMs = 250,
}: UseLendingActionsOptions): UseLendingActionsReturn {
  const [simulation, setSimulation] = useState<SorobanSimulationEstimate | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  const runSimulation = useCallback(async () => {
    if (borrowAmountUsd <= 0) {
      setSimulation(null);
      setSimulationError(null);
      setIsSimulating(false);
      return;
    }

    const reqId = ++requestIdRef.current;
    setIsSimulating(true);
    setSimulationError(null);

    try {
      const estimate = await simulateBorrowTransaction({
        txXdr,
        borrowAmountUsd,
        rpcUrl,
      });
      if (reqId === requestIdRef.current) {
        setSimulation(estimate);
      }
    } catch (err) {
      if (reqId === requestIdRef.current) {
        setSimulation(null);
        setSimulationError(
          err instanceof Error
            ? err.message
            : "Transaction simulation failed. Please try again.",
        );
      }
    } finally {
      if (reqId === requestIdRef.current) {
        setIsSimulating(false);
      }
    }
  }, [borrowAmountUsd, txXdr, rpcUrl]);

  useEffect(() => {
    if (borrowAmountUsd <= 0) {
      setSimulation(null);
      setSimulationError(null);
      setIsSimulating(false);
      return;
    }

    const timer = setTimeout(() => {
      void runSimulation();
    }, debounceMs);

    return () => clearTimeout(timer);
  }, [borrowAmountUsd, debounceMs, runSimulation]);

  return {
    simulation,
    isSimulating,
    simulationError,
    runSimulation,
  };
}
