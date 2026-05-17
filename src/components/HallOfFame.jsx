import React from 'react';

function HallOfFame({ allDBPlayers, onClose, onPlayerClick }) {
  return (
    <div className="win-overlay" onClick={onClose}>
      <div className="win-content" onClick={e => e.stopPropagation()} style={{ maxWidth: '800px', width: '90%', maxHeight: '85vh', overflowY: 'auto' }}>
        <h2 style={{ color: 'white', textAlign: 'center', fontSize: '2.5rem', marginBottom: '2rem' }}>Hall of Fame 🏆</h2>
        <div style={{ display: 'grid', gap: '1rem' }}>
          {[...allDBPlayers].sort((a, b) => (b.coins || 0) - (a.coins || 0)).map((p, idx) => (
            <div 
              key={p.id} 
              className="game-card" 
              onClick={() => onPlayerClick && onPlayerClick(p)}
              style={{ 
                cursor: 'pointer', 
                display: 'flex', 
                flexDirection: 'row', 
                alignItems: 'center', 
                gap: '1.5rem', 
                padding: '1rem 2rem',
                transition: 'all 0.2s ease-in-out'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.borderColor = `var(--player-${p.color})`;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'none';
                e.currentTarget.style.borderColor = 'var(--panel-border)';
              }}
            >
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
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  borderRadius: '50%',
                  border: `3px solid var(--player-${p.color})`,
                  margin: 0,
                  flexShrink: 0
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
        <button className="dev-btn" onClick={onClose} style={{ width: '100%', marginTop: '2rem' }}>Close</button>
      </div>
    </div>
  );
}

export default HallOfFame;
