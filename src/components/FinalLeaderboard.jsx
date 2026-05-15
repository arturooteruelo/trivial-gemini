import React from 'react';

function FinalLeaderboard({ leaderboard, allDBPlayers, onReset }) {
  return (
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

        <button className="dev-btn" onClick={onReset} style={{ fontSize: '1.5rem', padding: '1rem 4rem', alignSelf: 'center' }}>
          Play Again
        </button>
      </div>
    </div>
  );
}

export default FinalLeaderboard;
