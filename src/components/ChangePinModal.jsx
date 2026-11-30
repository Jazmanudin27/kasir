import React, { useEffect, useState } from 'react';
import { api } from '../services/api';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'];

export default function ChangePinModal({ open, onClose, onSuccess }) {
  const [step, setStep] = useState('old'); // 'old' | 'new'
  const [oldPin, setOldPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setStep('old');
      setOldPin('');
      setNewPin('');
      setError('');
      setSaving(false);
    }
  }, [open]);

  if (!open) return null;

  const activeVal = step === 'old' ? oldPin : newPin;
  const setActiveVal = step === 'old' ? setOldPin : setNewPin;

  const handleSave = async (finalNewPin) => {
    setSaving(true);
    setError('');
    try {
      await api.changePin(oldPin, finalNewPin);
      onSuccess?.('PIN berhasil diubah');
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal mengganti PIN');
      setStep('old');
      setOldPin('');
      setNewPin('');
    } finally {
      setSaving(false);
    }
  };

  const handleKey = (k) => {
    if (saving) return;
    setError('');
    if (k === 'clear') {
      setActiveVal('');
      return;
    }
    if (k === 'back') {
      setActiveVal((v) => v.slice(0, -1));
      return;
    }
    if (activeVal.length >= 6) return;
    const next = activeVal + k;
    setActiveVal(next);

    if (next.length === 6) {
      if (step === 'old') {
        setTimeout(() => setStep('new'), 160);
      } else {
        handleSave(next);
      }
    }
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div className="pos-modal-dialog" style={{ maxWidth: 360 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-pos">
          <div className="modal-header-warm d-flex align-items-center justify-content-between py-3 px-4">
            <h5 className="mb-0 fw-bold fs-6 d-flex align-items-center gap-2">
              <i className="bi bi-shield-lock-fill" /> Ganti PIN Kasir
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} />
          </div>

          <div className="p-4 text-center">
            <div className="fw-bold mb-1">
              {step === 'old' ? 'Masukkan PIN Lama (6 digit)' : 'Masukkan PIN Baru (6 digit)'}
            </div>
            <div className="small text-muted mb-3">
              {step === 'old' ? 'Langkah 1 dari 2' : 'Langkah 2 dari 2'}
            </div>

            <div className="pin-dots d-flex justify-content-center gap-3 mb-2">
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className={`pin-dot ${i < activeVal.length ? 'filled' : ''}`} />
              ))}
            </div>

            <div className="pin-error-slot mb-3">
              {saving ? (
                <span className="small text-muted fw-semibold">Menyimpan PIN...</span>
              ) : error ? (
                <span className="small text-danger fw-bold">{error}</span>
              ) : (
                <span className="small">&nbsp;</span>
              )}
            </div>

            <div className="pin-pad">
              {KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  disabled={saving}
                  className={`pin-key ${k === 'clear' ? 'pin-key-util' : k === 'back' ? 'pin-key-del' : ''}`}
                  onClick={() => handleKey(k)}
                >
                  {k === 'clear' ? 'C' : k === 'back' ? <i className="bi bi-backspace" /> : k}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
