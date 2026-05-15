import React, { useState } from 'react';

function SettingsModal({ title = "⚙️ Global Settings", failOnTimeout, questionTimeout, wrongAnswerPenalty, isAdmin, isLocked, onClose, onSave }) {
  const [localFail, setLocalFail] = useState(failOnTimeout);
  const [localTimeout, setLocalTimeout] = useState(questionTimeout);
  const [localPenalty, setLocalPenalty] = useState(wrongAnswerPenalty || 0);
  const [isOverriding, setIsOverriding] = useState(false);

  const isNewGame = title.includes("New");

  return (
    <div className="win-content" onClick={e => e.stopPropagation()} style={{ minWidth: '350px', padding: '2rem' }}>
      <h2 style={{ color: 'white', marginTop: 0 }}>{title}</h2>
      
      {isLocked && (
        <p style={{ color: '#fbbf24', fontSize: '0.9rem', marginBottom: '1rem', padding: '0.5rem', backgroundColor: 'rgba(251, 191, 36, 0.1)', borderRadius: '4px' }}>
          ⚠️ These are global defaults. This active game uses its own "baked-in" settings which cannot be changed.
        </p>
      )}

      {isNewGame && (
        <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--cat-blue)', fontSize: '1.1rem', marginBottom: '2rem', padding: '1rem', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderRadius: '12px', cursor: 'pointer', border: '1px solid var(--cat-blue)' }}>
          <input 
            type="checkbox" 
            checked={isOverriding} 
            onChange={(e) => setIsOverriding(e.target.checked)} 
            style={{ width: '20px', height: '20px' }}
          />
          Override Global Defaults
        </label>
      )}

      <div style={{ opacity: isNewGame && !isOverriding ? 0.6 : 1, pointerEvents: isNewGame && !isOverriding ? 'none' : 'auto' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'white', fontSize: '1.2rem', margin: '2rem 0', cursor: 'pointer' }}>
          <input 
            type="checkbox" 
            checked={localFail} 
            onChange={(e) => setLocalFail(e.target.checked)} 
            style={{ width: '20px', height: '20px' }}
          />
          Fail on Timeout
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'white', fontSize: '1.2rem', marginBottom: '2rem' }}>
          Time to Answer:
          <select 
            value={localTimeout} 
            onChange={(e) => setLocalTimeout(parseInt(e.target.value))}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '8px', 
              background: '#1e293b', 
              color: 'white', 
              border: '1px solid #475569',
              fontSize: '1rem'
            }}
          >
            {[10, 20, 30, 45, 60].map(sec => (
              <option key={sec} value={sec}>{sec} Seconds</option>
            ))}
          </select>
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', color: 'white', fontSize: '1.2rem', marginBottom: '2rem' }}>
          Wrong Answer Penalty:
          <select 
            value={localPenalty} 
            onChange={(e) => setLocalPenalty(parseInt(e.target.value))}
            style={{ 
              padding: '0.75rem', 
              borderRadius: '8px', 
              background: '#1e293b', 
              color: 'white', 
              border: '1px solid #475569',
              fontSize: '1rem'
            }}
          >
            <option value={0}>None</option>
            <option value={5}>5 Coins</option>
            <option value={10}>10 Coins</option>
            <option value={20}>20 Coins</option>
          </select>
        </label>
      </div>

      <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '2rem' }}>
        {isNewGame 
          ? (isOverriding ? "Custom rules will be baked into this game." : "Global defaults will be used for this game.")
          : (isLocked ? "Global defaults are used for newly created games." : "Settings are locked once the game starts.")
        }
      </p>
      
      <div style={{ display: 'flex', gap: '1rem' }}>
        <button 
          className="dev-btn" 
          onClick={onClose} 
          style={{ flex: 1, backgroundColor: 'transparent', border: '1px solid var(--panel-border)', color: '#94a3b8' }}
        >
          Cancel
        </button>
        <button 
          className="dev-btn" 
          onClick={() => onSave(localFail, localTimeout, localPenalty, isOverriding)} 
          style={{ flex: 1, backgroundColor: 'var(--cat-blue)', color: 'white' }}
        >
          💾 {isNewGame ? "Start Game" : "Save Defaults"}
        </button>
      </div>
    </div>
  );
}

export default SettingsModal;
