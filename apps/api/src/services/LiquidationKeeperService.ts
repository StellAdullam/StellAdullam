import { Keypair } from '@stellar/stellar-sdk';
import { logger } from './logger';
import { FeeBumpService } from './FeeBumpService';
import type { BorrowPosition } from '../db/schema/lending';

export interface ActiveBorrowSnapshot {
  position: BorrowPosition;
  collateralPriceUsd: number;
  liquidationThreshold?: number;
  liquidationBonusRate?: number;
}

export interface LiquidationEventRecord {
  positionId: string;
  poolId: string;
  borrowerId: string;
  txHash: string;
  healthFactor: number;
  debtRepaid: number;
  collateralSeized: number;
  profitUsd: number;
  feeBumped: boolean;
  feePaidStroops: number;
  executedAt: Date;
}

export interface LiquidationEventStore {
  recordLiquidationEvent(event: LiquidationEventRecord): Promise<void>;
}

export interface LiquidationChainExecutor {
  buildLiquidateTransaction(params: {
    contractId: string;
    liquidatorPublicKey: string;
    borrower: string;
    poolId: string;
  }): Promise<{ txXdr: string; baseFeeStroops: number }>;
  submitTransaction(xdr: string): Promise<{ txHash: string }>;
}

export interface LiquidationKeeperConfig {
  /** Sweep interval in ms (defaults to 5000ms so undercollateralized loans are detected within 2 Stellar ledger closes). */
  pollIntervalMs?: number;
  /** Minimum estimated profit in USD required to execute liquidation. */
  minProfitThresholdUsd?: number;
  /** Default liquidation threshold ratio when not specified per snapshot (e.g. 0.8 = 80%). */
  defaultLiquidationThreshold?: number;
  /** Default liquidation bonus rate for keeper profit calculation (e.g. 0.05 = 5%). */
  defaultLiquidationBonusRate?: number;
  /** Soroban lending contract ID. */
  contractId?: string;
  /** Keeper Stellar secret key used to sign liquidate calls and SEP-0029 fee bumps. */
  keeperSecret?: string;
  /** Fee multiplier applied when wrapping a congested/timed-out tx in a SEP-0029 fee bump. */
  feeBumpSurgeMultiplier?: number;
  /** Maximum base fee stroops cap for fee bumps. */
  maxBaseFeeStroops?: number;
}

export interface LiquidationSweepResult {
  scanned: number;
  undercollateralized: number;
  executed: number;
  feeBumpedCount: number;
  failed: number;
  events: LiquidationEventRecord[];
}

function isCongestionOrTimeoutError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('congestion') ||
    msg.includes('tx_insufficient_fee') ||
    msg.includes('tx_too_late') ||
    msg.includes('try_again_later')
  );
}

/**
 * Autonomous background keeper daemon that monitors active borrow positions,
 * liquidates undercollateralized loans (HF < 1.0), automatically retries with
 * SEP-0029 fee-bump transactions on congestion/timeout, and logs outcomes to PostgreSQL.
 */
export class LiquidationKeeperService {
  private running = false;
  private sweeping = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private inFlight = new Set<string>();

  private readonly pollIntervalMs: number;
  private readonly minProfitThresholdUsd: number;
  private readonly defaultLiquidationThreshold: number;
  private readonly defaultLiquidationBonusRate: number;
  private readonly contractId: string;
  private readonly keeperSecret: string;
  private readonly feeBumpSurgeMultiplier: number;
  private readonly maxBaseFeeStroops: number;

  constructor(
    private readonly fetchActivePositions: () => Promise<ActiveBorrowSnapshot[]>,
    private readonly chainExecutor: LiquidationChainExecutor,
    private readonly eventStore: LiquidationEventStore,
    private readonly feeBumpService: FeeBumpService = new FeeBumpService(),
    config?: LiquidationKeeperConfig,
  ) {
    this.pollIntervalMs = config?.pollIntervalMs ?? 5_000;
    this.minProfitThresholdUsd = config?.minProfitThresholdUsd ?? 1.0;
    this.defaultLiquidationThreshold = config?.defaultLiquidationThreshold ?? 0.8;
    this.defaultLiquidationBonusRate = config?.defaultLiquidationBonusRate ?? 0.05;
    this.contractId = config?.contractId ?? process.env.STELLAR_LENDING_CONTRACT_ID ?? '';
    this.keeperSecret =
      config?.keeperSecret ?? process.env.STELLAR_KEEPER_SECRET ?? process.env.STELLAR_ADMIN_SECRET ?? '';
    this.feeBumpSurgeMultiplier = config?.feeBumpSurgeMultiplier ?? 2.5;
    this.maxBaseFeeStroops = config?.maxBaseFeeStroops ?? 10_000;
  }

  public start(): void {
    if (this.running) return;
    this.running = true;
    logger.info({ pollIntervalMs: this.pollIntervalMs }, 'LiquidationKeeperService started');
    this.timer = setInterval(() => {
      void this.runSweep();
    }, this.pollIntervalMs);
  }

  public stop(): void {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    logger.info('LiquidationKeeperService stopped');
  }

  public isRunning(): boolean {
    return this.running;
  }

  public getInFlightCount(): number {
    return this.inFlight.size;
  }

  public computeHealthFactor(snapshot: ActiveBorrowSnapshot): {
    healthFactor: number;
    collateralValueUsd: number;
    debtValueUsd: number;
  } {
    const collateralAmount = Number.parseFloat(snapshot.position.collateralAmount);
    const principal = Number.parseFloat(snapshot.position.principal);
    const accruedInterest = Number.parseFloat(snapshot.position.accruedInterest);
    const debtValueUsd = principal + accruedInterest;
    const collateralValueUsd = collateralAmount * snapshot.collateralPriceUsd;
    const threshold = snapshot.liquidationThreshold ?? this.defaultLiquidationThreshold;

    if (debtValueUsd <= 0) {
      return { healthFactor: Number.POSITIVE_INFINITY, collateralValueUsd, debtValueUsd: 0 };
    }

    const healthFactor = (collateralValueUsd * threshold) / debtValueUsd;
    return { healthFactor, collateralValueUsd, debtValueUsd };
  }

  public async runSweep(): Promise<LiquidationSweepResult> {
    if (this.sweeping) {
      return { scanned: 0, undercollateralized: 0, executed: 0, feeBumpedCount: 0, failed: 0, events: [] };
    }
    this.sweeping = true;

    const result: LiquidationSweepResult = {
      scanned: 0,
      undercollateralized: 0,
      executed: 0,
      feeBumpedCount: 0,
      failed: 0,
      events: [],
    };

    try {
      const snapshots = await this.fetchActivePositions();
      result.scanned = snapshots.length;

      for (const snapshot of snapshots) {
        const { healthFactor, collateralValueUsd, debtValueUsd } = this.computeHealthFactor(snapshot);
        if (healthFactor >= 1.0) continue;

        result.undercollateralized += 1;

        const positionId = snapshot.position.id;
        if (this.inFlight.has(positionId)) continue;

        const bonusRate = snapshot.liquidationBonusRate ?? this.defaultLiquidationBonusRate;
        const collateralSeized = Math.min(debtValueUsd * (1 + bonusRate), collateralValueUsd);
        const profitUsd = Number(Math.max(0, collateralSeized - debtValueUsd).toFixed(7));

        if (profitUsd < this.minProfitThresholdUsd) {
          continue;
        }

        this.inFlight.add(positionId);
        try {
          const event = await this.executeLiquidation({
            snapshot,
            healthFactor,
            debtValueUsd,
            collateralSeized,
            profitUsd,
          });
          await this.eventStore.recordLiquidationEvent(event);
          result.executed += 1;
          if (event.feeBumped) result.feeBumpedCount += 1;
          result.events.push(event);
        } catch (err) {
          result.failed += 1;
          logger.error({ err, positionId }, 'Liquidation execution failed');
        } finally {
          this.inFlight.delete(positionId);
        }
      }

      return result;
    } finally {
      this.sweeping = false;
    }
  }

  private async executeLiquidation(params: {
    snapshot: ActiveBorrowSnapshot;
    healthFactor: number;
    debtValueUsd: number;
    collateralSeized: number;
    profitUsd: number;
  }): Promise<LiquidationEventRecord> {
    if (!this.keeperSecret) {
      throw new Error('Keeper secret key is not configured');
    }

    const keeperKeypair = Keypair.fromSecret(this.keeperSecret);
    const { position } = params.snapshot;
    const built = await this.chainExecutor.buildLiquidateTransaction({
      contractId: this.contractId,
      liquidatorPublicKey: keeperKeypair.publicKey(),
      borrower: position.borrowerId,
      poolId: position.poolId,
    });

    let txHash: string;
    let feeBumped = false;
    let feePaidStroops = built.baseFeeStroops;

    try {
      const submitted = await this.chainExecutor.submitTransaction(built.txXdr);
      txHash = submitted.txHash;
    } catch (err) {
      if (!isCongestionOrTimeoutError(err)) {
        throw err;
      }

      logger.warn(
        { positionId: position.id, err },
        'Initial liquidation tx timed out or congested; wrapping in SEP-0029 fee bump',
      );
      const bumped = this.feeBumpService.buildFeeBump(built.txXdr, {
        feeSourceSecret: this.keeperSecret,
        surgeMultiplier: this.feeBumpSurgeMultiplier,
        maxBaseFeeStroops: this.maxBaseFeeStroops,
      });
      const retrySubmitted = await this.chainExecutor.submitTransaction(bumped.feeBumpXdr);
      txHash = retrySubmitted.txHash;
      feeBumped = true;
      feePaidStroops = bumped.totalFeeStroops;
    }

    return {
      positionId: position.id,
      poolId: position.poolId,
      borrowerId: position.borrowerId,
      txHash,
      healthFactor: Number(params.healthFactor.toFixed(4)),
      debtRepaid: Number(params.debtValueUsd.toFixed(7)),
      collateralSeized: Number(params.collateralSeized.toFixed(7)),
      profitUsd: params.profitUsd,
      feeBumped,
      feePaidStroops,
      executedAt: new Date(),
    };
  }
}
