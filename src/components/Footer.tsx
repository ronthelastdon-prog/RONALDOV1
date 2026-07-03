/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Trade } from '../types';
import { getNYDateTime } from '../utils';

interface FooterProps {
  trades: Trade[];
  theme?: 'light' | 'dark';
}

export function Footer({ trades, theme }: FooterProps) {
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const nyTime = getNYDateTime(currentDate);

  // Today's Trades (All trades created on today's NY calendar date)
  const todaysTradesCount = trades.filter((t) => {
    const tradeDatePart = t.timestampStr.split(' ')[0]; // YYYY-MM-DD
    return tradeDatePart === nyTime.dateStr;
  }).length;

  // Counts
  const activeCount = trades.filter((t) => t.status === 'OPEN' || t.status === 'PARTIAL').length;
  const closedCount = trades.filter((t) => t.status === 'TERMINUS' || t.status === 'VOID').length;

  return (
    <footer
      id="global-footer"
      className={`h-10 shrink-0 border-t text-[11px] font-mono px-4 md:px-6 flex items-center justify-between select-none transition-colors duration-200 ${
        theme === 'dark' ? 'bg-zinc-950 border-zinc-800 text-zinc-400' : 'bg-zinc-100 border-zinc-300 text-zinc-600'
      }`}
    >
      {/* Left: Trade stats */}
      <div className="flex items-center gap-4 md:gap-6" id="footer-stats">
        <div className="flex items-center gap-2">
          <span className="text-zinc-500">TODAY'S TRADES:</span>
          <span className={`font-bold font-mono px-1.5 py-0.5 rounded border shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'text-zinc-100 bg-zinc-900 border-zinc-800' : 'text-zinc-900 bg-white border-zinc-300'
          }`}>
            {todaysTradesCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-zinc-500">ACTIVE:</span>
          <span className={`font-bold font-mono px-1.5 py-0.5 rounded border shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'text-sky-400 bg-zinc-900 border-zinc-800' : 'text-sky-700 bg-white border-zinc-300'
          }`}>
            {activeCount}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-zinc-500">CLOSED:</span>
          <span className={`font-bold font-mono px-1.5 py-0.5 rounded border shadow-sm transition-colors duration-200 ${
            theme === 'dark' ? 'text-zinc-300 bg-zinc-900 border-zinc-800' : 'text-zinc-700 bg-white border-zinc-300'
          }`}>
            {closedCount}
          </span>
        </div>
      </div>

      {/* Right: Date & Time in EST */}
      <div className="flex items-center gap-3 md:gap-4" id="footer-clock">
        <div className={`flex items-center gap-1.5 transition-colors duration-200 ${
          theme === 'dark' ? 'text-zinc-300' : 'text-zinc-700'
        }`}>
          <span className="text-zinc-500">SYS DATE:</span>
          <span className="font-bold font-mono">{nyTime.dateStr}</span>
        </div>

        <div className={`h-3 w-px transition-colors duration-200 ${theme === 'dark' ? 'bg-zinc-850' : 'bg-zinc-300'}`}></div>

        <div className={`flex items-center gap-1.5 font-bold font-mono transition-colors duration-200 ${
          theme === 'dark' ? 'text-emerald-400' : 'text-emerald-600'
        }`}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
          <span>{nyTime.timeStr} EST</span>
        </div>
      </div>
    </footer>
  );
}
