import React from 'react';
import './MenuBar.css';
import CategoryBanner from './CategoryBanner';

export default function MenuBar({ 
  onNewGame, 
  onSaveGame, 
  onLoadGame, 
  hasSavedGames, 
  isGameActive,
  difficulty,
  onShowSettings,
  onShowPlayerStats,
  isHome = false
}) {
  return (
    <nav className="menu-bar">
      <div className="menu-left">
        <h1 className="logo-text">Mind<span>Blaze</span></h1>
      </div>

      <div className="menu-center">
        {!isHome && <CategoryBanner difficulty={difficulty} />}
      </div>

      <div className="menu-actions">
        {isHome ? (
          <>
            <button className="menu-btn" onClick={onShowPlayerStats} style={{ backgroundColor: 'var(--cat-blue)', color: 'white' }}>
              <span className="icon">🏆</span> Players
            </button>
            <button 
              className="menu-btn settings" 
              onClick={onShowSettings}
              title="Global Settings"
              style={{ padding: '0.5rem', background: 'transparent' }}
            >
              <span className="icon" style={{ fontSize: '1.4rem' }}>⚙️</span>
            </button>
          </>
        ) : (
          <>
            <button className="menu-btn" onClick={onNewGame}>
              <span className="icon">✨</span> New Game
            </button>
            <button 
              className="menu-btn" 
              onClick={onLoadGame} 
              disabled={!hasSavedGames}
              title={!hasSavedGames ? "No saved games found" : ""}
            >
              <span className="icon">📂</span> Load Game
            </button>
            <button 
              className="menu-btn save" 
              onClick={onSaveGame}
              disabled={!isGameActive}
            >
              <span className="icon">💾</span> Save Game
            </button>
            <button 
              className="menu-btn settings" 
              onClick={onShowSettings}
              title="Global Settings"
              style={{ padding: '0.5rem', background: 'transparent' }}
            >
              <span className="icon" style={{ fontSize: '1.4rem' }}>⚙️</span>
            </button>
          </>
        )}
      </div>
    </nav>
  );
}
