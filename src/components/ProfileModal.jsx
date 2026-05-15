import React, { useState } from 'react';
import { supabase } from '../supabaseClient';

export default function ProfileModal({ player, onClose, onUpdatePlayer }) {
  const [activeTab, setActiveTab] = useState('Stats');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  
  // Local state for editable fields
  const [localName, setLocalName] = useState(player.name);
  const [localDifficulty, setLocalDifficulty] = useState(player.difficulty || 'adult');

  const kidOptions = Array.from({ length: 12 }, (_, i) => `kid-${i + 1}`);

  const handleFileUpload = async (e) => {
    try {
      const file = e.target.files[0];
      if (!file) return;
      
      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${player.id}-${Math.random()}.${fileExt}`;
      const filePath = `public/${fileName}`;
      
      const { error: uploadError } = await supabase.storage.from('avatars').upload(filePath, file);
      if (uploadError) throw uploadError;
      
      const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(filePath);
      
      onUpdatePlayer(player.id, { avatar_url: publicUrl });
    } catch (error) {
      alert(`Error uploading avatar: ${error.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveChanges = async () => {
    try {
      setSaving(true);
      await onUpdatePlayer(player.id, { 
        name: localName, 
        difficulty: localDifficulty 
      });
      // Give visual feedback or just close? User requested a button to persist.
      // We'll show a small toast or just update the UI.
    } catch (err) {
      alert("Failed to save changes: " + err.message);
    } finally {
      setSaving(false);
    }
  };

  const tabs = ['Stats', 'Options', 'Perks', 'Traits'];

  return (
    <div className="win-overlay" onClick={onClose}>
      <div className="win-content" onClick={e => e.stopPropagation()} style={{ minWidth: '450px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginBottom: '1rem' }}>
          <div className="player-token" style={{ 
            backgroundColor: `var(--player-${player.color})`, 
            backgroundImage: player.avatar_url ? `url(${player.avatar_url})` : 'none',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            borderColor: `var(--player-${player.color}-border)`, 
            width: '80px', 
            height: '80px', 
            borderWidth: '4px', 
            borderStyle: 'solid', 
            borderRadius: '50%',
            flexShrink: 0
          }}></div>
          <div>
            <h2 style={{ color: 'white', margin: 0, fontSize: '1.8rem' }}>{player.name}</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'gold', fontWeight: 'bold', marginTop: '0.25rem' }}>
              🪙 {player.coins || 0} <span style={{ color: '#94a3b8', fontWeight: 'normal', fontSize: '0.9rem' }}>Lifetime Coins</span>
            </div>
          </div>
        </div>

        {/* Tab Navigation */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--panel-border)', gap: '1rem' }}>
          {tabs.map(tab => (
            <div 
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{ 
                padding: '0.75rem 1rem', 
                color: activeTab === tab ? 'white' : '#94a3b8', 
                borderBottom: activeTab === tab ? '3px solid var(--cat-blue)' : '3px solid transparent',
                cursor: 'pointer',
                fontWeight: activeTab === tab ? 'bold' : 'normal',
                transition: 'all 0.2s'
              }}
            >
              {tab}
            </div>
          ))}
        </div>

        {/* Tab Content */}
        <div style={{ minHeight: '260px', marginTop: '1rem' }}>
          {activeTab === 'Stats' && (
            <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1.5rem', borderRadius: '12px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>✅ Correct Answers</span>
                <strong style={{ color: 'var(--cat-green)' }}>{player.correct_answers || 0}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>❌ Wrong Answers</span>
                <strong style={{ color: 'var(--cat-pink)' }}>{player.wrong_answers || 0}</strong>
              </div>
            </div>
          )}

          {activeTab === 'Options' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1rem', borderRadius: '12px' }}>
                <h4 style={{ color: '#94a3b8', marginTop: 0, marginBottom: '0.5rem', fontSize: '0.8rem' }}>PLAYER NAME</h4>
                <input 
                  type="text"
                  value={localName}
                  onChange={(e) => setLocalName(e.target.value)}
                  style={{ 
                    width: '100%', 
                    padding: '0.6rem', 
                    background: '#0f172a', 
                    border: '1px solid #334155', 
                    borderRadius: '6px', 
                    color: 'white',
                    fontSize: '1rem'
                  }}
                />
              </div>

              <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1rem', borderRadius: '12px' }}>
                <h4 style={{ color: '#94a3b8', marginTop: 0, marginBottom: '0.5rem', fontSize: '0.8rem' }}>GAMEPLAY LEVEL</h4>
                <select 
                  className="difficulty-select" 
                  value={localDifficulty} 
                  onChange={(e) => setLocalDifficulty(e.target.value)}
                  style={{ width: '100%', padding: '0.6rem', fontSize: '1rem' }}
                >
                  <option value="adult">Adult (Hard)</option>
                  <optgroup label="Kids (Easier)">
                    {kidOptions.map(opt => (
                      <option key={opt} value={opt}>Level {opt.split('-')[1]}</option>
                    ))}
                  </optgroup>
                </select>
              </div>

              <div style={{ background: 'rgba(15, 23, 42, 0.5)', padding: '1rem', borderRadius: '12px' }}>
                <h4 style={{ color: '#94a3b8', marginTop: 0, marginBottom: '0.5rem', fontSize: '0.8rem' }}>AVATAR</h4>
                <label className="dev-btn" style={{ textAlign: 'center', cursor: 'pointer', padding: '0.6rem', display: 'block', margin: 0, fontSize: '0.9rem' }}>
                  {uploading ? 'Uploading...' : '📷 Change Photo'}
                  <input 
                    type="file" 
                    accept="image/*" 
                    style={{ display: 'none' }} 
                    onChange={handleFileUpload} 
                    disabled={uploading}
                  />
                </label>
              </div>
            </div>
          )}

          {activeTab === 'Perks' && (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🛍️</div>
              <p>The Perk Shop is coming soon!</p>
              <p style={{ fontSize: '0.8rem' }}>Spend your lifetime coins on power-ups.</p>
            </div>
          )}

          {activeTab === 'Traits' && (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
              <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🎭</div>
              <p>Player Traits are coming soon!</p>
              <p style={{ fontSize: '0.8rem' }}>Unlock special abilities as you level up.</p>
            </div>
          )}
        </div>
        
        <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
          <button 
            className="dev-btn" 
            onClick={onClose} 
            style={{ flex: 1, backgroundColor: 'transparent', border: '1px solid var(--panel-border)', color: '#94a3b8' }}
          >
            Close
          </button>
          {activeTab === 'Options' && (
            <button 
              className="dev-btn" 
              onClick={handleSaveChanges} 
              disabled={saving}
              style={{ flex: 1, backgroundColor: 'var(--cat-blue)', color: 'white' }}
            >
              {saving ? 'Saving...' : '💾 Save Changes'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
