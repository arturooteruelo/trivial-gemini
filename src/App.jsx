import { useState, useEffect } from 'react';
import { supabase } from './supabaseClient';

// Hooks
import { useGameAuth } from './hooks/useGameAuth';
import { useGameState } from './hooks/useGameState';

// Components
import Login from './components/Login';
import MenuBar from './components/MenuBar';
import StartScreen from './components/StartScreen';
import Board from './components/Board';
import PlayerUI from './components/PlayerUI';
import QuestionCard from './components/QuestionCard';
import ProfileModal from './components/ProfileModal';
import AddPlayerModal from './components/AddPlayerModal';
import LoadGameModal from './components/LoadGameModal';
import LoadingScreen from './components/LoadingScreen';
import SettingsModal from './components/SettingsModal';
import HallOfFame from './components/HallOfFame';
import WinnerAnnouncement from './components/WinnerAnnouncement';
import FinalLeaderboard from './components/FinalLeaderboard';
import DuelSelectionModal from './components/DuelSelectionModal';
import FlyingCoin from './components/FlyingCoin';

import './App.css';

const PLAYER_COLORS = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

function App() {
  // --- Auth & Global Data ---
  const { 
    session, isAdmin, authChecking, globalOptions, 
    setGlobalOptions, fetchGlobalOptions 
  } = useGameAuth();

  // --- UI State ---
  const [minLoadingTimeElapsed, setMinLoadingTimeElapsed] = useState(false);
  const [notification, setNotification] = useState(null);
  const [showSettings, setShowSettings] = useState(false);
  const [showAddPlayer, setShowAddPlayer] = useState(false);
  const [showLoadModal, setShowLoadModal] = useState(false);
  const [showStartScreen, setShowStartScreen] = useState(true);
  const [showNewGameOptions, setShowNewGameOptions] = useState(false);
  const [showPlayersStats, setShowPlayersStats] = useState(false);
  const [selectedProfilePlayer, setSelectedProfilePlayer] = useState(null);

  const showToast = (msg) => {
    setNotification(msg);
    setTimeout(() => setNotification(null), 3000);
  };

  // --- Game State & Logic ---
  const {
    players, setPlayers, turnIndex, diceRoll, reachableSpaces, activeQuestion, setActiveQuestion,
    currentWinner, setCurrentWinner, leaderboard, setLeaderboard, devMode, setDevMode,
    currentGameId, setCurrentGameId, started, setStarted, isRolling, setIsRolling, allDBPlayers, savedGames, gamesLoading,
    duelState, flyingCoins, setFlyingCoins, fetchGames, fetchAllDBPlayers, handleSaveGame, handleLoadGame,
    nextTurn, handleRoll, handleSpaceClick, handleCorrect, handleIncorrect, startDuel, resetGame, syncPlayerStats
  } = useGameState(isAdmin, showToast, globalOptions, setGlobalOptions);

  // --- Effects ---
  useEffect(() => {
    const timer = setTimeout(() => setMinLoadingTimeElapsed(true), 3000);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isAdmin) {
      fetchGames();
      fetchAllDBPlayers();
    }
  }, [isAdmin]);

  // --- Handlers ---
  const handleNewGameClick = async () => {
    if (players.length > 0) {
      if (window.confirm("Save progress before starting new?")) {
        await handleSaveGame(true);
      }
    }
    setShowNewGameOptions(true);
  };

  const handleCreatePlayer = async (name) => {
    const { data: maxData } = await supabase.from('players').select('id').order('id', { ascending: false }).limit(1);
    const newId = (maxData && maxData[0] ? maxData[0].id : 0) + 1;
    const newPlayer = { 
      id: newId, name, color: PLAYER_COLORS[newId % 6], 
      wedges: [], coins: 0, correct_answers: 0, wrong_answers: 0, 
      position: 'hub', difficulty: 'adult', avatar_url: null 
    };

    if (isAdmin) {
      // Exclude session-only properties that aren't columns in the persistent db table
      const { wedges, position, ...dbPlayer } = newPlayer;
      const { error } = await supabase.from('players').insert(dbPlayer);
      if (error) return alert("DB Error: " + error.message);
      fetchAllDBPlayers();
    }
    
    const updated = [...players, newPlayer].sort(() => Math.random() - 0.5);
    setPlayers(updated);
    setShowAddPlayer(false);
  };

  const handleAddExistingPlayer = (dbPlayers) => {
    const playersToProcess = Array.isArray(dbPlayers) ? dbPlayers : [dbPlayers];
    const newOnes = playersToProcess.map(p => ({
      ...p, wedges: [], coins: 0, correct_answers: 0, wrong_answers: 0, position: 'hub'
    }));
    const updated = [...players, ...newOnes].sort(() => Math.random() - 0.5);
    setPlayers(updated);
    setShowAddPlayer(false);
  };

  const handleKeepPlaying = async () => {
    await syncPlayerStats(currentWinner);
    setLeaderboard(prev => [...prev, currentWinner]);
    setPlayers(prev => prev.map(p => p.id === currentWinner.id ? { ...p, hasFinished: true } : p));
    setCurrentWinner(null);
    setActiveQuestion(null);
    nextTurn();
  };

  const handleEndGame = async () => {
    let finalStandings = [...leaderboard];
    if (!finalStandings.find(p => p.id === currentWinner.id)) finalStandings.push(currentWinner);
    const remaining = players.filter(p => !finalStandings.find(fs => fs.id === p.id));
    remaining.sort((a, b) => (b.wedges?.length || 0) - (a.wedges?.length || 0));
    finalStandings = [...finalStandings, ...remaining];

    if (isAdmin) {
      if (currentGameId) await supabase.from('games').update({ is_finished: true }).eq('id', currentGameId);
      await syncPlayerStats(currentWinner);
      fetchGames();
      setCurrentGameId(null);
    }
    setLeaderboard(finalStandings);
    setPlayers([]);
    setCurrentWinner(null);
    setActiveQuestion(null);
  };

  // --- Render Helpers ---
  if (authChecking || !minLoadingTimeElapsed) return <LoadingScreen />;
  if (!session || !isAdmin) return <Login />;

  const showFinalLeaderboard = players.length === 0 && leaderboard.length > 0;

  return (
    <div className="App">
      <MenuBar 
        isHome={showStartScreen}
        onNewGame={handleNewGameClick}
        onSaveGame={() => handleSaveGame(false)}
        onExitGame={() => {
          if (players.length > 0) {
            if (!window.confirm("Are you sure you want to exit? Any unsaved progress since your last save will be lost.")) {
              return;
            }
          }
          resetGame();
          setShowStartScreen(true);
        }}
        isGameActive={players.length > 0}
        onShowSettings={() => setShowSettings(true)}
        onShowPlayerStats={() => setShowPlayersStats(true)}
      />

      {showStartScreen ? (
        <StartScreen 
          games={savedGames} isLoading={gamesLoading}
          onNewGame={handleNewGameClick} 
          onLoadGame={(game) => { handleLoadGame(game); setShowStartScreen(false); }} 
        />
      ) : (
        <div className="game-screen-layout" style={{ marginTop: '70px' }}>
          <div className="game-wrapper">
            <div className="app-container">
              <div className="board-section" style={{ position: 'relative' }}>
                {activeQuestion && (
                  <div style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', zIndex: 100 }}>
                    <QuestionCard 
                      key={`${activeQuestion.duelPlayerId || 'normal'}-${activeQuestion.questionObj?.pregunta}`}
                      {...activeQuestion}
                      onCorrect={handleCorrect}
                      onIncorrect={handleIncorrect}
                      failOnTimeout={globalOptions.failOnTimeout}
                      questionTimeout={globalOptions.questionTimeout}
                      playerCoins={players[activeQuestion.isDuel ? players.findIndex(p => p.id === activeQuestion.duelPlayerId) : turnIndex]?.coins || 0}
                      isDuel={activeQuestion.isDuel}
                      duelPlayerName={activeQuestion.isDuel ? players.find(p => p.id === activeQuestion.duelPlayerId)?.name : null}
                      onSkip={() => {
                        if (activeQuestion.isDuel) return false;
                        const cost = 250;
                        if (players[turnIndex].coins < cost) return false;
                        setPlayers(prev => prev.map((p, i) => i === turnIndex ? { ...p, coins: p.coins - cost } : p));
                        setActiveQuestion(prev => ({ ...prev, isSkipped: true }));
                        return true;
                      }}
                    />
                  </div>
                )}
                <Board 
                  players={players} turnIndex={turnIndex} reachableSpaces={reachableSpaces} 
                  onSpaceClick={handleSpaceClick} diceRoll={diceRoll} onRoll={handleRoll}
                  isRolling={isRolling} setIsRolling={setIsRolling} devMode={devMode}
                  nextTurn={nextTurn} currentWinner={currentWinner}
                />
              </div>
              <div className="ui-section">
                <PlayerUI 
                  players={players} turnIndex={turnIndex} devMode={devMode}
                  started={started}
                  onDifficultyChange={(id, diff) => setPlayers(prev => prev.map(p => p.id === id ? { ...p, difficulty: diff } : p))} 
                  onNameChange={(id, name) => setPlayers(prev => prev.map(p => p.id === id ? { ...p, name } : p))}
                  onRemovePlayer={(id) => {
                    if (window.confirm("Remove player?")) {
                      setPlayers(prev => prev.filter(p => p.id !== id));
                    }
                  }}
                  onAddPlayer={() => setShowAddPlayer(true)}
                  onDevWin={(id) => setPlayers(prev => prev.map(p => p.id === id ? { ...p, wedges: [0,1,2,3,4,5] } : p))}
                  onProfileClick={(id) => setSelectedProfilePlayer(allDBPlayers.find(p => p.id === id) || players.find(p => p.id === id))}
                />
                <div style={{ marginTop: 'auto', textAlign: 'center' }}>
                  <label style={{ color: '#94a3b8', fontSize: '0.9rem', cursor: 'pointer' }}>
                    <input type="checkbox" checked={devMode} onChange={async (e) => {
                      setDevMode(e.target.checked);
                      if (isAdmin) await supabase.from('options').update({ dev_mode: e.target.checked }).eq('id', 1);
                    }} /> Dev Mode
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Overlays & Modals */}
      <WinnerAnnouncement 
        currentWinner={currentWinner} players={players} 
        onEndGame={handleEndGame} onKeepPlaying={handleKeepPlaying} 
      />

      {duelState.isActive && !activeQuestion && (
        <DuelSelectionModal 
          challenger={players[turnIndex]}
          players={players}
          onStart={startDuel}
        />
      )}

      {showFinalLeaderboard && (
        <FinalLeaderboard leaderboard={leaderboard} allDBPlayers={allDBPlayers} onReset={resetGame} />
      )}

      {showSettings && (
        <div className="win-overlay" onClick={() => setShowSettings(false)}>
          <SettingsModal 
            {...globalOptions} isAdmin={isAdmin} isLocked={!!currentGameId}
            onClose={() => setShowSettings(false)}
            onSave={async (newFail, newTimeout, newPenalty) => {
              if (isAdmin) {
                await supabase.from('options').update({ 
                  options_data: { ...globalOptions, fail_on_timeout: newFail, question_timeout: newTimeout, wrong_answer_penalty: newPenalty }
                }).eq('id', 1);
                fetchGlobalOptions();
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
            title="✨ New Game Options" {...globalOptions} isAdmin={isAdmin} isLocked={false}
            onClose={() => setShowNewGameOptions(false)}
            onSave={async (nf, nt, np, isOverriding) => {
              resetGame();
              const opts = isOverriding ? { failOnTimeout: nf, questionTimeout: nt, wrongAnswerPenalty: np } : await fetchGlobalOptions();
              setGlobalOptions(opts);
              setShowNewGameOptions(false);
              setShowStartScreen(false);
              setShowAddPlayer(true);
              showToast("New game started! ✨");
            }}
          />
        </div>
      )}

      {selectedProfilePlayer && (
        <ProfileModal 
          player={selectedProfilePlayer} onClose={() => setSelectedProfilePlayer(null)} 
          onUpdatePlayer={async (id, updates) => {
            setPlayers(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
            if (isAdmin) {
              await supabase.from('players').update(updates).eq('id', id);
              fetchAllDBPlayers();
            }
            setSelectedProfilePlayer(prev => prev?.id === id ? { ...prev, ...updates } : prev);
          }} 
        />
      )}

      {showAddPlayer && (
        <AddPlayerModal 
          allDBPlayers={allDBPlayers} existingPlayers={players} 
          onClose={() => setShowAddPlayer(false)} onAdd={handleAddExistingPlayer} onCreate={handleCreatePlayer} 
        />
      )}

      {showLoadModal && (
        <LoadGameModal games={savedGames} onClose={() => setShowLoadModal(false)} onLoad={(g) => handleLoadGame(g)} />
      )}

      {notification && <div className="toast-notification">{notification}</div>}

      {flyingCoins.map(coin => (
        <FlyingCoin key={coin.id} coin={coin} onComplete={(id) => setFlyingCoins(prev => prev.filter(c => c.id !== id))} />
      ))}

      {showPlayersStats && (
        <HallOfFame 
          allDBPlayers={allDBPlayers} 
          onClose={() => setShowPlayersStats(false)} 
          onPlayerClick={(player) => setSelectedProfilePlayer(player)}
        />
      )}
    </div>
  );
}

export default App;
