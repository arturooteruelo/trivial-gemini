import React, { useState } from 'react';

export default function AddPlayerModal({ allDBPlayers, existingPlayers, onClose, onAdd, onCreate }) {
  const [mode, setMode] = useState('select'); // 'select' or 'create'
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);

  // Players in DB who are NOT already in the current game
  const availablePlayers = allDBPlayers.filter(dbP => 
    !existingPlayers.some(p => p.id === dbP.id)
  );

  const togglePlayerSelection = (player) => {
    if (selectedIds.includes(player.id)) {
      setSelectedIds(selectedIds.filter(id => id !== player.id));
    } else {
      setSelectedIds([...selectedIds, player.id]);
    }
  };

  const handleAddSelected = () => {
    const playersToAdd = availablePlayers.filter(p => selectedIds.includes(p.id));
    if (playersToAdd.length > 0) {
      onAdd(playersToAdd);
    }
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError("Name cannot be empty.");
      return;
    }
    
    if (allDBPlayers.some(p => p.name.toLowerCase() === trimmedName.toLowerCase())) {
      setError("This player already exists in the database. Use 'Select Player' instead.");
      return;
    }
    
    onCreate(trimmedName);
  };

  const isDuplicate = allDBPlayers.some(p => p.name.toLowerCase() === name.trim().toLowerCase());

  return (
    <div className="win-overlay" onClick={onClose}>
      <div className="win-content" onClick={e => e.stopPropagation()} style={{ minWidth: '400px', padding: '2rem', maxHeight: '80vh', overflowY: 'auto' }}>
        <h2 style={{ color: 'white', marginTop: 0, textAlign: 'center' }}>
          {mode === 'select' ? 'Add Players' : 'Create New Player'}
        </h2>
        
        {mode === 'select' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
            <div className="players-list-scroll" style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem', paddingRight: '0.5rem' }}>
              {availablePlayers.length > 0 ? (
                availablePlayers.map(p => {
                  const isSelected = selectedIds.includes(p.id);
                  return (
                    <button 
                      key={p.id}
                      onClick={() => togglePlayerSelection(p)}
                      className="dev-btn"
                      style={{ 
                        display: 'flex', 
                        alignItems: 'center', 
                        gap: '1rem', 
                        textAlign: 'left', 
                        padding: '0.75rem 1rem',
                        background: isSelected ? 'rgba(59, 130, 246, 0.2)' : 'rgba(30, 41, 59, 0.5)',
                        border: isSelected ? '2px solid var(--cat-blue)' : '1px solid var(--panel-border)',
                        justifyContent: 'flex-start',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ 
                        width: '20px', 
                        height: '20px', 
                        borderRadius: '4px', 
                        border: '2px solid var(--cat-blue)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        backgroundColor: isSelected ? 'var(--cat-blue)' : 'transparent'
                      }}>
                        {isSelected && <span style={{ color: 'white', fontSize: '0.8rem' }}>✓</span>}
                      </div>
                      <div 
                        className="player-token" 
                        style={{ 
                          backgroundColor: `var(--player-${p.color})`, 
                          borderColor: `var(--player-${p.color}-border)`,
                          width: '24px',
                          height: '24px',
                          borderRadius: '50%',
                          border: '2px solid'
                        }}
                      ></div>
                      <span style={{ fontSize: '1.1rem', color: isSelected ? 'white' : 'var(--text-color)' }}>{p.name}</span>
                    </button>
                  );
                })
              ) : (
                <p style={{ color: '#94a3b8', textAlign: 'center', margin: '1rem 0' }}>No other players found in DB.</p>
              )}
            </div>

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              {selectedIds.length > 0 ? (
                <button 
                  type="button" 
                  className="dev-btn" 
                  onClick={handleAddSelected} 
                  style={{ flex: 2, backgroundColor: 'var(--cat-green)' }}
                >
                  Add {selectedIds.length} Player{selectedIds.length > 1 ? 's' : ''}
                </button>
              ) : (
                <button 
                  type="button" 
                  className="dev-btn" 
                  onClick={() => setMode('create')} 
                  style={{ flex: 2, backgroundColor: 'var(--cat-blue)' }}
                >
                  + Create Player
                </button>
              )}
              <button 
                type="button" 
                className="dev-btn" 
                onClick={onClose} 
                style={{ flex: 1, backgroundColor: 'transparent', border: '1px solid var(--panel-border)' }}
              >
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.5rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <input
                type="text"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(''); }}
                placeholder="Unique Username"
                style={{ 
                  padding: '1rem', 
                  borderRadius: '12px', 
                  border: `2px solid ${isDuplicate ? 'var(--cat-pink)' : 'var(--panel-border)'}`, 
                  background: 'var(--bg-color)', 
                  color: 'white', 
                  fontSize: '1.2rem',
                  outline: 'none'
                }}
                autoFocus
              />
              {isDuplicate && (
                <p style={{ color: 'var(--cat-pink)', margin: 0, fontSize: '0.9rem', fontWeight: 'bold' }}>
                  ⚠️ This username already exists!
                </p>
              )}
              {error && <p style={{ color: 'var(--cat-pink)', margin: 0, fontSize: '0.9rem' }}>{error}</p>}
            </div>
            
            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button 
                type="button" 
                className="dev-btn" 
                onClick={() => setMode('select')} 
                style={{ flex: 1, backgroundColor: 'transparent', border: '1px solid var(--panel-border)' }}
              >
                Back
              </button>
              <button 
                type="submit" 
                className="dev-btn" 
                disabled={isDuplicate || !name.trim()}
                style={{ flex: 1, opacity: (isDuplicate || !name.trim()) ? 0.5 : 1 }}
              >
                Create
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
