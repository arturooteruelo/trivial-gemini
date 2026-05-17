import React from 'react';
import './Board.css';
import hubLogo from '../assets/hub-logo.png';
import rollAgainIcon from '../assets/roll-again.png';
import duelIcon from '../assets/duel.png';
import { getSpecialSpaceType } from '../utils/boardGraph';
import Dice from './Dice';

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

const getCategoryColor = (catIndex) => `var(--cat-${CATEGORIES[catIndex % 6]})`;
const getCategoryLightColor = (catIndex) => `var(--cat-${CATEGORIES[catIndex % 6]}-light)`;

export default function Board({ 
  players, 
  turnIndex, 
  reachableSpaces = [], 
  onSpaceClick,
  diceRoll,
  onRoll,
  isRolling,
  setIsRolling,
  devMode,
  nextTurn,
  currentWinner
}) {
  const [devDiceValue, setDevDiceValue] = React.useState(1);
  const center = 400;
  const radiusRim = 360;

  // Helper to get exact coordinates for any space ID
  const getCoordinates = (spaceId) => {
    if (spaceId === 'hub') return { cx: center, cy: center, angleDeg: 0 };
    
    if (spaceId.startsWith('spoke-')) {
      const parts = spaceId.split('-');
      const i = parseInt(parts[1], 10);
      const j = parseInt(parts[2], 10);
      const angleDeg = i * 60 - 90;
      const angleRad = (angleDeg * Math.PI) / 180;
      const r = 100 + j * 52; // Adjusted to balance gaps between hub and rim with new 360 radius
      return {
        cx: center + r * Math.cos(angleRad),
        cy: center + r * Math.sin(angleRad),
        angleDeg
      };
    }
    
    if (spaceId.startsWith('rim-')) {
      const k = parseInt(spaceId.split('-')[1], 10);
      const angleDeg = (k * 360) / 36 - 90;
      const angleRad = (angleDeg * Math.PI) / 180;
      return {
        cx: center + radiusRim * Math.cos(angleRad),
        cy: center + radiusRim * Math.sin(angleRad),
        angleDeg
      };
    }
    return { cx: center, cy: center, angleDeg: 0 }; // fallback
  };

  const renderSpace = (id, colorIndex, spaceShape, isHQ) => {
    const { cx, cy, angleDeg } = getCoordinates(id);
    const isReachable = reachableSpaces.includes(id);
    
    let width = 36;
    let height = 46;
    
    if (spaceShape === 'hq') {
      width = 52;
      height = 52;
    }

    const renderStar = () => {
      const outerRadius = 14;
      const innerRadius = 6;
      const points = [];
      for (let i = 0; i < 10; i++) {
        const radius = i % 2 === 0 ? outerRadius : innerRadius;
        const angle = (i * 36 - 90) * Math.PI / 180;
        points.push(`${cx + radius * Math.cos(angle)},${cy + radius * Math.sin(angle)}`);
      }
      return (
        <polygon 
          points={points.join(' ')} 
          fill="rgba(255, 255, 255, 0.4)" 
          style={{ pointerEvents: 'none' }}
        />
      );
    };



    const renderSpecialIcon = (type) => {
      const icon = type === 'roll-again' ? rollAgainIcon : duelIcon;
      const iconWidth = width;
      const iconHeight = height;
      const clipId = `clip-${id}`;
      return (
        <g>
          <defs>
            <clipPath id={clipId}>
              <rect 
                x={cx - width/2} 
                y={cy - height/2} 
                width={width}
                height={height}
                rx={6}
                transform={`rotate(${angleDeg}, ${cx}, ${cy})`}
              />
            </clipPath>
          </defs>
          <image 
            href={icon} 
            x={cx - iconWidth/2} 
            y={cy - iconHeight/2} 
            width={iconWidth} 
            height={iconHeight} 
            clipPath={`url(#${clipId})`}
            preserveAspectRatio="xMidYMid slice"
            style={{ pointerEvents: 'none' }}
            transform={`rotate(${angleDeg}, ${cx}, ${cy})`}
          />
        </g>
      );
    };

    const specialType = getSpecialSpaceType(id);

    return (
      <g key={id}>
        {!specialType && (
          <rect 
            x={cx - width/2} 
            y={cy - height/2} 
            width={width}
            height={height}
            rx={6}
            fill={getCategoryColor(colorIndex)} 
            stroke={getCategoryLightColor(colorIndex)} 
            strokeWidth={isHQ ? 4 : 2}
            transform={`rotate(${angleDeg}, ${cx}, ${cy})`}
            className={isReachable ? 'reachable-space' : ''}
            onClick={() => isReachable && onSpaceClick && onSpaceClick(id)}
            style={{ cursor: isReachable ? 'pointer' : 'default' }}
          />
        )}
        {specialType && (
           <rect 
            x={cx - width/2} 
            y={cy - height/2} 
            width={width}
            height={height}
            rx={6}
            fill="white"
            stroke="var(--path-color)"
            strokeWidth={2}
            transform={`rotate(${angleDeg}, ${cx}, ${cy})`}
            className={isReachable ? 'reachable-space' : ''}
            onClick={() => isReachable && onSpaceClick && onSpaceClick(id)}
            style={{ cursor: isReachable ? 'pointer' : 'default' }}
          />
        )}
        {isHQ && renderStar()}
        {specialType && renderSpecialIcon(specialType)}
      </g>
    );
  };
  
  // Render hub
  const renderHub = () => {
    const id = 'hub';
    const isReachable = reachableSpaces.includes(id);
    const hexRadius = 65;
    const points = Array.from({length: 6}).map((_, i) => {
      // Offset by 30 degrees so flat edges face the spokes
      const angle = (i * 60 - 60) * Math.PI / 180;
      return `${center + hexRadius * Math.cos(angle)},${center + hexRadius * Math.sin(angle)}`;
    }).join(' ');

    return (
      <g id={id}>
        <polygon 
          points={points}
          fill="var(--hub-color)" 
          stroke="var(--path-color)"
          strokeWidth={2}
          className={isReachable ? 'reachable-space' : ''}
          onClick={() => isReachable && onSpaceClick && onSpaceClick(id)}
          style={{ cursor: isReachable ? 'pointer' : 'default' }}
        />
        <image 
          href={hubLogo} 
          x={center - 65} 
          y={center - 65} 
          width={130} 
          height={130} 
          clipPath={`url(#hub-clip)`}
          preserveAspectRatio="xMidYMid slice"
          style={{ pointerEvents: 'none' }}
        />
        <defs>
          <clipPath id="hub-clip">
            <polygon points={points} />
          </clipPath>
        </defs>
      </g>
    );
  };
  
  // Render spokes
  const renderSpokes = () => {
    const spaces = [];
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 5; j++) {
        const id = `spoke-${i}-${j}`;
        const colorIndex = (i + j + 1) % 6;
        spaces.push(renderSpace(id, colorIndex, 'spoke', false));
      }
    }
    return <g id="spokes">{spaces}</g>;
  };

  // Render rim
  const renderRim = () => {
    const spaces = [];
    const totalRimSpaces = 36; 
    for (let k = 0; k < totalRimSpaces; k++) {
      const id = `rim-${k}`;
      const isHQ = k % 6 === 0;
      let finalColorIndex = isHQ ? (k / 6) : ((k + Math.floor(k / 6)) % 6);
      
      spaces.push(renderSpace(id, finalColorIndex, isHQ ? 'hq' : 'rim', isHQ));
    }
    return <g id="rim">{spaces}</g>;
  };
  
  // Render players
  const renderPlayers = () => {
    if (!players || players.length === 0) return null;
    
    // Group players by position to offset them if they share a space
    const positionMap = {};
    players.forEach(p => {
      const pos = p.position || 'hub';
      if (!positionMap[pos]) positionMap[pos] = [];
      positionMap[pos].push(p);
    });

    const activePlayerId = players[turnIndex]?.id;

    const renderedPlayers = [];
    Object.entries(positionMap).forEach(([pos, occupants]) => {
      const { cx, cy } = getCoordinates(pos);
      
      // Sort so active player renders last (on top)
      occupants.sort((a, b) => {
        if (a.id === activePlayerId) return 1;
        if (b.id === activePlayerId) return -1;
        return 0;
      });

      occupants.forEach((p, idx) => {
        const isActive = p.id === activePlayerId;
        // Offset slightly to avoid overlap
        const offsetAngle = (idx * 360 / occupants.length) * Math.PI / 180;
        const r = occupants.length > 1 ? 12 : 0; // offset radius
        const px = cx + r * Math.cos(offsetAngle);
        const py = cy + r * Math.sin(offsetAngle);
        
        renderedPlayers.push(
          <g key={p.id} style={{ 
            filter: isActive ? 'drop-shadow(0 0 10px rgba(255, 255, 255, 0.8))' : 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))',
            zIndex: isActive ? 10 : 1
          }}>
            {p.avatar_url ? (
              <>
                <defs>
                  <clipPath id={`clip-${p.id}`}>
                    <circle cx={px} cy={py} r={isActive ? 30 : 18} style={{ transition: 'all 0.3s ease' }} />
                  </clipPath>
                </defs>
                <image 
                  href={p.avatar_url} 
                  x={px - (isActive ? 30 : 18)} 
                  y={py - (isActive ? 30 : 18)} 
                  width={isActive ? 60 : 36} 
                  height={isActive ? 60 : 36} 
                  clipPath={`url(#clip-${p.id})`}
                  preserveAspectRatio="xMidYMid slice"
                  style={{ transition: 'all 0.3s ease' }}
                />
              </>
            ) : (
              <circle 
                cx={px} 
                cy={py} 
                r={isActive ? 30 : 18} 
                fill={`var(--player-${p.color})`} 
                stroke={isActive ? "#064e3b" : "#7f1d1d"} 
                strokeWidth={2} 
                style={{ transition: 'all 0.3s ease' }}
              />
            )}
            <circle 
              cx={px} 
              cy={py} 
              r={isActive ? 30 : 18} 
              fill="none"
              stroke={isActive ? "#064e3b" : "#7f1d1d"} 
              strokeWidth={2} 
              style={{ transition: 'all 0.3s ease' }}
            />
          </g>
        );
      });
    });

    return <g id="players">{renderedPlayers}</g>;
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', height: '100%', maxWidth: 'none', flex: 1 }}>
      <svg viewBox="0 0 800 800" style={{ width: '100%', height: '100%', maxHeight: '90vh', filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.2))' }}>
        <circle cx={center} cy={center} r={396} fill="var(--board-bg)" stroke="var(--panel-border)" strokeWidth={8} />
        
        {/* Draw connection lines */}
        {Array.from({length: 6}).map((_, i) => {
          const angleRad = (i * 60 - 90) * Math.PI / 180;
          return (
            <line 
              key={`line-${i}`}
              x1={center + 56 * Math.cos(angleRad)} 
              y1={center + 56 * Math.sin(angleRad)}
              x2={center + radiusRim * Math.cos(angleRad)} 
              y2={center + radiusRim * Math.sin(angleRad)}
              stroke="var(--path-color)" 
              strokeWidth={4} 
              opacity={0.3}
            />
          );
        })}
        <circle cx={center} cy={center} r={radiusRim} fill="none" stroke="var(--path-color)" strokeWidth={4} opacity={0.3} />
        
        {/* Dice UI in triangular spaces */}
        {!currentWinner && players.length > 0 && (
          <g id="board-dice-ui">
            {/* Left triangular space: Roll Button */}
            <foreignObject x={center - 250} y={center - 35} width={150} height={70}>
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', width: '100%', height: '100%' }}>
                <Dice 
                  mode="button-only" 
                  onRoll={onRoll} 
                  disabled={diceRoll !== null || isRolling} 
                  isRolling={isRolling}
                  setIsRolling={setIsRolling}
                  devMode={devMode} 
                  devValue={devDiceValue}
                  setDevValue={setDevDiceValue}
                />
              </div>
            </foreignObject>

            {/* Right triangular space: Dice Icon & Messages */}
            <foreignObject x={center + 100} y={center - 50} width={200} height={100}>
              <div style={{ 
                display: 'flex', 
                flexDirection: 'row', 
                justifyContent: 'center', 
                alignItems: 'center', 
                width: '100%', 
                height: '100%',
                gap: '0.75rem'
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                  <Dice 
                    mode="icon-only" 
                    value={diceRoll || 1} 
                    isRolling={isRolling} 
                    disabled={true} 
                  />
                  {diceRoll !== null && reachableSpaces.length === 0 && !isRolling && (
                    <button className="dev-btn" onClick={nextTurn} style={{ fontSize: '0.8rem', padding: '6px 12px', whiteSpace: 'nowrap', borderRadius: '15px' }}>
                      End Turn
                    </button>
                  )}
                </div>
                {devMode && (
                  <Dice 
                    mode="dev-only" 
                    devMode={true} 
                    devValue={devDiceValue}
                    setDevValue={setDevDiceValue}
                  />
                )}
              </div>
            </foreignObject>
          </g>
        )}

        {renderSpokes()}
        {renderRim()}
        {renderHub()}
        {renderPlayers()}
      </svg>
    </div>
  );
}
