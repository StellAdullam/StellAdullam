"use client";

import React from "react";
import { AlertTriangle, Cpu, Fuel, Loader2, RefreshCw } from "lucide-react";
import {
  hasInsufficientFeeBalance,
  stroopsToXlm,
  type SorobanSimulationEstimate,
} from "@/lib/sorobanSimulation";

export interface GasFeePreviewPillProps {
  simulation: SorobanSimulationEstimate | null;
  isSimulating: boolean;
  error: string | null;
  accountXlmBalance?: number | null;
  onRetry?: () => void;
}

export const GasFeePreviewPill: React.FC<GasFeePreviewPillProps> = ({
  simulation,
  isSimulating,
  error,
  accountXlmBalance,
  onRetry,
}) => {
  if (isSimulating) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-950/60 px-3 py-2 text-xs text-slate-300"
      >
        <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" aria-hidden="true" />
        <span>Simulating Soroban resource fees...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex items-center justify-between gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-200"
      >
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-red-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded bg-red-500/20 px-2 py-1 text-[11px] font-semibold text-red-100 hover:bg-red-500/30"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  if (!simulation) return null;

  const insufficientBalance = hasInsufficientFeeBalance(
    accountXlmBalance,
    simulation.maxFeeXlm,
  );

  return (
    <div className="space-y-2 rounded-lg border border-slate-700/70 bg-slate-950/60 p-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-semibold text-slate-200">
          <Fuel className="w-3.5 h-3.5 text-indigo-400" aria-hidden="true" />
          <span>Simulated Soroban Fee</span>
        </div>
        <span className="font-mono text-indigo-300">
          {simulation.minFeeStroops.toLocaleString()}–{simulation.maxFeeStroops.toLocaleString()} stroops ({simulation.minFeeXlm.toFixed(5)}–{simulation.maxFeeXlm.toFixed(5)} XLM)
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 text-[11px] text-slate-400 font-mono">
        <div className="flex items-center gap-1">
          <Cpu className="w-3 h-3 text-slate-500" aria-hidden="true" />
          <span>{(simulation.cpuInstructions / 1_000_000).toFixed(2)}M CPU</span>
        </div>
        <div>
          Footprint: {(simulation.readBytes / 1024).toFixed(1)}KB R / {(simulation.writeBytes / 1024).toFixed(1)}KB W
        </div>
        <div className="text-right text-emerald-400">
          Est. refund: ~{stroopsToXlm(simulation.estimatedRefundStroops).toFixed(5)} XLM
        </div>
      </div>

      {insufficientBalance && (
        <div
          role="alert"
          className="flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-[11px] text-amber-200"
        >
          <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 text-amber-400" aria-hidden="true" />
          <span>
            Insufficient XLM balance ({accountXlmBalance?.toFixed(4)} XLM) to cover max simulated fee ({simulation.maxFeeXlm.toFixed(5)} XLM).
          </span>
        </div>
      )}
    </div>
  );
};
