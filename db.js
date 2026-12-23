const SUPABASE_CONFIG = {
  url: 'https://eiqcusmmgcoiszupnfey.supabase.co/rest/v1/',
  key: 'sb_publishable_GQ4QYg2UkOtGV2GfK-9psw_6cnE1j7q', // pakai sb_... (bukan sb_secret_...)
};

const DB = {
  KEYS: {
    SESSION: 'pos_session',
    DEVICE_ID: 'pos_device_id',
    SETTINGS: 'pos_store_settings',
    USERS: 'pos_users',
    PRODUCTS: 'pos_products',
    TRANSACTIONS: 'pos_transactions',
    CLOSINGS: 'pos_closings',
    VOIDS: 'pos_voids',
    ATTENDANCE: 'pos_attendance',
    OPNAME: 'pos_opname_logs',
    OUTBOX: 'pos_sync_outbox',
  },

  DEFAULT_USERS: [
    { id: 'OWNER01', name: 'OWNER KEDAI', username: 'owner', role: 'owner', pin: '1234' },
    { id: '18115263', name: 'CHIEF OF STORE', username: 'cos', role: 'admin', pin: '2222' },
    { id: 'KASIR01', name: 'CREW KASIR', username: 'kasir', role: 'kasir', pin: '4444' },
  ],

  DEFAULT_SETTINGS: {
    id: 'default',
    storeName: 'KEDAI LAMPUNG',
    storePhone: '081234568730',
    storeAddress: 'Jl. Nusa Indah NO. 01 Dusun Purut RT/RW 006/006 Desa Bades Pasirian Lumajang Jawa Timur',
    storeNpwp: '18 071 5050 3000 00 5',
    taxPercent: 0,
    receiptFooter: 'Terima kasih atas kunjungan Anda!',
  },

  getDeviceId() {
    let id = localStorage.getItem(this.KEYS.DEVICE_ID);
    if (!id) {
      id = 'dev-' + Math.random().toString(36).slice(2, 10);
      localStorage.setItem(this.KEYS.DEVICE_ID, id);
    }
    return id;
  },

  _readList(key) {
    try {
      const raw = JSON.parse(localStorage.getItem(key));
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  },

  _writeList(key, list) {
    localStorage.setItem(key, JSON.stringify(Array.isArray(list) ? list : []));
  },

  init() {
    if (!localStorage.getItem(this.KEYS.USERS)) {
      this.saveUsers(this.DEFAULT_USERS);
    }
    if (!localStorage.getItem(this.KEYS.SETTINGS)) {
      localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(this.DEFAULT_SETTINGS));
    }
    if (!localStorage.getItem(this.KEYS.PRODUCTS)) {
      this._writeList(this.KEYS.PRODUCTS, []);
    }
    if (!localStorage.getItem(this.KEYS.TRANSACTIONS)) {
      this._writeList(this.KEYS.TRANSACTIONS, []);
    }
    if (!localStorage.getItem(this.KEYS.CLOSINGS)) {
      this._writeList(this.KEYS.CLOSINGS, []);
    }
    if (!localStorage.getItem(this.KEYS.VOIDS)) {
      this._writeList(this.KEYS.VOIDS, []);
    }
    if (!localStorage.getItem(this.KEYS.ATTENDANCE)) {
      this._writeList(this.KEYS.ATTENDANCE, []);
    }
    if (!localStorage.getItem(this.KEYS.OPNAME)) {
      this._writeList(this.KEYS.OPNAME, []);
    }
    if (!localStorage.getItem(this.KEYS.OUTBOX)) {
      this._writeList(this.KEYS.OUTBOX, []);
    }
  },

  // --- Session & Auth ---
  getSession() {
    try {
      return JSON.parse(localStorage.getItem(this.KEYS.SESSION) || 'null');
    } catch (_) {
      return null;
    }
  },

  setSession(user, shift = 'Pagi') {
    const payload = {
      user,
      shift,
      loginAt: new Date().toLocaleString('id-ID'),
    };
    localStorage.setItem(this.KEYS.SESSION, JSON.stringify(payload));
    return payload;
  },

  clearSession() {
    localStorage.removeItem(this.KEYS.SESSION);
  },

  getUsers() {
    const list = this._readList(this.KEYS.USERS);
    return list.length ? list : this.DEFAULT_USERS;
  },

  saveUsers(list) {
    this._writeList(this.KEYS.USERS, list);
  },

  // --- Settings ---
  getSettings() {
    try {
      const parsed = JSON.parse(localStorage.getItem(this.KEYS.SETTINGS) || '{}');
      return { ...this.DEFAULT_SETTINGS, ...(parsed || {}) };
    } catch (_) {
      return { ...this.DEFAULT_SETTINGS };
    }
  },

  saveSettings(settings) {
    const merged = {
      ...this.DEFAULT_SETTINGS,
      ...(settings || {}),
      id: 'default',
    };
    localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify(merged));
    this.enqueueOutbox({
      type: 'settings',
      payload: {
        id: 'default',
        store_name: merged.storeName,
        store_phone: merged.storePhone,
        store_address: merged.storeAddress,
        store_npwp: merged.storeNpwp,
        tax_percent: Number(merged.taxPercent) || 0,
        receipt_footer: merged.receiptFooter || '',
      },
    });
    this.flushOutbox().catch(() => {});
  },

  // --- Products & Opname ---
  getProducts() {
    return this._readList(this.KEYS.PRODUCTS);
  },

  saveProducts(list) {
    this._writeList(this.KEYS.PRODUCTS, list);
  },

  addProduct(prod) {
    const list = this.getProducts();
    const item = {
      id: prod.id || ('PRD-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6)),
      plu: String(prod.plu || '').trim(),
      type: String(prod.type || 'produk').toLowerCase(),
      name: String(prod.name || '').trim(),
      category: String(prod.category || '').trim(),
      promo: String(prod.promo || '').trim(),
      price: Number(prod.price) || 0,
      stock: Number(prod.stock) || 0,
      unit: String(prod.unit || 'Pcs').trim() || 'Pcs',
      minStock: Number(prod.minStock) || 0,
      recipes: Array.isArray(prod.recipes) ? prod.recipes : [],
      is_active: true,
    };
    list.unshift(item);
    this.saveProducts(list);
    this.enqueueOutbox({
      type: 'product',
      payload: {
        id: item.id,
        plu: item.plu,
        type: item.type,
        name: item.name,
        category: item.category,
        promo: item.promo,
        price: item.price,
        stock: item.stock,
        unit: item.unit,
        min_stock: item.minStock,
        recipes: item.recipes,
        is_active: true,
      },
    });
    this.flushOutbox().catch(() => {});
    return item;
  },

  deleteProduct(id) {
    const list = this.getProducts().filter((p) => p.id !== id);
    this.saveProducts(list);
  },

  getOpnameLogs() {
    return this._readList(this.KEYS.OPNAME);
  },

  recordStockOpname(productId, actualStock, note = '', petugas = 'Petugas') {
    const products = this.getProducts();
    const idx = products.findIndex((p) => p.id === productId);
    if (idx === -1) return null;

    const prod = products[idx];
    const systemStock = Number(prod.stock) || 0;
    const actual = Number(actualStock) || 0;
    const diff = actual - systemStock;

    prod.stock = actual;
    this.saveProducts(products);

    const log = {
      id: 'OPN-' + Date.now(),
      productId: prod.id,
      plu: prod.plu,
      productName: prod.name,
      systemStock,
      actualStock: actual,
      diff,
      note,
      petugas,
      date: new Date().toLocaleString('id-ID'),
    };
    const logs = this.getOpnameLogs();
    logs.unshift(log);
    this._writeList(this.KEYS.OPNAME, logs);
    return log;
  },

  // --- Transactions (pertahankan items & isNameHeader) ---
  getTransactions() {
    return this._readList(this.KEYS.TRANSACTIONS).map((tx) => ({
      ...tx,
      id: tx.id || tx.client_tx_id,
      date: tx.date || (tx.created_at ? new Date(tx.created_at).toLocaleString('id-ID') : ''),
      closedByClerek: Boolean(tx.closedByClerek ?? tx.closed_by_clerek),
      items: Array.isArray(tx.items) ? tx.items : [],
    }));
  },

  saveTransactions(list) {
    const safeList = (Array.isArray(list) ? list : []).map((tx) => ({
      ...tx,
      id: tx.id || tx.client_tx_id,
      items: Array.isArray(tx?.items) ? tx.items : [],
    }));
    this._writeList(this.KEYS.TRANSACTIONS, safeList);
  },

  addTransaction(tx) {
    const id = tx.id || tx.client_tx_id || ('TRX-' + Date.now());
    const dateStr = tx.date || new Date().toLocaleString('id-ID');
    const itemsWithHeader = Array.isArray(tx.items) ? tx.items : [];

    const normalized = {
      ...tx,
      id,
      client_tx_id: id,
      date: dateStr,
      device_id: tx.device_id || this.getDeviceId(),
      items: itemsWithHeader,
      closedByClerek: Boolean(tx.closedByClerek ?? tx.closed_by_clerek),
      closed_by_clerek: Boolean(tx.closedByClerek ?? tx.closed_by_clerek),
      closing_code: tx.closing_code || null,
    };

    const list = this.getTransactions();
    const idx = list.findIndex((x) => (x.id || x.client_tx_id) === id);
    if (idx >= 0) list[idx] = normalized;
    else list.unshift(normalized);
    this.saveTransactions(list);

    const payload = {
      client_tx_id: normalized.client_tx_id,
      receipt_no: normalized.receipt_no || normalized.receiptNo || id,
      shift: normalized.shift || 'Pagi',
      petugas: normalized.petugas || '',
      device_id: normalized.device_id,
      payment_method: normalized.payment_method || normalized.paymentMethod || 'Tunai',
      subtotal: Number(normalized.subtotal || 0),
      tax: Number(normalized.tax || 0),
      total: Number(normalized.total || 0),
      cash_paid: Number(normalized.cash_paid || normalized.cashPaid || 0),
      change_amount: Number(normalized.change_amount || normalized.change || 0),
      items: normalized.items,
      closed_by_clerek: normalized.closed_by_clerek,
      closing_code: normalized.closing_code,
    };

    this._request('transactions?on_conflict=client_tx_id', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch(() => {
      this.enqueueOutbox({ type: 'transaction', payload });
    });

    return normalized;
  },

  // --- Closings ---
  getClosings() {
    return this._readList(this.KEYS.CLOSINGS).map((c) => ({
      ...c,
      closedAt: c.closedAt || (c.closed_at ? new Date(c.closed_at).toLocaleString('id-ID') : ''),
      cashActual: Number(c.cashActual ?? c.cash_actual ?? 0),
      shiftSales: Number(c.shiftSales ?? c.shift_sales ?? 0),
      txCount: Number(c.txCount ?? c.tx_count ?? 0),
    }));
  },

  saveClosings(list) {
    this._writeList(this.KEYS.CLOSINGS, list);
  },

  addClosing(closing) {
    const item = {
      id: closing.id || ('CLK-' + Date.now()),
      shift: closing.shift || 'Pagi',
      petugas: closing.petugas || 'Petugas',
      txCount: Number(closing.txCount || 0),
      shiftSales: Number(closing.shiftSales || 0),
      cashActual: Number(closing.cashActual || 0),
      diff: Number(closing.diff || 0),
      note: closing.note || '',
      closedAt: closing.closedAt || new Date().toLocaleString('id-ID'),
    };
    const list = this.getClosings();
    list.unshift(item);
    this.saveClosings(list);
    return item;
  },

  // --- Voids ---
  getVoids() {
    return this._readList(this.KEYS.VOIDS).map((v) => ({
      ...v,
      trxRef: v.trxRef || v.receipt_no || '',
      amount: Number(v.amount ?? v.total ?? 0),
      date: v.date || (v.created_at ? new Date(v.created_at).toLocaleString('id-ID') : ''),
    }));
  },

  addVoidReturn(trxRef, reason, amount, petugas = 'Petugas', shift = 'Pagi', items = []) {
    const payload = {
      client_void_id: 'VOID-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      receipt_no: String(trxRef || ''),
      shift,
      petugas,
      device_id: this.getDeviceId(),
      reason: String(reason || ''),
      total: Number(amount || 0),
      items: Array.isArray(items) ? items : [],
    };
    const localItem = {
      id: payload.client_void_id,
      trxRef: payload.receipt_no,
      reason: payload.reason,
      amount: payload.total,
      petugas,
      shift,
      date: new Date().toLocaleString('id-ID'),
    };
    const list = this.getVoids();
    list.unshift(localItem);
    this._writeList(this.KEYS.VOIDS, list);

    this._request('voids?on_conflict=client_void_id', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch(() => {
      this.enqueueOutbox({ type: 'void', payload });
    });

    return localItem;
  },

  // --- Attendance ---
  getAttendanceLogs() {
    return this._readList(this.KEYS.ATTENDANCE).map((a) => ({
      ...a,
      employeeId: a.employeeId || a.user_code || '',
      employeeName: a.employeeName || a.name || '',
      status: a.status || a.event_type || 'Masuk',
      date: a.date || (a.created_at ? new Date(a.created_at).toLocaleString('id-ID') : ''),
    }));
  },

  addAttendance(employeeId, shift, status, note = '') {
    const user = this.getUsers().find((u) => u.id === employeeId || u.username === employeeId);
    const payload = {
      client_att_id: 'ATT-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      user_code: user?.id || String(employeeId || ''),
      name: user?.name || String(employeeId || ''),
      role: user?.role || '',
      shift,
      event_type: status,
      device_id: this.getDeviceId(),
      note: String(note || ''),
    };
    const localItem = {
      id: payload.client_att_id,
      employeeId: payload.user_code,
      employeeName: payload.name,
      shift,
      status,
      note: payload.note,
      date: new Date().toLocaleString('id-ID'),
    };
    const list = this.getAttendanceLogs();
    list.unshift(localItem);
    this._writeList(this.KEYS.ATTENDANCE, list);

    this._request('attendance?on_conflict=client_att_id', {
      method: 'POST',
      body: JSON.stringify(payload),
    }).catch(() => {
      this.enqueueOutbox({ type: 'attendance', payload });
    });

    return localItem;
  },

  // --- Backup / Restore JSON ---
  exportBackup() {
    const data = {
      exportedAt: new Date().toISOString(),
      settings: this.getSettings(),
      users: this.getUsers(),
      products: this.getProducts(),
      transactions: this.getTransactions(),
      closings: this.getClosings(),
      voids: this.getVoids(),
      attendance: this.getAttendanceLogs(),
      opname: this.getOpnameLogs(),
      outbox: this.getOutbox(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kedai-lampung-backup-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  importBackup(jsonText) {
    try {
      const data = JSON.parse(jsonText);
      if (!data || typeof data !== 'object') return false;
      if (data.settings) localStorage.setItem(this.KEYS.SETTINGS, JSON.stringify({ ...this.DEFAULT_SETTINGS, ...data.settings }));
      if (Array.isArray(data.users)) this.saveUsers(data.users);
      if (Array.isArray(data.products)) this.saveProducts(data.products);
      if (Array.isArray(data.transactions)) this.saveTransactions(data.transactions);
      if (Array.isArray(data.closings)) this.saveClosings(data.closings);
      if (Array.isArray(data.voids)) this._writeList(this.KEYS.VOIDS, data.voids);
      if (Array.isArray(data.attendance)) this._writeList(this.KEYS.ATTENDANCE, data.attendance);
      if (Array.isArray(data.opname)) this._writeList(this.KEYS.OPNAME, data.opname);
      if (Array.isArray(data.outbox)) this.saveOutbox(data.outbox);
      return true;
    } catch (_) {
      return false;
    }
  },

  // --- Outbox offline queue ---
  getOutbox() {
    return this._readList(this.KEYS.OUTBOX);
  },

  saveOutbox(list) {
    this._writeList(this.KEYS.OUTBOX, list);
  },

  enqueueOutbox(entry) {
    const queue = this.getOutbox();
    queue.push({
      id: entry.id || ('out-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7)),
      type: entry.type,
      payload: entry.payload,
      createdAt: new Date().toISOString(),
    });
    this.saveOutbox(queue);
  },

  // --- Supabase REST & RPC ---
  async _request(path, options = {}) {
    if (!SUPABASE_CONFIG.key || SUPABASE_CONFIG.key.startsWith('TEMPEL_')) {
      throw new Error('Publishable key belum diisi');
    }
    const url = `${SUPABASE_CONFIG.url}/rest/v1/${path}`;
    const res = await fetch(url, {
      ...options,
      headers: {
        apikey: SUPABASE_CONFIG.key,
        Authorization: `Bearer ${SUPABASE_CONFIG.key}`,
        'Content-Type': 'application/json',
        Prefer: options.prefer || 'resolution=merge-duplicates,return=representation',
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Supabase ${res.status}: ${errText}`);
    }
    const text = await res.text();
    return text ? JSON.parse(text) : null;
  },

  async rpc(fnName, params = {}) {
    const res = await fetch(`${SUPABASE_CONFIG.url}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_CONFIG.key,
        Authorization: `Bearer ${SUPABASE_CONFIG.key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`RPC ${fnName} ${res.status}: ${errText}`);
    }
    return res.json();
  },

  async flushOutbox() {
    const queue = this.getOutbox();
    if (!queue.length) return { flushed: 0, remaining: 0 };

    const remaining = [];
    let flushed = 0;

    for (const item of queue) {
      try {
        if (item.type === 'transaction') {
          await this._request('transactions?on_conflict=client_tx_id', {
            method: 'POST',
            body: JSON.stringify(item.payload),
          });
        } else if (item.type === 'void') {
          await this._request('voids?on_conflict=client_void_id', {
            method: 'POST',
            body: JSON.stringify(item.payload),
          });
        } else if (item.type === 'attendance') {
          await this._request('attendance?on_conflict=client_att_id', {
            method: 'POST',
            body: JSON.stringify(item.payload),
          });
        } else if (item.type === 'product') {
          await this._request('products?on_conflict=id', {
            method: 'POST',
            body: JSON.stringify(item.payload),
          });
        } else if (item.type === 'settings') {
          await this._request('store_settings?on_conflict=id', {
            method: 'POST',
            body: JSON.stringify(item.payload),
          });
        }
        flushed++;
      } catch (_) {
        remaining.push(item);
      }
    }

    this.saveOutbox(remaining);
    return { flushed, remaining: remaining.length };
  },

  async pullFromCloud() {
    await this.flushOutbox();

    const [products, settings, txs, closings] = await Promise.all([
      this._request('products?select=*&is_active=eq.true&order=name.asc', { method: 'GET' }),
      this._request('store_settings?select=*&id=eq.default', { method: 'GET' }),
      this._request('transactions?select=*&order=created_at.desc&limit=300', { method: 'GET' }),
      this._request('closings?select=*&order=closed_at.desc&limit=100', { method: 'GET' }),
    ]);

    if (Array.isArray(products)) {
      this.saveProducts(
        products.map((p) => ({
          ...p,
          minStock: Number(p.min_stock ?? p.minStock ?? 0),
          recipes: Array.isArray(p.recipes) ? p.recipes : [],
        }))
      );
    }
    if (Array.isArray(settings) && settings[0]) {
      const s = settings[0];
      localStorage.setItem(
        this.KEYS.SETTINGS,
        JSON.stringify({
          ...this.DEFAULT_SETTINGS,
          id: 'default',
          storeName: s.store_name || this.DEFAULT_SETTINGS.storeName,
          storePhone: s.store_phone || this.DEFAULT_SETTINGS.storePhone,
          storeAddress: s.store_address || this.DEFAULT_SETTINGS.storeAddress,
          storeNpwp: s.store_npwp || this.DEFAULT_SETTINGS.storeNpwp,
          taxPercent: Number(s.tax_percent ?? 0),
          receiptFooter: s.receipt_footer || this.DEFAULT_SETTINGS.receiptFooter,
        })
      );
    }
    if (Array.isArray(txs)) {
      this.saveTransactions(txs);
    }
    if (Array.isArray(closings)) {
      this.saveClosings(closings);
    }

    return { products, settings: settings?.[0] || null, transactions: txs, closings };
  },

  async executeClerek({ closingCode, shift, petugas, cashActual = null, note = '' }) {
    await this.flushOutbox();
    const res = await this.rpc('execute_clerek_shift', {
      p_closing_code: closingCode,
      p_shift: shift,
      p_petugas: petugas,
      p_device_id: this.getDeviceId(),
      p_cash_actual: cashActual,
      p_note: note,
    });

    const updated = this.getTransactions().map((tx) =>
      tx.shift === shift && !tx.closedByClerek
        ? { ...tx, closedByClerek: true, closed_by_clerek: true, closing_code: closingCode }
        : tx
    );
    this.saveTransactions(updated);
    return res;
  },
};

DB.init();

window.addEventListener('online', () => {
  DB.flushOutbox().catch(() => {});
});
