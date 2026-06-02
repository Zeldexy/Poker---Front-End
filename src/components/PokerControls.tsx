/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Player, GameState } from '../types';

interface PokerControlsProps {
  gameState: GameState;
  activePlayer: Player;
  onAction: (actionType: 'fold' | 'check' | 'call' | 'raise', amount: number) => void;
}

export const PokerControls: React.FC<PokerControlsProps> = ({
  gameState,
  activePlayer,
  onAction,
}) => {
  const currentBet = gameState.currentBet;
  const playerBet = activePlayer.currentBet;
  const toCall = currentBet - playerBet;
  const canCheck = toCall === 0;

  const minRaise = Math.max(gameState.bigBlind, currentBet * 2);
  const maxRaise = activePlayer.balance;

  const [betAmount, setBetAmount] = useState<number>(minRaise);
  const [showBetSlider, setShowBetSlider] = useState<boolean>(false);

  // Synchronize bet amount automatically when turn changes
  useEffect(() => {
    const defaultBet = Math.min(maxRaise, Math.max(minRaise, gameState.bigBlind * 2));
    setBetAmount(defaultBet);
    setShowBetSlider(false);
  }, [activePlayer.id, minRaise, maxRaise, gameState.bigBlind]);

  // Adjust bet slider amount
  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setBetAmount(Number(e.target.value));
  };

  // Quick Bet presets
  const applyPreset = (preset: 'min' | 'half' | 'pot' | 'all') => {
    let amt = minRaise;
    if (preset === 'min') {
      amt = minRaise;
    } else if (preset === 'half') {
      amt = Math.max(minRaise, Math.floor(gameState.pot * 0.5));
    } else if (preset === 'pot') {
      amt = Math.max(minRaise, gameState.pot);
    } else if (preset === 'all') {
      amt = maxRaise;
    }
    setBetAmount(Math.min(maxRaise, amt));
  };

  return (
    <div className="w-full max-w-4xl mx-auto flex flex-col items-center gap-3">
      {/* Bet Sizing Preset Dashboard - animates elegantly into view if Bet/Raise is clicked */}
      {showBetSlider && maxRaise > 0 && (
        <div
          id="bet-sizing-panel"
          className="flex flex-col w-full md:w-5/6 bg-[#1a1d23]/95 border border-[#2d3748] rounded-xl p-3 shadow-2xl animate-fade-in text-white"
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-slate-400 font-semibold tracking-wider uppercase">
              Bet / Raise Amount
            </span>
            <span className="font-mono font-bold text-[#fbbf24] text-base">
              {betAmount === maxRaise ? 'ALL-IN' : betAmount.toLocaleString()} Chips
            </span>
          </div>

          <div className="flex items-center gap-4 mb-3">
            <button
              onClick={() => setBetAmount(prev => Math.max(minRaise, prev - gameState.bigBlind))}
              className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 active:scale-95 text-white flex items-center justify-center font-bold font-mono text-sm border border-slate-700"
            >
              -
            </button>

            <input
              type="range"
              min={minRaise}
              max={maxRaise}
              step={Math.max(1, Math.floor(gameState.bigBlind / 2))}
              value={betAmount}
              onChange={handleSliderChange}
              className="flex-1 accent-[#fbbf24] h-2 bg-[#374151] rounded-lg appearance-none cursor-pointer"
            />

            <button
              onClick={() => setBetAmount(prev => Math.min(maxRaise, prev + gameState.bigBlind))}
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
              Min (Bet {minRaise})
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
        {/* Indented left status placeholder */}
        <div className="hidden md:flex flex-col items-start px-4 text-slate-400 font-sans text-xs">
          <span className="text-[10px] uppercase text-slate-500 tracking-wider">Stake Type</span>
          <span className="font-bold">No-Limit Hold'em</span>
        </div>

        {/* Buttons Group */}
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
            onClick={() => onAction(canCheck ? 'check' : 'call', toCall)}
            className="flex-1 md:flex-none w-36 py-3 bg-gradient-to-b from-[#2563eb] to-[#1e40af] hover:from-[#3b82f6] hover:to-[#2563eb] border border-[#2563eb]/40 rounded-xl font-sans font-extrabold text-white text-base shadow-lg tracking-wider active:scale-95 transition-all text-center select-none cursor-pointer"
            style={{
              boxShadow: '0 4px 6px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.15)',
              textShadow: '0 1.5px 1px rgba(0,0,0,0.8)',
            }}
          >
            {canCheck ? 'Check' : `Call ${toCall}`}
          </button>

          {/* Bet / Raise action item toggler */}
          {maxRaise > 0 && (
            <button
              onClick={() => {
                if (showBetSlider) {
                  onAction('raise', betAmount);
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
              {showBetSlider ? `Confirm ${betAmount}` : currentBet > 0 ? 'Raise...' : 'Bet...'}
            </button>
          )}
        </div>

        {/* Indented right status placeholder */}
        <div className="hidden md:flex flex-col items-end px-4 text-right text-slate-400 font-sans text-xs">
          <span className="text-[10px] uppercase text-slate-500 tracking-wider">Big Blind</span>
          <span className="font-bold text-[#fbbf24]">{gameState.bigBlind} Chips</span>
        </div>
      </div>
    </div>
  );
};
