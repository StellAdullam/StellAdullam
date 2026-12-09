"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  DEFAULT_REQUIRED_ASSETS,
  fetchAccountTrustlines,
  type RequiredAssetSpec,
  type TrustlineStatus,
} from "@/lib/trustlines";

export interface UseTrustlinesOptions {
  accountAddress?: string | null;
  horizonUrl?: string;
  requiredAssets?: RequiredAssetSpec[];
  onEstablishTrustline?: (asset: RequiredAssetSpec) => Promise<void>;
}

export interface UseTrustlinesReturn {
  statuses: TrustlineStatus[];
  missingAssets: RequiredAssetSpec[];
  allEstablished: boolean;
  isLoading: boolean;
  establishingCode: string | null;
  error: string | null;
  refresh: () => Promise<void>;
  establishTrustline: (asset: RequiredAssetSpec) => Promise<boolean>;
}

export function useTrustlines({
  accountAddress,
  horizonUrl,
  requiredAssets = DEFAULT_REQUIRED_ASSETS,
  onEstablishTrustline,
}: UseTrustlinesOptions): UseTrustlinesReturn {
  const [statuses, setStatuses] = useState<TrustlineStatus[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [establishingCode, setEstablishingCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!accountAddress) {
      setStatuses([]);
      setError(null);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const next = await fetchAccountTrustlines(
        accountAddress,
        horizonUrl,
        requiredAssets,
      );
      setStatuses(next);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to verify trustlines",
      );
    } finally {
      setIsLoading(false);
    }
  }, [accountAddress, horizonUrl, requiredAssets]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const establishTrustline = useCallback(
    async (asset: RequiredAssetSpec): Promise<boolean> => {
      if (!accountAddress) return false;
      setEstablishingCode(asset.code);
      setError(null);
      try {
        if (onEstablishTrustline) {
          await onEstablishTrustline(asset);
        } else {
          // Dispatch standard Stellar change-trust event for active wallet connector
          if (typeof window !== "undefined") {
            window.dispatchEvent(
              new CustomEvent("stelladullam:change-trust", {
                detail: {
                  accountAddress,
                  assetCode: asset.code,
                  assetIssuer: asset.issuer,
                },
              }),
            );
          }
        }
        await refresh();
        return true;
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : `Failed to establish ${asset.code} trustline`,
        );
        return false;
      } finally {
        setEstablishingCode(null);
      }
    },
    [accountAddress, onEstablishTrustline, refresh],
  );

  const missingAssets = useMemo(
    () => statuses.filter((s) => !s.hasTrustline).map((s) => s.asset),
    [statuses],
  );

  const allEstablished = statuses.length > 0 && missingAssets.length === 0;

  return {
    statuses,
    missingAssets,
    allEstablished,
    isLoading,
    establishingCode,
    error,
    refresh,
    establishTrustline,
  };
}
