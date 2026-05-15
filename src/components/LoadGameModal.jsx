import React from 'react';

export default function LoadGameModal({ games, onClose, onLoad }) {
  return (
    <div className="win-overlay" onClick={onClose}>
      <div className="win-content" onClick={e => e.stopPropagation()} style={{ minWidth: '400px' }}>
        <h2 style={{ color: 'white', marginTop: 0 }}>Load Saved Game</h2>
        <div style={{ maxHeight: '400px', overflowY: 'auto', marginTop: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {games.length === 0 ? (
            <p style={{ color: '#94a3b8' }}>No saved games found.</p>
          ) : (
            games.map(game => (
              <button 
                key={game.id} 
                className="dev-btn" 
                style={{ textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '1rem', backgroundColor: 'var(--panel-bg)' }}
                onClick={() => onLoad(game)}
              >
                <div>
                  <div style={{ fontWeight: 'bold' }}>{new Date(game.created_at).toLocaleDateString()} {new Date(game.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  <div style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                    {game.players_state.map(p => p.name).join(', ')}
                  </div>
                </div>
                <span style={{ fontSize: '1.2rem' }}>➡️</span>
              </button>
            ))
          )}
        </div>
        <button className="dev-btn" onClick={onClose} style={{ marginTop: '1.5rem', width: '100%', backgroundColor: 'transparent', border: '1px solid var(--panel-border)' }}>Close</button>
      </div>
    </div>
  );
}
