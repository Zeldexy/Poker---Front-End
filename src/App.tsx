/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { GameState, Player, Card, GameStreet } from './types';
import {
  PRESETS_PLAYERS,
  createDeck,
  shuffleDeck,
  evaluate7CardHand,
  getBotAction,
} from './pokerEngine';
import { PokerTable } from './components/PokerTable';
import { PokerControls } from './components/PokerControls';
import { Coins, RotateCcw, Play, Eye, Users, RefreshCw, AlertCircle, History, X, Globe, ArrowLeft, User, Sliders, Trophy, Copy, Check, Link } from 'lucide-react';

const syncLobbyPlayers = (botsEnabled: boolean, botCount: number, currentPlayers: any[]) => {
  const host = currentPlayers.find(p => !p.isBot) || {
    name: 'You',
    avatarId: '1',
    isBot: false,
    isOnline: false,
    isReady: true
  };

  const targetBotCount = botsEnabled ? botCount : 0;

  const newBots: any[] = [];
  for (let i = 0; i < targetBotCount; i++) {
    const botPreset = PRESETS_PLAYERS[i + 1] || PRESETS_PLAYERS[1];
    newBots.push({
      name: botPreset.name,
      avatarId: botPreset.avatarId,
      isBot: true,
      isOnline: false,
      isReady: true
    });
  }

  return [host, ...newBots];
};

export default function App() {
  // Config state
  const [currentScreen, setCurrentScreen] = useState<'landing' | 'matchmaking' | 'game'>('landing');
  const [gameMode, setGameMode] = useState<'single' | 'multiplayer'>('single');
  const [startingStack, setStartingStack] = useState<number>(10000);
  const [botCount, setBotCount] = useState<number>(4);
  const [matchmakingProgress, setMatchmakingProgress] = useState<number>(0);
  const [matchmakingStatus, setMatchmakingStatus] = useState<string>('Initializing matchmaking...');
  const [matchmakingPlayers, setMatchmakingPlayers] = useState<number>(1);

  const [activePlayerSize, setActivePlayerSize] = useState<number>(8);
  const [gameSpeed, setGameSpeed] = useState<number>(2000); // ms delay for bot turns
  const [showNotification, setShowNotification] = useState<string>('Welcome to Texas Hold\'em!');
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [historyLog, setHistoryLog] = useState<string[]>([]);
  const [lobbyPlayers, setLobbyPlayers] = useState<any[]>([]);
  const [roomCode, setRoomCode] = useState<string>('');
  const [copiedText, setCopiedText] = useState<'code' | 'link' | null>(null);
  const [showJoinInput, setShowJoinInput] = useState<boolean>(false);
  const [joinCodeInput, setJoinCodeInput] = useState<string>('');
  const [isLobbyHost, setIsLobbyHost] = useState<boolean>(true);
  const [botsEnabled, setBotsEnabled] = useState<boolean>(true);

  // Game state
  const [gameState, setGameState] = useState<GameState>({
    players: [],
    deck: [],
    communityCards: [],
    street: 'PRE_FLOP',
    pot: 0,
    currentBet: 0,
    activePlayerIndex: 0,
    dealerIndex: 0,
    smallBlind: 50,
    bigBlind: 100,
    winnerIds: [],
    winningHands: {},
    handCount: 0,
  });

  const [showCardsFaceUp, setShowCardsFaceUp] = useState<boolean>(false);
  const botTurnTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const notify = (msg: string) => {
    setShowNotification(msg);
    setHistoryLog(prev => [...prev, msg]);
    setTimeout(() => {
    }, 4500);
  };


  // Start a fresh Live Hand
  const handleDealNewHand = () => {
    if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);
    setHistoryLog([]); // Clear log for new hand

    const size = activePlayerSize;
    const stack = startingStack;

    const fullDeck = shuffleDeck(createDeck());
    
    // Determine if it's the first hand of the session
    const isFirstHand = gameState.handCount === 0 || gameState.players.length !== size;

    // Fallback if lobbyPlayers is not populated (e.g. dev reload)
    const activeLobbyPlayers = lobbyPlayers.length === size ? lobbyPlayers : Array.from({ length: size }).map((_, idx) => {
      const isBot = idx !== 0;
      const botPreset = PRESETS_PLAYERS[idx] || PRESETS_PLAYERS[1];
      return {
        name: idx === 0 ? 'You' : botPreset.name,
        avatarId: botPreset.avatarId,
        isBot,
        isOnline: isBot,
        isReady: true
      };
    });

    const playersToCreate = activeLobbyPlayers.map((lp, idx) => {
      // Deal 2 hole cards from deck
      const dealtCards = [fullDeck.pop()!, fullDeck.pop()!];
      
      // Preserve balance if not the first hand of this setup
      let balance = stack;
      if (!isFirstHand) {
        const existingPlayer = gameState.players.find(ep => ep.id === `player_live_${idx}`);
        if (existingPlayer) {
          balance = existingPlayer.balance <= 0 ? stack : existingPlayer.balance;
        }
      }

      return {
        id: `player_live_${idx}`,
        name: lp.name,
        avatarId: lp.avatarId,
        balance: balance,
        cards: dealtCards,
        isFolded: false,
        isAllIn: false,
        currentBet: 0,
        totalBetThisHand: 0,
        lastAction: '',
        isBot: idx !== 0,
        isActive: true,
        timeRemaining: 15,
      };
    });

    // Small blind & Big blind indexes
    const dealerIdx = Math.floor(Math.random() * size);
    const sbIdx = (dealerIdx + 1) % size;
    const bbIdx = (dealerIdx + 2) % size;

    // Deduct Blinds from stacks
    playersToCreate[sbIdx].balance -= 50;
    playersToCreate[sbIdx].currentBet = 50;
    playersToCreate[sbIdx].totalBetThisHand = 50;
    playersToCreate[sbIdx].lastAction = 'SB';

    playersToCreate[bbIdx].balance -= 100;
    playersToCreate[bbIdx].currentBet = 100;
    playersToCreate[bbIdx].totalBetThisHand = 100;
    playersToCreate[bbIdx].lastAction = 'BB';

    // First player to act: UTG (BB + 1)
    const utgIdx = (dealerIdx + 3) % size;

    setGameState({
      players: playersToCreate,
      deck: fullDeck,
      communityCards: [],
      street: 'PRE_FLOP',
      pot: 150, // 50 + 100
      currentBet: 100,
      activePlayerIndex: utgIdx,
      dealerIndex: dealerIdx,
      smallBlind: 50,
      bigBlind: 100,
      winnerIds: [],
      winningHands: {},
      handCount: gameState.handCount + 1,
    });

    setShowCardsFaceUp(false);
    notify(`Hand #${gameState.handCount + 1} dealt! Preflop action is on ${playersToCreate[utgIdx].name}.`);
  };

  // Generate random room code when landing screen mounts
  useEffect(() => {
    if (currentScreen === 'landing') {
      const code = 'PKR-' + Math.random().toString(36).substring(2, 6).toUpperCase();
      setRoomCode(code);
    }
  }, [currentScreen]);

  // Run when seating size changes or screen becomes 'game'
  useEffect(() => {
    if (currentScreen === 'game') {
      handleDealNewHand();
    }
    return () => {
      if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);
    };
  }, [activePlayerSize, currentScreen]);


  // Copy Link / Code Handlers
  // Copy Link / Code Handlers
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

  // Game Launcher (Host / Create Room)
  const handleLaunchNewGame = () => {
    setGameMode('multiplayer');
    setActivePlayerSize(8);
    setIsLobbyHost(true);
    setBotsEnabled(true);
    setBotCount(4); // Default to 4 bots
    
    // Initialize lobby players list: You + 4 bots
    const list = syncLobbyPlayers(true, 4, [
      {
        name: 'You',
        avatarId: '1',
        isBot: false,
        isOnline: false,
        isReady: true
      }
    ]);

    setLobbyPlayers(list);
    setMatchmakingProgress(Math.floor((list.length / 8) * 100)); // Initial progress
    setMatchmakingStatus('Lobby created. Invite friends or adjust bots.');
    setCurrentScreen('matchmaking');
  };

  // Bot configuration update handlers
  const handleBotCountChange = (count: number) => {
    setBotCount(count);
    const enabled = count > 0;
    setBotsEnabled(enabled);
    setLobbyPlayers(prev => syncLobbyPlayers(enabled, count, prev));
  };

  // Game Launcher (Join Existing Room)
  const handleConnectToRoom = () => {
    if (joinCodeInput.trim()) {
      setRoomCode(joinCodeInput.trim().toUpperCase());
    } else {
      setRoomCode('PKR-' + Math.random().toString(36).substring(2, 6).toUpperCase());
    }
    
    setGameMode('multiplayer');
    setIsLobbyHost(false);
    setBotsEnabled(true);
    setBotCount(4); // Inherited from setup

    // Lobby has: Room Host (owner), You (guest), and 4 bots. All marked isOnline: false.
    const list = [
      {
        name: 'Room Host',
        avatarId: '2',
        isBot: true,
        isOnline: false,
        isReady: true
      },
      {
        name: 'You',
        avatarId: '1',
        isBot: false,
        isOnline: false,
        isReady: true
      }
    ];

    for (let i = 0; i < 4; i++) {
      const botPreset = PRESETS_PLAYERS[i + 2] || PRESETS_PLAYERS[2];
      list.push({
        name: botPreset.name,
        avatarId: botPreset.avatarId,
        isBot: true,
        isOnline: false,
        isReady: true
      });
    }

    setLobbyPlayers(list);
    setActivePlayerSize(list.length);
    setMatchmakingProgress(Math.floor((list.length / 8) * 100));
    setMatchmakingStatus('Connecting to room...');
    setCurrentScreen('matchmaking');
  };

  // Host action to kick a member from the lobby
  const handleKickPlayer = (index: number) => {
    setLobbyPlayers(prev => {
      const player = prev[index];
      if (player && player.isBot) {
        const newCount = Math.max(0, botCount - 1);
        setBotCount(newCount);
        const enabled = newCount > 0;
        setBotsEnabled(enabled);
        return syncLobbyPlayers(enabled, newCount, prev.filter((_, idx) => idx !== index));
      }
      return prev.filter((_, idx) => idx !== index);
    });
  };

  // Host action to start the game immediately
  const handleStartGameFromLobby = () => {
    if (lobbyPlayers.length < 2) return;

    setActivePlayerSize(lobbyPlayers.length);
    setMatchmakingProgress(100);
    setMatchmakingStatus('Starting the match...');
    setGameState(prevGame => ({ ...prevGame, handCount: 0, players: [] }));
    
    setTimeout(() => {
      setCurrentScreen('game');
    }, 800);
  };

  // Simulated Room Lobby Joining Progress Effect
  useEffect(() => {
    if (currentScreen !== 'matchmaking') return;

    if (isLobbyHost) {
      setMatchmakingProgress(Math.floor((lobbyPlayers.length / 8) * 100));
      setMatchmakingStatus(lobbyPlayers.length >= 2 ? 'Lobby ready. Start whenever you are ready!' : 'Lobby created. Add bots to start!');
      return;
    }

    // Guest: Simulate waiting for host/owner to start
    setMatchmakingStatus('Connected. Waiting for host to start the game...');
    setMatchmakingProgress(60);

    const timeout = setTimeout(() => {
      setMatchmakingStatus('Host is starting the game...');
      setMatchmakingProgress(100);
      
      setTimeout(() => {
        setActivePlayerSize(lobbyPlayers.length);
        setGameState(prevGame => ({ ...prevGame, handCount: 0, players: [] }));
        setCurrentScreen('game');
      }, 1000);
    }, 4000);

    return () => clearTimeout(timeout);
  }, [currentScreen, isLobbyHost, lobbyPlayers.length]);

  // Landing Page Render Block
  const renderLandingPage = () => {
    return (
      <div className="min-h-screen text-[#e2e8f0] pb-10 font-sans flex flex-col justify-between relative overflow-hidden" style={{ background: 'radial-gradient(circle at center, #1b202a 0%, #0a0b0e 100%)' }}>
        {/* Decorative Grid overlays */}
        <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />
        
        {/* Header Branding */}
        <header className="w-full bg-black/30 border-b border-slate-800/40 px-8 py-4 flex items-center justify-between backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.2)]">
              <Coins className="w-5 h-5 text-emerald-400 animate-pulse" />
            </div>
            <div>
              <h1 className="font-display font-black text-white tracking-widest text-lg uppercase leading-none">
                Texas Hold'em <span className="text-emerald-400">Pro</span>
              </h1>
              <p className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">High-Fidelity Deck Simulator</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-slate-500 uppercase tracking-wider bg-slate-900/80 px-2.5 py-1 rounded-md border border-slate-800">
              v1.4.0 Live
            </span>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-[92%] max-w-6xl mx-auto flex flex-col items-center justify-center py-6 z-10">
          
          {/* Main Title Banner */}
          <div className="text-center mb-8 animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-bold tracking-wider uppercase mb-3 shadow">
              <Trophy className="w-3.5 h-3.5" /> Premium Club Edition
            </div>
            <h2 className="text-3xl md:text-5xl font-display font-extrabold text-white tracking-wider uppercase leading-tight">
              Texas Hold'em <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-400 to-indigo-400">Multiplayer</span>
            </h2>
            <p className="text-xs md:text-sm text-slate-400 max-w-xl mx-auto mt-2 font-sans">
              Create a custom room, invite friends, and play poker. The table will automatically populate with online players and bots.
            </p>
          </div>

          {/* Central New Game setup / Join card */}
          <div className="w-full max-w-md bg-[#131722]/85 backdrop-blur-md border border-slate-800/80 rounded-3xl p-6 shadow-2xl flex flex-col justify-between transition-all duration-300 shadow-black/80">
            {!showJoinInput ? (
              <div className="flex flex-col gap-4">
                <button
                  onClick={handleLaunchNewGame}
                  className="w-full py-3.5 px-6 bg-slate-800/60 hover:bg-slate-700/65 text-slate-100 hover:text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] cursor-pointer select-none border border-slate-750/50 flex items-center justify-center gap-2.5 shadow-lg shadow-black/20"
                >
                  <Play className="w-4 h-4 text-emerald-400" /> Start Multiplayer Match
                </button>

                <button
                  onClick={() => setShowJoinInput(true)}
                  className="w-full py-3.5 px-6 bg-slate-800/60 hover:bg-slate-700/65 text-slate-100 hover:text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] cursor-pointer select-none border border-slate-750/50 flex items-center justify-center gap-2.5 shadow-lg shadow-black/20"
                >
                  <Users className="w-4 h-4 text-sky-400" /> Join Lobby
                </button>
              </div>
            ) : (
              <div className="animate-fade-in flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-display font-black uppercase text-white tracking-wider">
                    Join Lobby
                  </h3>
                  <button 
                    onClick={() => { setShowJoinInput(false); setJoinCodeInput(''); }}
                    className="text-xs text-slate-400 hover:text-white transition cursor-pointer font-semibold"
                  >
                    Cancel
                  </button>
                </div>

                <div className="bg-black/35 border border-slate-900 rounded-2xl p-4 flex flex-col gap-3 font-sans">
                  <input
                    type="text"
                    maxLength={12}
                    placeholder="Enter Code (e.g. PKR-ABCD)"
                    value={joinCodeInput}
                    onChange={(e) => {
                      let val = e.target.value.toUpperCase();
                      if (val && !val.startsWith('PKR-') && val.length <= 4) {
                        val = 'PKR-' + val;
                      }
                      setJoinCodeInput(val);
                    }}
                    className="w-full bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 focus:border-sky-500 focus:outline-none font-mono text-center text-base font-bold text-white tracking-wider placeholder-slate-700 transition"
                  />
                </div>

                <button
                  onClick={handleConnectToRoom}
                  disabled={!joinCodeInput.trim()}
                  className={`w-full py-3.5 bg-gradient-to-b from-sky-500 to-sky-600 hover:from-sky-400 hover:to-sky-500 text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] select-none flex items-center justify-center gap-2 shadow-[0_4px_15px_rgba(56,189,248,0.15)]
                    ${!joinCodeInput.trim() ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                >
                  <Globe className="w-4 h-4" /> Connect to Room
                </button>
              </div>
            )}
          </div>

        </main>
        
        {/* Footer */}
        <footer className="text-center text-xs text-slate-500 select-none z-10">
          <p>© 2026 Texas Hold'em Pro. Hand-crafted with premium casino art & animations.</p>
        </footer>
      </div>
    );
  };

  // Matchmaking Page Render Block (Simulating Room Lobby)
  const renderMatchmakingPage = () => {
    return (
      <div className="min-h-screen text-[#e2e8f0] pb-10 font-sans flex flex-col justify-between relative overflow-hidden" style={{ background: 'radial-gradient(circle at center, #1b202a 0%, #0a0b0e 100%)' }}>
        <div className="absolute inset-0 bg-[radial-gradient(#6366f1_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />

        <header className="w-full bg-black/30 border-b border-slate-800/40 px-8 py-4 flex items-center justify-between backdrop-blur-md z-10">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-indigo-400 animate-spin" />
            <h1 className="font-display font-black text-white tracking-widest text-base md:text-lg uppercase">
              Texas Hold'em <span className="text-indigo-400">Lobby</span>
            </h1>
          </div>
          <div className="text-xs font-mono bg-slate-900 border border-slate-800 px-3 py-1 rounded-md text-slate-400">
            Room Code: <span className="text-white font-bold">{roomCode}</span>
          </div>
        </header>

        <main className="flex-1 w-[94%] max-w-5xl mx-auto flex items-center justify-center py-6 z-10">
          <div className="bg-[#131722]/90 border border-slate-800/80 rounded-3xl p-6 md:p-8 shadow-2xl w-full relative overflow-hidden shadow-black/80">
            {/* Pulsing glow underlay */}
            <div className="absolute -inset-10 bg-indigo-500/5 blur-[50px] rounded-full pointer-events-none" />

            <div className="flex flex-col lg:flex-row gap-8">
              
              {/* Left Column: Seating Grid */}
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-indigo-500/10 border border-indigo-400/30 flex items-center justify-center">
                      <Users className="w-5 h-5 text-indigo-400" />
                    </div>
                    <div className="text-left">
                      <h3 className="text-lg font-display font-black text-white uppercase tracking-wider">
                        Room Seats ({lobbyPlayers.length}/8)
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {isLobbyHost ? 'Manage bots and wait for players' : 'Waiting for the host to seat all players'}
                      </p>
                    </div>
                  </div>

                  {/* Room seats grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 mb-6">
                    {Array.from({ length: 8 }).map((_, seatIdx) => {
                      const lp = lobbyPlayers[seatIdx];
                      return (
                        <div
                          key={seatIdx}
                          className={`p-3 rounded-2xl border transition-all duration-300 flex flex-col items-center justify-center h-28 relative
                            ${lp 
                              ? 'bg-slate-900/60 border-slate-800/80 shadow-md' 
                              : 'bg-black/10 border-slate-950/40 border-dashed animate-pulse'}`}
                        >
                          {lp ? (
                            <>
                              {/* Kick button */}
                              {isLobbyHost && lp.isBot && (
                                <button
                                  onClick={() => handleKickPlayer(seatIdx)}
                                  className="absolute top-2 left-2 p-1 bg-red-950/80 hover:bg-red-900/90 text-red-200 hover:text-white rounded-md border border-red-900/50 transition cursor-pointer active:scale-90"
                                  title="Kick Player"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}

                              {/* Ready indicator */}
                              <div className="absolute top-2 right-2 flex items-center gap-1.5">
                                <span className={`w-1.5 h-1.5 rounded-full ${lp.isReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500 animate-ping'}`} />
                                <span className="text-[8px] text-slate-500 font-bold uppercase">{lp.isReady ? 'Ready' : 'Joining'}</span>
                              </div>

                              {/* Player details */}
                              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-sm font-bold text-white mb-2 overflow-hidden">
                                <img 
                                  src={`https://api.dicebear.com/7.x/bottts/svg?seed=poker_${lp.avatarId}`} 
                                  alt={lp.name}
                                  className="w-8 h-8 opacity-80"
                                />
                              </div>
                              <span className="text-xs font-bold text-slate-200 truncate w-full text-center">{lp.name}</span>
                              
                              {/* Badge type */}
                              <span className={`text-[8px] px-1.5 py-0.5 rounded font-mono font-bold mt-1 uppercase tracking-wider
                                ${!lp.isBot 
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                                  : 'bg-slate-850 text-slate-400 border border-slate-750'}`}
                              >
                                {!lp.isBot ? 'You' : 'Bot'}
                              </span>
                            </>
                          ) : (
                            <>
                              <div className="w-8 h-8 rounded-full border border-dashed border-slate-800 flex items-center justify-center mb-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-indigo-500/40 animate-ping" />
                              </div>
                              <span className="text-[10px] text-slate-500 font-mono">Searching...</span>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Column: Settings & Actions panel */}
              <div className="w-full lg:w-[360px] flex flex-col gap-5 text-left">
                
                {/* Invite friends card */}
                <div className="bg-black/35 border border-slate-900 rounded-2xl p-4 font-sans">
                  <div className="flex flex-col gap-2">
                    <div className="text-xs text-slate-400 flex justify-between items-center">
                      <span>Invite Friends</span>
                      {copiedText && (
                        <span className="text-emerald-400 text-[10px] font-bold uppercase tracking-wider animate-pulse">
                          {copiedText === 'code' ? 'Code Copied!' : 'Link Copied!'}
                        </span>
                      )}
                    </div>
                    
                    <div className="flex flex-col sm:flex-row lg:flex-col gap-2 mt-1">
                      <div className="flex-1 bg-slate-950 px-4 py-2.5 rounded-xl border border-slate-800 flex items-center justify-between font-mono text-sm font-bold text-white select-all">
                        <span className="text-slate-500 font-sans text-xs font-normal">Code:</span>
                        <span>{roomCode}</span>
                      </div>
                      
                      <div className="flex gap-2">
                        <button
                          onClick={handleCopyCode}
                          className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/50 transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 text-xs font-semibold"
                          title="Copy Code"
                        >
                          <Copy className="w-4 h-4" /> Copy Code
                        </button>
                        <button
                          onClick={handleCopyLink}
                          className="flex-1 py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700/50 transition active:scale-95 cursor-pointer flex items-center justify-center gap-1.5 text-xs font-semibold"
                          title="Copy Invite Link"
                        >
                          <Link className="w-4 h-4" /> Invite Link
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Table settings card */}
                <div className="bg-[#1b2030]/30 p-5 rounded-2xl border border-slate-800/80 font-sans space-y-5">
                  <div className="text-xs font-bold text-slate-300 uppercase tracking-wider border-b border-slate-800/50 pb-2 flex items-center gap-1.5">
                    <Sliders className="w-4 h-4 text-emerald-400" /> Lobby Settings
                  </div>

                  {/* Starting Stack Slider / Display */}
                  {isLobbyHost ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Coins className="w-3.5 h-3.5 text-amber-500" /> Starting Stack
                        </span>
                        <span className="text-[#fbbf24] font-mono font-bold">${startingStack.toLocaleString()}</span>
                      </div>
                      <input
                        type="range"
                        min="1000"
                        max="50000"
                        step="1000"
                        value={startingStack}
                        onChange={(e) => setStartingStack(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                      
                      {/* Presets Row */}
                      <div className="grid grid-cols-5 gap-1 pt-1">
                        {[2000, 5000, 10000, 25000, 50000].map(val => (
                          <button
                            key={val}
                            onClick={() => setStartingStack(val)}
                            className={`py-1 rounded text-[9px] font-mono font-bold border transition duration-150 select-none cursor-pointer
                              ${startingStack === val 
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/40 shadow-sm'
                                : 'bg-slate-900/60 text-slate-400 border-slate-800 hover:bg-slate-800 hover:text-white'}`}
                          >
                            ${val >= 1000 ? `${val / 1000}k` : val}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex justify-between items-center bg-black/25 p-3 rounded-xl border border-slate-800 text-xs font-sans">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Coins className="w-3.5 h-3.5 text-amber-500" /> Starting Stack
                      </span>
                      <span className="text-[#fbbf24] font-mono font-bold">${startingStack.toLocaleString()}</span>
                    </div>
                  )}

                  {/* Bots Toggle and Count (Host Only) */}
                  {isLobbyHost ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex justify-between items-center text-xs">
                        <span className="text-slate-400 flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-indigo-400" /> Bots Settings
                        </span>
                        <span className="text-indigo-400 font-mono font-bold">
                          {botCount > 0 ? `${botCount} Bots` : 'Disabled'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="7"
                        step="1"
                        value={botCount}
                        onChange={(e) => handleBotCountChange(Number(e.target.value))}
                        className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>
                  ) : (
                    <div className="flex justify-between items-center bg-black/25 p-3 rounded-xl border border-slate-800 text-xs font-sans">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5 text-indigo-400" /> Bots Status
                      </span>
                      <span className={`font-semibold ${botCount > 0 ? 'text-indigo-400' : 'text-slate-500'}`}>
                        {botCount > 0 ? `${botCount} Bots Enabled` : 'Disabled'}
                      </span>
                    </div>
                  )}
                </div>

                {/* Progress / Status & Primary Actions */}
                <div className="space-y-4 font-sans mt-auto">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-slate-400">Lobby Progress:</span>
                      <span className="text-white font-semibold text-[11px]">{matchmakingStatus}</span>
                    </div>
                    <div className="w-full bg-slate-900 rounded-full h-1.5 border border-slate-850 overflow-hidden">
                      <div
                        className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full rounded-full transition-all duration-300 ease-out"
                        style={{ width: `${matchmakingProgress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2 pt-2">
                    {isLobbyHost ? (
                      <button
                        onClick={handleStartGameFromLobby}
                        disabled={lobbyPlayers.length < 2}
                        className={`w-full py-3 bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white rounded-2xl text-xs font-bold uppercase tracking-widest transition duration-200 active:scale-[0.98] select-none flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(16,185,129,0.2)]
                          ${lobbyPlayers.length < 2 ? 'opacity-50 cursor-not-allowed shadow-none' : 'cursor-pointer'}`}
                      >
                        <Play className="w-4 h-4" /> Start Match
                      </button>
                    ) : (
                      <div className="text-center py-2.5 px-4 bg-slate-900/60 border border-slate-850 rounded-xl text-xs text-slate-400 font-semibold animate-pulse">
                        Waiting for host to start...
                      </div>
                    )}

                    <button
                      onClick={() => {
                        setCurrentScreen('landing');
                      }}
                      className="w-full py-2.5 bg-slate-800/80 hover:bg-slate-700/80 text-slate-350 hover:text-white rounded-xl text-xs font-semibold select-none cursor-pointer border border-slate-750/50 transition active:scale-95 text-center"
                    >
                      Cancel & Exit
                    </button>
                  </div>
                </div>

              </div>

            </div>

          </div>
        </main>

        <footer className="text-center text-xs text-slate-500 select-none z-10">
          <p>© 2026 Texas Hold'em Pro. Simulated secure multiplayer lobbies.</p>
        </footer>
      </div>
    );
  };

  // Helper to advance street
  const advanceToNextStreet = (currentGameState: GameState) => {
    const updatedPlayers = currentGameState.players.map(p => ({
      ...p,
      currentBet: 0, // Reset individual bet tokens on street transition
      lastAction: p.isFolded ? 'FOLD' : '',
    }));

    let nextStreet: GameStreet = 'PRE_FLOP';
    let newCommunity = [...currentGameState.communityCards];
    let newDeck = [...currentGameState.deck];

    if (currentGameState.street === 'PRE_FLOP') {
      // Deal Flop (3 cards)
      newDeck.pop(); // Burn card
      newCommunity.push(newDeck.pop()!, newDeck.pop()!, newDeck.pop()!);
      nextStreet = 'FLOP';
      notify('Preflop betting ended. Dealing the Flop...');
    } else if (currentGameState.street === 'FLOP') {
      // Deal Turn (1 card)
      newDeck.pop(); // Burn card
      newCommunity.push(newDeck.pop()!);
      nextStreet = 'TURN';
      notify('Flop betting ended. Dealing the Turn...');
    } else if (currentGameState.street === 'TURN') {
      // Deal River (1 card)
      newDeck.pop(); // Burn card
      newCommunity.push(newDeck.pop()!);
      nextStreet = 'RIVER';
      notify('Turn betting ended. Dealing the River...');
    } else if (currentGameState.street === 'RIVER') {
      nextStreet = 'SHOWDOWN';
      handleShowdown(currentGameState);
      return;
    }

    // After blind bets etc inside streets, standard turn to act starts clockwise from dealer
    const firstToActIdx = findNextActiveIndex(updatedPlayers, currentGameState.dealerIndex);

    setGameState(prev => ({
      ...prev,
      players: updatedPlayers,
      deck: newDeck,
      communityCards: newCommunity,
      street: nextStreet,
      currentBet: 0,
      activePlayerIndex: firstToActIdx,
    }));
  };

  // Determine standard winner at Showdown
  const handleShowdown = (currentGameState: GameState) => {
    const activePlayers = currentGameState.players.filter(p => p.isActive && !p.isFolded);

    if (activePlayers.length === 0) return;

    // Get evaluation for everyone still in
    const evaluations = activePlayers.map(p => {
      const evalResult = evaluate7CardHand(p.cards, currentGameState.communityCards);
      return {
        playerId: p.id,
        score: evalResult.score,
        labelText: evalResult.label,
        type: evalResult.type,
      };
    });

    // Find highest score
    let highestScore = -1;
    evaluations.forEach(ev => {
      if (ev.score > highestScore) {
        highestScore = ev.score;
      }
    });

    // Handle split pots if scores match
    const winningEvals = evaluations.filter(ev => ev.score === highestScore);
    const winnerIds = winningEvals.map(ev => ev.playerId);

    const winningHandsMap: Record<string, string> = {};
    evaluations.forEach(ev => {
      winningHandsMap[ev.playerId] = ev.labelText;
    });

    const shareOfPot = Math.floor(currentGameState.pot / winnerIds.length);

    // Credit winner balances
    const finalPlayers = currentGameState.players.map(p => {
      if (winnerIds.includes(p.id)) {
        return {
          ...p,
          balance: p.balance + shareOfPot,
          lastAction: 'WINNER',
        };
      }
      return p;
    });

    const winnerNames = finalPlayers.filter(p => winnerIds.includes(p.id)).map(p => p.name).join(', ');

    setGameState(prev => ({
      ...prev,
      players: finalPlayers,
      street: 'SHOWDOWN',
      winnerIds,
      winningHands: winningHandsMap,
    }));

    setShowCardsFaceUp(true);
    notify(`Showdown! Winner: ${winnerNames} with ${winningEvals[0]?.labelText}!`);
  };

  const findNextActiveIndex = (playersList: Player[], startIdx: number): number => {
    const size = playersList.length;
    for (let i = 1; i <= size; i++) {
      const idx = (startIdx + i) % size;
      if (playersList[idx].isActive && !playersList[idx].isFolded && playersList[idx].balance > 0) {
        return idx;
      }
    }
    return startIdx; // default backup
  };

  // Perform standard human or bot player move activity
  const handlePlayerAction = (actionType: 'fold' | 'check' | 'call' | 'raise', amount: number) => {
    const currentIdx = gameState.activePlayerIndex;
    const player = gameState.players[currentIdx];

    if (!player) return;

    let updatedPlayers = [...gameState.players];
    let addedToPot = 0;
    let newCurrentBet = gameState.currentBet;
    let actionLabel = actionType.toUpperCase();

    if (actionType === 'fold') {
      updatedPlayers[currentIdx] = {
        ...player,
        isFolded: true,
        lastAction: 'FOLD',
      };
    } else if (actionType === 'check') {
      updatedPlayers[currentIdx] = {
        ...player,
        lastAction: 'CHECK',
      };
    } else if (actionType === 'call') {
      const callCost = amount;
      updatedPlayers[currentIdx] = {
        ...player,
        balance: player.balance - callCost,
        currentBet: player.currentBet + callCost,
        totalBetThisHand: player.totalBetThisHand + callCost,
        lastAction: 'CALL',
      };
      addedToPot = callCost;
    } else if (actionType === 'raise') {
      const raiseDifference = amount - player.currentBet;
      updatedPlayers[currentIdx] = {
        ...player,
        balance: player.balance - raiseDifference,
        currentBet: amount,
        totalBetThisHand: player.totalBetThisHand + raiseDifference,
        lastAction: `RAISE ${amount}`,
      };
      addedToPot = raiseDifference;
      newCurrentBet = amount;
    }

    // Put chips in central pot instantly
    const nextPotSize = gameState.pot + addedToPot;

    // Check if betting round for this street is complete
    // Complete if: everyone active & unfolded has either checked or matched the currentBet
    const activeUnfoldedPlayers = updatedPlayers.filter(p => p.isActive && !p.isFolded);
    const roundComplete = activeUnfoldedPlayers.every(p => {
      // If someone has not acted at all or has not matched high bet, round is open
      return p.currentBet === newCurrentBet || p.isAllIn;
    });

    const nextState = {
      ...gameState,
      players: updatedPlayers,
      pot: nextPotSize,
      currentBet: newCurrentBet,
    };

    if (roundComplete && activeUnfoldedPlayers.length > 1) {
      advanceToNextStreet(nextState);
    } else if (activeUnfoldedPlayers.length === 1) {
      // Everyone folded except one player, pay them pot!
      const solitaryWinner = activeUnfoldedPlayers[0];
      const rewardedPlayers = updatedPlayers.map(p => {
        if (p.id === solitaryWinner.id) {
          return {
            ...p,
            balance: p.balance + nextPotSize,
            lastAction: 'WINNER',
          };
        }
        return p;
      });

      setGameState({
        ...nextState,
        players: rewardedPlayers,
        winnerIds: [solitaryWinner.id],
        street: 'END_HAND',
      });
      notify(`${solitaryWinner.name} wins ${nextPotSize.toLocaleString()} chips because everyone else folded!`);
    } else {
      // Simply move to next player's turn clockwise
      const nextPlayerIdx = findNextActiveIndex(updatedPlayers, currentIdx);
      setGameState({
        ...nextState,
        activePlayerIndex: nextPlayerIdx,
      });
    }
  };

  // Bot Turn Automation Handler Loop
  useEffect(() => {
    const activePlayer = gameState.players[gameState.activePlayerIndex];
    if (!activePlayer) return;

    if (gameState.street === 'SHOWDOWN' || gameState.street === 'END_HAND') return;

    // Ignore if active player is the user (Seat 0/Human)
    if (!activePlayer.isBot) return;

    // Trigger AI bots simulation move step
    if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);

    botTurnTimeoutRef.current = setTimeout(() => {
      const decision = getBotAction(activePlayer, gameState);
      handlePlayerAction(decision.action, decision.amount);
    }, gameSpeed);

    return () => {
      if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);
    };
  }, [gameState.activePlayerIndex, gameState.street]);

  // Active user action bridge
  const handleUserAction = (type: 'fold' | 'check' | 'call' | 'raise', amount: number) => {
    // Guard against playing bot turns
    const activePlayer = gameState.players[gameState.activePlayerIndex];
    if (activePlayer && activePlayer.isBot) return;

    handlePlayerAction(type, amount);
  };

  const humanPlayer = gameState.players[0];

  if (currentScreen === 'landing') {
    return renderLandingPage();
  }

  if (currentScreen === 'matchmaking') {
    return renderMatchmakingPage();
  }

  return (
    <div 
      className="min-h-screen text-[#e2e8f0] pb-10 font-sans flex flex-col justify-between overflow-x-hidden relative"
      style={{ background: 'radial-gradient(circle at center, #1e232b 0%, #0f1115 100%)' }}
    >

      {/* OVERHEAD CONTROL AND SETTINGS HEADER BAR */}
      <header className="w-full bg-black/40 border-b border-[#374151]/40 px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xl z-50 backdrop-blur-sm">
        
        {/* Title branding on left */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);
              setCurrentScreen('landing');
            }}
            className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center shadow-[0_0_10px_rgba(16,185,129,0.15)] hover:scale-105 active:scale-95 transition select-none cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-emerald-400" />
          </button>
          <div>
            <h1 className="font-display font-black text-[#f1f5f9] tracking-wider text-base md:text-lg uppercase">
              Texas Hold'em <span className="text-emerald-400">Pro</span>
            </h1>
            <p className="text-[10px] text-slate-400">
              {gameMode === 'multiplayer' 
                ? 'Multiplayer Cash Table' 
                : 'Single Player Training'}
            </p>
          </div>
        </div>

        {/* Dynamic active player configuration buttons (2-8) - Only in Single Player */}
        {gameMode === 'single' ? (
          <div id="player-count-settings" className="flex items-center gap-2 bg-[#172237] py-1 px-1.5 rounded-lg border border-slate-700/60 shadow-inner">
            <span className="text-[10px] text-indigo-300 uppercase font-sans font-bold px-2 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Seating:
            </span>
            {[2, 3, 4, 5, 6, 7, 8].map((size) => (
              <button
                key={size}
                onClick={() => {
                  setActivePlayerSize(size);
                }}
                className={`w-7 h-7 text-xs font-bold rounded flex items-center justify-center transition active:scale-90 select-none cursor-pointer
                  ${activePlayerSize === size
                    ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-950/40'
                    : 'bg-slate-800/50 text-slate-300 hover:bg-slate-800'}`}
              >
                {size}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-[#1b1e24] py-1 px-3.5 rounded-lg border border-slate-700/40 text-[10px] font-sans font-bold text-slate-300">
            <span className="text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 animate-pulse" /> Simulated Multiplayer (8-Max)
            </span>
          </div>
        )}

        {/* Action controllers on the right to toggle interactive modes */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowHistory(true)}
            className="py-1.5 px-3 rounded text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 border border-slate-700/60 bg-slate-800/80 text-slate-200 hover:bg-slate-700 cursor-pointer select-none"
          >
            <History className="w-3.5 h-3.5 text-amber-400" /> History
          </button>
          
          <button
            onClick={() => {
              if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);
              setCurrentScreen('landing');
            }}
            className="py-1.5 px-3 rounded text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 border border-red-900/40 bg-red-950/60 text-red-200 hover:bg-red-900/80 cursor-pointer select-none"
          >
            Leave Table
          </button>
        </div>

      </header>

      {/* FLOATING ACTION NOTIFICATION ALERT RIBBON */}
      {showNotification && (
        <div className="w-[94%] max-w-4xl mx-auto mt-4 px-4 py-2.5 bg-indigo-950/95 border border-indigo-500/30 rounded-xl shadow-lg flex items-center gap-2.5 animate-fade-in z-40 text-indigo-100 text-xs text-center justify-center">
          <AlertCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-sans font-semibold tracking-wide">
            {showNotification}
          </span>
        </div>
      )}

      {/* PERSISTENT HEADER TOP-LEFT LOGOS FROM SCREENSHOT IMAGE */}
      {/* 91,114,875 chip indicator block and neon subtitles */}
      <div className="w-[94%] max-w-5xl mx-auto relative flex justify-between items-start pt-6 z-30 select-none">
        
        {/* Left Side Jackpot / Level score and Title text */}
        <div className="flex flex-col gap-1.5">

          {/* Texas Holdem No Limit headings */}
          <div className="flex flex-col ml-0.5 leading-none">
            <span className="font-display font-extrabold text-[#f8fafc] text-sm md:text-base tracking-[0.15em] uppercase">
              Texas Hold'em
            </span>
            <span className="font-display font-black text-sky-400 text-[10px] md:text-[11px] tracking-widest uppercase mt-0.5" style={{ textShadow: '0 0 6px rgba(56,189,248,0.5)' }}>
              No Limit
            </span>
          </div>
        </div>

        {/* Right Side Game Speed adjustments and level controller */}
        <div className="flex flex-col items-end gap-1 font-mono text-[10px] text-slate-400 bg-slate-950/75 px-3 py-1.5 rounded-lg border border-slate-900 shadow">
          <div className="flex items-center gap-1.5">
            <span>Game street:</span>
            <span className="text-emerald-400 font-bold">{gameState.street}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Deal speed:</span>
            <select
              value={gameSpeed}
              onChange={(e) => setGameSpeed(Number(e.target.value))}
              className="bg-slate-900 border border-slate-700/50 rounded px-1.5 py-0.2 text-[10px] font-bold text-[#e2e8f0]"
            >
              <option value={3000}>3s (Tranquil)</option>
              <option value={2000}>2s (Standard)</option>
              <option value={1000}>1s (Turbo)</option>
              <option value={400}>0.4s (Hyper)</option>
            </select>
          </div>
        </div>

      </div>

      {/* CORE 3D POKER TABLE VISUAL CANVAS CONTAINER */}
      <main className="flex-1 w-full flex items-center justify-center py-2 md:py-4">
        <PokerTable
          gameState={gameState}
          onAction={handleUserAction}
          showCardsFaceUp={showCardsFaceUp}
        />
      </main>

      {/* USER INTERACTION CONTROL DESK AT THE BOTTOM */}
      <footer className="w-full px-4 mb-2 z-30">
        
        {gameState.street === 'SHOWDOWN' || gameState.street === 'END_HAND' ? (
          // Winner showcase layout
          <div className="w-full max-w-md mx-auto flex flex-col items-center justify-center p-4 bg-gradient-to-b from-[#0e1726]/95 to-[#0b111e]/95 border-2 border-amber-500/40 rounded-2xl shadow-2xl animate-fade-in text-center">
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border-2 border-amber-400/80 text-amber-400 flex items-center justify-center mb-2 shadow animate-bounce">
              <Coins className="w-6 h-6" />
            </div>
            <h3 className="text-amber-300 font-display font-black text-base md:text-lg tracking-wide uppercase">
              Hand Completed!
            </h3>
            
            {gameState.winnerIds.length > 0 ? (
              <p className="text-xs text-slate-300 mt-1 max-w-sm font-sans">
                Winner: <span className="font-bold text-white">{gameState.players.filter(p => gameState.winnerIds.includes(p.id)).map(p => p.name).join(', ')}</span>
                {gameState.street === 'SHOWDOWN' && (
                  <>
                    <br />
                    <span>with </span>
                    <span className="font-bold text-amber-400">{gameState.winningHands[gameState.winnerIds[0]]}</span>
                  </>
                )}
              </p>
            ) : null}

            <button
              onClick={handleDealNewHand}
              className="mt-4 px-6 py-2 bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white rounded-xl text-xs font-bold tracking-wider select-none cursor-pointer flex items-center gap-1.5 shadow"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Start Next Hand
            </button>
          </div>
        ) : !humanPlayer || humanPlayer.isFolded ? (
          // If the player folded or we are awaiting interactive play triggers
          <div className="w-full max-w-sm mx-auto p-4 bg-slate-950/80 border border-slate-900 rounded-2xl text-center select-none shadow-xl backdrop-blur">
            <p className="text-xs text-slate-400 font-sans font-medium">
              You have folded. Bots are completing actions. Sit back or deal another turn!
            </p>
          </div>
        ) : gameState.players[gameState.activePlayerIndex]?.id !== humanPlayer.id ? (
          // If it is bot turn timer progress indicator
          <div className="w-full max-w-xs mx-auto p-3.5 bg-black/60 rounded-2xl text-center border border-slate-800 shadow-xl select-none flex items-center justify-center gap-3 animate-pulse">
            <RefreshCw className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
            <span className="text-xs font-mono text-slate-300 font-semibold tracking-wider">
              {gameState.players[gameState.activePlayerIndex]?.name}'s turn...
            </span>
          </div>
        ) : (
          // Human turn active console controls
          <PokerControls
            gameState={gameState}
            activePlayer={humanPlayer}
            onAction={handleUserAction}
          />
        )}

      </footer>

      {/* HAND HISTORY MODAL / SLIDE-OVER */}
      {showHistory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#111827]/95 border border-slate-800 rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col shadow-2xl relative overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400">
                <History className="w-5 h-5" />
                <h3 className="font-display font-black text-sm md:text-base uppercase tracking-wide">
                  Hand History Log
                </h3>
              </div>
              <button
                onClick={() => setShowHistory(false)}
                className="text-slate-400 hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content list */}
            <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-2 font-mono text-xs text-slate-300">
              {historyLog.length === 0 ? (
                <div className="text-center text-slate-500 py-8 font-sans">
                  No actions logged yet in this hand.
                </div>
              ) : (
                historyLog.map((log, idx) => (
                  <div key={idx} className="py-1.5 border-b border-slate-900/50 flex gap-2.5 items-start">
                    <span className="text-slate-500 shrink-0 select-none">[{idx + 1}]</span>
                    <span className="leading-relaxed text-left">{log}</span>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-slate-800/80 bg-black/20 flex justify-end">
              <button
                onClick={() => setShowHistory(false)}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold select-none cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
