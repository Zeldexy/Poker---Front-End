/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { PokerTable } from './components/PokerTable';
import { PokerControls } from './components/PokerControls';
import { Coins, Play, Users, Globe, X, Sliders, Copy, Link, LogOut } from 'lucide-react';
import { api } from './api';
import { usePokerGame } from './hooks/usePokerGame';
import { GameState, Player, parseCardString, Card } from './types';

// Simple deterministic hash for avatars
const avatars = ['lulu_p', 'lefty_c', 'joe_r', 'cool_express_curly', 'dazzling_c', 'texas_gravy', 'cash_bucks'];
const botAvatars = ['bot_1', 'bot_2', 'bot_3', 'bot_4'];
const botNamePrefixes = [
  "Jesus Christ",
  "Muhammad",
  "William Shakespeare",
  "Albert Einstein",
  "Isaac Newton",
  "Abraham Lincoln",
  "Julius Caesar",
  "Cleopatra",
  "Alexander the Great",
  "Charles Darwin",
  "Leonardo da Vinci",
  "Aristotle",
  "Plato",
  "Galileo Galilei",
  "Napoleon Bonaparte",
  "Queen Elizabeth II",
  "Winston Churchill",
  "Gandhi",
  "Nelson Mandela",
  "Martin Luther King Jr.",
  "George Washington",
  "Benjamin Franklin",
  "John F. Kennedy",
  "Barack Obama",
  "Mother Teresa",
  "Nikola Tesla",
  "Marie Curie",
  "Stephen Hawking",
  "Ludwig van Beethoven",
  "Wolfgang Amadeus Mozart",
  "Pablo Picasso",
  "Michelangelo",
  "Vincent van Gogh",
  "Elvis Presley",
  "Michael Jackson",
  "The Beatles",
  "Marilyn Monroe",
  "Walt Disney",
  "Charlie Chaplin",
  "Bruce Lee",
  "Muhammad Ali",
  "Pelé",
  "Michael Jordan",
  "Cristiano Ronaldo",
  "Lionel Messi",
  "Steve Jobs",
  "Bill Gates",
  "Elon Musk",
  "Buddha",
  "Moses",
];

function getAvatarId(name: string, isBot: boolean = false): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  if (isBot) {
    return botAvatars[Math.abs(hash) % botAvatars.length];
  }
  return avatars[Math.abs(hash) % avatars.length];
}

function getBotName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return botNamePrefixes[Math.abs(hash) % botNamePrefixes.length];
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<'landing' | 'matchmaking' | 'game'>('landing');

  // Setup State
  const [showJoinInput, setShowJoinInput] = useState<boolean>(false);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [playerNameInput, setPlayerNameInput] = useState<string>('Player_' + Math.floor(Math.random() * 1000));

  // Room State
  const [gameId, setGameId] = useState<string | null>(null);
  const [roomCode, setRoomCode] = useState<string>('');
  const [token, setToken] = useState<string | null>(null);
  const [isHost, setIsHost] = useState<boolean>(false);

  // Host Settings
  const [startingStack, setStartingStack] = useState<number>(10000);
  const [botCount, setBotCount] = useState<number>(4);
  const [copiedText, setCopiedText] = useState<'code' | 'link' | null>(null);

  const {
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
  } = usePokerGame({ gameId, token });

  const resetTableSession = useCallback(() => {
    setGameId(null);
    setRoomCode('');
    setToken(null);
    setIsHost(false);
    setCurrentScreen('landing');
  }, []);

  // Handle errors
  useEffect(() => {
    if (error) {
      alert(`Error: ${error}`);
    }
  }, [error]);

  // Handle socket closed by backend (e.g., host leaves)
  useEffect(() => {
    if (socketClosed && currentScreen !== 'landing') {
      resetTableSession();
    }
  }, [socketClosed, currentScreen, resetTableSession]);

  // Navigate to game when game starts
  useEffect(() => {
    if (!gameId || socketClosed) return;
    if (lobby && lobby.status === 'running') {
      setCurrentScreen('game');
    } else if (lobby && lobby.status === 'lobby') {
      setCurrentScreen('matchmaking');
    } else if (gameState && currentScreen !== 'game') {
      setCurrentScreen('game');
    }
  }, [gameId, socketClosed, lobby, gameState, currentScreen]);

  const handleCreateRoom = async () => {
    try {
      const res = await api.createTable(playerNameInput, startingStack);
      setGameId(res.game_id);
      setRoomCode(res.code);
      setToken(res.token);
      setIsHost(true);
      setCurrentScreen('matchmaking');

      // Auto-add bots
      if (botCount > 0) {
        for (let i = 0; i < botCount; i++) {
          await api.addBot(res.game_id, res.token, `Bot ${i + 1}`);
        }
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleJoinRoom = async () => {
    try {
      const res = await api.joinTable(joinCodeInput.trim().toUpperCase(), playerNameInput);
      setGameId(res.game_id);
      setRoomCode(res.code);
      setToken(res.token);
      setIsHost(false);

      if (res.lobby.status === 'running') {
        setCurrentScreen('game');
      } else {
        setCurrentScreen('matchmaking');
      }
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleLeave = async () => {
    const currentGameId = gameId;
    const currentToken = token;
    const leftViaSocket = leaveTable();

    if (!leftViaSocket) {
      resetTableSession();
      if (currentGameId && currentToken) {
        try {
          await api.leaveTable(currentGameId, currentToken);
        } catch (err) {
          console.error('Failed to leave table via REST fallback', err);
        }
      }
    }
  };

  const handleKick = async (memberId: string) => {
    if (isHost && gameId && token) {
      await api.kickPlayer(gameId, token, memberId);
    }
  };

  const handleBotCountChange = async (count: number) => {
    if (!isHost || !gameId || !token || !lobby) return;
    setBotCount(count);
    const currentBots = lobby.members.filter(m => m.kind === 'bot');

    if (count > currentBots.length) {
      for (let i = currentBots.length; i < count; i++) {
        await api.addBot(gameId, token, `Bot ${i + 1}`);
      }
    } else if (count < currentBots.length) {
      for (let i = count; i < currentBots.length; i++) {
        await api.kickPlayer(gameId, token, currentBots[i].id);
      }
    }
  };

  const handleStartGame = async () => {
    if (isHost && gameId && token) {
      try {
        await api.startGame(gameId, token);
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleDealNextHand = async () => {
    if (isHost && gameId && token) {
      try {
        await api.dealHand(gameId, token);
      } catch (err: any) {
        alert(err.message);
      }
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopiedText('code');
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleCopyLink = () => {
    const link = `${window.location.origin}/?room=${roomCode}`;
    navigator.clipboard.writeText(link);
    setCopiedText('link');
    setTimeout(() => setCopiedText(null), 2000);
  };

  const renderLandingPage = () => {
    return (
      <div className="min-h-screen text-[#e2e8f0] pb-10 font-sans flex flex-col justify-between relative overflow-hidden" style={{ background: 'radial-gradient(circle at center, #1b202a 0%, #0a0b0e 100%)' }}>
        <header className="w-full bg-black/30 border-b border-slate-800/40 px-8 py-4 flex items-center justify-between backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center">
              <Coins className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h1 className="font-display font-black text-white tracking-widest text-lg uppercase leading-none">
                Texas Hold'em <span className="text-emerald-400">Pro</span>
              </h1>
            </div>
          </div>
        </header>

        <main className="flex-1 w-[92%] max-w-6xl mx-auto flex flex-col items-center justify-center py-6 z-10">
          <div className="text-center mb-8 animate-fade-in">
            <h2 className="text-3xl md:text-5xl font-display font-extrabold text-white tracking-wider uppercase leading-tight">
              Texas Hold'em <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-400">Multiplayer</span>
            </h2>
          </div>

          <div className="w-full max-w-md bg-[#131722]/85 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 shadow-2xl flex flex-col justify-between">
            <div className="mb-4">
              <label className="text-xs text-slate-400 uppercase font-bold tracking-wider mb-1 block">Your Name</label>
              <input
                type="text"
                value={playerNameInput}
                onChange={e => setPlayerNameInput(e.target.value)}
                className="w-full bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 focus:border-emerald-500 focus:outline-none text-white transition"
              />
            </div>
            {!showJoinInput ? (
              <div className="flex flex-col gap-4">
                <button
                  onClick={handleCreateRoom}
                  className="w-full py-3.5 px-6 bg-slate-800/60 hover:bg-slate-700/65 text-slate-100 hover:text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] border border-slate-750/50 flex items-center justify-center gap-2.5 shadow-lg"
                >
                  <Play className="w-4 h-4 text-emerald-400" /> Create Room
                </button>
                <button
                  onClick={() => setShowJoinInput(true)}
                  className="w-full py-3.5 px-6 bg-slate-800/60 hover:bg-slate-700/65 text-slate-100 hover:text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] border border-slate-750/50 flex items-center justify-center gap-2.5 shadow-lg"
                >
                  <Users className="w-4 h-4 text-sky-400" /> Join Lobby
                </button>
              </div>
            ) : (
              <div className="animate-fade-in flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-display font-black uppercase text-white tracking-wider">Join Lobby</h3>
                  <button
                    onClick={() => { setShowJoinInput(false); setJoinCodeInput(''); }}
                    className="text-xs text-slate-400 hover:text-white transition font-semibold"
                  >
                    Cancel
                  </button>
                </div>
                <div className="bg-black/35 border border-slate-900 rounded-2xl p-4 flex flex-col gap-3">
                  <input
                    type="text"
                    placeholder="Enter Code"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value)}
                    className="w-full bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 focus:border-sky-500 focus:outline-none font-mono text-center text-base font-bold text-white tracking-wider placeholder-slate-700 transition"
                  />
                </div>
                <button
                  onClick={handleJoinRoom}
                  disabled={!joinCodeInput.trim()}
                  className={`w-full py-3.5 bg-gradient-to-b from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] flex items-center justify-center gap-2 ${!joinCodeInput.trim() ? 'opacity-50' : ''}`}
                >
                  <Globe className="w-4 h-4" /> Connect to Room
                </button>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  };

  const renderMatchmakingPage = () => {
    if (!lobby) return <div className="min-h-screen flex items-center justify-center text-white">Loading lobby...</div>;

    return (
      <div className="min-h-screen text-[#e2e8f0] pb-10 font-sans flex flex-col justify-between relative overflow-hidden" style={{ background: 'radial-gradient(circle at center, #1b202a 0%, #0a0b0e 100%)' }}>
        <header className="w-full bg-black/30 border-b border-slate-800/40 px-8 py-4 flex items-center justify-between backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-indigo-400 animate-spin" />
            <h1 className="font-display font-black text-white tracking-widest text-base md:text-lg uppercase">
              Texas Hold'em <span className="text-indigo-400">Lobby</span>
            </h1>
          </div>
          <div className="flex gap-4 items-center">
            <div className="text-xs font-mono bg-slate-900 border border-slate-800 px-3 py-1 rounded-md text-slate-400">
              Room Code: <span className="text-white font-bold">{roomCode}</span>
            </div>
            <button onClick={handleLeave} className="text-xs text-red-400 flex items-center gap-1 hover:text-red-300">
              <LogOut className="w-4 h-4" /> Leave
            </button>
          </div>
        </header>

        <main className="flex-1 w-[94%] max-w-5xl mx-auto flex items-center justify-center py-6 z-10">
          <div className="bg-[#131722]/90 border border-slate-800/80 rounded-3xl p-6 md:p-8 shadow-2xl w-full">
            <div className="flex flex-col lg:flex-row gap-8">
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-400/30 flex items-center justify-center">
                      <Users className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-display font-black text-white uppercase tracking-wider">
                        Room Seats ({lobby.members.length}/8)
                      </h3>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 mb-6">
                    {Array.from({ length: 8 }).map((_, seatIdx) => {
                      const lp = lobby.members[seatIdx];
                      return (
                        <div key={seatIdx} className={`p-3 rounded-2xl border flex flex-col items-center justify-center h-28 relative ${lp ? 'bg-slate-900/60 border-slate-800/80 shadow-md' : 'bg-black/10 border-slate-950/40 border-dashed'}`}>
                          {lp ? (
                            <>
                              {isHost && lp.id !== lobby.members[0].id && (
                                <button
                                  onClick={() => handleKick(lp.id)}
                                  className="absolute top-2 left-2 p-1 bg-red-950/80 hover:bg-red-900/90 text-red-200 hover:text-white rounded-md border border-red-900/50"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sm font-bold text-white mb-2 overflow-hidden">
                                <img src={`https://api.dicebear.com/7.x/bottts/svg?seed=poker_${getAvatarId(lp.name, lp.kind === 'bot')}`} alt={lp.name} className="w-8 h-8 opacity-80" />
                              </div>
                              <span className="text-xs font-bold text-slate-200 truncate w-full text-center">
                                {lp.kind === 'bot' ? getBotName(lp.name) : lp.name}
                              </span>
                              <span className={`text-[8px] px-1.5 py-0.5 rounded font-mono font-bold mt-1 uppercase tracking-wider ${lp.kind === 'human' ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-slate-850 text-slate-400 border border-slate-750'}`}>
                                {lp.kind} {lp.pending && '(Pending)'}
                              </span>
                            </>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono">Empty Seat</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="w-full lg:w-[360px] flex flex-col gap-5 text-left">
                <div className="bg-black/35 border border-slate-900 rounded-2xl p-4 font-sans">
                  <div className="text-xs text-slate-400 flex justify-between items-center mb-2">
                    <span>Invite Friends</span>
                    {copiedText && <span className="text-emerald-400 animate-pulse">{copiedText === 'code' ? 'Code Copied!' : 'Link Copied!'}</span>}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={handleCopyCode} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl flex items-center justify-center gap-1.5 text-xs">
                      <Copy className="w-4 h-4" /> Code
                    </button>
                    <button onClick={handleCopyLink} className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl flex items-center justify-center gap-1.5 text-xs">
                      <Link className="w-4 h-4" /> Link
                    </button>
                  </div>
                </div>

                <div className="bg-[#1b2030]/30 p-5 rounded-2xl border border-slate-800/80 font-sans space-y-5">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider border-b border-slate-800/50 pb-2 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-emerald-400" /> Lobby Settings
                  </div>

                  {isHost ? (
                    <>
                      <div className="flex flex-col gap-2">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Starting Stack</span>
                          <span className="text-[#fbbf24] font-bold">${startingStack}</span>
                        </div>
                        <input type="range" min="1000" max="50000" step="1000" value={startingStack} onChange={(e) => {
                          setStartingStack(Number(e.target.value));
                          api.setStartingChips(gameId!, token!, Number(e.target.value));
                        }} className="w-full accent-amber-500" />
                      </div>
                      <div className="flex flex-col gap-2 mt-4">
                        <div className="flex justify-between text-xs text-slate-400">
                          <span>Bots</span>
                          <span className="text-indigo-400 font-bold">{botCount}</span>
                        </div>
                        <input type="range" min="0" max="7" step="1" value={botCount} onChange={(e) => handleBotCountChange(Number(e.target.value))} className="w-full accent-indigo-500" />
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-400">
                      <div>Starting Stack: <span className="text-amber-400">${lobby.starting_chips}</span></div>
                      <div className="mt-2">Blinds: <span className="text-emerald-400">{lobby.small_blind}/{lobby.big_blind}</span></div>
                    </div>
                  )}
                </div>

                <div className="mt-auto pt-4">
                  {isHost ? (
                    <button
                      onClick={handleStartGame}
                      disabled={!lobby.can_start}
                      className={`w-full py-3 bg-gradient-to-b from-emerald-500 to-emerald-600 text-white rounded-2xl text-xs font-bold uppercase ${!lobby.can_start ? 'opacity-50' : ''}`}
                    >
                      <Play className="w-4 h-4 inline mr-2" /> Start Match
                    </button>
                  ) : (
                    <div className="text-center py-2.5 bg-slate-900/60 rounded-xl text-xs text-slate-400 font-semibold animate-pulse">
                      Waiting for host to start...
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  };

  const renderGamePage = () => {
    if (!gameState) return <div className="min-h-screen flex items-center justify-center text-white">Loading game state...</div>;

    // Convert backend state to frontend GameState
    const boardCards = gameState.board.map(parseCardString);

    // Determine street based on board length
    let street: GameState['street'] = 'PRE_FLOP';
    if (handResult) street = 'SHOWDOWN';
    else if (boardCards.length === 3) street = 'FLOP';
    else if (boardCards.length === 4) street = 'TURN';
    else if (boardCards.length === 5) street = 'RIVER';

    // Figure out whose turn it is
    let activePlayerIndex = 0;
    if (yourTurn) {
      activePlayerIndex = gameState.players.findIndex(p => p.seat === yourTurn.seat);
      if (activePlayerIndex === -1) activePlayerIndex = 0;
    }

    const mappedGameState: GameState = {
      players: gameState.players.map(p => {
        let action = '';
        if (p.folded) action = 'FOLD';
        else if (p.all_in) action = 'ALL-IN';
        else if (p.current_bet > 0) action = `BET ${p.current_bet}`;

        const isBot = !p.is_human;
        const displayName = isBot ? getBotName(p.name) : p.name;

        return {
          id: p.name,
          name: displayName,
          avatarId: getAvatarId(p.name, isBot),
          balance: p.chips,
          cards: p.hole_cards ? p.hole_cards.map(parseCardString) : (Array(p.hole_card_count).fill({ suit: 'h', rank: 2 })), // fake cards for back facing
          isFolded: p.folded,
          isAllIn: p.all_in,
          currentBet: p.current_bet,
          totalBetThisHand: p.current_bet,
          lastAction: action,
          isBot: isBot,
          isActive: true,
          timeRemaining: 15,
          isLocal: p.seat === yourSeat,
          hasVisibleCards: !!p.hole_cards,
        };
      }),
      deck: [],
      communityCards: boardCards,
      street,
      pot: gameState.pot,
      currentBet: Math.max(...gameState.players.map(p => p.current_bet), 0),
      activePlayerIndex,
      dealerIndex: gameState.players.findIndex(p => p.seat === gameState.button),
      smallBlind: gameState.small_blind,
      bigBlind: gameState.big_blind,
      winnerIds: [], // handled by logs/winner message, UI logic needs adaptation if we want highlights
      winningHands: {},
      handCount: gameState.hand_number,
    };

    // Find the player object for the current user
    const localPlayerIndex = gameState.players.findIndex(p => p.seat === yourSeat);
    const activePlayer = mappedGameState.players[localPlayerIndex];

    return (
      <div className="min-h-screen bg-[#0a0b0e] flex flex-col items-center justify-between py-6 overflow-hidden relative font-sans text-slate-200">

        {/* Header bar */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-start z-50 pointer-events-none">
          <div className="bg-black/50 backdrop-blur-sm border border-slate-800 p-3 rounded-xl pointer-events-auto shadow-lg">
            <div className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-1">Room: {roomCode}</div>
            <div className="flex items-center gap-4 text-sm font-mono text-white">
              <div>Hand #{gameState.hand_number}</div>
              <div className="text-emerald-400">SB: {gameState.small_blind} / BB: {gameState.big_blind}</div>
            </div>
            {isHost && (
              <div className="mt-3 flex gap-2">
                {!gameState.hand_in_progress && (
                  <button onClick={handleDealNextHand} className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-bold uppercase tracking-wider transition">
                    Deal Next Hand
                  </button>
                )}
                <button onClick={handleLeave} className="px-3 py-1.5 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded text-xs font-bold uppercase tracking-wider transition border border-rose-900/50">
                  Leave Room
                </button>
              </div>
            )}
            {!isHost && (
              <div className="mt-3">
                <button onClick={handleLeave} className="px-3 py-1.5 bg-rose-900/60 hover:bg-rose-800 text-rose-200 rounded text-xs font-bold uppercase tracking-wider transition border border-rose-900/50">
                  Leave Room
                </button>
              </div>
            )}
          </div>

          {/* Event Log Overlay */}
          <div className="bg-black/60 backdrop-blur-md border border-slate-800/80 rounded-xl p-3 w-64 max-h-48 overflow-y-auto pointer-events-auto flex flex-col gap-1.5">
            <div className="text-[10px] text-slate-500 uppercase tracking-widest font-bold border-b border-slate-800 pb-1 mb-1 sticky top-0 bg-black/80">Action Log</div>
            {logs.slice(-10).map((log, i) => (
              <div key={i} className="text-xs text-slate-300 font-mono leading-tight">{log}</div>
            ))}
          </div>
        </div>

        {/* Central Game Area */}
        <div className="flex-1 w-full flex items-center justify-center mt-12 relative z-10">
          <PokerTable
            gameState={mappedGameState}
            onAction={sendAction}
            showCardsFaceUp={!!handResult}
          />
        </div>

        {/* Action controls */}
        {yourTurn && activePlayer && (
          <div className="w-full absolute bottom-4 z-50">
            <PokerControls
              gameState={mappedGameState}
              activePlayer={activePlayer}
              onAction={sendAction}
              yourTurnData={yourTurn}
            />
          </div>
        )}

        {/* Winner overlay */}
        {winner && (
          <div className="absolute inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm pointer-events-none">
            <div className="bg-gradient-to-b from-amber-500 to-amber-700 p-8 rounded-3xl border-4 border-amber-300 shadow-[0_0_100px_rgba(251,191,36,0.6)] text-center transform scale-110 animate-fade-in">
              <h2 className="text-5xl font-display font-black text-white uppercase tracking-widest drop-shadow-lg mb-2">Game Over!</h2>
              <p className="text-xl text-amber-100 font-bold tracking-widest">Winner: {winner}</p>
              <div className="mt-6 text-sm text-amber-200 font-mono">The lobby has been closed.</div>
            </div>
          </div>
        )}
      </div>
    );
  };

  if (currentScreen === 'matchmaking') return renderMatchmakingPage();
  if (currentScreen === 'game') return renderGamePage();
  return renderLandingPage();
}
