import React, { useEffect, useState } from 'react';
import { api, setToken } from '../services/api';

const PIN_LENGTH = 6;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

export default function PinLockScreen({ onUnlocked }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [shaking, setShaking] = useState(false);
  const [checking, setChecking] = useState(false);

  const submitPin = async (code) => {
    setChecking(true);
    setError('');
    try {
      const res = await api.login(code);
      setToken(res.token);
      onUnlocked(res);
    } catch (err) {
      setError(err.message || 'PIN salah!');
      setShaking(true);
      setTimeout(() => {
        setShaking(false);
        setPin('');
      }, 420);
    } finally {
      setChecking(false);
    }
  };

  const handleKey = (key) => {
    if (checking) return;
    setError('');
    if (key === 'clear') {
      setPin('');
      return;
    }
    if (key === 'back') {
      setPin((p) => p.slice(0, -1));
      return;
    }
    if (pin.length >= PIN_LENGTH) return;
    const next = pin + key;
    setPin(next);
    if (next.length === PIN_LENGTH) {
      submitPin(next);
    }
  };

  // Support keyboard fisik PC tanpa memicu keyboard tablet
  useEffect(() => {
    const onKeyDown = (e) => {
      if (checking) return;
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleKey(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKey('back');
      } else if (e.key === 'Escape') {
        handleKey('clear');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pin, checking]);

  return (
    <div className="pin-screen d-flex align-items-center justify-content-center p-3">
      <div className="pin-card text-center">
        <div className="brand-badge mx-auto mb-2 d-flex align-items-center justify-content-center" style={{ width: 52, height: 52 }}>
          <i className="bi bi-fire fs-3" />
        </div>
        <h1 className="h5 fw-800 mb-0 text-dark">Haji Aah Putra</h1>
        <p className="small text-muted mb-3">Masukkan 6 digit PIN Kasir</p>

        {/* 6 Titik PIN */}
        <div className={`pin-dots d-flex justify-content-center gap-3 mb-2 ${shaking ? 'pin-shake' : ''}`}>
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <span key={i} className={`pin-dot ${i < pin.length ? 'filled' : ''}`} />
          ))}
        </div>

        <div className="pin-error-slot mb-3">
          {checking ? (
            <span className="small text-muted fw-semibold">Memeriksa PIN...</span>
          ) : error ? (
            <span className="small text-danger fw-bold">{error}</span>
          ) : (
            <span className="small text-muted">&nbsp;</span>
          )}
        </div>

        {/* Numpad Sentuh Tablet */}
        <div className="pin-pad">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              disabled={checking}
              className={`pin-key ${k === 'clear' ? 'pin-key-util' : k === 'back' ? 'pin-key-del' : ''}`}
              onClick={() => handleKey(k)}
            >
              {k === 'clear' ? 'C' : k === 'back' ? <i className="bi bi-backspace" /> : k}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
