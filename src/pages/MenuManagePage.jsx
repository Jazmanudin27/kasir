import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getMenuImage, hasMenuImage, NO_IMAGE_IMG } from '../utils/format';

const CATEGORY_OPTIONS = [
  { key: 'lauk', label: 'Nasi & Lauk', icon: 'bi-egg-fried', badge: 'cat-lauk' },
  { key: 'kuah', label: 'Sayur & Kuah', icon: 'bi-cup-hot-fill', badge: 'cat-kuah' },
  { key: 'minuman', label: 'Minuman', icon: 'bi-cup-straw', badge: 'cat-minuman' },
  { key: 'tambahan', label: 'Tambahan', icon: 'bi-plus-circle-dotted', badge: 'cat-tambahan' }
];

const CAT_MAP = Object.fromEntries(CATEGORY_OPTIONS.map((c) => [c.key, c]));

export default function MenuManagePage({ products, saving, onSave, onDelete }) {
  const [filterCat, setFilterCat] = useState('all');
  const [query, setQuery] = useState('');

  // Form kanan (Tambah / Edit langsung tanpa modal)
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('lauk');
  const [imgData, setImgData] = useState('');
  const fileRef = useRef(null);

  const isEdit = editingId !== null;

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchCat = filterCat === 'all' || p.category === filterCat;
      const matchQ = p.name.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQ;
    });
  }, [products, filterCat, query]);

  const counts = useMemo(() => {
    const c = { all: products.length, lauk: 0, kuah: 0, minuman: 0, tambahan: 0 };
    products.forEach((p) => {
      if (c[p.category] !== undefined) c[p.category] += 1;
    });
    return c;
  }, [products]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setCategory('lauk');
    setImgData('');
    if (fileRef.current) fileRef.current.value = '';
  };

  // Jika produk yang sedang diedit dihapus, reset form
  useEffect(() => {
    if (editingId && !products.some((p) => p.id === editingId)) {
      resetForm();
    }
  }, [products, editingId]);

  const selectForEdit = (p) => {
    setEditingId(p.id);
    setName(p.name);
    setCategory(p.category);
    setImgData(p.img || '');
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImgData(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const ok = await onSave({
      id: editingId || undefined,
      name: name.trim(),
      category,
      img: imgData
    });
    if (ok && !isEdit) {
      resetForm();
    }
  };

  return (
    <div className="flex-grow-1 d-flex flex-column flex-md-row overflow-hidden min-w-0">
      {/* KIRI: KATALOG KELOLA MENU */}
      <main className="pos-catalog d-flex flex-column">
        {/* Filter Bar */}
        <div className="category-bar px-2 px-md-3 d-flex align-items-center justify-content-between gap-2">
          <nav className="d-flex align-items-stretch gap-1 overflow-x-auto flex-grow-1">
            <button
              type="button"
              className={`btn-category ${filterCat === 'all' ? 'active' : ''}`}
              onClick={() => setFilterCat('all')}
            >
              <span className="cat-icon"><i className="bi bi-grid-fill" /></span>
              <span className="cat-label">Semua</span>
              <span className="cat-count">{counts.all}</span>
            </button>
            {CATEGORY_OPTIONS.map((c) => (
              <button
                key={c.key}
                type="button"
                className={`btn-category ${filterCat === c.key ? 'active' : ''}`}
                onClick={() => setFilterCat(c.key)}
              >
                <span className="cat-icon"><i className={`bi ${c.icon}`} /></span>
                <span className="cat-label">{c.label}</span>
                <span className="cat-count">{counts[c.key]}</span>
              </button>
            ))}
          </nav>

          <div className="search-box-inline flex-shrink-0">
            <div className="search-pill search-pill-sm d-flex align-items-center">
              <i className="bi bi-search search-icon ms-2 small" />
              <input
                type="text"
                className="form-control form-control-sm border-0 bg-transparent shadow-none"
                placeholder="Cari menu..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Grid Kartu Produk Visual */}
        <div className="flex-grow-1 overflow-y-auto p-2 p-md-3">
          {filtered.length === 0 ? (
            <div className="panel-card text-center py-5 text-muted small">Menu tidak ditemukan.</div>
          ) : (
            <div className="manage-visual-grid">
              {filtered.map((p) => {
                const catInfo = CAT_MAP[p.category] || CATEGORY_OPTIONS[0];
                const isSelected = editingId === p.id;
                return (
                  <div
                    key={p.id}
                    className={`manage-v-card ${isSelected ? 'selected' : ''}`}
                    onClick={() => selectForEdit(p)}
                  >
                    <div className="manage-v-img">
                      <img
                        src={getMenuImage(p.img)}
                        alt={p.name}
                        loading="lazy"
                        className={hasMenuImage(p.img) ? '' : 'img-placeholder'}
                        onError={(e) => {
                          e.currentTarget.src = NO_IMAGE_IMG;
                          e.currentTarget.classList.add('img-placeholder');
                        }}
                      />
                      <span className={`manage-v-badge ${catInfo.badge}`}>{catInfo.label}</span>
                    </div>

                    <div className="manage-v-body">
                      <div className="manage-v-name text-truncate">{p.name}</div>
                      <div className="manage-v-actions">
                        <button
                          type="button"
                          className="btn-v-action btn-v-edit"
                          onClick={(e) => {
                            e.stopPropagation();
                            selectForEdit(p);
                          }}
                        >
                          <i className="bi bi-pencil-fill" /> Edit
                        </button>
                        <button
                          type="button"
                          className="btn-v-action btn-v-del"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDelete(p);
                          }}
                        >
                          <i className="bi bi-trash3-fill" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>

      {/* KANAN: PANEL FORM TAMBAH / EDIT MENU */}
      <aside className="pos-cart d-flex flex-column">
        <div className="cart-header px-3 py-3 d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <i className={`bi ${isEdit ? 'bi-pencil-square text-warning' : 'bi-plus-circle-fill text-warning'}`} />
            <h2 className="h6 mb-0 fw-800 text-white">
              {isEdit ? 'Edit Produk' : 'Tambah Produk Baru'}
            </h2>
          </div>
          {isEdit && (
            <button type="button" className="btn btn-sm btn-new-mode" onClick={resetForm}>
              <i className="bi bi-plus-lg me-1" /> Baru
            </button>
          )}
        </div>

        <form className="flex-grow-1 d-flex flex-column overflow-y-auto p-3" onSubmit={handleSubmit}>
          {/* Upload Preview Besar */}
          <input
            ref={fileRef}
            type="file"
            className="d-none"
            accept="image/*"
            onChange={handleFileChange}
          />
          <div
            className="manage-dropzone mb-3"
            onClick={() => fileRef.current?.click()}
            title="Ketuk untuk upload foto produk"
          >
            <img
              src={getMenuImage(imgData)}
              alt="Preview"
              className={hasMenuImage(imgData) ? 'dz-img-cover' : 'dz-img-placeholder'}
            />
            <div className="dz-overlay">
              <i className="bi bi-camera-fill me-1" />
              {hasMenuImage(imgData) ? 'Ganti Foto' : 'Upload Foto Produk'}
            </div>
            {hasMenuImage(imgData) && (
              <button
                type="button"
                className="btn-dz-remove"
                title="Hapus foto"
                onClick={(e) => {
                  e.stopPropagation();
                  setImgData('');
                  if (fileRef.current) fileRef.current.value = '';
                }}
              >
                <i className="bi bi-x-lg" />
              </button>
            )}
          </div>

          {/* Nama Produk */}
          <div className="mb-3">
            <label className="form-label fw-bold small text-muted mb-1">Nama Produk</label>
            <input
              type="text"
              className="form-control menu-form-input"
              placeholder="Contoh: Bebek Goreng, Sate..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {/* Kategori Pills */}
          <div className="mb-3">
            <label className="form-label fw-bold small text-muted mb-1">Kategori</label>
            <div className="cat-picker-grid">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  className={`cat-picker-btn ${category === opt.key ? 'active' : ''}`}
                  onClick={() => setCategory(opt.key)}
                >
                  <i className={`bi ${opt.icon}`} />
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="mt-auto pt-2 d-flex flex-column gap-2">
            <button type="submit" className="btn btn-modal-submit w-100 py-2 fw-bold" disabled={saving}>
              <i className={`bi ${isEdit ? 'bi-check-circle-fill' : 'bi-plus-circle-fill'} me-1`} />
              {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Produk Baru'}
            </button>

            {isEdit && (
              <button
                type="button"
                className="btn btn-outline-danger w-100 py-2 fw-bold rounded-3"
                disabled={saving}
                onClick={() => {
                  const prod = products.find((p) => p.id === editingId);
                  if (prod) onDelete(prod);
                }}
              >
                <i className="bi bi-trash3-fill me-1" /> Hapus Produk Ini
              </button>
            )}
          </div>
        </form>
      </aside>
    </div>
  );
}
