import React, { useState } from 'react';
import { supabase } from '../supabaseClient';
import './Login.css';

export default function Login() {
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      setMessage('');
      setError('');
      
      const { error } = await supabase.auth.signInWithOtp({ email });
      if (error) throw error;
      
      setMessage('Check your email for the login link!');
    } catch (error) {
      setError(error.error_description || error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-box">
        <h1 className="win-title" style={{ fontSize: '2.5rem', marginBottom: '1rem', marginTop: 0 }}>Family Trivial</h1>
        <p className="login-subtitle">Sign in to access the game.</p>
        
        <form onSubmit={handleLogin} className="login-form">
          <input
            className="login-input"
            type="email"
            placeholder="Your email address"
            value={email}
            required
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="dev-btn" disabled={loading} style={{ padding: '1rem', fontSize: '1.1rem' }}>
            {loading ? 'Sending link...' : 'Send Magic Link'}
          </button>
        </form>
        
        {message && <p className="login-success">{message}</p>}
        {error && <p className="login-error">{error}</p>}
      </div>
    </div>
  );
}
