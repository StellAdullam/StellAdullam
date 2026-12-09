"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Loader2, ShieldPlus } from "lucide-react";
import { useTrustlines } from "@/hooks/useTrustlines";
import type { RequiredAssetSpec } from "@/lib/trustlines";

export interface TrustlineStatusBadgeProps {
  accountAddress?: string | null;
  requiredAssets?: RequiredAssetSpec[];
  onEstablishTrustline?: (asset: RequiredAssetSpec) => Promise<void>;
}

export const TrustlineStatusBadge: React.FC<TrustlineStatusBadgeProps> = ({
  accountAddress,
  requiredAssets,
  onEstablishTrustline,
}) => {
  const {
    statuses,
    missingAssets,
    isLoading,
    establishingCode,
    error,
    establishTrustline,
  } = useTrustlines({
    accountAddress,
    requiredAssets,
    onEstablishTrustline,
  });

  if (!accountAddress) return null;

  if (isLoading && statuses.length === 0) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex items-center gap-2 rounded-lg border border-neutral-800 bg-[#141414] px-3 py-2 text-xs text-neutral-400"
      >
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
        <span>Checking USDC &amp; LAND trustlines...</span>
      </div>
    );
  }

  if (missingAssets.length === 0 && !error && statuses.length > 0) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
        <CheckCircle2 className="h-3.5 w-3.5 flex-shrink-0" aria-hidden="true" />
        <span>USDC &amp; LAND trustlines active</span>
      </div>
    );
  }

  return (
    <div
      role="alert"
      className="space-y-2 rounded-lg border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200"
    >
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0 text-amber-400" aria-hidden="true" />
        <div>
          <p className="font-semibold text-amber-100">
            Missing Stellar Trustline{missingAssets.length > 1 ? "s" : ""}
          </p>
          <p className="text-amber-200/80">
            Establish required trustlines to receive borrow disbursements or share dividends.
          </p>
        </div>
      </div>

      {error && <p className="text-red-300">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {missingAssets.map((asset) => {
          const busy = establishingCode === asset.code;
          return (
            <button
              key={`${asset.code}:${asset.issuer}`}
              type="button"
              disabled={busy}
              onClick={() => establishTrustline(asset)}
              className="inline-flex items-center gap-1.5 rounded-md bg-amber-400 px-2.5 py-1.5 font-semibold text-neutral-950 hover:bg-amber-300 disabled:opacity-60 transition-colors"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldPlus className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {busy ? `Establishing ${asset.code}...` : `Establish ${asset.code} Trustline`}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
