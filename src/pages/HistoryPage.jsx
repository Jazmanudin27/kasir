import React, { useEffect, useState } from "react";
import { api } from "../services/api";
import { formatRupiah } from "../utils/format";
import { printRawBT, printThermalReceipt } from "../utils/printReceipt";

const RANGES = [
  { key: "today", label: "Hari Ini" },
  { key: "7d", label: "7 Hari" },
  { key: "30d", label: "30 Hari" },
  { key: "all", label: "Semua" },
];

export default function HistoryPage({ onNotify }) {
  const [range, setRange] = useState("today");
  const [customDate, setCustomDate] = useState("");
  const [orderType, setOrderType] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    summary: { total_orders: 0, total_qty: 0, total_revenue: 0 },
    transactions: [],
  });
  const [selectedTx, setSelectedTx] = useState(null);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await api.getTransactions({
        range,
        date: customDate,
        order_type: orderType,
        q: query,
      });
      setData(res);
      if (res.transactions.length > 0) {
        setSelectedTx(
          (prev) =>
            res.transactions.find((t) => t.id === prev?.id) ||
            res.transactions[0],
        );
      } else {
        setSelectedTx(null);
      }
    } catch {
      onNotify?.("Gagal memuat histori transaksi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, [range, customDate, orderType]);

  const handleDelete = async (tx) => {
    if (!window.confirm(`Hapus transaksi ${tx.order_no}?`)) return;
    try {
      await api.deleteTransaction(tx.id);
      onNotify?.(`Transaksi ${tx.order_no} dihapus`);
      loadHistory();
    } catch {
      onNotify?.("Gagal menghapus transaksi");
    }
  };

  const { summary, transactions } = data;

  return (
    <div className="page-shell d-flex flex-column flex-grow-1 overflow-hidden">
      {/* Header */}
      <header className="pos-header d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 px-lg-4 py-3">
        <div>
          <h1 className="h5 mb-0 fw-800">Histori Transaksi</h1>
          <small className="clock-text">
            {summary.total_orders} transaksi • {summary.total_qty} porsi • Total{" "}
            <strong className="text-accent">
              {formatRupiah(summary.total_revenue)}
            </strong>
          </small>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="filter-pill-group d-flex p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                className={`btn btn-filter-pill ${!customDate && range === r.key ? "active" : ""}`}
                onClick={() => {
                  setCustomDate("");
                  setRange(r.key);
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          <input
            type="date"
            className="form-control form-control-sm date-filter-input"
            value={customDate}
            onChange={(e) => setCustomDate(e.target.value)}
          />

          <select
            className="form-select form-select-sm type-filter-select"
            value={orderType}
            onChange={(e) => setOrderType(e.target.value)}
          >
            <option value="all">Semua Tipe</option>
            <option value="Makan di Tempat">Makan Sini</option>
            <option value="Bungkus">Bungkus</option>
          </select>

          <form
            className="search-pill d-flex align-items-center"
            style={{ height: 36, width: 200 }}
            onSubmit={(e) => {
              e.preventDefault();
              loadHistory();
            }}
          >
            <i className="bi bi-search search-icon ms-2 small" />
            <input
              type="text"
              className="form-control form-control-sm border-0 bg-transparent shadow-none"
              placeholder="Cari #order / menu..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </form>
        </div>
      </header>

      {/* Split List + Detail Struk */}
      <div className="flex-grow-1 d-flex flex-column flex-lg-row overflow-hidden">
        {/* Kiri: Daftar Transaksi */}
        <div className="flex-grow-1 overflow-y-auto p-3 p-lg-4">
          {loading ? (
            <div className="text-center text-muted py-5">Memuat histori...</div>
          ) : transactions.length === 0 ? (
            <div className="panel-card text-center py-5 text-muted">
              <i className="bi bi-receipt fs-1 d-block mb-2 opacity-50" />
              <p className="fw-bold mb-1">Belum ada transaksi</p>
              <small>
                Ubah filter tanggal atau buat transaksi di menu Kasir
              </small>
            </div>
          ) : (
            <div className="d-flex flex-column gap-2">
              {transactions.map((tx) => {
                const active = selectedTx?.id === tx.id;
                return (
                  <div
                    key={tx.id}
                    className={`tx-row-card ${active ? "active" : ""}`}
                    onClick={() => setSelectedTx(tx)}
                  >
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <div className="d-flex align-items-center gap-2">
                        <span className="fw-800">{tx.order_no}</span>
                        <span
                          className={`badge-order-type ${tx.order_type === "Bungkus" ? "type-wrap" : "type-dine"}`}
                        >
                          {tx.order_type === "Bungkus"
                            ? "Bungkus"
                            : "Makan Sini"}
                        </span>
                        <span className={`badge-order-type ${(tx.payment_method || 'Tunai') === 'QRIS' ? 'type-qris' : 'type-cash'}`}>
                          {tx.payment_method || 'Tunai'}
                        </span>
                      </div>
                      <span className="fw-800 total-price-text">
                        {formatRupiah(tx.total_amount)}
                      </span>
                    </div>
                    <div className="d-flex justify-content-between align-items-center small text-muted">
                      <span className="text-truncate pe-2">
                        {tx.items
                          .map((it) => `${it.product_name} (${it.qty}x)`)
                          .join(", ")}
                      </span>
                      <span className="flex-shrink-0">{tx.created_at}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Kanan: Detail Struk Transaksi Terpilih */}
        <aside className="tx-detail-panel border-start bg-white d-flex flex-column">
          {!selectedTx ? (
            <div className="text-center text-muted my-auto p-4">
              <i className="bi bi-file-earmark-text fs-1 d-block mb-2 opacity-25" />
              <small>Pilih transaksi untuk lihat detail struk</small>
            </div>
          ) : (
            <>
              <div className="p-4 border-bottom d-flex justify-content-between align-items-center">
                <div>
                  <div className="small text-muted fw-semibold">
                    Detail Struk
                  </div>
                  <h2 className="h5 fw-800 mb-0">{selectedTx.order_no}</h2>
                </div>
                <div className="d-flex gap-1">
                  <button
                    className="btn btn-sm btn-success rounded-3 fw-semibold"
                    onClick={() => printRawBT(selectedTx, "58mm")}
                    title="Cetak instan via RawBT 58mm"
                  >
                    <i className="bi bi-lightning-charge-fill me-1" /> RawBT
                  </button>
                  <button
                    className="btn btn-sm btn-dark rounded-3"
                    onClick={() => printThermalReceipt(selectedTx, "58mm")}
                    title="Cetak via browser / PC"
                  >
                    <i className="bi bi-printer-fill" />
                  </button>
                  <button
                    className="btn btn-sm btn-outline-danger rounded-3"
                    onClick={() => handleDelete(selectedTx)}
                    title="Hapus transaksi"
                  >
                    <i className="bi bi-trash3" />
                  </button>
                </div>
              </div>

              <div className="p-4 flex-grow-1 overflow-y-auto">
                <div className="d-flex justify-content-between small mb-1">
                  <span className="text-muted">Waktu</span>
                  <span className="fw-semibold">{selectedTx.created_at}</span>
                </div>
                <div className="d-flex justify-content-between small mb-1">
                  <span className="text-muted">Tipe</span>
                  <span className="fw-semibold">{selectedTx.order_type}</span>
                </div>
                <div className="d-flex justify-content-between small mb-3">
                  <span className="text-muted">Pembayaran</span>
                  <span className="fw-bold">{selectedTx.payment_method || 'Tunai'}</span>
                </div>

                <div className="summary-divider my-3" />

                <div className="d-flex flex-column gap-2 mb-3">
                  {selectedTx.items.map((it, idx) => (
                    <div
                      key={idx}
                      className="d-flex justify-content-between align-items-start small"
                    >
                      <div>
                        <div className="fw-bold">{it.product_name}</div>
                        <div className="text-muted">
                          {it.qty} x {formatRupiah(it.price)}
                        </div>
                      </div>
                      <div className="fw-bold">{formatRupiah(it.subtotal)}</div>
                    </div>
                  ))}
                </div>

                <div className="summary-divider my-3" />

                <div className="d-flex justify-content-between fw-800 fs-5 mb-2">
                  <span>Total</span>
                  <span className="total-price-text">
                    {formatRupiah(selectedTx.total_amount)}
                  </span>
                </div>
                <div className="d-flex justify-content-between small text-muted mb-1">
                  <span>Uang Diterima</span>
                  <span className="fw-semibold text-dark">
                    {formatRupiah(selectedTx.cash_paid)}
                  </span>
                </div>
                <div className="d-flex justify-content-between small text-muted">
                  <span>Kembalian</span>
                  <span className="fw-bold text-success">
                    {formatRupiah(selectedTx.change_amount)}
                  </span>
                </div>
              </div>
            </>
          )}
        </aside>
      </div>
    </div>
  );
}
