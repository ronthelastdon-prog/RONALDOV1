/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Trade, AssetType, WeeklyMetrics } from './types';

/**
 * Gets date parts and string representations in America/New_York timezone
 */
export function getNYDateTime(date: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const partMap = Object.fromEntries(parts.map((p) => [p.type, p.value]));

  const year = partMap.year;
  const month = partMap.month;
  const day = partMap.day;
  const hour = partMap.hour;
  const minute = partMap.minute;
  const second = partMap.second;

  return {
    dateStr: `${year}-${month}-${day}`,
    timeStr: `${hour}:${minute}:${second}`,
    dateTimeStr: `${year}-${month}-${day} ${hour}:${minute}:${second} EST`,
    year: parseInt(year, 10),
    month: parseInt(month, 10),
    day: parseInt(day, 10),
    hour: parseInt(hour, 10),
    minute: parseInt(minute, 10),
    second: parseInt(second, 10),
  };
}

/**
 * Iteratively converges onto a UTC timestamp that formats to the desired NY local date & time
 */
export function getNYDateAtTime(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number
): Date {
  // Initial guess in UTC
  const date = new Date(Date.UTC(year, month - 1, day, hour, minute, second));

  for (let attempt = 0; attempt < 5; attempt++) {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });

    const parts = formatter.formatToParts(date);
    const partMap = Object.fromEntries(parts.map((p) => [p.type, p.value]));

    const parsedUTC = Date.UTC(
      parseInt(partMap.year, 10),
      parseInt(partMap.month, 10) - 1,
      parseInt(partMap.day, 10),
      parseInt(partMap.hour, 10),
      parseInt(partMap.minute, 10),
      parseInt(partMap.second, 10)
    );

    const targetUTC = Date.UTC(year, month - 1, day, hour, minute, second);
    const diff = targetUTC - parsedUTC;
    if (diff === 0) {
      break;
    }
    date.setTime(date.getTime() + diff);
  }

  return date;
}

/**
 * Returns the start of the week (Sunday at 20:00:00 EST) containing the given date
 */
export function getNYWeekStart(date: Date): Date {
  const ny = getNYDateTime(date);
  
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    weekday: 'short',
  });
  const parts = formatter.formatToParts(date);
  const weekday = parts.find((p) => p.type === 'weekday')?.value || 'Mon';

  const daysMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const dayIndex = daysMap[weekday] ?? 1;

  // Find today's date at 20:00:00 EST in New York timezone
  const today8PM = getNYDateAtTime(ny.year, ny.month, ny.day, 20, 0, 0);

  let targetSundayDate: Date;
  if (dayIndex === 0) {
    // Today is Sunday
    if (date.getTime() >= today8PM.getTime()) {
      // It is Sunday 20:00 EST or later -> today 20:00 EST is the current week start
      targetSundayDate = today8PM;
    } else {
      // It is Sunday before 20:00 EST -> previous Sunday 20:00 EST (7 days ago) is the week start
      const prevSunday = new Date(today8PM.getTime() - 7 * 24 * 60 * 60 * 1000);
      const nyPrev = getNYDateTime(prevSunday);
      targetSundayDate = getNYDateAtTime(nyPrev.year, nyPrev.month, nyPrev.day, 20, 0, 0);
    }
  } else {
    // Today is Mon-Sat. The Sunday start of this week was `dayIndex` days ago.
    const thisSunday = new Date(today8PM.getTime() - dayIndex * 24 * 60 * 60 * 1000);
    const nySun = getNYDateTime(thisSunday);
    targetSundayDate = getNYDateAtTime(nySun.year, nySun.month, nySun.day, 20, 0, 0);
  }

  return targetSundayDate;
}

/**
 * Returns when the current daily trading cycle started (daily reset at 20:00 EST)
 */
export function getNYCurrentDailyCycleStart(now: Date = new Date()): Date {
  const ny = getNYDateTime(now);
  // Construct a Date object for today at 20:00:00 EST
  const today8PM = getNYDateAtTime(ny.year, ny.month, ny.day, 20, 0, 0);

  if (now.getTime() >= today8PM.getTime()) {
    return today8PM;
  } else {
    const yesterday = new Date(today8PM.getTime() - 24 * 60 * 60 * 1000);
    const nyYesterday = getNYDateTime(yesterday);
    return getNYDateAtTime(nyYesterday.year, nyYesterday.month, nyYesterday.day, 20, 0, 0);
  }
}

/**
 * Formats a millisecond duration into a clean standard format: "2m 15s" or "1h 4m" or "-"
 */
export function formatDuration(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || isNaN(ms)) return '-';
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  if (minutes < 60) {
    return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

/**
 * Groups and aggregates trades for a given week start
 */
export function calculateWeeklyMetrics(trades: Trade[], weekStartMs: number): WeeklyMetrics {
  const weekStart = new Date(weekStartMs);
  const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;

  // Filter trades for this week
  const weekTrades = trades.filter((t) => t.createdAt >= weekStartMs && t.createdAt < weekEndMs);

  const totalTrades = weekTrades.length;
  const wins = weekTrades.filter((t) => t.status === 'TERMINUS').length;
  const losses = weekTrades.filter((t) => t.status === 'VOID').length;
  const partials = weekTrades.filter((t) => t.status === 'PARTIAL' || (t.partialAt !== null)).length;

  // Calculate Average times
  const partialTradesWithTimes = weekTrades.filter((t) => t.timeToPartialMs !== null);
  const avgTimeToPartialMs =
    partialTradesWithTimes.length > 0
      ? Math.round(
          partialTradesWithTimes.reduce((acc, t) => acc + (t.timeToPartialMs || 0), 0) /
            partialTradesWithTimes.length
        )
      : null;

  const terminusTradesWithTimes = weekTrades.filter((t) => t.timeToTerminusMs !== null && t.status === 'TERMINUS');
  const avgTimeToTerminusMs =
    terminusTradesWithTimes.length > 0
      ? Math.round(
          terminusTradesWithTimes.reduce((acc, t) => acc + (t.timeToTerminusMs || 0), 0) /
            terminusTradesWithTimes.length
        )
      : null;

  // Trades per day (Mon-Sun in America/New_York)
  const tradesPerDay: Record<string, number> = {
    Mon: 0,
    Tue: 0,
    Wed: 0,
    Thu: 0,
    Fri: 0,
    Sat: 0,
    Sun: 0,
  };

  const daysMap = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  weekTrades.forEach((t) => {
    // Get the weekday in New York
    const dt = new Date(t.createdAt);
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      weekday: 'short',
    });
    const parts = formatter.formatToParts(dt);
    const dayName = parts.find((p) => p.type === 'weekday')?.value || 'Mon';
    if (dayName in tradesPerDay) {
      tradesPerDay[dayName]++;
    }
  });

  // Session Breakdown
  const sessionBreakdown = {
    'NY AM': weekTrades.filter((t) => t.session === 'NY AM').length,
    'NY PM': weekTrades.filter((t) => t.session === 'NY PM').length,
  };

  // Asset Distribution
  const assetDistribution: Record<AssetType, { total: number; wins: number; losses: number; winRate: number }> = {} as any;
  const assets: AssetType[] = [
    'v10-1s',
    'v10',
    'v15-1s',
    'v25-1s',
    'v25',
    'v30-1s',
    'v50-1s',
    'v50',
    'v75-1s',
    'v75',
    'v90-1s',
    'v100-1s',
    'v100',
  ];

  assets.forEach((asset) => {
    const assetTrades = weekTrades.filter((t) => t.asset === asset);
    const total = assetTrades.length;
    const aWins = assetTrades.filter((t) => t.status === 'TERMINUS').length;
    const aLosses = assetTrades.filter((t) => t.status === 'VOID').length;
    const winRate = total > 0 ? Math.round((aWins / total) * 100) : 0;
    assetDistribution[asset] = { total, wins: aWins, losses: aLosses, winRate };
  });

  return {
    totalTrades,
    wins,
    losses,
    partials,
    avgTimeToPartialMs,
    avgTimeToTerminusMs,
    tradesPerDay,
    sessionBreakdown,
    assetDistribution,
  };
}

/**
 * Generates the clean structured report text for export
 */
export function generateReportText(weekStartMs: number, trades: Trade[]): string {
  const metrics = calculateWeeklyMetrics(trades, weekStartMs);
  const weekStartDateStr = getNYDateTime(new Date(weekStartMs)).dateStr;

  const weekEndMs = weekStartMs + 7 * 24 * 60 * 60 * 1000;
  const weekTrades = trades
    .filter((t) => t.createdAt >= weekStartMs && t.createdAt < weekEndMs)
    .sort((a, b) => a.createdAt - b.createdAt); // chronological

  let txt = `1RONALDO WEEKLY REPORT (EST)
Week Starting: Monday ${weekStartDateStr} 00:00 EST

SUMMARY:
Total Trades: ${metrics.totalTrades}
Wins (Terminus): ${metrics.wins}
Losses (Void): ${metrics.losses}
Partial Trades: ${metrics.partials}
Avg Time to Partial: ${formatDuration(metrics.avgTimeToPartialMs)}
Avg Time to Terminus: ${formatDuration(metrics.avgTimeToTerminusMs)}

TRADES:
ID | Asset | Session | Time | Status | RR | TTP | TTT
`;

  weekTrades.forEach((t) => {
    const ttp = formatDuration(t.timeToPartialMs);
    const ttt = formatDuration(t.timeToTerminusMs);
    txt += `${t.id} | ${t.asset} | ${t.session} | ${t.timestampStr} | ${t.status} | ${t.riskReward} | ${ttp} | ${ttt}\n`;
  });

  return txt;
}

/**
 * Seeds sample trading history for display on load if storage is empty
 */
export function getSeedData(): Trade[] {
  return [];
}
