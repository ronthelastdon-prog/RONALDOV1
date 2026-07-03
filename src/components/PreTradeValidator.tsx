/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AssetType, SessionType, ChecklistState } from '../types';

interface PreTradeValidatorProps {
  onCommit: (
    asset: AssetType,
    session: SessionType,
    checklist: ChecklistState,
    riskReward: string
  ) => void;
  theme?: 'light' | 'dark';
}

const ASSET_OPTIONS: AssetType[] = [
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

const CHECKLIST_KEYS: Array<keyof ChecklistState> = [
  'M15 SWEEP',
  'M15 MSS',
  'M15 OB / FVG / CISD',
  'M5 FVG',
  'M5 OB',
  'M3 OB / CISD',
];

export function PreTradeValidator({ onCommit, theme }: PreTradeValidatorProps) {
  const [selectedAsset, setSelectedAsset] = useState<AssetType | ''>('');
  const [session, setSession] = useState<SessionType | ''>('');
  const [checklist, setChecklist] = useState<ChecklistState>({
    'M15 SWEEP': null,
    'M15 MSS': null,
    'M15 OB / FVG / CISD': null,
    'M5 FVG': null,
    'M5 OB': null,
    'M3 OB / CISD': null,
  });
  const [riskReward, setRiskReward] = useState<string>('1:3');
  const [showWarning, setShowWarning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');

  const handleChecklistItem = (key: keyof ChecklistState, val: boolean) => {
    setChecklist((prev) => ({
      ...prev,
      [key]: prev[key] === val ? null : val, // toggle off if clicked again
    }));
  };

  const isChecklistComplete = () => {
    return CHECKLIST_KEYS.every((key) => checklist[key] !== null);
  };

  const validateAndSubmit = (bypassChecklist: boolean = false) => {
    setErrorMsg('');

    if (!selectedAsset) {
      setErrorMsg('Asset selection is required before commit.');
      return;
    }
    if (!session) {
      setErrorMsg('Session selection is required before commit.');
      return;
    }
    if (!riskReward.trim()) {
      setErrorMsg('Risk:Reward input is required.');
      return;
    }

    if (!isChecklistComplete() && !bypassChecklist) {
      setShowWarning(true);
      return;
    }

    // Submit!
    onCommit(selectedAsset, session, checklist, riskReward);

    // Reset state for next trade
    setSelectedAsset('');
    setSession('');
    setChecklist({
      'M15 SWEEP': null,
      'M15 MSS': null,
      'M15 OB / FVG / CISD': null,
      'M5 FVG': null,
      'M5 OB': null,
      'M3 OB / CISD': null,
    });
    setRiskReward('1:3');
    setShowWarning(false);
  };

  return (
    <div className="flex flex-col h-full justify-between overflow-hidden" id="validator-panel">
      {/* Scroll-free dense form area */}
      <div className="space-y-0.5 flex-1 overflow-hidden pr-0.5">
        {/* Error banner */}
        {errorMsg && (
          <div className="border px-1.5 py-0.5 rounded text-[12.24px] font-mono flex items-center justify-between shadow-sm transition-colors bg-red-950/80 border-red-800 text-red-200">
            <span>⚠ {errorMsg}</span>
            <button onClick={() => setErrorMsg('')} className="font-bold ml-1 text-red-400 hover:text-red-200">×</button>
          </div>
        )}

        {/* 1. ASSET SELECTION */}
        <div>
          <label className="block text-[11.52px] md:text-[12.24px] uppercase tracking-wider font-mono font-bold mb-0.5 text-zinc-400">
            1. Asset Selection <span className="text-rose-500">*</span>
          </label>
          <select
            id="asset-dropdown"
            value={selectedAsset}
            onChange={(e) => setSelectedAsset(e.target.value as AssetType)}
            className="w-full border px-1 rounded font-mono text-[12.96px] h-[28px] focus:outline-none focus:ring-1 cursor-pointer shadow-sm transition-colors bg-zinc-900 border-zinc-700 text-zinc-100 focus:border-zinc-500 focus:ring-zinc-500"
          >
            <option value="" disabled className="text-zinc-500">-- Select Asset (Required) --</option>
            {ASSET_OPTIONS.map((asset) => (
              <option key={asset} value={asset} className="bg-zinc-900 text-zinc-100">
                {asset}
              </option>
            ))}
          </select>
        </div>

        {/* 2. SESSION SELECTION */}
        <div>
          <label className="block text-[11.52px] md:text-[12.24px] uppercase tracking-wider font-mono font-bold mb-0.5 text-zinc-400">
            2. Trading Session <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-2 gap-1" id="session-toggles">
            <button
              type="button"
              id="session-ny-am"
              onClick={() => setSession('NY AM')}
              className={`rounded text-[12.24px] font-bold font-mono border transition-all cursor-pointer h-[28px] flex items-center justify-center ${
                session === 'NY AM'
                  ? 'bg-sky-950/80 border-sky-500 text-sky-400 font-bold shadow-sm'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500'
              }`}
            >
              NY AM (09:30 - 12:00)
            </button>
            <button
              type="button"
              id="session-ny-pm"
              onClick={() => setSession('NY PM')}
              className={`rounded text-[12.24px] font-bold font-mono border transition-all cursor-pointer h-[28px] flex items-center justify-center ${
                session === 'NY PM'
                  ? 'bg-sky-950/80 border-sky-500 text-sky-400 font-bold shadow-sm'
                  : 'bg-zinc-900 border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:border-zinc-500'
              }`}
            >
              NY PM (13:30 - 16:00)
            </button>
          </div>
        </div>

        {/* 3. CHECKLIST */}
        <div>
          <div className="flex justify-between items-center mb-0.5">
            <label className="block text-[11.87px] md:text-[12.61px] uppercase tracking-wider font-mono font-bold text-zinc-400">
              3. Validation Checklist
            </label>
            <span className="text-[11.14px] font-mono text-zinc-400">
              {CHECKLIST_KEYS.filter((k) => checklist[k] !== null).length}/{CHECKLIST_KEYS.length} Answered
            </span>
          </div>

          <div className="flex flex-col gap-0.5" id="checklist-grid">
            {CHECKLIST_KEYS.map((key) => {
              const val = checklist[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between py-0.5 px-1 bg-zinc-900 border border-zinc-800/80 rounded shadow-sm transition-colors"
                >
                  <span className="text-[11.87px] md:text-[12.61px] font-mono font-medium truncate pr-1 text-zinc-300">
                    {key}
                  </span>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleChecklistItem(key, true)}
                      className={`w-[31px] h-[20px] text-[10.38px] font-bold font-mono rounded border transition-colors cursor-pointer flex items-center justify-center ${
                        val === true
                          ? 'bg-emerald-950/80 border-emerald-500 text-emerald-400 font-bold shadow-sm'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                      }`}
                    >
                      YES
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChecklistItem(key, false)}
                      className={`w-[31px] h-[20px] text-[10.38px] font-bold font-mono rounded border transition-colors cursor-pointer flex items-center justify-center ${
                        val === false
                          ? 'bg-rose-950/80 border-rose-500 text-rose-400 font-bold shadow-sm'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700'
                      }`}
                    >
                      NO
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. RISK:REWARD INPUT */}
        <div>
          <label className="block text-[11.52px] md:text-[12.24px] uppercase tracking-wider font-mono font-bold mb-0.5 text-zinc-400">
            4. Risk:Reward Ratio <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            id="rr-input"
            value={riskReward}
            onChange={(e) => setRiskReward(e.target.value)}
            placeholder="e.g. 1:3, 1:5"
            className="w-full border px-1.5 rounded font-mono text-[12.96px] h-[28px] focus:outline-none focus:ring-1 shadow-sm transition-colors bg-zinc-900 border-zinc-700 text-zinc-100 focus:border-zinc-500 focus:ring-zinc-500"
          />
        </div>
      </div>

      {/* Large Execution Button & Soft Warning Banner */}
      <div className="mt-1 pt-1 border-t transition-colors border-zinc-800 shrink-0">
        {showWarning ? (
          <div className="border p-1 rounded mb-1 font-mono text-[12.24px] shadow-sm transition-colors bg-amber-950/90 border-amber-800 text-amber-250">
            <p className="font-bold mb-0.5">⚠ CHECKLIST INCOMPLETE</p>
            <p className="mb-1 text-[10.8px] text-zinc-400">
              Unanswered validation criteria. Confirm compliance or bypass.
            </p>
            <div className="flex gap-1 justify-end">
              <button
                type="button"
                onClick={() => setShowWarning(false)}
                className="px-1 py-0.5 rounded border text-[10.8px] font-bold cursor-pointer bg-zinc-900 hover:bg-zinc-850 text-zinc-300 border-zinc-800"
              >
                GO BACK
              </button>
              <button
                type="button"
                onClick={() => validateAndSubmit(true)}
                className="px-1 py-0.5 rounded bg-amber-600 hover:bg-amber-750 text-white font-bold text-[10.8px] cursor-pointer"
              >
                BYPASS & COMMIT
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            id="commit-capital-btn"
            onClick={() => validateAndSubmit(false)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 rounded text-[13.68px] font-display tracking-wider uppercase transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-md"
          >
            COMMIT CAPITAL
          </button>
        )}
      </div>
    </div>
  );
}
