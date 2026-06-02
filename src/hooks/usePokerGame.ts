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
            break;
          case 'log':
            setLogs((prev) => [...prev, ...msg.lines]);
            break;
          case 'your_turn':
            setYourTurn(msg);
            break;
          case 'hand_result':
            setHandResult(msg.state);
            setGameState(msg.state);
            break;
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
    socketClosed,
    sendAction,
    leaveTable,
  };
}
