import React, { useEffect, useRef, useState } from 'react';
import { getMenuImage, hasMenuImage } from '../utils/format';

const CATEGORY_OPTIONS = [
  { key: 'lauk', label: 'Nasi & Lauk', icon: 'bi-egg-fried' },
  { key: 'kuah', label: 'Sayur & Kuah', icon: 'bi-cup-hot-fill' },
  { key: 'minuman', label: 'Minuman', icon: 'bi-cup-straw' },
  { key: 'tambahan', label: 'Tambahan', icon: 'bi-plus-circle-dotted' }
];

export default function AddMenuModal({ open, product, saving, onClose, onSave, onDelete }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('lauk');
  const [imgData, setImgData] = useState('');
  const fileRef = useRef(null);

  const isEdit = Boolean(product);

  useEffect(() => {
    if (open) {
      setName(product?.name || '');
      setCategory(product?.category || 'lauk');
      setImgData(product?.img || '');
      if (fileRef.current) fileRef.current.value = '';
    }
  }, [open, product]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setImgData(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ id: product?.id, name: name.trim(), category, img: imgData });
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div className="pos-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form className="modal-pos" onSubmit={handleSubmit}>
          {/* Header Gelap Elegan */}
          <div className="modal-header-warm d-flex align-items-center justify-content-between py-3 px-4">
            <h5 className="mb-0 fw-bold fs-6 d-flex align-items-center gap-2">
              <i className={`bi ${isEdit ? 'bi-pencil-square' : 'bi-plus-circle-fill'}`} />
              {isEdit ? 'Edit Menu' : 'Tambah Menu Baru'}
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} />
          </div>

          <div className="p-3 p-md-4">
            {/* Upload Foto dengan Live Preview */}
            <div className="mb-3">
              <input
                ref={fileRef}
                type="file"
                className="d-none"
                accept="image/*"
                onChange={handleFileChange}
              />
              <div className="upload-preview-box d-flex align-items-center gap-3 p-2">
                <div
                  className="upload-thumb-wrap"
                  onClick={() => fileRef.current?.click()}
                  title="Ketuk untuk pilih foto"
                >
                  <img
                    src={getMenuImage(imgData)}
                    alt="Preview"
                    className={hasMenuImage(imgData) ? '' : 'img-placeholder'}
                  />
                </div>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-bold small text-dark mb-1">Foto Produk (Opsional)</div>
                  <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                    {hasMenuImage(imgData) ? 'Foto siap disimpan' : 'Kosongkan untuk ikon default'}
                  </div>
                  <div className="d-flex gap-2 mt-2">
                    <button
                      type="button"
                      className="btn btn-sm btn-upload-pick"
                      onClick={() => fileRef.current?.click()}
                    >
                      <i className="bi bi-camera-fill me-1" />
                      {hasMenuImage(imgData) ? 'Ganti Foto' : 'Pilih Foto'}
                    </button>
                    {hasMenuImage(imgData) && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-danger rounded-3"
                        onClick={() => {
                          setImgData('');
                          if (fileRef.current) fileRef.current.value = '';
                        }}
                      >
                        <i className="bi bi-x-lg" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Nama Menu */}
            <div className="mb-3">
              <label className="form-label fw-bold small text-muted mb-1">Nama Menu</label>
              <input
                type="text"
                className="form-control menu-form-input"
                placeholder="Contoh: Bebek Goreng, Sate Ayam..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            {/* Pill Pilih Kategori */}
            <div className="mb-1">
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
          </div>

          <div className="d-flex align-items-center justify-content-between gap-2 p-3 pt-0">
            {isEdit && onDelete ? (
              <button
                type="button"
                className="btn btn-outline-danger rounded-3 px-3 py-2 fw-semibold"
                disabled={saving}
                onClick={() => onDelete(product)}
              >
                <i className="bi bi-trash3 me-1" /> Hapus
              </button>
            ) : (
              <button type="button" className="btn btn-modal-reset px-4 py-2 fw-semibold" onClick={onClose}>
                Batal
              </button>
            )}

            <div className="d-flex gap-2 flex-grow-1 justify-content-end">
              {isEdit && (
                <button type="button" className="btn btn-modal-reset px-3 py-2 fw-semibold" onClick={onClose}>
                  Batal
                </button>
              )}
              <button type="submit" className="btn btn-modal-submit fw-bold px-4 py-2" disabled={saving}>
                <i className="bi bi-check-lg me-1" />
                {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Menu'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
