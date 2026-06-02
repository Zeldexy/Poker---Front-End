/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { GameState, Card } from '../types';
import { PlayerSeat, PokerCard } from './PlayerSeat';
import { ChipHeap } from './ChipHeap';
import { evaluate7CardHand } from '../pokerEngine';

interface PokerTableProps {
  gameState: GameState;
  onAction: (actionType: 'fold' | 'check' | 'call' | 'raise', amount: number) => void;
  showCardsFaceUp: boolean;
}

export const PokerTable: React.FC<PokerTableProps> = ({
  gameState,
  onAction,
  showCardsFaceUp,
}) => {
  const { players, communityCards, pot, activePlayerIndex, dealerIndex } = gameState;

  // Find all cards forming the winning hand(s) at showdown
  const winningCards = React.useMemo(() => {
    if ((gameState.street !== 'SHOWDOWN' && gameState.street !== 'END_HAND') || gameState.winnerIds.length === 0) return [];
    const cardsList: Card[] = [];
    gameState.winnerIds.forEach(wId => {
      const winner = gameState.players.find(p => p.id === wId);
      if (winner && winner.cards.length > 0 && communityCards.length >= 5) {
        const evalResult = evaluate7CardHand(winner.cards, communityCards);
        cardsList.push(...evalResult.cards);
      }
    });
    return cardsList;
  }, [gameState.street, gameState.winnerIds, gameState.players, communityCards]);

  return (
    <div className="relative w-full max-w-5xl aspect-[1.4] mx-auto py-4 select-none px-2 z-10">

      {/* Outer Table leather ring wrapper with physical border shadow and radial felt */}
      <div
        id="poker_table_rail"
        className="relative w-full h-full rounded-[100px] md:rounded-[150px] border-[18px] border-[#3d2b1f] overflow-hidden"
        style={{
          boxShadow: 'inset 0 0 100px rgba(0,0,0,0.6), 0 20px 50px rgba(0,0,0,0.8)',
          background: 'radial-gradient(circle, #1a472a 0%, #0f1115 100%)',
        }}
      >
        {/* Felt Texture Layer */}
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#ffffff 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        {/* Inner Felt Concentric Gold/Green Line Layer */}
        <div
          id="inner-felt-track"
          className="absolute inset-5 md:inset-7 rounded-[85px] md:rounded-[135px] border-2 border-emerald-400/10 pointer-events-none"
        />

        {/* Center community board and Pot chips heap */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10">

          {/* 5 Community cards slots - AT THE ABSOLUTE CENTER */}
          <div className="relative flex justify-center items-center gap-1.5 md:gap-2.5 z-20 pointer-events-auto">
            {[0, 1, 2, 3, 4].map((slotIdx) => {
              const card = communityCards[slotIdx];
              return (
                <div key={slotIdx} className="relative transition-transform hover:scale-105 duration-200">
                  {card ? (
                    <PokerCard
                      card={card}
                      isFaceUp={true}
                      isWinningCard={winningCards.some(wc => wc.suit === card.suit && wc.rank === card.rank)}
                      className="w-16 md:w-20 aspect-[5/7] shadow-xl animate-fade-in"
                    />
                  ) : (
                    // Beautiful custom dark-green mesh card slot outline placeholder
                    <div
                      className="w-16 md:w-20 aspect-[5/7] rounded border-2 border-dashed border-emerald-900/30 bg-emerald-950/20 flex items-center justify-center rgb shadow-inner"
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

          {/* Pot display board - absolutely positioned above the community cards in a horizontal layout */}
          <div className="absolute bottom-[calc(50%+30px)] md:bottom-[calc(50%+50px)] left-1/2 -translate-x-1/2 flex flex-row items-center gap-3 justify-center pointer-events-auto">
            {/* Scattered heaps of chips representing exact pot weight */}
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

          {/* Texas Holdem horizontal logo - absolutely positioned below the community cards */}
          <div className="absolute top-[calc(50%+50px)] md:top-[calc(50%+75px)] text-[8px] md:text-[10px] uppercase font-mono tracking-[0.25em] text-emerald-300/15 font-bold">
            -- TEXAS HOLD'EM --
          </div>

        </div>

        {/* Players Seats Layer */}
        {players.map((player) => {
          if (!player.isActive) return null;

          // Resolve seat positions relative to active count config
          // For active count < 8, we map indices to represent symmetric table placements
          const totalActiveCount = players.filter((p) => p.isActive).length;
          const activeIndexToSeatMap: Record<number, Record<number, number>> = {
            2: { 0: 0, 1: 4 }, // Heads-up: Bottom Center & Top Center
            3: { 0: 0, 1: 3, 2: 5 }, // 3 Players: Bottom Center, Top Right, Top Left
            4: { 0: 0, 1: 2, 2: 4, 3: 6 }, // 4 Players: Bottom Center, Right Mid, Top Center, Left Mid
            5: { 0: 0, 1: 1, 2: 3, 3: 5, 4: 7 }, // 5 Players: Bottom Center, Bottom Right, Top Right, Top Left, Bottom Left
            6: { 0: 0, 1: 1, 2: 3, 3: 4, 4: 5, 5: 7 }, // 6 Players: Bottom Center, Bottom Right, Top Right, Top Center, Top Left, Bottom Left
            7: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 5, 5: 6, 6: 7 }, // 7 Players: Bottom Center, Bottom Right, Right Mid, Top Right, Top Left, Left Mid, Bottom Left
            8: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7 }, // 8 Players: All seats
          };

          const activePlayers = players.filter((p) => p.isActive);
          const activeSeatIndex = activePlayers.findIndex((p) => p.id === player.id);
          const mappedSeatIndex = activeIndexToSeatMap[totalActiveCount]?.[activeSeatIndex] ?? activeSeatIndex;

          const isDealer = players[dealerIndex]?.id === player.id;
          const isRoundConcluded = gameState.street === 'SHOWDOWN' || gameState.street === 'END_HAND';
          const isTurn = !isRoundConcluded && players[activePlayerIndex]?.id === player.id;
          const isWinner = isRoundConcluded && gameState.winnerIds.includes(player.id);

          return (
            <PlayerSeat
              key={player.id}
              player={player}
              seatIndex={mappedSeatIndex}
              totalSeats={players.length}
              isActiveTurn={isTurn}
              isDealer={isDealer}
              communityCards={communityCards}
              showCardsFaceUp={showCardsFaceUp}
              winningCards={winningCards}
              isWinner={isWinner}
            />
          );
        })}

      </div>
    </div>
  );
};
