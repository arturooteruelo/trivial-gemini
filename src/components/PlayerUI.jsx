import React from 'react';
import PlayerCard from './PlayerCard';

export default function PlayerUI({ players, turnIndex, onDifficultyChange, onNameChange, onAddPlayer, onRemovePlayer, devMode, onDevWin, onProfileClick }) {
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
        <button className="dev-btn" onClick={onAddPlayer} style={{ marginTop: '0.5rem', backgroundColor: 'var(--panel-border)', color: 'var(--text-color)' }}>
          + Add Player
        </button>
      )}
    </div>
  );
}
