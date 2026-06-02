/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GameState, Card } from '../types';
import { PlayerSeat, PokerCard } from './PlayerSeat';
import { ChipHeap } from './ChipHeap';

interface PokerTableProps {
  gameState: GameState;
  onAction: (actionType: 'fold' | 'check' | 'call' | 'raise' | 'all in', amount: number) => void;
  showCardsFaceUp: boolean;
}

export const PokerTable: React.FC<PokerTableProps> = ({
  gameState,
  onAction,
  showCardsFaceUp,
}) => {
  const { players, communityCards, pot, activePlayerIndex, dealerIndex } = gameState;

  // We no longer locally calculate the exact 5 winning cards out of 7.
  // Instead we just pass empty array for winningCards, and use isWinner on the seat.
  const winningCards: Card[] = [];

  return (
    <div className="relative w-full max-w-5xl aspect-[1.4] mx-auto py-4 select-none px-2 z-10">
      <div
        id="poker_table_rail"
        className="relative w-full h-full rounded-[100px] md:rounded-[150px] border-[18px] border-[#3d2b1f] overflow-hidden"
        style={{
          boxShadow: 'inset 0 0 100px rgba(0,0,0,0.6), 0 20px 50px rgba(0,0,0,0.8)',
          background: 'radial-gradient(circle, #1a472a 0%, #0f1115 100%)',
        }}
      >
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div
          id="inner-felt-track"
          className="absolute inset-5 md:inset-7 rounded-[85px] md:rounded-[135px] border-2 border-emerald-400/10 pointer-events-none"
        />

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">
          <div className="relative flex justify-center items-center gap-1.5 md:gap-2.5 z-20 pointer-events-auto">
            {[0, 1, 2, 3, 4].map((slotIdx) => {
              const card = communityCards[slotIdx];
              return (
                <div key={slotIdx} className="relative transition-transform hover:scale-105 duration-200">
                  {card ? (
                    <PokerCard
                      card={card}
                      isFaceUp={true}
                      className="w-16 md:w-20 aspect-[5/7] shadow-xl animate-fade-in"
                    />
                  ) : (
                    <div
                      className="w-16 md:w-20 aspect-[5/7] rounded border-2 border-dashed border-emerald-900/30 bg-emerald-950/20 flex items-center justify-center shadow-inner"
                      style={{
                        boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.4)',
                      }}
                    >
                      <div className="opacity-15">
                        <svg viewBox="0 0 24 24" className="w-5 h-5 text-emerald-300" fill="currentColor">
                          <polygon points="12,2 22,8.5 22,15.5 12,22 2,15.5 2,8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                        </svg>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="absolute bottom-[calc(50%+30px)] md:bottom-[calc(50%+50px)] left-1/2 -translate-x-1/2 flex flex-row items-center gap-3 justify-center pointer-events-auto">
            <ChipHeap amount={pot} />
            <div
              id="pot_banner_badge"
              className="bg-black/55 border border-[rgba(251,191,36,0.3)] px-5 py-1.5 rounded-full shadow-lg flex items-center gap-2"
            >
              <span className="text-[11px] text-[#fbbf24] uppercase tracking-widest font-mono font-bold">
                POT:
              </span>
              <span className="font-mono font-black text-[#fbbf24] text-sm md:text-lg tracking-wider">
                ${pot.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="absolute top-[calc(50%+50px)] md:top-[calc(50%+75px)] text-[8px] md:text-[10px] uppercase font-mono tracking-[0.25em] text-emerald-300/15 font-bold">
            -- TEXAS HOLD'EM --
          </div>
        </div>

        {players.map((player, activeSeatIndex) => {
          if (!player.isActive) return null;

          const totalActiveCount = players.length;
          
          // Rotate so that local player is at index 0 (Bottom Center)
          const localPlayerIndex = players.findIndex(p => p.isLocal);
          const offset = localPlayerIndex >= 0 ? localPlayerIndex : 0;
          const rotatedIndex = (activeSeatIndex - offset + totalActiveCount) % totalActiveCount;

          const activeIndexToSeatMap: Record<number, Record<number, number>> = {
            2: { 0: 0, 1: 4 },
            3: { 0: 0, 1: 3, 2: 5 },
            4: { 0: 0, 1: 2, 2: 4, 3: 6 },
            5: { 0: 0, 1: 1, 2: 3, 3: 5, 4: 7 },
            6: { 0: 0, 1: 1, 2: 3, 3: 4, 4: 5, 5: 7 },
            7: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 5, 5: 6, 6: 7 },
            8: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 },
          };

          const mappedSeatIndex = activeIndexToSeatMap[totalActiveCount]?.[rotatedIndex] ?? rotatedIndex;

          const isDealer = activeSeatIndex === dealerIndex;
          const isRoundConcluded = showCardsFaceUp;
          // In actual implementation, we might derive isWinner from logs, but we leave it false here since winner array isn't populated
          const isWinner = false; 
          const isTurn = !isRoundConcluded && activeSeatIndex === activePlayerIndex;

          return (
            <PlayerSeat
              key={player.id}
              player={player}
              seatIndex={mappedSeatIndex}
              totalSeats={players.length}
              isActiveTurn={isTurn}
              isDealer={isDealer}
              showCardsFaceUp={showCardsFaceUp}
              isWinner={isWinner}
            />
          );
        })}
      </div>
    </div>
  );
};
