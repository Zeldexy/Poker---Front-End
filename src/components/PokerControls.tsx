/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Player, GameState } from '../types';
import { YourTurnMessage } from '../api';

interface PokerControlsProps {
  gameState: GameState;
  activePlayer: Player;
  onAction: (actionType: 'fold' | 'check' | 'call' | 'raise' | 'all in', amount: number) => void;
  yourTurnData: YourTurnMessage;
}

export const PokerControls: React.FC<PokerControlsProps> = ({
  gameState,
  activePlayer,
  onAction,
  yourTurnData,
}) => {
  const { call_amount, can_check, can_raise, min_raise, max_raise, can_all_in } = yourTurnData;

  const [betAmount, setBetAmount] = useState<number>(min_raise);
  const [showBetSlider, setShowBetSlider] = useState<boolean>(false);

  // Synchronize bet amount automatically when turn changes
  useEffect(() => {
    const defaultBet = Math.min(max_raise, Math.max(min_raise, gameState.bigBlind * 2));
    setBetAmount(defaultBet);
    setShowBetSlider(false);
  }, [min_raise, max_raise, gameState.bigBlind]);

  // Adjust bet slider amount
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBetAmount(Number(e.target.value));
  };

  // Quick Bet presets
  const applyPreset = (preset: 'min' | 'half' | 'pot' | 'all') => {
    let amt = min_raise;
    if (preset === 'min') {
      amt = min_raise;
    } else if (preset === 'half') {
      amt = Math.max(min_raise, Math.floor(gameState.pot * 0.5));
    } else if (preset === 'pot') {
      amt = Math.max(min_raise, gameState.pot);
    } else if (preset === 'all') {
      amt = max_raise;
    }
    setBetAmount(Math.min(max_raise, amt));
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-3">
      {/* Bet Sizing Preset Dashboard - animates elegantly into view if Bet/Raise is clicked */}
      {showBetSlider && can_raise && max_raise > 0 && (
        <div
          id="bet-sizing-panel"
          className="flex flex-col w-full md:w-5/6 bg-[#1a1d23]/95 border border-[#2d3748] rounded-xl p-3 shadow-2xl animate-fade-in text-white"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase">
              Bet / Raise Amount
            </span>
            <span className="font-mono font-bold text-[#fbbf24] text-base">
              {betAmount === max_raise ? 'ALL-IN' : betAmount.toLocaleString()} Chips
            </span>
          </div>

          <div className="flex items-center gap-4 mb-3">
            <button
              onClick={() => setBetAmount(prev => Math.max(min_raise, prev - gameState.bigBlind))}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-95 text-white flex items-center justify-center font-bold font-mono text-sm border border-slate-700"
            >
              -
            </button>

            <input
              type="range"
              min={min_raise}
              max={max_raise}
              step={Math.max(1, Math.floor(gameState.bigBlind / 2))}
              value={betAmount}
              onChange={handleSliderChange}
              className="flex-1 accent-[#fbbf24] h-2 bg-[#374151] rounded-lg appearance-none cursor-pointer"
            />

            <button
              onClick={() => setBetAmount(prev => Math.min(max_raise, prev + gameState.bigBlind))}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-95 text-white flex items-center justify-center font-bold font-mono text-sm border border-slate-700"
            >
              +
            </button>
          </div>

          {/* Presets Row */}
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => applyPreset('min')}
              className="py-1 px-2 text-xs bg-slate-900 hover:bg-slate-800 active:scale-95 text-slate-300 rounded border border-slate-700/60 transition"
            >
              Min ({min_raise})
            </button>
            <button
              onClick={() => applyPreset('half')}
              className="py-1 px-2 text-xs bg-slate-900 hover:bg-slate-800 active:scale-95 text-slate-300 rounded border border-slate-700/60 transition"
            >
              1/2 Pot
            </button>
            <button
              onClick={() => applyPreset('pot')}
              className="py-1 px-2 text-xs bg-slate-900 hover:bg-slate-800 active:scale-95 text-slate-300 rounded border border-slate-700/60 transition"
            >
              Pot ({gameState.pot})
            </button>
            <button
              onClick={() => applyPreset('all')}
              className="py-1 px-2 text-xs bg-rose-950/70 hover:bg-rose-900/80 active:scale-95 text-rose-200 rounded border border-rose-500/40 transition font-bold"
            >
              All-In
            </button>
          </div>
        </div>
      )}

      {/* Main Bezel Action Buttons Row - styling matching screenshot exactly */}
      <div
        id="action-bevel-bar"
        className="w-full flex justify-between items-center bg-[#1a1d23] border border-[#2d3748] rounded-2xl p-2 max-w-4xl shadow-xl backdrop-blur-md"
        style={{
          boxShadow: '0 8px 32px 0 rgba(0, 0, 0, 0.45)',
        }}
      >
        <div className="hidden md:flex flex-col items-start px-4 text-slate-400 font-sans text-xs">
          <span className="text-[10px] uppercase text-slate-500 tracking-wider">Stake Type</span>
          <span className="font-bold">No-Limit Hold'em</span>
        </div>

        <div className="flex flex-1 md:flex-none justify-center gap-3.5 mx-auto">
          {/* Fold button */}
          <button
            onClick={() => onAction('fold', 0)}
            className="flex-1 md:flex-none w-32 py-3 bg-gradient-to-b from-[#4b5563] to-[#374151] hover:from-[#5a6575] hover:to-[#4b5563] border border-[#4b5563]/40 rounded-xl font-sans font-extrabold text-white text-base shadow-lg tracking-wider active:scale-95 transition-all text-center select-none cursor-pointer"
            style={{
              boxShadow: '0 4px 6px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.15)',
              textShadow: '0 1.5px 1px rgba(0,0,0,0.8)',
            }}
          >
            Fold
          </button>

          {/* Check / Call button */}
          <button
            onClick={() => onAction(can_check ? 'check' : 'call', call_amount)}
            className="flex-1 md:flex-none w-36 py-3 bg-gradient-to-b from-[#2563eb] to-[#1e40af] hover:from-[#3b82f6] hover:to-[#2563eb] border border-[#2563eb]/40 rounded-xl font-sans font-extrabold text-white text-base shadow-lg tracking-wider active:scale-95 transition-all text-center select-none cursor-pointer"
            style={{
              boxShadow: '0 4px 6px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.15)',
              textShadow: '0 1.5px 1px rgba(0,0,0,0.8)',
            }}
          >
            {can_check ? 'Check' : `Call ${call_amount}`}
          </button>

          {/* Bet / Raise action item toggler */}
          {can_raise && max_raise > 0 && (
            <button
              onClick={() => {
                if (showBetSlider) {
                  if (betAmount === max_raise && can_all_in) {
                     onAction('all in', 0);
                  } else {
                     onAction('raise', betAmount);
                  }
                  setShowBetSlider(false);
                } else {
                  setShowBetSlider(true);
                }
              }}
              className="flex-1 md:flex-none w-32 py-3 bg-gradient-to-b from-[#059669] to-[#047857] hover:from-[#10b981] hover:to-[#059669] border border-[#059669]/40 rounded-xl font-sans font-extrabold text-white text-base shadow-lg tracking-wider active:scale-95 transition-all text-center select-none cursor-pointer"
              style={{
                boxShadow: '0 4px 6px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.15)',
                textShadow: '0 1.5px 1px rgba(0,0,0,0.8)',
              }}
            >
              {showBetSlider ? `Confirm ${betAmount}` : (gameState.currentBet > 0 ? 'Raise...' : 'Bet...')}
            </button>
          )}

          {/* All In Button Fallback if raise is not possible but all in is */}
          {!can_raise && can_all_in && (
            <button
              onClick={() => onAction('all in', 0)}
              className="flex-1 md:flex-none w-32 py-3 bg-gradient-to-b from-rose-700 to-rose-900 hover:from-rose-600 hover:to-rose-800 border border-rose-500/40 rounded-xl font-sans font-extrabold text-white text-base shadow-lg tracking-wider active:scale-95 transition-all text-center select-none cursor-pointer"
              style={{
                boxShadow: '0 4px 6px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.15)',
                textShadow: '0 1.5px 1px rgba(0,0,0,0.8)',
              }}
            >
              All In
            </button>
          )}
        </div>

        <div className="hidden md:flex flex-col items-end px-4 text-right text-slate-400 font-sans text-xs">
          <span className="text-[10px] uppercase text-slate-500 tracking-wider">Big Blind</span>
          <span className="font-bold text-[#fbbf24]">{gameState.bigBlind} Chips</span>
        </div>
      </div>
    </div>
  );
};
