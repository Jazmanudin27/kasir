import React from 'react';
import { formatRupiah } from '../utils/format';

export default function BillingLockModal({ billing, onSwitchAccount }) {
  if (!billing?.locked) return null;

  return (
    <div className="billing-lock-backdrop">
      <div className="billing-lock-card text-center">
        <div className="billing-lock-icon mx-auto mb-3">
          <i className="bi bi-exclamation-triangle-fill" />
        </div>

        <span className="badge text-bg-danger rounded-pill px-3 py-1 mb-2 fw-bold">
          APLIKASI TERKUNCI
        </span>

        <h1 className="h5 fw-800 text-dark mb-1">Tagihan Belum Dibayarkan</h1>
        <p className="small text-muted mb-3">
          {billing.message ||
            'Aplikasi belum dapat digunakan karena pembayaran belum dilunasi. Segera hubungi Admin untuk aktivasi.'}
        </p>

        <div className="billing-amount-box mb-3">
          <div className="small text-muted fw-semibold">Nominal yang Harus Dibayarkan</div>
          <div className="fs-2 fw-800 text-danger">{formatRupiah(billing.amount || 700000)}</div>
        </div>

        {billing.contact && (
          <div className="billing-contact-box small fw-bold text-dark mb-3">
            <i className="bi bi-telephone-fill text-success me-1" /> Admin: {billing.contact}
          </div>
        )}

        <div className="small fw-bold text-danger mb-3">
          <i className="bi bi-shield-exclamation me-1" /> Segera hubungi Admin untuk membuka akses aplikasi.
        </div>

        <button
          type="button"
          className="btn btn-dark w-100 py-2 fw-bold rounded-3"
          onClick={onSwitchAccount}
        >
          <i className="bi bi-lock-fill me-1" /> Kembali ke Layar PIN
        </button>
      </div>
    </div>
  );
}
