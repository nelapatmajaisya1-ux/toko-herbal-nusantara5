const STORAGE_KEYS = {
  users: 'hn_users',
  currentUser: 'hn_current_user',
  products: 'hn_products',
  categories: 'hn_categories',
  brands: 'hn_brands',
  cart: 'hn_cart',
  orders: 'hn_orders',
  coupons: 'hn_coupons',
  shippings: 'hn_shippings',
  stockLogs: 'hn_stock_logs',
  activityLogs: 'hn_activity_logs',
  settings: 'hn_settings'
};

const loadJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) || JSON.parse(JSON.stringify(fallback));
  } catch {
    return JSON.parse(JSON.stringify(fallback));
  }
};

let state = {
  users: loadJson(STORAGE_KEYS.users, DEFAULT_USERS),
  currentUser: loadJson(STORAGE_KEYS.currentUser, null),
  products: loadJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS),
  categories: loadJson(STORAGE_KEYS.categories, DEFAULT_CATEGORIES),
  brands: loadJson(STORAGE_KEYS.brands, DEFAULT_BRANDS),
  cart: loadJson(STORAGE_KEYS.cart, []),
  orders: loadJson(STORAGE_KEYS.orders, []),
  coupons: loadJson(STORAGE_KEYS.coupons, DEFAULT_COUPONS),
  shippings: loadJson(STORAGE_KEYS.shippings, DEFAULT_SHIPPINGS),
  stockLogs: loadJson(STORAGE_KEYS.stockLogs, []),
  activityLogs: loadJson(STORAGE_KEYS.activityLogs, []),
  settings: loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  customPhotoDataUrl: '',
  editingProductOriginalImage: ''
};

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const showToast = (msg) => {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
};

const saveState = () => {
  try {
    Object.keys(STORAGE_KEYS).forEach((k) => {
      if (state[k] !== undefined) {
        localStorage.setItem(STORAGE_KEYS[k], JSON.stringify(state[k]));
      }
    });
    return true;
  } catch {
    showToast('Penyimpanan browser penuh. Gunakan foto lebih kecil atau URL.');
    return false;
  }
};

function addActivityLog(action, detail) {
  state.activityLogs.unshift({
    id: Date.now() + Math.random(),
    time: new Date().toLocaleString('id-ID'),
    actor: state.currentUser ? state.currentUser.name : 'Admin',
    action,
    detail
  });
  state.activityLogs = state.activityLogs.slice(0, 60);
}

function compressImageFile(file, maxWidth = 520, quality = 0.78) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = reject;
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function updatePhotoPreview(src, labelText = 'Pratinjau foto produk') {
  document.getElementById('adminPhotoPreview').src = src || makeProductSvg('FOTO PRODUK', '#eef4eb', '#4f7958', '🌿');
  document.getElementById('adminPhotoSourceText').textContent = labelText;
}

function populateAdminSelects() {
  document.getElementById('adminProdCategory').innerHTML = state.categories.map(c => `<option value="${c}">${c}</option>`).join('');
  document.getElementById('adminProdBrand').innerHTML = state.brands.map(b => `<option value="${b}">${b}</option>`).join('');
  document.getElementById('stockProdSelect').innerHTML = state.products.map(p => `<option value="${p.id}">${p.name} (Stok: ${p.stock})</option>`).join('');
}

function switchAdminSection(sectionName) {
  document.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.adminSection === sectionName);
  });
  const sections = ['dashboard', 'products', 'master', 'inventory', 'orders', 'customers', 'promos', 'reports', 'logs', 'settings'];
  sections.forEach(s => {
    const el = document.getElementById('adminSection' + s.charAt(0).toUpperCase() + s.slice(1));
    if (el) el.style.display = s === sectionName ? 'block' : 'none';
  });

  const meta = {
    dashboard: ['Panel Operasional Toko Herbal Nusantara', 'Ringkasan statistik, pesanan terbaru, dan stok menipis.'],
    products: ['Produk & Varian', 'Kelola produk, foto produk sendiri (unggah/URL), harga promo, dan varian.'],
    master: ['Kategori & Produsen', 'Kelola kategori produk herbal dan daftar produsen/merek.'],
    inventory: ['Manajemen Stok', 'Sesuaikan stok masuk/keluar/opname dan pantau log pergerakan stok.'],
    orders: ['Pesanan & Pembayaran', 'Verifikasi pembayaran, perbarui status pesanan, dan input nomor resi.'],
    customers: ['Data Pelanggan', 'Kelola akun pelanggan dan status keaktifan akun.'],
    promos: ['Kupon & Pengiriman', 'Kelola kode diskon pelanggan dan layanan/tarif pengiriman.'],
    reports: ['Laporan Penjualan', 'Ringkasan omzet produk, cetak laporan, dan ekspor CSV.'],
    logs: ['Log Aktivitas', 'Riwayat tindakan admin pada sistem toko.'],
    settings: ['Pengaturan Toko', 'Ubah identitas kontak dan alamat toko.']
  };
  const [title, sub] = meta[sectionName] || meta.dashboard;
  document.getElementById('adminSectionTitle').textContent = title;
  document.getElementById('adminSectionSub').textContent = sub;
}

function resetAdminProductForm() {
  populateAdminSelects();
  document.getElementById('adminProdId').value = '';
  document.getElementById('adminFormTitle').textContent = '+ Tambah Produk Herbal, Varian & Foto';
  document.getElementById('adminProductForm').reset();
  document.getElementById('adminProdStock').value = '25';
  document.getElementById('adminProdVariants').value = '250g, 500g';
  document.getElementById('adminSaveProdBtn').textContent = 'Simpan Produk';
  document.getElementById('adminCancelEditBtn').style.display = 'none';
  state.customPhotoDataUrl = '';
  state.editingProductOriginalImage = '';
  updatePhotoPreview('', 'Belum ada foto unggahan — memakai ilustrasi otomatis');
}

function renderAdminOrders() {
  const wrap = document.getElementById('adminOrdersList');
  if (!state.orders.length) {
    wrap.innerHTML = '<p class="muted">Belum ada pesanan pelanggan masuk.</p>';
    return;
  }
  const statuses = ['Menunggu Pembayaran', 'Dibayar', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'];
  wrap.innerHTML = state.orders.map(o => `
    <div class="admin-order-card">
      <div class="admin-order-head">
        <div><strong>${o.id}</strong> • <span class="muted">${o.userEmail}</span></div>
        <span class="pill-tag" style="margin:0;">${o.status}</span>
      </div>
      <div class="muted" style="font-size:0.84rem;">${o.date} • Metode: ${o.method} • Total: <strong>${rupiah(o.total)}</strong></div>
      <div class="muted" style="font-size:0.84rem;">Alamat: ${o.address}</div>
      <div class="admin-order-controls">
        <select id="status-${o.id}">
          ${statuses.map(st => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
        </select>
        <input type="text" id="resi-${o.id}" value="${o.trackingNumber || ''}" placeholder="Nomor resi pengiriman..." style="max-width:210px;" />
        <button type="button" class="btn-primary" style="padding:7px 12px;font-size:0.82rem;" onclick="adminUpdateOrder('${o.id}')">Simpan Status</button>
      </div>
    </div>
  `).join('');
}

function renderAdmin() {
  populateAdminSelects();
  document.getElementById('adminCurrentName').textContent = state.currentUser ? state.currentUser.name : 'Administrator Herbal Nusantara';

  const paidRevenue = state.orders
    .filter(o => ['Dibayar', 'Diproses', 'Dikirim', 'Selesai'].includes(o.status))
    .reduce((s, o) => s + o.total, 0);
  const needProcess = state.orders.filter(o => ['Menunggu Pembayaran', 'Dibayar', 'Diproses'].includes(o.status)).length;
  const activeCustomers = state.users.filter(u => u.role === 'customer' && u.status === 'active').length;
  const lowStockItems = state.products.filter(p => p.stock <= 10);

  document.getElementById('adminStats').innerHTML = `
    <div class="stat-card"><strong>${rupiah(paidRevenue)}</strong><span>Total Pendapatan</span></div>
    <div class="stat-card"><strong>${state.orders.length}</strong><span>Total Pesanan</span></div>
    <div class="stat-card"><strong>${needProcess}</strong><span>Perlu Diproses</span></div>
    <div class="stat-card"><strong>${activeCustomers}</strong><span>Pelanggan Aktif</span></div>
    <div class="stat-card"><strong>${lowStockItems.length}</strong><span>Varian Stok Menipis</span></div>
  `;

  document.getElementById('adminRecentOrdersBody').innerHTML = state.orders.length
    ? state.orders.slice(0, 5).map(o => `
      <tr>
        <td><strong>${o.id}</strong></td>
        <td>${o.userEmail}</td>
        <td><strong>${rupiah(o.total)}</strong></td>
        <td>${o.status}</td>
        <td><button type="button" class="btn-sm" onclick="switchAdminSection('orders')">Kelola</button></td>
      </tr>
    `).join('')
    : '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px;">Belum ada transaksi masuk.</td></tr>';

  document.getElementById('adminLowStockList').innerHTML = lowStockItems.length
    ? lowStockItems.map(p => `
      <div class="low-stock-row">
        <div><strong>${p.name}</strong><br /><small class="muted">${(p.variants || []).join(', ')}</small></div>
        <span class="low-stock-pill">Sisa ${p.stock}</span>
      </div>
    `).join('')
    : '<p class="muted" style="padding:12px 0;">Semua stok produk aman.</p>';

  document.getElementById('adminProductRows').innerHTML = state.products.map(p => `
    <tr>
      <td>
        <div class="admin-prod-cell">
          <img src="${p.image}" alt="${p.name}" />
          <div>
            <strong>${p.name}</strong>
            <div class="muted" style="font-size:0.75rem;">${p.category} • ${p.sku}</div>
          </div>
        </div>
      </td>
      <td>
        <div>${(p.variants || []).join(', ')}</div>
        <small class="muted">${p.brand || '-'}</small>
      </td>
      <td>
        <strong>${rupiah(p.discountPrice || p.price)}</strong>
        ${p.discountPrice ? `<div class="muted" style="font-size:0.74rem;text-decoration:line-through;">${rupiah(p.price)}</div>` : ''}
      </td>
      <td><strong>${p.stock}</strong></td>
      <td>
        <div class="row-actions">
          <button type="button" class="btn-sm" onclick="adminEditProduct(${p.id})">Edit</button>
          <button type="button" class="btn-danger-sm" onclick="adminDeleteProduct(${p.id})">Hapus</button>
        </div>
      </td>
    </tr>
  `).join('');

  document.getElementById('adminCategoryList').innerHTML = state.categories.map((c, idx) => `
    <div class="low-stock-row"><span>${c}</span><button type="button" class="btn-danger-sm" onclick="adminDeleteCategory(${idx})">Hapus</button></div>
  `).join('');

  document.getElementById('adminBrandList').innerHTML = state.brands.map((b, idx) => `
    <div class="low-stock-row"><span>${b}</span><button type="button" class="btn-danger-sm" onclick="adminDeleteBrand(${idx})">Hapus</button></div>
  `).join('');

  document.getElementById('adminStockLogs').innerHTML = state.stockLogs.length
    ? state.stockLogs.map(l => `<div class="low-stock-row"><div><strong>${l.productName}</strong> (${l.typeLabel})<br /><small class="muted">${l.time}</small></div><strong>${l.summary}</strong></div>`).join('')
    : '<p class="muted">Belum ada catatan pergerakan stok.</p>';

  renderAdminOrders();

  document.getElementById('adminCustomerRows').innerHTML = state.users.map(u => `
    <tr>
      <td><strong>${u.name}</strong></td>
      <td>${u.email}</td>
      <td>${u.role}</td>
      <td>${u.status || 'active'}</td>
      <td>${u.role === 'customer' ? `<button type="button" class="btn-sm" onclick="adminToggleCustomerStatus(${u.id})">Ubah Status</button>` : '<span class="muted">-</span>'}</td>
    </tr>
  `).join('');

  document.getElementById('adminCouponList').innerHTML = state.coupons.map((c, idx) => `
    <div class="low-stock-row">
      <div><strong>${c.code}</strong> — Diskon ${c.discountPct}% (${c.active ? 'Aktif' : 'Nonaktif'})</div>
      <div class="row-actions">
        <button type="button" class="btn-sm" onclick="adminToggleCoupon(${idx})">Toggle</button>
        <button type="button" class="btn-danger-sm" onclick="adminDeleteCoupon(${idx})">Hapus</button>
      </div>
    </div>
  `).join('');

  document.getElementById('adminShippingList').innerHTML = state.shippings.map((s, idx) => `
    <div class="low-stock-row">
      <div><strong>${s.courier}</strong> — ${rupiah(s.cost)}</div>
      <button type="button" class="btn-danger-sm" onclick="adminDeleteShipping(${idx})">Hapus</button>
    </div>
  `).join('');

  const totalSoldUnits = state.products.reduce((s, p) => s + p.sold, 0);
  const estOmzet = state.products.reduce((s, p) => s + p.sold * (p.discountPrice || p.price), 0);
  document.getElementById('adminReportSummary').innerHTML = `
    <div class="stat-card"><strong>${totalSoldUnits}</strong><span>Total Unit Terjual</span></div>
    <div class="stat-card"><strong>${rupiah(estOmzet)}</strong><span>Estimasi Omzet Produk</span></div>
  `;
  document.getElementById('adminReportRows').innerHTML = state.products.map(p => {
    const unitPrice = p.discountPrice || p.price;
    return `<tr><td>${p.name}</td><td>${p.sold}</td><td>${rupiah(unitPrice)}</td><td><strong>${rupiah(p.sold * unitPrice)}</strong></td></tr>`;
  }).join('');

  document.getElementById('adminActivityLogs').innerHTML = state.activityLogs.length
    ? state.activityLogs.map(a => `<div class="low-stock-row"><div><strong>${a.action}</strong> — ${a.detail}<br /><small class="muted">${a.actor} • ${a.time}</small></div></div>`).join('')
    : '<p class="muted">Belum ada log aktivitas.</p>';

  document.getElementById('setStoreName').value = state.settings.storeName;
  document.getElementById('setStoreWa').value = state.settings.phone;
  document.getElementById('setStoreEmail').value = state.settings.email;
  document.getElementById('setStoreAddress').value = state.settings.address;
}

function syncAdminFromStorage() {
  state.users = loadJson(STORAGE_KEYS.users, DEFAULT_USERS);
  state.currentUser = loadJson(STORAGE_KEYS.currentUser, null);
  state.products = loadJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
  state.categories = loadJson(STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
  state.brands = loadJson(STORAGE_KEYS.brands, DEFAULT_BRANDS);
  state.cart = loadJson(STORAGE_KEYS.cart, []);
  state.orders = loadJson(STORAGE_KEYS.orders, []);
  state.coupons = loadJson(STORAGE_KEYS.coupons, DEFAULT_COUPONS);
  state.shippings = loadJson(STORAGE_KEYS.shippings, DEFAULT_SHIPPINGS);
  state.stockLogs = loadJson(STORAGE_KEYS.stockLogs, []);
  state.activityLogs = loadJson(STORAGE_KEYS.activityLogs, []);
  state.settings = loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS);
  renderAdmin();
}

window.addEventListener('storage', (event) => {
  if (!event.key || !event.key.startsWith('hn_')) return;
  syncAdminFromStorage();
});

window.addEventListener('focus', syncAdminFromStorage);

window.adminEditProduct = (id) => {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  switchAdminSection('products');
  populateAdminSelects();
  document.getElementById('adminProdId').value = p.id;
  document.getElementById('adminFormTitle').textContent = `Edit Produk: ${p.name}`;
  document.getElementById('adminProdName').value = p.name;
  document.getElementById('adminProdSku').value = p.sku;
  document.getElementById('adminProdCategory').value = p.category;
  document.getElementById('adminProdBrand').value = p.brand || state.brands[0] || 'Herbal Nusantara';
  document.getElementById('adminProdPrice').value = p.price;
  document.getElementById('adminProdDiscount').value = p.discountPrice || '';
  document.getElementById('adminProdStock').value = p.stock;
  document.getElementById('adminProdVariants').value = (p.variants || ['250g']).join(', ');
  document.getElementById('adminProdDesc').value = p.description || '';
  document.getElementById('adminProdFile').value = '';
  document.getElementById('adminProdImageUrl').value = /^https?:\/\//i.test(p.image) ? p.image : '';
  state.customPhotoDataUrl = '';
  state.editingProductOriginalImage = p.image;
  updatePhotoPreview(p.image, 'Foto produk saat ini');
  document.getElementById('adminSaveProdBtn').textContent = 'Perbarui Produk';
  document.getElementById('adminCancelEditBtn').style.display = 'inline-flex';
  document.getElementById('adminProductForm').scrollIntoView({ behavior: 'smooth', block: 'start' });
};

window.adminDeleteProduct = (id) => {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  state.products = state.products.filter(x => x.id !== id);
  state.cart = state.cart.filter(i => i.productId !== id);
  addActivityLog('Hapus Produk', `Menghapus "${p.name}"`);
  saveState();
  renderAdmin();
  showToast(`Produk "${p.name}" dihapus.`);
};

window.adminDeleteCategory = (idx) => {
  const removed = state.categories.splice(idx, 1)[0];
  addActivityLog('Hapus Kategori', `Kategori "${removed}"`);
  saveState();
  renderAdmin();
};

window.adminDeleteBrand = (idx) => {
  const removed = state.brands.splice(idx, 1)[0];
  addActivityLog('Hapus Produsen', `Produsen "${removed}"`);
  saveState();
  renderAdmin();
};

window.adminToggleCustomerStatus = (userId) => {
  const u = state.users.find(x => x.id === userId);
  if (!u) return;
  u.status = u.status === 'active' ? 'inactive' : 'active';
  addActivityLog('Status Pelanggan', `${u.email} -> ${u.status}`);
  saveState();
  renderAdmin();
};

window.adminToggleCoupon = (idx) => {
  state.coupons[idx].active = !state.coupons[idx].active;
  addActivityLog('Status Kupon', `Kupon ${state.coupons[idx].code}`);
  saveState();
  renderAdmin();
};

window.adminDeleteCoupon = (idx) => {
  const c = state.coupons.splice(idx, 1)[0];
  addActivityLog('Hapus Kupon', `Kupon ${c.code}`);
  saveState();
  renderAdmin();
};

window.adminDeleteShipping = (idx) => {
  const s = state.shippings.splice(idx, 1)[0];
  addActivityLog('Hapus Pengiriman', `Kurir ${s.courier}`);
  saveState();
  renderAdmin();
};

window.adminUpdateOrder = (orderId) => {
  const order = state.orders.find(o => o.id === orderId);
  if (!order) return;
  order.status = document.getElementById(`status-${orderId}`).value;
  order.trackingNumber = document.getElementById(`resi-${orderId}`).value.trim();
  addActivityLog('Update Pesanan', `${orderId} -> ${order.status}`);
  saveState();
  renderAdmin();
  showToast(`Pesanan ${orderId} diperbarui.`);
};

document.addEventListener('DOMContentLoaded', () => {
  if (!state.currentUser || state.currentUser.role !== 'admin') {
    window.location.href = 'index.html';
    return;
  }

  resetAdminProductForm();
  switchAdminSection('dashboard');
  renderAdmin();

  document.querySelectorAll('.admin-nav-item').forEach(btn => {
    btn.addEventListener('click', () => {
      switchAdminSection(btn.dataset.adminSection);
      renderAdmin();
      if (window.innerWidth <= 860) {
        const target = document.getElementById('adminSectionTitle');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  document.querySelectorAll('[data-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      switchAdminSection(btn.dataset.jump);
      renderAdmin();
    });
  });

  const shell = document.getElementById('adminFullShell');
  document.getElementById('adminSidebarToggle').addEventListener('click', () => shell.classList.toggle('sidebar-collapsed'));
  document.getElementById('adminSidebarClose').addEventListener('click', () => shell.classList.toggle('sidebar-collapsed'));

  document.getElementById('adminLogoutBtn').addEventListener('click', () => {
    state.currentUser = null;
    saveState();
    window.location.href = 'index.html';
  });

  document.getElementById('adminProdFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      state.customPhotoDataUrl = compressed;
      document.getElementById('adminProdImageUrl').value = '';
      updatePhotoPreview(compressed, `File terpilih: ${file.name}`);
    } catch {
      showToast('Gagal membaca file gambar.');
    }
  });

  document.getElementById('adminProdImageUrl').addEventListener('input', (e) => {
    const url = e.target.value.trim();
    if (url) {
      state.customPhotoDataUrl = '';
      document.getElementById('adminProdFile').value = '';
      updatePhotoPreview(url, 'Menggunakan URL foto produk');
    } else if (!state.editingProductOriginalImage) {
      updatePhotoPreview('', 'Belum ada foto unggahan — memakai ilustrasi otomatis');
    }
  });

  document.getElementById('clearPhotoBtn').addEventListener('click', () => {
    state.customPhotoDataUrl = '';
    state.editingProductOriginalImage = '';
    document.getElementById('adminProdFile').value = '';
    document.getElementById('adminProdImageUrl').value = '';
    updatePhotoPreview('', 'Foto custom dihapus — akan memakai ilustrasi otomatis');
  });

  document.getElementById('adminCancelEditBtn').addEventListener('click', resetAdminProductForm);

  document.getElementById('adminProductForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const editId = Number(document.getElementById('adminProdId').value || 0);
    const name = document.getElementById('adminProdName').value.trim();
    const sku = document.getElementById('adminProdSku').value.trim();
    const category = document.getElementById('adminProdCategory').value;
    const brand = document.getElementById('adminProdBrand').value;
    const price = Number(document.getElementById('adminProdPrice').value);
    const discountRaw = Number(document.getElementById('adminProdDiscount').value);
    const discountPrice = discountRaw > 0 && discountRaw < price ? discountRaw : null;
    const stock = Math.max(0, Number(document.getElementById('adminProdStock').value));
    const variants = document.getElementById('adminProdVariants').value.split(',').map(v => v.trim()).filter(Boolean);
    const description = document.getElementById('adminProdDesc').value.trim();
    const urlVal = document.getElementById('adminProdImageUrl').value.trim();

    let finalImage = makeProductSvg(name, '#eef4eb', '#4f7958', '🌿');
    if (state.customPhotoDataUrl) finalImage = state.customPhotoDataUrl;
    else if (urlVal) finalImage = urlVal;
    else if (editId && state.editingProductOriginalImage) finalImage = state.editingProductOriginalImage;

    if (editId) {
      const p = state.products.find(x => x.id === editId);
      if (p) {
        Object.assign(p, { name, sku, category, brand, price, discountPrice, stock, variants: variants.length ? variants : ['250g'], description, image: finalImage });
      }
      addActivityLog('Edit Produk', `Memperbarui "${name}"`);
      if (!saveState()) return;
      showToast(`Produk "${name}" diperbarui.`);
    } else {
      state.products.unshift({
        id: Date.now(), sku, name, category, brand, price, discountPrice, stock,
        sold: 0, weight: variants[0] || '250g', variants: variants.length ? variants : ['250g'],
        keywords: [name.toLowerCase(), category.toLowerCase(), (brand || '').toLowerCase(), 'herbal'],
        image: finalImage, description
      });
      addActivityLog('Tambah Produk', `Menambahkan "${name}"`);
      if (!saveState()) {
        state.products.shift();
        return;
      }
      showToast(`Produk "${name}" ditambahkan!`);
    }

    renderAdmin();
    resetAdminProductForm();
  });

  document.getElementById('addCategoryForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = document.getElementById('newCategoryName').value.trim();
    if (!val || state.categories.includes(val)) return;
    state.categories.push(val);
    addActivityLog('Tambah Kategori', val);
    saveState();
    e.target.reset();
    renderAdmin();
  });

  document.getElementById('addBrandForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const val = document.getElementById('newBrandName').value.trim();
    if (!val || state.brands.includes(val)) return;
    state.brands.push(val);
    addActivityLog('Tambah Produsen', val);
    saveState();
    e.target.reset();
    renderAdmin();
  });

  document.getElementById('stockAdjustForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const prodId = Number(document.getElementById('stockProdSelect').value);
    const type = document.getElementById('stockTypeSelect').value;
    const qty = Math.max(0, Number(document.getElementById('stockQtyInput').value));
    const p = state.products.find(x => x.id === prodId);
    if (!p) return;

    let typeLabel = 'Masuk (+)', summary = `+${qty}`;
    if (type === 'in') p.stock += qty;
    else if (type === 'out') { p.stock = Math.max(0, p.stock - qty); typeLabel = 'Keluar (-)'; summary = `-${qty}`; }
    else { p.stock = qty; typeLabel = 'Set Stok (=)'; summary = `= ${qty}`; }

    state.stockLogs.unshift({ id: Date.now(), time: new Date().toLocaleString('id-ID'), productName: p.name, typeLabel, summary });
    addActivityLog('Penyesuaian Stok', `${p.name} (${summary})`);
    saveState();
    renderAdmin();
    showToast(`Stok ${p.name} menjadi ${p.stock}.`);
  });

  document.getElementById('addCustomerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('custNameInput').value.trim();
    const email = document.getElementById('custEmailInput').value.trim();
    if (state.users.some(u => u.email === email)) return showToast('Email sudah terdaftar.');
    state.users.push({ id: Date.now(), name, email, password: 'password', role: 'customer', status: 'active' });
    addActivityLog('Tambah Pelanggan', `${name} (${email})`);
    saveState();
    e.target.reset();
    renderAdmin();
    showToast('Pelanggan ditambahkan.');
  });

  document.getElementById('addCouponForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = document.getElementById('couponCodeInput').value.trim().toUpperCase();
    const discountPct = Number(document.getElementById('couponPctInput').value);
    if (!code) return;
    const existing = state.coupons.find(c => c.code === code);
    if (existing) existing.discountPct = discountPct;
    else state.coupons.push({ code, discountPct, active: true });
    addActivityLog('Simpan Kupon', `${code} (${discountPct}%)`);
    saveState();
    e.target.reset();
    renderAdmin();
    showToast(`Kupon ${code} tersimpan.`);
  });

  document.getElementById('addShippingForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const courier = document.getElementById('shipNameInput').value.trim();
    const cost = Math.max(0, Number(document.getElementById('shipCostInput').value));
    state.shippings.push({ id: Date.now(), courier, cost, active: true });
    addActivityLog('Tambah Pengiriman', `${courier} (${rupiah(cost)})`);
    saveState();
    e.target.reset();
    renderAdmin();
    showToast('Jasa pengiriman ditambahkan.');
  });

  document.getElementById('exportCsvBtn').addEventListener('click', () => {
    const header = ['SKU', 'Nama Produk', 'Kategori', 'Terjual', 'Harga Satuan', 'Estimasi Omzet'];
    const rows = state.products.map(p => {
      const unit = p.discountPrice || p.price;
      return [p.sku, `"${p.name}"`, `"${p.category}"`, p.sold, unit, p.sold * unit].join(',');
    });
    const blob = new Blob([[header.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'laporan-penjualan-herbal-nusantara.csv';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('storeSettingsForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.settings = {
      storeName: document.getElementById('setStoreName').value.trim(),
      phone: document.getElementById('setStoreWa').value.trim(),
      email: document.getElementById('setStoreEmail').value.trim(),
      address: document.getElementById('setStoreAddress').value.trim()
    };
    addActivityLog('Pengaturan Toko', 'Memperbarui identitas toko');
    saveState();
    showToast('Pengaturan toko disimpan.');
  });

  document.getElementById('resetDemoBtn').addEventListener('click', () => {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    state = {
      users: JSON.parse(JSON.stringify(DEFAULT_USERS)),
      currentUser: JSON.parse(JSON.stringify(DEFAULT_USERS[0])),
      products: JSON.parse(JSON.stringify(DEFAULT_PRODUCTS)),
      categories: JSON.parse(JSON.stringify(DEFAULT_CATEGORIES)),
      brands: JSON.parse(JSON.stringify(DEFAULT_BRANDS)),
      cart: [],
      orders: [],
      coupons: JSON.parse(JSON.stringify(DEFAULT_COUPONS)),
      shippings: JSON.parse(JSON.stringify(DEFAULT_SHIPPINGS)),
      stockLogs: [],
      activityLogs: [],
      settings: JSON.parse(JSON.stringify(DEFAULT_SETTINGS)),
      customPhotoDataUrl: '',
      editingProductOriginalImage: ''
    };
    saveState();
    renderAdmin();
    resetAdminProductForm();
    showToast('Data demo berhasil direset.');
  });
});