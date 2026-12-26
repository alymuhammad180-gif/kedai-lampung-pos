const DB_KEYS = {
  USERS: 'pos_local_users',
  SESSION: 'pos_local_session',
  PRODUCTS: 'pos_local_products',
  TRANSACTIONS: 'pos_local_transactions',
  OPNAME: 'pos_local_opname',
  ATTENDANCE: 'pos_local_attendance',
  CLOSINGS: 'pos_local_closings',
  VOIDS: 'pos_local_voids',
  SETTINGS: 'pos_local_settings'
};

const SHEET_API_URL = 'https://script.google.com/macros/s/AKfycbxzofqHDcT_z6L6t_nVYK4WB2FXibP0hacwDCT1AGpiMHxLDcWIWvq_Jay7Gg0vXFV2/exec';

const DB = {
  _syncTimer: null,
  _initialSyncPromise: null,
  _pushQueue: Promise.resolve(),

  _fetchWithTimeout(url, options = {}, timeoutMs = 10000) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    const finalOptions = controller ? { ...options, signal: controller.signal } : options;
    return fetch(url, finalOptions).finally(() => {
      if (timer) clearTimeout(timer);
    });
  },

  init() {
    if (!localStorage.getItem(DB_KEYS.USERS)) {
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.PRODUCTS)) {
      localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.TRANSACTIONS)) {
      localStorage.setItem(DB_KEYS.TRANSACTIONS, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.OPNAME)) {
      localStorage.setItem(DB_KEYS.OPNAME, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.ATTENDANCE)) {
      localStorage.setItem(DB_KEYS.ATTENDANCE, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.CLOSINGS)) {
      localStorage.setItem(DB_KEYS.CLOSINGS, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.VOIDS)) {
      localStorage.setItem(DB_KEYS.VOIDS, JSON.stringify([]));
    }
    if (!localStorage.getItem(DB_KEYS.SETTINGS)) {
      localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify({}));
    }

    this._initialSyncPromise = this.syncFromServer();
  },

  waitForInitialSync(timeoutMs = 3500) {
    if (!this._initialSyncPromise) {
      return Promise.resolve(false);
    }
    return Promise.race([
      this._initialSyncPromise,
      new Promise(resolve => setTimeout(() => resolve(false), timeoutMs))
    ]);
  },

  _mergeById(serverList, localList) {
    const map = new Map();
    (Array.isArray(serverList) ? serverList : []).forEach(item => {
      if (item && item.id) map.set(item.id, item);
    });
    (Array.isArray(localList) ? localList : []).forEach(item => {
      if (item && item.id && !map.has(item.id)) map.set(item.id, item);
    });
    return Array.from(map.values());
  },

  _applyServerData(serverData) {
    if (!serverData || typeof serverData !== 'object') return;

    if (Array.isArray(serverData.users) && serverData.users.length) {
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(serverData.users));
    }

    if (Array.isArray(serverData.products)) {
      const localProducts = this.getProducts();
      const merged = serverData.products.length === 0 && localProducts.length > 0
        ? localProducts
        : this._mergeById(serverData.products, localProducts);
      localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(merged));
    }

    if (Array.isArray(serverData.transactions)) {
      const localTx = this.getTransactions();
      const merged = serverData.transactions.length === 0 && localTx.length > 0
        ? localTx
        : this._mergeById(serverData.transactions, localTx);
      localStorage.setItem(DB_KEYS.TRANSACTIONS, JSON.stringify(merged));
    }

    if (Array.isArray(serverData.opname_logs)) {
      const merged = this._mergeById(serverData.opname_logs, this.getOpnameLogs());
      localStorage.setItem(DB_KEYS.OPNAME, JSON.stringify(merged));
    }

    if (Array.isArray(serverData.attendance_logs)) {
      const merged = this._mergeById(serverData.attendance_logs, this.getAttendanceLogs());
      localStorage.setItem(DB_KEYS.ATTENDANCE, JSON.stringify(merged));
    }

    if (Array.isArray(serverData.closings)) {
      const merged = this._mergeById(serverData.closings, this.getClosings());
      localStorage.setItem(DB_KEYS.CLOSINGS, JSON.stringify(merged));
    }

    if (Array.isArray(serverData.voids)) {
      const merged = this._mergeById(serverData.voids, this.getVoids());
      localStorage.setItem(DB_KEYS.VOIDS, JSON.stringify(merged));
    }

    if (serverData.settings && typeof serverData.settings === 'object' && Object.keys(serverData.settings).length) {
      localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(serverData.settings));
    }
  },

  _collectPayload() {
    return {
      users: this.getUsers(),
      products: this.getProducts(),
      transactions: this.getTransactions(),
      opname_logs: this.getOpnameLogs(),
      attendance_logs: this.getAttendanceLogs(),
      closings: this.getClosings(),
      voids: this.getVoids(),
      settings: this.getSettings()
    };
  },

  async syncFromServer() {
    try {
      const res = await this._fetchWithTimeout(
        `${SHEET_API_URL}?t=${Date.now()}`,
        { cache: 'no-store', redirect: 'follow' }
      );
      if (!res.ok) return false;
      const json = await res.json();
      if (json && json.ok && json.data) {
        this._applyServerData(json.data);
        return true;
      }
    } catch (err) {
      console.warn('Gagal sinkron dari server:', err);
    }
    return false;
  },

  async pushToServer(partialOrFull = null) {
    const run = async () => {
      try {
        const full = this._collectPayload();
        const source = partialOrFull && typeof partialOrFull === 'object' ? partialOrFull : full;
        const payload = {};

        Object.keys(source).forEach(key => {
          const val = source[key];
          if (val === undefined) return;
          if (Array.isArray(val) && val.length === 0 && Array.isArray(full[key]) && full[key].length > 0) {
            payload[key] = full[key];
          } else {
            payload[key] = val;
          }
        });

        const res = await this._fetchWithTimeout(SHEET_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({ data: payload }),
          redirect: 'follow'
        }, 12000);

        if (!res.ok) return false;
        const json = await res.json();
        if (json && json.ok && json.data && !partialOrFull) {
          this._applyServerData(json.data);
        }
        return Boolean(json && json.ok);
      } catch (err) {
        console.warn('Gagal kirim data ke server:', err);
        return false;
      }
    };

    this._pushQueue = this._pushQueue.then(run, run);
    return this._pushQueue;
  },

  schedulePush(partialData = null) {
    clearTimeout(this._syncTimer);
    this._syncTimer = setTimeout(() => {
      this.pushToServer(partialData);
    }, 150);
  },

  getSettings() {
    return JSON.parse(localStorage.getItem(DB_KEYS.SETTINGS) || '{}');
  },

  saveSettings(data) {
    const current = this.getSettings();
    const updated = { ...current, ...data };
    localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(updated));
    this.schedulePush({ settings: updated });
    return updated;
  },

  getUsers() {
    return JSON.parse(localStorage.getItem(DB_KEYS.USERS) || '[]');
  },

  saveUsers(users) {
    localStorage.setItem(DB_KEYS.USERS, JSON.stringify(users));
    this.schedulePush({ users });
  },

  addUser(name, username, role, pin) {
    const users = this.getUsers();
    const cleanUsername = String(username || name).trim().toLowerCase();
    const newUser = {
      id: 'USR-' + Date.now(),
      name: name.trim(),
      username: cleanUsername,
      role: role,
      pin: String(pin).trim()
    };
    users.push(newUser);
    this.saveUsers(users);
    return newUser;
  },

  deleteUser(id) {
    let users = this.getUsers();
    const target = users.find(u => u.id === id);
    const ownerCount = users.filter(u => u.role === 'owner').length;
    if (target && target.role === 'owner' && ownerCount <= 1) {
      alert('Minimal harus ada 1 akun Owner aktif!');
      return false;
    }
    users = users.filter(u => u.id !== id);
    this.saveUsers(users);
    return true;
  },

  getProducts() {
    return JSON.parse(localStorage.getItem(DB_KEYS.PRODUCTS) || '[]');
  },

  saveProducts(products) {
    localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(products));
    this.schedulePush({ products });
  },

  addProduct(item) {
    const products = this.getProducts();
    const newItem = {
      id: 'PRD-' + Date.now(),
      plu: String(item.plu || '').trim(),
      name: String(item.name || '').trim(),
      category: String(item.category || 'Umum').trim(),
      promo: String(item.promo || '').trim(),
      type: String(item.type || 'produk').trim(),
      price: Number(item.price) || 0,
      stock: Number(item.stock) || 0,
      unit: String(item.unit || 'Pcs').trim(),
      minStock: Math.max(0, Number(item.minStock) || 0),
      recipes: Array.isArray(item.recipes) ? item.recipes : []
    };
    products.push(newItem);
    this.saveProducts(products);
    return newItem;
  },

  deleteProduct(id) {
    const products = this.getProducts().filter(p => p.id !== id);
    this.saveProducts(products);
  },

  recordStockOpname(productId, actualStock, note, petugas) {
    const products = this.getProducts();
    const idx = products.findIndex(p => p.id === productId);
    if (idx === -1) return null;

    const systemStock = Number(products[idx].stock) || 0;
    const realStock = Math.max(0, Number(actualStock) || 0);
    const diff = realStock - systemStock;

    products[idx].stock = realStock;
    localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(products));

    const logItem = {
      id: 'OPN-' + Date.now(),
      date: new Date().toLocaleString('id-ID'),
      productId: products[idx].id,
      plu: products[idx].plu,
      productName: products[idx].name,
      type: products[idx].type,
      systemStock: systemStock,
      actualStock: realStock,
      diff: diff,
      note: String(note || '').trim(),
      petugas: petugas || '-'
    };

    const logs = this.getOpnameLogs();
    logs.unshift(logItem);
    localStorage.setItem(DB_KEYS.OPNAME, JSON.stringify(logs));
    this.pushToServer({ products, opname_logs: logs });
    return logItem;
  },

  getOpnameLogs() {
    return JSON.parse(localStorage.getItem(DB_KEYS.OPNAME) || '[]');
  },

  getAttendanceLogs() {
    return JSON.parse(localStorage.getItem(DB_KEYS.ATTENDANCE) || '[]');
  },

  addAttendance(employeeId, shift, status, note) {
    const users = this.getUsers();
    const emp = users.find(u => u.id === employeeId) || users[0] || { id: '-', name: 'Karyawan', role: 'kasir' };
    const entry = {
      id: 'ABS-' + Date.now(),
      date: new Date().toLocaleString('id-ID'),
      employeeId: emp.id,
      employeeName: emp.name,
      role: emp.role,
      shift: shift || 'Pagi',
      status: status || 'Masuk',
      note: String(note || '').trim()
    };
    const logs = this.getAttendanceLogs();
    logs.unshift(entry);
    localStorage.setItem(DB_KEYS.ATTENDANCE, JSON.stringify(logs));
    this.pushToServer({ attendance_logs: logs });
    return entry;
  },

  getTransactions() {
    return JSON.parse(localStorage.getItem(DB_KEYS.TRANSACTIONS) || '[]');
  },

  saveTransactions(list) {
    const safeList = Array.isArray(list) ? list : [];
    localStorage.setItem(DB_KEYS.TRANSACTIONS, JSON.stringify(safeList));
    this.schedulePush({ transactions: safeList });
  },

  addTransaction(txPayload) {
    const transactions = this.getTransactions();
    const products = this.getProducts();
    const byId = new Map(products.map(p => [p.id, p]));
    const byPlu = new Map(products.map(p => [String(p.plu || '').trim().toLowerCase(), p]));

    const cleanItems = (txPayload.items || []).filter(i => !i.isNameHeader);

    cleanItems.forEach(cartItem => {
      const qtyUsed = Number(cartItem.qty) || 0;
      if (qtyUsed <= 0) return;

      const prod =
        byId.get(cartItem.id) ||
        byPlu.get(String(cartItem.plu || '').trim().toLowerCase());
      if (!prod) return;

      const currentStock = Number(prod.stock) || 0;
      prod.stock = Math.max(0, Number((currentStock - qtyUsed).toFixed(4)));

      if (Array.isArray(prod.recipes) && prod.recipes.length) {
        prod.recipes.forEach(rec => {
          const perUnitQty = Number(rec.qty) || 0;
          if (perUnitQty <= 0) return;
          const racikanProd = byId.get(rec.racikanId);
          if (racikanProd) {
            const rStock = Number(racikanProd.stock) || 0;
            racikanProd.stock = Math.max(0, Number((rStock - perUnitQty * qtyUsed).toFixed(4)));
          }
        });
      }
    });

    const record = {
      id: 'TRX-' + Date.now(),
      date: new Date().toLocaleString('id-ID'),
      shift: txPayload.shift || 'Pagi',
      petugas: txPayload.petugas || '-',
      paymentMethod: txPayload.paymentMethod || 'Tunai',
      subtotal: Number(txPayload.subtotal) || 0,
      tax: Number(txPayload.tax) || 0,
      total: Number(txPayload.total) || 0,
      cashPaid: Number(txPayload.cashPaid) || 0,
      change: Number(txPayload.change) || 0,
      items: cleanItems
    };

    transactions.unshift(record);
    localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(products));
    localStorage.setItem(DB_KEYS.TRANSACTIONS, JSON.stringify(transactions));
    this.pushToServer({ products, transactions });
    return record;
  },

  getClosings() {
    return JSON.parse(localStorage.getItem(DB_KEYS.CLOSINGS) || '[]');
  },

  addClosing(closingData) {
    const logs = this.getClosings();
    const entry = {
      id: 'CLK-' + Date.now(),
      closedAt: new Date().toLocaleString('id-ID'),
      ...closingData
    };
    logs.unshift(entry);
    localStorage.setItem(DB_KEYS.CLOSINGS, JSON.stringify(logs));
    this.pushToServer({ closings: logs });
    return entry;
  },

  getVoids() {
    return JSON.parse(localStorage.getItem(DB_KEYS.VOIDS) || '[]');
  },

  addVoidReturn(trxRef, reason, amount, petugas, shift) {
    const entry = {
      id: 'VR-' + Date.now(),
      date: new Date().toLocaleString('id-ID'),
      trxRef: String(trxRef || '').trim(),
      reason: String(reason || '').trim(),
      amount: Math.max(0, Number(amount) || 0),
      petugas: petugas || '-',
      shift: shift || '-'
    };
    const logs = this.getVoids();
    logs.unshift(entry);
    localStorage.setItem(DB_KEYS.VOIDS, JSON.stringify(logs));
    this.pushToServer({ voids: logs });
    return entry;
  },

  setSession(user, shift) {
    const sessionData = {
      user: user,
      shift: shift || 'Pagi',
      loginAt: new Date().toLocaleString('id-ID')
    };
    localStorage.setItem(DB_KEYS.SESSION, JSON.stringify(sessionData));
  },

  getSession() {
    const raw = localStorage.getItem(DB_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  },

  clearSession() {
    localStorage.removeItem(DB_KEYS.SESSION);
  },

  exportBackup() {
    const backup = {
      exportedAt: new Date().toISOString(),
      settings: this.getSettings(),
      users: this.getUsers(),
      products: this.getProducts(),
      transactions: this.getTransactions(),
      opname: this.getOpnameLogs(),
      attendance: this.getAttendanceLogs(),
      closings: this.getClosings(),
      voids: this.getVoids()
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-pos-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async importBackup(jsonText) {
    try {
      const data = JSON.parse(jsonText);
      if (!Array.isArray(data.users)) throw new Error('Format file tidak valid');
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(data.users));
      if (data.settings && typeof data.settings === 'object') localStorage.setItem(DB_KEYS.SETTINGS, JSON.stringify(data.settings));
      if (Array.isArray(data.products)) localStorage.setItem(DB_KEYS.PRODUCTS, JSON.stringify(data.products));
      if (Array.isArray(data.transactions)) localStorage.setItem(DB_KEYS.TRANSACTIONS, JSON.stringify(data.transactions));
      if (Array.isArray(data.opname)) localStorage.setItem(DB_KEYS.OPNAME, JSON.stringify(data.opname));
      if (Array.isArray(data.attendance)) localStorage.setItem(DB_KEYS.ATTENDANCE, JSON.stringify(data.attendance));
      if (Array.isArray(data.closings)) localStorage.setItem(DB_KEYS.CLOSINGS, JSON.stringify(data.closings));
      if (Array.isArray(data.voids)) localStorage.setItem(DB_KEYS.VOIDS, JSON.stringify(data.voids));
      await this.pushToServer();
      return true;
    } catch (e) {
      alert('Gagal memulihkan backup: ' + e.message);
      return false;
    }
  }
};

DB.init();
