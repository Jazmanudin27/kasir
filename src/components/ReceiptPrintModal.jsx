import React, { useState } from "react";
import { formatRupiah } from "../utils/format";
import { printRawBT, printThermalReceipt } from "../utils/printReceipt";

export default function ReceiptPrintModal({ receipt, onClose }) {
  const [paperSize, setPaperSize] = useState("58mm");

  if (!receipt) return null;

  const handlePrintRawBT = () => {
    printRawBT(receipt, paperSize);
    onClose();
  };

  const handlePrintBrowser = () => {
    printThermalReceipt(receipt, paperSize);
    onClose();
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div className="pos-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-pos">
          {/* Header Sukses */}
          <div className="modal-header-pay d-flex align-items-center justify-content-between py-2 px-3">
            <h5 className="mb-0 fw-bold fs-6 d-flex align-items-center gap-2">
              <i className="bi bi-check-circle-fill" /> Pembayaran Berhasil
            </h5>
            <button
              type="button"
              className="btn-close btn-close-white"
              onClick={onClose}
            />
          </div>

          <div className="p-3">
            {/* Ringkasan Kembalian */}
            <div className="text-center mb-2">
              <div className="small text-muted fw-semibold">
                {receipt.order_no} • {receipt.order_type} •{' '}
                <span className="text-dark fw-bold">{receipt.payment_method || 'Tunai'}</span>
              </div>
              <div className="fs-3 fw-800 text-success">
                {(receipt.payment_method || 'Tunai') === 'QRIS'
                  ? 'LUNAS (QRIS)'
                  : `Kembali ${formatRupiah(receipt.change_amount)}`}
              </div>
            </div>

            {/* Preview Struk Thermal Mini */}
            <div className="thermal-preview mx-auto mb-3">
              <div className="text-center fw-bold">RM. HAJI AAH PUTRA</div>
              <div className="text-center small text-muted">
                {receipt.created_at}
              </div>
              <div className="thermal-dash my-1" />
              {(receipt.items || []).map((it, idx) => (
                <div
                  key={idx}
                  className="d-flex justify-content-between small mb-1"
                >
                  <span className="text-truncate pe-2">
                    {it.name || it.product_name} ({it.qty}x)
                  </span>
                  <span className="flex-shrink-0">
                    {formatRupiah(it.subtotal ?? it.price * it.qty)}
                  </span>
                </div>
              ))}
              <div className="thermal-dash my-1" />
              <div className="d-flex justify-content-between fw-bold small">
                <span>TOTAL</span>
                <span>{formatRupiah(receipt.total_amount)}</span>
              </div>
              <div className="d-flex justify-content-between small">
                <span>Tunai</span>
                <span>{formatRupiah(receipt.cash_paid)}</span>
              </div>
              <div className="d-flex justify-content-between small fw-bold">
                <span>Kembali</span>
                <span>{formatRupiah(receipt.change_amount)}</span>
              </div>
            </div>

            {/* Pilihan Ukuran Kertas Thermal */}
            <div className="d-flex align-items-center justify-content-between bg-light rounded-3 px-3 py-2">
              <span className="small fw-bold text-muted">Ukuran Kertas</span>
              <div className="d-flex gap-1">
                {["58mm", "80mm"].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    className={`btn btn-sm fw-bold rounded-3 ${
                      paperSize === sz ? "btn-dark" : "btn-outline-secondary"
                    }`}
                    onClick={() => setPaperSize(sz)}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Tombol Konfirmasi Cetak / Tidak */}
          <div className="d-flex gap-2 p-3 pt-0">
            <button
              type="button"
              className="btn btn-modal-reset px-3 py-2 fw-bold"
              onClick={onClose}
            >
              Tidak
            </button>
            <button
              type="button"
              className="btn btn-pay flex-grow-1 py-2 fw-bold"
              onClick={handlePrintRawBT}
            >
              <i className="bi bi-lightning-charge-fill me-1" /> Cetak RawBT (
              {paperSize})
            </button>
            <button
              type="button"
              className="btn btn-outline-secondary px-3 py-2 rounded-3"
              onClick={handlePrintBrowser}
              title="Print biasa (PC / Browser)"
            >
              <i className="bi bi-printer-fill" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
