import React, { useState } from 'react';
import './StartScreen.css';

export default function StartScreen({ games, isLoading, onNewGame, onLoadGame }) {
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextSlide = () => {
    if (currentIndex + 3 < games.length) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const prevSlide = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const visibleGames = games.slice(currentIndex, currentIndex + 3);

  // Helper to get category color index
  const CATEGORY_COLORS = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];

  return (
    <div className="start-screen">
      <div className="start-content">
        <div className="unfinished-games">
          <h2 className="section-title">Resume Unfinished Games</h2>
          
          <div className="carousel-container">
            {isLoading ? (
              <div className="games-loading">
                <div className="loading-skeleton"></div>
                <div className="loading-skeleton"></div>
                <div className="loading-skeleton"></div>
              </div>
            ) : games.length > 0 ? (
              <>
                {currentIndex > 0 && (
                  <button className="carousel-arrow left" onClick={prevSlide}>
                    <span className="arrow-icon">◀</span>
                  </button>
                )}
                
                <div className="games-timeline">
                  {visibleGames.map(game => (
                    <div key={game.id} className="game-card timeline-card" onClick={() => onLoadGame(game)}>
                      <div className="game-card-header">
                        <span className="game-date">{new Date(game.created_at).toLocaleDateString()}</span>
                        <span className="game-time">{new Date(game.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      
                      <div className="game-card-body">
                        <div className="players-progress-list">
                          {game.players_state.map(p => (
                            <div key={p.id} className="player-progress-item">
                              <div 
                                className="mini-avatar-small" 
                                style={{ 
                                  backgroundColor: `var(--player-${p.color})`,
                                  backgroundImage: p.avatar_url ? `url(${p.avatar_url})` : 'none',
                                  backgroundSize: 'cover'
                                }}
                              ></div>
                              <div className="player-stats-mini">
                                <span className="player-name-mini">{p.name}</span>
                                <div className="stats-row-mini">
                                  <div className="wedges-mini">
                                    {CATEGORY_COLORS.map((color, idx) => (
                                      <div 
                                        key={idx} 
                                        className={`wedge-dot ${p.wedges.includes(idx) ? 'active' : ''}`}
                                        style={{ backgroundColor: p.wedges.includes(idx) ? `var(--cat-${color})` : 'rgba(255,255,255,0.1)' }}
                                      ></div>
                                    ))}
                                  </div>
                                  <span className="coins-mini">🪙 {p.coins || 0}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="game-card-footer">
                        <span className="current-turn-badge">
                          Turn: {game.players_state[game.turn_index]?.name}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                {currentIndex + 3 < games.length && (
                  <button className="carousel-arrow right" onClick={nextSlide}>
                    <span className="arrow-icon">▶</span>
                  </button>
                )}
              </>
            ) : (
              <div className="no-games-message">
                <p>No unfinished journeys yet. Ready to start a new one? ✨</p>
              </div>
            )}
          </div>
        </div>
        
        <div className="or-divider">
          <span>OR</span>
        </div>

        <button className="new-game-btn" onClick={onNewGame}>
          <span className="sparkle">✨</span> START NEW GAME
        </button>
      </div>
    </div>
  );
}
