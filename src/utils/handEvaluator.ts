/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Card } from '../types';

export interface BestHand {
  cards: Card[];    // The 5 cards that make up the best hand
  score: number[];  // Lexicographically comparable strength vector
  category: number; // 1 = high card … 9 = straight flush (score[0])
}

/** Generate every k-sized combination of indices for an array of length n. */
function indexCombinations(n: number, k: number): number[][] {
  const result: number[][] = [];
  const combo: number[] = [];
  const recurse = (start: number) => {
    if (combo.length === k) {
      result.push([...combo]);
      return;
    }
    for (let i = start; i < n; i++) {
      combo.push(i);
      recurse(i + 1);
      combo.pop();
    }
  };
  recurse(0);
  return result;
}

/**
 * Score exactly five cards. Returns a vector whose first element is the hand
 * category (1 = high card … 9 = straight flush) followed by tie-break ranks.
 * Two vectors can be compared element-by-element (higher wins).
 */
function evaluateFive(cards: Card[]): number[] {
  const ranks = cards.map((c) => c.rank).sort((a, b) => b - a);
  const isFlush = cards.every((c) => c.suit === cards[0].suit);

  // Straight detection (including the 5-4-3-2-A "wheel").
  const uniqueDesc = Array.from(new Set(ranks)).sort((a, b) => b - a);
  let straightHigh = 0;
  if (uniqueDesc.length === 5 && uniqueDesc[0] - uniqueDesc[4] === 4) {
    straightHigh = uniqueDesc[0];
  } else if (
    uniqueDesc.length === 5 &&
    uniqueDesc[0] === 14 &&
    uniqueDesc[1] === 5 &&
    uniqueDesc[4] === 2
  ) {
    straightHigh = 5; // Ace plays low
  }

  // Group by rank, ordered by (count desc, rank desc) so kickers fall out naturally.
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);
  const groups = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  const orderedRanks = groups.flatMap(([rank, count]) => Array(count).fill(rank));

  const topCount = groups[0][1];
  const secondCount = groups[1]?.[1] ?? 0;

  if (straightHigh && isFlush) return [9, straightHigh];
  if (topCount === 4) return [8, ...orderedRanks];
  if (topCount === 3 && secondCount === 2) return [7, ...orderedRanks];
  if (isFlush) return [6, ...ranks];
  if (straightHigh) return [5, straightHigh];
  if (topCount === 3) return [4, ...orderedRanks];
  if (topCount === 2 && secondCount === 2) return [3, ...orderedRanks];
  if (topCount === 2) return [2, ...orderedRanks];
  return [1, ...ranks];
}

/** Compare two score vectors. Returns > 0 if `a` is the stronger hand. */
function compareScores(a: number[], b: number[]): number {
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

/**
 * Find the best 5-card hand out of 5, 6 or 7 cards. Returns the winning five
 * cards (preserving their original suit/rank objects) plus the score vector,
 * or null if fewer than five cards are supplied.
 */
export function findBestHand(cards: Card[]): BestHand | null {
  if (cards.length < 5) return null;

  let best: BestHand | null = null;
  for (const combo of indexCombinations(cards.length, 5)) {
    const hand = combo.map((i) => cards[i]);
    const score = evaluateFive(hand);
    if (!best || compareScores(score, best.score) > 0) {
      best = { cards: hand, score, category: score[0] };
    }
  }
  return best;
}

/**
 * The subset of the winning five cards that actually defines the hand's rank —
 * the paired/tripled/quad cards for pairs, trips, quads, two pair and full
 * house, and all five cards for straights, flushes and high-card hands. This is
 * what we glow gold so kickers don't dilute the highlight.
 */
export function definingCards(best: BestHand): Card[] {
  // Straight (5), flush (6), straight flush (9): every card is integral.
  if (best.category === 5 || best.category === 6 || best.category === 9) {
    return best.cards;
  }
  const counts = new Map<number, number>();
  for (const c of best.cards) counts.set(c.rank, (counts.get(c.rank) ?? 0) + 1);
  const grouped = best.cards.filter((c) => (counts.get(c.rank) ?? 0) >= 2);
  // High card has no groupings — highlight the whole hand rather than nothing.
  return grouped.length > 0 ? grouped : best.cards;
}
