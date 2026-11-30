import React, { useEffect, useState } from 'react';

export default function AddMenuModal({ open, saving, onClose, onSave }) {
  const [name, setName] = useState('');
  const [category, setCategory] = useState('lauk');
  const [imgData, setImgData] = useState('');

  useEffect(() => {
    if (open) {
      setName('');
      setCategory('lauk');
      setImgData('');
    }
  }, [open]);

  if (!open) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      setImgData('');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => setImgData(String(ev.target?.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), category, img: imgData });
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div className="pos-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <form className="modal-pos" onSubmit={handleSubmit}>
          <div className="d-flex align-items-center justify-content-between px-4 pt-4 pb-2">
            <h5 className="mb-0 fw-800">Tambah Menu Baru</h5>
            <button type="button" className="btn-close" onClick={onClose} />
          </div>

          <div className="px-4 py-2">
            <div className="mb-3">
              <label className="form-label fw-semibold small text-muted">Nama Menu</label>
              <input
                type="text"
                className="form-control rounded-3"
                placeholder="Contoh: Bebek Goreng"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold small text-muted">Kategori</label>
              <select
                className="form-select rounded-3"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="lauk">Nasi &amp; Lauk</option>
                <option value="kuah">Sayur &amp; Kuah</option>
                <option value="minuman">Minuman</option>
                <option value="tambahan">Tambahan</option>
              </select>
            </div>

            <div className="mb-2">
              <label className="form-label fw-semibold small text-muted">Upload Gambar (opsional)</label>
              <input
                type="file"
                className="form-control rounded-3"
                accept="image/*"
                onChange={handleFileChange}
              />
              <small className="text-muted">Kosongkan untuk tampilkan No Image</small>
            </div>
          </div>

          <div className="d-flex justify-content-end gap-2 px-4 pt-2 pb-4">
            <button type="button" className="btn btn-modal-reset px-3" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-modal-submit fw-bold px-4" disabled={saving}>
              {saving ? 'Menyimpan...' : 'Simpan Menu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
