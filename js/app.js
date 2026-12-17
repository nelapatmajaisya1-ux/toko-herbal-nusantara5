const STORAGE_KEYS = {
  users: 'hn_users',
  currentUser: 'hn_current_user',
  products: '',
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
  settings: loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS),
  couponDiscountPct: 0,
  appliedCouponCode: '',
  pendingOrderId: null
};

const saveState = () => {
  try {
    localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(state.users));
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(state.currentUser));
    localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(state.products));
    localStorage.setItem(STORAGE_KEYS.categories, JSON.stringify(state.categories));
    localStorage.setItem(STORAGE_KEYS.brands, JSON.stringify(state.brands));
    localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(state.cart));
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(state.orders));
    localStorage.setItem(STORAGE_KEYS.coupons, JSON.stringify(state.coupons));
    localStorage.setItem(STORAGE_KEYS.shippings, JSON.stringify(state.shippings));
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(state.settings));
    return true;
  } catch {
    showToast('Penyimpanan browser penuh.');
    return false;
  }
};

const rupiah = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const showToast = (msg) => {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  setTimeout(() => el.classList.remove('show'), 2600);
};

const openModal = (id) => document.getElementById(id).classList.add('open');
const closeModal = (id) => document.getElementById(id).classList.remove('open');

// SPLASH SCREEN
window.addEventListener('load', () => {
  setTimeout(() => {
    document.getElementById('opening-splash').classList.add('hide');
  }, 1900);
});

// STORE SETTINGS & NAV
function applyStoreSettings() {
  const s = state.settings;
  document.getElementById('storeBrandTitle').innerHTML = s.storeName.replace(/Herbal\s*/i, 'Herbal <strong>') + (s.storeName.includes('Herbal') ? '</strong>' : '');
  document.getElementById('footerStoreName').textContent = `🌿 ${s.storeName}`;
  document.getElementById('footerStoreAddress').textContent = s.address;
  document.getElementById('footerEmail').textContent = `Email: ${s.email}`;
  document.getElementById('footerWa').textContent = `WhatsApp: ${s.phone}`;
  const activeCoupons = state.coupons.filter(c => c.active).map(c => c.code);
  document.getElementById('heroPromoText').innerHTML = activeCoupons.length
    ? `Gunakan kode kupon: <strong>${activeCoupons.join(', ')}</strong> saat checkout.`
    : 'Promo spesial produk herbal pilihan tersedia hari ini.';
}

function updateNav() {
  const authBtn = document.getElementById('authBtn');
  const ordersBtn = document.getElementById('ordersBtn');
  const adminBtn = document.getElementById('adminBtn');
  const cartCount = document.getElementById('cartCount');

  cartCount.textContent = state.cart.reduce((sum, i) => sum + i.qty, 0);

  if (state.currentUser) {
    authBtn.textContent = `Keluar (${state.currentUser.name.split(' ')[0]})`;
    ordersBtn.style.display = 'inline-flex';
    adminBtn.style.display = state.currentUser.role === 'admin' ? 'inline-flex' : 'none';
  } else {
    authBtn.textContent = 'Masuk';
    ordersBtn.style.display = 'none';
    adminBtn.style.display = 'none';
  }
}

function populateCategories() {
  const sel = document.getElementById('categoryFilter');
  const prevVal = sel.value;
  sel.innerHTML = '<option value="all">Semua Kategori</option>' +
    state.categories.map(c => `<option value="${c}">${c}</option>`).join('');
  if ([...sel.options].some(o => o.value === prevVal)) sel.value = prevVal;
}

function populateShippingSelect() {
  const sel = document.getElementById('shipMethodSelect');
  const activeShips = state.shippings.filter(s => s.active);
  if (!activeShips.length) {
    sel.innerHTML = '<option value="12000">Pengiriman Standar — Rp 12.000</option>';
    return;
  }
  sel.innerHTML = activeShips.map(s =>
    `<option value="${s.cost}">${s.courier} — ${rupiah(s.cost)}</option>`
  ).join('');
}

function renderProducts() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const cat = document.getElementById('categoryFilter').value;
  const sort = document.getElementById('sortFilter').value;

  let list = state.products.filter(p => {
    const matchQ = p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || (p.brand || '').toLowerCase().includes(q);
    const matchCat = cat === 'all' || p.category === cat;
    return matchQ && matchCat;
  });

  if (sort === 'price-asc') list.sort((a, b) => (a.discountPrice || a.price) - (b.discountPrice || b.price));
  if (sort === 'price-desc') list.sort((a, b) => (b.discountPrice || b.price) - (a.discountPrice || a.price));
  if (sort === 'bestseller') list.sort((a, b) => b.sold - a.sold);

  const grid = document.getElementById('productGrid');
  if (!list.length) {
    grid.innerHTML = '<p class="muted">Produk tidak ditemukan.</p>';
    return;
  }

  grid.innerHTML = list.map(p => {
    const activePrice = p.discountPrice || p.price;
    const discPct = p.discountPrice && p.discountPrice < p.price
      ? Math.round((1 - p.discountPrice / p.price) * 100) : 0;
    const safeName = String(p.name || 'HERBAL').replace(/'/g, '');
    return `
      <div class="product-card">
        <div class="product-img-wrap">
          ${discPct ? `<span class="disc-badge">-${discPct}%</span>` : ''}
          <img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src=makeProductSvg('${safeName}','#eef4eb','#4f7958','🌿');" />
        </div>
        <div class="product-body">
          <span class="product-cat">${p.category}</span>
          <h3 class="product-title">${p.name}</h3>
          <div class="price-row">
            <span class="price-now">${rupiah(activePrice)}</span>
            ${p.discountPrice ? `<span class="price-old">${rupiah(p.price)}</span>` : ''}
          </div>
          <div class="product-meta">Stok: ${p.stock} • Terjual: ${p.sold}</div>
          <div class="card-actions">
            <button class="btn-outline" style="flex:1" onclick="showDetail(${p.id})">Detail</button>
            <button class="btn-primary" style="flex:1" onclick="addToCart(${p.id})">+ Keranjang</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

window.showDetail = (id) => {
  const p = state.products.find(x => x.id === id);
  if (!p) return;
  const activePrice = p.discountPrice || p.price;
  const safeName = String(p.name || 'HERBAL').replace(/'/g, '');
  document.getElementById('productModalContent').innerHTML = `
    <div class="detail-grid">
      <div class="detail-img"><img src="${p.image}" alt="${p.name}" onerror="this.onerror=null;this.src=makeProductSvg('${safeName}','#eef4eb','#4f7958','🌿');" /></div>
      <div>
        <span class="product-cat">${p.category} • ${p.brand || 'Herbal Nusantara'} • SKU: ${p.sku}</span>
        <h2 style="margin:6px 0;">${p.name}</h2>
        <div class="price-row" style="margin-bottom:10px;">
          <span class="price-now" style="font-size:1.3rem;">${rupiah(activePrice)}</span>
          ${p.discountPrice ? `<span class="price-old">${rupiah(p.price)}</span>` : ''}
        </div>
        <p class="muted" style="margin-bottom:14px;">${p.description}</p>
        <p style="font-size:0.88rem;margin-bottom:14px;"><strong>Varian:</strong> ${(p.variants || ['250g']).join(', ')} | <strong>Stok:</strong> ${p.stock}</p>
        <button class="btn-primary full" onclick="addToCart(${p.id}); closeModal('productModal');">Tambah ke Keranjang</button>
      </div>
    </div>
  `;
  openModal('productModal');
};

window.addToCart = (id) => {
  if (!state.currentUser) {
    showToast('Silakan login terlebih dahulu untuk menambah ke keranjang.');
    openModal('authModal');
    return;
  }
  const p = state.products.find(x => x.id === id);
  if (!p || p.stock <= 0) {
    showToast('Maaf, stok produk sedang habis.');
    return;
  }
  const existing = state.cart.find(i => i.productId === id);
  if (existing) {
    if (existing.qty >= p.stock) return showToast('Jumlah melebihi stok tersedia.');
    existing.qty++;
  } else {
    state.cart.push({ productId: id, qty: 1 });
  }
  saveState();
  updateNav();
  showToast(`${p.name} ditambahkan ke keranjang!`);
};

function getShippingFee() {
  const val = Number(document.getElementById('shipMethodSelect').value);
  return Number.isFinite(val) ? val : 12000;
}

function renderCart() {
  populateShippingSelect();
  const wrap = document.getElementById('cartItems');
  const sumWrap = document.getElementById('cartSummary');
  if (!state.cart.length) {
    wrap.innerHTML = '<p class="muted" style="padding:16px 0;">Keranjang Anda masih kosong.</p>';
    sumWrap.innerHTML = '';
    return;
  }

  let subtotal = 0;
  wrap.innerHTML = state.cart.map(item => {
    const p = state.products.find(x => x.id === item.productId);
    if (!p) return '';
    const price = p.discountPrice || p.price;
    const total = price * item.qty;
    subtotal += total;
    return `
      <div class="cart-item">
        <div>
          <strong>${p.name}</strong>
          <div class="muted">${rupiah(price)} × ${item.qty} = ${rupiah(total)}</div>
        </div>
        <div class="qty-ctrl">
          <button onclick="changeQty(${p.id}, -1)">-</button>
          <span>${item.qty}</span>
          <button onclick="changeQty(${p.id}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');

  const discount = Math.round(subtotal * (state.couponDiscountPct / 100));
  const shipping = getShippingFee();
  const grandTotal = Math.max(0, subtotal - discount + shipping);

  sumWrap.innerHTML = `
    <div>Subtotal: <strong>${rupiah(subtotal)}</strong></div>
    <div>Diskon Kupon (${state.appliedCouponCode || '-'}): <strong>-${rupiah(discount)}</strong></div>
    <div>Ongkos Kirim: <strong>${rupiah(shipping)}</strong></div>
    <hr style="margin:8px 0;border:none;border-top:1px solid var(--border);" />
    <div style="font-size:1.1rem;">Total Tagihan: <strong>${rupiah(grandTotal)}</strong></div>
  `;
}

window.changeQty = (productId, delta) => {
  const idx = state.cart.findIndex(i => i.productId === productId);
  if (idx === -1) return;
  const p = state.products.find(x => x.id === productId);
  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) state.cart.splice(idx, 1);
  else if (state.cart[idx].qty > p.stock) state.cart[idx].qty = p.stock;
  saveState();
  updateNav();
  renderCart();
};

function renderOrders() {
  const list = state.orders.filter(o => o.userEmail === state.currentUser.email);
  const wrap = document.getElementById('ordersList');
  if (!list.length) {
    wrap.innerHTML = '<p class="muted">Belum ada riwayat pesanan.</p>';
    return;
  }
  wrap.innerHTML = list.map(o => `
    <div class="order-card">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <strong>${o.id}</strong>
        <span class="pill-tag" style="margin:0;">${o.status}</span>
      </div>
      <div class="muted" style="margin:6px 0;">${o.date} • ${o.method} • ${o.address}</div>
      ${o.trackingNumber ? `<div style="font-size:0.86rem;margin-bottom:4px;">No. Resi: <strong>${o.trackingNumber}</strong></div>` : ''}
      <div>Total: <strong>${rupiah(o.total)}</strong></div>
    </div>
  `).join('');
}

// SINKRONISASI OTOMATIS ANTAR-TAB & SAAT FOKUS KEMBALI KE HALAMAN
function syncFromStorage() {
  state.users = loadJson(STORAGE_KEYS.users, DEFAULT_USERS);
  state.currentUser = loadJson(STORAGE_KEYS.currentUser, null);
  state.products = loadJson(STORAGE_KEYS.products, DEFAULT_PRODUCTS);
  state.categories = loadJson(STORAGE_KEYS.categories, DEFAULT_CATEGORIES);
  state.brands = loadJson(STORAGE_KEYS.brands, DEFAULT_BRANDS);
  state.cart = loadJson(STORAGE_KEYS.cart, []);
  state.orders = loadJson(STORAGE_KEYS.orders, []);
  state.coupons = loadJson(STORAGE_KEYS.coupons, DEFAULT_COUPONS);
  state.shippings = loadJson(STORAGE_KEYS.shippings, DEFAULT_SHIPPINGS);
  state.settings = loadJson(STORAGE_KEYS.settings, DEFAULT_SETTINGS);

  applyStoreSettings();
  populateCategories();
  populateShippingSelect();
  renderProducts();
  updateNav();
  if (document.getElementById('cartModal')?.classList.contains('open')) renderCart();
  if (document.getElementById('ordersModal')?.classList.contains('open') && state.currentUser) renderOrders();
}

window.addEventListener('storage', (event) => {
  if (!event.key || !event.key.startsWith('hn_')) return;
  syncFromStorage();
});

window.addEventListener('focus', syncFromStorage);

// CHATBOT LAYANAN PELANGGAN
const QUICK_REPLIES = [
  'Daftar Produk & Harga',
  'Rekomendasi Hangat & Imun',
  'Kode Promo / Kupon',
  'Cara Bayar & Ongkir',
  'Cek Pesanan Saya',
  'Kontak Admin'
];

function renderQuickReplies() {
  const wrap = document.getElementById('chatQuickReplies');
  wrap.innerHTML = QUICK_REPLIES.map(label =>
    `<button type="button" class="quick-chip" data-query="${label}">${label}</button>`
  ).join('');
  wrap.querySelectorAll('.quick-chip').forEach(btn => {
    btn.addEventListener('click', () => handleChatMessage(btn.dataset.query));
  });
}

function appendChatBubble(text, sender = 'bot', extraClass = '') {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `msg ${sender} ${extraClass}`.trim();
  div.innerHTML = text;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

function generateBotReply(rawText) {
  const q = rawText.toLowerCase().trim();
  if (/halo|hai|hi|pagi|siang|sore|malam|assalamualaikum/i.test(q)) {
    return `Halo! Selamat datang di <strong>${state.settings.storeName}</strong> 🌿 Silakan ketik nama produk atau tekan tombol cepat di atas.`;
  }
  if (/promo|diskon|kupon|voucher|hemat/i.test(q)) {
    const active = state.coupons.filter(c => c.active).map(c => `<strong>${c.code}</strong> (${c.discountPct}%)`);
    return active.length ? `Kode kupon aktif: ${active.join(', ')}. Masukkan di Keranjang saat checkout!` : 'Belum ada kupon aktif saat ini.';
  }
  if (/bayar|pembayaran|qris|transfer|cod/i.test(q)) {
    return 'Kami mendukung pembayaran <strong>QRIS Instan</strong>, <strong>Transfer Bank BCA/Mandiri</strong>, dan <strong>COD</strong>. Login akun terlebih dahulu sebelum checkout.';
  }
  if (/kirim|ongkir|pengiriman|sampai|estimasi/i.test(q)) {
    const shipList = state.shippings.filter(s => s.active).map(s => `• <strong>${s.courier}</strong>: ${rupiah(s.cost)}`).join('<br />');
    return `Layanan pengiriman tersedia:<br />${shipList || '• Pengiriman Standar: Rp 12.000'}`;
  }
  if (/pesanan|riwayat|order|status/i.test(q)) {
    if (!state.currentUser) return 'Silakan klik tombol <strong>Masuk</strong> di pojok kanan atas untuk melihat riwayat pesanan Anda.';
    const myOrders = state.orders.filter(o => o.userEmail === state.currentUser.email);
    if (!myOrders.length) return `Halo <strong>${state.currentUser.name}</strong>, belum ada pesanan pada akun Anda.`;
    const latest = myOrders[0];
    return `Pesanan terbaru: <strong>${latest.id}</strong> — Status: <strong>${latest.status}</strong> (${rupiah(latest.total)}).`;
  }
  if (/kontak|admin|wa|whatsapp|email|cs|bantuan/i.test(q)) {
    return `Layanan pelanggan kami:<br />• WhatsApp: <strong>${state.settings.phone}</strong><br />• Email: <strong>${state.settings.email}</strong>`;
  }
  if (/rekomendasi|hangat|imun|daya tahan|pegal|stamina|minum|teh|seduh/i.test(q) && !/jahe|kunyit|temulawak|balsem|madu|rosella|teh/i.test(q)) {
    return 'Rekomendasi produk populer:<br />• <strong>Jahe Merah Instan Premium</strong> (Rp 36.000) — hangat &amp; daya tahan tubuh.<br />• <strong>Madu Hutan Murni Nusantara</strong> (Rp 79.000) — stamina &amp; kebugaran.<br />• <strong>Balsem Herbal Hangat Serai</strong> (Rp 24.000) — rasa hangat di tubuh.';
  }
  const matched = state.products.filter(p => {
    const inName = p.name.toLowerCase().includes(q);
    const inCat = p.category.toLowerCase().includes(q);
    const inKw = (p.keywords || []).some(k => q.includes(k) || k.includes(q));
    return inName || inCat || inKw;
  });
  if (matched.length > 0 && matched.length <= 3) {
    return matched.map(p => {
      const price = p.discountPrice || p.price;
      return `<strong>${p.name}</strong><br />Harga: <strong>${rupiah(price)}</strong> | Stok: ${p.stock} | Varian: ${(p.variants || []).join(', ')}<br /><span style="font-size:0.8rem;opacity:0.9;">${p.description}</span>`;
    }).join('<hr style="margin:8px 0;border:none;border-top:1px solid #d5e0d1;" />');
  }
  if (/daftar produk|katalog|semua produk|harga|stok/i.test(q) || matched.length > 3) {
    const items = state.products.map(p => {
      const price = p.discountPrice || p.price;
      return `• <strong>${p.name}</strong> — ${rupiah(price)} (Stok: ${p.stock})`;
    }).join('<br />');
    return `Daftar produk herbal kami:<br />${items}`;
  }
  return 'Maaf, saya belum menangkap pertanyaan Anda. Coba ketik nama produk atau tekan tombol cepat di atas ya!';
}

function handleChatMessage(text) {
  const clean = text.trim();
  if (!clean) return;
  appendChatBubble(clean, 'user');
  const typingEl = appendChatBubble('Mengetik...', 'bot', 'typing');
  setTimeout(() => {
    typingEl.remove();
    appendChatBubble(generateBotReply(clean), 'bot');
  }, 380);
}

// EVENT LISTENERS
document.addEventListener('DOMContentLoaded', () => {
  applyStoreSettings();
  populateCategories();
  populateShippingSelect();
  renderProducts();
  updateNav();
  renderQuickReplies();

  document.getElementById('searchInput').addEventListener('input', renderProducts);
  document.getElementById('searchBtn').addEventListener('click', renderProducts);
  document.getElementById('categoryFilter').addEventListener('change', renderProducts);
  document.getElementById('sortFilter').addEventListener('change', renderProducts);
  document.getElementById('shipMethodSelect').addEventListener('change', renderCart);

  document.getElementById('promoBtn').addEventListener('click', () => {
    const codes = state.coupons.filter(c => c.active).map(c => c.code);
    showToast(codes.length ? `Gunakan kode kupon ${codes.join(' atau ')} saat checkout!` : 'Promo spesial tersedia di katalog.');
  });

  document.querySelectorAll('.modal-close').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });

  document.querySelectorAll('.auth-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.auth-tabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('loginForm').style.display = btn.dataset.tab === 'login' ? 'flex' : 'none';
      document.getElementById('registerForm').style.display = btn.dataset.tab === 'register' ? 'flex' : 'none';
    });
  });

  document.getElementById('authBtn').addEventListener('click', () => {
    if (state.currentUser) {
      state.currentUser = null;
      saveState();
      updateNav();
      showToast('Anda telah keluar.');
    } else {
      openModal('authModal');
    }
  });

  document.getElementById('adminBtn').addEventListener('click', () => {
    if (!state.currentUser || state.currentUser.role !== 'admin') {
      return showToast('Akses khusus Admin.');
    }
    window.location.href = 'admin.html';
  });

  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const pass = document.getElementById('loginPassword').value;
    const user = state.users.find(u => u.email === email && u.password === pass);
    if (!user) return showToast('Email atau password salah.');
    if (user.status && user.status !== 'active') return showToast('Akun sedang tidak aktif.');
    state.currentUser = user;
    saveState();
    updateNav();
    closeModal('authModal');
    showToast(`Selamat datang, ${user.name}!`);

    if (user.role === 'admin') {
      window.location.href = 'admin.html';
    }
  });

  document.getElementById('registerForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('regName').value.trim();
    const email = document.getElementById('regEmail').value.trim();
    const password = document.getElementById('regPassword').value;
    if (state.users.some(u => u.email === email)) return showToast('Email sudah terdaftar.');
    const newUser = { id: Date.now(), name, email, password, role: 'customer', status: 'active' };
    state.users.push(newUser);
    state.currentUser = newUser;
    saveState();
    updateNav();
    closeModal('authModal');
    showToast('Pendaftaran berhasil!');
  });

  document.getElementById('cartBtn').addEventListener('click', () => {
    renderCart();
    openModal('cartModal');
  });

  document.getElementById('applyCouponBtn').addEventListener('click', () => {
    const code = document.getElementById('couponInput').value.trim().toUpperCase();
    const found = state.coupons.find(c => c.active && c.code.toUpperCase() === code);
    if (found) {
      state.couponDiscountPct = found.discountPct;
      state.appliedCouponCode = found.code;
      showToast(`Kupon ${found.code} dipakai (Diskon ${found.discountPct}%)!`);
    } else {
      state.couponDiscountPct = 0;
      state.appliedCouponCode = '';
      showToast('Kode kupon tidak valid atau tidak aktif.');
    }
    renderCart();
  });

  document.getElementById('checkoutBtn').addEventListener('click', () => {
    if (!state.cart.length) return showToast('Keranjang masih kosong.');
    const address = document.getElementById('shipAddress').value.trim();
    if (!address) return showToast('Isi alamat pengiriman terlebih dahulu.');
    const method = document.getElementById('payMethod').value;

    let subtotal = 0;
    state.cart.forEach(item => {
      const p = state.products.find(x => x.id === item.productId);
      if (!p) return;
      subtotal += (p.discountPrice || p.price) * item.qty;
      p.stock = Math.max(0, p.stock - item.qty);
      p.sold += item.qty;
    });
    const discount = Math.round(subtotal * (state.couponDiscountPct / 100));
    const total = Math.max(0, subtotal - discount + getShippingFee());
    const orderId = 'HN-' + Math.floor(100000 + Math.random() * 900000);

    state.orders.unshift({
      id: orderId,
      userEmail: state.currentUser.email,
      date: new Date().toLocaleDateString('id-ID'),
      address,
      method,
      total,
      trackingNumber: '',
      status: method === 'QRIS' ? 'Menunggu Pembayaran' : 'Diproses'
    });

    state.cart = [];
    state.couponDiscountPct = 0;
    state.appliedCouponCode = '';
    state.pendingOrderId = orderId;
    saveState();
    updateNav();
    renderProducts();
    closeModal('cartModal');

    if (method === 'QRIS') {
      document.getElementById('qrisTotal').textContent = rupiah(total);
      openModal('qrisModal');
    } else {
      showToast(`Pesanan ${orderId} berhasil dibuat!`);
    }
  });

  document.getElementById('confirmPaidBtn').addEventListener('click', () => {
    const order = state.orders.find(o => o.id === state.pendingOrderId);
    if (order) order.status = 'Dibayar';
    saveState();
    closeModal('qrisModal');
    showToast('Pembayaran QRIS dikonfirmasi!');
  });

  document.getElementById('ordersBtn').addEventListener('click', () => {
    renderOrders();
    openModal('ordersModal');
  });

  const chatBox = document.getElementById('chatBox');
  document.getElementById('chatToggle').addEventListener('click', () => chatBox.classList.toggle('open'));
  document.getElementById('chatClose').addEventListener('click', () => chatBox.classList.remove('open'));
  document.getElementById('chatReset').addEventListener('click', () => {
    document.getElementById('chatMessages').innerHTML = `
      <div class="msg bot">
        Riwayat chat dibersihkan. Silakan ajukan pertanyaan baru seputar produk herbal kami 🌿
      </div>
    `;
  });

  document.getElementById('chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatText');
    handleChatMessage(input.value);
    input.value = '';
  });
});