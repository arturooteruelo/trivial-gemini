import React from 'react';

function LoadingScreen() {
  return (
    <div className="start-screen" style={{ flexDirection: 'column', gap: '2rem' }}>
      <h1 className="logo-text big" style={{ animation: 'pulse 2s infinite' }}>Mind<span>Blaze</span></h1>
      <div style={{ width: '300px', height: '6px', background: 'var(--panel-border)', borderRadius: '3px', overflow: 'hidden', position: 'relative' }}>
        <div style={{ 
          position: 'absolute', 
          top: 0, 
          left: 0, 
          height: '100%', 
          width: '50%', 
          background: 'linear-gradient(90deg, var(--cat-blue), #2563eb)', 
          borderRadius: '3px',
          animation: 'loadingSweep 1.5s infinite ease-in-out'
        }}></div>
      </div>
      <p style={{ color: '#94a3b8', fontSize: '1.1rem', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Preparing your journey...</p>
      <style>{`
        @keyframes loadingSweep {
          0% { left: -50%; width: 30%; }
          50% { width: 60%; }
          100% { left: 100%; width: 30%; }
        }
      `}</style>
    </div>
  );
}

export default LoadingScreen;
