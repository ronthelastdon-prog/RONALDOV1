/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { Trade, AssetType } from '../types';
import {
  getNYWeekStart,
  getNYDateTime,
  calculateWeeklyMetrics,
  generateReportText,
  formatDuration,
  getNYCurrentDailyCycleStart,
} from '../utils';

interface AnalyticsDashboardProps {
  trades: Trade[];
  theme?: 'light' | 'dark';
}

export function AnalyticsDashboard({ trades, theme }: AnalyticsDashboardProps) {
  // Generate all unique week starts that exist in trade history
  const weekStartsList = useMemo(() => {
    const startsMap = new Map<number, string>();
    
    // Always include current week
    const currentWeekStart = getNYWeekStart(new Date()).getTime();
    const currentFormatted = getNYDateTime(new Date(currentWeekStart)).dateStr;
    startsMap.set(currentWeekStart, currentFormatted);

    // Add weeks from trade history
    trades.forEach((t) => {
      const wStart = getNYWeekStart(new Date(t.createdAt)).getTime();
      if (!startsMap.has(wStart)) {
        const formatted = getNYDateTime(new Date(wStart)).dateStr;
        startsMap.set(wStart, formatted);
      }
    });

    // Sort weeks descending (newest first)
    return Array.from(startsMap.entries()).sort((a, b) => b[0] - a[0]);
  }, [trades]);

  const [selectedWeekStart, setSelectedWeekStart] = useState<number>(() => {
    return getNYWeekStart(new Date()).getTime();
  });

  const selectedWeekMetrics = useMemo(() => {
    return calculateWeeklyMetrics(trades, selectedWeekStart);
  }, [trades, selectedWeekStart]);

  const filteredTrades = useMemo(() => {
    const weekEndMs = selectedWeekStart + 7 * 24 * 60 * 60 * 1000;
    return trades
      .filter((t) => t.createdAt >= selectedWeekStart && t.createdAt < weekEndMs)
      .sort((a, b) => a.createdAt - b.createdAt); // Strict chronological order (oldest to newest)
  }, [trades, selectedWeekStart]);

  const handleDownloadReport = () => {
    const reportText = generateReportText(selectedWeekStart, trades);
    const blob = new Blob([reportText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const weekDateStr = getNYDateTime(new Date(selectedWeekStart)).dateStr;
    link.setAttribute('download', `1RONALDO_Report_Week_${weekDateStr}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const winRatePercentage = useMemo(() => {
    const completed = selectedWeekMetrics.wins + selectedWeekMetrics.losses;
    if (completed === 0) return 0;
    return Math.round((selectedWeekMetrics.wins / completed) * 100);
  }, [selectedWeekMetrics]);

  // Real-time tick state for daily countdown and auto-reset
  const [nowDate, setNowDate] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const dailyCycleStart = useMemo(() => {
    return getNYCurrentDailyCycleStart(nowDate).getTime();
  }, [nowDate]);

  const dailyCycleEnd = useMemo(() => {
    return dailyCycleStart + 24 * 60 * 60 * 1000;
  }, [dailyCycleStart]);

  const [dailyResetCutoff, setDailyResetCutoff] = useState<number>(() => {
    const saved = localStorage.getItem('1ronaldo_daily_reset_cutoff');
    return saved ? parseInt(saved, 10) : 0;
  });

  const handleManualDailyReset = () => {
    const now = Date.now();
    setDailyResetCutoff(now);
    localStorage.setItem('1ronaldo_daily_reset_cutoff', String(now));
  };

  const dailyTrades = useMemo(() => {
    return trades.filter((t) => t.createdAt >= dailyCycleStart && t.createdAt < dailyCycleEnd && t.createdAt > dailyResetCutoff);
  }, [trades, dailyCycleStart, dailyCycleEnd, dailyResetCutoff]);

  const dailyMetrics = useMemo(() => {
    const total = dailyTrades.length;
    const wins = dailyTrades.filter((t) => t.status === 'TERMINUS').length;
    const losses = dailyTrades.filter((t) => t.status === 'VOID').length;
    const partials = dailyTrades.filter((t) => t.status === 'PARTIAL' || t.partialAt !== null).length;
    const completed = wins + losses;
    const winRate = completed > 0 ? Math.round((wins / completed) * 100) : 0;

    return {
      total,
      wins,
      losses,
      partials,
      winRate,
    };
  }, [dailyTrades]);

  const timeRemainingMs = useMemo(() => {
    return Math.max(0, dailyCycleEnd - nowDate.getTime());
  }, [dailyCycleEnd, nowDate]);

  const formatCountdown = (ms: number): string => {
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return [
      String(hours).padStart(2, '0'),
      String(minutes).padStart(2, '0'),
      String(seconds).padStart(2, '0'),
    ].join(':');
  };

  return (
    <div className={`h-full overflow-y-auto p-4 md:p-6 space-y-6 transition-colors duration-200 ${
      theme === 'dark' ? 'bg-zinc-950 text-zinc-100' : 'bg-zinc-100 text-zinc-900'
    }`} id="analytics-panel">
      {/* Page Header Area with Week Selector inside the single scrollable window */}
      <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 md:p-5 border rounded-xl shadow-sm transition-colors duration-200 ${
        theme === 'dark' ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-zinc-300 text-zinc-900'
      }`}>
        <div>
          <h1 className={`text-lg font-display font-bold uppercase tracking-wider transition-colors duration-200 ${
            theme === 'dark' ? 'text-white' : 'text-zinc-900'
          }`}>
            1RONALDO Analytics Terminal
          </h1>
          <p className={`text-xs font-mono font-medium ${
            theme === 'dark' ? 'text-zinc-400' : 'text-zinc-500'
          }`}>
            Durable Post-Execution Audit & Weekly Performance Tracker
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-col text-right">
            <span className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Selected Cycle</span>
            <select
              id="week-selector"
              value={selectedWeekStart}
              onChange={(e) => setSelectedWeekStart(Number(e.target.value))}
              className={`text-xs px-3 py-1.5 rounded font-mono focus:outline-none cursor-pointer shadow-sm border transition-colors duration-200 ${
                theme === 'dark'
                  ? 'bg-zinc-950 border-zinc-700 text-zinc-100 focus:border-zinc-500'
                  : 'bg-white border-zinc-300 text-zinc-900 focus:border-zinc-500'
              }`}
            >
              {weekStartsList.map(([ms, dateStr]) => (
                <option key={ms} value={ms} className={theme === 'dark' ? 'bg-zinc-900 text-zinc-100' : 'bg-white text-zinc-900'}>
                  Week of {dateStr} (EST)
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            id="download-report-btn"
            onClick={handleDownloadReport}
            className="bg-sky-600 hover:bg-sky-700 text-white font-bold px-4 py-1.5 rounded text-xs font-mono tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 shadow-sm"
          >
            📥 DOWNLOAD REPORT (.txt)
          </button>
        </div>
      </div>

      {/* DAILY METRICS BUBBLE */}
      <div className={`border rounded-xl p-5 shadow-md transition-colors duration-200 relative overflow-hidden ${
        theme === 'dark' 
          ? 'bg-zinc-900 border-zinc-800/80 text-zinc-100' 
          : 'bg-white border-zinc-300 text-zinc-900'
      }`} id="daily-metrics-bubble">
        {/* Glow effect for Dark Theme */}
        {theme === 'dark' && (
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none -mr-16 -mt-16" />
        )}

        {/* Top Header Row of the Bubble */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b pb-3 mb-4 transition-colors duration-200 border-zinc-800/60 dark:border-zinc-850">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest">
                Daily Performance
              </h2>
              <p className="text-[10px] font-mono text-zinc-500 uppercase">
                Active Cycle (20:00 EST Reset)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleManualDailyReset}
              className={`px-2 py-1 rounded text-[10px] font-mono font-bold tracking-wider transition-all cursor-pointer border shadow-sm ${
                theme === 'dark'
                  ? 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-800 hover:border-zinc-700'
                  : 'bg-zinc-100 border-zinc-300 text-zinc-700 hover:text-zinc-950 hover:bg-zinc-200 hover:border-zinc-400'
              }`}
            >
              MANUAL RESET
            </button>

            <div className={`flex items-center gap-2 border px-3 py-1 rounded-lg font-mono text-xs shadow-inner transition-colors ${
              theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-300' : 'bg-zinc-50 border-zinc-200 text-zinc-700'
            }`}>
              <span className="text-zinc-500 font-bold uppercase tracking-wider text-[10px]">RESETS IN:</span>
              <span className="text-amber-500 font-bold tracking-widest font-mono text-sm">
                {formatCountdown(timeRemainingMs)}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Metric Boxes Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {/* Daily Total Trades */}
          <div className={`border rounded-lg p-3 text-center transition-colors ${
            theme === 'dark' ? 'bg-zinc-950/60 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Daily Trades</div>
            <div className={`text-xl font-mono font-bold mt-1 transition-colors ${
              theme === 'dark' ? 'text-zinc-100' : 'text-zinc-900'
            }`}>
              {dailyMetrics.total}
            </div>
          </div>

          {/* Daily Wins */}
          <div className={`border rounded-lg p-3 text-center transition-colors ${
            theme === 'dark' ? 'bg-zinc-950/60 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Daily Wins</div>
            <div className="text-xl font-mono font-bold text-emerald-500 mt-1">
              {dailyMetrics.wins}
            </div>
          </div>

          {/* Daily Losses */}
          <div className={`border rounded-lg p-3 text-center transition-colors ${
            theme === 'dark' ? 'bg-zinc-950/60 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Daily Losses</div>
            <div className="text-xl font-mono font-bold text-rose-500 mt-1">
              {dailyMetrics.losses}
            </div>
          </div>

          {/* Daily Win Rate */}
          <div className={`border rounded-lg p-3 text-center transition-colors ${
            theme === 'dark' ? 'bg-zinc-950/60 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Daily Win Rate</div>
            <div className="text-xl font-mono font-bold text-sky-500 mt-1">
              {dailyMetrics.winRate}%
            </div>
          </div>

          {/* Daily Partials */}
          <div className={`border rounded-lg p-3 text-center col-span-2 sm:col-span-1 transition-colors ${
            theme === 'dark' ? 'bg-zinc-950/60 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Daily Partials</div>
            <div className="text-xl font-mono font-bold text-amber-500 mt-1">
              {dailyMetrics.partials}
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1 - WEEKLY METRICS */}
      <div className={`border rounded-xl p-5 shadow-sm space-y-4 transition-colors duration-200 ${
        theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-300'
      }`}>
        <h2 className={`text-xs uppercase tracking-widest font-mono font-bold border-b pb-2 transition-colors duration-200 ${
          theme === 'dark' ? 'text-zinc-400 border-zinc-800' : 'text-zinc-500 border-zinc-200'
        }`}>
          // SECTION 1 — WEEKLY METRICS
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3" id="metric-cards">
          {/* Total Trades */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Total Trades</div>
            <div className={`text-2xl font-mono font-bold mt-1 transition-colors duration-200 ${
              theme === 'dark' ? 'text-zinc-100' : 'text-zinc-900'
            }`}>
              {selectedWeekMetrics.totalTrades}
            </div>
          </div>

          {/* Wins */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Wins (Terminus)</div>
            <div className="text-2xl font-mono font-bold text-emerald-600 mt-1">
              {selectedWeekMetrics.wins}
            </div>
          </div>

          {/* Losses */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Losses (Void)</div>
            <div className="text-2xl font-mono font-bold text-rose-600 mt-1">
              {selectedWeekMetrics.losses}
            </div>
          </div>

          {/* Win Rate */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Win Rate</div>
            <div className="text-2xl font-mono font-bold text-sky-600 mt-1">
              {winRatePercentage}%
            </div>
          </div>

          {/* Partials */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Partials</div>
            <div className="text-2xl font-mono font-bold text-amber-600 mt-1">
              {selectedWeekMetrics.partials}
            </div>
          </div>

          {/* Avg Time to Partial */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Avg Partial Time</div>
            <div className={`text-xs md:text-sm font-mono font-bold mt-2 truncate transition-colors duration-200 ${
              theme === 'dark' ? 'text-zinc-250' : 'text-zinc-800'
            }`}>
              {formatDuration(selectedWeekMetrics.avgTimeToPartialMs)}
            </div>
          </div>

          {/* Avg Time to Terminus */}
          <div className={`border rounded-lg p-3 text-center shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
          }`}>
            <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">Avg Terminus Time</div>
            <div className={`text-xs md:text-sm font-mono font-bold mt-2 truncate transition-colors duration-200 ${
              theme === 'dark' ? 'text-zinc-250' : 'text-zinc-800'
            }`}>
              {formatDuration(selectedWeekMetrics.avgTimeToTerminusMs)}
            </div>
          </div>
        </div>
      </div>

      {/* Breakdown Subgrids combined inside our single scrolled view */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trades per Day & Session Breakdown */}
        <div className="lg:col-span-5 space-y-6">
          {/* Trades per day bar */}
          <div className={`border p-5 rounded-xl shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-300'
          }`}>
            <h3 className="text-[11px] uppercase tracking-wider text-zinc-500 font-mono font-bold mb-3">
              Daily Activity Frequency
            </h3>
            <div className="space-y-2">
              {(Object.entries(selectedWeekMetrics.tradesPerDay) as Array<[string, number]>).map(([day, count]) => {
                const maxCount = Math.max(...(Object.values(selectedWeekMetrics.tradesPerDay) as number[]), 1);
                const percentage = (count / maxCount) * 100;

                return (
                  <div key={day} className="flex items-center text-xs font-mono">
                    <span className="w-10 text-zinc-500 font-semibold">{day}</span>
                    <div className={`flex-1 h-2.5 rounded overflow-hidden mx-3 transition-colors duration-200 ${
                      theme === 'dark' ? 'bg-zinc-950' : 'bg-zinc-100'
                    }`}>
                      <div
                        className="bg-indigo-600 h-full rounded"
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                    <span className={`w-6 text-right font-bold transition-colors duration-200 ${
                      theme === 'dark' ? 'text-zinc-200' : 'text-zinc-800'
                    }`}>{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Session Breakdown */}
          <div className={`border p-5 rounded-xl shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-300'
          }`}>
            <h3 className="text-[11px] uppercase tracking-wider text-zinc-500 font-mono font-bold mb-3">
              Trading Session Distribution
            </h3>
            <div className="grid grid-cols-2 gap-4">
              <div className={`border p-3 rounded-lg shadow-sm transition-colors duration-200 ${
                theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
              }`}>
                <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">NY AM Session</div>
                <div className="text-2xl font-mono font-bold text-sky-600 mt-1">
                  {selectedWeekMetrics.sessionBreakdown['NY AM']}
                </div>
                <div className="text-[9px] font-mono text-zinc-450 mt-0.5">
                  {selectedWeekMetrics.totalTrades > 0
                    ? Math.round((selectedWeekMetrics.sessionBreakdown['NY AM'] / selectedWeekMetrics.totalTrades) * 100)
                    : 0}
                  % of total
                </div>
              </div>

              <div className={`border p-3 rounded-lg shadow-sm transition-colors duration-200 ${
                theme === 'dark' ? 'bg-zinc-950 border-zinc-800/60' : 'bg-zinc-50 border-zinc-200'
              }`}>
                <div className="text-[10px] font-mono text-zinc-500 uppercase font-bold">NY PM Session</div>
                <div className="text-2xl font-mono font-bold text-indigo-600 mt-1">
                  {selectedWeekMetrics.sessionBreakdown['NY PM']}
                </div>
                <div className="text-[9px] font-mono text-zinc-450 mt-0.5">
                  {selectedWeekMetrics.totalTrades > 0
                    ? Math.round((selectedWeekMetrics.sessionBreakdown['NY PM'] / selectedWeekMetrics.totalTrades) * 100)
                    : 0}
                  % of total
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Asset Distribution */}
        <div className={`border p-5 rounded-xl shadow-sm flex flex-col transition-colors duration-200 lg:col-span-7 ${
          theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-300'
        }`}>
          <h3 className="text-[11px] uppercase tracking-wider text-zinc-500 font-mono font-bold mb-3">
            Asset Distribution & Performance
          </h3>
          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left font-mono text-xs">
              <thead>
                <tr className={`border-b text-[10px] uppercase transition-colors duration-200 ${
                  theme === 'dark' ? 'border-zinc-800 text-zinc-500' : 'border-zinc-200 text-zinc-400'
                }`}>
                  <th className="pb-2">Asset</th>
                  <th className="pb-2 text-center">Total</th>
                  <th className="pb-2 text-center text-emerald-600">Wins</th>
                  <th className="pb-2 text-center text-rose-600">Losses</th>
                  <th className="pb-2 text-right text-sky-600">Win Rate</th>
                </tr>
              </thead>
              <tbody className={`divide-y transition-colors duration-200 ${
                theme === 'dark' ? 'divide-zinc-800' : 'divide-zinc-100'
              }`}>
                {(Object.entries(selectedWeekMetrics.assetDistribution) as Array<[AssetType, { total: number; wins: number; losses: number; winRate: number }]>)
                  .filter(([_, data]) => data.total > 0)
                  .map(([asset, data]) => (
                    <tr key={asset} className={theme === 'dark' ? 'hover:bg-zinc-950' : 'hover:bg-zinc-50'}>
                      <td className={`py-2.5 font-bold transition-colors duration-200 ${
                        theme === 'dark' ? 'text-zinc-100' : 'text-zinc-900'
                      }`}>{asset}</td>
                      <td className={`py-2.5 text-center transition-colors duration-200 ${
                        theme === 'dark' ? 'text-zinc-450' : 'text-zinc-650'
                      }`}>{data.total}</td>
                      <td className="py-2.5 text-center text-emerald-600 font-semibold">{data.wins}</td>
                      <td className="py-2.5 text-center text-rose-600 font-semibold">{data.losses}</td>
                      <td className="py-2.5 text-right text-sky-600 font-bold">{data.winRate}%</td>
                    </tr>
                  ))}
                {(Object.values(selectedWeekMetrics.assetDistribution) as Array<{ total: number; wins: number; losses: number; winRate: number }>).every((d) => d.total === 0) && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-zinc-500 italic font-medium">
                      No asset data logged for this week start cycle
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* SECTION 2 — CHRONOLOGICAL TRADE LOG */}
      <div className={`border rounded-xl p-5 shadow-sm space-y-4 transition-colors duration-200 ${
        theme === 'dark' ? 'bg-zinc-900 border-zinc-800' : 'bg-white border-zinc-300'
      }`}>
        <h2 className={`text-xs uppercase tracking-widest font-mono font-bold border-b pb-2 transition-colors duration-200 ${
          theme === 'dark' ? 'text-zinc-400 border-zinc-800' : 'text-zinc-500 border-zinc-200'
        }`}>
          // SECTION 2 — CHRONOLOGICAL TRADE LOG
        </h2>

        <div className={`border rounded-lg overflow-hidden shadow-sm transition-colors duration-200 ${
          theme === 'dark' ? 'border-zinc-800' : 'border-zinc-200'
        }`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono text-xs" id="chronological-log">
              <thead>
                <tr className={`border-b text-[10px] uppercase transition-colors duration-200 ${
                  theme === 'dark' ? 'border-zinc-800 bg-zinc-950 text-zinc-500' : 'border-zinc-200 bg-zinc-50 text-zinc-400'
                }`}>
                  <th className="p-3 font-bold">Trade ID</th>
                  <th className="p-3 font-bold">Asset</th>
                  <th className="p-3 font-bold">Session</th>
                  <th className="p-3 font-bold">Timestamp (EST)</th>
                  <th className="p-3 text-center font-bold">Status</th>
                  <th className="p-3 text-center font-bold">R:R</th>
                  <th className="p-3 text-center font-bold">Time to Partial</th>
                  <th className="p-3 text-center font-bold">Time to Terminus</th>
                </tr>
              </thead>
              <tbody className={`divide-y transition-colors duration-200 ${
                theme === 'dark' ? 'divide-zinc-800/60' : 'divide-zinc-100'
              }`}>
                {filteredTrades.map((t) => (
                  <tr key={t.id} className={`transition-colors duration-150 ${
                    theme === 'dark' ? 'hover:bg-zinc-950' : 'hover:bg-zinc-50'
                  }`}>
                    <td className="p-3 text-zinc-500 font-semibold">{t.id}</td>
                    <td className={`p-3 font-bold transition-colors duration-200 ${
                      theme === 'dark' ? 'text-zinc-100' : 'text-zinc-900'
                    }`}>{t.asset}</td>
                    <td className={`p-3 font-medium transition-colors duration-200 ${
                      theme === 'dark' ? 'text-zinc-300' : 'text-zinc-700'
                    }`}>{t.session}</td>
                    <td className="p-3 text-zinc-500">{t.timestampStr.replace(' EST', '')}</td>
                    <td className="p-3 text-center">
                      <span
                        className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded border ${
                          t.status === 'TERMINUS'
                            ? theme === 'dark' ? 'bg-emerald-950/80 border-emerald-850 text-emerald-400' : 'bg-emerald-100 border-emerald-400 text-emerald-800'
                            : t.status === 'VOID'
                            ? theme === 'dark' ? 'bg-red-950/80 border-red-800 text-red-400' : 'bg-rose-100 border-rose-400 text-rose-800'
                            : t.status === 'PARTIAL'
                            ? theme === 'dark' ? 'bg-amber-950/80 border-amber-800 text-amber-450' : 'bg-amber-100 border-amber-400 text-amber-800'
                            : theme === 'dark' ? 'bg-zinc-900 border-zinc-800 text-zinc-400' : 'bg-zinc-100 border-zinc-300 text-zinc-600'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className={`p-3 text-center font-bold transition-colors duration-200 ${
                      theme === 'dark' ? 'text-zinc-200' : 'text-zinc-800'
                    }`}>{t.riskReward}</td>
                    <td className="p-3 text-center text-zinc-500">
                      {formatDuration(t.timeToPartialMs)}
                    </td>
                    <td className="p-3 text-center text-zinc-500">
                      {formatDuration(t.timeToTerminusMs)}
                    </td>
                  </tr>
                ))}
                {filteredTrades.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-zinc-500 italic font-medium">
                      No transactions recorded for this cycle. Validate and commit capital to populate ledger.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
