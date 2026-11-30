import React, { useEffect, useState } from 'react';
import { formatNumberInput, getMenuImage, hasMenuImage, NO_IMAGE_IMG, parseNumber } from '../utils/format';

const QUICK_PRICES = [3000, 4000, 5000, 6000, 7000, 8000, 9000, 10000];
const NUMPAD_KEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '000', '0', 'back'];

export default function PriceModal({ product, onClose, onConfirm }) {
  const [rawPrice, setRawPrice] = useState('');
  const [qty, setQty] = useState(1);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (product) {
      setRawPrice('');
      setQty(1);
      setError(false);
    }
  }, [product]);

  // Support keyboard fisik PC tanpa pernah memicu virtual keyboard tablet
  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        setError(false);
        setRawPrice((prev) => (prev.length >= 9 ? prev : (prev + e.key).replace(/^0+/, '')));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setRawPrice((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const price = parseNumber(rawPrice);
        if (price > 0) onConfirm(product, price, Math.max(1, qty));
        else setError(true);
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [product, rawPrice, qty, onClose, onConfirm]);

  if (!product) return null;

  const currentPrice = parseNumber(rawPrice);

  const handleNumpad = (key) => {
    setError(false);
    if (key === 'back') {
      setRawPrice((prev) => prev.slice(0, -1));
      return;
    }
    setRawPrice((prev) => {
      if (prev.length >= 9) return prev;
      return (prev + key).replace(/^0+/, '');
    });
  };

  const handleSubmit = () => {
    if (currentPrice <= 0) {
      setError(true);
      return;
    }
    onConfirm(product, currentPrice, Math.max(1, qty));
  };

  return (
    <div className="pos-modal-backdrop" onClick={onClose}>
      <div className="pos-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-pos">
          <div className="modal-header-warm d-flex align-items-center justify-content-between py-3 px-4">
            <h5 className="mb-0 fw-bold d-flex align-items-center gap-2 fs-6">
              <i className="bi bi-calculator-fill" /> Input Harga Menu
            </h5>
            <button type="button" className="btn-close btn-close-white" onClick={onClose} />
          </div>

          <div className="p-3 p-md-4">
            <div className="selected-menu-box d-flex align-items-center gap-3 p-2 mb-3">
              <img
                src={getMenuImage(product.img)}
                alt={product.name}
                className={`modal-thumb ${hasMenuImage(product.img) ? '' : 'img-placeholder'}`}
                onError={(e) => {
                  e.currentTarget.src = NO_IMAGE_IMG;
                  e.currentTarget.classList.add('img-placeholder');
                }}
              />
              <div className="flex-grow-1 min-w-0">
                <div className="small text-muted fw-semibold">Menu Dipilih</div>
                <h6 className="fw-800 mb-0 fs-5 text-truncate">{product.name}</h6>
              </div>
            </div>

            {/* Display Harga (div terkunci, tidak memicu keyboard tablet) */}
            <div className="mb-3">
              <div className={`price-display-wrap d-flex align-items-center justify-content-between px-3 ${error ? 'border-danger' : ''}`}>
                <span className="fw-800 fs-5 price-prefix">Rp</span>
                <div className={`fw-800 fs-2 text-end ${rawPrice ? 'text-dark' : 'text-muted opacity-50'}`}>
                  {rawPrice ? formatNumberInput(rawPrice) : '0'}
                </div>
              </div>
              {error && <div className="invalid-feedback d-block mt-1">Masukkan harga lebih dari 0.</div>}
            </div>

            <div className="quick-price-grid mb-3">
              {QUICK_PRICES.map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn quick-price ${currentPrice === p ? 'active-chip' : ''}`}
                  onClick={() => {
                    setRawPrice(String(p));
                    setError(false);
                  }}
                >
                  {p.toLocaleString('id-ID')}
                </button>
              ))}
            </div>

            <div className="numpad-grid mb-3">
              {NUMPAD_KEYS.map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`btn btn-numpad ${
                    key === '000' ? 'btn-numpad-util' : key === 'back' ? 'btn-numpad-del' : ''
                  }`}
                  onClick={() => handleNumpad(key)}
                >
                  {key === 'back' ? <i className="bi bi-backspace" /> : key}
                </button>
              ))}
            </div>

            {/* Qty terkunci tanpa input keyboard */}
            <div className="qty-modal-bar d-flex align-items-center justify-content-between p-2">
              <span className="fw-bold ms-2 text-dark">Jumlah Porsi</span>
              <div className="d-flex align-items-center gap-2">
                <button
                  type="button"
                  className="btn btn-qty-modal"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                >
                  <i className="bi bi-dash-lg" />
                </button>
                <div className="modal-qty-display d-flex align-items-center justify-content-center fw-800 bg-white">
                  {qty}
                </div>
                <button
                  type="button"
                  className="btn btn-qty-modal"
                  onClick={() => setQty((q) => q + 1)}
                >
                  <i className="bi bi-plus-lg" />
                </button>
              </div>
            </div>
          </div>

          <div className="d-flex gap-2 p-3 pt-0">
            <button
              type="button"
              className="btn btn-modal-reset px-4 py-2 fw-semibold"
              onClick={() => {
                setRawPrice('');
                setQty(1);
                setError(false);
              }}
            >
              Reset
            </button>
            <button
              type="button"
              className="btn btn-modal-submit flex-grow-1 py-2 fw-bold fs-6"
              onClick={handleSubmit}
            >
              <i className="bi bi-cart-plus-fill me-1" /> Masuk Keranjang
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
