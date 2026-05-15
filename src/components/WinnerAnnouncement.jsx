import React from 'react';

function WinnerAnnouncement({ currentWinner, players, onEndGame, onKeepPlaying }) {
  if (!currentWinner) return null;

  return (
    <div className="win-overlay">
      <div className="win-content">
        <h1 className="win-title">🎉 WINNER! 🎉</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <div className="player-token" style={{ backgroundColor: `var(--player-${currentWinner.color})`, borderColor: '#fff', width: '40px', height: '40px', borderWidth: '4px', borderStyle: 'solid', borderRadius: '50%' }}></div>
          <h2 style={{ fontSize: '3rem', margin: 0, color: 'white' }}>{currentWinner.name}</h2>
        </div>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', width: '100%' }}>
          <button className="dev-btn" onClick={onEndGame} style={{ fontSize: '1.2rem', padding: '1rem 2rem' }}>
            Finish Game
          </button>
          {players.filter(p => !p.hasFinished).length > 1 && (
            <button className="dev-btn" onClick={onKeepPlaying} style={{ fontSize: '1.2rem', padding: '1rem 2rem', backgroundColor: 'var(--cat-blue)' }}>
              Keep Playing
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default WinnerAnnouncement;
