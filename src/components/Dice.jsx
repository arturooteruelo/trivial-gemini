import React, { useState, useEffect } from 'react';
import './Dice.css';

export default function Dice({ onRoll, disabled, devMode, mode = 'full', value: externalValue, isRolling: externalRolling, setIsRolling: setExternalRolling, devValue, setDevValue }) {
  const [internalValue, setInternalValue] = useState(externalValue || 1);
  const [internalRolling, setInternalRolling] = useState(false);
  const [internalDevValue, setInternalDevValue] = useState(1);

  const isRolling = externalRolling !== undefined ? externalRolling : internalRolling;
  const setIsRolling = setExternalRolling || setInternalRolling;
  
  const currentDevValue = devValue !== undefined ? devValue : internalDevValue;
  const setCurrentDevValue = setDevValue || setInternalDevValue;
  
  // Use a local state for the visual value during rolling to ensure it updates rapidly
  const [visualValue, setVisualValue] = useState(externalValue || 1);

  useEffect(() => {
    if (isRolling) {
      const interval = setInterval(() => {
        setVisualValue(Math.floor(Math.random() * 6) + 1);
      }, 50);
      return () => clearInterval(interval);
    } else {
      setVisualValue(externalValue || internalValue || 1);
    }
  }, [isRolling, externalValue, internalValue]);

  const roll = () => {
    if (isRolling || disabled) return;
    setIsRolling(true);
    
    let rolls = 0;
    const interval = setInterval(() => {
      setInternalValue(Math.floor(Math.random() * 6) + 1);
      rolls++;
      if (rolls > 10) {
        clearInterval(interval);
        const finalValue = devMode ? currentDevValue : Math.floor(Math.random() * 6) + 1;
        setInternalValue(finalValue);
        setIsRolling(false);
        if (onRoll) onRoll(finalValue);
      }
    }, 50);
  };

  const renderDie = () => (
    <div className={`dice ${isRolling ? 'rolling' : ''}`} onClick={roll} style={{ cursor: disabled ? 'default' : 'pointer' }}>
      <div className={`dice-face dice-${visualValue}`}>
        {Array.from({ length: visualValue }).map((_, i) => (
          <span key={i} className="dot"></span>
        ))}
      </div>
    </div>
  );

  const renderButton = () => (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <button className="roll-btn" onClick={roll} disabled={isRolling || disabled} style={{ minWidth: '120px' }}>
        {isRolling ? 'Rolling...' : 'ROLL DICE'}
      </button>
    </div>
  );

  const renderDevSelector = () => (
    devMode ? (
      <select 
        value={currentDevValue} 
        onChange={e => setCurrentDevValue(parseInt(e.target.value))} 
        className="dev-select"
        disabled={isRolling || disabled}
        style={{ padding: '4px', borderRadius: '4px', background: '#334155', color: 'white', border: '1px solid #475569' }}
      >
        {[1, 2, 3, 4, 5, 6].map(num => (
          <option key={num} value={num}>{num}</option>
        ))}
      </select>
    ) : null
  );

  if (mode === 'button-only') return renderButton();
  if (mode === 'icon-only') return renderDie();
  if (mode === 'dev-only') return renderDevSelector();

  return (
    <div className="dice-container">
      {renderDie()}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {renderButton()}
        {renderDevSelector()}
      </div>
    </div>
  );
}
