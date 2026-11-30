import { formatRupiah } from "./format";

function escapeHtml(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function toAscii(str) {
  return String(str ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\x20-\x7E]/g, " ");
}

function padLine(left, right, width) {
  const l = toAscii(left);
  const r = toAscii(right);
  const spaceCount = width - l.length - r.length;
  if (spaceCount >= 1) {
    return l + " ".repeat(spaceCount) + r;
  }
  const maxLeft = Math.max(1, width - r.length - 1);
  return l.slice(0, maxLeft) + " " + r;
}

/**
 * Bangun perintah ESC/POS mentah untuk printer thermal (58mm = 32 kolom, 80mm = 48 kolom)
 * dan kirim langsung ke aplikasi RawBT Android via rawbt:base64,... (instan < 0.5 detik).
 */
export function printRawBT(receipt, paperSize = "58mm") {
  if (!receipt) return;

  const cols = paperSize === "80mm" ? 48 : 32;
  const line = "-".repeat(cols);
  const items = receipt.items || [];

  const ESC = "\x1B";
  const GS = "\x1D";
  const INIT = ESC + "@";
  const ALIGN_LEFT = ESC + "a\x00";
  const ALIGN_CENTER = ESC + "a\x01";
  const BOLD_ON = ESC + "E\x01";
  const BOLD_OFF = ESC + "E\x00";
  const SIZE_NORMAL = GS + "!\x00";
  const SIZE_TALL = GS + "!\x01"; // double height (pas 1 baris di 58mm)
  const CUT = GS + "V\x42\x00";

  let out = "";
  out += INIT;
  out += ALIGN_CENTER;
  out += BOLD_ON + SIZE_TALL + "RM. HAJI AAH PUTRA\n";
  out += SIZE_NORMAL + BOLD_OFF + "Struk Pembayaran\n";
  out += ALIGN_LEFT + line + "\n";

  out += padLine("No Order", receipt.order_no || "-", cols) + "\n";
  out += padLine("Tanggal", receipt.created_at || "-", cols) + "\n";
  out += padLine("Tipe", receipt.order_type || "-", cols) + "\n";
  out += padLine("Bayar", receipt.payment_method || "Tunai", cols) + "\n";
  out += line + "\n";

  for (const it of items) {
    const name = toAscii(it.name || it.product_name || "");
    const qty = Number(it.qty || 1);
    const price = Number(it.price || 0);
    const subtotal = Number(it.subtotal ?? price * qty);
    out += BOLD_ON + name.slice(0, cols) + BOLD_OFF + "\n";
    out +=
      padLine(
        ` ${qty} x ${formatRupiah(price)}`,
        formatRupiah(subtotal),
        cols,
      ) + "\n";
  }

  out += line + "\n";
  out +=
    BOLD_ON +
    SIZE_TALL +
    padLine("TOTAL", formatRupiah(receipt.total_amount), cols) +
    "\n";
  out += SIZE_NORMAL + BOLD_OFF;
  out += padLine("Tunai", formatRupiah(receipt.cash_paid), cols) + "\n";
  out +=
    BOLD_ON +
    padLine("Kembalian", formatRupiah(receipt.change_amount), cols) +
    BOLD_OFF +
    "\n";
  out += line + "\n";

  out += ALIGN_CENTER;
  out += "Terima Kasih Atas Kunjungan Anda\n";
  out += "Selamat Menikmati!\n";
  out += "\n\n\n";
  out += CUT;

  const base64 = btoa(out);
  window.location.href = `rawbt:base64,${base64}`;
}

/**
 * Fallback cetak browser biasa (untuk PC / iPad AirPrint) via hidden iframe.
 */
export function printThermalReceipt(receipt, paperSize = "58mm") {
  if (!receipt) return;
  const widthMm = paperSize === "80mm" ? 80 : 58;
  const items = receipt.items || [];

  const rowsHtml = items
    .map((it) => {
      const name = escapeHtml(it.name || it.product_name || "");
      const qty = Number(it.qty || 1);
      const price = Number(it.price || 0);
      const subtotal = Number(it.subtotal ?? price * qty);
      return `
        <div class="item">
          <div class="item-name">${name}</div>
          <div class="row">
            <span>${qty} x ${formatRupiah(price)}</span>
            <span>${formatRupiah(subtotal)}</span>
          </div>
        </div>
      `;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <title>Struk ${escapeHtml(receipt.order_no)}</title>
  <style>
    @page {
      size: ${widthMm}mm auto;
      margin: 0;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: ${widthMm}mm;
      padding: 3mm 2.5mm 6mm;
      font-family: 'Courier New', Courier, monospace;
      font-size: ${widthMm === 80 ? "12px" : "11px"};
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .store { font-size: ${widthMm === 80 ? "15px" : "14px"}; font-weight: 700; letter-spacing: 0.4px; }
    .sub { font-size: 10px; margin-top: 2px; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; gap: 6px; }
    .item { margin-bottom: 4px; }
    .item-name { font-weight: 700; word-break: break-word; }
    .total-row { font-size: ${widthMm === 80 ? "14px" : "13px"}; font-weight: 700; margin: 3px 0; }
    .footer { margin-top: 8px; font-size: 10px; }
  </style>
</head>
<body>
  <div class="center">
    <div class="store">RM. HAJI AAH PUTRA</div>
    <div class="sub">Struk Pembayaran</div>
  </div>
  <div class="line"></div>
  <div class="row"><span>No Order</span><span class="bold">${escapeHtml(receipt.order_no)}</span></div>
  <div class="row"><span>Tanggal</span><span>${escapeHtml(receipt.created_at)}</span></div>
  <div class="row"><span>Tipe</span><span>${escapeHtml(receipt.order_type)}</span></div>
  <div class="row"><span>Bayar</span><span class="bold">${escapeHtml(receipt.payment_method || 'Tunai')}</span></div>
  <div class="line"></div>
  ${rowsHtml}
  <div class="line"></div>
  <div class="row total-row"><span>TOTAL</span><span>${formatRupiah(receipt.total_amount)}</span></div>
  <div class="row"><span>Tunai</span><span>${formatRupiah(receipt.cash_paid)}</span></div>
  <div class="row bold"><span>Kembalian</span><span>${formatRupiah(receipt.change_amount)}</span></div>
  <div class="line"></div>
  <div class="center footer">
    <div>Terima Kasih Atas Kunjungan Anda</div>
    <div>Selamat Menikmati!</div>
  </div>
</body>
</html>`;

  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow.document;
  doc.open();
  doc.write(html);
  doc.close();

  iframe.onload = () => {
    setTimeout(() => {
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1000);
    }, 120);
  };
}

/**
 * Cetak Rekap Penjualan (Tutup Kasir) langsung ke RawBT via ESC/POS (instan).
 */
export function printRecapRawBT(recap, paperSize = '58mm') {
  if (!recap) return;

  const cols = paperSize === '80mm' ? 48 : 32;
  const line = '-'.repeat(cols);

  const ESC = '\x1B';
  const GS = '\x1D';
  const INIT = ESC + '@';
  const ALIGN_LEFT = ESC + 'a\x00';
  const ALIGN_CENTER = ESC + 'a\x01';
  const BOLD_ON = ESC + 'E\x01';
  const BOLD_OFF = ESC + 'E\x00';
  const SIZE_NORMAL = GS + '!\x00';
  const SIZE_TALL = GS + '!\x01';

  const now = new Date();
  const printedAt = `${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit'
  })}`;

  let out = '';
  out += INIT;
  out += ALIGN_CENTER;
  out += BOLD_ON + SIZE_TALL + 'RM. HAJI AAH PUTRA\n';
  out += SIZE_NORMAL + 'REKAP PENJUALAN\n' + BOLD_OFF;
  out += ALIGN_LEFT + line + '\n';

  out += padLine('Periode', recap.periodLabel || 'Hari Ini', cols) + '\n';
  out += padLine('Dicetak', printedAt, cols) + '\n';
  out += line + '\n';

  out += padLine('Total Order', `${recap.kpi.total_orders} ord`, cols) + '\n';
  out += padLine('Total Porsi', `${recap.kpi.total_qty} porsi`, cols) + '\n';
  out += line + '\n';

  out += BOLD_ON + 'METODE PEMBAYARAN\n' + BOLD_OFF;
  out += padLine(`Tunai (${recap.cash.orders}x)`, formatRupiah(recap.cash.revenue), cols) + '\n';
  out += padLine(`QRIS  (${recap.qris.orders}x)`, formatRupiah(recap.qris.revenue), cols) + '\n';
  out += line + '\n';

  out += BOLD_ON + SIZE_TALL + padLine('TOTAL OMZET', formatRupiah(recap.kpi.total_revenue), cols) + '\n';
  out += SIZE_NORMAL + BOLD_OFF + line + '\n';

  out += padLine(`Makan Sini (${recap.dineIn.orders}x)`, formatRupiah(recap.dineIn.revenue), cols) + '\n';
  out += padLine(`Bungkus (${recap.takeAway.orders}x)`, formatRupiah(recap.takeAway.revenue), cols) + '\n';

  if (recap.topMenus && recap.topMenus.length > 0) {
    out += line + '\n';
    out += BOLD_ON + 'MENU TERLARIS\n' + BOLD_OFF;
    for (const m of recap.topMenus.slice(0, 5)) {
      out += padLine(`${toAscii(m.product_name)} (${m.qty_sold}x)`, formatRupiah(m.revenue), cols) + '\n';
    }
  }

  out += line + '\n';
  out += ALIGN_CENTER + 'Tutup Kasir Selesai\n';

  const base64 = btoa(out);
  window.location.href = `rawbt:base64,${base64}`;
}
