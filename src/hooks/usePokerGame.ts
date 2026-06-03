/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import {
  API_BASE_URL,
  LobbySnapshot,
  StateSnapshot,
  YourTurnMessage,
  WsMessage,
} from '../api';

export interface HandWinner {
  name: string;             // Raw backend name (e.g. "Bot 1")
  handDescription: string;  // e.g. "One pair" ('' on a fold-win)
  seat: number | null;
}

export interface HandResultInfo {
  winnerName: string;       // Primary winner's raw name (winners[0]); kept for convenience
  handDescription: string;  // Primary winner's hand description
  winnerSeat: number | null;
  resultText: string;       // Full winning log line(s)
  winners: HandWinner[];    // All winners — length > 1 on a tie / split pot
}

interface UsePokerGameOptions {
  gameId: string | null;
  token: string | null;
}

export function usePokerGame({ gameId, token }: UsePokerGameOptions) {
  const [lobby, setLobby] = useState<LobbySnapshot | null>(null);
  const [gameState, setGameState] = useState<StateSnapshot | null>(null);
  const [yourSeat, setYourSeat] = useState<number | null>(null);
  const [yourTurn, setYourTurn] = useState<YourTurnMessage | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [winner, setWinner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [handResult, setHandResult] = useState<StateSnapshot | null>(null);
  const [handResultInfo, setHandResultInfo] = useState<HandResultInfo | null>(null);
  const [socketClosed, setSocketClosed] = useState<boolean>(false);

  const wsRef = useRef<WebSocket | null>(null);

  const clearTableState = useCallback(() => {
    setLobby(null);
    setGameState(null);
    setYourSeat(null);
    setYourTurn(null);
    setLogs([]);
    setWinner(null);
    setError(null);
    setHandResult(null);
    setHandResultInfo(null);
  }, []);

  useEffect(() => {
    clearTableState();
    setSocketClosed(false); // Reset socket closed state when game changes
    if (!gameId) return;

    let wsUrl = `${API_BASE_URL.replace(/^http/, 'ws')}/api/tables/${gameId}/ws`;
    if (token) {
      wsUrl += `?token=${encodeURIComponent(token)}`;
    }

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;
    let intentionalClose = false;

    ws.onmessage = (ev) => {
      try {
        const msg: WsMessage = JSON.parse(ev.data);
        console.log("WS MSG:", msg);

        switch (msg.type) {
          case 'lobby':
            setLobby(msg);
            // If the game moves back to lobby (rare in typical flow, but possible)
            if (msg.status === 'lobby') {
              setGameState(null);
              setHandResult(null);
              setWinner(null);
            }
            break;
          case 'state':
            setGameState(msg.state);
            setYourSeat(msg.your_seat);
            setYourTurn(null); // Clear turn when state updates, unless another your_turn comes
            setHandResult(null); // Clear showdown
            setHandResultInfo(null);
            break;
          case 'log':
            setLogs((prev) => [...prev, ...msg.lines]);
            break;
          case 'your_turn':
            setYourTurn(msg);
            break;
          case 'hand_result': {
            setHandResult(msg.state);
            setGameState(msg.state);
            // Parse winner info from the latest logs — the backend sends log lines
            // like "PlayerName wins $200 with One pair" right before the hand_result.
            // We scan logs (including any that arrived in the same batch) to find the winner.
            setLogs((prevLogs) => {
              const allLogs = [...prevLogs];

              // Match a winner line, tolerating the various wordings the backend
              // uses, e.g.:
              //   "Bot 1 wins 1200 chips from the pot with Two Pair!"
              //   "Player wins $200 with One pair"
              //   "Tie! Player_639, Bot 1, Bot 2 split the pot (300 chips) with One Pair."
              // Group 1 = name(s) (up to "wins"/"split"), group 2 = hand type.
              const withHandRe = /^(.+?)\s+(?:wins?|splits?|ties?|chops?)\b.*?\bwith\s+(.+?)[.!\s]*$/i;
              // Fold-win with no showdown hand, e.g. "Bot 1 wins the pot ($200)".
              const potOnlyRe = /^(.+?)\s+wins\b/i;
              // Strip a leading announcement prefix the backend prepends to ties,
              // e.g. "Tie! Player_639, Bot 1" -> "Player_639, Bot 1".
              const stripAnnounce = (s: string) =>
                s.replace(/^\s*(?:tie|split|chop|winner|showdown)\b[\s!:.,'-]*/i, '').trim();
              // A single line may list several tied players: "Alice and Bob" or "Alice, Bob".
              const splitNames = (s: string) =>
                stripAnnounce(s).split(/\s+and\s+|\s*,\s*/i).map(n => n.trim()).filter(Boolean);

              // Walk backward from the tail collecting the contiguous run of result
              // lines for this showdown (a tie may span several "wins" lines, or be
              // a single "Tie! A, B split ... with X" line). Stop at the first
              // non-result line after the block begins.
              const resultLines: string[] = [];
              let foundHandLine = false;
              const scanLimit = Math.max(0, allLogs.length - 25);
              for (let i = allLogs.length - 1; i >= scanLimit; i--) {
                const line = allLogs[i];
                if (withHandRe.test(line)) {
                  resultLines.unshift(line);
                  foundHandLine = true;
                  continue;
                }
                if (foundHandLine) break;
                // No showdown winners yet — accept a fold-win pot line as a fallback.
                if (potOnlyRe.test(line)) {
                  resultLines.unshift(line);
                  break;
                }
              }

              // Build the winners list from the result lines, preserving reading order.
              const winners: HandWinner[] = [];
              const addWinner = (name: string, handDescription: string) => {
                if (!name || winners.some(w => w.name === name)) return;
                const wp = msg.state.players.find(p => p.name === name);
                winners.push({ name, handDescription, seat: wp?.seat ?? null });
              };
              for (const line of resultLines) {
                const m = line.match(withHandRe);
                if (m) {
                  const handDesc = m[2].trim();
                  for (const name of splitNames(m[1])) addWinner(name, handDesc);
                } else {
                  const pm = line.match(potOnlyRe);
                  if (pm) addWinner(stripAnnounce(pm[1]), '');
                }
              }

              if (winners.length > 0) {
                setHandResultInfo({
                  winnerName: winners[0].name,
                  handDescription: winners[0].handDescription,
                  winnerSeat: winners[0].seat,
                  resultText: resultLines.join('\n'),
                  winners,
                });
              }
              return allLogs;
            });
            break;
          }
          case 'game_over':
            setWinner(msg.winner);
            break;
          case 'error':
            setError(msg.message);
            // Auto clear error after 3s
            setTimeout(() => setError(null), 3000);
            break;
          case 'left':
            setSocketClosed(true);
            break;
        }
      } catch (err) {
        console.error('Failed to parse WS message', err);
      }
    };

    ws.onclose = (ev) => {
      console.log('WS closed:', ev.code);
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (!intentionalClose) {
        setSocketClosed(true);
      }
    };

    return () => {
      intentionalClose = true;
      if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
        ws.close();
      }
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
    };
  }, [gameId, token, clearTableState]);

  const sendAction = useCallback((action: 'fold' | 'check' | 'call' | 'raise' | 'all in', amount: number = 0) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'action', action, amount }));
    }
  }, []);

  const leaveTable = useCallback((): boolean => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'leave' }));
      return true;
    }
    setSocketClosed(true);
    return false;
  }, []);

  return {
    lobby,
    gameState,
    yourSeat,
    yourTurn,
    logs,
    winner,
    error,
    handResult,
    handResultInfo,
    socketClosed,
    sendAction,
    leaveTable,
  };
}
