import React from 'react';
import PlayerCard from './PlayerCard';

export default function PlayerUI({ players, turnIndex, onDifficultyChange, onNameChange, onAddPlayer, onRemovePlayer, devMode, onDevWin, onProfileClick, started }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: '0.75rem',
      padding: '0.5rem 0',
      width: '100%',
      maxHeight: '100vh',
      overflow: 'visible'
    }}>
      <h2 style={{ marginBottom: '0.5rem', textAlign: 'center' }}>Players</h2>
      {players.map((p, idx) => (
        <PlayerCard 
          key={p.id} 
          player={p} 
          isTurn={idx === turnIndex} 
          onDifficultyChange={onDifficultyChange}
          onNameChange={onNameChange}
          onRemove={() => onRemovePlayer(p.id)}
          devMode={devMode}
          onDevWin={() => onDevWin(p.id)}
          onProfileClick={onProfileClick}
        />
      ))}
      {players.length < 6 && (
        <button 
          className="dev-btn" 
          onClick={onAddPlayer} 
          disabled={started}
          style={{ 
            marginTop: '0.5rem', 
            backgroundColor: started ? 'rgba(255,255,255,0.05)' : 'var(--panel-border)', 
            color: started ? '#64748b' : 'var(--text-color)',
            cursor: started ? 'not-allowed' : 'pointer',
            opacity: started ? 0.6 : 1,
            border: started ? '1px dashed rgba(255,255,255,0.1)' : '1px solid transparent'
          }}
        >
          {started ? "🔒 Game in Progress" : "+ Add Player"}
        </button>
      )}
    </div>
  );
}
