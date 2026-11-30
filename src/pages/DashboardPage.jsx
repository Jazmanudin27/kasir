import React, { useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { formatRupiah } from '../utils/format';
import { printRecapRawBT } from '../utils/printReceipt';

const RANGES = [
  { key: 'today', label: 'Hari Ini' },
  { key: '7d', label: '7 Hari' },
  { key: '30d', label: '30 Hari' },
  { key: 'all', label: 'Semua' }
];

function buildLast7Days(dailyTrend = []) {
  const map = new Map(dailyTrend.map((d) => [d.day, d]));
  const result = [];
  const today = new Date();
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const iso = `${yyyy}-${mm}-${dd}`;
    const found = map.get(iso);
    result.push({
      day: iso,
      label: d.toLocaleDateString('id-ID', { weekday: 'short' }),
      dateNum: d.getDate(),
      isToday: i === 0,
      orders: found?.orders || 0,
      revenue: found?.revenue || 0
    });
  }
  return result;
}

export default function DashboardPage() {
  const [range, setRange] = useState('today');
  const [customDate, setCustomDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await api.getDashboard({ range, date: customDate });
      setData(res);
    } catch {
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [range, customDate]);

  const kpi = data?.kpi || { total_orders: 0, total_qty: 0, total_revenue: 0, avg_order: 0 };
  const byType = data?.byOrderType || [];
  const byPay = data?.byPaymentMethod || [];
  const topMenus = data?.topMenus || [];

  const last7Days = useMemo(() => buildLast7Days(data?.dailyTrend || []), [data?.dailyTrend]);
  const maxDailyRev = Math.max(...last7Days.map((d) => d.revenue), 1);

  const dineIn = byType.find((t) => t.order_type === 'Makan di Tempat') || { orders: 0, revenue: 0 };
  const takeAway = byType.find((t) => t.order_type === 'Bungkus') || { orders: 0, revenue: 0 };
  const totalOrdersType = dineIn.orders + takeAway.orders;
  const dineInPct = totalOrdersType === 0 ? 50 : Math.round((dineIn.orders / totalOrdersType) * 100);

  const cashStat = byPay.find((p) => p.payment_method === 'Tunai') || { orders: 0, revenue: 0 };
  const qrisStat = byPay.find((p) => p.payment_method === 'QRIS') || { orders: 0, revenue: 0 };

  const periodLabel = customDate
    ? customDate
    : RANGES.find((r) => r.key === range)?.label || 'Hari Ini';

  const handlePrintRecap = () => {
    printRecapRawBT(
      {
        periodLabel,
        kpi,
        cash: cashStat,
        qris: qrisStat,
        dineIn,
        takeAway,
        topMenus
      },
      '58mm'
    );
  };

  const maxMenuQty = Math.max(...topMenus.map((m) => m.qty_sold), 1);

  return (
    <div className="page-shell d-flex flex-column flex-grow-1 overflow-hidden">
      {/* Sub-header Compact */}
      <div className="pos-header d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2">
        <div className="d-flex align-items-center gap-2">
          <h1 className="h6 mb-0 fw-800">Rekap Penjualan</h1>
          <span className="badge text-bg-light border small text-muted">Haji Aah Putra</span>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="filter-pill-group d-flex p-1">
            {RANGES.map((r) => (
              <button
                key={r.key}
                type="button"
                className={`btn btn-filter-pill ${!customDate && range === r.key ? 'active' : ''}`}
                onClick={() => {
                  setCustomDate('');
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
            title="Filter tanggal"
          />

          <button
            type="button"
            className="btn btn-pay btn-sm px-3 py-1 fw-bold"
            onClick={handlePrintRecap}
            disabled={loading}
            title="Cetak Rekap Tutup Kasir ke RawBT"
          >
            <i className="bi bi-printer-fill me-1" /> Cetak Rekap
          </button>

          <button className="btn btn-header-soft btn-sm px-2 py-1" onClick={loadDashboard} title="Refresh">
            <i className="bi bi-arrow-clockwise" />
          </button>
        </div>
      </div>

      {/* Konten Compact */}
      <div className="flex-grow-1 overflow-y-auto p-2 p-md-3">
        {loading ? (
          <div className="text-center text-muted py-4 small">Memuat rekap penjualan...</div>
        ) : (
          <div className="dash-container mx-auto">
            {/* 4 KPI Compact Horizontal */}
            <div className="row g-2 mb-2">
              <div className="col-6 col-lg-3">
                <div className="kpi-card kpi-card-primary d-flex align-items-center gap-2">
                  <div className="kpi-icon"><i className="bi bi-cash-coin" /></div>
                  <div className="min-w-0">
                    <div className="kpi-label">Total Omzet</div>
                    <div className="kpi-value text-truncate">{formatRupiah(kpi.total_revenue)}</div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="kpi-card d-flex align-items-center gap-2">
                  <div className="kpi-icon icon-dark"><i className="bi bi-receipt-cutoff" /></div>
                  <div className="min-w-0">
                    <div className="kpi-label">Transaksi</div>
                    <div className="kpi-value">
                      {kpi.total_orders} <span className="kpi-unit">order</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="kpi-card d-flex align-items-center gap-2">
                  <div className="kpi-icon icon-green"><i className="bi bi-bag-check-fill" /></div>
                  <div className="min-w-0">
                    <div className="kpi-label">Porsi Terjual</div>
                    <div className="kpi-value">
                      {kpi.total_qty} <span className="kpi-unit">porsi</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="col-6 col-lg-3">
                <div className="kpi-card d-flex align-items-center gap-2">
                  <div className="kpi-icon icon-amber"><i className="bi bi-graph-up-arrow" /></div>
                  <div className="min-w-0">
                    <div className="kpi-label">Rata-rata / Order</div>
                    <div className="kpi-value text-truncate">{formatRupiah(kpi.avg_order)}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Rincian Tunai (Laci) vs QRIS */}
            <div className="row g-2 mb-2">
              <div className="col-6">
                <div className="pay-split-card d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-2">
                    <span className="pay-split-icon icon-cash"><i className="bi bi-cash-stack" /></span>
                    <div>
                      <div className="kpi-label">Tunai (Laci)</div>
                      <div className="small text-muted fw-semibold">{cashStat.orders} transaksi</div>
                    </div>
                  </div>
                  <div className="fw-800 fs-6 text-success">{formatRupiah(cashStat.revenue)}</div>
                </div>
              </div>
              <div className="col-6">
                <div className="pay-split-card d-flex align-items-center justify-content-between">
                  <div className="d-flex align-items-center gap-2">
                    <span className="pay-split-icon icon-qris"><i className="bi bi-qr-code-scan" /></span>
                    <div>
                      <div className="kpi-label">QRIS (Rekening)</div>
                      <div className="small text-muted fw-semibold">{qrisStat.orders} transaksi</div>
                    </div>
                  </div>
                  <div className="fw-800 fs-6 text-primary">{formatRupiah(qrisStat.revenue)}</div>
                </div>
              </div>
            </div>

            <div className="row g-2">
              {/* Grafik Omzet 7 Hari */}
              <div className="col-12 col-lg-7">
                <div className="panel-card h-100 p-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h2 className="dash-card-title mb-0">
                      <i className="bi bi-bar-chart-fill text-accent me-1" /> Omzet 7 Hari Terakhir
                    </h2>
                    <span className="dash-pill">7 Hari</span>
                  </div>

                  <div className="bar-chart-wrap">
                    {last7Days.map((d) => {
                      const pct = d.revenue > 0 ? Math.max(10, Math.round((d.revenue / maxDailyRev) * 100)) : 4;
                      return (
                        <div key={d.day} className={`bar-col ${d.isToday ? 'is-today' : ''}`}>
                          <div className="bar-value">
                            {d.revenue > 0 ? formatRupiah(d.revenue).replace('Rp ', '') : '-'}
                          </div>
                          <div className="bar-track">
                            <div
                              className={`bar-fill ${d.revenue === 0 ? 'bar-empty' : ''}`}
                              style={{ height: `${pct}%` }}
                            />
                          </div>
                          <div className="bar-label">
                            {d.label} <span className="bar-date">{d.dateNum}</span>
                          </div>
                          <div className="bar-sub">{d.orders} ord</div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Rasio Makan Sini vs Bungkus */}
                  <div className="mt-3 pt-2 border-top">
                    <div className="d-flex justify-content-between align-items-center mb-1 small">
                      <span className="fw-bold">Makan Sini vs Bungkus</span>
                      <span className="text-muted">
                        {dineIn.orders} ({totalOrdersType ? dineInPct : 0}%) • {takeAway.orders} (
                        {totalOrdersType ? 100 - dineInPct : 0}%)
                      </span>
                    </div>
                    <div className="split-progress mb-2">
                      <div className="split-progress-a" style={{ width: `${dineInPct}%` }} />
                    </div>
                    <div className="d-flex justify-content-between gap-2 flex-wrap">
                      <div className="type-mini-stat">
                        <span className="dot dot-accent" />
                        <span>Makan Sini</span>
                        <strong>{formatRupiah(dineIn.revenue)}</strong>
                      </div>
                      <div className="type-mini-stat">
                        <span className="dot dot-dark" />
                        <span>Bungkus</span>
                        <strong>{formatRupiah(takeAway.revenue)}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Menu Terlaris */}
              <div className="col-12 col-lg-5">
                <div className="panel-card h-100 p-3">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <h2 className="dash-card-title mb-0">
                      <i className="bi bi-trophy-fill text-warning me-1" /> Menu Terlaris
                    </h2>
                    <span className="dash-pill">Top {topMenus.length || 10}</span>
                  </div>

                  {topMenus.length === 0 ? (
                    <div className="text-center text-muted py-4 small">Belum ada penjualan menu.</div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {topMenus.map((m, i) => {
                        const pct = Math.max(8, Math.round((m.qty_sold / maxMenuQty) * 100));
                        const rankClass =
                          i === 0 ? 'rank-1' : i === 1 ? 'rank-2' : i === 2 ? 'rank-3' : '';
                        return (
                          <div key={m.product_name} className="top-menu-row">
                            <div className="d-flex justify-content-between align-items-center mb-1">
                              <div className="d-flex align-items-center gap-2 min-w-0">
                                <span className={`rank-badge ${rankClass}`}>{i + 1}</span>
                                <span className="fw-bold small text-truncate">{m.product_name}</span>
                              </div>
                              <div className="text-end flex-shrink-0 ms-2 small">
                                <span className="fw-800 text-dark me-1">{m.qty_sold}x</span>
                                <span className="text-muted">{formatRupiah(m.revenue)}</span>
                              </div>
                            </div>
                            <div className="mini-bar-track">
                              <div className="mini-bar-fill" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
