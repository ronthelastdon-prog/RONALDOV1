/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Trade, AssetType, SessionType, ChecklistState, TradeStatus } from './types';
import { getNYDateTime, getSeedData } from './utils';
import { PreTradeValidator } from './components/PreTradeValidator';
import { ActiveResolution } from './components/ActiveResolution';
import { AnalyticsDashboard } from './components/AnalyticsDashboard';
import { Footer } from './components/Footer';
import { BarChart2, TrendingUp, Info, Sun, Moon } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'execution' | 'analytics'>('execution');
  const [trades, setTrades] = useState<Trade[]>([]);
  const theme = 'dark';

  // Load trades from localStorage or use seed data
  useEffect(() => {
    const saved = localStorage.getItem('1ronaldo_trade_records');
    if (saved) {
      try {
        setTrades(JSON.parse(saved));
      } catch (e) {
        console.error('Failed to parse trades from storage', e);
        const seeds = getSeedData();
        setTrades(seeds);
        localStorage.setItem('1ronaldo_trade_records', JSON.stringify(seeds));
      }
    } else {
      const seeds = getSeedData();
      setTrades(seeds);
      localStorage.setItem('1ronaldo_trade_records', JSON.stringify(seeds));
    }
  }, []);

  // Sync state to localStorage
  const saveTrades = (updatedTrades: Trade[]) => {
    setTrades(updatedTrades);
    localStorage.setItem('1ronaldo_trade_records', JSON.stringify(updatedTrades));
  };

  // Create a new trade
  const handleCommitTrade = (
    asset: AssetType,
    session: SessionType,
    checklist: ChecklistState,
    riskReward: string
  ) => {
    const dateNY = getNYDateTime();
    const prefix = `TRD-${dateNY.dateStr.replace(/-/g, '')}`;

    // Get sequential ID based on today's trades
    const todayCount = trades.filter((t) => t.id.startsWith(prefix)).length;
    const sequenceStr = String(todayCount + 1).padStart(4, '0');
    const newId = `${prefix}-${sequenceStr}`;

    const newTrade: Trade = {
      id: newId,
      asset,
      session,
      checklist,
      riskReward,
      timestampStr: dateNY.dateTimeStr,
      createdAt: Date.now(),
      partialAt: null,
      terminusAt: null,
      status: 'OPEN',
      timeToPartialMs: null,
      timeToTerminusMs: null,
    };

    saveTrades([newTrade, ...trades]);
  };

  // Update status (e.g. OPEN -> PARTIAL, OPEN/PARTIAL -> TERMINUS/VOID)
  const handleUpdateStatus = (id: string, newStatus: Exclude<TradeStatus, 'OPEN'>) => {
    const now = Date.now();
    const updated = trades.map((t) => {
      if (t.id === id) {
        if (newStatus === 'PARTIAL') {
          return {
            ...t,
            status: 'PARTIAL' as TradeStatus,
            partialAt: now,
            timeToPartialMs: now - t.createdAt,
          };
        } else {
          // TERMINUS or VOID
          return {
            ...t,
            status: newStatus as TradeStatus,
            terminusAt: now,
            timeToTerminusMs: now - t.createdAt,
          };
        }
      }
      return t;
    });

    saveTrades(updated);
  };

  // Active Trades (Only OPEN + PARTIAL) for Right Panel
  const activeTrades = trades.filter((t) => t.status === 'OPEN' || t.status === 'PARTIAL');

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden transition-colors duration-200 ${
      theme === 'dark' ? 'bg-zinc-950 text-zinc-100' : 'bg-zinc-200 text-zinc-950'
    }`} id="terminal-root">
      {/* GLOBAL HEADER */}
      <header
        id="global-header"
        className="h-14 shrink-0 px-4 md:px-6 flex items-center justify-between select-none border-b bg-zinc-900 border-zinc-800 text-zinc-100"
      >
        <div className="flex items-center gap-3">
          <span className="text-sm font-mono font-bold tracking-[0.25em] flex items-center gap-1.5 border px-3 py-1 rounded bg-zinc-800 border-zinc-700 text-white">
            <TrendingUp className="w-4 h-4 text-emerald-600" />
            1RONALDO
          </span>
        </div>

        {/* Header Right Menu with View Switcher Tabs */}
        <div className="flex items-center gap-2">
          <div className="flex items-center border p-0.5 rounded-lg bg-zinc-800 border-zinc-700" id="view-tabs">
            <button
              type="button"
              id="tab-execution"
              onClick={() => setActiveTab('execution')}
              className={`flex items-center gap-1 px-2.5 py-1.5 md:px-3.5 md:py-1.5 rounded-md text-xs font-mono font-bold transition-all cursor-pointer ${
                activeTab === 'execution'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" />
              TRADE CONSOLE
            </button>
            <button
              type="button"
              id="tab-analytics"
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-1 px-2.5 py-1.5 md:px-3.5 md:py-1.5 rounded-md text-xs font-mono font-bold transition-all cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              ANALYTICS
            </button>
          </div>
        </div>
      </header>

      {/* CORE VIEWPORT LAYER */}
      <main className="flex-1 overflow-hidden" id="view-layer">
        {activeTab === 'execution' ? (
          /* PAGE 1: SPLIT SCREEN (STRICT VIEWPORT HEIGHT CONTROL - NO SCROLL) */
          <div className="w-full h-full flex flex-col md:flex-row overflow-hidden" id="execution-view">
            {/* Left Panel: Checklist Validator */}
            <section
              id="validator-left-panel"
              className="w-full md:w-[62%] h-full flex flex-col p-3 md:p-4 border-b md:border-b-0 md:border-r border-zinc-800 bg-zinc-950 overflow-hidden"
            >
              <div className="mb-1 shrink-0 flex items-center justify-between">
                <h2 className="text-[14.4px] uppercase tracking-wider font-mono font-bold flex items-center gap-1.5 text-zinc-300">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-500"></span>
                  Pre-Trade Validation checklist
                </h2>
                <span className="text-[12px] font-mono italic text-zinc-400">
                  Complete criteria prior to commit
                </span>
              </div>
              <div className="flex-1 overflow-hidden">
                <PreTradeValidator onCommit={handleCommitTrade} theme={theme} />
              </div>
            </section>

            {/* Right Panel: Resolution Center */}
            <section
              id="resolution-right-panel"
              className="w-full md:w-[38%] h-full flex flex-col p-3 md:p-4 bg-zinc-900 overflow-hidden"
            >
              <div className="flex-1 overflow-hidden">
                <ActiveResolution
                  activeTrades={activeTrades}
                  onUpdateStatus={handleUpdateStatus}
                  theme={theme}
                />
              </div>
            </section>
          </div>
        ) : (
          /* PAGE 2: ANALYTICS TERMINAL (SCROLLABLE LOGS + STATS) */
          <div className="w-full h-full overflow-hidden" id="analytics-view">
            <AnalyticsDashboard trades={trades} theme={theme} />
          </div>
        )}
      </main>

      {/* FIXED FOOTER */}
      <Footer trades={trades} theme={theme} />
    </div>
  );
}
