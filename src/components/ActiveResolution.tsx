/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Trade, TradeStatus } from '../types';
import { formatDuration } from '../utils';

interface ActiveResolutionProps {
  activeTrades: Trade[];
  onUpdateStatus: (id: string, newStatus: Exclude<TradeStatus, 'OPEN'>) => void;
  theme?: 'light' | 'dark';
}

export function ActiveResolution({ activeTrades, onUpdateStatus, theme }: ActiveResolutionProps) {
  return (
    <div className="flex flex-col h-full overflow-hidden" id="resolution-panel">
      <div className="flex justify-between items-center mb-3 shrink-0">
        <h2 className={`text-xs uppercase tracking-wider font-mono font-bold flex items-center gap-1.5 ${
          theme === 'dark' ? 'text-zinc-300' : 'text-zinc-700'
        }`}>
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Live Resolution Center
        </h2>
        <span className={`text-[10px] font-mono border px-2 py-0.5 rounded font-bold transition-colors ${
          theme === 'dark' ? 'bg-zinc-800 text-zinc-200 border-zinc-700' : 'bg-zinc-200 text-zinc-800 border-zinc-300'
        }`}>
          {activeTrades.length} ACTIVE
        </span>
      </div>

      {activeTrades.length === 0 ? (
        <div className={`flex-1 flex flex-col items-center justify-center border border-dashed rounded p-6 text-center select-none transition-colors ${
          theme === 'dark' ? 'border-zinc-850 bg-zinc-950/40' : 'border-zinc-300 bg-zinc-50'
        }`}>
          <div className={`w-12 h-12 rounded-full border flex items-center justify-center font-mono text-lg mb-3 ${
            theme === 'dark' ? 'border-zinc-800 text-zinc-600' : 'border-zinc-300 text-zinc-400'
          }`}>
            --
          </div>
          <p className="text-xs text-zinc-500 font-mono uppercase tracking-widest font-bold">
            NO ACTIVE POSITION
          </p>
          <p className={`text-[10px] font-mono mt-1 ${
            theme === 'dark' ? 'text-zinc-600' : 'text-zinc-400'
          }`}>
            PRE-EXECUTION STANDBY MODE
          </p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-1 space-y-3" id="active-trades-list">
          {activeTrades.map((trade) => (
            <ActiveTradeCard
              key={trade.id}
              trade={trade}
              onUpdateStatus={onUpdateStatus}
              theme={theme}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ActiveTradeCardProps {
  key?: React.Key;
  trade: Trade;
  onUpdateStatus: (id: string, newStatus: Exclude<TradeStatus, 'OPEN'>) => void;
  theme?: 'light' | 'dark';
}

function ActiveTradeCard({ trade, onUpdateStatus, theme }: ActiveTradeCardProps) {
  const [elapsed, setElapsed] = useState<number>(0);

  useEffect(() => {
    // Tick elapsed time every second
    const calculateElapsed = () => {
      setElapsed(Date.now() - trade.createdAt);
    };

    calculateElapsed();
    const interval = setInterval(calculateElapsed, 1000);

    return () => clearInterval(interval);
  }, [trade.createdAt]);

  const checklistKeys: Array<keyof typeof trade.checklist> = [
    'M15 SWEEP',
    'M15 MSS',
    'M15 OB / FVG / CISD',
    'M5 FVG',
    'M5 OB',
    'M3 OB / CISD',
  ];

  return (
    <div className={`border rounded p-3.5 space-y-3 transition-colors shadow-sm ${
      theme === 'dark' ? 'border-zinc-800 bg-zinc-950 hover:border-zinc-700' : 'border-zinc-300 bg-white hover:border-zinc-400'
    }`} id={`active-card-${trade.id}`}>
      {/* Top Row: ID & Status Badge */}
      <div className="flex justify-between items-start">
        <span className="text-[11px] font-mono font-semibold text-zinc-500">
          {trade.id}
        </span>
        <span
          className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
            trade.status === 'PARTIAL'
              ? 'bg-amber-100 border-amber-400 text-amber-800'
              : 'bg-emerald-100 border-emerald-400 text-emerald-800'
          }`}
        >
          {trade.status}
        </span>
      </div>

      {/* Main Info: Asset, Session, RiskReward */}
      <div className="flex justify-between items-center">
        <div className="flex items-baseline gap-2">
          <span className="text-xl font-display font-bold tracking-tight text-white">
            {trade.asset}
          </span>
          <span className="text-[10px] font-mono border px-1.5 py-0.2 rounded shrink-0 bg-zinc-800 border-zinc-700 text-zinc-300">
            {trade.session}
          </span>
        </div>
        <div className="text-right">
          <div className="text-xs font-mono font-bold text-zinc-200">
            RR {trade.riskReward}
          </div>
        </div>
      </div>

      {/* Metadata & Clock */}
      <div className="flex justify-between items-center text-[10px] font-mono border-t border-b py-1.5 text-zinc-400 border-zinc-800/80">
        <div>{trade.timestampStr.replace(' EST', '')}</div>
        <div className="flex items-center gap-1.5 font-bold text-zinc-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping"></span>
          <span>ELAPSED: {formatDuration(elapsed)}</span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className={`grid grid-cols-3 gap-2 pt-1 border-t transition-colors ${
        theme === 'dark' ? 'border-zinc-800' : 'border-zinc-200'
      }`}>
        {trade.status === 'OPEN' ? (
          <>
            <button
              type="button"
              id={`action-partial-${trade.id}`}
              onClick={() => onUpdateStatus(trade.id, 'PARTIAL')}
              className="py-1.5 rounded bg-amber-500 hover:bg-amber-600 text-white text-[10px] font-bold font-mono transition-colors cursor-pointer shadow-sm"
            >
              PARTIAL
            </button>
            <button
              type="button"
              id={`action-terminus-${trade.id}`}
              onClick={() => onUpdateStatus(trade.id, 'TERMINUS')}
              className="py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold font-mono transition-colors cursor-pointer shadow-sm"
            >
              TERMINUS
            </button>
            <button
              type="button"
              id={`action-void-${trade.id}`}
              onClick={() => onUpdateStatus(trade.id, 'VOID')}
              className="py-1.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold font-mono transition-colors cursor-pointer shadow-sm"
            >
              VOID
            </button>
          </>
        ) : (
          <>
            <div className={`col-span-1 text-[10px] font-mono border flex items-center justify-center rounded font-semibold transition-colors ${
              theme === 'dark' ? 'bg-amber-950/20 text-amber-500 border-amber-900/30' : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}>
              PARTIAL OK
            </div>
            <button
              type="button"
              id={`action-terminus-${trade.id}`}
              onClick={() => onUpdateStatus(trade.id, 'TERMINUS')}
              className="py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold font-mono transition-colors cursor-pointer shadow-sm"
            >
              TERMINUS
            </button>
            <button
              type="button"
              id={`action-void-${trade.id}`}
              onClick={() => onUpdateStatus(trade.id, 'VOID')}
              className="py-1.5 rounded bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold font-mono transition-colors cursor-pointer shadow-sm"
            >
              VOID
            </button>
          </>
        )}
      </div>
    </div>
  );
}
