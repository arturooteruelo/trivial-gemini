import React, { useState } from 'react';

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];
const CATEGORY_NAMES = ['Geography', 'History', 'Arts', 'Entertainment', 'Science', 'Sports'];

function DuelSelectionModal({ challenger, players, onStart }) {
  const [selectedOpponentId, setSelectedOpponentId] = useState(null);
  const [selectedCategoryIndex, setSelectedCategoryIndex] = useState(0);

  const opponents = players.filter(p => p.id !== challenger.id && !p.hasFinished);
  const isSinglePlayer = opponents.length === 0;

  return (
    <div className="win-overlay" style={{ zIndex: 4000 }}>
      <div className="win-content" style={{ minWidth: '400px', padding: '2.5rem' }}>
        <h2 style={{ color: 'white', fontSize: '2.5rem', marginBottom: '1rem' }}>⚔️ DUEL! ⚔️</h2>
        
        {isSinglePlayer ? (
          <p style={{ color: '#94a3b8', marginBottom: '2rem' }}>
            Challenge the game to earn a wedge! A random category will be chosen.
          </p>
        ) : (
          <>
            <div style={{ width: '100%', marginBottom: '2rem' }}>
              <h3 style={{ color: 'var(--cat-blue)', fontSize: '1.2rem', marginBottom: '1rem', textAlign: 'left' }}>1. Choose Opponent:</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
                {opponents.map(p => (
                  <button 
                    key={p.id}
                    className="menu-btn"
                    onClick={() => setSelectedOpponentId(p.id)}
                    style={{ 
                      flex: '1 1 120px',
                      borderColor: selectedOpponentId === p.id ? 'var(--cat-blue)' : 'var(--panel-border)',
                      backgroundColor: selectedOpponentId === p.id ? 'rgba(59, 130, 246, 0.2)' : 'transparent',
                      padding: '1rem'
                    }}
                  >
                    <div className="player-token" style={{ backgroundColor: `var(--player-${p.color})`, width: '20px', height: '20px', margin: '0 auto 0.5rem auto' }}></div>
                    {p.name}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ width: '100%', marginBottom: '2rem' }}>
              <h3 style={{ color: 'var(--cat-yellow)', fontSize: '1.2rem', marginBottom: '1rem', textAlign: 'left' }}>2. Choose Category:</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                {CATEGORIES.map((cat, idx) => (
                  <button 
                    key={cat}
                    onClick={() => setSelectedCategoryIndex(idx)}
                    style={{ 
                      padding: '0.75rem',
                      borderRadius: '8px',
                      border: `2px solid ${selectedCategoryIndex === idx ? 'white' : 'transparent'}`,
                      backgroundColor: `var(--cat-${cat})`,
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    {CATEGORY_NAMES[idx]}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        <button 
          className="new-game-btn" 
          onClick={() => {
            if (isSinglePlayer) {
              const randomCat = Math.floor(Math.random() * 6);
              onStart(null, randomCat);
            } else if (selectedOpponentId !== null) {
              onStart(selectedOpponentId, selectedCategoryIndex);
            }
          }}
          disabled={!isSinglePlayer && selectedOpponentId === null}
          style={{ width: '100%', marginTop: '1rem' }}
        >
          START DUEL
        </button>
      </div>
    </div>
  );
}

export default DuelSelectionModal;
