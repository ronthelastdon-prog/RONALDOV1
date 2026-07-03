/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type AssetType =
  | 'v10-1s'
  | 'v10'
  | 'v15-1s'
  | 'v25-1s'
  | 'v25'
  | 'v30-1s'
  | 'v50-1s'
  | 'v50'
  | 'v75-1s'
  | 'v75'
  | 'v90-1s'
  | 'v100-1s'
  | 'v100';

export type SessionType = 'NY AM' | 'NY PM';

export interface ChecklistState {
  'M15 SWEEP': boolean | null;
  'M15 MSS': boolean | null;
  'M15 OB / FVG / CISD': boolean | null;
  'M5 FVG': boolean | null;
  'M5 OB': boolean | null;
  'M3 OB / CISD': boolean | null;
}

export type TradeStatus = 'OPEN' | 'PARTIAL' | 'TERMINUS' | 'VOID';

export interface Trade {
  id: string; // formatted: TRD-YYYYMMDD-XXXX
  asset: AssetType;
  session: SessionType;
  checklist: ChecklistState;
  riskReward: string;
  timestampStr: string; // NY formatted date-time string
  createdAt: number; // UTC ms timestamp
  partialAt: number | null; // UTC ms timestamp
  terminusAt: number | null; // UTC ms timestamp
  status: TradeStatus;
  timeToPartialMs: number | null;
  timeToTerminusMs: number | null;
}

export interface WeeklyMetrics {
  totalTrades: number;
  wins: number;
  losses: number;
  partials: number;
  avgTimeToPartialMs: number | null;
  avgTimeToTerminusMs: number | null;
  tradesPerDay: Record<string, number>; // e.g. "Mon": 2, "Tue": 1
  sessionBreakdown: {
    'NY AM': number;
    'NY PM': number;
  };
  assetDistribution: Record<AssetType, { total: number; wins: number; losses: number; winRate: number }>;
}
