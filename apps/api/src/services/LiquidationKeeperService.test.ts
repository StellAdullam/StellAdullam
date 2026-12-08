import { describe, expect, it, vi } from 'vitest';
import { Keypair } from '@stellar/stellar-sdk';
import {
  LiquidationKeeperService,
  type ActiveBorrowSnapshot,
  type LiquidationChainExecutor,
  type LiquidationEventRecord,
  type LiquidationEventStore,
} from './LiquidationKeeperService';
import type { FeeBumpService } from './FeeBumpService';
import type { BorrowPosition } from '../db/schema/lending';

function makePosition(overrides: Partial<BorrowPosition>): BorrowPosition {
  return {
    id: 'pos-1',
    poolId: 'pool-usdc',
    borrowerId: 'G_BORROWER_1',
    principal: '1000',
    accruedInterest: '0',
    collateralAmount: '1100',
    collateralAsset: 'C_COLLATERAL',
    healthFactor: '0.88',
    borrowedAt: new Date(),
    lastAccrualAt: new Date(),
    ...overrides,
  };
}

describe('LiquidationKeeperService', () => {
  const keeperSecret = Keypair.random().secret();

  it('detects undercollateralized loans (HF < 1.0), skips healthy ones, and logs events with profit metrics', async () => {
    const snapshots: ActiveBorrowSnapshot[] = [
      {
        // Healthy: (2000 * 0.8) / 1000 = 1.6 >= 1.0
        position: makePosition({ id: 'pos-healthy', collateralAmount: '2000', principal: '1000' }),
        collateralPriceUsd: 1.0,
      },
      {
        // Underwater: (1100 * 0.8) / 1000 = 0.88 < 1.0; collateralSeized = min(1050, 1100) = 1050; profit = 50
        position: makePosition({ id: 'pos-underwater', collateralAmount: '1100', principal: '1000' }),
        collateralPriceUsd: 1.0,
      },
    ];

    const recorded: LiquidationEventRecord[] = [];
    const store: LiquidationEventStore = {
      recordLiquidationEvent: vi.fn(async (ev) => {
        recorded.push(ev);
      }),
    };
    const executor: LiquidationChainExecutor = {
      buildLiquidateTransaction: vi.fn(async () => ({
        txXdr: 'INNER_LIQ_XDR',
        baseFeeStroops: 100,
      })),
      submitTransaction: vi.fn(async () => ({ txHash: 'tx-hash-001' })),
    };

    const keeper = new LiquidationKeeperService(
      async () => snapshots,
      executor,
      store,
      {} as FeeBumpService,
      {
        contractId: 'C_LENDING_CONTRACT',
        keeperSecret,
        pollIntervalMs: 5_000,
      },
    );

    const summary = await keeper.runSweep();
    expect(summary.scanned).toBe(2);
    expect(summary.undercollateralized).toBe(1);
    expect(summary.executed).toBe(1);
    expect(summary.feeBumpedCount).toBe(0);
    expect(summary.failed).toBe(0);
    expect(recorded).toHaveLength(1);
    expect(recorded[0].positionId).toBe('pos-underwater');
    expect(recorded[0].txHash).toBe('tx-hash-001');
    expect(recorded[0].healthFactor).toBe(0.88);
    expect(recorded[0].profitUsd).toBe(50);
    expect(recorded[0].feeBumped).toBe(false);
    expect(recorded[0].feePaidStroops).toBe(100);
  });

  it('automatically triggers SEP-0029 fee bump when initial liquidation transaction times out', async () => {
    const snapshots: ActiveBorrowSnapshot[] = [
      {
        position: makePosition({ id: 'pos-congested', collateralAmount: '1100', principal: '1000' }),
        collateralPriceUsd: 1.0,
      },
    ];

    const recorded: LiquidationEventRecord[] = [];
    const store: LiquidationEventStore = {
      recordLiquidationEvent: vi.fn(async (ev) => {
        recorded.push(ev);
      }),
    };

    let attempt = 0;
    const executor: LiquidationChainExecutor = {
      buildLiquidateTransaction: vi.fn(async () => ({
        txXdr: 'INNER_CONGESTED_XDR',
        baseFeeStroops: 100,
      })),
      submitTransaction: vi.fn(async (xdr: string) => {
        attempt += 1;
        if (attempt === 1) {
          throw new Error('Transaction submission timeout: tx_insufficient_fee');
        }
        expect(xdr).toBe('FEE_BUMPED_XDR');
        return { txHash: 'tx-hash-bumped-002' };
      }),
    };

    const mockFeeBump = {
      buildFeeBump: vi.fn(() => ({
        feeBumpXdr: 'FEE_BUMPED_XDR',
        totalFeeStroops: 250,
      })),
    } as unknown as FeeBumpService;

    const keeper = new LiquidationKeeperService(
      async () => snapshots,
      executor,
      store,
      mockFeeBump,
      {
        contractId: 'C_LENDING_CONTRACT',
        keeperSecret,
        feeBumpSurgeMultiplier: 2.5,
      },
    );

    const summary = await keeper.runSweep();
    expect(summary.executed).toBe(1);
    expect(summary.feeBumpedCount).toBe(1);
    expect(mockFeeBump.buildFeeBump).toHaveBeenCalledTimes(1);
    expect(recorded[0].txHash).toBe('tx-hash-bumped-002');
    expect(recorded[0].feeBumped).toBe(true);
    expect(recorded[0].feePaidStroops).toBe(250);
  });

  it('manages interval daemon start/stop lifecycle cleanly', () => {
    const keeper = new LiquidationKeeperService(
      async () => [],
      {
        buildLiquidateTransaction: vi.fn(),
        submitTransaction: vi.fn(),
      },
      { recordLiquidationEvent: vi.fn() },
      {} as FeeBumpService,
      { pollIntervalMs: 5_000, keeperSecret },
    );

    expect(keeper.isRunning()).toBe(false);
    keeper.start();
    expect(keeper.isRunning()).toBe(true);
    expect(keeper.getInFlightCount()).toBe(0);
    keeper.stop();
    expect(keeper.isRunning()).toBe(false);
  });
});
