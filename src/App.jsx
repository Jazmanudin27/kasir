import React, { useEffect, useMemo, useState } from "react";
import { api, clearToken, getToken, setUnauthorizedHandler } from "./services/api";
import {
  formatRupiah,
  getMenuImage,
  hasMenuImage,
  NO_IMAGE_IMG,
} from "./utils/format";
import PriceModal from "./components/PriceModal";
import CheckoutModal from "./components/CheckoutModal";
import AddMenuModal from "./components/AddMenuModal";
import ReceiptPrintModal from "./components/ReceiptPrintModal";
import PinLockScreen from "./components/PinLockScreen";
import ChangePinModal from "./components/ChangePinModal";
import BillingLockModal from "./components/BillingLockModal";
import DashboardPage from "./pages/DashboardPage";
import HistoryPage from "./pages/HistoryPage";
import MenuManagePage from "./pages/MenuManagePage";
import SettingsPage from "./pages/SettingsPage";

const CATEGORIES = [
  { key: "all", label: "Semua", icon: "bi-grid-fill" },
  { key: "lauk", label: "Nasi & Lauk", icon: "bi-egg-fried" },
  { key: "kuah", label: "Sayur & Kuah", icon: "bi-cup-hot-fill" },
  { key: "minuman", label: "Minuman", icon: "bi-cup-straw" },
  { key: "tambahan", label: "Tambahan", icon: "bi-plus-circle-dotted" },
];

const NAV_ITEMS = [
  { key: "pos", label: "Kasir", icon: "bi-grid-1x2-fill" },
  { key: "menu", label: "Menu", icon: "bi-box-seam-fill" },
  { key: "history", label: "Histori", icon: "bi-receipt-cutoff" },
  { key: "dashboard", label: "Rekap", icon: "bi-bar-chart-line-fill" },
  { key: "settings", label: "Settings", icon: "bi-gear-fill", superAdminOnly: true },
];

export default function App() {
  const [authState, setAuthState] = useState("checking"); // checking | locked | unlocked
  const [userRole, setUserRole] = useState("kasir"); // kasir | super_admin
  const [billing, setBilling] = useState({ locked: false, amount: 700000, message: "", contact: "" });
  const [changePinOpen, setChangePinOpen] = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);

  const [activePage, setActivePage] = useState("pos");
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [apiError, setApiError] = useState("");

  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [orderType, setOrderType] = useState("Makan di Tempat");
  const [orderNo, setOrderNo] = useState("#001");
  const [cart, setCart] = useState([]);
  const [clock, setClock] = useState("");

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [lastReceipt, setLastReceipt] = useState(null);
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const [saving, setSaving] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const showToast = (msg) => setToastMsg(msg);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(""), 2000);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const tgl = now.toLocaleDateString("id-ID", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
      const jam = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setClock(`${tgl} • ${jam}`);
    };
    updateClock();
    const interval = setInterval(updateClock, 15000);
    return () => clearInterval(interval);
  }, []);

  const loadInitialData = async () => {
    setLoadingProducts(true);
    setApiError("");
    try {
      const [menuList, nextOrder] = await Promise.all([
        api.getProducts(),
        api.getNextOrderNo(),
      ]);
      setProducts(menuList);
      setOrderNo(nextOrder.order_no || "#001");
    } catch {
      setApiError(
        "Gagal terhubung ke API backend (port 4000). Pastikan server backend berjalan.",
      );
    } finally {
      setLoadingProducts(false);
    }
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthState("locked");
    });

    const token = getToken();
    if (!token) {
      setAuthState("locked");
      return;
    }

    api
      .checkAuth()
      .then((res) => {
        setUserRole(res.role || "kasir");
        if (res.billing) setBilling(res.billing);
        setAuthState("unlocked");
      })
      .catch(() => {
        clearToken();
        setAuthState("locked");
      });
  }, []);

  useEffect(() => {
    const onBeforeInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
    };
    const onAppInstalled = () => setInstallPrompt(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === "accepted") {
      setInstallPrompt(null);
      showToast("Aplikasi berhasil dipasang ke layar utama");
    }
  };

  const isBillingBlocked = userRole !== "super_admin" && Boolean(billing?.locked);

  useEffect(() => {
    if (authState === "unlocked" && !isBillingBlocked) {
      loadInitialData();
    }
  }, [authState, isBillingBlocked]);

  const handleLock = async () => {
    try {
      await api.logout();
    } catch {
      // ignore
    }
    clearToken();
    setUserRole("kasir");
    setActivePage("pos");
    setAuthState("locked");
  };

  const categoryCounts = useMemo(() => {
    const counts = {
      all: products.length,
      lauk: 0,
      kuah: 0,
      minuman: 0,
      tambahan: 0,
    };
    products.forEach((p) => {
      if (counts[p.category] !== undefined) counts[p.category] += 1;
    });
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCat =
        activeCategory === "all" || p.category === activeCategory;
      const matchSearch = p.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [products, activeCategory, searchQuery]);

  const totalQty = useMemo(() => cart.reduce((s, it) => s + it.qty, 0), [cart]);
  const totalAmount = useMemo(
    () => cart.reduce((s, it) => s + it.price * it.qty, 0),
    [cart],
  );

  const getProductQtyInCart = (id) =>
    cart.reduce((sum, item) => (item.id === id ? sum + item.qty : sum), 0);

  const handleAddToCart = (product, price, qty) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) => c.id === product.id && c.price === price,
      );
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [
        ...prev,
        {
          id: product.id,
          name: product.name,
          img: getMenuImage(product.img),
          price,
          qty,
        },
      ];
    });
    setSelectedProduct(null);
    showToast(`${product.name} masuk keranjang`);
  };

  const handleCartQty = (idx, delta) => {
    setCart((prev) =>
      prev
        .map((item, i) =>
          i === idx ? { ...item, qty: item.qty + delta } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const handleRemoveCartItem = (idx) => {
    setCart((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCheckout = async (cashPaid, paymentMethod = "Tunai") => {
    setSaving(true);
    const itemsSnapshot = cart.map((it) => ({ ...it, subtotal: it.price * it.qty }));
    const typeSnapshot = orderType;
    try {
      const res = await api.createTransaction({
        order_type: typeSnapshot,
        payment_method: paymentMethod,
        cash_paid: cashPaid,
        items: itemsSnapshot,
      });
      const now = new Date();
      const createdAt = `${now.toLocaleDateString("id-ID")} ${now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      })}`;
      setCart([]);
      setOrderNo(res.next_order_no);
      setCheckoutOpen(false);
      setLastReceipt({
        order_no: res.order_no,
        order_type: typeSnapshot,
        payment_method: res.payment_method || paymentMethod,
        created_at: createdAt,
        total_amount: res.total_amount,
        cash_paid: res.cash_paid,
        change_amount: res.change_amount,
        items: itemsSnapshot,
      });
    } catch (err) {
      showToast(err.message || "Gagal menyimpan transaksi");
    } finally {
      setSaving(false);
    }
  };

  const openAddMenu = () => {
    setEditingProduct(null);
    setMenuModalOpen(true);
  };

  const openEditMenu = (product) => {
    setEditingProduct(product);
    setMenuModalOpen(true);
  };

  const sortByNameAZ = (list) =>
    [...list].sort((a, b) => a.name.localeCompare(b.name, "id", { sensitivity: "base" }));

  const handleSaveMenu = async (payload) => {
    setSaving(true);
    try {
      if (payload.id) {
        const updated = await api.updateProduct(payload.id, payload);
        setProducts((prev) =>
          sortByNameAZ(prev.map((p) => (p.id === updated.id ? updated : p))),
        );
        setCart((prev) =>
          prev.map((c) =>
            c.id === updated.id
              ? { ...c, name: updated.name, img: getMenuImage(updated.img) }
              : c,
          ),
        );
        setMenuModalOpen(false);
        setEditingProduct(null);
        showToast(`Menu "${updated.name}" diperbarui`);
        return true;
      } else {
        const created = await api.createProduct(payload);
        setProducts((prev) => sortByNameAZ([...prev, created]));
        setMenuModalOpen(false);
        showToast(`Menu "${created.name}" disimpan ke database`);
        return true;
      }
    } catch (err) {
      showToast(err.message || "Gagal menyimpan menu");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMenu = async (product) => {
    if (!window.confirm(`Hapus menu "${product.name}"?`)) return;
    setSaving(true);
    try {
      await api.deleteProduct(product.id);
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      setCart((prev) => prev.filter((c) => c.id !== product.id));
      setMenuModalOpen(false);
      setEditingProduct(null);
      showToast(`Menu "${product.name}" dihapus`);
    } catch (err) {
      showToast(err.message || "Gagal menghapus menu");
    } finally {
      setSaving(false);
    }
  };

  if (authState === "checking") {
    return (
      <div className="pin-screen d-flex align-items-center justify-content-center text-white">
        <div className="text-center">
          <div className="brand-badge mx-auto mb-2 d-flex align-items-center justify-content-center">
            <i className="bi bi-fire fs-4" />
          </div>
          <div className="small opacity-75">Memuat Kasir...</div>
        </div>
      </div>
    );
  }

  if (authState === "locked") {
    return (
      <PinLockScreen
        onUnlocked={(res) => {
          const nextRole = res?.role || "kasir";
          setUserRole(nextRole);
          if (res?.billing) setBilling(res.billing);
          setActivePage("pos");
          setAuthState("unlocked");
        }}
      />
    );
  }

  if (isBillingBlocked) {
    return <BillingLockModal billing={billing} onSwitchAccount={handleLock} />;
  }

  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.superAdminOnly || userRole === "super_admin",
  );

  return (
    <div className="pos-wrapper d-flex flex-column">
      {/* TOP HEADER NAVIGASI */}
      <header className="pos-topbar d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 px-lg-4 py-2">
        <div className="d-flex align-items-center gap-3">
          <div className="brand-badge d-flex align-items-center justify-content-center">
            <i className="bi bi-fire fs-4" />
          </div>
          <div>
            <div className="d-flex align-items-center gap-2">
              <h1 className="h6 mb-0 fw-800 brand-title">Haji Aah Putra</h1>
              {userRole === "super_admin" && (
                <span className="badge text-bg-dark" style={{ fontSize: "0.65rem" }}>
                  SUPER ADMIN
                </span>
              )}
            </div>
            <small className="clock-text">{clock}</small>
          </div>
        </div>

        {/* Menu Navigasi di Header */}
        <nav
          className="top-nav-group d-flex align-items-center p-1"
          aria-label="Navigasi Utama"
        >
          {visibleNavItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`top-nav-btn ${activePage === item.key ? "active" : ""}`}
              onClick={() => setActivePage(item.key)}
            >
              <i className={`bi ${item.icon}`} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="d-flex align-items-center gap-2">
          {installPrompt && (
            <button
              type="button"
              className="btn btn-outline-primary btn-sm fw-bold rounded-3 px-2 py-2"
              onClick={handleInstallApp}
              title="Install ke Layar Utama"
            >
              <i className="bi bi-download me-1" /> Install
            </button>
          )}
          <button
            className="btn btn-add-menu fw-bold px-3 py-2"
            onClick={openAddMenu}
          >
            <i className="bi bi-plus-lg me-1" /> Menu Baru
          </button>
          <button
            type="button"
            className="btn btn-header-icon"
            title="Ganti PIN"
            onClick={() => setChangePinOpen(true)}
          >
            <i className="bi bi-shield-lock-fill" />
          </button>
          <button
            type="button"
            className="btn btn-header-icon text-danger"
            title="Kunci Layar"
            onClick={handleLock}
          >
            <i className="bi bi-lock-fill" />
          </button>
        </div>
      </header>

      {/* HALAMAN AKTIF */}
      {activePage === "settings" && userRole === "super_admin" ? (
        <SettingsPage
          billing={billing}
          onBillingUpdated={setBilling}
          onNotify={showToast}
        />
      ) : activePage === "dashboard" ? (
        <DashboardPage />
      ) : activePage === "history" ? (
        <HistoryPage onNotify={showToast} />
      ) : activePage === "menu" ? (
        <MenuManagePage
          products={products}
          saving={saving}
          onSave={handleSaveMenu}
          onDelete={handleDeleteMenu}
        />
      ) : (
        <div className="flex-grow-1 d-flex flex-column flex-md-row overflow-hidden min-w-0">
          {/* KIRI: KATALOG MENU */}
          <main className="pos-catalog d-flex flex-column">
            {/* TAB KATEGORI + PENCARIAN */}
            <div className="category-bar px-2 px-md-3 d-flex align-items-center justify-content-between gap-2">
              <nav className="d-flex align-items-stretch gap-1 overflow-x-auto flex-grow-1">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    className={`btn-category ${activeCategory === cat.key ? "active" : ""}`}
                    onClick={() => setActiveCategory(cat.key)}
                  >
                    <span className="cat-icon">
                      <i className={`bi ${cat.icon}`} />
                    </span>
                    <span className="cat-label">{cat.label}</span>
                    <span className="cat-count">{categoryCounts[cat.key]}</span>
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
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  {searchQuery && (
                    <button
                      className="btn btn-link text-muted p-1 me-1"
                      type="button"
                      onClick={() => setSearchQuery("")}
                    >
                      <i className="bi bi-x-circle-fill small" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* GRID MENU (5 per baris) */}
            <div className="product-grid-container flex-grow-1 p-2 p-md-3 overflow-y-auto">
              {apiError ? (
                <div className="alert alert-danger rounded-4 d-flex align-items-center justify-content-between">
                  <span>{apiError}</span>
                  <button
                    className="btn btn-sm btn-danger fw-bold"
                    onClick={loadInitialData}
                  >
                    Coba Lagi
                  </button>
                </div>
              ) : loadingProducts ? (
                <div className="text-center text-muted py-5">
                  Memuat menu dari SQLite...
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="text-center text-muted py-5">
                  <i className="bi bi-search fs-1 d-block mb-2 opacity-50" />
                  <p className="mb-0 fw-semibold">Menu tidak ditemukan</p>
                </div>
              ) : (
                <div className="product-grid">
                  {filteredProducts.map((p) => {
                    const qtyInCart = getProductQtyInCart(p.id);
                    return (
                      <div
                        key={p.id}
                        className={`product-card ${qtyInCart > 0 ? "in-cart" : ""}`}
                      >
                        <div
                          className="product-img-wrap"
                          title="Ketuk untuk input harga"
                          onClick={() => setSelectedProduct(p)}
                        >
                          <img
                            src={getMenuImage(p.img)}
                            alt={p.name}
                            loading="lazy"
                            className={
                              hasMenuImage(p.img) ? "" : "img-placeholder"
                            }
                            onError={(e) => {
                              e.currentTarget.src = NO_IMAGE_IMG;
                              e.currentTarget.classList.add("img-placeholder");
                            }}
                          />
                          {qtyInCart > 0 && (
                            <span className="card-qty-badge">{qtyInCart}</span>
                          )}
                          <span className="card-add-dot">
                            <i className="bi bi-plus-lg" />
                          </span>
                        </div>
                        <div className="product-body">
                          <h3 className="product-name">{p.name}</h3>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </main>

          {/* KANAN: PANEL PESANAN */}
          <aside className="pos-cart d-flex flex-column">
            <div className="cart-header px-3 py-2">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div className="d-flex align-items-center gap-2">
                  <h2 className="h6 mb-0 fw-800 text-white" style={{ fontSize: "0.9rem" }}>
                    Pesanan <span className="order-no">{orderNo}</span>
                  </h2>
                  <span className="badge cart-count-badge rounded-pill">{totalQty}</span>
                </div>
                <button
                  className="btn btn-sm btn-clear-cart"
                  disabled={cart.length === 0}
                  onClick={() => {
                    setCart([]);
                    showToast("Pesanan direset");
                  }}
                >
                  <i className="bi bi-trash3 me-1" /> Reset
                </button>
              </div>

              <div className="order-type-switch d-flex p-1">
                <button
                  type="button"
                  className={`btn btn-order-type flex-fill ${orderType === "Makan di Tempat" ? "active" : ""}`}
                  onClick={() => setOrderType("Makan di Tempat")}
                >
                  <i className="bi bi-shop-window me-1" /> Makan Sini
                </button>
                <button
                  type="button"
                  className={`btn btn-order-type flex-fill ${orderType === "Bungkus" ? "active" : ""}`}
                  onClick={() => setOrderType("Bungkus")}
                >
                  <i className="bi bi-bag-fill me-1" /> Bungkus
                </button>
              </div>
            </div>

            <div className="cart-items flex-grow-1 overflow-y-auto px-2 py-2">
              {cart.length === 0 ? (
                <div className="empty-cart text-center py-4">
                  <div className="empty-cart-icon mx-auto mb-2" style={{ width: 48, height: 48, fontSize: "1.3rem" }}>
                    <i className="bi bi-receipt" />
                  </div>
                  <p className="mb-1 fw-bold small text-dark">Belum ada pesanan</p>
                  <small className="text-muted" style={{ fontSize: "0.74rem" }}>Ketuk gambar menu untuk input harga</small>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <div key={`${item.id}-${item.price}`} className="cart-item">
                    <div className="d-flex align-items-center gap-2 mb-1">
                      <img src={item.img} alt={item.name} className="cart-item-thumb" />
                      <div className="flex-grow-1 min-w-0">
                        <div className="fw-bold text-truncate">{item.name}</div>
                        <div className="text-muted" style={{ fontSize: "0.74rem" }}>{formatRupiah(item.price)}</div>
                      </div>
                      <button
                        className="btn btn-sm btn-link text-danger p-0"
                        title="Hapus"
                        onClick={() => handleRemoveCartItem(idx)}
                      >
                        <i className="bi bi-x-circle-fill" />
                      </button>
                    </div>
                    <div className="d-flex align-items-center justify-content-between">
                      <div className="d-flex align-items-center gap-1">
                        <button className="btn btn-qty-sm" onClick={() => handleCartQty(idx, -1)}>
                          <i className="bi bi-dash" />
                        </button>
                        <span className="fw-800 px-1 small">{item.qty}</span>
                        <button className="btn btn-qty-sm" onClick={() => handleCartQty(idx, 1)}>
                          <i className="bi bi-plus" />
                        </button>
                      </div>
                      <div className="cart-subtotal">{formatRupiah(item.price * item.qty)}</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="cart-footer p-2">
              <div className="summary-card p-2 mb-2">
                <div className="d-flex justify-content-between align-items-center">
                  <span className="summary-label" style={{ fontSize: "0.76rem" }}>Total Porsi</span>
                  <span className="fw-bold small text-dark">{totalQty} porsi</span>
                </div>
                <div className="summary-divider my-1" />
                <div className="d-flex justify-content-between align-items-center">
                  <span className="fw-bold small text-dark">Total Bayar</span>
                  <span className="fw-800 fs-5 total-price-text">{formatRupiah(totalAmount)}</span>
                </div>
              </div>
              <button
                className="btn btn-pay w-100 fw-800 py-2"
                disabled={cart.length === 0}
                onClick={() => setCheckoutOpen(true)}
              >
                <i className="bi bi-cash-stack me-1" /> Bayar Sekarang
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* MODALS */}
      <PriceModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirm={handleAddToCart}
      />

      <CheckoutModal
        open={checkoutOpen}
        total={totalAmount}
        orderType={orderType}
        saving={saving}
        onClose={() => setCheckoutOpen(false)}
        onConfirm={handleCheckout}
      />

      <AddMenuModal
        open={menuModalOpen}
        product={editingProduct}
        saving={saving}
        onClose={() => {
          setMenuModalOpen(false);
          setEditingProduct(null);
        }}
        onSave={handleSaveMenu}
        onDelete={handleDeleteMenu}
      />

      <ReceiptPrintModal
        receipt={lastReceipt}
        onClose={() => setLastReceipt(null)}
      />

      <ChangePinModal
        open={changePinOpen}
        onClose={() => setChangePinOpen(false)}
        onSuccess={showToast}
      />

      {toastMsg && <div className="pos-toast">{toastMsg}</div>}
    </div>
  );
}
