/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Player, Card } from '../types';
import { PlayerAvatar } from './PlayerAvatar';

interface PlayerSeatProps {
  player: Player;
  seatIndex: number; // 0 to 7
  totalSeats: number;
  isActiveTurn: boolean;
  isDealer: boolean;
  communityCards?: Card[];
  showCardsFaceUp: boolean; // True at showdown for remaining players
  winningCards?: Card[];
  isWinner?: boolean;
}

/// Convert card suits to crisp, scalable vector symbols with premium 3D-effect gradients
export const SuitVector: React.FC<{ suit: string; className?: string }> = ({ suit, className = 'w-4 h-4' }) => {
  switch (suit) {
    case 'h': // Hearts (Premium Ruby-to-Rose Gradient)
      return (
        <svg viewBox="0 0 24 24" className={`${className} block`} fill="url(#suit-heart-grad)">
          <defs>
            <linearGradient id="suit-heart-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F43F5E" />
              <stop offset="40%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
          </defs>
          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
        </svg>
      );
    case 'd': // Diamonds (Premium Coral-to-Crimson Gradient)
      return (
        <svg viewBox="0 0 24 24" className={`${className} block`} fill="url(#suit-diamond-grad)">
          <defs>
            <linearGradient id="suit-diamond-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="40%" stopColor="#E11D48" />
              <stop offset="100%" stopColor="#9F1239" />
            </linearGradient>
          </defs>
          <path d="M12 2L2 12l10 10 10-10L12 2z" />
        </svg>
      );
    case 's': // Spades (Premium Cool Slate-to-Midnight-Black Gradient)
      return (
        <svg viewBox="0 0 16 16" className={`${className} block`} fill="url(#suit-spade-grad)">
          <defs>
            <linearGradient id="suit-spade-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="55%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <path d="M7.184 11.246A3.5 3.5 0 0 1 1 9c0-1.602 1.14-2.633 2.66-4.008C4.986 3.792 6.602 2.33 8 0c1.398 2.33 3.014 3.792 4.34 4.992C13.86 6.367 15 7.398 15 9a3.5 3.5 0 0 1-6.184 2.246 19.92 19.92 0 0 0 1.582 2.907c.231.35-.02.847-.438.847H6.04c-.419 0-.67-.497-.438-.847a19.919 19.919 0 0 0 1.582-2.907z" />
        </svg>
      );
    case 'c': // Clubs (Premium Charcoal-to-Obsidian Gradient)
      return (
        <svg viewBox="0 0 20 24" className={`${className} block`} fill="url(#suit-club-grad)">
          <defs>
            <linearGradient id="suit-club-grad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#64748B" />
              <stop offset="55%" stopColor="#1E293B" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <path d="M5 5a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M0 13a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M10 13a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M6 24h8Q9 18 12 8H8Q11 18 6 24Z" />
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
    default:
      return [];
  }
};

// Ornate dual-tone graphics for Jacks, Queens, and Kings (Gradients match suit, no gold)
const CourtCardArt: React.FC<{ rank: number; suit: string }> = ({ rank, suit }) => {
  const isRed = suit === 'h' || suit === 'd';
  const suitColorClass = isRed ? 'text-rose-600' : 'text-slate-800';
  const borderColor = 'border-slate-200/80 bg-slate-500/[0.02]';
  const fillGrad = suit === 'h' ? 'url(#suit-heart-grad)' : suit === 'd' ? 'url(#suit-diamond-grad)' : suit === 's' ? 'url(#suit-spade-grad)' : 'url(#suit-club-grad)';

  let svgPath = '';

  if (rank === 11) { // Jack: Standard medieval/knightly shield
    svgPath = "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z";
  } else if (rank === 12) { // Queen: Classic jeweled tiara/queen crown
    svgPath = "M12 6.5L15.5 12L20.5 9L18.5 18H5.5L3.5 9L8.5 12L12 6.5z M12 5.5a0.8 0.8 0 1 1 0-1.6 0.8 0.8 0 0 1 0 1.6z M20.5 8a0.8 0.8 0 1 1 0-1.6 0.8 0.8 0 0 1 0 1.6z M3.5 8a0.8 0.8 0 1 1 0-1.6 0.8 0.8 0 0 1 0 1.6z";
  } else if (rank === 13) { // King: Traditional royal imperial crown
    svgPath = "M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z";
  }

  return (
    <div className={`absolute inset-y-[12%] inset-x-[16%] border ${borderColor} rounded flex flex-col justify-between p-0.5 md:p-1`}>
      {/* Symmetrical double head court art */}
      <div className="w-full flex-1 flex flex-col items-center justify-center relative">
        <SuitVector suit={suit} className="absolute w-[45%] h-[45%] opacity-[0.05] pointer-events-none inset-0 m-auto" />
        <svg viewBox="0 0 24 24" className="w-[85%] h-[85%] max-w-[28px] max-h-[28px] block filter drop-shadow-sm relative z-10">
          <path d={svgPath} fill={fillGrad} />
        </svg>
      </div>
      {/* Visual symmetric mirror line */}
      <div className="w-[90%] mx-auto border-t border-dashed border-slate-200 my-0.5"></div>
      <div className="w-full flex-1 flex flex-col items-center justify-center scale-y-[-1] relative">
        <SuitVector suit={suit} className="absolute w-[45%] h-[45%] opacity-[0.05] pointer-events-none inset-0 m-auto" />
        <svg viewBox="0 0 24 24" className="w-[85%] h-[85%] max-w-[28px] max-h-[28px] block filter drop-shadow-sm relative z-10">
          <path d={svgPath} fill={fillGrad} />
        </svg>
      </div>
    </div>
  );
};

/// Simple centerpiece layout for Ace cards - large centered suit icon with no outlines
const AceCenterArt: React.FC<{ suit: string }> = ({ suit }) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      <div className="w-6 h-6 md:w-7 h-7 flex items-center justify-center">
        <SuitVector suit={suit} className="w-full h-full block" />
      </div>
    </div>
  );
};

export const PokerCard: React.FC<{ card: Card; isFaceUp: boolean; className?: string; isWinningCard?: boolean }> = ({ card, isFaceUp, className = '', isWinningCard = false }) => {
  const isRed = card.suit === 'h' || card.suit === 'd';
  const suitColorClass = isRed ? 'text-rose-600' : 'text-slate-900';
  const pips = getPipsForRank(card.rank);
  const isCourt = card.rank >= 11 && card.rank <= 13;
  const isAce = card.rank === 14;

  return (
    <div
      name="poker-card-element"
      className={`relative aspect-[5/7] perspective-1000 select-none ${className} ${isWinningCard ? 'animate-gold-glow scale-105 z-30' : 'hover:-translate-y-1 hover:shadow-xl transition-all duration-300'
        }`}
      style={{
        transformStyle: 'preserve-3d',
      }}
    >
      {/* 3D Flipper Container */}
      <div
        className={`w-full h-full relative preserve-3d duration-500 transition-transform ${isFaceUp ? '' : 'rotate-y-180'
          }`}
      >
        {/* CARD FRONT FACE */}
        <div
          className={`absolute inset-0 w-full h-full rounded border bg-gradient-to-br from-white via-neutral-50 to-neutral-100 shadow-md flex flex-col backface-hidden ${isWinningCard ? 'border-amber-400' : 'border-neutral-200'
            }`}
          style={{
            transform: 'translateZ(1px)',
            boxShadow: isWinningCard
              ? 'none' /* Handled by glowing keyframes */
              : 'inset 0 1px 2.5px rgba(255,255,255,0.9), 1.5px 2.5px 5px rgba(0,0,0,0.25)',
          }}
        >
          {/* Satin/linen gloss overlay */}
          <div className="absolute inset-0 rounded bg-gradient-to-tr from-transparent via-white/5 to-white/12 pointer-events-none" />

          {/* Top Left Corner Index */}
          <div className="absolute top-[4%] left-[4%] md:top-[5%] md:left-[5%] flex flex-col items-center leading-none z-10">
            <span className={`font-sans font-black text-[11px] min-[375px]:text-xs md:text-sm tracking-tight ${suitColorClass}`}>
              {formatRank(card.rank)}
            </span>
            <SuitVector suit={card.suit} className="w-2 h-2 min-[375px]:w-2.5 min-[375px]:h-2.5 mt-0.5" />
          </div>

          {/* Center Art */}
          {isCourt ? (
            <CourtCardArt rank={card.rank} suit={card.suit} />
          ) : isAce ? (
            <AceCenterArt suit={card.suit} />
          ) : (
            <div className="absolute inset-y-[18%] inset-x-[23%] md:inset-y-[15%] md:inset-x-[21%] pointer-events-none">
              {pips.map((pip, idx) => {
                const isRed = card.suit === 'h' || card.suit === 'd';
                const isLowCard = card.rank >= 2 && card.rank <= 4;
                const lowCardScale = isLowCard ? (card.rank === 4 && isRed ? 1.15 : 1.35) : 1.0;
                const scale = (pip.scale || 1.0) * (isRed ? 1.2 : 1.0) * lowCardScale;
                return (
                  <div
                    key={idx}
                    className="absolute w-1.5 h-1.5 min-[375px]:w-2 min-[375px]:h-2 md:w-2.5 md:h-2.5 flex items-center justify-center"
                    style={{
                      left: `${pip.x}%`,
                      top: `${pip.y}%`,
                      transform: `translate(-50%, -50%) scale(${scale}) ${pip.rotate ? 'rotate(180deg)' : ''}`,
                    }}
                  >
                    <SuitVector suit={card.suit} className="w-full h-full block" />
                  </div>
                );
              })}
            </div>
          )}

          {/* Bottom Right Corner Index (Rotated) */}
          <div className="absolute bottom-[4%] right-[4%] md:bottom-[5%] md:right-[5%] rotate-180 flex flex-col items-center leading-none z-10">
            <span className={`font-sans font-black text-[11px] min-[375px]:text-xs md:text-sm tracking-tight ${suitColorClass}`}>
              {formatRank(card.rank)}
            </span>
            <SuitVector suit={card.suit} className="w-2 h-2 min-[375px]:w-2.5 min-[375px]:h-2.5 mt-0.5" />
          </div>
        </div>

        {/* CARD BACK FACE (Flipped) - Navy and Silver mandala backing (NO GOLD) */}
        <div
          className="absolute inset-0 w-full h-full rounded border border-slate-700 bg-[#0b0f19] p-0.5 flex flex-col backface-hidden"
          style={{
            transform: 'rotateY(180deg) translateZ(1px)',
            boxShadow: '1.5px 2.5px 5px rgba(0,0,0,0.3)',
          }}
        >
          {/* Silver foiled border margin */}
          <div className="w-full h-full rounded border border-slate-500/20 bg-gradient-to-br from-slate-900 via-indigo-950/70 to-slate-900 overflow-hidden flex flex-col items-center justify-center p-1 relative">
            {/* Subtle repeating grid background */}
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
                backgroundSize: '8px 8px',
              }}
            />

            {/* Corner silver diamond accents */}
            <div className="absolute top-1 left-1 w-1.5 h-1.5 border-t border-l border-slate-400/30 rounded-tl-sm" />
            <div className="absolute top-1 right-1 w-1.5 h-1.5 border-t border-r border-slate-400/30 rounded-tr-sm" />
            <div className="absolute bottom-1 left-1 w-1.5 h-1.5 border-b border-l border-slate-400/30 rounded-bl-sm" />
            <div className="absolute bottom-1 right-1 w-1.5 h-1.5 border-b border-r border-slate-400/30 rounded-br-sm" />

            {/* Ornate Silver Mandala in Center */}
            <svg viewBox="0 0 100 140" className="w-[85%] h-[85%] text-slate-400/25 shrink-0" fill="none" stroke="currentColor" strokeWidth="0.8">
              {/* Concentric rings */}
              <circle cx="50" cy="70" r="32" strokeDasharray="3 3" />
              <circle cx="50" cy="70" r="26" />
              <circle cx="50" cy="70" r="20" />
              <circle cx="50" cy="70" r="6" strokeWidth="0.5" />
              {/* Star / Rosette shapes */}
              <path d="M50 35 L50 105 M15 70 L85 70" strokeWidth="0.5" />
              <path d="M25 45 L75 95 M25 95 L75 45" strokeWidth="0.5" />
              <polygon points="50,42 54,70 50,98 46,70" strokeWidth="0.5" fill="currentColor" fillOpacity="0.03" />
              <polygon points="22,70 50,66 78,70 50,74" strokeWidth="0.5" fill="currentColor" fillOpacity="0.03" />
              {/* Central small diamond shape */}
              <polygon points="50,66 54,70 50,74 46,70" fill="currentColor" fillOpacity="0.1" />
            </svg>
          </div>
        </div>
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
  winningCards = [],
  isWinner = false,
}) => {
  // Exact 2D absolute mapping coordinates matching a real 8-max elliptical table layout
  // percentages: { left: X%, top: Y% }
  const positionMap8: Record<number, { left: string; top: string; translate: string }> = {
    0: { left: '50%', top: '82%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Bottom Center
    1: { left: '78%', top: '71%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Bottom Right
    2: { left: '89%', top: '48%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Right Mid
    3: { left: '78%', top: '24%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Top Right
    4: { left: '50%', top: '14%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Top Center
    5: { left: '22%', top: '24%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Top Left
    6: { left: '11%', top: '48%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Left Mid
    7: { left: '22%', top: '71%', translate: '-translate-x-1/2 -translate-y-1/2' }, // Bottom Left
  };

  // Resolve position cleanly based on seat mapping
  const currentPos = positionMap8[seatIndex] || positionMap8[0];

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

        {/* Glow Active Circle around active player */}
        {isActiveTurn && !isWinner && (
          <div
            className="absolute -inset-2 rounded-xl bg-amber-500/10 border-4 animate-gold-glow blur-[1px] pointer-events-none"
          />
        )}

        {/* Winner Gold Glow — more dramatic pulsing highlight */}
        {isWinner && (
          <div
            className="absolute -inset-3 rounded-xl border-4 animate-winner-seat pointer-events-none"
            style={{
              background: 'radial-gradient(ellipse at center, rgba(251, 191, 36, 0.15) 0%, transparent 70%)',
            }}
          />
        )}

        {/* BOT Badge */}
        {player.isBot && (
          <div className="absolute -top-5 bg-[#1e293b] text-slate-400 border border-slate-700 text-[8px] px-2 py-0.5 rounded font-mono font-bold uppercase tracking-widest shadow-sm z-50">
            BOT
          </div>
        )}

        {/* Outer Box Structure matching image exactly: Name top, Photo middle, Balance bottom */}
        <div
          className={`flex flex-col w-24 border-2 bg-[#1a202c]/95 overflow-hidden shadow-2xl rounded
            ${player.isFolded ? 'opacity-40 brightness-75' : 'opacity-100'}
            ${isWinner ? 'border-amber-400 ring-2 ring-amber-400/60 font-bold' : ''}
            ${isActiveTurn && !isWinner ? 'border-amber-400/40 ring-2 ring-amber-400 font-bold' : ''}
            ${!isActiveTurn && !isWinner ? 'border-[#4a5568]/60' : ''}`}
        >
          {/* Player Name Banner */}
          <div className="bg-[#2d3748]/90 text-slate-200 text-[10px] font-sans font-semibold py-0.5 px-1 truncate text-center border-b border-[#4a5568]/40">
            {player.name}
          </div>

          {/* Player Avatar */}
          <PlayerAvatar
            avatarId={player.avatarId}
            isActiveTurn={isActiveTurn || isWinner}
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
            className={`absolute flex -space-x-3 transition-all duration-300 z-40 ${
                seatIndex >= 4 && seatIndex <= 7
                  ? 'left-[98px] top-[24px]' // Left side: cards completely to the right of the seat box
                  : 'right-[98px] top-[24px]' // Right side: cards completely to the left of the seat box
              }`}
          >
            {player.cards.map((card, cidx) => {
              const isFaceUp = player.hasVisibleCards || showCardsFaceUp;
              // Highlight only the hole cards that are actually part of the winning
              // combination. If we couldn't resolve the combo (e.g. a fold-win where
              // cards stay hidden), fall back to glowing both of the winner's cards.
              const isWinning = winningCards.length > 0
                ? winningCards.some(wc => wc.suit === card.suit && wc.rank === card.rank)
                : isWinner;

              // Apply V-shape fanning rotation to the cards to look like they are hand-held
              const fanClass = cidx === 0
                ? 'rotate-[-8deg] origin-bottom-right'
                : 'rotate-[8deg] origin-bottom-left';

              return (
                <PokerCard
                  key={cidx}
                  card={card}
                  isFaceUp={isFaceUp}
                  isWinningCard={isWinning}
                  className={`w-12 md:w-14 aspect-[5/7] ${fanClass}`}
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

      </div>
    </div>
  );
};
