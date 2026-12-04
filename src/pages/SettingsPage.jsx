import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { formatRupiah } from '../utils/format';

export default function SettingsPage({ billing, onBillingUpdated, onNotify }) {
  const [locked, setLocked] = useState(Boolean(billing?.locked));
  const [amount, setAmount] = useState(String(billing?.amount ?? 700000));
  const [message, setMessage] = useState(billing?.message || '');
  const [contact, setContact] = useState(billing?.contact || '');
  const [newKasirPin, setNewKasirPin] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .getSettings()
      .then((res) => {
        if (res?.billing) {
          setLocked(Boolean(res.billing.locked));
          setAmount(String(res.billing.amount ?? 700000));
          setMessage(res.billing.message || '');
          setContact(res.billing.contact || '');
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        locked,
        amount: Number(String(amount).replace(/\D/g, '')) || 0,
        message,
        contact
      };
      if (newKasirPin.trim()) {
        payload.new_kasir_pin = newKasirPin.trim();
      }
      const res = await api.updateSettings(payload);
      if (res?.billing) {
        onBillingUpdated?.(res.billing);
      }
      setNewKasirPin('');
      onNotify?.('Pengaturan Super Admin disimpan');
    } catch (err) {
      onNotify?.(err.message || 'Gagal menyimpan pengaturan');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-shell d-flex flex-column flex-grow-1 overflow-hidden">
      <div className="pos-header d-flex align-items-center justify-content-between px-3 py-2">
        <div className="d-flex align-items-center gap-2">
          <h1 className="h6 mb-0 fw-800">Settings (Super Admin)</h1>
          <span className="badge text-bg-dark rounded-pill">Khusus Super Admin</span>
        </div>
      </div>

      <div className="flex-grow-1 overflow-y-auto p-3">
        <div className="mx-auto" style={{ maxWidth: 680 }}>
          <form className="panel-card p-3 p-md-4" onSubmit={handleSave}>
            {/* Status Pembayaran / Kunci Aplikasi */}
            <div className="d-flex align-items-center justify-content-between p-3 rounded-3 mb-3 border" style={{ background: locked ? '#fef2f2' : '#f0fdf4' }}>
              <div>
                <div className="fw-800 text-dark">
                  {locked ? 'Aplikasi Terkunci (Belum Lunas)' : 'Aplikasi Aktif (Lunas)'}
                </div>
                <small className="text-muted">
                  {locked
                    ? 'Kasir (PIN 123456) akan langsung melihat modal tagihan dan tidak bisa memakai aplikasi.'
                    : 'Kasir dapat menggunakan semua fitur kasir secara normal.'}
                </small>
              </div>
              <div className="form-check form-switch ms-3">
                <input
                  className="form-check-input"
                  type="checkbox"
                  role="switch"
                  style={{ width: '3rem', height: '1.5rem', cursor: 'pointer' }}
                  checked={locked}
                  onChange={(e) => setLocked(e.target.checked)}
                />
              </div>
            </div>

            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <label className="form-label fw-bold small text-muted mb-1">
                  Nominal Tagihan (Rp)
                </label>
                <input
                  type="number"
                  className="form-control menu-form-input"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min={0}
                />
                <small className="text-muted">Preview: {formatRupiah(Number(amount) || 0)}</small>
              </div>

              <div className="col-md-6">
                <label className="form-label fw-bold small text-muted mb-1">
                  Kontak / No WA Admin (Opsional)
                </label>
                <input
                  type="text"
                  className="form-control menu-form-input"
                  placeholder="Contoh: 0812-3456-7890"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                />
              </div>
            </div>

            <div className="mb-3">
              <label className="form-label fw-bold small text-muted mb-1">
                Pesan Modal Tagihan
              </label>
              <textarea
                className="form-control menu-form-input"
                rows={3}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>

            <hr className="my-3" />

            <div className="mb-3">
              <label className="form-label fw-bold small text-muted mb-1">
                Reset PIN Kasir (Opsional — 6 Digit Angka)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                className="form-control menu-form-input"
                placeholder="Kosongkan jika tidak ingin ubah PIN Kasir"
                value={newKasirPin}
                onChange={(e) => setNewKasirPin(e.target.value.replace(/\D/g, ''))}
              />
            </div>

            <button type="submit" className="btn btn-modal-submit w-100 py-2 fw-bold" disabled={saving}>
              <i className="bi bi-check-circle-fill me-1" />
              {saving ? 'Menyimpan...' : 'Simpan Pengaturan'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
