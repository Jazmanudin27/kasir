import { formatRupiah } from './format';

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

/**
 * Cetak struk format printer thermal (58mm atau 80mm) via hidden iframe
 * agar tidak mengganggu tampilan aplikasi kasir.
 */
export function printThermalReceipt(receipt, paperSize = '58mm') {
  if (!receipt) return;
  const widthMm = paperSize === '80mm' ? 80 : 58;
  const items = receipt.items || [];

  const rowsHtml = items
    .map((it) => {
      const name = escapeHtml(it.name || it.product_name || '');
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
    .join('');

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
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }
    body {
      width: ${widthMm}mm;
      padding: 3mm 2.5mm 6mm;
      font-family: 'Courier New', Courier, monospace;
      font-size: ${widthMm === 80 ? '12px' : '11px'};
      line-height: 1.35;
      color: #000;
      background: #fff;
    }
    .center { text-align: center; }
    .bold { font-weight: 700; }
    .store { font-size: ${widthMm === 80 ? '15px' : '14px'}; font-weight: 700; letter-spacing: 0.4px; }
    .sub { font-size: 10px; margin-top: 2px; }
    .line { border-top: 1px dashed #000; margin: 6px 0; }
    .row { display: flex; justify-content: space-between; gap: 6px; }
    .item { margin-bottom: 4px; }
    .item-name { font-weight: 700; word-break: break-word; }
    .total-row { font-size: ${widthMm === 80 ? '14px' : '13px'}; font-weight: 700; margin: 3px 0; }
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

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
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
