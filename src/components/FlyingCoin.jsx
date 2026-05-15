import React, { useState, useEffect } from 'react';

function FlyingCoin({ coin, onComplete }) {
  const [position, setPosition] = useState({ x: coin.startX, y: coin.startY });
  const [opacity, setOpacity] = useState(1);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const targetEl = document.getElementById(`player-coin-${coin.targetId}`);
    if (!targetEl) {
      onComplete(coin.id);
      return;
    }
    const targetRect = targetEl.getBoundingClientRect();
    
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPosition({
          x: targetRect.left + targetRect.width / 2,
          y: targetRect.top + targetRect.height / 2
        });
        setOpacity(0);
        setScale(0.5);
      });
    });

    const timer = setTimeout(() => onComplete(coin.id), 1000);
    return () => clearTimeout(timer);
  }, [coin, onComplete]);

  return (
    <div style={{
      position: 'fixed',
      left: 0,
      top: 0,
      transform: `translate(calc(${position.x}px - 50%), calc(${position.y}px - 50%)) scale(${scale})`,
      transition: 'transform 1s cubic-bezier(0.2, 0.8, 0.2, 1), opacity 1s ease-in',
      opacity,
      zIndex: 9999,
      pointerEvents: 'none',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      fontSize: '2rem',
      fontWeight: 'bold',
      color: 'gold',
      textShadow: '0 2px 4px rgba(0,0,0,0.5)'
    }}>
      🪙 <span style={{ fontSize: '1.2rem', marginLeft: '4px', color: '#4ade80' }}>+{coin.amount}</span>
    </div>
  );
}

export default FlyingCoin;
