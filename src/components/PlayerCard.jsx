import React from 'react';
import './PlayerCard.css';

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

export default function PlayerCard({ player, isTurn, onDifficultyChange, onNameChange, onRemove, devMode, onDevWin, onProfileClick }) {

  return (
    <div 
      className={`player-card ${isTurn ? 'active' : ''} ${player.hasFinished ? 'finished' : ''}`} 
      style={{ 
        borderColor: isTurn ? '#ffffff' : `var(--player-${player.color}-border)`,
        opacity: player.hasFinished ? 0.6 : 1,
        filter: player.hasFinished ? 'grayscale(0.8)' : 'none',
        pointerEvents: player.hasFinished ? 'none' : 'auto'
      }}
    >
      {onRemove && (
        <button 
          className="remove-player-btn"
          onClick={onRemove}
          title="Remove Player"
        >
          &times;
        </button>
      )}
      
      <div className="player-header">
        <div className="player-info" style={{ width: '100%' }}>
          <div 
            className="player-token" 
            onClick={() => onProfileClick && onProfileClick(player.id)}
            style={{ 
              backgroundColor: `var(--player-${player.color})`, 
              backgroundImage: player.avatar_url ? `url(${player.avatar_url})` : 'none',
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              border: `2px solid ${isTurn ? '#ffffff' : `var(--player-${player.color}-border)`}`,
              cursor: 'pointer'
            }}
            title="View Profile"
          ></div>
          <div style={{ display: 'flex', flex: 1, justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', overflow: 'hidden' }}>
            <span 
              className="player-name-display"
              style={{ 
                fontSize: '1rem', 
                fontWeight: '600', 
                color: 'var(--text-color)',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                maxWidth: '160px'
              }}
            >
              {player.name}
            </span>
            <div className="wedges-container" style={{ marginTop: 0 }}>
              {devMode && (
                <span 
                  onClick={onDevWin} 
                  title="Dev: Give all wedges" 
                  style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', marginRight: '4px', fontSize: '0.8rem' }}
                >
                  🏆
                </span>
              )}
              {CATEGORIES.map((cat, idx) => {
                const hasWedge = player.wedges && player.wedges.includes(idx);
                return (
                  <div 
                    key={cat} 
                    className={`wedge ${hasWedge ? '' : 'empty'}`}
                    style={{ backgroundColor: hasWedge ? `var(--cat-${cat})` : 'transparent', borderColor: `var(--cat-${cat})` }}
                    title={`Category: ${cat}`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', fontSize: '0.85rem', color: '#94a3b8' }}>
        <div style={{ display: 'flex', gap: '1rem' }}>
          <div className="counter-item correct" title="Correct Answers">✅ {player.correct_answers || 0}</div>
          <div className="counter-item wrong" title="Wrong Answers">❌ {player.wrong_answers || 0}</div>
        </div>
        <div id={`player-coin-${player.id}`} style={{ display: 'flex', alignItems: 'center', gap: '4px', background: '#334155', padding: '1px 6px', borderRadius: '8px', fontSize: '0.8rem', color: 'gold', fontWeight: 'bold' }}>
          🪙 {player.coins || 0}
        </div>
      </div>
    </div>
  );
}
