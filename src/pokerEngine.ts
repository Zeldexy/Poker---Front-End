/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Card, GameState, Player, HandEvaluation, HandType, Suit } from './types';

// Standard names and settings matching the attached image
export const PRESETS_PLAYERS = [
  { name: 'Mega Bullets', avatarId: 'active_player', isBot: false }, // Player Seat 0 (bottom-center overlay)
  { name: 'Dazzling C...', avatarId: 'dazzling_c', isBot: true }, // Seat 1
  { name: 'Cool Express', avatarId: 'cool_express_curly', isBot: true }, // Seat 2
  { name: 'Joe R.', avatarId: 'joe_r', isBot: true }, // Seat 3
  { name: 'Lefty C Bucks', avatarId: 'lefty_c', isBot: true }, // Seat 4
  { name: 'Lulu P.', avatarId: 'lulu_p', isBot: true }, // Seat 5
  { name: 'Cash Bucks', avatarId: 'cash_bucks', isBot: true }, // Seat 6
  { name: 'Texas Gravy', avatarId: 'texas_gravy', isBot: true }, // Seat 7
];

const SUITS: Suit[] = ['h', 'd', 's', 'c'];
const SUIT_LABELS: Record<Suit, string> = {
  h: 'Hearts',
  d: 'Diamonds',
  s: 'Spades',
  c: 'Clubs',
};

const RANK_LABELS: Record<number, string> = {
  2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven',
  8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace'
};

const RANK_PLURALS: Record<number, string> = {
  2: 'Twos', 3: 'Threes', 4: 'Fours', 5: 'Fives', 6: 'Sixes', 7: 'Sevens',
  8: 'Eights', 9: 'Nines', 10: 'Tens', 11: 'Jacks', 12: 'Queens', 13: 'Kings', 14: 'Aces'
};

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (let rank = 2; rank <= 14; rank++) {
      deck.push({ suit, rank });
    }
  }
  return deck;
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Gets combinations of k elements from an array
 */
function getCombinations<T>(array: T[], k: number): T[][] {
  const result: T[][] = [];
  function helper(start: number, combo: T[]) {
    if (combo.length === k) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i < array.length; i++) {
      combo.push(array[i]);
      helper(i + 1, combo);
      combo.pop();
    }
  }
  helper(0, []);
  return result;
}

/**
 * Evaluates a 5-card poker hand and returns its details and base-15 score.
 */
export function evaluate5CardHand(cards: Card[]): HandEvaluation {
  // Sort cards descending by rank
  const sorted = [...cards].sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map(c => c.rank);
  const suits = sorted.map(c => c.suit);

  const isFlush = suits.every(s => s === suits[0]);

  // Check straight
  let isStraight = false;
  let straightHigh = 0;

  // Regular straight
  const uniqueRanks = Array.from(new Set(ranks));
  if (uniqueRanks.length === 5 && ranks[0] - ranks[4] === 4) {
    isStraight = true;
    straightHigh = ranks[0];
  } else if (
    uniqueRanks.length === 5 &&
    ranks[0] === 14 &&
    ranks[1] === 5 &&
    ranks[2] === 4 &&
    ranks[3] === 3 &&
    ranks[4] === 2
  ) {
    // Ace-low straight (5-4-3-2-A)
    isStraight = true;
    straightHigh = 5;
  }

  // Count rank frequencies
  const freqMap: Record<number, number> = {};
  for (const r of ranks) {
    freqMap[r] = (freqMap[r] || 0) + 1;
  }

  const groups = Object.keys(freqMap)
    .map(Number)
    .map(r => ({ rank: r, count: freqMap[r] }))
    .sort((a, b) => b.count - a.count || b.rank - a.rank);

  let type: HandType = 'High Card';
  let categoryVal = 0;
  let label = '';
  const orderedRanks: number[] = [];

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      type = 'Royal Flush';
      categoryVal = 9;
      label = `Royal Flush of ${SUIT_LABELS[suits[0]]}`;
    } else {
      type = 'Straight Flush';
      categoryVal = 8;
      label = `Straight Flush, ${RANK_LABELS[straightHigh]} High`;
    }
    orderedRanks.push(straightHigh, 0, 0, 0, 0);
  } else if (groups[0].count === 4) {
    type = 'Four of a Kind';
    categoryVal = 7;
    label = `Four of a Kind, ${RANK_PLURALS[groups[0].rank]}`;
    orderedRanks.push(groups[0].rank, groups[1].rank, 0, 0, 0);
  } else if (groups[0].count === 3 && groups[1].count === 2) {
    type = 'Full House';
    categoryVal = 6;
    label = `Full House, ${RANK_PLURALS[groups[0].rank]} over ${RANK_PLURALS[groups[1].rank]}`;
    orderedRanks.push(groups[0].rank, groups[1].rank, 0, 0, 0);
  } else if (isFlush) {
    type = 'Flush';
    categoryVal = 5;
    label = `${SUIT_LABELS[suits[0]]} Flush, ${RANK_LABELS[ranks[0]]} High`;
    orderedRanks.push(...ranks);
  } else if (isStraight) {
    type = 'Straight';
    categoryVal = 4;
    label = `Straight, ${RANK_LABELS[straightHigh]} High`;
    orderedRanks.push(straightHigh, 0, 0, 0, 0);
  } else if (groups[0].count === 3) {
    type = 'Three of a Kind';
    categoryVal = 3;
    label = `Three of a Kind, ${RANK_PLURALS[groups[0].rank]}`;
    orderedRanks.push(groups[0].rank, groups[1].rank, groups[2].rank, 0, 0);
  } else if (groups[0].count === 2 && groups[1].count === 2) {
    type = 'Two Pair';
    categoryVal = 2;
    label = `Two Pair, ${RANK_PLURALS[groups[0].rank]} and ${RANK_PLURALS[groups[1].rank]}`;
    orderedRanks.push(groups[0].rank, groups[1].rank, groups[2].rank, 0, 0);
  } else if (groups[0].count === 2) {
    type = 'One Pair';
    categoryVal = 1;
    label = `One Pair of ${RANK_PLURALS[groups[0].rank]}`;
    orderedRanks.push(groups[0].rank, groups[1].rank, groups[2].rank, groups[3].rank, 0);
  } else {
    type = 'High Card';
    categoryVal = 0;
    label = `High Card, ${RANK_LABELS[ranks[0]]}`;
    orderedRanks.push(...ranks);
  }

  // Calculate high resolution base-15 score
  // score = category * 15^5 + r1 * 15^4 + r2 * 15^3 + r3 * 15^2 + r4 * 15^1 + r5 * 15^0
  let score = categoryVal;
  for (let i = 0; i < 5; i++) {
    const rVal = orderedRanks[i] || 0;
    score = score * 15 + rVal;
  }

  return {
    type,
    score,
    cards: sorted,
    label,
  };
}

/**
 * Finds the best 5-card hand out of up to 7 cards.
 */
export function evaluate7CardHand(holeCards: Card[], communityCards: Card[]): HandEvaluation {
  const allCards = [...holeCards, ...communityCards];
  if (allCards.length < 5) {
    // Return placeholder
    return {
      type: 'High Card',
      score: 0,
      cards: [],
      label: 'N/A',
    };
  }

  const combos = getCombinations(allCards, 5);
  let bestHand: HandEvaluation | null = null;

  for (const combo of combos) {
    const evalResult = evaluate5CardHand(combo);
    if (!bestHand || evalResult.score > bestHand.score) {
      bestHand = evalResult;
    }
  }

  return bestHand!;
}

/**
 * Decides a bot's action based on hand strength, investment, and game context.
 */
export function getBotAction(
  player: Player,
  gameState: GameState
): { action: 'fold' | 'check' | 'call' | 'raise'; amount: number } {
  const community = gameState.communityCards;
  const currentBet = gameState.currentBet;
  const toCall = currentBet - player.currentBet;

  // Simple hand strength rating:
  // Pre-flop rating is based on high cards, pocket pairs, or suited connectors
  let handStrength = 0.2; // default moderate strength
  if (community.length === 0) {
    const c1 = player.cards[0];
    const c2 = player.cards[1];
    if (c1 && c2) {
      const isPair = c1.rank === c2.rank;
      const isSuited = c1.suit === c2.suit;
      const highRank = Math.max(c1.rank, c2.rank);
      const isConnector = Math.abs(c1.rank - c2.rank) === 1;

      if (isPair) {
        handStrength = c1.rank >= 10 ? 0.9 : 0.6; // High pair = strong, low pair = decent
      } else {
        if (highRank >= 13) handStrength += 0.3; // K or A
        if (isSuited) handStrength += 0.15;
        if (isConnector) handStrength += 0.1;
      }
    }
  } else {
    // Post flop rating based on actual hand solver
    const evalRes = evaluate7CardHand(player.cards, community);
    const scoreMap: Record<HandType, number> = {
      'High Card': 0.1,
      'One Pair': 0.35,
      'Two Pair': 0.6,
      'Three of a Kind': 0.75,
      'Straight': 0.85,
      'Flush': 0.9,
      'Full House': 0.95,
      'Four of a Kind': 0.98,
      'Straight Flush': 0.99,
      'Royal Flush': 1.0,
    };
    handStrength = scoreMap[evalRes.type];
    // Add minor boost for higher cards in type
    handStrength += (evalRes.score % 15) / 15 * 0.05;
  }

  // AI decision helper depending on hand strength:
  const rand = Math.random();

  // If there is nothing to call
  if (toCall === 0) {
    if (handStrength > 0.7 && rand > 0.4) {
      // Very strong hand, bet!
      const minRaise = gameState.bigBlind * 2;
      const raiseAmt = Math.min(
        player.balance,
        Math.floor(gameState.pot * 0.5) + minRaise
      );
      return { action: 'raise', amount: Math.max(minRaise, raiseAmt) };
    }
    // Otherwise check
    return { action: 'check', amount: 0 };
  }

  // If there is a bet to call
  const oddsOfCalling = handStrength * 1.25; // scaling factor
  const betRatio = toCall / player.balance;

  if (oddsOfCalling > 0.75 && handStrength > 0.75 && rand > 0.5 && betRatio < 0.6) {
    // Very strong hand, reraise!
    const raiseAmt = toCall + Math.max(gameState.bigBlind * 2, Math.floor(gameState.pot * 0.4));
    const finalRaise = Math.min(player.balance, raiseAmt);
    return { action: 'raise', amount: finalRaise };
  }

  if (oddsOfCalling >= betRatio || handStrength > 0.45) {
    // Call
    const callAmt = Math.min(player.balance, toCall);
    return { action: 'call', amount: callAmt };
  }

  // Fold if weak and bet is too high
  return { action: 'fold', amount: 0 };
}
