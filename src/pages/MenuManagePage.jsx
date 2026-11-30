import React, { useMemo, useState } from 'react';
import { getMenuImage, hasMenuImage, NO_IMAGE_IMG } from '../utils/format';

const CAT_LABELS = {
  lauk: 'Nasi & Lauk',
  kuah: 'Sayur & Kuah',
  minuman: 'Minuman',
  tambahan: 'Tambahan'
};

export default function MenuManagePage({ products, onAdd, onEdit, onDelete }) {
  const [cat, setCat] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = cat === 'all' || p.category === cat;
      const matchQ = p.name.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQ;
    });
  }, [products, cat, query]);

  return (
    <div className="page-shell d-flex flex-column flex-grow-1 overflow-hidden">
      {/* Sub-header Kelola Menu */}
      <div className="pos-header d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2">
        <div className="d-flex align-items-center gap-2">
          <h1 className="h6 mb-0 fw-800">Kelola Menu</h1>
          <span className="badge text-bg-light border small text-muted">{products.length} produk</span>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="filter-pill-group d-flex p-1">
            <button
              type="button"
              className={`btn btn-filter-pill ${cat === 'all' ? 'active' : ''}`}
              onClick={() => setCat('all')}
            >
              Semua
            </button>
            {Object.entries(CAT_LABELS).map(([k, label]) => (
              <button
                key={k}
                type="button"
                className={`btn btn-filter-pill ${cat === k ? 'active' : ''}`}
                onClick={() => setCat(k)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="search-pill search-pill-sm d-flex align-items-center" style={{ width: 190 }}>
            <i className="bi bi-search search-icon ms-2 small" />
            <input
              type="text"
              className="form-control form-control-sm border-0 bg-transparent shadow-none"
              placeholder="Cari produk..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button className="btn btn-modal-submit btn-sm fw-bold px-3 py-1" onClick={onAdd}>
            <i className="bi bi-plus-lg me-1" /> Tambah
          </button>
        </div>
      </div>

      {/* Daftar Menu dengan tombol Edit & Hapus */}
      <div className="flex-grow-1 overflow-y-auto p-2 p-md-3">
        {filtered.length === 0 ? (
          <div className="panel-card text-center py-5 text-muted small">Menu tidak ditemukan.</div>
        ) : (
          <div className="manage-grid">
            {filtered.map((p) => (
              <div key={p.id} className="manage-card d-flex align-items-center gap-2">
                <div className="manage-thumb">
                  <img
                    src={getMenuImage(p.img)}
                    alt={p.name}
                    className={hasMenuImage(p.img) ? '' : 'img-placeholder'}
                    onError={(e) => {
                      e.currentTarget.src = NO_IMAGE_IMG;
                      e.currentTarget.classList.add('img-placeholder');
                    }}
                  />
                </div>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-bold small text-truncate text-dark">{p.name}</div>
                  <span className="manage-cat-chip">{CAT_LABELS[p.category] || p.category}</span>
                </div>
                <div className="d-flex gap-1 flex-shrink-0">
                  <button
                    type="button"
                    className="btn btn-manage-edit"
                    title="Edit menu"
                    onClick={() => onEdit(p)}
                  >
                    <i className="bi bi-pencil-fill" />
                  </button>
                  <button
                    type="button"
                    className="btn btn-manage-del"
                    title="Hapus menu"
                    onClick={() => onDelete(p)}
                  >
                    <i className="bi bi-trash3-fill" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
