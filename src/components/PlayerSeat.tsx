/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Player, Card } from '../types';
import { PlayerAvatar } from './PlayerAvatar';
import { evaluate7CardHand } from '../pokerEngine';

interface PlayerSeatProps {
  player: Player;
  seatIndex: number; // 0 to 7
  totalSeats: number;
  isActiveTurn: boolean;
  isDealer: boolean;
  communityCards: Card[];
  showCardsFaceUp: boolean; // True at showdown for remaining players
}

// Convert card suits to crisp, scalable vector symbols
export const SuitVector: React.FC<{ suit: string; className?: string }> = ({ suit, className = 'w-4 h-4' }) => {
  switch (suit) {
    case 'h': // Hearts
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-red-500`}>
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'd': // Diamonds
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-red-500`}>
          <path d="M12 2L2 12l10 10 10-10L12 2z" />
        </svg>
      );
    case 's': // Spades
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-slate-900`}>
          <path d="M12 2C9 6.5 5 9.5 5 12.5c0 3.5 3 5.5 7 5.5s7-2 7-5.5c0-3-4-6-7-10.5zm0 18c-1.5 0-3-.5-3-1h6c0 .5-1.5 1-3 1z" />
        </svg>
      );
    case 'c': // Clubs
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-slate-900`}>
          <path d="M12 8.5a3.5 3.5 0 003.5-3.5 3.5 3.5 0 00-6.13-2.3 3.5 3.5 0 00-6.12 2.3 3.5 3.5 0 003.5 3.5c-.5 0-1 .5-1 1a3.5 3.5 0 003.5 3.5 3.5 3.5 0 003.5-3.5c0-.5-.5-1-1-1zM12 18V14.5c.8 0 1.5-.7 1.5-1.5h-3c0 .8.7 1.5 1.5 1.5v3.5h-2v1.5h6v-1.5h-2z" />
        </svg>
      );
    default:
      return null;
  }
};

const formatRank = (rank: number): string => {
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  if (rank === 14) return 'A';
  return rank.toString();
};

interface Pip {
  x: number;
  y: number;
  rotate?: boolean;
  scale?: number;
}

const getPipsForRank = (rank: number): Pip[] => {
  switch (rank) {
    case 2:
      return [
        { x: 50, y: 15 },
        { x: 50, y: 85, rotate: true }
      ];
    case 3:
      return [
        { x: 50, y: 15 },
        { x: 50, y: 50 },
        { x: 50, y: 85, rotate: true }
      ];
    case 4:
      return [
        { x: 25, y: 15 },
        { x: 75, y: 15 },
        { x: 25, y: 85, rotate: true },
        { x: 75, y: 85, rotate: true }
      ];
    case 5:
      return [
        { x: 25, y: 15 },
        { x: 75, y: 15 },
        { x: 50, y: 50, scale: 1.15 },
        { x: 25, y: 85, rotate: true },
        { x: 75, y: 85, rotate: true }
      ];
    case 6:
      return [
        { x: 25, y: 15 },
        { x: 75, y: 15 },
        { x: 25, y: 50 },
        { x: 75, y: 50 },
        { x: 25, y: 85, rotate: true },
        { x: 75, y: 85, rotate: true }
      ];
    case 7:
      return [
        { x: 25, y: 15 },
        { x: 75, y: 15 },
        { x: 25, y: 50 },
        { x: 75, y: 50 },
        { x: 50, y: 32.5 },
        { x: 25, y: 85, rotate: true },
        { x: 75, y: 85, rotate: true }
      ];
    case 8:
      return [
        { x: 25, y: 15 },
        { x: 75, y: 15 },
        { x: 25, y: 50 },
        { x: 75, y: 50 },
        { x: 50, y: 32.5 },
        { x: 50, y: 67.5, rotate: true },
        { x: 25, y: 85, rotate: true },
        { x: 75, y: 85, rotate: true }
      ];
    case 9:
      return [
        { x: 25, y: 15, scale: 0.9 },
        { x: 75, y: 15, scale: 0.9 },
        { x: 25, y: 38, scale: 0.9 },
        { x: 75, y: 38, scale: 0.9 },
        { x: 50, y: 50, scale: 0.95 },
        { x: 25, y: 62, rotate: true, scale: 0.9 },
        { x: 75, y: 62, rotate: true, scale: 0.9 },
        { x: 25, y: 85, rotate: true, scale: 0.9 },
        { x: 75, y: 85, rotate: true, scale: 0.9 }
      ];
    case 10:
      return [
        { x: 25, y: 15, scale: 0.82 },
        { x: 75, y: 15, scale: 0.82 },
        { x: 50, y: 26.5, scale: 0.82 },
        { x: 25, y: 38, scale: 0.82 },
        { x: 75, y: 38, scale: 0.82 },
        { x: 25, y: 62, rotate: true, scale: 0.82 },
        { x: 75, y: 62, rotate: true, scale: 0.82 },
        { x: 50, y: 73.5, rotate: true, scale: 0.82 },
        { x: 25, y: 85, rotate: true, scale: 0.82 },
        { x: 75, y: 85, rotate: true, scale: 0.82 }
      ];
    case 14: // Ace
      return [
        { x: 50, y: 50, scale: 2.2 }
      ];
    default:
      return [];
  }
};

const CourtCardArt: React.FC<{ rank: number; suit: string }> = ({ rank, suit }) => {
  const isRed = suit === 'h' || suit === 'd';
  const colorClass = isRed ? 'text-red-600/90' : 'text-slate-800/95';
  const borderColor = isRed ? 'border-red-600/10 bg-red-50/5' : 'border-slate-800/10 bg-slate-50/5';

  let svgPath = '';

  if (rank === 11) { // Jack
    // Knight motif
    svgPath = "M12 2a5 5 0 00-5 5v1a4 4 0 003.5 3.96V19l-3 1.5v1.5h9v-1.5l-3-1.5v-7.04a4 4 0 003.5-3.96V7a5 5 0 00-5-5zm0 13l-1.5 2h3L12 15zm-2-8a2 2 0 114 0c0 .65-.3 1.2-.8 1.5H10.8c-.5-.3-.8-.85-.8-1.5z";
  } else if (rank === 12) { // Queen
    // Tiara/Crown motif
    svgPath = "M12 3l3 4.5 4.5-3-2 7.5H6.5l-2-7.5 4.5 3L12 3zm-6 16v1h12v-1H6zm6-1.5c.55 0 1-.45 1-1s-.45-1-1-1-1 .45-1 1 .45 1 1 1z";
  } else if (rank === 13) { // King
    // Rich King crown motif
    svgPath = "M5 8.5l4-3 3 5 3-5 4 3L17.5 15h-11L5 8.5zm1 8.5v1h12v-1H6z";
  }

  return (
    <div className={`absolute inset-y-[13%] inset-x-[18%] border ${borderColor} rounded overflow-hidden flex flex-col justify-between p-0.5 md:p-1`}>
      {/* Symmetrical double head court art */}
      <div className={`w-full flex-1 flex flex-col items-center justify-center opacity-90 ${colorClass}`}>
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-[85%] h-[85%] max-w-[28px] max-h-[28px]">
          <path d={svgPath} />
        </svg>
      </div>
      {/* Visual symmetric mirror line */}
      <div className="w-full border-t border-dashed border-amber-500/20 my-0.5"></div>
      <div className={`w-full flex-1 flex flex-col items-center justify-center scale-y-[-1] opacity-90 ${colorClass}`}>
        <svg viewBox="0 0 24 24" fill="currentColor" className="w-[85%] h-[85%] max-w-[28px] max-h-[28px]">
          <path d={svgPath} />
        </svg>
      </div>
    </div>
  );
};

export const PokerCard: React.FC<{ card: Card; isFaceUp: boolean; className?: string }> = ({ card, isFaceUp, className = '' }) => {
  if (!isFaceUp) {
    // Beautiful exact purple backing card visual pattern as in the attached image
    return (
      <div className={`aspect-[5/7] rounded shadow-md bg-indigo-700 border border-indigo-400 p-0.5 flex flex-col justify-between ${className}`} style={{ boxShadow: '1px 2px 4px rgba(0,0,0,0.4)' }}>
        <div className="w-full h-full rounded bg-indigo-900 border border-indigo-500 overflow-hidden flex flex-col items-center justify-center p-0.5" style={{ backgroundImage: 'radial-gradient(#312e81 30%, transparent 31%), radial-gradient(#4f46e5 30%, transparent 31%)', backgroundSize: '4px 4px', backgroundPosition: '0 0, 2px 2px' }}>
          {/* Accent diamond in center of card back */}
          <div className="w-2.5 h-2.5 bg-purple-500 border border-indigo-300 rounded-sm rotate-45 flex items-center justify-center">
            <div className="w-1 h-1 bg-white rotate-45" />
          </div>
        </div>
      </div>
    );
  }

  const isRed = card.suit === 'h' || card.suit === 'd';
  const suitColorClass = isRed ? 'text-red-500' : 'text-slate-900';
  const pips = getPipsForRank(card.rank);
  const isCourt = card.rank >= 11 && card.rank <= 13;

  return (
    <div
      name="poker-card-element"
      className={`relative aspect-[5/7] bg-white rounded border border-neutral-300 shadow-md flex flex-col select-none ${className}`}
      style={{ boxShadow: '1.5px 2.5px 5px rgba(0,0,0,0.3)' }}
    >
      {/* Top Left Corner Index */}
      <div className="absolute top-[4%] left-[4%] flex flex-col items-center leading-none p-0.5 z-10">
        <span className={`font-mono font-black text-[10px] min-[375px]:text-xs md:text-sm tracking-tighter ${suitColorClass}`}>
          {formatRank(card.rank)}
        </span>
        <SuitVector suit={card.suit} className="w-2 h-2 min-[375px]:w-2.5 min-[375px]:h-2.5 mt-0.5" />
      </div>

      {/* Middle Grid of Pips or Court Art */}
      {isCourt ? (
        <CourtCardArt rank={card.rank} suit={card.suit} />
      ) : (
        <div className="absolute inset-y-[13%] inset-x-[18%] pointer-events-none">
          {pips.map((pip, idx) => {
            const scale = pip.scale || 1.0;
            return (
              <div
                key={idx}
                className="absolute transform -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${pip.x}%`,
                  top: `${pip.y}%`,
                  transform: `translate(-50%, -50%) scale(${scale}) ${pip.rotate ? 'rotate(180deg)' : ''}`,
                }}
              >
                <SuitVector suit={card.suit} className="w-2 h-2 min-[375px]:w-2.5 min-[375px]:h-2.5 md:w-3.5 md:h-3.5" />
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Right Corner Index (Rotated) */}
      <div className="absolute bottom-[4%] right-[4%] rotate-180 flex flex-col items-center leading-none p-0.5 z-10">
        <span className={`font-mono font-black text-[10px] min-[375px]:text-xs md:text-sm tracking-tighter ${suitColorClass}`}>
          {formatRank(card.rank)}
        </span>
        <SuitVector suit={card.suit} className="w-2 h-2 min-[375px]:w-2.5 min-[375px]:h-2.5 mt-0.5" />
      </div>
    </div>
  );
};

export const PlayerSeat: React.FC<PlayerSeatProps> = ({
  player,
  seatIndex,
  totalSeats,
  isActiveTurn,
  isDealer,
  communityCards,
  showCardsFaceUp,
}) => {
  // Exact 2D absolute mapping coordinates matching a real 8-max elliptical table layout
  // percentages: { left: X%, top: Y% }
  const positionMap8: Record<number, { left: string; top: string; translate: string }> = {
    0: { left: '50%', top: '78%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Mega Bullets (Bottom Center)
    1: { left: '76%', top: '74%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Dazzling C... (Bottom Right)
    2: { left: '88%', top: '51%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Cool Express curly (Right Mid)
    3: { left: '86%', top: '27%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Joe R. (Right Upper)
    4: { left: '71%', top: '15%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Lefty C. (Top Right)
    5: { left: '29%', top: '15%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Lulu P. (Top Left)
    6: { left: '13%', top: '28%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Cash Bucks (Left Upper)
    7: { left: '11%', top: '53%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Texas Gravy (Left Lower)
  };

  // Resolve position cleanly based on seat mapping
  const currentPos = positionMap8[seatIndex] || positionMap8[0];

  // Evaluate pocket hand strength for helpful details and badges
  const handEval = React.useMemo(() => {
    if (player.isFolded || player.cards.length === 0) return null;
    return evaluate7CardHand(player.cards, communityCards);
  }, [player.cards, player.isFolded, communityCards]);

  const hasDealt = player.cards.length === 2 && !player.isFolded;

  return (
    <div
      className={`absolute select-none ${currentPos.left === '50%' ? 'z-30' : 'z-20'} scale-80 md:scale-85`}
      style={{
        left: currentPos.left,
        top: currentPos.top,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <div className="relative flex flex-col items-center">
        
        {/* Glow Active Circle around active player, exactly like the image countdown */}
        {isActiveTurn && (
          <div 
            className="absolute -inset-2 rounded-xl bg-amber-500/10 border-4 border border-amber-400/90 animate-pulse blur-[1px] pointer-events-none"
            style={{ boxShadow: '0 0 12px rgba(251,191,36,0.5)' }}
          />
        )}

        {/* Outer Box Structure matching image exactly: Name top, Photo middle, Balance bottom */}
        <div
          className={`flex flex-col w-24 border-2 bg-[#1a202c]/95 border-[#4a5568]/60 overflow-hidden shadow-2xl rounded
            ${player.isFolded ? 'opacity-40 brightness-75' : 'opacity-100'}
            ${isActiveTurn ? 'ring-2 ring-amber-400 font-bold' : ''}`}
        >
          {/* Player Name Banner */}
          <div className="bg-[#2d3748]/90 text-slate-200 text-[10px] font-sans font-semibold py-0.5 px-1 truncate text-center border-b border-[#4a5568]/40">
            {player.name}
          </div>

          {/* Player Avatar */}
          <PlayerAvatar
            avatarId={player.avatarId}
            isActiveTurn={isActiveTurn}
            className="w-full"
          />

          {/* Player Balance box */}
          <div className="bg-black/40 border-t border-[#4a5568]/30 text-center font-mono py-1">
            <span className="text-[#fbbf24] font-bold text-[11px]">
              {player.balance === 0 && player.isAllIn ? 'ALL-IN' : `$${player.balance.toLocaleString()}`}
            </span>
          </div>
        </div>

        {/* Pocket Cards layout Overlay */}
        {hasDealt && (
          <div
            className={`absolute flex -space-x-3.5 transition-all duration-300 z-40 ${
              player.isBot
                ? 'right-[-14px] top-[14px] rotate-[4deg]' // Bots pocket cards stacked on the right
                : 'left-1/2 -top-11 -translate-x-1/2 rotate-[2deg] scale-110' // Active player bottom front overlap fanned
            }`}
          >
            {player.cards.map((card, cidx) => {
              // We reveal bot cards: if developer explicitly activates showCardsFaceUp (Showdown phase) and bot has not folded
              const isFaceUp = !player.isBot || showCardsFaceUp;
              return (
                <PokerCard
                  key={cidx}
                  card={card}
                  isFaceUp={isFaceUp}
                  className="w-8 md:w-9 aspect-[5/7]"
                />
              );
            })}
          </div>
        )}

        {/* Dealer Button Layer */}
        {isDealer && (
          <div
            className="absolute bg-white text-slate-800 font-sans font-extrabold text-[10px] rounded-full w-5 h-5 border-2 border-slate-300 shadow-md flex items-center justify-center top-1 right-[-14px] select-none z-50 animate-bounce"
            style={{
              boxShadow: '1px 2px 4px rgba(0,0,0,0.4), inset 0 -2px 3px rgba(0,0,0,0.2)',
            }}
          >
            D
          </div>
        )}

        {/* Bottom Metallike Action/Time Ribbon */}
        {/* Displays status, timer index, or bet, mimicking the ribbon values in the attached graphic */}
        <div className="mt-1 relative flex flex-col items-center">
          {player.lastAction && (
            <div className="px-1 py-0.5 bg-indigo-950/90 border border-indigo-400/50 text-[8px] font-sans font-bold text-indigo-400 uppercase rounded tracking-wide shadow-md transform -translate-y-1 animate-pulse">
              {player.lastAction}
            </div>
          )}

          {/* Mini Copper/Gold Badge with countdown text/bet value */}
          {(player.currentBet > 0 || isActiveTurn || player.isFolded) && (
            <div
              className={`flex items-center justify-center min-w-[22px] h-4.5 px-1 rounded-full border border-yellow-500/40 text-[9px] font-semibold
                ${isActiveTurn ? 'bg-amber-800 text-amber-50 font-bold border-amber-400' : 'bg-[#181b24] text-amber-300'}`}
              style={{
                boxShadow: '0 2px 4px rgba(0,0,0,0.5), inset 0 1px 2px rgba(255,180,0,0.2)',
                backgroundImage: 'linear-gradient(135deg, rgba(217,119,6,0.15) 0%, rgba(120,53,4,0.1) 100%)',
              }}
            >
              {player.isFolded ? (
                <span className="text-[7.5px] text-gray-400">FOLD</span>
              ) : player.currentBet > 0 ? (
                `Bet: ${player.currentBet}`
              ) : (
                player.timeRemaining
              )}
            </div>
          )}
        </div>

        {/* Micro overlay showing helper hand description for human player */}
        {!player.isBot && hasDealt && handEval && (
          <div className="absolute -top-16 bg-emerald-950/95 border border-emerald-400/50 text-[9px] text-emerald-300 font-sans px-1.5 py-0.5 rounded shadow-lg pointer-events-none whitespace-nowrap z-50">
            {handEval.label}
          </div>
        )}

      </div>
    </div>
  );
};
