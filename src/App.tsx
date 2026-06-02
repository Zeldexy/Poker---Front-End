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
import { Coins, RotateCcw, Play, Eye, Users, RefreshCw, AlertCircle } from 'lucide-react';

// Screenshot state config values
const SCREENSHOT_COMMUNITY: Card[] = [
  { suit: 's', rank: 14 }, // Ace of spades
  { suit: 'd', rank: 3 },  // 3 of diamonds
  { suit: 'c', rank: 4 },  // 4 of clubs
  { suit: 'h', rank: 14 }, // Ace of hearts
];

export default function App() {
  // Config state
  const [activePlayerSize, setActivePlayerSize] = useState<number>(8);
  const [isLiveMode, setIsLiveMode] = useState<boolean>(false);
  const [gameSpeed, setGameSpeed] = useState<number>(2000); // ms delay for bot turns
  const [showNotification, setShowNotification] = useState<string>('Welcome to Texas Hold\'em! Displaying screenshot scenario. Enable Live Mode to play!');

  // Game state
  const [gameState, setGameState] = useState<GameState>({
    players: [],
    deck: [],
    communityCards: [],
    street: 'PRE_FLOP',
    pot: 16415,
    currentBet: 0,
    activePlayerIndex: 0, // Mega Bullets/active
    dealerIndex: 1, // Dazzling C... has the button
    smallBlind: 50,
    bigBlind: 100,
    winnerIds: [],
    winningHands: {},
    handCount: 1,
  });

  const [showCardsFaceUp, setShowCardsFaceUp] = useState<boolean>(false);
  const botTurnTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize App with exact screenshot matching values
  const loadScreenshotScenario = (numPlayers: number) => {
    if (botTurnTimeoutRef.current) {
      clearTimeout(botTurnTimeoutRef.current);
    }

    // Set folded configurations matching screenshot exactly for 8 players
    const playersToCreate: Player[] = PRESETS_PLAYERS.slice(0, numPlayers).map((p, idx) => {
      // Determine starting setups derived from screenshot:
      let isFolded = false;
      let balance = 10400;
      let currentBet = 0;
      let lastAction = '';
      let timeRemaining = 15;

      // Card distributions matching
      let cards: Card[] = [];
      if (p.avatarId === 'active_player') {
        // Mega Bullets (Ac, 3c)
        cards = [
          { suit: 'c', rank: 14 },
          { suit: 'c', rank: 3 },
        ];
        timeRemaining = 72; // Timer ribbon
      } else if (p.avatarId === 'lulu_p') {
        cards = [
          { suit: 's', rank: 10 },
          { suit: 'h', rank: 10 },
        ];
        currentBet = 53; // bet badge
      } else if (p.avatarId === 'joe_r') {
        cards = [
          { suit: 'h', rank: 11 },
          { suit: 'd', rank: 12 },
        ];
        currentBet = 7;
      } else if (p.avatarId === 'texas_gravy') {
        cards = [
          { suit: 'c', rank: 8 },
          { suit: 'd', rank: 9 },
        ];
        currentBet = 3;
      } else {
        // Other players are folded on load to mimic picture
        isFolded = true;
        // Assign bet badge matching values
        if (p.avatarId === 'lefty_c') currentBet = 4;
        if (p.avatarId === 'cash_bucks') currentBet = 49;
        if (p.avatarId === 'cool_express_curly') currentBet = 22;
        if (p.avatarId === 'dazzling_c') currentBet = 14;
      }

      return {
        id: `player_${idx}_${p.name.slice(0, 3)}`,
        name: p.name,
        avatarId: p.avatarId,
        balance,
        cards,
        isFolded,
        isAllIn: false,
        currentBet,
        totalBetThisHand: currentBet,
        lastAction,
        isBot: p.isBot,
        isActive: true,
        timeRemaining,
      };
    });

    // Make sure we have at least one human player at bottom
    if (playersToCreate.length > 0) {
      playersToCreate[0].isBot = false;
      playersToCreate[0].isActive = true;
    }

    setGameState({
      players: playersToCreate,
      deck: createDeck(),
      communityCards: SCREENSHOT_COMMUNITY,
      street: 'TURN', // 4 cards face up, 5th slot empty is the River awaiting or Turn complete
      pot: 16415,
      currentBet: 53,
      activePlayerIndex: 0, // Mega Bullets turn
      dealerIndex: 1, // Dazzling C... has the button
      smallBlind: 50,
      bigBlind: 100,
      winnerIds: [],
      winningHands: {},
      handCount: 1,
    });
    setShowCardsFaceUp(false);
    setIsLiveMode(false);
    notify('Screenshot scenario loaded. Click "Interactive Live Mode" to deal a brand-new play-ready hand!');
  };

  // Run on initial load
  useEffect(() => {
    loadScreenshotScenario(activePlayerSize);
    return () => {
      if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);
    };
  }, [activePlayerSize]);

  const notify = (msg: string) => {
    setShowNotification(msg);
    setTimeout(() => {
    }, 4500);
  };

  // Start a fresh Live Hand
  const handleDealNewHand = () => {
    if (botTurnTimeoutRef.current) clearTimeout(botTurnTimeoutRef.current);

    const fullDeck = shuffleDeck(createDeck());
    const playersToCreate = PRESETS_PLAYERS.slice(0, activePlayerSize).map((p, idx) => {
      // Deal 2 hole cards from deck
      const dealtCards = [fullDeck.pop()!, fullDeck.pop()!];
      return {
        id: `player_live_${idx}`,
        name: p.name,
        avatarId: p.avatarId,
        balance: 10400,
        cards: dealtCards,
        isFolded: false,
        isAllIn: false,
        currentBet: 0,
        totalBetThisHand: 0,
        lastAction: '',
        isBot: p.isBot,
        isActive: true,
        timeRemaining: 15,
      };
    });

    // Ensure Seat 0 is the non-bot user
    playersToCreate[0].isBot = false;

    // Small blind & Big blind indexes
    const dealerIdx = Math.floor(Math.random() * activePlayerSize);
    const sbIdx = (dealerIdx + 1) % activePlayerSize;
    const bbIdx = (dealerIdx + 2) % activePlayerSize;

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
    const utgIdx = (dealerIdx + 3) % activePlayerSize;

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
    setIsLiveMode(true);
    notify(`Hand #${gameState.handCount + 1} dealt! Preflop action is on ${playersToCreate[utgIdx].name}.`);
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
    // Escape loop if not in Live simulation mode
    if (!isLiveMode) return;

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
  }, [isLiveMode, gameState.activePlayerIndex, gameState.street]);

  // Active user action bridge
  const handleUserAction = (type: 'fold' | 'check' | 'call' | 'raise', amount: number) => {
    // Guard against playing bot turns
    const activePlayer = gameState.players[gameState.activePlayerIndex];
    if (activePlayer && activePlayer.isBot) return;

    handlePlayerAction(type, amount);
  };

  const humanPlayer = gameState.players[0];

  return (
    <div 
      className="min-h-screen text-[#e2e8f0] pb-10 font-sans flex flex-col justify-between overflow-x-hidden"
      style={{ background: 'radial-gradient(circle at center, #1e232b 0%, #0f1115 100%)' }}
    >

      {/* OVERHEAD CONTROL AND SETTINGS HEADER BAR */}
      <header className="w-full bg-black/40 border-b border-[#374151]/40 px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3 shadow-xl z-50 backdrop-blur-sm">
        
        {/* Title branding on left */}
        <div className="flex items-center gap-3">
          <div>
            <h1 className="font-display font-black text-[#f1f5f9] tracking-wider text-base md:text-lg uppercase">
              Texas Hold'em <span className="text-emerald-400">Pro</span>
            </h1>
            <p className="text-[10px] text-slate-400">Interactive Visual Layout Shell</p>
          </div>
        </div>

        {/* Dynamic active player configuration buttons (2-8) */}
        <div id="player-count-settings" className="flex items-center gap-2 bg-[#172237] py-1 px-1.5 rounded-lg border border-slate-700/60 shadow-inner">
          <span className="text-[10px] text-indigo-300 uppercase font-sans font-bold px-2 flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Seating:
          </span>
          {[2, 3, 4, 5, 6, 7, 8].map((size) => (
            <button
              key={size}
              onClick={() => {
                setActivePlayerSize(size);
                loadScreenshotScenario(size);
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

        {/* Action controllers on the right to toggle interactive modes */}
        <div className="flex items-center gap-2.5">
          {/* Static screenshot demo match button */}
          <button
            onClick={() => loadScreenshotScenario(activePlayerSize)}
            className={`py-1.5 px-3 rounded text-xs font-semibold flex items-center gap-1.5 transition active:scale-95 border cursor-pointer select-none
              ${!isLiveMode
                ? 'bg-slate-700/90 border-slate-500/40 text-white font-bold'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-850'}`}
          >
            <Eye className="w-3.5 h-3.5" /> Replica Preset
          </button>

          {/* New Hand Deal Interactive play trigger */}
          <button
            onClick={handleDealNewHand}
            className={`py-1.5 px-3 rounded text-xs font-bold flex items-center gap-1.5 transition active:scale-95 border cursor-pointer select-none
              ${isLiveMode
                ? 'bg-gradient-to-b from-amber-500 to-amber-600 text-[#090d16] border-amber-400 font-extrabold shadow-md shadow-amber-950/40'
                : 'bg-indigo-950/80 border-indigo-500/40 text-indigo-200 hover:bg-indigo-900'}`}
          >
            <Play className="w-3.5 h-3.5" /> Interactive Play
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
          {/* Big Black glossy badge showing huge number */}
          <div
            className="flex items-center gap-2 px-3 py-1 bg-black/85 border border-[#1e293b]/50 rounded-xl shadow-xl leading-none select-none"
            style={{
              boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5), inset 0 2px 4px rgba(255,255,255,0.1)',
            }}
          >
            {/* Red visual spacer token */}
            <div className="w-4 h-4 rounded-full bg-gradient-to-tr from-red-600 to-red-400 border border-white/40 shadow shadow-black flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
            </div>
            <span className="font-display font-black text-white text-base md:text-lg tracking-wider">
              91, 114, 875
            </span>
          </div>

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

        {/* Right Side Game Speed adjustments and level controller (only shown in Live Mode) */}
        {isLiveMode && (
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
        )}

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
              {!isLiveMode
                ? 'Showing replica screen template. Click "Interactive Play Actions" in header to play a real game!'
                : 'You have folded. Bots are completing actions. Sit back or deal another turn!'}
            </p>
            
            {!isLiveMode && (
              <button
                onClick={handleDealNewHand}
                className="mt-3.5 px-4 py-2 bg-indigo-950 hover:bg-indigo-900 text-indigo-200 text-xs font-bold rounded-lg border border-indigo-400/30 select-none cursor-pointer"
              >
                Launch Fully Interactive Game
              </button>
            )}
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

    </div>
  );
}
