let activeField = 'id';
let posActiveField = 'plu'; // 'plu' | 'qty' | 'member' | 'cash'
let posSelectedIndex = 0;
let posQtyDraft = '';
let activeCustomerLabel = '';
let quickMenuCategory = 'reguler'; // 'reguler' | 'makanan' | 'minuman' | 'sosis'
let isTrxMenuOpen = false;
let isMasterMenuOpen = false;
let isRacikanSubOpen = false;
let isLaporanMenuOpen = false;
let isKaryawanMenuOpen = false;
let currentTrxMode = 'pos';
let currentMasterView = 'produk';
let currentLaporanView = 'tahunan';
let currentKaryawanView = 'data';
let posCart = [];
let pendingCartSlot = null; // maksimal 1 tab pending
let lastReceiptSnapshot = null;
let calcExpr = '0';
let isTransferringSales = false;
let editingProductId = null;
let editingUserTargetId = null;
let lastBasePlu = '';
let formRecipeItems = []; // [{ racikanId, qty }]
let pendingGreenConfirmCallback = null;
let pendingClerekF11Authorized = false;
let hasTriggeredClerekF11 = false;

const MEMBER_CARD_STORAGE_KEY = 'pos_member_card_image';
const DEFAULT_MEMBER_CARD_SRC = '1000280193.png';
const DEFAULT_PLU_PLACEHOLDER = 'PLU dasar terakhir diinput';

const MASTER_PRODUCT_TYPES = {
  produk: 'Produk',
  racikan: 'Bahan Baku',
  paket: 'Paket/Rakitan',
  toping: 'Toping',
  sosis: 'Sosis',
  hadiah: 'Hadiah'
};

const QUICK_MENU_CATEGORY_LABELS = {
  reguler: 'REGULER',
  makanan: 'MAKANAN',
  minuman: 'MINUMAN',
  sosis: 'SOSIS'
};

let payActiveField = 'cash';
let payValues = {
  discount: 0,
  refund: 0,
  cash: 0,
  card: 0,
  cashout: 0,
  voucher: 0,
  olpayment: 0,
  wallet: 0,
  qris: 0,
  donasi: 0
};

const ROLE_MENUS = {
  owner: [
    { id: 'tab-home', label: 'Home' },
    { id: 'action-refresh', label: 'Refresh Data', isAction: true },
    { id: 'tab-transaksi', label: 'Transaksi' },
    { id: 'tab-master', label: 'Data Master' },
    { id: 'tab-karyawan', label: 'Karyawan' },
    { id: 'tab-pengaturan', label: 'Pengaturan' },
    { id: 'tab-laporan', label: 'Laporan' }
  ],
  admin: [
    { id: 'tab-home', label: 'Home' },
    { id: 'action-refresh', label: 'Refresh Data', isAction: true },
    { id: 'tab-transaksi', label: 'Transaksi' },
    { id: 'tab-master', label: 'Data Master' },
    { id: 'tab-karyawan', label: 'Karyawan' },
    { id: 'tab-pengaturan', label: 'Pengaturan' },
    { id: 'tab-laporan', label: 'Laporan' }
  ],
  kasir: [
    { id: 'tab-home', label: 'Home' },
    { id: 'action-refresh', label: 'Refresh Data', isAction: true },
    { id: 'tab-transaksi', label: 'Transaksi' }
  ]
};

const TRX_SUB_MODES = [
  {
    key: 'pos',
    shortLabel: 'Point Of Sales',
    badge: 'POINT OF SALES',
    desc: 'Mode transaksi penjualan utama untuk melayani pelanggan langsung, input/scan PLU, kelola keranjang, dan proses pembayaran.'
  },
  {
    key: 'etrans',
    shortLabel: 'E-Trans',
    badge: 'E-TRANS',
    desc: 'Mode transaksi elektronik/digital (PPOB ShopeePay terintegrasi).'
  },
  {
    key: 'non-commerce',
    shortLabel: 'Non Commerce',
    badge: 'NON COMMERCE',
    desc: 'Mode pencatatan non-komersial seperti sample produk, internal use, tes rasa, atau pengeluaran non-penjualan.'
  },
  {
    key: 'kiosk',
    shortLabel: 'KiosK',
    badge: 'KIOSK',
    desc: 'Mode pemesanan mandiri / kiosk untuk antrean pesanan pelanggan sebelum diteruskan atau dibayar.'
  }
];

const MASTER_RACIKAN_SUB = [
  { key: 'racikan', shortLabel: 'Bahan Baku' },
  { key: 'paket', shortLabel: 'Paket/Rakitan' },
  { key: 'toping', shortLabel: 'Toping' },
  { key: 'cetak-stok', shortLabel: 'Cetak Stok' }
];

const MASTER_VIEW_META = {
  produk: {
    title: 'PRODUK',
    badge: 'PRODUK',
    desc: 'Daftar detail produk reguler yang dijual beserta kode PLU, kategori, harga, dan stok.',
    subviewId: 'master-sub-produk'
  },
  racikan: {
    title: 'BAHAN BAKU',
    badge: 'BAHAN BAKU',
    desc: 'Detail produk racikan atau bahan baku.',
    subviewId: 'master-sub-racikan'
  },
  paket: {
    title: 'PAKET/RAKITAN',
    badge: 'PAKET/RAKITAN',
    desc: 'Detail paket atau rakitan produk.',
    subviewId: 'master-sub-racikan'
  },
  toping: {
    title: 'TOPING',
    badge: 'TOPING',
    desc: 'Detail produk untuk toping.',
    subviewId: 'master-sub-racikan'
  },
  'cetak-stok': {
    title: 'CETAK STOK',
    badge: 'THERMAL 58MM',
    desc: 'Item Bahan Baku, Toping, dan Sosis yang menyentuh atau di bawah stok minimum (wajib dibeli).',
    subviewId: 'master-sub-cetak-stok'
  },
  tambah: {
    title: 'TAMBAH PRODUK',
    badge: 'TAMBAH PRODUK',
    desc: 'Tambah produk baru atau ketik PLU (termasuk PLU barcode) yang sudah tersimpan untuk mengedit data & racikan.',
    subviewId: 'master-sub-tambah'
  },
  hadiah: {
    title: 'HADIAH',
    badge: 'HADIAH',
    desc: 'Detail produk hadiah atau item promo/reward.',
    subviewId: 'master-sub-hadiah'
  },
  opname: {
    title: 'STOK OPNAME',
    badge: 'STOK OPNAME',
    desc: 'Catat hasil hitung stok fisik aktual dan sesuaikan dengan stok tercatat di sistem.',
    subviewId: 'master-sub-opname'
  },
  cetak: {
    title: 'CETAK FAKTUR',
    badge: 'CETAK FAKTUR',
    desc: 'Pratinjau dan cetak seluruh data master & stok menjadi kertas faktur 3 rangkap.',
    subviewId: 'master-sub-cetak'
  }
};

const LAPORAN_SUB_ITEMS = [
  { key: 'tahunan', shortLabel: 'Laporan Tahunan' },
  { key: 'bulanan', shortLabel: 'Laporan Bulanan' },
  { key: 'harian', shortLabel: 'Laporan Harian' },
  { key: 'pershif', shortLabel: 'Laporan Pershif' },
  { key: 'clerek', shortLabel: 'Penutupan dan Clerek' },
  { key: 'void', shortLabel: 'Void dan Retur' },
  { key: 'backup', shortLabel: 'Backup dan Restor' }
];

const LAPORAN_VIEW_META = {
  tahunan: {
    title: 'LAPORAN TAHUNAN',
    badge: 'LAPORAN TAHUNAN',
    desc: 'Rekapitulasi penjualan dan jumlah transaksi berdasarkan tahun.',
    subviewId: 'laporan-sub-rekap'
  },
  bulanan: {
    title: 'LAPORAN BULANAN',
    badge: 'LAPORAN BULANAN',
    desc: 'Rekapitulasi penjualan dan jumlah transaksi berdasarkan bulan.',
    subviewId: 'laporan-sub-rekap'
  },
  harian: {
    title: 'LAPORAN HARIAN',
    badge: 'LAPORAN HARIAN',
    desc: 'Rekapitulasi penjualan dan jumlah transaksi berdasarkan tanggal/hari.',
    subviewId: 'laporan-sub-rekap'
  },
  pershif: {
    title: 'LAPORAN PERSHIF',
    badge: 'LAPORAN PERSHIF',
    desc: 'Rekapitulasi penjualan dan jumlah transaksi per shift (Pagi, Siang, Malam).',
    subviewId: 'laporan-sub-rekap'
  },
  clerek: {
    title: 'PENUTUPAN DAN CLEREK',
    badge: 'PENUTUPAN DAN CLEREK',
    desc: 'Proses tutup shift / clerek, pencocokan uang kas fisik, dan riwayat penutupan.',
    subviewId: 'laporan-sub-clerek'
  },
  void: {
    title: 'VOID DAN RETUR',
    badge: 'VOID DAN RETUR',
    desc: 'Pencatatan transaksi void atau retur barang beserta riwayatnya.',
    subviewId: 'laporan-sub-void'
  },
  backup: {
    title: 'BACKUP DAN RESTOR',
    badge: 'BACKUP DAN RESTOR',
    desc: 'Cadangkan dan pulihkan database lokal (.json) di perangkat Anda.',
    subviewId: 'laporan-sub-backup'
  }
};

function makeThermalPatternLine(pattern, width = 32) {
  let out = '';
  while (out.length < width) {
    out += pattern;
  }
  return out.slice(0, width);
}

const THERMAL_LINE_HEAVY = makeThermalPatternLine('=', 32);
const THERMAL_LINE_LIGHT = makeThermalPatternLine('-', 32);

function cleanCustomerLabel(raw) {
  return String(raw || '')
    .replace(/[\[\]-]/g, '')
    .trim()
    .toUpperCase();
}

document.addEventListener('DOMContentLoaded', async () => {
  setupInternetGuard();
  loadMemberCardImage();

  if (window.DB && typeof DB.waitForInitialSync === 'function') {
    await DB.waitForInitialSync(3500);
  }

  checkExistingSession();
  highlightActiveField();
  onIdChange();
  selectShift(getShiftByCurrentTime());
  selectMasterProductType('produk');
  selectUserRoleOption('kasir');
  selectAbsenStatusOption('Masuk');
  clearRacikanSelection();
  renderFormRecipeChips();
  syncPluPlaceholder();
  applyTrxMode(currentTrxMode);
  applyMasterView(currentMasterView);
  applyLaporanView(currentLaporanView);
  applyKaryawanView(currentKaryawanView);
  loadSettingsForm();
  renderPosWorkspace();
  bindCetakStokButton();
});

/* --- F9 TAMBAH NAMA PEMESAN DI KERANJANG --- */
function openAddNameModal() {
  const modal = document.getElementById('pos-add-name-modal');
  const input = document.getElementById('pos-customer-name-input');
  if (!modal) return;
  modal.classList.remove('hidden');
  if (input) {
    input.value = '';
    setTimeout(() => input.focus(), 30);
  }
}

function closeAddNameModal() {
  const modal = document.getElementById('pos-add-name-modal');
  if (modal) modal.classList.add('hidden');
}

function closeAddNameModalOnBackdrop(event) {
  if (event.target && event.target.id === 'pos-add-name-modal') {
    closeAddNameModal();
  }
}

function handleSubmitAddName(event) {
  if (event) event.preventDefault();
  const input = document.getElementById('pos-customer-name-input');
  const rawName = cleanCustomerLabel(input?.value);
  if (!rawName) return;

  activeCustomerLabel = rawName;
  posCart.push({
    id: `name-${Date.now()}`,
    isNameHeader: true,
    customerName: rawName,
    plu: '-',
    name: rawName,
    price: 0,
    qty: 0,
    unit: ''
  });
  posSelectedIndex = posCart.length - 1;
  posQtyDraft = '';
  posActiveField = 'plu';

  closeAddNameModal();
  renderPosCart();
}

function getProductCartItems() {
  return posCart.filter(item => !item.isNameHeader);
}

/* --- SAMAKAN FUNGSI CETAK STOK DENGAN CETAK 58MM --- */
function bindCetakStokButton() {
  const cetakStokBtn = document.querySelector('#master-sub-cetak-stok .btn-cetak-action');
  if (cetakStokBtn) {
    cetakStokBtn.setAttribute('onclick', 'printLowStockThermal58mm()');
  }
}

function buildLowStockThermalText(products = DB.getProducts()) {
  const width = 32;
  const storeName = getActiveStoreHeaderName();
  const session = DB.getSession();
  const petugas = session && session.user ? session.user.name : '-';
  const dateStr = new Date().toLocaleString('id-ID');
  const lowItems = getLowStockAlertItems(products);

  const lines = [];
  wrapThermalLine(storeName, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');
  wrapThermalLine('DAFTAR BELANJA STOK MINIMUM', width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');
  lines.push(THERMAL_LINE_HEAVY);
  lines.push(...wrapThermalLine(`PETUGAS : ${String(petugas).toUpperCase()}`, width));
  lines.push(...wrapThermalLine(`TGL. ${dateStr}`, width));
  lines.push(THERMAL_LINE_HEAVY);

  if (!lowItems.length) {
    lines.push(...wrapThermalLine('Tidak ada stok minimum.', width));
  } else {
    lowItems.forEach(item => {
      const upperName = String(item.name || '').toUpperCase();
      const stockVal = Number(item.stock) || 0;
      lines.push(formatThermalLeftRight(upperName, `Stok : ${stockVal}`, width));
    });
  }

  lines.push(THERMAL_LINE_LIGHT);
  lines.push(formatThermalLeftRight('58MM WAJIB BELI', 'V.2.1', width));
  lines.push('\n\n');

  return lines.join('\n');
}

function printLowStockThermal58mm() {
  if (!enforceInternetOrBlock('mencetak daftar stok')) return;
  const products = DB.getProducts();
  renderThermalStockSlip(products);
  const rawText = buildLowStockThermalText(products);
  dispatchBluetoothOrPrint(rawText);
}

function buildClerekThermalText({ activeShift, cashierName, totalSales, uangKas, diff, soldItems, note }) {
  const width = 32;
  const storeName = getActiveStoreHeaderName();
  const dateStr = new Date().toLocaleString('id-ID');

  const lines = [];
  wrapThermalLine(storeName, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');
  wrapThermalLine('PENUTUPAN / CLEREK KASIR', width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');
  lines.push(THERMAL_LINE_HEAVY);
  lines.push(...wrapThermalLine(`SHIFT : ${String(activeShift || '-').toUpperCase()}`, width));
  lines.push(...wrapThermalLine(`KASIR : ${String(cashierName || '-').toUpperCase()}`, width));
  lines.push(THERMAL_LINE_HEAVY);

  if (Array.isArray(soldItems) && soldItems.length) {
    soldItems.forEach(item => {
      const qty = Number(item.qty) || 1;
      const sub = Number(item.total) || 0;
      const leftItem = `${String(item.name || '').toUpperCase()} (${qty}x)`;
      lines.push(formatThermalLeftRight(leftItem, formatAngka(sub), width));
    });
    lines.push(THERMAL_LINE_LIGHT);
  }

  lines.push(formatThermalLeftRight('Total', formatAngka(totalSales), width));
  lines.push(formatThermalLeftRight('Uang', formatAngka(uangKas), width));
  lines.push(formatThermalLeftRight('Plus/Minus', formatRupiahSigned(diff).replace(/^Rp\s*/, ''), width));
  lines.push(THERMAL_LINE_HEAVY);
  lines.push(formatThermalLeftRight(`TGL. ${dateStr}`, 'V.2.1', width));
  if (note) {
    lines.push(THERMAL_LINE_LIGHT);
    wrapThermalLine(`KET: ${note}`, width).forEach(l => lines.push(centerThermalLine(l, width)));
  }
  lines.push('\n\n');

  return lines.join('\n');
}

/* --- WAJIB INTERNET / WIFI --- */
function isOnlineConnected() {
  return Boolean(navigator.onLine);
}

function enforceInternetOrBlock(actionLabel = 'menggunakan aplikasi') {
  if (isOnlineConnected()) return true;
  openMasterSavedModal(`OFFLINE — Aktifkan data internet / Wi-Fi untuk ${actionLabel}.`, 'KONEKSI INTERNET', true);
  return false;
}

function setupInternetGuard() {
  if (!isOnlineConnected()) {
    openMasterSavedModal('OFFLINE', 'KONEKSI INTERNET', true);
  }
  window.addEventListener('offline', () => {
    openMasterSavedModal('OFFLINE', 'KONEKSI INTERNET', true);
  });
  window.addEventListener('online', () => {
    const modal = document.getElementById('master-saved-modal');
    const titleEl = document.getElementById('master-saved-modal-title');
    if (modal && !modal.classList.contains('hidden') && titleEl?.textContent === 'KONEKSI INTERNET') {
      closeMasterSavedModal();
    }
  });
}

function formatRupiah(num) {
  return 'Rp ' + (Number(num) || 0).toLocaleString('id-ID');
}

function formatRupiahSigned(num) {
  const val = Number(num) || 0;
  if (val < 0) {
    return 'Rp -' + Math.abs(val).toLocaleString('id-ID');
  }
  return 'Rp ' + val.toLocaleString('id-ID');
}

function formatAngka(num) {
  return (Number(num) || 0).toLocaleString('id-ID');
}

function formatShortCartPlu(plu) {
  const clean = String(plu || '').trim();
  if (clean.length > 6) {
    return clean.slice(-4);
  }
  return clean;
}

function getActiveStoreHeaderName() {
  const settings = DB.getSettings();
  const cleanName = (settings && settings.storeName ? settings.storeName : '').trim();
  return cleanName ? cleanName.toUpperCase() : 'KEDAI LAMPUNG';
}

/* --- PINDAH KE PPOB SHOPEEPAY --- */
function launchShopeePayApp() {
  if (!enforceInternetOrBlock('membuka PPOB ShopeePay')) return;
  const isAndroid = /android/i.test(navigator.userAgent || '');
  const ppobRoute = encodeURIComponent('/rn/PPOB_PAGE');
  const androidIntentUrl = `intent://main?apprl=${ppobRoute}#Intent;scheme=shopeepayid;package=com.shopeepay.id;S.browser_fallback_url=https%3A%2F%2Fshopeepay.co.id%2Fblog%2Ftempat-top-up-shopeepay;end`;
  const deepLinkUrl = `shopeepayid://main?apprl=${ppobRoute}`;

  if (isAndroid) {
    window.location.href = androidIntentUrl;
    return;
  }

  window.location.href = deepLinkUrl;
  setTimeout(() => {
    if (!document.hidden) {
      window.open('https://shopeepay.co.id/blog/tempat-top-up-shopeepay', '_blank', 'noopener,noreferrer');
    }
  }, 900);
}

/* --- PROMO PRODUK DI POS --- */
function getActivePromoEntries() {
  const allProducts = DB.getProducts();
  const productItems = getProductCartItems();
  const cartIds = new Set(productItems.map(i => i.id));
  const cartPlus = new Set(productItems.map(i => String(i.plu || '').trim().toLowerCase()));

  const cartPromos = allProducts.filter(p => {
    const promoText = String(p.promo || '').trim();
    if (!promoText) return false;
    return cartIds.has(p.id) || cartPlus.has(String(p.plu || '').trim().toLowerCase());
  });

  if (cartPromos.length) {
    return cartPromos.map(p => `${String(p.name || '').toUpperCase()}: ${String(p.promo || '').trim()}`);
  }

  return allProducts
    .filter(p => String(p.promo || '').trim() !== '')
    .map(p => `${String(p.name || '').toUpperCase()}: ${String(p.promo || '').trim()}`);
}

function showPosPromoInfo() {
  const promoList = getActivePromoEntries();
  if (!promoList.length) {
    openMasterSavedModal('Tidak ada deskripsi promo pada produk.', 'PROMO');
    return;
  }
  openMasterSavedModal(promoList.join(' | '), 'PROMO');
}

/* --- TAMPILKAN PRODUK PAKET / RAKITAN DI POPUP --- */
function openPromoPaketModal() {
  const paketList = DB.getProducts().filter(p => String(p.type || '').toLowerCase() === 'paket');
  const prodModal = document.getElementById('quick-menu-products-modal');
  const titleEl = document.getElementById('quick-menu-products-title');
  const listEl = document.getElementById('quick-menu-product-list');
  if (!prodModal || !listEl) return;

  if (titleEl) titleEl.textContent = 'PRODUK — PAKET/RAKITAN';
  listEl.innerHTML = paketList.length
    ? paketList.map(p => `
        <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
          <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
          <span class="quick-menu-item-meta">PLU: ${p.plu} • ${formatRupiah(p.price)}</span>
        </button>
      `).join('')
    : `<div class="muted">Belum ada produk Paket/Rakitan di Data Master.</div>`;

  prodModal.classList.remove('hidden');
}

/* --- STOK MINIMUM BAHAN BAKU, TOPING & SOSIS --- */
function isMinStockTrackedType(type) {
  return ['racikan', 'toping', 'sosis'].includes(String(type || '').toLowerCase());
}

function getLowStockAlertItems(products = DB.getProducts()) {
  return products.filter(p => {
    if (!isMinStockTrackedType(p.type)) return false;
    const minStock = Number(p.minStock) || 0;
    if (minStock <= 0) return false;
    const currentStock = Number(p.stock) || 0;
    return currentStock <= minStock;
  });
}

function syncTambahProductModeFields(typeKey) {
  const cleanType = String(typeKey || 'produk').toLowerCase();
  const recipeSec = document.getElementById('prod-recipe-section');
  const minStockSec = document.getElementById('prod-min-stock-section');
  const showMinStock = isMinStockTrackedType(cleanType);

  if (recipeSec) recipeSec.classList.toggle('hidden', showMinStock);
  if (minStockSec) minStockSec.classList.toggle('hidden', !showMinStock);
}

/* --- SHIFT OTOMATIS BERDASARKAN JAM & SHIFT BERIKUTNYA --- */
function getShiftByCurrentTime(dateObj = new Date()) {
  const minutesOfDay = dateObj.getHours() * 60 + dateObj.getMinutes();
  if (minutesOfDay >= 360 && minutesOfDay <= 899) return 'Pagi';
  if (minutesOfDay >= 900 && minutesOfDay <= 1259) return 'Siang';
  return 'Malam';
}

function getNextShiftName(currentShift) {
  const clean = String(currentShift || 'Pagi').trim();
  if (clean === 'Pagi') return 'Siang';
  if (clean === 'Siang') return 'Malam';
  return 'Pagi';
}

/* --- POPUP DIALOG HIJAU: STATUS KEHADIRAN ABSENSI --- */
function openAbsenStatusModal() {
  const modal = document.getElementById('absen-status-modal');
  const currentStatus = document.getElementById('absen-status-select')?.value || 'Masuk';
  if (!modal) return;

  document.querySelectorAll('#absen-status-modal .shift-option-btn[data-absen-status]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.absenStatus === currentStatus);
  });

  modal.classList.remove('hidden');
}

function closeAbsenStatusModal() {
  const modal = document.getElementById('absen-status-modal');
  if (modal) modal.classList.add('hidden');
}

function closeAbsenStatusModalOnBackdrop(event) {
  if (event.target && event.target.id === 'absen-status-modal') {
    closeAbsenStatusModal();
  }
}

function selectAbsenStatusOption(statusName) {
  const allowed = ['Masuk', 'Pulang', 'Izin', 'Sakit'];
  const cleanStatus = allowed.includes(statusName) ? statusName : 'Masuk';
  const hiddenInput = document.getElementById('absen-status-select');
  const labelText = document.getElementById('absen-status-text');

  if (hiddenInput) hiddenInput.value = cleanStatus;
  if (labelText) labelText.textContent = cleanStatus;

  document.querySelectorAll('#absen-status-modal .shift-option-btn[data-absen-status]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.absenStatus === cleanStatus);
  });

  closeAbsenStatusModal();
}

/* --- JABATAN KARYAWAN & HAK AKSES --- */
function getJabatanLabelByRole(roleValue) {
  const clean = String(roleValue || '').trim().toLowerCase();
  if (clean === 'owner') return 'OWNER';
  if (clean === 'admin') return 'CHIF OF STORE';
  if (/^admin\d+$/.test(clean)) return 'ASISTEN CHIF OF STORE';
  if (clean === 'kasir' || /^kasir\d+$/.test(clean)) return 'CREW/PRAMUNIAGA';
  return (roleValue || 'CREW/PRAMUNIAGA').toUpperCase();
}

function isOwnerUser(user) {
  return String(user?.role || '').trim().toLowerCase() === 'owner';
}

function isAdminOrOwnerUser(user) {
  const clean = String(user?.role || '').trim().toLowerCase();
  return clean === 'owner' || clean === 'admin' || /^admin\d+$/.test(clean);
}

function openUserRoleModal() {
  const modal = document.getElementById('user-role-modal');
  const currentRole = document.getElementById('new-user-role')?.value || 'kasir';
  const sessionUser = DB.getSession()?.user;
  if (!modal) return;

  const matchedKey =
    currentRole === 'owner' ? 'owner' :
    currentRole === 'admin' ? 'admin' :
    /^admin\d+$/i.test(currentRole) ? 'admin1' : 'kasir';

  document.querySelectorAll('#user-role-modal .shift-option-btn[data-user-role]').forEach(btn => {
    const btnRole = btn.dataset.userRole;
    const isOwnerOption = btnRole === 'owner';
    btn.classList.toggle('active', btnRole === matchedKey);
    btn.classList.toggle('hidden', isOwnerOption && !isOwnerUser(sessionUser));
  });

  modal.classList.remove('hidden');
}

function closeUserRoleModal() {
  const modal = document.getElementById('user-role-modal');
  if (modal) modal.classList.add('hidden');
}

function closeUserRoleModalOnBackdrop(event) {
  if (event.target && event.target.id === 'user-role-modal') {
    closeUserRoleModal();
  }
}

function selectUserRoleOption(roleKey) {
  const sessionUser = DB.getSession()?.user;
  const cleanKey = ['owner', 'admin', 'admin1', 'kasir'].includes(roleKey) ? roleKey : 'kasir';

  if (cleanKey === 'owner' && !isOwnerUser(sessionUser)) {
    closeUserRoleModal();
    openMasterSavedModal('Hanya OWNER yang dapat memilih atau mengatur jabatan OWNER.');
    return;
  }

  const allUsers = DB.getUsers();
  let finalRoleValue = cleanKey;
  if (cleanKey === 'admin1') {
    const existingAdminNums = allUsers
      .map(u => String(u.role || '').toLowerCase())
      .map(r => {
        if (r === 'admin1') return 1;
        const m = r.match(/^admin(\d+)$/);
        return m ? Number(m[1]) : 0;
      })
      .filter(n => n > 0);
    const nextNum = existingAdminNums.length ? Math.max(...existingAdminNums) + 1 : 1;
    finalRoleValue = `admin${nextNum}`;
  }

  const hiddenInput = document.getElementById('new-user-role');
  const labelText = document.getElementById('new-user-role-text');
  if (hiddenInput) hiddenInput.value = finalRoleValue;
  if (labelText) labelText.textContent = getJabatanLabelByRole(finalRoleValue);

  document.querySelectorAll('#user-role-modal .shift-option-btn[data-user-role]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.userRole === cleanKey);
  });

  closeUserRoleModal();
}

/* --- DETEKSI PLU BARCODE vs PLU DASAR TERAKHIR --- */
function isBarcodePlu(code) {
  const digitsOnly = String(code || '').replace(/\D/g, '');
  if (!digitsOnly) return false;
  if (digitsOnly.length >= 8) return true;
  if (digitsOnly.startsWith('899')) return true;
  return false;
}

function syncPluPlaceholder() {
  const pluInput = document.getElementById('prod-plu');
  if (!pluInput) return;
  pluInput.placeholder = lastBasePlu
    ? `PLU dasar terakhir: ${lastBasePlu}`
    : DEFAULT_PLU_PLACEHOLDER;
}

/* --- POPUP DIALOG HIJAU: INFORMASI & KONFIRMASI --- */
function openMasterSavedModal(message, title = 'INFORMASI POS', bigNumberOnly = false) {
  const modal = document.getElementById('master-saved-modal');
  const cardEl = document.getElementById('master-saved-card');
  const titleEl = document.getElementById('master-saved-modal-title');
  const msgEl = document.getElementById('master-saved-modal-msg');
  if (cardEl) cardEl.classList.toggle('change-big-mode', Boolean(bigNumberOnly));
  if (titleEl) titleEl.textContent = title;
  if (msgEl) msgEl.textContent = message || 'Item berhasil ditambahkan ke Data Master!';
  if (modal) modal.classList.remove('hidden');
}

function handleMasterSavedModalClick() {
  if (isTransferringSales) return;
  closeMasterSavedModal();
}

function closeMasterSavedModal() {
  const modal = document.getElementById('master-saved-modal');
  const cardEl = document.getElementById('master-saved-card');
  if (cardEl) cardEl.classList.remove('change-big-mode');
  if (modal) modal.classList.add('hidden');
}

function closeMasterSavedModalOnBackdrop(event) {
  if (isTransferringSales) return;
  if (event.target && event.target.id === 'master-saved-modal') {
    closeMasterSavedModal();
  }
}

function openGreenConfirmModal(message, onConfirm) {
  const modal = document.getElementById('green-confirm-modal');
  const msgEl = document.getElementById('green-confirm-modal-msg');
  pendingGreenConfirmCallback = typeof onConfirm === 'function' ? onConfirm : null;
  if (msgEl) msgEl.textContent = message || 'Apakah Anda yakin?';
  if (modal) modal.classList.remove('hidden');
}

function closeGreenConfirmModal() {
  const modal = document.getElementById('green-confirm-modal');
  pendingGreenConfirmCallback = null;
  if (modal) modal.classList.add('hidden');
}

function closeGreenConfirmModalOnBackdrop(event) {
  if (event.target && event.target.id === 'green-confirm-modal') {
    closeGreenConfirmModal();
  }
}

function acceptGreenConfirmModal() {
  const cb = pendingGreenConfirmCallback;
  closeGreenConfirmModal();
  if (cb) cb();
}

/* --- OTORISASI VOID OWNER, COS/ACOS --- */
function openVoidAuthModal() {
  const idEl = document.getElementById('void-auth-id');
  const pwEl = document.getElementById('void-auth-password');
  const errEl = document.getElementById('void-auth-error');
  if (idEl) idEl.value = '';
  if (pwEl) pwEl.value = '';
  if (errEl) errEl.textContent = '';
  document.getElementById('void-auth-modal')?.classList.remove('hidden');
}

function closeVoidAuthModal() {
  document.getElementById('void-auth-modal')?.classList.add('hidden');
}

function closeVoidAuthModalOnBackdrop(event) {
  if (event.target && event.target.id === 'void-auth-modal') {
    closeVoidAuthModal();
  }
}

function handleSubmitVoidAuth(event) {
  event.preventDefault();
  const rawId = (document.getElementById('void-auth-id')?.value || '').trim();
  const rawPw = (document.getElementById('void-auth-password')?.value || '').trim();
  const errEl = document.getElementById('void-auth-error');

  const approver = findUserById(rawId);
  if (!approver || !isAdminOrOwnerUser(approver) || String(approver.pin) !== rawPw) {
    if (errEl) errEl.textContent = 'ID atau Password / PIN Owner, COS/ACOS salah.';
    return;
  }

  closeVoidAuthModal();
  executeVoidSelectedPosItem();
}

/* --- OTORISASI F11 CLEREK --- */
function openClerekAuthModal() {
  const idEl = document.getElementById('clerek-auth-id');
  const pwEl = document.getElementById('clerek-auth-password');
  const errEl = document.getElementById('clerek-auth-error');
  if (idEl) idEl.value = '';
  if (pwEl) pwEl.value = '';
  if (errEl) errEl.textContent = '';
  document.getElementById('clerek-auth-modal')?.classList.remove('hidden');
}

function closeClerekAuthModal() {
  document.getElementById('clerek-auth-modal')?.classList.add('hidden');
}

function closeClerekAuthModalOnBackdrop(event) {
  if (event.target && event.target.id === 'clerek-auth-modal') {
    closeClerekAuthModal();
  }
}

function handleSubmitClerekAuth(event) {
  event.preventDefault();
  const rawId = (document.getElementById('clerek-auth-id')?.value || '').trim();
  const rawPw = (document.getElementById('clerek-auth-password')?.value || '').trim();
  const errEl = document.getElementById('clerek-auth-error');

  const user = findUserById(rawId);
  if (!user || String(user.pin) !== rawPw) {
    if (errEl) errEl.textContent = 'ID atau Password / PIN salah.';
    return;
  }

  closeClerekAuthModal();
  pendingClerekF11Authorized = true;
  executeClerekF11(user);
}

/* --- F2 LIST PLU POPUP --- */
function openListPluModal() {
  const modal = document.getElementById('list-plu-modal');
  if (modal) modal.classList.remove('hidden');
}

function closeListPluModal() {
  const modal = document.getElementById('list-plu-modal');
  if (modal) modal.classList.add('hidden');
}

function closeListPluModalOnBackdrop(event) {
  if (event.target && event.target.id === 'list-plu-modal') {
    closeListPluModal();
  }
}

function openListPluItems(mode) {
  closeListPluModal();
  const prodModal = document.getElementById('quick-menu-products-modal');
  const titleEl = document.getElementById('quick-menu-products-title');
  const listEl = document.getElementById('quick-menu-product-list');
  if (!prodModal || !listEl) return;

  if (mode === 'voucher') {
    if (titleEl) titleEl.textContent = 'LIST PLU — VOUCHER';
    const vouchers = DB.getProducts().filter(p =>
      String(p.category || '').toLowerCase().includes('voucher') ||
      String(p.name || '').toLowerCase().includes('voucher')
    );
    listEl.innerHTML = vouchers.length
      ? vouchers.map(p => `
          <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
            <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
            <span class="quick-menu-item-meta">PLU: ${p.plu} • ${formatRupiah(p.price)}</span>
          </button>
        `).join('')
      : `<div class="muted">Belum ada item Voucher di Data Master.</div>`;
  } else {
    if (titleEl) titleEl.textContent = 'LIST PLU — REGULER';
    const allItems = DB.getProducts().filter(p => ['produk', 'paket', 'toping', 'sosis'].includes(p.type));
    listEl.innerHTML = allItems.length
      ? allItems.map(p => `
          <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
            <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
            <span class="quick-menu-item-meta">PLU: ${p.plu} • ${formatRupiah(p.price)}</span>
          </button>
        `).join('')
      : `<div class="muted">Belum ada produk di Data Master.</div>`;
  }

  prodModal.classList.remove('hidden');
}

/* --- F3 KALKULATOR POPUP --- */
function openPosCalcModal() {
  calcExpr = '0';
  const disp = document.getElementById('pos-calc-display');
  if (disp) disp.textContent = calcExpr;
  document.getElementById('pos-calc-modal')?.classList.remove('hidden');
}

function closePosCalcModal() {
  document.getElementById('pos-calc-modal')?.classList.add('hidden');
}

function closePosCalcModalOnBackdrop(event) {
  if (event.target && event.target.id === 'pos-calc-modal') {
    closePosCalcModal();
  }
}

function calcAppend(ch) {
  const disp = document.getElementById('pos-calc-display');
  if (calcExpr === '0' && /[0-9]/.test(ch)) {
    calcExpr = ch;
  } else {
    calcExpr += ch;
  }
  if (disp) disp.textContent = calcExpr;
}

function calcClear() {
  calcExpr = '0';
  const disp = document.getElementById('pos-calc-display');
  if (disp) disp.textContent = calcExpr;
}

function calcEqual() {
  const disp = document.getElementById('pos-calc-display');
  try {
    const safe = calcExpr.replace(/[^0-9+\-*/.]/g, '');
    const res = Function(`"use strict"; return (${safe || 0})`)();
    calcExpr = String(Number.isFinite(res) ? Number(res.toFixed(4)) : 0);
  } catch (_) {
    calcExpr = '0';
  }
  if (disp) disp.textContent = calcExpr;
}

/* --- SETTING POPUP --- */
function openPosSettingModal() {
  const s = DB.getSettings();
  const n = document.getElementById('pop-set-store-name');
  const p = document.getElementById('pop-set-store-phone');
  const a = document.getElementById('pop-set-store-address');
  const np = document.getElementById('pop-set-store-npwp');
  const t = document.getElementById('pop-set-tax-percent');

  if (n) n.value = s.storeName || '';
  if (p) p.value = s.storePhone || '';
  if (a) a.value = s.storeAddress || '';
  if (np) np.value = s.storeNpwp || '';
  if (t) t.value = s.taxPercent != null ? s.taxPercent : 0;

  document.getElementById('pos-setting-modal')?.classList.remove('hidden');
}

function closePosSettingModal() {
  document.getElementById('pos-setting-modal')?.classList.add('hidden');
}

function closePosSettingModalOnBackdrop(event) {
  if (event.target && event.target.id === 'pos-setting-modal') {
    closePosSettingModal();
  }
}

function handleSavePopupSettings(event) {
  event.preventDefault();
  const current = DB.getSettings();
  const storeName = (document.getElementById('pop-set-store-name')?.value || '').trim();
  const storePhone = (document.getElementById('pop-set-store-phone')?.value || '').trim();
  const storeAddress = (document.getElementById('pop-set-store-address')?.value || '').trim();
  const storeNpwp = (document.getElementById('pop-set-store-npwp')?.value || '').trim();
  const taxPercent = Number(document.getElementById('pop-set-tax-percent')?.value) || 0;

  DB.saveSettings({
    ...current,
    storeName,
    storePhone,
    storeAddress,
    storeNpwp,
    taxPercent
  });
  loadSettingsForm();
  renderPosWorkspace();
  renderPaymentScreen();
  closePosSettingModal();
  openMasterSavedModal('Pengaturan tersimpan.');
}

async function handleBluetoothPairingAction() {
  if (navigator.bluetooth && typeof navigator.bluetooth.requestDevice === 'function') {
    try {
      const device = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb']
      });
      if (device) {
        DB.saveSettings({
          ...DB.getSettings(),
          bluetoothDeviceName: device.name || 'Bluetooth Printer'
        });
        openMasterSavedModal(`Perangkat terhubung: ${device.name || 'Bluetooth Printer'}.`, 'BLUETOOTH');
        return;
      }
    } catch (err) {
      if (err && err.name === 'NotFoundError') {
        openMasterSavedModal(
          'Printer Bluetooth Classic (SPP) tidak muncul di browser. Pastikan sudah di-pair di Bluetooth HP & pilih printer di aplikasi RawBT.',
          'PAIRING BLUETOOTH'
        );
        return;
      }
    }
  }

  openMasterSavedModal(
    'Untuk printer Bluetooth thermal (SPP), pair di Pengaturan Bluetooth HP lalu pilih printer di RawBT. Tekan + di pembayaran untuk cetak.',
    'PAIRING BLUETOOTH'
  );
}

/* --- POPUP PILIHAN JENIS DATA MASTER (TAMBAH PRODUK) --- */
function openMasterTypeModal() {
  const modal = document.getElementById('master-type-modal');
  const currentType = document.getElementById('prod-type')?.value || 'produk';
  if (!modal) return;
  document.querySelectorAll('#master-type-modal .shift-option-btn[data-master-type]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.masterType === currentType);
  });
  modal.classList.remove('hidden');
}

function closeMasterTypeModal() {
  const modal = document.getElementById('master-type-modal');
  if (modal) modal.classList.add('hidden');
}

function closeMasterTypeModalOnBackdrop(event) {
  if (event.target && event.target.id === 'master-type-modal') {
    closeMasterTypeModal();
  }
}

function selectMasterProductType(typeKey) {
  const cleanKey = MASTER_PRODUCT_TYPES[typeKey] ? typeKey : 'produk';
  const hiddenInput = document.getElementById('prod-type');
  const labelText = document.getElementById('prod-type-text');

  if (hiddenInput) hiddenInput.value = cleanKey;
  if (labelText) labelText.textContent = MASTER_PRODUCT_TYPES[cleanKey];

  document.querySelectorAll('#master-type-modal .shift-option-btn[data-master-type]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.masterType === cleanKey);
  });

  syncTambahProductModeFields(cleanKey);
  closeMasterTypeModal();
}

/* --- POPUP PILIHAN RACIKAN / BAHAN BAKU (ATAU PRODUK JIKA JENIS PAKET/RAKITAN) --- */
function openRacikanPickerModal() {
  const modal = document.getElementById('master-racikan-picker-modal');
  const listEl = document.getElementById('master-racikan-picker-list');
  if (!modal || !listEl) return;

  const currentMasterType = String(document.getElementById('prod-type')?.value || 'produk').toLowerCase();
  const allProducts = DB.getProducts();

  const targetSourceType = currentMasterType === 'paket' ? 'produk' : 'racikan';
  const racikanList = allProducts.filter(
    p => String(p.type || '').toLowerCase() === targetSourceType
  );

  const selectedId = document.getElementById('prod-racikan-id')?.value || '';

  if (!racikanList.length) {
    const emptyLabel = currentMasterType === 'paket'
      ? 'Belum ada item Produk di Data Master.'
      : 'Belum ada item Bahan Baku di Data Master.';
    listEl.innerHTML = `<div class="muted">${emptyLabel}</div>`;
  } else {
    listEl.innerHTML = racikanList
      .map(r => `
        <button type="button"
                class="shift-option-btn ${r.id === selectedId ? 'active' : ''}"
                onclick="selectRacikanForProduct('${r.id}')">
          ${String(r.name || '').toUpperCase()} (${r.stock} ${r.unit})
        </button>
      `)
      .join('');
  }

  modal.classList.remove('hidden');
}

function closeRacikanPickerModal() {
  const modal = document.getElementById('master-racikan-picker-modal');
  if (modal) modal.classList.add('hidden');
}

function closeRacikanPickerModalOnBackdrop(event) {
  if (event.target && event.target.id === 'master-racikan-picker-modal') {
    closeRacikanPickerModal();
  }
}

function updateRacikanDetailBox(racikan) {
  const detailText = document.getElementById('prod-racikan-detail-text');
  if (!detailText) return;

  if (!racikan) {
    detailText.textContent = 'Detail bahan: Belum ada racikan dipilih.';
    return;
  }

  detailText.innerHTML = `Detail bahan: <strong>${String(racikan.name || '').toUpperCase()}</strong> — Stok: <strong>${racikan.stock} ${racikan.unit}</strong>`;
}

function selectRacikanForProduct(racikanId) {
  const racikan = DB.getProducts().find(p => p.id === racikanId);
  if (!racikan) return;

  const hiddenId = document.getElementById('prod-racikan-id');
  const labelText = document.getElementById('prod-racikan-text');
  const qtyInput = document.getElementById('prod-racikan-qty');

  if (hiddenId) hiddenId.value = racikan.id;
  if (labelText) labelText.textContent = `${racikan.name} (${racikan.unit})`;
  updateRacikanDetailBox(racikan);
  if (qtyInput && !qtyInput.value) qtyInput.value = '1';

  closeRacikanPickerModal();
}

function clearRacikanSelection() {
  const hiddenId = document.getElementById('prod-racikan-id');
  const labelText = document.getElementById('prod-racikan-text');
  const qtyInput = document.getElementById('prod-racikan-qty');
  if (hiddenId) hiddenId.value = '';
  if (labelText) labelText.textContent = '-- Pilih Bahan Baku --';
  if (qtyInput) qtyInput.value = '';
  updateRacikanDetailBox(null);
}

function addProductRecipeRow() {
  const racikanId = document.getElementById('prod-racikan-id')?.value || '';
  const qty = Number(document.getElementById('prod-racikan-qty')?.value) || 0;

  if (!racikanId) {
    openMasterSavedModal('Pilih Racikan / Bahan Baku terlebih dahulu.');
    return;
  }
  if (qty <= 0) {
    openMasterSavedModal('Masukkan jumlah racikan / bahan baku lebih dari 0.');
    return;
  }

  const existing = formRecipeItems.find(item => item.racikanId === racikanId);
  if (existing) {
    existing.qty = qty;
  } else {
    formRecipeItems.push({ racikanId, qty });
  }

  clearRacikanSelection();
  renderFormRecipeChips();
}

function removeProductRecipeRow(racikanId) {
  formRecipeItems = formRecipeItems.filter(item => item.racikanId !== racikanId);
  renderFormRecipeChips();
}

function renderFormRecipeChips() {
  const container = document.getElementById('prod-recipe-list');
  if (!container) return;

  if (!formRecipeItems.length) {
    container.innerHTML = `<div class="muted">Belum ada racikan / bahan baku yang dipasangkan ke item ini.</div>`;
    return;
  }

  const allProducts = DB.getProducts();
  container.innerHTML = formRecipeItems
    .map(rec => {
      const rProd = allProducts.find(p => p.id === rec.racikanId);
      const rName = rProd ? rProd.name : rec.racikanId;
      const rUnit = rProd ? rProd.unit : '';
      return `
        <span class="recipe-chip">
          ${String(rName).toUpperCase()}: <strong>${rec.qty}</strong> ${rUnit}
          <button type="button" class="recipe-chip-del" onclick="removeProductRecipeRow('${rec.racikanId}')">×</button>
        </span>
      `;
    })
    .join('');
}

function cancelProductEdit() {
  editingProductId = null;
  formRecipeItems = [];

  const pluInput = document.getElementById('prod-plu');
  const nameInput = document.getElementById('prod-name');
  const catInput = document.getElementById('prod-category');
  const promoInput = document.getElementById('prod-promo');
  const priceInput = document.getElementById('prod-price');
  const stockInput = document.getElementById('prod-stock');
  const unitInput = document.getElementById('prod-unit');
  const minStockInput = document.getElementById('prod-min-stock');
  const statusEl = document.getElementById('prod-edit-status');
  const submitBtn = document.getElementById('btn-submit-product');

  if (pluInput) pluInput.value = '';
  if (nameInput) nameInput.value = '';
  if (catInput) catInput.value = '';
  if (promoInput) promoInput.value = '';
  if (priceInput) priceInput.value = '0';
  if (stockInput) stockInput.value = '0';
  if (unitInput) unitInput.value = 'Pcs';
  if (minStockInput) minStockInput.value = '0';

  selectMasterProductType('produk');
  clearRacikanSelection();
  renderFormRecipeChips();
  syncPluPlaceholder();

  if (statusEl) statusEl.classList.add('hidden');
  if (submitBtn) submitBtn.textContent = 'Simpan ke Data Master';
}

function populateProductFormForEdit(matched) {
  if (!matched) return;

  editingProductId = matched.id;
  selectMasterProductType(matched.type || 'produk');

  const pluEl = document.getElementById('prod-plu');
  const nameEl = document.getElementById('prod-name');
  const catEl = document.getElementById('prod-category');
  const promoEl = document.getElementById('prod-promo');
  const priceEl = document.getElementById('prod-price');
  const stockEl = document.getElementById('prod-stock');
  const unitEl = document.getElementById('prod-unit');
  const minStockEl = document.getElementById('prod-min-stock');

  if (pluEl) pluEl.value = matched.plu || '';
  if (nameEl) nameEl.value = matched.name || '';
  if (catEl) catEl.value = matched.category || '';
  if (promoEl) promoEl.value = matched.promo || '';
  if (priceEl) priceEl.value = Number(matched.price) || 0;
  if (stockEl) stockEl.value = Number(matched.stock) || 0;
  if (unitEl) unitEl.value = matched.unit || 'Pcs';
  if (minStockEl) minStockEl.value = Number(matched.minStock) || 0;

  formRecipeItems = Array.isArray(matched.recipes)
    ? matched.recipes
        .map(r => ({ racikanId: r.racikanId, qty: Number(r.qty) || 0 }))
        .filter(r => r.racikanId && r.qty > 0)
    : [];
  renderFormRecipeChips();

  const statusEl = document.getElementById('prod-edit-status');
  const submitBtn = document.getElementById('btn-submit-product');
  if (statusEl) {
    statusEl.classList.remove('hidden');
    statusEl.innerHTML = `
      Mode Edit Aktif (ID: <strong>${matched.id}</strong>) — PLU bisa diubah: <strong>${matched.plu}</strong>
      <button type="button" class="btn-secondary" style="margin-left:6px;padding:2px 6px;font-size:0.62rem;" onclick="cancelProductEdit()">Batal Edit</button>
    `;
  }
  if (submitBtn) submitBtn.textContent = 'Perbarui Item di Data Master';
}

function editMasterItem(id) {
  const matched = DB.getProducts().find(p => p.id === id);
  if (!matched) return;

  isMasterMenuOpen = true;
  if (['racikan', 'paket', 'toping'].includes(String(matched.type || '').toLowerCase())) {
    isRacikanSubOpen = true;
  }

  applyMasterView('tambah');
  populateProductFormForEdit(matched);

  const masterBtn = document.querySelector('.tab-btn[data-tab="tab-master"]');
  switchTab('tab-master', masterBtn || null);
  document.getElementById('prod-name')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

/* --- AUTO-EDIT (BISA PLU DASAR MAUPUN BARCODE), KETERANGAN PLU TERAKHIR HANYA PLU DASAR --- */
function handleProdPluInput() {
  const rawPlu = (document.getElementById('prod-plu')?.value || '').trim();
  const statusEl = document.getElementById('prod-edit-status');
  const submitBtn = document.getElementById('btn-submit-product');

  if (!rawPlu) {
    if (!editingProductId) {
      if (statusEl) statusEl.classList.add('hidden');
      if (submitBtn) submitBtn.textContent = 'Simpan ke Data Master';
    }
    syncPluPlaceholder();
    return;
  }

  if (!isBarcodePlu(rawPlu)) {
    lastBasePlu = rawPlu;
    syncPluPlaceholder();
  }

  if (editingProductId) {
    const pluVal = rawPlu.toLowerCase();
    const conflict = DB.getProducts().find(
      p => p.id !== editingProductId && String(p.plu || '').trim().toLowerCase() === pluVal
    );
    if (statusEl) {
      statusEl.classList.remove('hidden');
      statusEl.innerHTML = conflict
        ? `Peringatan: PLU <strong>${rawPlu}</strong> sudah dipakai item <strong>${conflict.name}</strong>. <button type="button" class="btn-secondary" style="margin-left:6px;padding:2px 6px;font-size:0.62rem;" onclick="cancelProductEdit()">Batal Edit</button>`
        : `Mode Edit Aktif — PLU baru: <strong>${rawPlu}</strong>. <button type="button" class="btn-secondary" style="margin-left:6px;padding:2px 6px;font-size:0.62rem;" onclick="cancelProductEdit()">Batal Edit</button>`;
    }
    if (submitBtn) submitBtn.textContent = 'Perbarui Item di Data Master';
    return;
  }

  const pluVal = rawPlu.toLowerCase();
  const matched = DB.getProducts().find(p => String(p.plu || '').trim().toLowerCase() === pluVal);
  if (matched) {
    populateProductFormForEdit(matched);
  } else {
    if (statusEl) statusEl.classList.add('hidden');
    if (submitBtn) submitBtn.textContent = 'Simpan ke Data Master';
  }
}

/* --- MEMBACA FILE GAMBAR OTOMATIS DARI FOLDER YANG SAMA --- */
function loadMemberCardImage() {
  const imgEl = document.getElementById('pos-member-card-img');
  if (!imgEl) return;
  try {
    localStorage.removeItem(MEMBER_CARD_STORAGE_KEY);
  } catch (_) {}
  imgEl.src = DEFAULT_MEMBER_CARD_SRC;
}

/* --- POPUP MENU CEPAT (4 TOMBOL) & POPUP PRODUK --- */
function openQuickMenuModal() {
  closeQuickMenuProductsModal();
  const modal = document.getElementById('quick-menu-modal');
  if (!modal) return;
  document.querySelectorAll('#quick-menu-modal .shift-option-btn[data-quick-cat]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.quickCat === quickMenuCategory);
  });
  modal.classList.remove('hidden');
}

function closeQuickMenuModal() {
  const modal = document.getElementById('quick-menu-modal');
  if (modal) modal.classList.add('hidden');
}

function closeQuickMenuModalOnBackdrop(event) {
  if (event.target && event.target.id === 'quick-menu-modal') {
    closeQuickMenuModal();
  }
}

function openQuickMenuProductsModal(catKey) {
  quickMenuCategory = ['reguler', 'makanan', 'minuman', 'sosis'].includes(catKey) ? catKey : 'reguler';

  document.querySelectorAll('#quick-menu-modal .shift-option-btn[data-quick-cat]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.quickCat === quickMenuCategory);
  });

  closeQuickMenuModal();

  const prodModal = document.getElementById('quick-menu-products-modal');
  const titleEl = document.getElementById('quick-menu-products-title');
  if (!prodModal) return;

  if (titleEl) {
    titleEl.textContent = `PRODUK — ${QUICK_MENU_CATEGORY_LABELS[quickMenuCategory] || 'REGULER'}`;
  }

  renderQuickMenuProducts();
  prodModal.classList.remove('hidden');
}

function closeQuickMenuProductsModal() {
  const prodModal = document.getElementById('quick-menu-products-modal');
  if (prodModal) prodModal.classList.add('hidden');
}

function closeQuickMenuProductsModalOnBackdrop(event) {
  if (event.target && event.target.id === 'quick-menu-products-modal') {
    closeQuickMenuProductsModal();
  }
}

function backToQuickMenuCategories() {
  closeQuickMenuProductsModal();
  openQuickMenuModal();
}

function renderQuickMenuProducts() {
  const listEl = document.getElementById('quick-menu-product-list');
  if (!listEl) return;

  const allProducts = DB.getProducts().filter(p => ['produk', 'paket', 'toping', 'sosis'].includes(p.type));
  const filtered = allProducts.filter(p => {
    const cat = String(p.category || '').toLowerCase();
    const name = String(p.name || '').toLowerCase();
    if (quickMenuCategory === 'makanan') {
      return cat.includes('makanan') || name.includes('roti') || name.includes('nasi') || name.includes('paket');
    }
    if (quickMenuCategory === 'minuman') {
      return cat.includes('minuman') || name.includes('kopi') || name.includes('teh') || name.includes('es');
    }
    if (quickMenuCategory === 'sosis') {
      return p.type === 'sosis' || cat.includes('sosis') || name.includes('sosis');
    }
    return (
      cat.includes('makanan') ||
      cat.includes('minuman') ||
      cat.includes('sosis') ||
      p.type === 'sosis' ||
      name.includes('sosis') ||
      name.includes('kopi') ||
      name.includes('teh') ||
      name.includes('roti')
    );
  });

  if (!filtered.length) {
    listEl.innerHTML = `<div class="muted">Tidak ada item untuk kategori ${quickMenuCategory.toUpperCase()}.</div>`;
    return;
  }

  listEl.innerHTML = filtered
    .map(p => `
      <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
        <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
        <span class="quick-menu-item-meta">PLU: ${p.plu} • ${formatRupiah(p.price)}</span>
      </button>
    `)
    .join('');
}

function pickQuickMenuProduct(productId) {
  const prod = DB.getProducts().find(p => p.id === productId);
  if (!prod) return;
  addToPosCartByProduct(prod);
  closeQuickMenuProductsModal();
}

/* --- LAYAR PEMBAYARAN (#view-payment) --- */
function openPaymentScreen() {
  if (!enforceInternetOrBlock('masuk ke pembayaran')) return;
  if (!getProductCartItems().length) {
    openMasterSavedModal('Pilih PLU terlebih dahulu sebelum masuk ke pembayaran!');
    return;
  }

  const { total } = getPosTotals();
  payValues = {
    discount: 0,
    refund: 0,
    cash: total,
    card: 0,
    cashout: 0,
    voucher: 0,
    olpayment: 0,
    wallet: 0,
    qris: 0,
    donasi: 0
  };
  payActiveField = 'cash';

  document.getElementById('view-login')?.classList.remove('active');
  document.getElementById('view-app')?.classList.remove('active');
  document.getElementById('view-pos')?.classList.remove('active');
  document.getElementById('view-payment')?.classList.add('active');

  renderPaymentScreen();
}

function cancelPaymentScreen() {
  document.getElementById('view-payment')?.classList.remove('active');
  document.getElementById('view-pos')?.classList.add('active');
  renderPosWorkspace();
}

function selectPayField(fieldKey) {
  if (!(fieldKey in payValues)) return;
  payActiveField = fieldKey;
  renderPaymentScreen();
}

function activatePayMethod(methodKey) {
  const { total } = getPosTotals();
  const netTotal = Math.max(0, total - (Number(payValues.discount) || 0) + (Number(payValues.refund) || 0));

  ['cash', 'card', 'voucher', 'wallet', 'qris'].forEach(k => {
    payValues[k] = k === methodKey ? netTotal : 0;
  });

  payActiveField = methodKey;
  renderPaymentScreen();
}

function wrapThermalLine(text, maxChars = 32) {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const words = clean.split(/\s+/);
  const out = [];
  let current = '';

  words.forEach(w => {
    if (w.length > maxChars) {
      if (current) {
        out.push(current);
        current = '';
      }
      for (let i = 0; i < w.length; i += maxChars) {
        out.push(w.slice(i, i + maxChars));
      }
      return;
    }

    const next = current ? `${current} ${w}` : w;
    if (next.length <= maxChars) {
      current = next;
    } else {
      out.push(current);
      current = w;
    }
  });

  if (current) out.push(current);
  return out;
}

function centerThermalLine(text, maxChars = 32) {
  const clean = String(text || '').trim();
  if (!clean) return '';
  if (clean.length >= maxChars) return clean.slice(0, maxChars);
  const leftPad = Math.floor((maxChars - clean.length) / 2);
  return ' '.repeat(leftPad) + clean;
}

function formatThermalLeftRight(leftText, rightText, maxChars = 32) {
  const l = String(leftText || '');
  const r = String(rightText || '');
  const spaceCount = maxChars - l.length - r.length;
  if (spaceCount >= 1) {
    return l + ' '.repeat(spaceCount) + r;
  }
  return `${l}\n${' '.repeat(Math.max(0, maxChars - r.length))}${r}`;
}

function buildThermalReceiptText(receiptData) {
  const width = 32;
  const settings = DB.getSettings();
  const storeName = getActiveStoreHeaderName();
  const storeAddr = (settings.storeAddress || '').trim();
  const storeNpwp = (settings.storeNpwp || '').trim();
  const tableName = (document.getElementById('pos-member-name')?.value || '').trim().toUpperCase();
  const bonNo = document.getElementById('pay-bon-no')?.textContent || '301-88659POS';
  const footerPhone = (settings.storePhone || '081234568730').trim();

  const lines = [];

  wrapThermalLine(storeName, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');

  if (storeAddr) {
    wrapThermalLine(storeAddr, width).forEach(l => lines.push(centerThermalLine(l, width)));
  }

  const npwpStr = storeNpwp ? `NPWP : ${storeNpwp}` : 'NPWP : 0303 250 028 93 3';
  wrapThermalLine(npwpStr, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');

  lines.push(THERMAL_LINE_HEAVY);
  lines.push(...wrapThermalLine(`BON   : ${bonNo}`, width));
  lines.push(...wrapThermalLine(`KASIR : ${String(receiptData.petugas || '-').toUpperCase()}`, width));
  lines.push(THERMAL_LINE_HEAVY);

  (receiptData.items || []).forEach(item => {
    if (item.isNameHeader) {
      const cust = cleanCustomerLabel(item.customerName || item.name);
      if (cust) {
        lines.push(...wrapThermalLine(cust, width));
      }
      return;
    }
    const qty = Number(item.qty) || 1;
    const price = Number(item.price) || 0;
    const sub = qty * price;
    const upperName = String(item.name || '').toUpperCase();
    const leftItem = `${upperName} ${qty} x ${formatAngka(price)}`;
    lines.push(formatThermalLeftRight(leftItem, formatAngka(sub), width));
  });

  const productItems = (receiptData.items || []).filter(i => !i.isNameHeader);
  const totalQty = productItems.reduce((acc, i) => acc + (Number(i.qty) || 0), 0);
  lines.push(THERMAL_LINE_LIGHT);
  lines.push(formatThermalLeftRight(`TOTAL ITEM : ${totalQty}`, formatAngka(receiptData.total), width));
  lines.push(formatThermalLeftRight(String(receiptData.paymentMethod || 'TUNAI').toUpperCase(), formatAngka(receiptData.paidSum), width));
  lines.push(formatThermalLeftRight('KEMBALIAN', formatAngka(receiptData.change), width));
  lines.push(THERMAL_LINE_HEAVY);
  lines.push(formatThermalLeftRight(`TGL. ${receiptData.dateStr}`, 'V.2.1', width));

  if (tableName) {
    lines.push(THERMAL_LINE_LIGHT);
    wrapThermalLine(tableName, width).forEach(l => lines.push(centerThermalLine(l, width)));
  }

  lines.push(THERMAL_LINE_LIGHT);
  wrapThermalLine(`KRITIK/SARAN ${footerPhone}`, width).forEach(l => lines.push(centerThermalLine(l, width)));
  wrapThermalLine(`SMS/WA ${footerPhone}`, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('\n\n');

  return lines.join('\n');
}

function encodeTextToBase64Utf8(str) {
  const bytes = new TextEncoder().encode(String(str || ''));
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function dispatchBluetoothOrPrint(rawText) {
  const isAndroid = /android/i.test(navigator.userAgent || '');
  if (isAndroid && rawText && window.ENABLE_RAWBT_BLUETOOTH !== false) {
    try {
      const encoded = encodeTextToBase64Utf8(rawText);
      const rawbtUrl = `rawbt:base64,${encoded}`;
      const link = document.createElement('a');
      link.href = rawbtUrl;
      link.rel = 'noopener noreferrer';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    } catch (_) {
      try {
        window.location.assign(`rawbt:base64,${encodeTextToBase64Utf8(rawText)}`);
        return;
      } catch (__) {}
    }
  }
  window.print();
}

function printReceiptAndReturnToPos() {
  if (!enforceInternetOrBlock('mencetak struk')) return;
  if (!getProductCartItems().length) {
    cancelPaymentScreen();
    return;
  }

  const { subtotal, tax, netTotal, paidSum, change } = getPaymentCalculation();
  if (paidSum < netTotal) {
    openMasterSavedModal(`Pembayaran kurang! Total: ${formatRupiah(netTotal)}, Dibayar: ${formatRupiah(paidSum)}`);
    return;
  }

  renderPaymentScreen();

  const paymentMethod =
    payValues.qris > 0 ? 'QRIS' :
    payValues.card > 0 ? 'Card' :
    payValues.wallet > 0 ? 'Wallet' :
    payValues.voucher > 0 ? 'Voucher' :
    payValues.olpayment > 0 ? 'OL Payment' : 'Tunai';

  const session = DB.getSession();
  const petugas = session && session.user ? session.user.name : 'Petugas';
  const shift = session && session.shift ? session.shift : 'Pagi';

  const soldSnapshot = posCart.map(i => ({ ...i }));
  const snapshotObj = {
    items: soldSnapshot,
    subtotal,
    tax,
    total: netTotal,
    paidSum,
    change,
    paymentMethod,
    petugas,
    shift,
    dateStr: new Date().toLocaleString('id-ID')
  };
  lastReceiptSnapshot = snapshotObj;

  DB.addTransaction({
    shift,
    petugas,
    paymentMethod,
    subtotal,
    tax,
    total: netTotal,
    cashPaid: paidSum,
    change,
    items: soldSnapshot
  });

  const rawReceiptText = buildThermalReceiptText(snapshotObj);

  posCart = [];
  activeCustomerLabel = '';
  posSelectedIndex = 0;
  const paidInput = document.getElementById('pos-cash-paid');
  if (paidInput) paidInput.value = '0';

  document.getElementById('view-payment')?.classList.remove('active');
  document.getElementById('view-pos')?.classList.add('active');

  renderPosWorkspace();
  renderMasterTables();
  renderLaporanContent();
  updateTopKpiCards(session ? session.user : null);

  openMasterSavedModal(formatAngka(change), 'KEMBALIAN', true);
  dispatchBluetoothOrPrint(rawReceiptText);
}

function inputPayNumpad(val) {
  if (val === '+') {
    printReceiptAndReturnToPos();
    return;
  }
  const strVal = String(val);
  const currentStr = String(Number(payValues[payActiveField]) || 0);
  const nextStr = currentStr === '0' ? strVal : currentStr + strVal;
  if (nextStr.length > 12) return;
  payValues[payActiveField] = Number(nextStr) || 0;
  renderPaymentScreen();
}

function backspacePayNumpad() {
  const currentStr = String(Number(payValues[payActiveField]) || 0);
  const nextStr = currentStr.slice(0, -1) || '0';
  payValues[payActiveField] = Number(nextStr) || 0;
  renderPaymentScreen();
}

function clearPayNumpad() {
  payValues[payActiveField] = 0;
  renderPaymentScreen();
}

function getPaymentCalculation() {
  const { subtotal, tax, total } = getPosTotals();
  const discount = Number(payValues.discount) || 0;
  const refund = Number(payValues.refund) || 0;
  const netTotal = Math.max(0, total - discount + refund);

  const paidSum =
    (Number(payValues.cash) || 0) +
    (Number(payValues.card) || 0) +
    (Number(payValues.voucher) || 0) +
    (Number(payValues.olpayment) || 0) +
    (Number(payValues.wallet) || 0) +
    (Number(payValues.qris) || 0);

  const donasi = Number(payValues.donasi) || 0;
  const cashout = Number(payValues.cashout) || 0;
  const change = Math.max(0, paidSum - netTotal - donasi - cashout);

  return { subtotal, tax, netTotal, paidSum, change };
}

function renderPaymentScreen() {
  const session = DB.getSession();
  const settings = DB.getSettings();
  const { netTotal, paidSum, change } = getPaymentCalculation();
  const storeLabel = getActiveStoreHeaderName();

  const headerShift = document.getElementById('pay-header-shift-info');
  if (headerShift) {
    headerShift.textContent = storeLabel;
  }

  const storeNameEl = document.getElementById('pay-store-name');
  const storeAddrEl = document.getElementById('pay-store-addr');
  const storeNpwpEl = document.getElementById('pay-store-npwp');
  const tableNameEl = document.getElementById('pay-receipt-table-name');
  const footerEl = document.getElementById('pay-receipt-footer');
  const kasirEl = document.getElementById('pay-kasir-name');
  const bonEl = document.getElementById('pay-bon-no');
  const dtEl = document.getElementById('pay-receipt-datetime');

  if (storeNameEl) storeNameEl.textContent = storeLabel;
  if (storeAddrEl && settings.storeAddress) storeAddrEl.textContent = settings.storeAddress;
  if (storeNpwpEl) {
    const npwpVal = (settings.storeNpwp || '').trim();
    storeNpwpEl.textContent = npwpVal ? `NPWP : ${npwpVal}` : 'NPWP : 18 071 5050 3000 00 5';
  }

  const rawTableOrName = (document.getElementById('pos-member-name')?.value || '').trim();
  if (tableNameEl) {
    if (rawTableOrName) {
      tableNameEl.textContent = rawTableOrName.toUpperCase();
      tableNameEl.classList.remove('hidden');
      tableNameEl.nextElementSibling?.classList.remove('hidden');
    } else {
      tableNameEl.textContent = '';
      tableNameEl.classList.add('hidden');
      tableNameEl.nextElementSibling?.classList.add('hidden');
    }
  }

  if (footerEl && settings.storePhone) {
    footerEl.innerHTML = `KRITIK/SARAN ${settings.storePhone}<br>SMS/WA ${settings.storePhone}`;
  }
  if (kasirEl && session && session.user) kasirEl.textContent = session.user.name.toUpperCase();
  if (bonEl) {
    const fakturText = document.getElementById('pos-faktur-no')?.textContent || '301-88659POS';
    bonEl.textContent = fakturText;
  }
  if (dtEl) {
    dtEl.textContent = new Date().toLocaleString('id-ID');
  }

  const itemsContainer = document.getElementById('pay-receipt-items');
  if (itemsContainer) {
    itemsContainer.innerHTML = posCart
      .map(item => {
        if (item.isNameHeader) {
          const cust = cleanCustomerLabel(item.customerName || item.name);
          return `<div class="pay-receipt-customer-name">${cust}</div>`;
        }
        const upperName = String(item.name || '').toUpperCase();
        const qtyUnitPrice = `${item.qty} x ${formatAngka(item.price)}`;
        const lineSub = formatAngka(item.qty * item.price);
        const isLongName = upperName.length > 16;

        if (isLongName) {
          return `
            <div class="pay-receipt-item-block">
              <div>${upperName}</div>
              <div class="pay-receipt-line">
                <span>${qtyUnitPrice}</span>
                <span>${lineSub}</span>
              </div>
            </div>
          `;
        }

        return `
          <div class="pay-receipt-item-block">
            <div class="pay-receipt-line">
              <span>${upperName} ${qtyUnitPrice}</span>
              <span>${lineSub}</span>
            </div>
          </div>
        `;
      })
      .join('');
  }

  const productItems = getProductCartItems();
  const totalQty = productItems.reduce((acc, i) => acc + (Number(i.qty) || 0), 0);
  const totalQtyEl = document.getElementById('pay-total-qty');
  const recSubEl = document.getElementById('pay-receipt-subtotal');
  const recPaidEl = document.getElementById('pay-receipt-paid');
  const recChgEl = document.getElementById('pay-receipt-change');
  const recMethodEl = document.getElementById('pay-receipt-method-label');

  if (totalQtyEl) totalQtyEl.textContent = String(totalQty);
  if (recSubEl) recSubEl.textContent = formatAngka(netTotal);
  if (recPaidEl) recPaidEl.textContent = formatAngka(paidSum);
  if (recChgEl) recChgEl.textContent = formatAngka(change);

  const activeMethodLabel =
    payValues.qris > 0 ? 'QRIS' :
    payValues.card > 0 ? 'CARD' :
    payValues.wallet > 0 ? 'WALLET' :
    payValues.voucher > 0 ? 'VOUCHER' :
    payValues.olpayment > 0 ? 'OL PAYMENT' : 'TUNAI';
  if (recMethodEl) recMethodEl.textContent = activeMethodLabel;

  const topTotalEl = document.getElementById('pay-top-total');
  const valTotalEl = document.getElementById('pay-val-total');
  const valChangeEl = document.getElementById('pay-val-change');
  if (topTotalEl) topTotalEl.textContent = formatAngka(netTotal);
  if (valTotalEl) valTotalEl.textContent = formatAngka(netTotal);
  if (valChangeEl) valChangeEl.textContent = formatAngka(change);

  Object.keys(payValues).forEach(key => {
    const el = document.getElementById(`pay-val-${key}`);
    if (el) {
      el.textContent = formatAngka(payValues[key]);
      el.classList.toggle('active-pay-input', payActiveField === key);
    }
  });

  document.querySelectorAll('.pay-method-btn[data-pay-btn]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.payBtn === payActiveField);
  });
}

function submitPaymentScreen() {
  if (!enforceInternetOrBlock('menyelesaikan pembayaran')) return;
  if (!getProductCartItems().length) {
    cancelPaymentScreen();
    return;
  }

  const { subtotal, tax, netTotal, paidSum, change } = getPaymentCalculation();
  if (paidSum < netTotal) {
    openMasterSavedModal(`Pembayaran kurang! Total: ${formatRupiah(netTotal)}, Dibayar: ${formatRupiah(paidSum)}`);
    return;
  }

  const paymentMethod =
    payValues.qris > 0 ? 'QRIS' :
    payValues.card > 0 ? 'Card' :
    payValues.wallet > 0 ? 'Wallet' :
    payValues.voucher > 0 ? 'Voucher' :
    payValues.olpayment > 0 ? 'OL Payment' : 'Tunai';

  const session = DB.getSession();
  const petugas = session && session.user ? session.user.name : 'Petugas';
  const shift = session && session.shift ? session.shift : 'Pagi';

  const soldSnapshot = posCart.map(i => ({ ...i }));
  lastReceiptSnapshot = {
    items: soldSnapshot,
    subtotal,
    tax,
    total: netTotal,
    paidSum,
    change,
    paymentMethod,
    petugas,
    shift,
    dateStr: new Date().toLocaleString('id-ID')
  };

  const savedTx = DB.addTransaction({
    shift,
    petugas,
    paymentMethod,
    subtotal,
    tax,
    total: netTotal,
    cashPaid: paidSum,
    change,
    items: soldSnapshot
  });

  posCart = [];
  activeCustomerLabel = '';
  posSelectedIndex = 0;
  const paidInput = document.getElementById('pos-cash-paid');
  if (paidInput) paidInput.value = '0';

  document.getElementById('view-payment')?.classList.remove('active');
  document.getElementById('view-pos')?.classList.add('active');

  renderPosWorkspace();
  renderMasterTables();
  renderLaporanContent();
  updateTopKpiCards(session ? session.user : null);

  openMasterSavedModal(
    `Pembayaran ${savedTx.id} selesai! Total: ${formatRupiah(savedTx.total)}, Kembalian: ${formatRupiah(savedTx.change)}`,
    'PEMBAYARAN BERHASIL'
  );
}

/* --- VOID PRODUK TERPILIH / TER-SCAN DI POS (TETAP DI LAYAR KASIR) --- */
function executeVoidSelectedPosItem() {
  if (!posCart.length || !posCart[posSelectedIndex]) {
    openMasterSavedModal('Tidak ada produk yang dipilih atau di-scan untuk di-void.');
    return;
  }

  const removed = posCart.splice(posSelectedIndex, 1)[0];
  posSelectedIndex = Math.max(0, Math.min(posCart.length - 1, posSelectedIndex));
  posQtyDraft = '';
  if (posActiveField === 'qty') {
    posActiveField = 'plu';
  }

  if (removed.isNameHeader) {
    renderPosCart();
    openMasterSavedModal(`Pemisah nama "${removed.customerName || removed.name}" dihapus dari keranjang.`, 'VOID');
    return;
  }

  const session = DB.getSession();
  const shift = session?.shift || 'Pagi';
  const petugas = session?.user?.name || 'Petugas';
  const amount = (Number(removed.price) || 0) * (Number(removed.qty) || 1);
  DB.addVoidReturn(removed.plu || removed.id, `Void item ${removed.name} (${petugas})`, amount, petugas, shift);

  renderPosCart();
  renderLaporanContent();
  openMasterSavedModal(`Produk "${String(removed.name || '').toUpperCase()}" dibatalkan & masuk Void/Retur.`, 'VOID');
}

function voidSelectedPosItem() {
  if (!posCart.length || !posCart[posSelectedIndex]) {
    openMasterSavedModal('Tidak ada produk yang dipilih atau di-scan untuk di-void.');
    return;
  }

  if (posCart[posSelectedIndex].isNameHeader) {
    executeVoidSelectedPosItem();
    return;
  }

  const currentUser = DB.getSession()?.user;
  if (!isAdminOrOwnerUser(currentUser)) {
    openVoidAuthModal();
    return;
  }

  executeVoidSelectedPosItem();
}

/* --- PENDING (MAKSIMAL 1 TAB) --- */
function handlePosPendingTab() {
  if (!posCart.length && !pendingCartSlot) {
    openMasterSavedModal('Tidak ada transaksi untuk di-pending.', 'PENDING');
    return;
  }

  if (posCart.length && !pendingCartSlot) {
    pendingCartSlot = posCart.map(item => ({ ...item }));
    posCart = [];
    activeCustomerLabel = '';
    posSelectedIndex = 0;
    posQtyDraft = '';
    renderPosCart();
    openMasterSavedModal('1 Tab Pending dibuka & transaksi disimpan ke slot pending.', 'PENDING');
    return;
  }

  if (pendingCartSlot && !posCart.length) {
    posCart = pendingCartSlot.map(item => ({ ...item }));
    pendingCartSlot = null;
    posSelectedIndex = 0;
    posQtyDraft = '';
    renderPosCart();
    openMasterSavedModal('Transaksi dari 1 Tab Pending dipulihkan ke kasir.', 'PENDING');
    return;
  }

  openMasterSavedModal('Maksimal 1 tab pending. Selesaikan atau pulihkan pending terlebih dahulu.', 'PENDING');
}

/* --- TRANSFER SALES DENGAN LOADING MINIMAL 5 DETIK --- */
function handlePosTransferSales() {
  if (!enforceInternetOrBlock('transfer sales')) return;
  if (isTransferringSales) return;
  isTransferringSales = true;
  openMasterSavedModal('Memproses transfer sales ke dashboard... (5 detik)', 'TRANSFER SALES');

  setTimeout(() => {
    const session = DB.getSession();
    updateTopKpiCards(session?.user || null);
    renderLaporanContent();
    renderMasterTables();
    isTransferringSales = false;
    openMasterSavedModal('Semua data penjualan berhasil ditransfer ke dashboard.', 'TRANSFER SALES');
  }, 5000);
}

/* --- BAHAN BAKU DI POS --- */
function handlePosBahanBaku() {
  const bahanBakuList = DB.getProducts().filter(p => String(p.type || '').toLowerCase() === 'racikan');
  const prodModal = document.getElementById('quick-menu-products-modal');
  const titleEl = document.getElementById('quick-menu-products-title');
  const listEl = document.getElementById('quick-menu-product-list');
  if (!prodModal || !listEl) return;

  if (titleEl) titleEl.textContent = 'PRODUK — BAHAN BAKU';
  listEl.innerHTML = bahanBakuList.length
    ? bahanBakuList.map(p => `
        <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
          <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
          <span class="quick-menu-item-meta">PLU: ${p.plu} • ${formatRupiah(p.price)}</span>
        </button>
      `).join('')
    : `<div class="muted">Belum ada item Bahan Baku di Data Master.</div>`;

  prodModal.classList.remove('hidden');
}

/* --- F5 REPRINT STRUK TERAKHIR (DISAMAKAN DENGAN CETAK THERMAL) --- */
function buildReprintThermalText(snapshotObj) {
  const width = 32;
  const settings = DB.getSettings();
  const storeName = getActiveStoreHeaderName();
  const storeAddr = (settings.storeAddress || '').trim();
  const storeNpwp = (settings.storeNpwp || '').trim();
  const tableName = (document.getElementById('pos-member-name')?.value || '').trim().toUpperCase();
  const bonNo = snapshotObj.bonNo || document.getElementById('pay-bon-no')?.textContent || document.getElementById('pos-faktur-no')?.textContent || '301-88659POS';
  const footerPhone = (settings.storePhone || '081234568730').trim();
  const items = Array.isArray(snapshotObj.items) ? snapshotObj.items : [];

  const lines = [];
  wrapThermalLine(storeName, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');

  if (storeAddr) {
    wrapThermalLine(storeAddr, width).forEach(l => lines.push(centerThermalLine(l, width)));
  }

  const npwpStr = storeNpwp ? `NPWP : ${storeNpwp}` : 'NPWP : 0303 250 028 93 3';
  wrapThermalLine(npwpStr, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('');

  lines.push(THERMAL_LINE_HEAVY);
  lines.push(...wrapThermalLine(`REPRINT BON : ${bonNo}`, width));
  lines.push(...wrapThermalLine(`KASIR       : ${String(snapshotObj.petugas || '-').toUpperCase()}`, width));
  lines.push(THERMAL_LINE_HEAVY);

  items.forEach(item => {
    if (item.isNameHeader) {
      const cust = cleanCustomerLabel(item.customerName || item.name);
      if (cust) {
        lines.push(...wrapThermalLine(cust, width));
      }
      return;
    }
    const qty = Number(item.qty) || 1;
    const price = Number(item.price) || 0;
    const sub = qty * price;
    const upperName = String(item.name || '').toUpperCase();
    const leftItem = `${upperName} ${qty} x ${formatAngka(price)}`;
    lines.push(formatThermalLeftRight(leftItem, formatAngka(sub), width));
  });

  const productItems = items.filter(i => !i.isNameHeader);
  const totalQty = productItems.reduce((acc, i) => acc + (Number(i.qty) || 0), 0);
  const calcTotal = Number(snapshotObj.total) || productItems.reduce((acc, i) => acc + (Number(i.price) || 0) * (Number(i.qty) || 0), 0);
  const paidSum = Number(snapshotObj.paidSum) || calcTotal;
  const change = Number(snapshotObj.change) || 0;
  const dateStr = snapshotObj.dateStr || new Date().toLocaleString('id-ID');

  lines.push(THERMAL_LINE_LIGHT);
  lines.push(formatThermalLeftRight(`TOTAL ITEM : ${totalQty}`, formatAngka(calcTotal), width));
  lines.push(formatThermalLeftRight(String(snapshotObj.paymentMethod || 'TUNAI').toUpperCase(), formatAngka(paidSum), width));
  lines.push(formatThermalLeftRight('KEMBALIAN', formatAngka(change), width));
  lines.push(THERMAL_LINE_HEAVY);
  lines.push(formatThermalLeftRight(`TGL. ${dateStr}`, 'V.2.1', width));

  if (tableName) {
    lines.push(THERMAL_LINE_LIGHT);
    wrapThermalLine(tableName, width).forEach(l => lines.push(centerThermalLine(l, width)));
  }

  lines.push(THERMAL_LINE_LIGHT);
  wrapThermalLine(`KRITIK/SARAN ${footerPhone}`, width).forEach(l => lines.push(centerThermalLine(l, width)));
  wrapThermalLine(`SMS/WA ${footerPhone}`, width).forEach(l => lines.push(centerThermalLine(l, width)));
  lines.push('\n\n');

  return lines.join('\n');
}

function handlePosReprint() {
  if (!enforceInternetOrBlock('mencetak ulang struk')) return;

  let snapshot = null;
  if (lastReceiptSnapshot && Array.isArray(lastReceiptSnapshot.items) && lastReceiptSnapshot.items.length) {
    snapshot = lastReceiptSnapshot;
  } else {
    const txs = DB.getTransactions();
    if (txs.length && Array.isArray(txs[0].items) && txs[0].items.length) {
      snapshot = txs[0];
    }
  }

  if (!snapshot) {
    openMasterSavedModal('Belum ada struk transaksi terakhir untuk dicetak ulang.', 'REPRINT');
    return;
  }

  const rawText = buildReprintThermalText(snapshot);
  dispatchBluetoothOrPrint(rawText);
}

/* --- F10 LAP. SALES POPUP ANGKA BESAR --- */
function handlePosLapSalesPopup() {
  const txs = DB.getTransactions();
  const totalOmzet = txs.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);
  openMasterSavedModal(formatAngka(totalOmzet), 'LAP. SALES', true);
}

/* --- F11 CLEREK (WAJIB INPUT ID & PASSWORD/PIN) --- */
function executeClerekF11(authUser = null) {
  const session = DB.getSession();
  const activeShift = session?.shift || getShiftByCurrentTime();
  const petugas = authUser?.name || session?.user?.name || 'Petugas';
  const todayStr = new Date().toLocaleDateString('id-ID');

  const allTxs = DB.getTransactions();
  const shiftTx = allTxs.filter(tx => {
    const isToday = tx && tx.date ? String(tx.date).includes(todayStr) : true;
    return isToday && (tx.shift || 'Pagi') === activeShift && !tx.closedByClerek;
  });

  const shiftSales = shiftTx.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);
  const closingId = `CLK-${Date.now()}`;

  DB.addClosing({
    id: closingId,
    shift: activeShift,
    petugas,
    txCount: shiftTx.length,
    shiftSales,
    cashActual: shiftSales,
    note: `Clerek F11 oleh ${petugas}`
  });

  if (shiftTx.length && typeof DB.saveTransactions === 'function') {
    const closedIds = new Set(shiftTx.map(t => t.id));
    const updatedTxs = allTxs.map(tx =>
      closedIds.has(tx.id) ? { ...tx, closedByClerek: true, closingId } : tx
    );
    DB.saveTransactions(updatedTxs);
  }

  hasTriggeredClerekF11 = true;

  const nextShift = getNextShiftName(activeShift);
  if (session && session.user) {
    DB.setSession(session.user, nextShift);
  }
  const activeShiftLabelEl = document.getElementById('active-shift-label');
  if (activeShiftLabelEl) activeShiftLabelEl.textContent = nextShift;

  renderClerekThermalSlip();
  renderLaporanContent();
  renderPosWorkspace();
  openMasterSavedModal(
    `Clerek Shift ${activeShift} (${formatRupiah(shiftSales)}) masuk ke Penutupan / Clerek. Shift berganti ke ${nextShift}.`,
    'CLEREK'
  );
}

function handlePosClerek() {
  if (!pendingClerekF11Authorized) {
    openClerekAuthModal();
    return;
  }
  pendingClerekF11Authorized = false;
  executeClerekF11(DB.getSession()?.user || null);
}

/* --- F4 LOAD DATA --- */
function handlePosLoadData() {
  if (!enforceInternetOrBlock('memuat data')) return;
  renderPosWorkspace();
  if (getProductCartItems().length) {
    const freshProducts = DB.getProducts();
    posCart = posCart.map(item => {
      if (item.isNameHeader) return item;
      const latest = freshProducts.find(p => p.id === item.id || String(p.plu) === String(item.plu));
      if (!latest) return item;
      return {
        ...item,
        name: latest.name,
        price: Number(latest.price) || 0,
        unit: latest.unit || item.unit
      };
    });
    renderPosCart();
  }
  openMasterSavedModal('Data produk terbaru dari Dashboard berhasil dimuat.', 'LOAD DATA');
}

/* --- LOG OFF POS (KASIR LOGOUT, OWNER/ADMIN KEMBALI KE HOME) --- */
function handlePosLogOff() {
  const user = DB.getSession()?.user;
  if (isAdminOrOwnerUser(user)) {
    backToDashboardFromPos();
    switchTab('tab-home', document.querySelector('.tab-btn[data-tab="tab-home"]'));
    return;
  }
  logout();
}

function syncPosLogOffButtonLabel() {
  const btn = document.getElementById('btn-pos-logoff');
  if (!btn) return;
  const user = DB.getSession()?.user;
  btn.innerHTML = isAdminOrOwnerUser(user) ? 'HOME' : 'Log Off<br>POS';
}

/* --- FUNGSI POS --- */
function handlePosFunction(fnKey) {
  switch (fnKey) {
    case 'etrans':
      launchShopeePayApp();
      break;
    case 'noncommerce':
    case 'kiosk':
      applyTrxMode(fnKey);
      backToDashboardFromPos();
      switchTab('tab-transaksi', document.querySelector('.tab-btn[data-tab="tab-transaksi"]'));
      break;
    case 'promo':
      showPosPromoInfo();
      break;
    case 'promopaket':
      openPromoPaketModal();
      break;
    case 'voucher':
    case 'othervoucher':
      openListPluItems('voucher');
      break;
    case 'jenistrx': {
      const sel = document.getElementById('pos-payment-method');
      if (sel) {
        const order = ['Tunai', 'QRIS', 'Transfer'];
        const nextIdx = (order.indexOf(sel.value) + 1) % order.length;
        sel.value = order[nextIdx];
      }
      break;
    }
    case 'transfersales':
      handlePosTransferSales();
      break;
    case 'menucepat':
      openQuickMenuModal();
      break;
    case 'listplu':
      openListPluModal();
      break;
    case 'plu-mode':
      setPosActiveField('plu');
      document.getElementById('pos-plu-live-code')?.parentElement?.click();
      openMasterSavedModal('Keyboard fisik / scanner siap digunakan.', 'KEYBOARD');
      break;
    case 'kalkulator':
      openPosCalcModal();
      break;
    case 'loaddata':
      handlePosLoadData();
      break;
    case 'pending':
      handlePosPendingTab();
      break;
    case 'bahanbaku':
      handlePosBahanBaku();
      break;
    case 'reprint':
      handlePosReprint();
      break;
    case 'member':
      setPosActiveField('member');
      break;
    case 'void':
      voidSelectedPosItem();
      break;
    case 'retur': {
      applyLaporanView('void');
      backToDashboardFromPos();
      switchTab('tab-laporan', document.querySelector('.tab-btn[data-tab="tab-laporan"]'));
      break;
    }
    case 'lapsales':
      handlePosLapSalesPopup();
      break;
    case 'clerek':
      handlePosClerek();
      break;
    case 'keluar-pos':
      backToDashboardFromPos();
      break;
    case 'logoff':
      handlePosLogOff();
      break;
    case 'setting':
      openPosSettingModal();
      break;
    case 'hadiah': {
      const hadiahList = DB.getProducts().filter(p => p.type === 'hadiah');
      const prodModal = document.getElementById('quick-menu-products-modal');
      const titleEl = document.getElementById('quick-menu-products-title');
      const listEl = document.getElementById('quick-menu-product-list');
      if (prodModal && listEl) {
        if (titleEl) titleEl.textContent = 'PRODUK — HADIAH';
        listEl.innerHTML = hadiahList.length
          ? hadiahList.map(p => `
              <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
                <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
                <span class="quick-menu-item-meta">PLU: ${p.plu} • Stok: ${p.stock}</span>
              </button>
            `).join('')
          : `<div class="muted">Belum ada produk hadiah di Data Master.</div>`;
        prodModal.classList.remove('hidden');
      }
      break;
    }
    case 'racikan': {
      const topingList = DB.getProducts().filter(p => p.type === 'toping');
      const prodModal = document.getElementById('quick-menu-products-modal');
      const titleEl = document.getElementById('quick-menu-products-title');
      const listEl = document.getElementById('quick-menu-product-list');
      if (prodModal && listEl) {
        if (titleEl) titleEl.textContent = 'PRODUK — TOPING';
        listEl.innerHTML = topingList.length
          ? topingList.map(p => `
              <button type="button" class="quick-menu-item-btn" onclick="pickQuickMenuProduct('${p.id}')">
                <span class="quick-menu-item-name">${String(p.name || '').toUpperCase()}</span>
                <span class="quick-menu-item-meta">PLU: ${p.plu} • ${formatRupiah(p.price)}</span>
              </button>
            `).join('')
          : `<div class="muted">Belum ada produk kategori Toping di Data Master.</div>`;
        prodModal.classList.remove('hidden');
      }
      break;
    }
    case 'tambahnama':
      openAddNameModal();
      break;
    case 'cekonline':
      openMasterSavedModal(navigator.onLine ? 'ONLINE' : 'OFFLINE', 'CEK ONLINE', true);
      break;
    case 'komposisi':
      applyMasterView('paket');
      backToDashboardFromPos();
      switchTab('tab-master', document.querySelector('.tab-btn[data-tab="tab-master"]'));
      break;
    default:
      break;
  }
}

function setPosActiveField(fieldName, rowIndex = null) {
  if (typeof rowIndex === 'number' && rowIndex >= 0 && rowIndex < posCart.length) {
    posSelectedIndex = rowIndex;
  }
  const isSelectedHeader = Boolean(posCart[posSelectedIndex]?.isNameHeader);
  posActiveField = ['plu', 'qty', 'member', 'cash'].includes(fieldName) ? fieldName : 'plu';
  if (posActiveField === 'qty' && !isSelectedHeader && posCart[posSelectedIndex]) {
    posQtyDraft = String(Number(posCart[posSelectedIndex].qty) || 1);
  } else {
    if (posActiveField === 'qty' && isSelectedHeader) posActiveField = 'plu';
    posQtyDraft = '';
  }

  const pluEl = document.getElementById('pos-plu-live-code');
  const memberEl = document.getElementById('pos-member-id');
  if (pluEl) {
    pluEl.style.fontWeight = posActiveField === 'plu' ? '800' : '400';
  }
  if (memberEl) {
    memberEl.style.outline = posActiveField === 'member' ? '1.5px solid #d9231e' : 'none';
  }
  renderPosCart();
}

function applyPosQtyDraft(commit = false) {
  if (!posCart.length || !posCart[posSelectedIndex] || posCart[posSelectedIndex].isNameHeader) return;
  const target = posCart[posSelectedIndex];
  const rawNum = Number(posQtyDraft);
  if (posQtyDraft === '' || Number.isNaN(rawNum)) {
    if (commit) {
      posQtyDraft = '';
      posActiveField = 'plu';
      renderPosCart();
    }
    return;
  }

  const nextQty = Math.floor(rawNum);
  if (nextQty <= 0) {
    if (commit) {
      posQtyDraft = '';
      posActiveField = 'plu';
      renderPosCart();
    }
    return;
  }

  const prod = DB.getProducts().find(p => p.id === target.id);
  const maxStock = prod ? Number(prod.stock) || 0 : nextQty;
  if (nextQty > maxStock) {
    openMasterSavedModal(`Maksimal stok tersedia: ${maxStock}`);
    posQtyDraft = String(target.qty);
    renderPosCart();
    return;
  }

  target.qty = nextQty;
  if (commit) {
    posQtyDraft = '';
    posActiveField = 'plu';
  }
  renderPosCart();
}

function inputPosNumpad(value) {
  const strVal = String(value);
  if (posActiveField === 'member') {
    const memberEl = document.getElementById('pos-member-id');
    const nameEl = document.getElementById('pos-member-name');
    if (!memberEl) return;
    if (memberEl.value.length + strVal.length > 16) return;
    memberEl.value += strVal;
    if (nameEl && memberEl.value.trim()) {
      nameEl.value = `Member #${memberEl.value.trim()}`;
    }
    return;
  }

  if (posActiveField === 'qty' && posCart[posSelectedIndex] && !posCart[posSelectedIndex].isNameHeader) {
    if (strVal === '+') return;
    const base = posQtyDraft === '0' ? '' : posQtyDraft;
    const nextStr = base + strVal;
    if (nextStr.length > 6) return;
    posQtyDraft = nextStr;
    applyPosQtyDraft(false);
    return;
  }

  const pluCodeEl = document.getElementById('pos-plu-live-code');
  if (!pluCodeEl) return;
  const current = pluCodeEl.textContent || '';
  if (current.length + strVal.length > 16) return;
  pluCodeEl.textContent = current + strVal;
  renderPosCart();
}

function backspacePosNumpad() {
  if (posActiveField === 'member') {
    const memberEl = document.getElementById('pos-member-id');
    const nameEl = document.getElementById('pos-member-name');
    if (!memberEl) return;
    memberEl.value = memberEl.value.slice(0, -1);
    if (nameEl) nameEl.value = memberEl.value ? `Member #${memberEl.value}` : '';
    return;
  }

  if (posActiveField === 'qty' && posCart[posSelectedIndex] && !posCart[posSelectedIndex].isNameHeader) {
    posQtyDraft = String(posQtyDraft || '').slice(0, -1);
    if (posQtyDraft === '') {
      posCart[posSelectedIndex].qty = 0;
      renderPosCart();
    } else {
      applyPosQtyDraft(false);
    }
    return;
  }

  const pluCodeEl = document.getElementById('pos-plu-live-code');
  if (pluCodeEl) {
    pluCodeEl.textContent = (pluCodeEl.textContent || '').slice(0, -1);
    renderPosCart();
  }
}

function clearPosNumpad() {
  if (posActiveField === 'member') {
    const memberEl = document.getElementById('pos-member-id');
    const nameEl = document.getElementById('pos-member-name');
    if (!memberEl) return;
    memberEl.value = '';
    if (nameEl) nameEl.value = '';
    return;
  }

  if (posActiveField === 'qty' && posCart[posSelectedIndex] && !posCart[posSelectedIndex].isNameHeader) {
    posQtyDraft = '';
    posCart[posSelectedIndex].qty = 0;
    renderPosCart();
    return;
  }

  const pluCodeEl = document.getElementById('pos-plu-live-code');
  if (pluCodeEl) pluCodeEl.textContent = '';
  renderPosCart();
}

function enterPosNumpad() {
  if (posActiveField === 'member') {
    setPosActiveField('plu');
    return;
  }

  if (posActiveField === 'qty' && posCart[posSelectedIndex] && !posCart[posSelectedIndex].isNameHeader) {
    applyPosQtyDraft(true);
    return;
  }

  const pluCodeEl = document.getElementById('pos-plu-live-code');
  const code = (pluCodeEl?.textContent || '').trim().toLowerCase();
  if (!code) {
    if (getProductCartItems().length) openPaymentScreen();
    return;
  }

  const products = DB.getProducts().filter(p => ['produk', 'paket', 'toping', 'sosis'].includes(p.type));
  const match = products.find(p => String(p.plu || '').trim().toLowerCase() === code)
    || products.find(p => String(p.plu || '').trim().toLowerCase().includes(code));

  if (match) {
    addToPosCartByProduct(match);
    if (pluCodeEl) pluCodeEl.textContent = '';
    renderPosCart();
  } else {
    openMasterSavedModal(`PLU "${code}" tidak ditemukan.`);
  }
}

function openFullPosScreen() {
  if (!enforceInternetOrBlock('masuk ke tab Kasir')) return;
  document.getElementById('view-login')?.classList.remove('active');
  document.getElementById('view-app')?.classList.remove('active');
  document.getElementById('view-payment')?.classList.remove('active');
  document.getElementById('view-pos')?.classList.add('active');
  setPosActiveField('plu');
  syncPosLogOffButtonLabel();
  renderPosWorkspace();
}

function backToDashboardFromPos() {
  document.getElementById('view-pos')?.classList.remove('active');
  document.getElementById('view-payment')?.classList.remove('active');
  document.getElementById('view-app')?.classList.add('active');
  const session = DB.getSession();
  updateTopKpiCards(session ? session.user : null);
  renderMasterTables();
  renderLaporanContent();
}

function renderPosWorkspace() {
  loadMemberCardImage();
  syncPosLogOffButtonLabel();
  const session = DB.getSession();
  const cashierEl = document.getElementById('pos-cashier-name');
  const fakturEl = document.getElementById('pos-faktur-no');
  const headerShiftEl = document.getElementById('pos-header-shift-info');
  const txCount = DB.getTransactions().length + 1;
  const shiftCode = (session && session.shift ? session.shift[0] : 'P').toUpperCase();

  if (cashierEl && session && session.user) {
    cashierEl.textContent = session.user.name.toUpperCase();
  }
  if (fakturEl) {
    fakturEl.textContent = `301-${String(88658 + txCount)}POS-${shiftCode}`;
  }
  if (headerShiftEl) {
    headerShiftEl.textContent = getActiveStoreHeaderName();
  }

  renderPosCart();
}

function addToPosCartByProduct(prod) {
  if (!prod) return;
  const currentStock = Number(prod.stock) || 0;
  if (currentStock <= 0) {
    openMasterSavedModal(`Stok "${prod.name}" habis!`);
    return;
  }

  const scopeKey = activeCustomerLabel || '';
  const existingIdx = posCart.findIndex(item => !item.isNameHeader && item.id === prod.id && (item.customerName || '') === scopeKey);
  if (existingIdx !== -1) {
    const existing = posCart[existingIdx];
    if (existing.qty + 1 > currentStock) {
      openMasterSavedModal(`Jumlah melebihi stok tersedia (${currentStock} ${prod.unit}).`);
      return;
    }
    existing.qty += 1;
    posSelectedIndex = existingIdx;
  } else {
    posCart.push({
      id: prod.id,
      plu: prod.plu,
      name: prod.name,
      price: Number(prod.price) || 0,
      qty: 1,
      unit: prod.unit || 'Pcs',
      customerName: scopeKey
    });
    posSelectedIndex = posCart.length - 1;
  }

  posQtyDraft = '';
  renderPosCart();
}

function movePosSelectedRow(delta) {
  if (!posCart.length) return;
  posSelectedIndex = Math.max(0, Math.min(posCart.length - 1, posSelectedIndex + delta));
  if (posActiveField === 'qty' && posCart[posSelectedIndex] && !posCart[posSelectedIndex].isNameHeader) {
    posQtyDraft = String(Number(posCart[posSelectedIndex]?.qty) || 1);
  } else if (posActiveField === 'qty') {
    posActiveField = 'plu';
    posQtyDraft = '';
  }
  renderPosCart();
}

function changePosSelectedQty(delta) {
  if (!posCart.length || !posCart[posSelectedIndex] || posCart[posSelectedIndex].isNameHeader) return;
  const target = posCart[posSelectedIndex];
  const prod = DB.getProducts().find(p => p.id === target.id);
  const maxStock = prod ? Number(prod.stock) || 0 : target.qty;
  const nextQty = target.qty + delta;

  if (nextQty <= 0) {
    posCart.splice(posSelectedIndex, 1);
    posSelectedIndex = Math.max(0, Math.min(posCart.length - 1, posSelectedIndex));
  } else if (nextQty > maxStock) {
    openMasterSavedModal(`Maksimal stok tersedia: ${maxStock}`);
    return;
  } else {
    target.qty = nextQty;
  }
  posQtyDraft = '';
  renderPosCart();
}

function clearPosCart() {
  posCart = [];
  activeCustomerLabel = '';
  posSelectedIndex = 0;
  posQtyDraft = '';
  renderPosCart();
}

function getPosTotals() {
  const subtotal = getProductCartItems().reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0);
  const settings = DB.getSettings();
  const taxPercent = Number(settings.taxPercent) || 0;
  const tax = Math.round((subtotal * taxPercent) / 100);
  const total = subtotal + tax;
  return { subtotal, taxPercent, tax, total };
}

function renderPromoAndHadiahSummary() {
  const detailBarEl = document.getElementById('pos-promo-hadiah-detail');
  const promoBoxEl = document.getElementById('pos-promo-summary');
  const { taxPercent, tax } = getPosTotals();

  const hadiahItems = DB.getProducts().filter(p => p.type === 'hadiah' && (Number(p.stock) || 0) > 0);
  const activePromoEntries = getActivePromoEntries();

  const promoText = activePromoEntries.length
    ? activePromoEntries.join(', ')
    : (taxPercent > 0 ? `PB1 ${taxPercent}% (${formatRupiah(tax)})` : 'Tidak ada promo');

  const hadiahText = hadiahItems.length
    ? hadiahItems.map(h => `${h.name} [Stok:${h.stock}]`).join(', ')
    : 'Tidak ada hadiah';

  if (detailBarEl) {
    detailBarEl.textContent = `Promo: ${promoText} | Hadiah: ${hadiahText}`;
  }
  if (promoBoxEl) {
    promoBoxEl.textContent = promoText;
  }
}

function renderPosCart() {
  const tbody = document.getElementById('pos-cart-tbody');
  const grandTotalEl = document.getElementById('pos-grand-total-display');
  const detailEl = document.getElementById('pos-selected-detail');
  const livePluText = (document.getElementById('pos-plu-live-code')?.textContent || '').trim();

  if (tbody) {
    if (!posCart.length) {
      if (livePluText) {
        tbody.innerHTML = `
          <tr class="selected-row">
            <td>1</td>
            <td class="pos-cell-editable pos-cell-active" onclick="setPosActiveField('plu')">${formatShortCartPlu(livePluText)}</td>
            <td class="muted">Scan / ketik PLU lalu Enter</td>
            <td class="pos-cell-editable" onclick="setPosActiveField('qty')">1</td>
            <td>0</td>
            <td>0</td>
          </tr>
        `;
      } else {
        tbody.innerHTML = '';
      }
    } else {
      let itemNo = 0;
      tbody.innerHTML = posCart
        .map((item, i) => {
          const isSelected = i === posSelectedIndex;
          if (item.isNameHeader) {
            const cust = cleanCustomerLabel(item.customerName || item.name);
            return `
              <tr class="pos-cart-name-divider ${isSelected ? 'selected-row' : ''}" onclick="if(posSelectedIndex!==${i}){posSelectedIndex=${i}; posQtyDraft=''; posActiveField='plu'; renderPosCart();}">
                <td colspan="6">PEMESAN: ${cust}</td>
              </tr>
            `;
          }
          itemNo += 1;
          const isPluColActive = isSelected && posActiveField === 'plu' && livePluText.length > 0;
          const isQtyColActive = isSelected && posActiveField === 'qty';
          const displayPlu = isPluColActive ? formatShortCartPlu(livePluText) : formatShortCartPlu(item.plu);
          const displayQty = isQtyColActive ? posQtyDraft : item.qty;
          const effectiveQty = isQtyColActive ? (Number(posQtyDraft) || 0) : (Number(item.qty) || 0);
          const lineTotal = (Number(item.price) || 0) * effectiveQty;

          return `
            <tr class="${isSelected ? 'selected-row' : ''}" onclick="if(posSelectedIndex!==${i}){posSelectedIndex=${i}; posQtyDraft=''; renderPosCart();}">
              <td>${itemNo}</td>
              <td class="pos-cell-editable ${isPluColActive ? 'pos-cell-active' : ''}" onclick="event.stopPropagation(); setPosActiveField('plu', ${i})">${displayPlu}</td>
              <td>${item.name}</td>
              <td class="pos-cell-editable ${isQtyColActive ? 'pos-cell-active' : ''}" onclick="event.stopPropagation(); setPosActiveField('qty', ${i})">${displayQty}</td>
              <td>${formatAngka(item.price)}</td>
              <td>${formatAngka(lineTotal)}</td>
            </tr>
          `;
        })
        .join('');
    }
  }

  const { total } = getPosTotals();
  if (grandTotalEl) grandTotalEl.textContent = formatAngka(total);

  if (detailEl) {
    const sel = posCart[posSelectedIndex];
    if (sel && sel.isNameHeader) {
      detailEl.textContent = `Pemisah pesanan: ${cleanCustomerLabel(sel.customerName || sel.name)}. Scan/ketik PLU untuk pesanan orang ini.`;
    } else if (posActiveField === 'qty' && sel) {
      detailEl.textContent = `Edit JUMLAH [${sel.plu}] ${sel.name}: ketik angka via numpad lalu Enter.`;
    } else if (sel) {
      const prod = DB.getProducts().find(p => p.id === sel.id);
      const stokInfo = prod ? `Stok: ${prod.stock} ${prod.unit}` : '';
      detailEl.textContent = `[${sel.plu}] ${sel.name} — ${formatRupiah(sel.price)} (${stokInfo})`;
    } else {
      detailEl.textContent = 'Pilih atau scan PLU untuk melihat detail barang & racikan.';
    }
  }

  renderPromoAndHadiahSummary();
}

async function handleRefreshAllData() {
  if (!enforceInternetOrBlock('refresh data')) return;
  await DB.syncFromServer();
  const session = DB.getSession();
  updateTopKpiCards(session ? session.user : null);
  updateHomeGreeting(session ? session.user : null);
  renderPosWorkspace();
  renderMasterTables();
  renderLaporanContent();
  loadSettingsForm();
  if (session && session.user && isAdminOrOwnerUser(session.user)) {
    renderUserList();
    renderAttendanceFormAndList();
  }
  openMasterSavedModal('Semua data produk, karyawan, dan laporan berhasil di-refresh!');
}

function loadSettingsForm() {
  const settings = DB.getSettings();
  const nameEl = document.getElementById('set-store-name');
  const phoneEl = document.getElementById('set-store-phone');
  const addrEl = document.getElementById('set-store-address');
  const npwpEl = document.getElementById('set-store-npwp');
  const taxEl = document.getElementById('set-tax-percent');
  const footerEl = document.getElementById('set-receipt-footer');

  if (nameEl) nameEl.value = settings.storeName || '';
  if (phoneEl) phoneEl.value = settings.storePhone || '';
  if (addrEl) addrEl.value = settings.storeAddress || '';
  if (npwpEl) npwpEl.value = settings.storeNpwp || '';
  if (taxEl) taxEl.value = settings.taxPercent != null ? settings.taxPercent : 0;
  if (footerEl) footerEl.value = settings.receiptFooter || '';
}

function handleSaveSettings(event) {
  event.preventDefault();
  const storeName = document.getElementById('set-store-name').value.trim();
  const storePhone = document.getElementById('set-store-phone').value.trim();
  const storeAddress = document.getElementById('set-store-address').value.trim();
  const storeNpwp = document.getElementById('set-store-npwp')?.value.trim() || '';
  const taxPercent = Number(document.getElementById('set-tax-percent').value) || 0;
  const receiptFooter = document.getElementById('set-receipt-footer').value.trim();

  DB.saveSettings({ storeName, storePhone, storeAddress, storeNpwp, taxPercent, receiptFooter });
  renderPosWorkspace();
  renderPaymentScreen();
  renderMasterTables();
  openMasterSavedModal('Pengaturan toko berhasil disimpan!');
}

function selectLaporanSubView(viewKey, event) {
  if (event) event.stopPropagation();
  applyLaporanView(viewKey);
  const lapBtn = document.querySelector('.tab-btn[data-tab="tab-laporan"]');
  switchTab('tab-laporan', lapBtn || null);
}

function applyLaporanView(viewKey) {
  currentLaporanView = LAPORAN_VIEW_META[viewKey] ? viewKey : 'tahunan';
  const meta = LAPORAN_VIEW_META[currentLaporanView];

  const titleEl = document.getElementById('laporan-panel-title');
  const badgeEl = document.getElementById('laporan-panel-badge');
  const descEl = document.getElementById('laporan-panel-desc');

  if (titleEl) titleEl.textContent = meta.title;
  if (badgeEl) badgeEl.textContent = meta.badge;
  if (descEl) descEl.textContent = meta.desc;

  document.querySelectorAll('.laporan-subview').forEach(el => el.classList.add('hidden'));
  const activeSub = document.getElementById(meta.subviewId);
  if (activeSub) activeSub.classList.remove('hidden');

  document.querySelectorAll('.laporan-sub-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.laporanView === currentLaporanView);
  });

  const targetKeyInput = document.getElementById('laporan-print-target-key');
  const targetTextEl = document.getElementById('laporan-print-target-text');
  if (targetKeyInput) targetKeyInput.value = 'ALL';
  if (targetTextEl) targetTextEl.textContent = 'Semua Periode / Shift';

  renderLaporanContent();
}

function getLaporanPeriodKey(txDateStr) {
  const rawDate = String(txDateStr || new Date().toLocaleDateString('id-ID'));
  const parts = rawDate.split(',')[0].trim().split('/');
  if (parts.length >= 3) {
    const dd = parts[0].padStart(2, '0');
    const mm = parts[1].padStart(2, '0');
    const yyyy = parts[2].slice(0, 4);
    if (currentLaporanView === 'tahunan') return `Tahun ${yyyy}`;
    if (currentLaporanView === 'bulanan') return `${mm}/${yyyy}`;
    return `${dd}/${mm}/${yyyy}`;
  }
  return rawDate;
}

function getFilteredTransactionsForLaporan(selectedKey) {
  const transactions = DB.getTransactions();
  if (!selectedKey || selectedKey === 'ALL') return transactions;

  if (currentLaporanView === 'pershif') {
    const shName = selectedKey.replace(/^Shift\s+/i, '').trim();
    return transactions.filter(tx => (tx.shift || 'Pagi').toLowerCase() === shName.toLowerCase());
  }

  return transactions.filter(tx => getLaporanPeriodKey(tx.date) === selectedKey);
}

function getFilteredVoidsForLaporan(selectedKey) {
  const voids = DB.getVoids();
  if (!selectedKey || selectedKey === 'ALL') return voids;

  if (currentLaporanView === 'pershif') {
    const shName = selectedKey.replace(/^Shift\s+/i, '').trim();
    return voids.filter(v => (v.shift || 'Pagi').toLowerCase() === shName.toLowerCase());
  }

  return voids.filter(v => getLaporanPeriodKey(v.date) === selectedKey);
}

function openLaporanPrintPickerModal() {
  const modal = document.getElementById('laporan-print-picker-modal');
  const listEl = document.getElementById('laporan-print-picker-list');
  if (!modal || !listEl) return;

  const transactions = DB.getTransactions();
  const currentKey = document.getElementById('laporan-print-target-key')?.value || 'ALL';

  let options = [{ key: 'ALL', label: 'Semua Periode / Shift' }];
  if (currentLaporanView === 'pershif') {
    ['Pagi', 'Siang', 'Malam'].forEach(sh => {
      options.push({ key: `Shift ${sh}`, label: `Shift ${sh}` });
    });
  } else {
    const seen = new Set();
    transactions.forEach(tx => {
      const k = getLaporanPeriodKey(tx.date);
      if (!seen.has(k)) {
        seen.add(k);
        options.push({ key: k, label: k });
      }
    });
  }

  listEl.innerHTML = options
    .map(opt => `
      <button type="button"
              class="shift-option-btn ${opt.key === currentKey ? 'active' : ''}"
              onclick="selectLaporanPrintTarget('${opt.key.replace(/'/g, "\\'")}', '${opt.label.replace(/'/g, "\\'")}')">
        ${opt.label}
      </button>
    `)
    .join('');

  modal.classList.remove('hidden');
}

function closeLaporanPrintPickerModal() {
  document.getElementById('laporan-print-picker-modal')?.classList.add('hidden');
}

function closeLaporanPrintPickerModalOnBackdrop(event) {
  if (event.target && event.target.id === 'laporan-print-picker-modal') {
    closeLaporanPrintPickerModal();
  }
}

function selectLaporanPrintTarget(key, label) {
  const keyInput = document.getElementById('laporan-print-target-key');
  const textEl = document.getElementById('laporan-print-target-text');
  if (keyInput) keyInput.value = key;
  if (textEl) textEl.textContent = label;
  closeLaporanPrintPickerModal();
  renderLaporanContent();
}

function renderLaporanFakturTigaRangkap(rowsData, reportTitle, selectedKey = 'ALL') {
  const session = DB.getSession();
  const petugas = session && session.user ? `${session.user.name} (${getJabatanLabelByRole(session.user.role)})` : '-';
  const shift = session && session.shift ? session.shift : '-';
  const nowStr = new Date().toLocaleString('id-ID');
  const filterLabel = selectedKey && selectedKey !== 'ALL' ? selectedKey : 'Semua';
  const metaText = `${getActiveStoreHeaderName()} | ${filterLabel} | ${nowStr} | Shift: ${shift} | Petugas: ${petugas}`;

  const matchedTxs = getFilteredTransactionsForLaporan(selectedKey);
  const matchedVoids = getFilteredVoidsForLaporan(selectedKey);

  const soldMap = new Map();
  matchedTxs.forEach(tx => {
    (tx.items || []).forEach(it => {
      if (it.isNameHeader) return;
      const itemKey = String(it.plu || it.id || it.name || '').toUpperCase();
      const qty = Number(it.qty) || 0;
      const sub = (Number(it.price) || 0) * qty;
      const cur = soldMap.get(itemKey) || { name: String(it.name || itemKey).toUpperCase(), qty: 0, total: 0 };
      cur.qty += qty;
      cur.total += sub;
      soldMap.set(itemKey, cur);
    });
  });

  const soldHtml = soldMap.size
    ? Array.from(soldMap.values()).map(s => `
        <div class="faktur-item-row">
          <span>${s.name} (${s.qty}x)</span>
          <strong>${formatRupiah(s.total)}</strong>
        </div>
      `).join('')
    : `<div class="muted">Tidak ada produk terjual.</div>`;

  const voidHtml = matchedVoids.length
    ? matchedVoids.map(v => `
        <div class="faktur-item-row">
          <span>${String(v.reason || v.trxRef || 'VOID').toUpperCase()}</span>
          <strong>${formatRupiah(v.amount)}</strong>
        </div>
      `).join('')
    : `<div class="muted">Tidak ada produk di-void.</div>`;

  const rekapHtml = Array.isArray(rowsData) && rowsData.length
    ? rowsData.map(r => `
        <div class="faktur-item-row">
          <span>${r.label} (${r.count} trx)</span>
          <strong>${formatRupiah(r.total)}</strong>
        </div>
      `).join('')
    : `<div class="muted">Belum ada data rekap.</div>`;

  const fullBodyHtml = `
    ${rekapHtml}
    <div class="faktur-detail-section-title">PRODUK TERJUAL:</div>
    ${soldHtml}
    <div class="faktur-detail-section-title">PRODUK DI-VOID:</div>
    ${voidHtml}
  `;

  [1, 2, 3].forEach(no => {
    const titleEl = document.getElementById(`lap-faktur-title-${no}`);
    const metaEl = document.getElementById(`lap-faktur-meta-${no}`);
    const rowsEl = document.getElementById(`lap-faktur-rows-${no}`);
    if (titleEl) titleEl.textContent = `FAKTUR ${reportTitle || 'LAPORAN'}`;
    if (metaEl) metaEl.textContent = metaText;
    if (rowsEl) rowsEl.innerHTML = fullBodyHtml;
  });
}

function renderLaporanContent() {
  const transactions = DB.getTransactions();
  const totalSalesAll = transactions.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);

  const summaryBox = document.getElementById('laporan-summary-box');
  if (summaryBox) {
    summaryBox.innerHTML = `Total Omzet: <strong>${formatRupiah(totalSalesAll)}</strong> | Total Transaksi: <strong>${transactions.length}</strong>`;
  }

  let rekapRows = [];
  const tbodyRekap = document.getElementById('tbody-laporan-rekap');
  if (tbodyRekap) {
    if (currentLaporanView === 'pershif') {
      const shifts = ['Pagi', 'Siang', 'Malam'];
      rekapRows = shifts.map(sh => {
        const listSh = transactions.filter(tx => (tx.shift || 'Pagi') === sh);
        const sumSh = listSh.reduce((acc, item) => acc + (Number(item.total) || 0), 0);
        return { label: `Shift ${sh}`, count: listSh.length, total: sumSh };
      });
      tbodyRekap.innerHTML = rekapRows.map(r => `
        <tr>
          <td><strong>${r.label}</strong></td>
          <td>${r.count}</td>
          <td>${formatRupiah(r.total)}</td>
        </tr>
      `).join('');
    } else if (['tahunan', 'bulanan', 'harian'].includes(currentLaporanView)) {
      const grouped = {};
      transactions.forEach(tx => {
        const key = getLaporanPeriodKey(tx.date);
        if (!grouped[key]) grouped[key] = { count: 0, total: 0 };
        grouped[key].count += 1;
        grouped[key].total += Number(tx.total) || 0;
      });

      rekapRows = Object.keys(grouped).map(k => ({
        label: k,
        count: grouped[k].count,
        total: grouped[k].total
      }));

      tbodyRekap.innerHTML = rekapRows.length
        ? rekapRows.map(r => `
            <tr>
              <td><strong>${r.label}</strong></td>
              <td>${r.count}</td>
              <td>${formatRupiah(r.total)}</td>
            </tr>
          `).join('')
        : `<tr><td colspan="3" class="muted">Belum ada data transaksi tercatat.</td></tr>`;
    }
  }

  const selectedPrintKey = document.getElementById('laporan-print-target-key')?.value || 'ALL';
  const rowsForPrint = selectedPrintKey && selectedPrintKey !== 'ALL'
    ? rekapRows.filter(r => r.label === selectedPrintKey)
    : rekapRows;

  const activeReportMeta = LAPORAN_VIEW_META[currentLaporanView] || LAPORAN_VIEW_META.tahunan;
  renderLaporanFakturTigaRangkap(rowsForPrint, activeReportMeta.title, selectedPrintKey);

  const closings = DB.getClosings();
  const lastF11 = closings.find(c => String(c.note || '').toLowerCase().includes('clerek f11'));

  const clerekLive = document.getElementById('clerek-live-summary');
  if (clerekLive) {
    if (hasTriggeredClerekF11 && lastF11) {
      clerekLive.innerHTML = `Shift: <strong>${lastF11.shift}</strong> | Kasir: <strong>${lastF11.petugas}</strong> | Omzet Shift: <strong>${formatRupiah(lastF11.shiftSales)}</strong> (${lastF11.txCount || 0} trx • ${lastF11.closedAt})`;
    } else {
      clerekLive.innerHTML = '';
    }
  }

  renderClerekThermalSlip();

  const clerekList = document.getElementById('clerek-history-list');
  if (clerekList) {
    clerekList.innerHTML = closings.length
      ? closings.slice(0, 15).map(c => `
          <li>
            <div>
              <strong>Shift ${c.shift}</strong> <span class="badge">${formatRupiah(c.cashActual)}</span><br>
              <small class="muted">Petugas: ${c.petugas} | Omzet: ${formatRupiah(c.shiftSales)} | ${c.closedAt}</small>
              ${c.note ? `<br><small class="muted">Ket: ${c.note}</small>` : ''}
            </div>
          </li>
        `).join('')
      : `<li class="muted">Belum ada riwayat penutupan / clerek.</li>`;
  }

  const voidList = document.getElementById('void-history-list');
  if (voidList) {
    const voids = DB.getVoids();
    voidList.innerHTML = voids.length
      ? voids.slice(0, 15).map(v => `
          <li>
            <div>
              <strong>Ref: ${v.trxRef}</strong> <span class="badge">${formatRupiah(v.amount)}</span><br>
              <small class="muted">Alasan: ${v.reason} | Shift: ${v.shift} | ${v.date}</small>
            </div>
          </li>
        `).join('')
      : `<li class="muted">Belum ada riwayat void / retur.</li>`;
  }
}

function onClerekCashierIdInput() {
  const idInput = document.getElementById('clerek-cashier-id');
  const nameInput = document.getElementById('clerek-cashier-name');
  if (!idInput || !nameInput) return;

  const rawId = idInput.value.trim();
  if (!rawId) {
    nameInput.value = '';
    renderClerekThermalSlip();
    return;
  }

  const matched = findUserById(rawId);
  nameInput.value = matched ? matched.name : 'ID tidak ditemukan';
  renderClerekThermalSlip();
}

function getClerekCashierSalesTotal() {
  const session = DB.getSession();
  const activeShift = session?.shift || getShiftByCurrentTime();
  const rawCashierId = (document.getElementById('clerek-cashier-id')?.value || '').trim();
  const matchedUser = rawCashierId ? findUserById(rawCashierId) : null;
  const targetName = matchedUser?.name || session?.user?.name || '';
  const todayStr = new Date().toLocaleDateString('id-ID');

  const txs = DB.getTransactions();
  const openShiftTxs = txs.filter(tx => {
    const isToday = tx && tx.date ? String(tx.date).includes(todayStr) : true;
    return isToday && (tx.shift || 'Pagi') === activeShift && !tx.closedByClerek;
  });

  const listToUse = targetName
    ? openShiftTxs.filter(tx => String(tx.petugas || '').toLowerCase() === String(targetName).toLowerCase())
    : openShiftTxs;

  const totalSales = listToUse.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);

  const soldMap = new Map();
  listToUse.forEach(tx => {
    (tx.items || []).forEach(it => {
      if (it.isNameHeader) return;
      const k = String(it.plu || it.id || it.name || '').toUpperCase();
      const q = Number(it.qty) || 0;
      const sub = (Number(it.price) || 0) * q;
      const cur = soldMap.get(k) || { name: String(it.name || k).toUpperCase(), qty: 0, total: 0 };
      cur.qty += q;
      cur.total += sub;
      soldMap.set(k, cur);
    });
  });

  return {
    activeShift,
    cashierName: targetName || 'Petugas',
    totalSales,
    soldItems: Array.from(soldMap.values())
  };
}

function updateClerekPreviewBox() {
  const { totalSales } = getClerekCashierSalesTotal();
  const uangKas = Number(document.getElementById('clerek-cash-actual')?.value) || 0;
  const diff = uangKas - totalSales;

  const previewEl = document.getElementById('clerek-calc-preview');
  if (previewEl) {
    previewEl.innerHTML = `Total : <strong>${formatRupiah(totalSales)}</strong> | Uang : <strong>${formatRupiah(uangKas)}</strong> | Plus/Minus : <strong>${formatRupiahSigned(diff)}</strong>`;
  }
  renderClerekThermalSlip();
}

function renderClerekThermalSlip() {
  const { activeShift, cashierName, totalSales, soldItems } = getClerekCashierSalesTotal();
  const uangKas = Number(document.getElementById('clerek-cash-actual')?.value) || 0;
  const diff = uangKas - totalSales;

  const storeEl = document.getElementById('clerek-slip-store');
  const metaEl = document.getElementById('clerek-slip-meta');
  const itemsEl = document.getElementById('clerek-slip-items');
  const totalEl = document.getElementById('clerek-slip-total');
  const uangEl = document.getElementById('clerek-slip-uang');
  const diffEl = document.getElementById('clerek-slip-diff');

  if (storeEl) storeEl.textContent = getActiveStoreHeaderName();
  if (metaEl) metaEl.textContent = `Shift: ${activeShift} • Kasir: ${cashierName}`;

  if (itemsEl) {
    itemsEl.innerHTML = soldItems.length
      ? soldItems.map(item => `
          <div class="thermal-58mm-line">
            <span>${item.name} (${item.qty}x)</span>
            <strong>${formatRupiah(item.total)}</strong>
          </div>
        `).join('')
      : `<div class="muted" style="text-align:center;">Belum ada barang terjual.</div>`;
  }

  if (totalEl) totalEl.textContent = formatRupiah(totalSales);
  if (uangEl) uangEl.textContent = formatRupiah(uangKas);
  if (diffEl) diffEl.textContent = formatRupiahSigned(diff);
}

function handleSubmitClerekDraft() {
  updateClerekPreviewBox();
  const { cashierName, totalSales } = getClerekCashierSalesTotal();
  const uangKas = Number(document.getElementById('clerek-cash-actual')?.value) || 0;
  const diff = uangKas - totalSales;
  openMasterSavedModal(
    `Kasir: ${cashierName} | Total: ${formatRupiah(totalSales)} | Uang: ${formatRupiah(uangKas)} | Plus/Minus: ${formatRupiahSigned(diff)}`,
    'SUBMIT CLEREK'
  );
}

function handleSaveAndPrintClosing(event) {
  event.preventDefault();
  const cashActual = Number(document.getElementById('clerek-cash-actual')?.value) || 0;
  const note = (document.getElementById('clerek-note')?.value || '').trim();
  const { activeShift, cashierName, totalSales, soldItems } = getClerekCashierSalesTotal();
  const diff = cashActual - totalSales;

  DB.addClosing({
    shift: activeShift,
    petugas: cashierName,
    txCount: DB.getTransactions().length,
    shiftSales: totalSales,
    cashActual,
    diff,
    note: note || `Plus/Minus: ${formatRupiahSigned(diff)}`
  });

  const clerekRawText = buildClerekThermalText({
    activeShift,
    cashierName,
    totalSales,
    uangKas: cashActual,
    diff,
    soldItems,
    note
  });

  const nextShift = getNextShiftName(activeShift);
  const currentSession = DB.getSession();
  if (currentSession && currentSession.user) {
    DB.setSession(currentSession.user, nextShift);
  }
  const activeShiftLabelEl = document.getElementById('active-shift-label');
  if (activeShiftLabelEl) activeShiftLabelEl.textContent = nextShift;
  const loginShiftEl = document.getElementById('login-shift');
  const loginShiftTextEl = document.getElementById('login-shift-text');
  if (loginShiftEl) loginShiftEl.value = nextShift;
  if (loginShiftTextEl) loginShiftTextEl.textContent = nextShift;

  const cashActualEl = document.getElementById('clerek-cash-actual');
  const noteEl = document.getElementById('clerek-note');
  if (cashActualEl) cashActualEl.value = '0';
  if (noteEl) noteEl.value = '';

  renderClerekThermalSlip();
  renderLaporanContent();
  renderPosWorkspace();

  openMasterSavedModal(`Clerek ${activeShift} tersimpan & dikirim ke cetak. Shift berganti ke ${nextShift}.`, 'CLEREK');
  dispatchBluetoothOrPrint(clerekRawText);
}

function handleSaveVoidReturn(event) {
  event.preventDefault();
  const trxRef = document.getElementById('void-trx-ref').value;
  const amount = document.getElementById('void-amount').value;
  const reason = document.getElementById('void-reason').value;
  const session = DB.getSession();
  const activeShift = session && session.shift ? session.shift : 'Pagi';
  const petugas = session && session.user ? session.user.name : 'Petugas';

  DB.addVoidReturn(trxRef, reason, amount, petugas, activeShift);
  document.getElementById('form-void-return').reset();
  openMasterSavedModal('Data Void / Retur berhasil dicatat.');
  renderLaporanContent();
}

function selectKaryawanSubView(viewKey, event) {
  if (event) event.stopPropagation();
  applyKaryawanView(viewKey);
  const karBtn = document.querySelector('.tab-btn[data-tab="tab-karyawan"]');
  switchTab('tab-karyawan', karBtn || null);
}

function applyKaryawanView(viewKey) {
  currentKaryawanView = viewKey === 'absensi' ? 'absensi' : 'data';

  const dataEl = document.getElementById('karyawan-sub-data');
  const absenEl = document.getElementById('karyawan-sub-absensi');
  if (dataEl) dataEl.classList.toggle('hidden', currentKaryawanView !== 'data');
  if (absenEl) absenEl.classList.toggle('hidden', currentKaryawanView !== 'absensi');

  document.querySelectorAll('.karyawan-sub-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.karyawanView === currentKaryawanView);
  });

  if (currentKaryawanView === 'absensi') {
    renderAttendanceFormAndList();
  } else {
    renderUserList();
  }
}

function onAbsenIdInput() {
  const idInput = document.getElementById('absen-id-input');
  const infoInput = document.getElementById('absen-employee-info');
  const hiddenId = document.getElementById('absen-employee-select');
  if (!idInput || !infoInput || !hiddenId) return;

  const rawId = idInput.value.trim();
  if (!rawId) {
    infoInput.value = '';
    hiddenId.value = '';
    return;
  }

  const matched = findUserById(rawId);
  if (matched) {
    infoInput.value = matched.name;
    hiddenId.value = matched.id;
  } else {
    infoInput.value = 'ID tidak ditemukan';
    hiddenId.value = '';
  }
}

function renderAttendanceFormAndList() {
  onAbsenIdInput();

  const listEl = document.getElementById('attendance-list');
  if (listEl) {
    const logs = DB.getAttendanceLogs();
    listEl.innerHTML = logs.length
      ? logs.slice(0, 20).map(item => `
          <li>
            <div>
              <strong>${item.employeeName}</strong> <span class="badge">${item.status}</span><br>
              <small class="muted">ID: ${item.employeeId || '-'} | Shift: ${item.shift} | ${item.date}</small>
              ${item.note ? `<br><small class="muted">Ket: ${item.note}</small>` : ''}
            </div>
          </li>
        `).join('')
      : `<li class="muted">Belum ada data absensi tercatat.</li>`;
  }
}

function handleSaveAttendance(event) {
  event.preventDefault();
  const rawId = (document.getElementById('absen-id-input')?.value || '').trim();
  const matched = findUserById(rawId);
  if (!matched) {
    openMasterSavedModal('ID karyawan tidak ditemukan.');
    return;
  }

  const nowDate = new Date();
  const shift = getShiftByCurrentTime(nowDate);
  const status = document.getElementById('absen-status-select').value;
  const note = document.getElementById('absen-note').value;

  const saved = DB.addAttendance(matched.id, shift, status, note);
  document.getElementById('absen-note').value = '';
  openMasterSavedModal(`Absensi "${saved.status}" (${shift}) untuk ${saved.employeeName} tersimpan.`);
  renderAttendanceFormAndList();
}

function applyTrxMode(modeKey) {
  currentTrxMode = modeKey || 'pos';
  const info = TRX_SUB_MODES.find(m => m.key === currentTrxMode) || TRX_SUB_MODES[0];

  const badgeEl = document.getElementById('trx-mode-badge');
  const descEl = document.getElementById('trx-mode-desc');
  if (badgeEl) badgeEl.textContent = info.badge;
  if (descEl) descEl.textContent = info.desc;

  document.querySelectorAll('.sidebar-sub-btn[data-mode]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.mode === currentTrxMode);
  });
}

function selectTrxModeFromSidebar(modeKey) {
  if (modeKey === 'etrans') {
    launchShopeePayApp();
    return;
  }
  applyTrxMode(modeKey);
  if (modeKey === 'pos') {
    openFullPosScreen();
    return;
  }

  const trxBtn = document.querySelector('.tab-btn[data-tab="tab-transaksi"]');
  switchTab('tab-transaksi', trxBtn || null);
}

function toggleRacikanSubmenu(event) {
  if (event) event.stopPropagation();
  isRacikanSubOpen = !isRacikanSubOpen;
  const nestedEl = document.getElementById('master-racikan-nested');
  if (nestedEl) {
    nestedEl.classList.toggle('hidden', !isRacikanSubOpen);
  }
  applyMasterView('racikan');
  const masterBtn = document.querySelector('.tab-btn[data-tab="tab-master"]');
  switchTab('tab-master', masterBtn || null);
}

function selectMasterSubView(viewKey, event) {
  if (event) event.stopPropagation();
  applyMasterView(viewKey);
  const masterBtn = document.querySelector('.tab-btn[data-tab="tab-master"]');
  switchTab('tab-master', masterBtn || null);
}

function applyMasterView(viewKey) {
  currentMasterView = MASTER_VIEW_META[viewKey] ? viewKey : 'produk';
  const meta = MASTER_VIEW_META[currentMasterView];

  const titleEl = document.getElementById('master-panel-title');
  const badgeEl = document.getElementById('master-panel-badge');
  const descEl = document.getElementById('master-panel-desc');

  if (titleEl) titleEl.textContent = meta.title;
  if (badgeEl) badgeEl.textContent = meta.badge;
  if (descEl) descEl.textContent = meta.desc;

  document.querySelectorAll('.master-subview').forEach(el => el.classList.add('hidden'));
  const activeSub = document.getElementById(meta.subviewId);
  if (activeSub) activeSub.classList.remove('hidden');

  document.querySelectorAll('.master-sub-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.masterView === currentMasterView);
  });

  document.querySelectorAll('.sidebar-nested-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.masterView === currentMasterView);
  });

  renderMasterTables();
}

function renderThermalStockSlip(products) {
  const storeEl = document.getElementById('thermal-stock-store');
  const metaEl = document.getElementById('thermal-stock-meta');
  const rowsEl = document.getElementById('thermal-stock-rows');
  const session = DB.getSession();

  if (storeEl) storeEl.textContent = getActiveStoreHeaderName();
  if (metaEl) {
    metaEl.textContent = `${new Date().toLocaleString('id-ID')} • ${session?.user?.name || '-'}`;
  }

  if (!rowsEl) return;
  const lowItems = getLowStockAlertItems(products);
  if (!lowItems.length) {
    rowsEl.innerHTML = `<div class="muted" style="text-align:center;">Tidak ada stok di bawah/sama dengan batas minimum.</div>`;
    return;
  }

  rowsEl.innerHTML = lowItems
    .map(item => {
      const stockVal = Number(item.stock) || 0;

      return `
        <div class="thermal-58mm-item" style="margin:0!important;padding:1px 0!important;border:none!important;border-bottom:none!important;">
          <div class="thermal-58mm-line" style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;line-height:1.15;border:none!important;border-bottom:none!important;">
            <strong style="font-size:18px;font-weight:900;line-height:1.15;">${String(item.name || '').toUpperCase()}</strong>
            <span style="text-align:right;font-size:11px;font-weight:700;white-space:nowrap;">Stok : ${stockVal}</span>
          </div>
        </div>
      `;
    })
    .join('');
}

function renderMasterTables() {
  const products = DB.getProducts();

  const tbodyProduk = document.getElementById('tbody-detail-produk');
  if (tbodyProduk) {
    const listProduk = products.filter(p => ['produk', 'sosis'].includes(p.type));
    tbodyProduk.innerHTML = listProduk.length
      ? listProduk.map(p => `
          <tr>
            <td>${p.plu}</td>
            <td><strong>${p.name}</strong></td>
            <td>${p.category}</td>
            <td>${formatRupiah(p.price)}</td>
            <td>${p.stock} ${p.unit}</td>
            <td>
              <div class="master-action-group">
                <button type="button" class="btn-edit" onclick="editMasterItem('${p.id}')">Edit</button>
                <button type="button" class="btn-del" onclick="removeMasterItem('${p.id}')">Hapus</button>
              </div>
            </td>
          </tr>
        `).join('')
      : `<tr><td colspan="6" class="muted">Belum ada data produk.</td></tr>`;
  }

  const tbodyRacikan = document.getElementById('tbody-stok-racikan');
  if (tbodyRacikan) {
    const targetType = ['racikan', 'paket', 'toping'].includes(currentMasterView)
      ? currentMasterView
      : 'racikan';
    const filtered = products.filter(p => p.type === targetType);
    tbodyRacikan.innerHTML = filtered.length
      ? filtered.map(p => {
          const minInfo = isMinStockTrackedType(p.type) && (Number(p.minStock) || 0) > 0
            ? ` <small class="muted">(Min: ${p.minStock})</small>`
            : '';
          return `
            <tr>
              <td>${p.plu}</td>
              <td><strong>${p.name}</strong>${minInfo}</td>
              <td>${p.category}</td>
              <td>${formatRupiah(p.price)}</td>
              <td>${p.stock} ${p.unit}</td>
              <td>
                <div class="master-action-group">
                  <button type="button" class="btn-edit" onclick="editMasterItem('${p.id}')">Edit</button>
                  <button type="button" class="btn-del" onclick="removeMasterItem('${p.id}')">Hapus</button>
                </div>
              </td>
            </tr>
          `;
        }).join('')
      : `<tr><td colspan="6" class="muted">Belum ada data untuk kategori ini.</td></tr>`;
  }

  renderThermalStockSlip(products);

  const tbodyHadiah = document.getElementById('tbody-hadiah');
  if (tbodyHadiah) {
    const hadiahList = products.filter(p => p.type === 'hadiah');
    tbodyHadiah.innerHTML = hadiahList.length
      ? hadiahList.map(p => `
          <tr>
            <td>${p.plu}</td>
            <td><strong>${p.name}</strong></td>
            <td>${p.category}</td>
            <td>${p.stock} ${p.unit}</td>
            <td>
              <div class="master-action-group">
                <button type="button" class="btn-edit" onclick="editMasterItem('${p.id}')">Edit</button>
                <button type="button" class="btn-del" onclick="removeMasterItem('${p.id}')">Hapus</button>
              </div>
            </td>
          </tr>
        `).join('')
      : `<tr><td colspan="5" class="muted">Belum ada data hadiah.</td></tr>`;
  }

  const selectOpname = document.getElementById('opname-product-select');
  if (selectOpname) {
    const prevVal = selectOpname.value;
    selectOpname.innerHTML = products.length
      ? products.map(p => `<option value="${p.id}">[${p.plu}] ${p.name} (${p.type})</option>`).join('')
      : `<option value="">-- Tidak ada item --</option>`;
    if (prevVal && products.some(p => p.id === prevVal)) {
      selectOpname.value = prevVal;
    }
    onOpnameProductChange();
  }

  const historyList = document.getElementById('opname-history-list');
  if (historyList) {
    const logs = DB.getOpnameLogs();
    historyList.innerHTML = logs.length
      ? logs.slice(0, 15).map(log => {
          const sign = log.diff > 0 ? `+${log.diff}` : `${log.diff}`;
          return `
            <li>
              <div>
                <strong>[${log.plu}] ${log.productName}</strong> <span class="badge">${sign}</span><br>
                <small class="muted">Sistem: ${log.systemStock} → Aktual: ${log.actualStock} | ${log.date}</small>
                ${log.note ? `<br><small class="muted">Ket: ${log.note}</small>` : ''}
              </div>
            </li>
          `;
        }).join('')
      : `<li class="muted">Belum ada riwayat stok opname.</li>`;
  }

  renderFakturTigaRangkap(products);
}

function onOpnameProductChange() {
  const selectEl = document.getElementById('opname-product-select');
  const infoEl = document.getElementById('opname-system-info');
  const actualInput = document.getElementById('opname-actual-stock');
  if (!selectEl || !infoEl) return;

  const prod = DB.getProducts().find(p => p.id === selectEl.value);
  if (prod) {
    infoEl.innerHTML = `Stok Tercatat Sistem: <strong>${prod.stock} ${prod.unit}</strong>`;
    if (actualInput && document.activeElement !== actualInput) {
      actualInput.value = prod.stock;
    }
  } else {
    infoEl.innerHTML = `Stok Tercatat Sistem: <strong>0</strong>`;
  }
}

function handleCreateProduct(event) {
  event.preventDefault();

  const pluInput = document.getElementById('prod-plu');
  const typeInput = document.getElementById('prod-type');
  const nameInput = document.getElementById('prod-name');
  const catInput = document.getElementById('prod-category');
  const promoInput = document.getElementById('prod-promo');
  const priceInput = document.getElementById('prod-price');
  const stockInput = document.getElementById('prod-stock');
  const unitInput = document.getElementById('prod-unit');
  const minStockInput = document.getElementById('prod-min-stock');

  const plu = (pluInput?.value || '').trim();
  const type = (typeInput?.value || 'produk').trim().toLowerCase();
  const name = (nameInput?.value || '').trim();
  const category = (catInput?.value || '').trim();
  const promo = (promoInput?.value || '').trim();
  const price = Number(priceInput?.value) || 0;
  const stock = Number(stockInput?.value) || 0;
  const unit = (unitInput?.value || 'Pcs').trim() || 'Pcs';

  const rawMinStock = minStockInput ? Number(minStockInput.value) : 0;
  const minStock = isMinStockTrackedType(type)
    ? Math.max(0, Number.isFinite(rawMinStock) ? rawMinStock : 0)
    : 0;

  const pendingRacikanId = document.getElementById('prod-racikan-id')?.value || '';
  const pendingRacikanQty = Number(document.getElementById('prod-racikan-qty')?.value) || 0;
  const finalRecipes = isMinStockTrackedType(type)
    ? []
    : formRecipeItems.map(r => ({ ...r }));

  if (
    !isMinStockTrackedType(type) &&
    pendingRacikanId &&
    pendingRacikanQty > 0 &&
    !finalRecipes.some(r => r.racikanId === pendingRacikanId)
  ) {
    finalRecipes.push({ racikanId: pendingRacikanId, qty: pendingRacikanQty });
  }

  const allProducts = DB.getProducts();
  const pluLower = plu.toLowerCase();
  let savedMessage = 'Item berhasil ditambahkan ke Data Master!';

  if (editingProductId) {
    const editIndex = allProducts.findIndex(p => p.id === editingProductId);
    if (editIndex !== -1) {
      const conflictItem = allProducts.find(
        p => p.id !== editingProductId && String(p.plu || '').trim().toLowerCase() === pluLower
      );
      if (conflictItem) {
        openMasterSavedModal(
          `PLU "${plu}" sudah digunakan oleh "${conflictItem.name}". Gunakan PLU lain atau edit item tersebut terlebih dahulu.`,
          'PLU BENTROK'
        );
        return;
      }

      const oldPlu = allProducts[editIndex].plu;
      allProducts[editIndex] = {
        ...allProducts[editIndex],
        plu,
        type,
        name,
        category,
        promo,
        price,
        stock,
        unit,
        minStock,
        recipes: finalRecipes
      };
      DB.saveProducts(allProducts);
      savedMessage = oldPlu !== plu
        ? `PLU diubah dari "${oldPlu}" menjadi "${plu}" (${name})!`
        : `Data PLU "${plu}" (${name}) berhasil diperbarui!`;
    } else {
      editingProductId = null;
    }
  }

  if (!editingProductId) {
    const existingPluIndex = allProducts.findIndex(
      p => String(p.plu || '').trim().toLowerCase() === pluLower
    );
    if (existingPluIndex !== -1) {
      allProducts[existingPluIndex] = {
        ...allProducts[existingPluIndex],
        plu,
        type,
        name,
        category,
        promo,
        price,
        stock,
        unit,
        minStock,
        recipes: finalRecipes
      };
      DB.saveProducts(allProducts);
      savedMessage = `Data PLU "${plu}" (${name}) berhasil diperbarui!`;
    } else {
      DB.addProduct({
        plu,
        type,
        name,
        category,
        promo,
        price,
        stock,
        unit,
        minStock,
        recipes: finalRecipes
      });
    }
  }

  if (!isBarcodePlu(plu)) {
    lastBasePlu = plu;
  }

  cancelProductEdit();

  renderMasterTables();
  renderPosCart();
  openMasterSavedModal(savedMessage);
}

function removeMasterItem(id) {
  openGreenConfirmModal('Hapus item ini dari Data Master?', () => {
    DB.deleteProduct(id);
    if (editingProductId === id) {
      editingProductId = null;
    }
    renderMasterTables();
  });
}

function handleStockOpname(event) {
  event.preventDefault();
  const productId = document.getElementById('opname-product-select').value;
  const actualStock = document.getElementById('opname-actual-stock').value;
  const note = document.getElementById('opname-note').value;
  const session = DB.getSession();
  const petugas = session && session.user ? session.user.name : 'Petugas';

  const result = DB.recordStockOpname(productId, actualStock, note, petugas);
  if (!result) return;

  document.getElementById('opname-note').value = '';
  openMasterSavedModal(`Stok opname tersimpan. Stok aktual: ${result.actualStock}`);
  renderMasterTables();
}

function renderFakturTigaRangkap(products) {
  const session = DB.getSession();
  const petugas = session && session.user ? `${session.user.name} (${getJabatanLabelByRole(session.user.role)})` : '-';
  const shift = session && session.shift ? session.shift : '-';
  const nowStr = new Date().toLocaleString('id-ID');
  const metaText = `Tgl: ${nowStr} | Shift: ${shift} | Petugas: ${petugas}`;

  const rowsHtml = products.length
    ? products.map(p => `
        <div class="faktur-item-row">
          <span>[${p.plu}] ${p.name}</span>
          <strong>${p.stock} ${p.unit}</strong>
        </div>
      `).join('')
    : `<div class="muted">Belum ada data untuk dicetak.</div>`;

  [1, 2, 3].forEach(no => {
    const metaEl = document.getElementById(`faktur-meta-${no}`);
    const rowsEl = document.getElementById(`faktur-rows-${no}`);
    if (metaEl) metaEl.textContent = metaText;
    if (rowsEl) rowsEl.innerHTML = rowsHtml;
  });
}

function setActiveField(fieldName) {
  activeField = fieldName === 'password' ? 'password' : 'id';
  highlightActiveField();
}

function highlightActiveField() {
  const idInput = document.getElementById('login-id');
  const passInput = document.getElementById('login-password');
  if (!idInput || !passInput) return;

  if (activeField === 'id') {
    idInput.style.outline = '2px solid #d9231e';
    passInput.style.outline = 'none';
  } else {
    passInput.style.outline = '2px solid #18a8c8';
    idInput.style.outline = 'none';
  }
}

function openShiftModal() {
  return;
}

function closeShiftModal() {
  const modal = document.getElementById('shift-modal');
  if (modal) modal.classList.add('hidden');
}

function closeShiftModalOnBackdrop(event) {
  if (event.target && event.target.id === 'shift-modal') {
    closeShiftModal();
  }
}

function selectShift(shiftName) {
  const hiddenInput = document.getElementById('login-shift');
  const labelText = document.getElementById('login-shift-text');

  if (hiddenInput) hiddenInput.value = shiftName;
  if (labelText) labelText.textContent = shiftName;

  document.querySelectorAll('.shift-option-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.shift === shiftName);
  });

  closeShiftModal();
}

function findUserById(rawInput) {
  const cleaned = String(rawInput || '').trim();
  if (!cleaned) return null;

  const users = DB.getUsers();
  return users.find(u => {
    const uid = String(u.id || '').trim();
    const uname = String(u.username || '').trim();
    return uid.toLowerCase() === cleaned.toLowerCase() || uname.toLowerCase() === cleaned.toLowerCase();
  }) || null;
}

function onIdChange() {
  const rawInput = document.getElementById('login-id').value || '';
  const matched = findUserById(rawInput);

  const namaEl = document.getElementById('info-nama');
  const jabatanEl = document.getElementById('info-jabatan');
  const errorEl = document.getElementById('login-error');

  if (matched) {
    namaEl.textContent = matched.name;
    jabatanEl.textContent = getJabatanLabelByRole(matched.role);
    errorEl.textContent = '';
  } else {
    namaEl.textContent = '-';
    jabatanEl.textContent = '-';
    if (rawInput.trim().length > 0) {
      errorEl.textContent = 'ID tidak ditemukan.';
    } else {
      errorEl.textContent = '';
    }
  }
}

function getTargetInput() {
  return activeField === 'password'
    ? document.getElementById('login-password')
    : document.getElementById('login-id');
}

function inputPin(value) {
  const input = getTargetInput();
  if (!input) return;
  const strVal = String(value);
  if (input.value.length + strVal.length > 12) return;
  input.value += strVal;
  document.getElementById('login-error').textContent = '';
  if (input.id === 'login-id') onIdChange();
}

function backspacePin() {
  const input = getTargetInput();
  if (!input) return;
  input.value = input.value.slice(0, -1);
  if (input.id === 'login-id') {
    onIdChange();
  } else {
    document.getElementById('login-error').textContent = '';
  }
}

function clearPin() {
  const input = getTargetInput();
  if (!input) return;
  input.value = '';
  if (input.id === 'login-id') {
    onIdChange();
  } else {
    document.getElementById('login-error').textContent = '';
  }
}

function submitLogin() {
  if (!enforceInternetOrBlock('login')) return;
  const rawId = (document.getElementById('login-id').value || '').trim();
  const passwordVal = (document.getElementById('login-password').value || '').trim();
  const shiftVal = getShiftByCurrentTime();
  selectShift(shiftVal);
  const errorEl = document.getElementById('login-error');

  if (!rawId) {
    errorEl.textContent = 'ID pengguna masih kosong.';
    setActiveField('id');
    return;
  }

  const user = findUserById(rawId);
  if (!user) {
    errorEl.textContent = 'ID pengguna salah / tidak terdaftar.';
    setActiveField('id');
    return;
  }

  if (!passwordVal) {
    errorEl.textContent = 'Password / PIN masih kosong.';
    setActiveField('password');
    return;
  }

  if (String(user.pin) !== passwordVal) {
    errorEl.textContent = 'Password / PIN salah, silakan coba lagi.';
    return;
  }

  document.getElementById('login-id').value = '';
  document.getElementById('login-password').value = '';
  errorEl.textContent = '';
  setActiveField('id');
  onIdChange();

  const loginAt = new Date().toLocaleString('id-ID');
  DB.setSession(user, shiftVal);
  enterWorkspace(user, shiftVal, loginAt);
}

function checkExistingSession() {
  const session = DB.getSession();
  if (session && session.user) {
    enterWorkspace(session.user, session.shift || getShiftByCurrentTime(), session.loginAt);
  }
}

function formatRoleLabel(role) {
  return getJabatanLabelByRole(role);
}

function updateTopKpiCards(user) {
  const users = DB.getUsers();
  const transactions = DB.getTransactions();
  const todayStr = new Date().toLocaleDateString('id-ID');

  const todayTx = transactions.filter(tx => {
    if (!tx || !tx.date) return false;
    return String(tx.date).includes(todayStr);
  });

  const totalSalesToday = todayTx.reduce((sum, tx) => sum + (Number(tx.total) || 0), 0);

  const salesEl = document.getElementById('kpi-sales-today');
  const countEl = document.getElementById('kpi-tx-count');
  const activeUsersEl = document.getElementById('kpi-active-users');
  const roleEl = document.getElementById('kpi-active-role');

  if (salesEl) salesEl.textContent = 'Rp ' + totalSalesToday.toLocaleString('id-ID');
  if (countEl) countEl.textContent = String(todayTx.length);
  if (activeUsersEl) activeUsersEl.textContent = String(users.length);
  if (roleEl) roleEl.textContent = formatRoleLabel(user && user.role);
}

function updateHomeGreeting(user) {
  const greetingEl = document.getElementById('motto-greeting');
  if (!greetingEl) return;
  const userName = (user && user.name ? user.name : '').trim().toUpperCase();
  greetingEl.textContent = userName
    ? `SELAMAT BEKERJA & SEMANGAT HARI INI, ${userName}!`
    : 'SELAMAT BEKERJA & SEMANGAT HARI INI!';
}

function enterWorkspace(user, shift, loginAt) {
  document.getElementById('view-login').classList.remove('active');
  document.getElementById('view-pos').classList.remove('active');
  document.getElementById('view-payment').classList.remove('active');
  document.getElementById('view-app').classList.add('active');

  document.getElementById('active-user-name').textContent = user.name;
  document.getElementById('active-user-role').textContent = getJabatanLabelByRole(user.role);
  document.getElementById('active-shift-label').textContent = shift;
  document.getElementById('shift-start-time').textContent = loginAt;

  if (!isOwnerUser(user) && String(document.getElementById('new-user-role')?.value || '').toLowerCase() === 'owner') {
    selectUserRoleOption('kasir');
  }

  syncPosLogOffButtonLabel();
  updateTopKpiCards(user);
  updateHomeGreeting(user);

  renderRoleNavigation(user.role);
  renderPosWorkspace();
  renderMasterTables();
  renderLaporanContent();
  loadSettingsForm();
  if (isAdminOrOwnerUser(user)) {
    renderUserList();
    renderAttendanceFormAndList();
  }

  if (!isAdminOrOwnerUser(user)) {
    openFullPosScreen();
  }
}

function renderRoleNavigation(role) {
  const nav = document.getElementById('role-nav');
  const clean = String(role || '').toLowerCase();
  const menuKey =
    clean === 'owner' ? 'owner' :
    (clean === 'admin' || /^admin\d+$/.test(clean)) ? 'admin' : 'kasir';
  const allowedMenus = ROLE_MENUS[menuKey] || ROLE_MENUS.kasir;

  nav.innerHTML = allowedMenus
    .map((menu, index) => {
      if (menu.isAction && menu.id === 'action-refresh') {
        return `
          <button type="button"
                  class="tab-btn"
                  data-action="refresh"
                  onclick="handleRefreshAllData()">
            ${menu.label}
          </button>
        `;
      }

      if (menu.id === 'tab-transaksi') {
        const subItemsHtml = TRX_SUB_MODES.map(sub => `
          <button type="button"
                  class="sidebar-sub-btn ${sub.key === currentTrxMode ? 'active' : ''}"
                  data-mode="${sub.key}"
                  onclick="selectTrxModeFromSidebar('${sub.key}')">
            ${sub.shortLabel}
          </button>
        `).join('');

        return `
          <button type="button"
                  class="tab-btn ${index === 0 ? 'active' : ''}"
                  data-tab="${menu.id}"
                  onclick="handleTransaksiTabClick('${menu.id}', this)">
            ${menu.label} ▾
          </button>
          <div id="trx-sidebar-dropdown" class="sidebar-sub-menu ${isTrxMenuOpen ? '' : 'hidden'}">
            ${subItemsHtml}
          </div>
        `;
      }

      if (menu.id === 'tab-master') {
        const nestedRacikanHtml = MASTER_RACIKAN_SUB.map(item => `
          <button type="button"
                  class="sidebar-nested-btn ${item.key === currentMasterView ? 'active' : ''}"
                  data-master-view="${item.key}"
                  onclick="selectMasterSubView('${item.key}', event)">
            ${item.shortLabel}
          </button>
        `).join('');

        return `
          <button type="button"
                  class="tab-btn ${index === 0 ? 'active' : ''}"
                  data-tab="${menu.id}"
                  onclick="handleMasterTabClick('${menu.id}', this)">
            ${menu.label} ▾
          </button>
          <div id="master-sidebar-dropdown" class="sidebar-sub-menu ${isMasterMenuOpen ? '' : 'hidden'}">
            <button type="button"
                    class="sidebar-sub-btn master-sub-btn ${currentMasterView === 'produk' ? 'active' : ''}"
                    data-master-view="produk"
                    onclick="selectMasterSubView('produk', event)">
              Produk
            </button>

            <button type="button"
                    class="sidebar-sub-btn master-sub-btn ${['racikan', 'paket', 'toping', 'cetak-stok'].includes(currentMasterView) ? 'active' : ''}"
                    data-master-view="racikan"
                    onclick="toggleRacikanSubmenu(event)">
              Stok Racikan ▾
            </button>
            <div id="master-racikan-nested" class="sidebar-nested-menu ${isRacikanSubOpen ? '' : 'hidden'}">
              ${nestedRacikanHtml}
            </div>

            <button type="button"
                    class="sidebar-sub-btn master-sub-btn ${currentMasterView === 'tambah' ? 'active' : ''}"
                    data-master-view="tambah"
                    onclick="selectMasterSubView('tambah', event)">
              Tambah Produk
            </button>

            <button type="button"
                    class="sidebar-sub-btn master-sub-btn ${currentMasterView === 'hadiah' ? 'active' : ''}"
                    data-master-view="hadiah"
                    onclick="selectMasterSubView('hadiah', event)">
              Hadiah
            </button>

            <button type="button"
                    class="sidebar-sub-btn master-sub-btn ${currentMasterView === 'opname' ? 'active' : ''}"
                    data-master-view="opname"
                    onclick="selectMasterSubView('opname', event)">
              Stok Opname
            </button>

            <button type="button"
                    class="sidebar-sub-btn master-sub-btn ${currentMasterView === 'cetak' ? 'active' : ''}"
                    data-master-view="cetak"
                    onclick="selectMasterSubView('cetak', event)">
              Cetak Faktur
            </button>
          </div>
        `;
      }

      if (menu.id === 'tab-karyawan') {
        return `
          <button type="button"
                  class="tab-btn ${index === 0 ? 'active' : ''}"
                  data-tab="${menu.id}"
                  onclick="handleKaryawanTabClick('${menu.id}', this)">
            ${menu.label} ▾
          </button>
          <div id="karyawan-sidebar-dropdown" class="sidebar-sub-menu ${isKaryawanMenuOpen ? '' : 'hidden'}">
            <button type="button"
                    class="sidebar-sub-btn karyawan-sub-btn ${currentKaryawanView === 'data' ? 'active' : ''}"
                    data-karyawan-view="data"
                    onclick="selectKaryawanSubView('data', event)">
              Karyawan
            </button>
            <button type="button"
                    class="sidebar-sub-btn karyawan-sub-btn ${currentKaryawanView === 'absensi' ? 'active' : ''}"
                    data-karyawan-view="absensi"
                    onclick="selectKaryawanSubView('absensi', event)">
              Absensi
            </button>
          </div>
        `;
      }

      if (menu.id === 'tab-laporan') {
        const lapItemsHtml = LAPORAN_SUB_ITEMS.map(item => `
          <button type="button"
                  class="sidebar-sub-btn laporan-sub-btn ${item.key === currentLaporanView ? 'active' : ''}"
                  data-laporan-view="${item.key}"
                  onclick="selectLaporanSubView('${item.key}', event)">
            ${item.shortLabel}
          </button>
        `).join('');

        return `
          <button type="button"
                  class="tab-btn ${index === 0 ? 'active' : ''}"
                  data-tab="${menu.id}"
                  onclick="handleLaporanTabClick('${menu.id}', this)">
            ${menu.label} ▾
          </button>
          <div id="laporan-sidebar-dropdown" class="sidebar-sub-menu ${isLaporanMenuOpen ? '' : 'hidden'}">
            ${lapItemsHtml}
          </div>
        `;
      }

      return `
        <button type="button"
                class="tab-btn ${index === 0 ? 'active' : ''}"
                data-tab="${menu.id}"
                onclick="switchTab('${menu.id}', this)">
          ${menu.label}
        </button>
      `;
    })
    .join('');

  switchTab(allowedMenus[0].id, nav.querySelector('.tab-btn[data-tab]'));
}

function handleTransaksiTabClick(tabId, btnElement) {
  isTrxMenuOpen = !isTrxMenuOpen;
  const subMenuEl = document.getElementById('trx-sidebar-dropdown');
  if (subMenuEl) {
    subMenuEl.classList.toggle('hidden', !isTrxMenuOpen);
  }
  switchTab(tabId, btnElement);
}

function handleMasterTabClick(tabId, btnElement) {
  isMasterMenuOpen = !isMasterMenuOpen;
  const subMenuEl = document.getElementById('master-sidebar-dropdown');
  if (subMenuEl) {
    subMenuEl.classList.toggle('hidden', !isMasterMenuOpen);
  }
  renderMasterTables();
  switchTab(tabId, btnElement);
}

function handleLaporanTabClick(tabId, btnElement) {
  isLaporanMenuOpen = !isLaporanMenuOpen;
  const subMenuEl = document.getElementById('laporan-sidebar-dropdown');
  if (subMenuEl) {
    subMenuEl.classList.toggle('hidden', !isLaporanMenuOpen);
  }
  renderLaporanContent();
  switchTab(tabId, btnElement);
}

function handleKaryawanTabClick(tabId, btnElement) {
  isKaryawanMenuOpen = !isKaryawanMenuOpen;
  const subMenuEl = document.getElementById('karyawan-sidebar-dropdown');
  if (subMenuEl) {
    subMenuEl.classList.toggle('hidden', !isKaryawanMenuOpen);
  }
  applyKaryawanView(currentKaryawanView);
  switchTab(tabId, btnElement);
}

function switchTab(tabId, btnElement) {
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.add('hidden'));
  document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

  const target = document.getElementById(tabId);
  if (target) target.classList.remove('hidden');
  if (btnElement) btnElement.classList.add('active');
}

function logout() {
  isTrxMenuOpen = false;
  isMasterMenuOpen = false;
  isRacikanSubOpen = false;
  isLaporanMenuOpen = false;
  isKaryawanMenuOpen = false;
  editingUserTargetId = null;
  hasTriggeredClerekF11 = false;
  activeCustomerLabel = '';
  posCart = [];
  DB.clearSession();
  selectShift(getShiftByCurrentTime());
  document.getElementById('view-pos')?.classList.remove('active');
  document.getElementById('view-payment')?.classList.remove('active');
  document.getElementById('view-app')?.classList.remove('active');
  document.getElementById('view-login')?.classList.add('active');
  setActiveField('id');
  onIdChange();
}

function handleCreateUser(e) {
  e.preventDefault();
  const sessionUser = DB.getSession()?.user;
  if (!isAdminOrOwnerUser(sessionUser)) {
    openMasterSavedModal('Hanya ADMIN atau OWNER yang dapat menambahkan pengguna.');
    return;
  }

  const name = document.getElementById('new-user-name').value.trim();
  const rawUsername = document.getElementById('new-user-username').value.trim();
  const role = document.getElementById('new-user-role').value.trim();
  const pin = document.getElementById('new-user-pin').value.trim();

  if (!rawUsername) {
    openMasterSavedModal('Username / ID tidak boleh kosong.');
    return;
  }

  if (String(role || '').toLowerCase() === 'owner' && !isOwnerUser(sessionUser)) {
    openMasterSavedModal('Hanya OWNER yang dapat menambah, mengedit, atau menghapus jabatan OWNER.');
    return;
  }

  if (pin.length < 4) {
    openMasterSavedModal('Password/PIN minimal 4 karakter.');
    return;
  }

  const users = DB.getUsers();
  if (editingUserTargetId) {
    const idx = users.findIndex(u => u.id === editingUserTargetId);
    if (idx !== -1) {
      if (String(users[idx].role || '').toLowerCase() === 'owner' && !isOwnerUser(sessionUser)) {
        openMasterSavedModal('Hanya OWNER yang dapat mengedit pengguna dengan jabatan OWNER.');
        return;
      }
      users[idx] = {
        ...users[idx],
        id: rawUsername,
        name: name,
        username: rawUsername,
        role: role,
        pin: pin
      };
      DB.saveUsers(users);
      editingUserTargetId = null;
      document.getElementById('form-add-user').reset();
      selectUserRoleOption('kasir');
      renderUserList();
      renderAttendanceFormAndList();
      updateTopKpiCards(sessionUser);
      openMasterSavedModal('Pengguna berhasil diperbarui.');
      return;
    }
  }

  const newUser = {
    id: rawUsername,
    name: name,
    username: rawUsername,
    role: role,
    pin: pin
  };
  users.push(newUser);
  DB.saveUsers(users);

  editingUserTargetId = null;
  document.getElementById('form-add-user').reset();
  selectUserRoleOption('kasir');
  renderUserList();
  renderAttendanceFormAndList();
  updateTopKpiCards(sessionUser);
  openMasterSavedModal('Pengguna berhasil disimpan.');
}

function editUserItem(id) {
  const sessionUser = DB.getSession()?.user;
  if (!isAdminOrOwnerUser(sessionUser)) {
    openMasterSavedModal('Hanya ADMIN atau OWNER yang dapat mengubah data pengguna.');
    return;
  }

  const target = DB.getUsers().find(u => u.id === id);
  if (!target) return;

  if (String(target.role || '').toLowerCase() === 'owner' && !isOwnerUser(sessionUser)) {
    openMasterSavedModal('Hanya OWNER yang dapat mengedit pengguna dengan jabatan OWNER.');
    return;
  }

  editingUserTargetId = target.id;
  document.getElementById('new-user-name').value = target.name || '';
  document.getElementById('new-user-username').value = target.username || target.id || '';
  document.getElementById('new-user-role').value = target.role || 'kasir';
  document.getElementById('new-user-role-text').textContent = getJabatanLabelByRole(target.role || 'kasir');
  document.getElementById('new-user-pin').value = target.pin || '';
  openMasterSavedModal(`Data ${target.name} dimuat ke form. Ubah lalu klik Simpan Pengguna.`, 'EDIT PENGGUNA');
}

function renderUserList() {
  const list = document.getElementById('user-list');
  if (!list) return;
  const users = DB.getUsers();
  const sessionUser = DB.getSession()?.user;
  const canManage = isAdminOrOwnerUser(sessionUser);

  list.innerHTML = users.map(u => {
    const isTargetOwner = String(u.role || '').toLowerCase() === 'owner';
    const allowOwnerAction = !isTargetOwner || isOwnerUser(sessionUser);
    const showActionButtons = canManage && allowOwnerAction;

    return `
      <li>
        <div>
          <strong>${u.name}</strong> <span class="badge">${getJabatanLabelByRole(u.role)}</span><br>
          <small class="muted">ID: ${u.id} | PIN: ${u.pin}</small>
        </div>
        ${showActionButtons
          ? `<div style="display:flex;gap:4px;">
               <button type="button" class="btn-secondary" style="padding:3px 7px;font-size:0.66rem;" onclick="editUserItem('${u.id}')">Edit</button>
               <button type="button" class="btn-del" onclick="removeUser('${u.id}')">Hapus</button>
             </div>`
          : ''}
      </li>
    `;
  }).join('');
  updateTopKpiCards(sessionUser);
}

function removeUser(id) {
  const sessionUser = DB.getSession()?.user;
  const target = DB.getUsers().find(u => u.id === id);
  if (!target) return;

  if (String(target.role || '').toLowerCase() === 'owner' && !isOwnerUser(sessionUser)) {
    openMasterSavedModal('Hanya OWNER yang dapat menghapus pengguna dengan jabatan OWNER.');
    return;
  }

  openGreenConfirmModal('Hapus pengguna ini?', () => {
    const remaining = DB.getUsers().filter(u => u.id !== id);
    DB.saveUsers(remaining);
    if (editingUserTargetId === id) {
      editingUserTargetId = null;
    }
    renderUserList();
    renderAttendanceFormAndList();
    updateTopKpiCards(sessionUser);
  });
}

function handleImportBackup(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function(e) {
    if (await DB.importBackup(e.target.result)) {
      openMasterSavedModal('Database berhasil dipulihkan!');
      loadSettingsForm();
      renderPosWorkspace();
      renderUserList();
      renderMasterTables();
      renderAttendanceFormAndList();
      renderLaporanContent();
      updateTopKpiCards(DB.getSession()?.user);
    }
  };
  reader.readAsText(file);
}
