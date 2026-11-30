import React, { useEffect, useState } from 'react';
import { formatNumberInput, formatRupiah, parseNumber } from '../utils/format';

const NUMPAD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '000', '0', 'back'];

export default function CheckoutModal({ open, total, orderType, saving, onClose, onConfirm }) {
  const [cashStr, setCashStr] = useState('');

  useEffect(() => {
    if (open) setCashStr('');
  }, [open]);

  // Support keyboard fisik PC tanpa memicu virtual keyboard tablet
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        setCashStr((prev) => (prev.length >= 9 ? prev : (prev + e.key).replace(/^0+/, '')));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setCashStr((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const cashVal = parseNumber(cashStr);
        if (cashVal >= total && total > 0 && !saving) onConfirm(cashVal);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, cashStr, total, saving, onClose, onConfirm]);

  if (!open) return null;

  const cash = parseNumber(cashStr);
  const change = cash - total;
  const canPay = cash >= total && total > 0 && !saving;

  const handleNumpad = (key) => {
    if (key === 'back') {
      setCashStr((prev) => prev.slice(0, -1));
      return;
    }
    setCashStr((prev) => {
      if (prev.length >= 9) return prev;
      return (prev + key).replace(/^0+/, '');
    });
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div className="pos-modal-dialog modal-wide-pos" onClick={(e) => e.stopPropagation()}>
        <div className="modal-pos">
          <div className="modal-header-pay d-flex align-items-center justify-content-between py-2 px-3">
            <h5 className="mb-0 fw-bold fs-6">
              <i className="bi bi-wallet2 me-2" /> Pembayaran
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} />
          </div>

          <div className="p-3">
            <div className="calc-two-col">
              {/* KIRI: Tagihan, Uang Diterima, Nominal Cepat, Kembalian */}
              <div className="d-flex flex-column gap-2">
                <div className="d-flex justify-content-between align-items-center px-3 py-2 checkout-summary-box">
                  <div>
                    <div className="text-muted fw-semibold" style={{ fontSize: '0.72rem' }}>Total Tagihan</div>
                    <div className="small text-muted">{orderType}</div>
                  </div>
                  <div className="fs-4 fw-800 text-dark">{formatRupiah(total)}</div>
                </div>

                <div>
                  <div className="small fw-bold text-muted mb-1">Uang Diterima</div>
                  <div className="price-display-wrap price-display-sm d-flex align-items-center justify-content-between px-3">
                    <span className="fw-800 fs-6 price-prefix">Rp</span>
                    <div className={`fw-800 fs-3 text-end ${cashStr ? 'text-dark' : 'text-muted opacity-50'}`}>
                      {cashStr ? formatNumberInput(cashStr) : '0'}
                    </div>
                  </div>
                </div>

                <div className="d-flex flex-wrap gap-1">
                  <button
                    type="button"
                    className="btn btn-cash-chip btn-cash-exact"
                    onClick={() => setCashStr(String(total))}
                  >
                    Uang Pas
                  </button>
                  {[10000, 20000, 50000, 100000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      className="btn btn-cash-chip"
                      onClick={() => setCashStr(String(amt))}
                    >
                      {amt.toLocaleString('id-ID')}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn btn-cash-chip text-danger"
                    onClick={() => setCashStr('')}
                  >
                    Clear
                  </button>
                </div>

                <div className="d-flex justify-content-between align-items-center px-3 py-2 change-box mt-auto">
                  <span className="fw-bold small text-success-emphasis">Kembalian</span>
                  <span className={`fs-5 fw-800 ${change < 0 && cash > 0 ? 'text-danger' : 'text-success'}`}>
                    {cash >= total
                      ? formatRupiah(change)
                      : cash > 0
                        ? `Kurang ${formatRupiah(Math.abs(change))}`
                        : 'Rp 0'}
                  </span>
                </div>
              </div>

              {/* KANAN: Numpad + Tombol Selesai */}
              <div className="d-flex flex-column gap-2">
                <div className="numpad-grid numpad-compact flex-grow-1">
                  {NUMPAD_KEYS.map((key) => (
                    <button
                      key={key}
                      type="button"
                      className={`btn btn-numpad btn-numpad-sm ${
                        key === '000' ? 'btn-numpad-util' : key === 'back' ? 'btn-numpad-del' : ''
                      }`}
                      onClick={() => handleNumpad(key)}
                    >
                      {key === 'back' ? <i className="bi bi-backspace" /> : key}
                    </button>
                  ))}
                </div>

                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-modal-reset fw-bold px-3 py-2" onClick={onClose}>
                    Batal
                  </button>
                  <button
                    type="button"
                    className="btn btn-pay flex-grow-1 py-2 fw-bold"
                    disabled={!canPay}
                    onClick={() => onConfirm(cash)}
                  >
                    <i className="bi bi-check-circle-fill me-1" />
                    {saving ? 'Menyimpan...' : 'Selesai & Simpan'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
