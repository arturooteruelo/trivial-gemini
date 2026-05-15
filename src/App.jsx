import { useState, useEffect, useRef } from 'react'
import { supabase } from './supabaseClient'
import Login from './components/Login'
import ProfileModal from './components/ProfileModal'
import { getReachableSpaces, getCategoryIndexFromSpace, isHQSpace, getSpecialSpaceType } from './utils/boardGraph'
import './App.css'
import Board from './components/Board'
import PlayerUI from './components/PlayerUI'
import Dice from './components/Dice'
import QuestionCard from './components/QuestionCard'
import CategoryBanner from './components/CategoryBanner'
import { getRandomQuestion } from './utils/questions'

import AddPlayerModal from './components/AddPlayerModal'

import MenuBar from './components/MenuBar'
import LoadGameModal from './components/LoadGameModal'
import StartScreen from './components/StartScreen'

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];
const PLAYER_COLORS = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

function App() {
  const [session, setSession] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authChecking, setAuthChecking] = useState(true);
  const [dataLoaded, setDataLoaded] = useState(false);

  const [players, setPlayers] = useState([]);
  const [turnIndex, setTurnIndex] = useState(0);

  const [diceRoll, setDiceRoll] = useState(null);
  const [reachableSpaces, setReachableSpaces] = useState([]);
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [currentWinner, setCurrentWinner] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [devMode, setDevMode] = useState(false);
  const [failOnTimeout, setFailOnTimeout] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showStartScreen, setShowStartScreen] = useState(true);
  const [showNewGameOptions, setShowNewGameOptions] = useState(false);
  const [savedGames, setSavedGames] = useState([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [showPlayersStats, setShowPlayersStats] = useState(false);
  const [minLoadingTimeElapsed, setMinLoadingTimeElapsed] = useState(false);
  const [currentGameId, setCurrentGameId] = useState(null);
  const [notification, setNotification] = useState(null);
  const [flyingCoins, setFlyingCoins] = useState([]);
  const [selectedProfilePlayer, setSelectedProfilePlayer] = useState(null);
  const [allDBPlayers, setAllDBPlayers] = useState([]);
  const [isRolling, setIsRolling] = useState(false);
  const [questionTimeout, setQuestionTimeout] = useState(60);
  const [wrongAnswerPenalty, setWrongAnswerPenalty] = useState(0);

  const handleUpdatePlayer = async (playerId, updates) => {
    setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, ...updates } : p));
    if (isAdmin) {
      await supabase.from('players').update(updates).eq('id', playerId);
    }
    if (selectedProfilePlayer && selectedProfilePlayer.id === playerId) {
      setSelectedProfilePlayer(prev => ({ ...prev, ...updates }));
    }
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

  useEffect(() => {
    const timer = setTimeout(() => setMinLoadingTimeElapsed(true), 3000);

    // Initial session check
    supabase.auth.getSession().then(({ data: { session: currentSession } }) => {
      setSession(currentSession);
      if (currentSession) checkAdmin(currentSession);
    });

    // Auth listener
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
      checkAdmin(currentSession);
    });

    return () => {
      authSub.unsubscribe();
      clearTimeout(timer);
    };
  }, []);

  const fetchGlobalOptionsToSession = async () => {
    const { data: oRow } = await supabase.from('options').select('*').eq('id', 1).single();
    if (oRow && oRow.options_data) {
      const oData = oRow.options_data;
      setFailOnTimeout(oData.fail_on_timeout);
      setDevMode(oData.dev_mode);
      setQuestionTimeout(oData.question_timeout || 60);
      setWrongAnswerPenalty(oData.wrong_answer_penalty || 0);
      return oData;
    }
    return null;
  };

  const checkAdmin = async (session) => {
    if (!session) {
      setIsAdmin(false);
      setAuthChecking(false);
      return;
    }
    const { data } = await supabase.from('admins').select('*').eq('email', session.user.email).single();
    setIsAdmin(!!data);
    setAuthChecking(false);
    
    if (data) {
      await fetchGlobalOptionsToSession();
      fetchGames(true);
      fetchAllDBPlayers();
      setDataLoaded(true);
    }
  };

  const fetchAllDBPlayers = async () => {
    const { data } = await supabase.from('players').select('*').order('name');
    if (data) setAllDBPlayers(data);
  };



  const fetchGames = async (forceAdmin = false) => {
    if (!isAdmin && !forceAdmin) return;
    setGamesLoading(true);
    const { data, error } = await supabase.from('games').select('*').eq('is_finished', false).order('created_at', { ascending: true });
    if (error) {
      console.error("Error fetching games:", error);
      return;
    }
    
    if (data) {
      // Enrich games with current player names and avatars for the Start Screen UI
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

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  const handleSaveGame = async (silent = false, optionsOverride = null) => {
    if (!isAdmin || players.length === 0) return;
    
    const sessionPlayers = players.map(p => ({
      id: p.id,
      position: p.position,
      wedges: p.wedges,
      coins: p.coins,
      correct_answers: p.correct_answers,
      wrong_answers: p.wrong_answers,
      difficulty: p.difficulty,
      hasFinished: p.hasFinished
    }));

    const gameState = {
      players_state: sessionPlayers,
      turn_index: turnIndex,
      options_state: optionsOverride || { failOnTimeout, devMode, questionTimeout, wrongAnswerPenalty },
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
    if (players.length > 0) {
      await handleSaveGame(true);
    }

    const playerIds = game.players_state.map(p => p.id);
    const { data: latestProfiles } = await supabase.from('players').select('*').in('id', playerIds);
    
    if (latestProfiles) {
      const mergedPlayers = game.players_state.map(savedP => {
        const latestP = latestProfiles.find(lp => lp.id === savedP.id);
        return {
          ...(latestP || {}), // Master profile (name, avatar, coins)
          ...savedP           // Session state (position, wedges, session coins)
        };
      });
      setPlayers(mergedPlayers);
    } else {
      setPlayers(game.players_state);
    }
    setTurnIndex(game.turn_index);
    if (game.options_state && Object.keys(game.options_state).length > 0) {
      setFailOnTimeout(game.options_state.failOnTimeout);
      setDevMode(game.options_state.devMode);
      setQuestionTimeout(game.options_state.questionTimeout || 60);
      setWrongAnswerPenalty(game.options_state.wrongAnswerPenalty || 0);
    } else {
      // Guardrail: Fallback to global options if game has none
      fetchGlobalOptionsToSession();
    }
    setCurrentGameId(game.id);
    setShowLoadModal(false);
    showToast("Game loaded! 📂");
  };

  const resetGame = async () => {
    setPlayers([]);
    setCurrentGameId(null);
    setTurnIndex(0);
    setDiceRoll(null);
    setReachableSpaces([]);
    setActiveQuestion(null);
    setCurrentWinner(null);
    setLeaderboard([]);
    setIsRolling(false);
  };

  const handleNewGameClick = async () => {
    if (players.length > 0) {
      if (window.confirm("You have a game in progress. Do you want to SAVE it before starting a new one?\n\nOK = Save and New\nCancel = Just start New (Current progress will be lost if not saved)")) {
        await handleSaveGame(true);
      }
    }
    setShowNewGameOptions(true);
  };

  if (authChecking || !minLoadingTimeElapsed) {
    return <LoadingScreen />;
  }

  if (!session || !isAdmin) {
    return <Login />;
  }

  const nextTurn = () => {
    setTurnIndex((prev) => {
      let nextIdx = (prev + 1) % players.length;
      // Skip players who have finished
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
    setDiceRoll(val);
    const currentPlayer = players[turnIndex];
    const reachable = getReachableSpaces(currentPlayer.position, val);
    setReachableSpaces(reachable);
  };

  const handleSpaceClick = (spaceId) => {
    if (!reachableSpaces.includes(spaceId)) return;
    
    setPlayers(prev => prev.map((p, i) => 
      i === turnIndex ? { ...p, position: spaceId } : p
    ));
    setReachableSpaces([]);

    const specialType = getSpecialSpaceType(spaceId);
    
    if (specialType === 'roll-again') {
      setDiceRoll(null);
      setReachableSpaces([]);
      // Turn doesn't change, just clear roll to allow next roll
      return;
    }

    if (specialType === 'duel') {
      // For now, treat duel as a normal turn end or skip
      setActiveQuestion(null);
      setDiceRoll(null);
      nextTurn();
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

  const handleCorrect = (secondsLeft = 0) => {
    const currentPlayer = players[turnIndex];
    const categoryIndex = activeQuestion.categoryIndex;
    const spaceId = currentPlayer.position;

    // Calculate coins based on percentage of time left (max 50)
    let earnedCoins = 0;
    if (secondsLeft > 0 && !activeQuestion.isSkipped) {
      earnedCoins = Math.floor((secondsLeft / questionTimeout) * 50);
    }

    // Calculate win bonus based on finish position (1st = 1000, ..., 6th = 100)
    let winBonus = 0;
    if (activeQuestion.isFinalQuestion) {
      const positionBonuses = [1500, 750, 300, 150, 100, 50];
      const finishPosition = (leaderboard?.length || 0) + 1;
      winBonus = positionBonuses[finishPosition - 1] || 50;
    }
    const totalEarnedCoins = earnedCoins + winBonus;

    if (totalEarnedCoins > 0) {
      const cardEl = document.querySelector('.question-card');
      if (cardEl) {
        const rect = cardEl.getBoundingClientRect();
        const coinId = Date.now() + Math.random();
        setFlyingCoins(prev => [...prev, {
          id: coinId,
          amount: totalEarnedCoins,
          startX: rect.left + rect.width / 2,
          startY: rect.top + rect.height / 2,
          targetId: currentPlayer.id
        }]);
      }
    }

    setPlayers((prev) => {
      const newPlayers = [...prev];
      const p = { ...newPlayers[turnIndex] };
      
      p.correct_answers = (p.correct_answers || 0) + 1;
      
      if (totalEarnedCoins > 0) {
        p.coins = (p.coins || 0) + totalEarnedCoins;
      }

      if (activeQuestion.isFinalQuestion) {
        setCurrentWinner(p);
      } else if (isHQSpace(spaceId) && !p.wedges.includes(categoryIndex)) {
        p.wedges = [...p.wedges, categoryIndex];
      }
      
      newPlayers[turnIndex] = p;
      return newPlayers;
    });

    if (!activeQuestion.isFinalQuestion) {
      setActiveQuestion(null);
      setDiceRoll(null);
    }
  };

  const handleIncorrect = () => {
    setPlayers(prev => {
      const newPlayers = [...prev];
      const p = { ...newPlayers[turnIndex] };
      p.wrong_answers = (p.wrong_answers || 0) + 1;
      
      // Apply coin penalty
      if (wrongAnswerPenalty > 0) {
        p.coins = Math.max(0, (p.coins || 0) - wrongAnswerPenalty);
      }
      
      newPlayers[turnIndex] = p;
      return newPlayers;
    });
    setActiveQuestion(null);
    nextTurn();
  };

  const handleSkipQuestion = () => {
    const SKIP_COST = 250;
    const currentPlayer = players[turnIndex];
    if (currentPlayer.coins < SKIP_COST) return;

    setPlayers(prev => prev.map((p, i) => 
      i === turnIndex ? { ...p, coins: p.coins - SKIP_COST } : p
    ));
    setActiveQuestion(prev => ({ ...prev, isSkipped: true }));
    return true; // confirm skip was successful
  };

  const handleDifficultyChange = (playerId, newDifficulty) => {
    setPlayers(prev => prev.map(p => 
      p.id === playerId ? { ...p, difficulty: newDifficulty } : p
    ));
  };

  const handleNameChange = (playerId, newName) => {
    setPlayers(prev => prev.map(p => 
      p.id === playerId ? { ...p, name: newName } : p
    ));
  };

  const handleCreatePlayer = async (name) => {
    const { data: maxData } = await supabase.from('players').select('id').order('id', { ascending: false }).limit(1);
    const newId = (maxData && maxData[0] ? maxData[0].id : 0) + 1;
    const newPlayer = { 
      id: newId, 
      name, 
      color: PLAYER_COLORS[newId % 6], 
      wedges: [], 
      coins: 0, 
      correct_answers: 0, 
      wrong_answers: 0, 
      position: 'hub', 
      difficulty: 'adult', 
      avatar_url: null 
    };

    if (isAdmin) {
      const { error } = await supabase.from('players').insert(newPlayer);
      if (error) {
        alert("Failed to add player to database: " + error.message);
        return;
      }
      fetchAllDBPlayers();
    }
    
    const updatedPlayers = [...players, newPlayer];
    if (updatedPlayers.length > 1) {
      updatedPlayers.sort(() => Math.random() - 0.5);
    }
    setPlayers(updatedPlayers);
    setShowAddPlayer(false);
  };

  const handleAddExistingPlayer = async (dbPlayers) => {
    // Handle both single player (legacy) and array of players
    const playersToProcess = Array.isArray(dbPlayers) ? dbPlayers : [dbPlayers];
    
    const newSessionPlayers = playersToProcess.map(p => ({
      ...p,
      wedges: [],
      coins: 0,
      correct_answers: 0,
      wrong_answers: 0,
      position: 'hub'
    }));

    if (isAdmin) {
      // Bulk update players in DB if needed, but for now just update local state
      // since we'll save the whole game state anyway. 
      // Actually, let's just push to local state for speed.
    }
    
    const updatedPlayers = [...players, ...newSessionPlayers];
    if (updatedPlayers.length > 1) {
      updatedPlayers.sort(() => Math.random() - 0.5);
    }
    setPlayers(updatedPlayers);
    setShowAddPlayer(false);
  };

  const shufflePlayers = () => {
    if (players.length < 2) return;
    const shuffled = [...players].sort(() => Math.random() - 0.5);
    setPlayers(shuffled);
    setTurnIndex(0);
    showToast("Turn order randomized! 🎲");
  };



  const handleRemovePlayer = async (playerId) => {
    const indexToRemove = players.findIndex(p => p.id === playerId);
    if (indexToRemove === -1) return;

    if (window.confirm("Are you sure you want to remove this player from the current game?")) {
      setPlayers(prev => {
        const newPlayers = prev.filter(p => p.id !== playerId);
        // Adjust turn index
        if (newPlayers.length === 0) {
          setTurnIndex(0);
        } else if (turnIndex >= newPlayers.length) {
          setTurnIndex(0);
        } else if (indexToRemove < turnIndex) {
          setTurnIndex(turnIndex - 1);
        }
        return newPlayers;
      });
      // End current action if the removed player was acting
      if (indexToRemove === turnIndex) {
        setDiceRoll(null);
        setReachableSpaces([]);
        setActiveQuestion(null);
      }
    }
  };



  const handleKeepPlaying = async () => {
    // Sync stats for the player who just finished
    await syncPlayerStats(currentWinner);

    setLeaderboard(prev => [...prev, currentWinner]);
    
    setPlayers(prev => prev.map(p => 
      p.id === currentWinner.id ? { ...p, hasFinished: true } : p
    ));

    setCurrentWinner(null);
    setActiveQuestion(null);
    setDiceRoll(null);
    setReachableSpaces([]);
    
    // Move turn if the current player was the winner
    if (players[turnIndex].id === currentWinner.id) {
      nextTurn();
    }
  };

  const handleEndGame = async () => {
    const finishedIds = leaderboard.map(p => p.id);
    let finalGameStandings = [...leaderboard];
    
    // Add current winner if not already in (though they shouldn't be)
    if (!finishedIds.includes(currentWinner.id)) {
      finalGameStandings.push(currentWinner);
    }
    
    const standingsIds = finalGameStandings.map(p => p.id);
    const remaining = players.filter(p => !standingsIds.includes(p.id));
    remaining.sort((a, b) => (b.wedges?.length || 0) - (a.wedges?.length || 0));
    
    finalGameStandings = [...finalGameStandings, ...remaining];
    
    if (isAdmin) {
      if (currentGameId) {
        await supabase.from('games').update({ is_finished: true }).eq('id', currentGameId);
      }
      
      // Sync stats ONLY for the player who just finished (the current winner)
      await syncPlayerStats(currentWinner);
      
      fetchGames();
      setCurrentGameId(null);
    }
    
    setLeaderboard(finalGameStandings);
    setPlayers([]);
    setCurrentWinner(null);
    setActiveQuestion(null);
    setDiceRoll(null);
    setReachableSpaces([]);
  };

  const handleDevWin = (playerId) => {
    setPlayers(prev => prev.map(p => 
      p.id === playerId ? { ...p, wedges: [0, 1, 2, 3, 4, 5] } : p
    ));
  };

  const showFinalLeaderboard = players.length === 0 && leaderboard.length > 0;

  return (
    <div className="App">
      <MenuBar 
        isHome={showStartScreen}
        onNewGame={handleNewGameClick}
        onSaveGame={() => handleSaveGame(false)}
        onLoadGame={() => {}} 
        hasSavedGames={savedGames.length > 0}
        isGameActive={players.length > 0}
        difficulty={players[turnIndex]?.difficulty || 'adult'}
        onShowSettings={() => setShowSettings(true)}
        onShowPlayerStats={() => setShowPlayersStats(true)}
      />
      {showStartScreen ? (
        <StartScreen 
          games={savedGames} 
          isLoading={gamesLoading}
          onNewGame={handleNewGameClick} 
          onLoadGame={(game) => {
            setShowNewGameOptions(false);
            handleLoadGame(game);
            setShowStartScreen(false);
          }} 
        />
      ) : (
        <div className="game-screen-layout" style={{ marginTop: '70px' }}>
          
          <div className="game-wrapper">
            <div className="app-container">
              <div className="board-section" style={{ position: 'relative' }}>
                {activeQuestion && (
                  <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', zIndex: 100 }}>
                    <QuestionCard 
                      categoryIndex={activeQuestion.categoryIndex}
                      difficulty={activeQuestion.difficulty}
                      questionObj={activeQuestion.questionObj}
                      onCorrect={handleCorrect}
                      onIncorrect={handleIncorrect}
                      failOnTimeout={failOnTimeout}
                      questionTimeout={questionTimeout}
                      playerCoins={players[turnIndex]?.coins || 0}
                      onSkip={handleSkipQuestion}
                    />
                  </div>
                )}
                <Board 
                  players={players} 
                  turnIndex={turnIndex}
                  reachableSpaces={reachableSpaces} 
                  onSpaceClick={handleSpaceClick} 
                  diceRoll={diceRoll}
                  onRoll={handleRoll}
                  isRolling={isRolling}
                  setIsRolling={setIsRolling}
                  devMode={devMode}
                  nextTurn={nextTurn}
                  currentWinner={currentWinner}
                />
              </div>
              <div className="ui-section" style={{ position: 'relative' }}>
                <PlayerUI 
                  players={players} 
                  turnIndex={turnIndex} 
                  onDifficultyChange={handleDifficultyChange} 
                  onNameChange={handleNameChange}
                  onRemovePlayer={handleRemovePlayer}
                  onAddPlayer={() => setShowAddPlayer(true)}
                  devMode={devMode}
                  onDevWin={handleDevWin}
                  onProfileClick={(playerId) => {
                    const dbP = allDBPlayers.find(p => p.id === playerId);
                    if (dbP) setSelectedProfilePlayer(dbP);
                    else setSelectedProfilePlayer(players.find(p => p.id === playerId));
                  }}
                />
                <div style={{ marginTop: 'auto', paddingTop: '2rem', textAlign: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', color: '#94a3b8', fontSize: '0.9rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={devMode} onChange={async (e) => {
                      const val = e.target.checked;
                      setDevMode(val);
                      if (isAdmin) await supabase.from('options').update({ dev_mode: val }).eq('id', 1);
                    }} />
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

  {currentWinner && !showFinalLeaderboard && (
      <div className="win-overlay">
        <div className="win-content">
          <h1 className="win-title">🎉 WINNER! 🎉</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
            <div className="player-token" style={{ backgroundColor: `var(--player-${currentWinner.color})`, borderColor: '#fff', width: '40px', height: '40px', borderWidth: '4px', borderStyle: 'solid', borderRadius: '50%' }}></div>
            <h2 style={{ fontSize: '3rem', margin: 0, color: 'white' }}>{currentWinner.name}</h2>
          </div>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', width: '100%' }}>
            <button className="dev-btn" onClick={handleEndGame} style={{ fontSize: '1.2rem', padding: '1rem 2rem' }}>
              Finish Game
            </button>
            {players.filter(p => !p.hasFinished).length > 1 && (
              <button className="dev-btn" onClick={handleKeepPlaying} style={{ fontSize: '1.2rem', padding: '1rem 2rem', backgroundColor: 'var(--cat-blue)' }}>
                Keep Playing
              </button>
            )}
          </div>
        </div>
      </div>
    )}

    {showFinalLeaderboard && (
      <div className="win-overlay" style={{ overflowY: 'auto', padding: '2rem 0' }}>
        <div className="win-content" style={{ minWidth: '800px', maxWidth: '90%', padding: '2rem' }}>
          <h1 className="win-title" style={{ fontSize: '3rem', marginBottom: '2rem' }}>🏆 LEADERBOARD 🏆</h1>
          
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2.5rem', width: '100%', marginBottom: '2rem' }}>
            {/* Column 1: Current Game */}
            <div>
              <h2 style={{ color: 'var(--cat-blue)', borderBottom: '2px solid var(--cat-blue)', paddingBottom: '0.5rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                CURRENT GAME
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {leaderboard.map((p, idx) => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', backgroundColor: 'var(--bg-color)', padding: '0.8rem', borderRadius: '12px', border: '1px solid var(--panel-border)' }}>
                    <span style={{ fontWeight: 'bold', width: '30px', color: idx === 0 ? 'gold' : idx === 1 ? 'silver' : idx === 2 ? '#cd7f32' : '#94a3b8' }}>
                      #{idx + 1}
                    </span>
                    <div className="player-token" style={{ backgroundColor: `var(--player-${p.color})`, borderColor: `var(--player-${p.color}-border)`, width: '28px', height: '28px', borderWidth: '2px', borderStyle: 'solid', borderRadius: '50%' }}></div>
                    <span style={{ fontSize: '1.1rem', color: 'white', flex: 1 }}>{p.name}</span>
                    <span style={{ color: 'gold', fontSize: '0.9rem' }}>🪙 {p.coins || 0}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Column 2: Global Classification */}
            <div>
              <h2 style={{ color: 'var(--cat-yellow)', borderBottom: '2px solid var(--cat-yellow)', paddingBottom: '0.5rem', marginBottom: '1.5rem', textAlign: 'center' }}>
                GLOBAL RANKING
              </h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {[...allDBPlayers].sort((a, b) => (b.coins || 0) - (a.coins || 0)).slice(0, 8).map((p, idx) => (
                  <div key={p.id} style={{ display: 'flex', alignItems: 'center', gap: '1rem', backgroundColor: 'rgba(30, 41, 59, 0.5)', padding: '0.8rem', borderRadius: '12px' }}>
                    <span style={{ fontWeight: 'bold', width: '30px', color: idx === 0 ? 'gold' : idx === 1 ? 'silver' : idx === 2 ? '#cd7f32' : '#94a3b8' }}>
                      #{idx + 1}
                    </span>
                    <div className="player-token" style={{ backgroundColor: `var(--player-${p.color})`, borderColor: `var(--player-${p.color}-border)`, width: '28px', height: '28px', borderWidth: '2px', borderStyle: 'solid', borderRadius: '50%', backgroundImage: p.avatar_url ? `url(${p.avatar_url})` : 'none', backgroundSize: 'cover' }}></div>
                    <span style={{ fontSize: '1.1rem', color: 'white', flex: 1 }}>{p.name}</span>
                    <span style={{ color: 'gold', fontSize: '1rem', fontWeight: 'bold' }}>{p.coins || 0}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <button className="dev-btn" onClick={resetGame} style={{ fontSize: '1.5rem', padding: '1rem 4rem', alignSelf: 'center' }}>
            Play Again
          </button>
        </div>
      </div>
    )}

    {showSettings && (
      <div className="win-overlay" onClick={() => setShowSettings(false)}>
        <SettingsModal 
          failOnTimeout={failOnTimeout}
          questionTimeout={questionTimeout}
          wrongAnswerPenalty={wrongAnswerPenalty}
          isAdmin={isAdmin}
          isLocked={!!currentGameId}
          onClose={() => setShowSettings(false)}
          onSave={async (newFail, newTimeout, newPenalty) => {
            // Global options only update DB, not current session variables if game active
            if (isAdmin) {
              await supabase.from('options').update({ 
                options_data: {
                  fail_on_timeout: newFail, 
                  question_timeout: newTimeout,
                  wrong_answer_penalty: newPenalty,
                  dev_mode: devMode // preserve dev mode
                }
              }).eq('id', 1);
            }
            setShowSettings(false);
            showToast("Global defaults saved! ⚙️");
          }}
        />
      </div>
    )}

    {showNewGameOptions && (
      <div className="win-overlay">
        <SettingsModal 
          title="✨ New Game Options"
          failOnTimeout={failOnTimeout}
          questionTimeout={questionTimeout}
          wrongAnswerPenalty={wrongAnswerPenalty}
          isAdmin={isAdmin}
          isLocked={false}
          onClose={() => setShowNewGameOptions(false)}
          onSave={async (newFail, newTimeout, newPenalty, isOverriding) => {
            resetGame();
            
            let finalOptions;
            if (isOverriding) {
              finalOptions = { failOnTimeout: newFail, questionTimeout: newTimeout, wrongAnswerPenalty: newPenalty };
            } else {
              // Fetch latest global options from DB
              const global = await fetchGlobalOptionsToSession();
              finalOptions = { 
                failOnTimeout: global.fail_on_timeout, 
                questionTimeout: global.question_timeout, 
                wrongAnswerPenalty: global.wrong_answer_penalty 
              };
            }

            setFailOnTimeout(finalOptions.failOnTimeout);
            setQuestionTimeout(finalOptions.questionTimeout);
            setWrongAnswerPenalty(finalOptions.wrongAnswerPenalty);
            
            setShowNewGameOptions(false);
            setShowStartScreen(false);
            setShowAddPlayer(true);
            showToast("New game started! ✨ Add your players.");
          }}
        />
      </div>
    )}

    {selectedProfilePlayer && (
      <ProfileModal 
        player={selectedProfilePlayer} 
        onClose={() => setSelectedProfilePlayer(null)} 
        onUpdatePlayer={handleUpdatePlayer} 
      />
    )}

    {showAddPlayer && (
      <AddPlayerModal
        allDBPlayers={allDBPlayers}
        existingPlayers={players}
        onClose={() => setShowAddPlayer(false)}
        onAdd={handleAddExistingPlayer}
        onCreate={handleCreatePlayer}
      />
    )}

    {showLoadModal && (
      <LoadGameModal 
        games={savedGames} 
        onClose={() => setShowLoadModal(false)} 
        onLoad={(game) => {
          setShowNewGameOptions(false);
          handleLoadGame(game);
        }} 
      />
    )}

    {notification && (
      <div className="toast-notification">
        {notification}
      </div>
    )}

    {flyingCoins.map(coin => (
      <FlyingCoin 
        key={coin.id} 
        coin={coin} 
        onComplete={(id) => setFlyingCoins(prev => prev.filter(c => c.id !== id))} 
      />
    ))}
    {showPlayersStats && (
      <div className="win-overlay" onClick={() => setShowPlayersStats(false)}>
        <div className="win-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px', width: '90%', maxHeight: '85vh', overflowY: 'auto' }}>
          <h2 style={{ color: 'white', textAlign: 'center', fontSize: '2.5rem', marginBottom: '2rem' }}>Hall of Fame 🏆</h2>
          <div style={{ display: 'grid', gap: '1rem' }}>
            {[...allDBPlayers].sort((a, b) => (b.coins || 0) - (a.coins || 0)).map((p, idx) => (
              <div key={p.id} className="game-card" style={{ cursor: 'default', display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '1.5rem', padding: '1rem 2rem' }}>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: idx === 0 ? 'gold' : idx === 1 ? 'silver' : idx === 2 ? '#cd7f32' : '#64748b', width: '30px' }}>
                  #{idx + 1}
                </div>
                <div 
                  className="mini-avatar" 
                  style={{ 
                    width: '60px', 
                    height: '60px', 
                    backgroundColor: `var(--player-${p.color})`,
                    backgroundImage: p.avatar_url ? `url(${p.avatar_url})` : 'none',
                    margin: 0
                  }}
                ></div>
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: 0, color: 'white', fontSize: '1.4rem' }}>{p.name}</h3>
                </div>
                <div style={{ display: 'flex', gap: '2rem', textAlign: 'center' }}>
                  <div>
                    <div style={{ color: 'gold', fontWeight: 'bold', fontSize: '1.2rem' }}>🪙 {p.coins || 0}</div>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase' }}>Coins</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--cat-green)', fontWeight: 'bold', fontSize: '1.2rem' }}>{p.correct_answers || 0}</div>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase' }}>Wins</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--cat-pink)', fontWeight: 'bold', fontSize: '1.2rem' }}>{p.wrong_answers || 0}</div>
                    <div style={{ fontSize: '0.7rem', color: '#94a3b8', textTransform: 'uppercase' }}>Fails</div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <button className="dev-btn" onClick={() => setShowPlayersStats(false)} style={{ width: '100%', marginTop: '2rem' }}>Close</button>
        </div>
      </div>
    )}
    </div>
  );
}

function FlyingCoin({ coin, onComplete }) {
  const [position, setPosition] = useState({ x: coin.startX, y: coin.startY });
  const [opacity, setOpacity] = useState(1);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const targetEl = document.getElementById(`player-coin-${coin.targetId}`);
    if (!targetEl) {
      onComplete(coin.id);
      return;
    }
    const targetRect = targetEl.getBoundingClientRect();
    
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPosition({
          x: targetRect.left + targetRect.width / 2,
          y: targetRect.top + targetRect.height / 2
        });
        setOpacity(0);
        setScale(0.5);
      });
    });

    const timer = setTimeout(() => onComplete(coin.id), 1000);
    return () => clearTimeout(timer);
  }, [coin, onComplete]);

  return (
    <div style={{
      position: 'fixed',
      left: 0,
      top: 0,
      transform: `translate(calc(${position.x}px - 50%), calc(${position.y}px - 50%)) scale(${scale})`,
      transition: 'transform 1s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 1s ease-in',
      opacity,
      zIndex: 9999,
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '2rem',
      fontWeight: 'bold',
      color: 'gold',
      textShadow: '0 2px 4px rgba(0,0,0,0.5)'
    }}>
      🪙 <span style={{ fontSize: '1.2rem', marginLeft: '4px', color: '#4ade80' }}>+{coin.amount}</span>
    </div>
  );
}

function SettingsModal({ title = "⚙️ Global Settings", failOnTimeout, questionTimeout, wrongAnswerPenalty, isAdmin, isLocked, onClose, onSave }) {
  const [localFail, setLocalFail] = useState(failOnTimeout);
  const [localTimeout, setLocalTimeout] = useState(questionTimeout);
  const [localPenalty, setLocalPenalty] = useState(wrongAnswerPenalty || 0);
  const [isOverriding, setIsOverriding] = useState(false);

  const isNewGame = title.includes("New");

  return (
    <div className="win-content" onClick={e => e.stopPropagation()} style={{ minWidth: '350px', padding: '2rem' }}>
      <h2 style={{ color: 'white', marginTop: 0 }}>{title}</h2>
      
      {isLocked && (
        <p style={{ color: '#fbbf24', fontSize: '0.9rem', marginBottom: '1rem', padding: '0.5rem', backgroundColor: 'rgba(251, 191, 36, 0.1)', borderRadius: '4px' }}>
          ⚠️ These are global defaults. This active game uses its own "baked-in" settings which cannot be changed.
        </p>
      )}

      {isNewGame && (
        <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--cat-blue)', fontSize: '1.1rem', marginBottom: '2rem', padding: '1rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', cursor: 'pointer', border: '1px solid var(--cat-blue)' }}>
          <input 
            type="checkbox" 
            checked={isOverriding} 
            onChange={(e) => setIsOverriding(e.target.checked)} 
            style={{ width: '20px', height: '20px' }}
          />
          Override Global Defaults
        </label>
      )}

      <div style={{ opacity: isNewGame && !isOverriding ? 0.6 : 1, pointerEvents: isNewGame && !isOverriding ? 'none' : 'auto' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'white', fontSize: '1.2rem', margin: '2rem 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={localFail} 
            onChange={(e) => setLocalFail(e.target.checked)} 
            style={{ width: '20px', height: '20px' }}
          />
          Fail on Timeout
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'white', fontSize: '1.2rem', marginBottom: '2rem' }}>
          Time to Answer:
          <select 
            value={localTimeout} 
            onChange={(e) => setLocalTimeout(parseInt(e.target.value))}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '8px', 
              background: '#1e293b', 
              color: 'white', 
              border: '1px solid #475569',
              fontSize: '1rem'
            }}
          >
            {[10, 20, 30, 45, 60].map(sec => (
              <option key={sec} value={sec}>{sec} Seconds</option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'white', fontSize: '1.2rem', marginBottom: '2rem' }}>
          Wrong Answer Penalty:
          <select 
            value={localPenalty} 
            onChange={(e) => setLocalPenalty(parseInt(e.target.value))}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '8px', 
              background: '#1e293b', 
              color: 'white', 
              border: '1px solid #475569',
              fontSize: '1rem'
            }}
          >
            <option value={0}>None</option>
            <option value={5}>5 Coins</option>
            <option value={10}>10 Coins</option>
            <option value={20}>20 Coins</option>
          </select>
        </label>
      </div>

      <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '2rem' }}>
        {isNewGame 
          ? (isOverriding ? "Custom rules will be baked into this game." : "Global defaults will be used for this game.")
          : (isLocked ? "Global defaults are used for newly created games." : "Settings are locked once the game starts.")
        }
      </p>
      
      <div style={{ display: 'flex', gap: '1rem' }}>
        <button 
          className="dev-btn" 
          onClick={onClose} 
          style={{ flex: 1, backgroundColor: 'transparent', border: '1px solid var(--panel-border)', color: '#94a3b8' }}
        >
          Cancel
        </button>
        <button 
          className="dev-btn" 
          onClick={() => onSave(localFail, localTimeout, localPenalty, isOverriding)} 
          style={{ flex: 1, backgroundColor: 'var(--cat-blue)', color: 'white' }}
        >
          💾 {isNewGame ? "Start Game" : "Save Defaults"}
        </button>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="start-screen" style={{ flexDirection: 'column', gap: '2rem' }}>
      <h1 className="logo-text big" style={{ animation: 'pulse 2s infinite' }}>Mind<span>Blaze</span></h1>
      <div style={{ width: '300px', height: '6px', background: 'var(--panel-border)', borderRadius: '3px', overflow: 'hidden', position: 'relative' }}>
        <div style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          height: '100%', 
          width: '50%', 
          background: 'linear-gradient(90deg, var(--cat-blue), #2563eb)', 
          borderRadius: '3px',
          animation: 'loadingSweep 1.5s infinite ease-in-out'
        }}></div>
      </div>
      <p style={{ color: '#94a3b8', fontSize: '1.1rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Preparing your journey...</p>
      <style>{`
        @keyframes loadingSweep {
          0% { left: -50%; width: 30%; }
          50% { width: 60%; }
          100% { left: 100%; width: 30%; }
        }
      `}</style>
    </div>
  );
}


export default App;
