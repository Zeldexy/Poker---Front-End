/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// BASE URL for API requests. Set VITE_API_BASE_URL in production when the
// backend is hosted separately from the Vercel frontend.
const protocol = window.location.protocol;
const hostname = window.location.hostname;
const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
const localApiBaseUrl = `${protocol}//${hostname}:8000`;
const defaultApiBaseUrl =
  hostname === 'localhost' || hostname === '127.0.0.1'
    ? localApiBaseUrl
    : window.location.origin;

export const API_BASE_URL = (configuredApiBaseUrl || defaultApiBaseUrl).replace(/\/$/, '');

export interface LobbyMember {
  id: string;
  name: string;
  kind: 'human' | 'bot';
  is_host: boolean;
  pending: boolean;
}

export interface LobbySnapshot {
  type: 'lobby';
  game_id: string;
  code: string;
  status: 'lobby' | 'running' | 'over';
  starting_chips: number;
  small_blind: number;
  big_blind: number;
  can_start: boolean;
  members: LobbyMember[];
}

export interface PlayerView {
  seat: number;
  name: string;
  chips: number;
  current_bet: number;
  folded: boolean;
  is_human: boolean;
  all_in: boolean;
  is_button: boolean;
  is_small_blind: boolean;
  is_big_blind: boolean;
  hole_cards: string[] | null;
  hole_card_count: number;
}

export interface StateSnapshot {
  hand_number: number;
  button: number;
  small_blind_seat: number | null;
  big_blind_seat: number | null;
  small_blind: number;
  big_blind: number;
  pot: number;
  board: string[];
  players: PlayerView[];
}

export interface StateMessage {
  type: 'state' | 'hand_result';
  game_id: string;
  status: 'running' | 'over';
  hand_in_progress: boolean;
  your_seat: number | null;
  state: StateSnapshot;
}

export interface LogMessage {
  type: 'log';
  lines: string[];
}

export interface YourTurnMessage {
  type: 'your_turn';
  seat: number;
  name: string;
  call_amount: number;
  can_check: boolean;
  can_raise: boolean;
  min_raise: number;
  max_raise: number;
  can_all_in: boolean;
}

export interface GameOverMessage {
  type: 'game_over';
  winner: string | null;
}

export interface ErrorMessage {
  type: 'error';
  message: string;
}

export interface LeftMessage {
  type: 'left';
}

export type WsMessage = LobbySnapshot | StateMessage | LogMessage | YourTurnMessage | GameOverMessage | ErrorMessage | LeftMessage;

export interface TablePlayerStats {
  hands_played: number;
  hands_won: number;
  win_rate: number;       // Backend value (fraction or %); the UI recomputes for safety
  total_winnings: number;
  folds: number;
  calls: number;
  raises: number;
  checks: number;
  bets: number;
  small_blinds: number;
  big_blinds: number;
}

export interface TableStatsResponse {
  game_id: string;
  players: Record<string, TablePlayerStats>;
}

export interface JoinResponse {
  game_id: string;
  code: string;
  token: string;
  member_id: string;
  is_host: boolean;
  pending?: boolean;
  lobby: LobbySnapshot;
}

// REST API calls
export const api = {
  createTable: async (host_name: string, starting_chips = 10000, small_blind = 50, big_blind = 100): Promise<JoinResponse> => {
    const res = await fetch(`${API_BASE_URL}/api/tables`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_name, starting_chips, small_blind, big_blind }),
    });
    if (!res.ok) throw new Error('Failed to create table');
    return res.json();
  },

  joinTable: async (code: string, name: string): Promise<JoinResponse> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${code}/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name }),
    });
    if (!res.ok) {
      if (res.status === 400 || res.status === 404) {
        const error = await res.json();
        throw new Error(error.detail || 'Failed to join table');
      }
      throw new Error('Failed to join table');
    }
    return res.json();
  },

  addBot: async (game_id: string, host_token: string, name?: string): Promise<LobbySnapshot> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/bots`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_token, name }),
    });
    if (!res.ok) throw new Error('Failed to add bot');
    return res.json();
  },

  kickPlayer: async (game_id: string, host_token: string, member_id: string): Promise<LobbySnapshot> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/kick`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_token, member_id }),
    });
    if (!res.ok) throw new Error('Failed to kick player');
    return res.json();
  },

  setStartingChips: async (game_id: string, host_token: string, starting_chips: number): Promise<LobbySnapshot> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/starting-chips`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_token, starting_chips }),
    });
    if (!res.ok) throw new Error('Failed to set starting chips');
    return res.json();
  },

  startGame: async (game_id: string, host_token: string): Promise<{ ok: boolean; status: string }> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_token }),
    });
    if (!res.ok) throw new Error('Failed to start game');
    return res.json();
  },

  dealHand: async (game_id: string, host_token: string): Promise<{ ok: boolean; status: string; hand_in_progress?: boolean }> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/hands`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host_token }),
    });
    if (!res.ok) throw new Error('Failed to deal hand');
    return res.json();
  },

  leaveTable: async (game_id: string, token: string): Promise<{ ok: boolean }> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/leave`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token }),
    });
    if (!res.ok) throw new Error('Failed to leave table');
    return res.json();
  },

  getTableStats: async (game_id: string): Promise<TableStatsResponse> => {
    const res = await fetch(`${API_BASE_URL}/api/tables/${game_id}/stats`);
    if (!res.ok) throw new Error('Failed to load table stats');
    return res.json();
  },
};
