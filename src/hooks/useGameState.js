import { useState, useEffect } from 'react';
import { supabase } from '../supabaseClient';
import { getReachableSpaces, getCategoryIndexFromSpace, getSpecialSpaceType } from '../utils/boardGraph';
import { getRandomQuestion } from '../utils/questions';

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];
const PLAYER_COLORS = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

export function useGameState(isAdmin, showToast, globalOptions, setGlobalOptions) {
  const [players, setPlayers] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);
  const [diceRoll, setDiceRoll] = useState(null);
  const [reachableSpaces, setReachableSpaces] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [currentWinner, setCurrentWinner] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [devMode, setDevMode] = useState(false);
  const [currentGameId, setCurrentGameId] = useState(null);
  const [started, setStarted] = useState(false);
  const [isRolling, setIsRolling] = useState(false);
  const [allDBPlayers, setAllDBPlayers] = useState([]);
  const [savedGames, setSavedGames] = useState([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [duelState, setDuelState] = useState({
    isActive: false,
    challengerId: null,
    opponentId: null,
    categoryIndex: null,
    isOpponentTurn: false
  });

  const [flyingCoins, setFlyingCoins] = useState([]);

  const fetchAllDBPlayers = async () => {
    const { data } = await supabase.from('players').select('*').order('name');
    if (data) setAllDBPlayers(data);
  };

  const fetchGames = async () => {
    if (!isAdmin) return;
    setGamesLoading(true);
    const { data, error } = await supabase.from('games').select('*').eq('is_finished', false).order('created_at', { ascending: true });
    if (data) {
      const { data: allPlayers } = await supabase.from('players').select('id, name, avatar_url, color');
      if (allPlayers) {
        const enrichedGames = data.map(game => ({
          ...game,
          players_state: game.players_state.map(p => {
            const profile = allPlayers.find(ap => ap.id === p.id);
            return { ...p, ...profile };
          })
        }));
        setSavedGames(enrichedGames);
      } else {
        setSavedGames(data);
      }
    }
    setGamesLoading(false);
  };

  const syncPlayerStats = async (p) => {
    if (!isAdmin) return;
    const { data: dbP } = await supabase.from('players').select('coins, correct_answers, wrong_answers').eq('id', p.id).single();
    if (dbP) {
      await supabase.from('players').update({ 
        coins: (dbP.coins || 0) + (p.coins || 0),
        correct_answers: (dbP.correct_answers || 0) + (p.correct_answers || 0),
        wrong_answers: (dbP.wrong_answers || 0) + (p.wrong_answers || 0)
      }).eq('id', p.id);
      fetchAllDBPlayers();
    }
  };

  const handleSaveGame = async (silent = false, optionsOverride = null) => {
    if (!isAdmin || players.length === 0) return;
    const sessionPlayers = players.map(p => ({
      id: p.id, position: p.position, wedges: p.wedges, coins: p.coins,
      correct_answers: p.correct_answers, wrong_answers: p.wrong_answers,
      difficulty: p.difficulty, hasFinished: p.hasFinished
    }));
    const gameState = {
      players_state: sessionPlayers,
      turn_index: turnIndex,
      options_state: {
        ...(optionsOverride || globalOptions),
        started: started
      },
      updated_at: new Date().toISOString()
    };
    let error;
    if (currentGameId) {
      const { error: err } = await supabase.from('games').update(gameState).eq('id', currentGameId);
      error = err;
    } else {
      const { data, error: err } = await supabase.from('games').insert({ ...gameState, is_finished: false }).select();
      if (data && data[0]) setCurrentGameId(data[0].id);
      error = err;
    }
    if (error) {
      if (!silent) alert("Failed to save game: " + error.message);
    } else {
      if (!silent) showToast("Game saved successfully! 💾");
      fetchGames();
    }
  };

  const handleLoadGame = async (game) => {
    const playerIds = game.players_state.map(p => p.id);
    const { data: latestProfiles } = await supabase.from('players').select('*').in('id', playerIds);
    if (latestProfiles) {
      const mergedPlayers = game.players_state.map(savedP => {
        const latestP = latestProfiles.find(lp => lp.id === savedP.id);
        return { ...(latestP || {}), ...savedP };
      });
      setPlayers(mergedPlayers);
    } else {
      setPlayers(game.players_state);
    }
    setTurnIndex(game.turn_index);
    if (game.options_state && Object.keys(game.options_state).length > 0) {
      setGlobalOptions(game.options_state);
    }
    setStarted(true);
    setCurrentGameId(game.id);
    showToast("Game loaded! 📂");
  };

  const nextTurn = () => {
    setTurnIndex((prev) => {
      let nextIdx = (prev + 1) % players.length;
      let attempts = 0;
      while (players[nextIdx].hasFinished && attempts < players.length) {
        nextIdx = (nextIdx + 1) % players.length;
        attempts++;
      }
      return nextIdx;
    });
    setDiceRoll(null);
    setReachableSpaces([]);
    setActiveQuestion(null);
  };

  const handleRoll = (val) => {
    setStarted(true);
    setDiceRoll(val);
    const currentPlayer = players[turnIndex];
    const reachable = getReachableSpaces(currentPlayer.position, val);
    setReachableSpaces(reachable);
  };

  const handleSpaceClick = (spaceId) => {
    if (!reachableSpaces.includes(spaceId)) return;
    setPlayers(prev => prev.map((p, i) => i === turnIndex ? { ...p, position: spaceId } : p));
    setReachableSpaces([]);
    const specialType = getSpecialSpaceType(spaceId);
    if (specialType === 'roll-again') {
      setDiceRoll(null);
      setReachableSpaces([]);
      return;
    }
    if (specialType === 'duel') {
      setActiveQuestion(null);
      setDiceRoll(null);
      // Trigger Duel Selection UI instead of nextTurn()
      setDuelState(prev => ({ ...prev, isActive: true, challengerId: players[turnIndex].id }));
      return;
    }
    const currentPlayer = players[turnIndex];
    let categoryIndex, color;
    if (spaceId === 'hub' && currentPlayer.wedges.length === 6) {
      categoryIndex = Math.floor(Math.random() * 6);
      color = CATEGORIES[categoryIndex];
    } else {
      categoryIndex = getCategoryIndexFromSpace(spaceId);
      color = CATEGORIES[categoryIndex];
    }
    const questionObj = getRandomQuestion(color, currentPlayer.difficulty || 'adult');
    setActiveQuestion({ 
      categoryIndex, 
      difficulty: currentPlayer.difficulty || 'adult',
      questionObj,
      isFinalQuestion: spaceId === 'hub' && currentPlayer.wedges.length === 6
    });
  };

  const startDuel = (opponentId, categoryIndex) => {
    const challenger = players[turnIndex];
    setDuelState({
      isActive: true,
      challengerId: challenger.id,
      opponentId: opponentId,
      categoryIndex: categoryIndex,
      isOpponentTurn: false
    });
    
    // Trigger first question for challenger
    const color = CATEGORIES[categoryIndex];
    const questionObj = getRandomQuestion(color, challenger.difficulty || 'adult');
    setActiveQuestion({ 
      categoryIndex, 
      difficulty: challenger.difficulty || 'adult',
      questionObj,
      isDuel: true,
      duelPlayerId: challenger.id
    });
  };

  const handleCorrect = (secondsLeft = 0) => {
    const isDuel = activeQuestion.isDuel;
    const duelPlayerId = activeQuestion.duelPlayerId;
    const categoryIndex = activeQuestion.categoryIndex;
    
    const targetPlayerIndex = isDuel 
      ? players.findIndex(p => p.id === duelPlayerId)
      : turnIndex;
    
    const targetPlayer = players[targetPlayerIndex];
    if (targetPlayerIndex === -1) return;

    let earnedCoins = 0;
    if (isDuel) {
      // Duel rewards: 100 for multi, 200 for single
      earnedCoins = duelState.opponentId ? 100 : 200;
    } else if (secondsLeft > 0 && !activeQuestion.isSkipped) {
      earnedCoins = Math.floor((secondsLeft / globalOptions.questionTimeout) * 50);
    }

    let winBonus = 0;
    if (activeQuestion.isFinalQuestion && !isDuel) {
      const positionBonuses = [1500, 750, 300, 150, 100, 50];
      const finishPosition = (leaderboard?.length || 0) + 1;
      winBonus = positionBonuses[finishPosition - 1] || 50;
    }
    const totalEarnedCoins = earnedCoins + winBonus;

    if (totalEarnedCoins > 0) {
      const cardEl = document.querySelector('.question-card');
      if (cardEl) {
        const rect = cardEl.getBoundingClientRect();
        setFlyingCoins(prev => [...prev, {
          id: Date.now() + Math.random(), amount: totalEarnedCoins,
          startX: rect.left + rect.width / 2,
          startY: rect.top + rect.height / 2,
          targetId: targetPlayer.id
        }]);
      }
    }

    setPlayers((prev) => {
      const newPlayers = [...prev];
      const p = { ...newPlayers[targetPlayerIndex] };
      p.correct_answers = (p.correct_answers || 0) + 1;
      if (totalEarnedCoins > 0) p.coins = (p.coins || 0) + totalEarnedCoins;
      
      if (!isDuel) {
        if (activeQuestion.isFinalQuestion) setCurrentWinner(p);
        else if (getSpecialSpaceType(p.position) === 'hq' && !p.wedges.includes(categoryIndex)) {
          p.wedges = [...p.wedges, categoryIndex];
        }
      } else {
        // Duel reward: Always earn wedge
        if (!p.wedges.includes(categoryIndex)) {
          p.wedges = [...p.wedges, categoryIndex];
        }
      }
      newPlayers[targetPlayerIndex] = p;
      return newPlayers;
    });

    if (isDuel) {
      if (!duelState.isOpponentTurn && duelState.opponentId) {
        // Switch to opponent's turn in duel
        setDuelState(prev => ({ ...prev, isOpponentTurn: true }));
        const opponent = players.find(p => p.id === duelState.opponentId);
        const color = CATEGORIES[categoryIndex];
        const questionObj = getRandomQuestion(color, opponent.difficulty || 'adult');
        setActiveQuestion({ 
          categoryIndex, 
          difficulty: opponent.difficulty || 'adult',
          questionObj,
          isDuel: true,
          duelPlayerId: opponent.id
        });
      } else {
        // Duel finished
        setDuelState({ isActive: false, challengerId: null, opponentId: null, categoryIndex: null, isOpponentTurn: false });
        setActiveQuestion(null);
        setDiceRoll(null);
        nextTurn();
      }
    } else if (!activeQuestion.isFinalQuestion) {
      setActiveQuestion(null);
      setDiceRoll(null);
    }
  };

  const handleIncorrect = () => {
    const isDuel = activeQuestion.isDuel;
    const duelPlayerId = activeQuestion.duelPlayerId;
    const categoryIndex = activeQuestion.categoryIndex;
    
    const targetPlayerIndex = isDuel 
      ? players.findIndex(p => p.id === duelPlayerId)
      : turnIndex;
    
    if (targetPlayerIndex === -1) return;

    setPlayers(prev => {
      const newPlayers = [...prev];
      const p = { ...newPlayers[targetPlayerIndex] };
      p.wrong_answers = (p.wrong_answers || 0) + 1;

      if (!isDuel) {
        if (globalOptions.wrongAnswerPenalty > 0) {
          p.coins = Math.max(0, (p.coins || 0) - globalOptions.wrongAnswerPenalty);
        }
      } else {
        // Duel penalties
        const hasWedge = p.wedges.includes(categoryIndex);
        if (duelState.opponentId) {
          // Multi-player
          if (hasWedge) p.wedges = p.wedges.filter(w => w !== categoryIndex);
          else p.coins = Math.max(0, (p.coins || 0) - 200);
        } else {
          // Single-player
          if (hasWedge) p.wedges = p.wedges.filter(w => w !== categoryIndex);
          p.coins = Math.max(0, (p.coins || 0) - 100);
        }
      }
      
      newPlayers[targetPlayerIndex] = p;
      return newPlayers;
    });

    if (isDuel) {
      if (!duelState.isOpponentTurn && duelState.opponentId) {
        // Switch to opponent
        setDuelState(prev => ({ ...prev, isOpponentTurn: true }));
        const opponent = players.find(p => p.id === duelState.opponentId);
        const color = CATEGORIES[categoryIndex];
        const questionObj = getRandomQuestion(color, opponent.difficulty || 'adult');
        setActiveQuestion({ 
          categoryIndex, 
          difficulty: opponent.difficulty || 'adult',
          questionObj,
          isDuel: true,
          duelPlayerId: opponent.id
        });
      } else {
        // Duel finished
        setDuelState({ isActive: false, challengerId: null, opponentId: null, categoryIndex: null, isOpponentTurn: false });
        setActiveQuestion(null);
        setDiceRoll(null);
        nextTurn();
      }
    } else {
      setActiveQuestion(null);
      nextTurn();
    }
  };

  const resetGame = () => {
    setPlayers([]);
    setCurrentGameId(null);
    setTurnIndex(0);
    setDiceRoll(null);
    setReachableSpaces([]);
    setActiveQuestion(null);
    setCurrentWinner(null);
    setLeaderboard([]);
    setIsRolling(false);
    setStarted(false);
  };

  return {
    players, setPlayers,
    turnIndex, setTurnIndex,
    diceRoll, setDiceRoll,
    reachableSpaces, setReachableSpaces,
    activeQuestion, setActiveQuestion,
    currentWinner, setCurrentWinner,
    leaderboard, setLeaderboard,
    devMode, setDevMode,
    currentGameId, setCurrentGameId,
    started, setStarted,
    isRolling, setIsRolling,
    allDBPlayers, setAllDBPlayers,
    savedGames, gamesLoading,
    duelState, setDuelState,
    flyingCoins, setFlyingCoins,
    fetchGames, fetchAllDBPlayers,
    handleSaveGame, handleLoadGame,
    nextTurn, handleRoll, handleSpaceClick,
    handleCorrect, handleIncorrect,
    startDuel, resetGame, syncPlayerStats
  };
}
