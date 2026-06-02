/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type Suit = 'h' | 'd' | 's' | 'c'; // hearts, diamonds, spades, clubs

export interface Card {
  suit: Suit;
  rank: number; // 2 - 14 (14 is Ace)
}

export type HandType =
  | 'High Card'
  | 'One Pair'
  | 'Two Pair'
  | 'Three of a Kind'
  | 'Straight'
  | 'Flush'
  | 'Full House'
  | 'Four of a Kind'
  | 'Straight Flush'
  | 'Royal Flush';

export interface HandEvaluation {
  type: HandType;
  score: number; // For overall numeric comparison
  cards: Card[]; // The 5 cards that make up the hand
  label: string; // E.g., "Full House, Aces over Threes"
}

export interface Player {
  id: string;
  name: string;
  avatarId: string; // references specific avatar graphics
  balance: number;
  cards: Card[];
  isFolded: boolean;
  isAllIn: boolean;
  currentBet: number; // bet in current street
  totalBetThisHand: number; // total chips put in pot during this hand
  lastAction: string;
  isBot: boolean;
  isActive: boolean; // Is currently sitting at the table
  timeRemaining: number; // for timer bar, e.g. 0 to 100
  isLocal: boolean;
  hasVisibleCards: boolean;
}

export type GameStreet = 'PRE_FLOP' | 'FLOP' | 'TURN' | 'RIVER' | 'SHOWDOWN' | 'END_HAND';

export interface GameState {
  players: Player[];
  deck: Card[];
  communityCards: Card[];
  street: GameStreet;
  pot: number;
  currentBet: number; // high bet value on the current street
  activePlayerIndex: number; // whose turn it is
  dealerIndex: number; // who holds the dealer button
  smallBlind: number;
  bigBlind: number;
  winnerIds: string[];
  winningHands: Record<string, string>; // player id -> hand description
  handCount: number;
}

export function parseCardString(cardStr: string): Card {
  const rankStr = cardStr[0];
  const suitStr = cardStr[1].toLowerCase() as Suit;
  
  let rank: number;
  if (rankStr === 'T') rank = 10;
  else if (rankStr === 'J') rank = 11;
  else if (rankStr === 'Q') rank = 12;
  else if (rankStr === 'K') rank = 13;
  else if (rankStr === 'A') rank = 14;
  else rank = parseInt(rankStr, 10);

  return { suit: suitStr, rank };
}
