import React, { useState, useEffect } from 'react';
import './QuestionCard.css';

const CATEGORIES = ['blue', 'yellow', 'pink', 'brown', 'green', 'orange'];
const CATEGORY_NAMES = {
  blue: 'Geography / Social Science',
  yellow: 'History / Maths',
  pink: 'Entertainment / Spanish Vocab',
  brown: 'Arts & Lit / Spanish Lit',
  green: 'Science & Nature',
  orange: 'Sports & Hobbies / English'
};

export default function QuestionCard({ categoryIndex, difficulty, questionObj, onCorrect, onIncorrect, failOnTimeout, playerCoins, onSkip, questionTimeout = 60 }) {
  const [showAnswer, setShowAnswer] = useState(false);
  const [isSkipped, setIsSkipped] = useState(false);
  const [timeLeft, setTimeLeft] = useState(questionTimeout);
  const colorName = CATEGORIES[categoryIndex % 6];

  const SKIP_COST = 250;
  const canAffordSkip = playerCoins >= SKIP_COST;

  useEffect(() => {
    if (timeLeft <= 0 || isSkipped) {
      if (failOnTimeout && !showAnswer && !isSkipped) {
        onIncorrect();
      }
      return;
    }
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft, failOnTimeout, onIncorrect, showAnswer, isSkipped]);

  const handleInternalSkip = () => {
    if (!canAffordSkip) return;
    const success = onSkip();
    if (success) {
      setShowAnswer(true);
      setIsSkipped(true);
    }
  };

  const questionText = questionObj ? questionObj.pregunta : 'Cargando pregunta...';
  const answerText = questionObj ? questionObj.respuesta : 'Cargando respuesta...';
  const levelLoaded = questionObj ? questionObj._loadedLevel : null;

  const barWidth = `${(Math.max(0, timeLeft) / questionTimeout) * 100}%`;
  const barColor = isSkipped ? '#94a3b8' : (timeLeft > (questionTimeout / 2) ? 'var(--cat-green)' : timeLeft > (questionTimeout / 6) ? 'var(--cat-yellow)' : 'var(--cat-pink)');

  return (
    <div className="question-card" style={{ borderTop: `6px solid var(--cat-${colorName})` }}>
      <div className="qc-header">
        <span className="qc-category" style={{ color: `var(--cat-${colorName})` }}>
          {CATEGORY_NAMES[colorName]}
        </span>
        <span className="qc-difficulty">
          {difficulty} {levelLoaded && levelLoaded !== 99 ? `(Lvl: ${levelLoaded})` : ''}
        </span>
      </div>
      
      <div className="qc-body">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem' }}>
          <div style={{ flex: 1, height: '8px', backgroundColor: 'var(--panel-border)', borderRadius: '4px', overflow: 'hidden' }}>
            <div style={{ height: '100%', width: barWidth, backgroundColor: barColor, transition: 'width 1s linear, background-color 0.5s ease' }}></div>
          </div>
          <span style={{ fontSize: '0.8rem', color: barColor, fontWeight: 'bold', width: '20px' }}>{isSkipped ? '—' : Math.max(0, timeLeft)}</span>
        </div>
        
        <p className="qc-question">{questionText}</p>
        
        {showAnswer ? (
          <div className="qc-answer-section">
            <hr />
            <p className="qc-answer-title">Respuesta:</p>
            <p className="qc-answer">{answerText}</p>
            
            <div className="qc-actions">
              <button className="btn-correct" onClick={() => onCorrect(isSkipped ? 0 : Math.max(0, timeLeft))}>
                {isSkipped ? 'Continue' : 'Correct (Keep Rolling)'}
              </button>
              <button 
                className="btn-incorrect" 
                onClick={onIncorrect} 
                disabled={isSkipped}
                style={{ opacity: isSkipped ? 0.5 : 1, cursor: isSkipped ? 'not-allowed' : 'pointer' }}
              >
                Incorrect (Next Player)
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <button className="btn-show-answer" onClick={() => setShowAnswer(true)}>
              Show Answer
            </button>
            <button 
              className="btn-show-answer" 
              onClick={handleInternalSkip}
              disabled={!canAffordSkip}
              style={{ 
                backgroundColor: canAffordSkip ? '#334155' : '#1e293b', 
                fontSize: '0.9rem',
                opacity: canAffordSkip ? 1 : 0.5
              }}
            >
              Skip Question (💸 250 coins)
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
