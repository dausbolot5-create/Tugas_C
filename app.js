/* ==========================================================================
   MEDITRACK INTERACTIVE LOGIC (app.js)
   ========================================================================== */

// Default Mock Data for medicines (will be saved in LocalStorage if not exists)
const defaultMedicines = [
  { id: 101, name: "Amoxicillin 500mg", cat: "Antibiotik", stock: 145, buy: 2500, sell: 4500, status: "In Stock", code: "8991002" },
  { id: 102, name: "Paracetamol 650mg", cat: "Analgesik", stock: 5, buy: 1800, sell: 3200, status: "Low Stock", code: "8991003" },
  { id: 103, name: "Atorvastatin 20mg", cat: "Analgesik", stock: 0, buy: 8100, sell: 14500, status: "Out of Stock", code: "8991004" },
  { id: 104, name: "Metformin 500mg", cat: "Diabetes", stock: 210, buy: 2900, sell: 5500, status: "In Stock", code: "8991005" },
  { id: 105, name: "Vitamin C 1000mg", cat: "Vitamin", stock: 67, buy: 6500, sell: 12000, status: "In Stock", code: "8991006" }
];

// App States
let products = [];
let cart = [];
let holdCartState = null;
let currentRole = "Owner";
let activeTab = "dashboard";

// DOM Elements & Setup on load
document.addEventListener("DOMContentLoaded", () => {
  // Load session variables from login
  currentRole = localStorage.getItem("userRole") || "Owner";
  const userEmail = localStorage.getItem("userEmail") || "owner@meditrack.id";
  const apotekName = localStorage.getItem("apotekName") || "Apotek Utama MediTrack";
  
  // Set User Profile text in UI
  document.getElementById("userNameText").innerText = userEmail.split("@")[0].toUpperCase();
  document.getElementById("userRoleText").innerText = currentRole;
  document.getElementById("userAvatar").innerText = currentRole.charAt(0);
  document.getElementById("profileApotekText").innerText = apotekName;

  // Load custom/saved products from LocalStorage
  const savedProducts = localStorage.getItem("customProducts");
  if (savedProducts) {
    products = JSON.parse(savedProducts);
  } else {
    products = [...defaultMedicines];
    localStorage.setItem("customProducts", JSON.stringify(products));
  }

  // Set Role Restrictions (PRD Multi Role Requirement)
  applyRolePermissions();

  // Initial renders
  renderMasterTable();
  renderPOSGrid();
  updateDashboardCounts();

  // Show active tab
  switchTab("dashboard");
});

// Apply Role Permissions Control (PRD Multi Role / Security Security)
function applyRolePermissions() {
  const menuHr = document.getElementById("menu-hr");
  const menuFinance = document.getElementById("menu-finance");
  
  if (currentRole === "Kasir") {
    // Hide administrative/confidential tabs for Kasir
    if (menuHr) menuHr.style.display = "none";
    if (menuFinance) menuFinance.style.display = "none";
  } else if (currentRole === "Gudang") {
    // Gudang cannot access POS or Finance/HR
    const menuPos = document.getElementById("menu-pos");
    if (menuPos) menuPos.style.display = "none";
    if (menuHr) menuHr.style.display = "none";
    if (menuFinance) menuFinance.style.display = "none";
  }
}

// Sidebar toggle (Collapse & Expand)
function toggleSidebar() {
  const sidebar = document.getElementById("sidebar");
  const toggleIcon = document.getElementById("sidebarToggleIcon");
  sidebar.classList.toggle("collapsed");
  
  if (sidebar.classList.contains("collapsed")) {
    toggleIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 5l7 7-7 7M5 5l7 7-7 7" />`;
  } else {
    toggleIcon.innerHTML = `<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />`;
  }
}

// Switch tabs seamlessly
function switchTab(tabId) {
  // Check permission again
  if (currentRole === "Kasir" && (tabId === "hr" || tabId === "finance")) {
    alert("Akses ditolak: Peran Kasir tidak memiliki akses ke modul ini.");
    return;
  }
  if (currentRole === "Gudang" && (tabId === "pos" || tabId === "hr" || tabId === "finance")) {
    alert("Akses ditolak: Peran Staff Gudang tidak memiliki akses ke modul ini.");
    return;
  }

  activeTab = tabId;

  // Deactivate all menu item classes
  document.querySelectorAll(".sidebar-menu li").forEach(item => {
    item.classList.remove("active");
  });

  // Activate selected menu item
  const selectedMenuItem = document.getElementById(`menu-${tabId}`);
  if (selectedMenuItem) {
    selectedMenuItem.classList.add("active");
  }

  // Hide all tab views
  document.querySelectorAll(".tab-view").forEach(view => {
    view.style.display = "none";
  });

  // Show selected tab view
  document.getElementById(`tab-${tabId}`).style.display = "block";

  // Update header text title
  const titles = {
    dashboard: "Dashboard Ringkasan Apotek",
    master: "Master Data Produk & Obat",
    pos: "Point of Sale (POS) Kasir Utama",
    inventory: "Persediaan, Batch & Expiry Monitoring",
    finance: "Buku Keuangan & Laci Kasir",
    promo: "Program Promo & Diskon Belanja",
    hr: "Sumber Daya Manusia & Shift Kerja",
    help: "Pusat Bantuan & Tiket Support"
  };
  document.getElementById("pageTitleText").innerText = titles[tabId] || "MediTrack";
  
  // Scroll to top
  document.getElementById("appContentScroll").scrollTop = 0;
}

// -----------------------------------------------------------------------------
// MASTER DATA LOGIC
// -----------------------------------------------------------------------------
function renderMasterTable(data = products) {
  const tbody = document.getElementById("tblMasterProducts");
  if (!tbody) return;

  tbody.innerHTML = "";
  data.forEach(p => {
    let statusClass = "badge-success";
    if (p.status === "Low Stock") statusClass = "badge-warning";
    if (p.status === "Out of Stock") statusClass = "badge-danger";

    tbody.innerHTML += `
      <tr>
        <td><code>${p.code}</code></td>
        <td><strong>${p.name}</strong></td>
        <td>${p.cat}</td>
        <td>${p.stock} pcs</td>
        <td>Rp ${p.buy.toLocaleString("id-ID")}</td>
        <td>Rp ${p.sell.toLocaleString("id-ID")}</td>
        <td><span class="badge ${statusClass}">${p.status}</span></td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="editProduct(${p.id})">Edit</button>
          <button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})" style="padding: 0.25rem 0.5rem;">Hapus</button>
        </td>
      </tr>
    `;
  });
}

function filterMasterProducts() {
  const query = document.getElementById("searchProductInput").value.toLowerCase();
  const category = document.getElementById("filterCategorySelect").value;

  const filtered = products.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(query) || p.code.toLowerCase().includes(query);
    const matchesCategory = category === "all" || p.cat === category;
    return matchesSearch && matchesCategory;
  });

  renderMasterTable(filtered);
}

// Save dynamic product from modal
function saveNewProduct() {
  const name = document.getElementById("addProductName").value;
  const cat = document.getElementById("addProductCat").value;
  const stock = parseInt(document.getElementById("addProductStock").value) || 0;
  const code = document.getElementById("addProductCode").value || "SKU-" + Math.floor(Math.random() * 10000);
  const buy = parseInt(document.getElementById("addProductBuy").value) || 0;
  const sell = parseInt(document.getElementById("addProductSell").value) || 0;

  if (!name) {
    alert("Nama obat tidak boleh kosong!");
    return;
  }

  let status = "In Stock";
  if (stock === 0) status = "Out of Stock";
  else if (stock < 10) status = "Low Stock";

  const newProd = {
    id: Date.now(),
    name,
    cat,
    stock,
    buy,
    sell,
    status,
    code
  };

  products.push(newProd);
  localStorage.setItem("customProducts", JSON.stringify(products));
  
  // Re-render components
  renderMasterTable();
  renderPOSGrid();
  updateDashboardCounts();
  
  closeModal("modalAddProduct");
  alert("Produk obat baru berhasil ditambahkan!");
}

function deleteProduct(id) {
  if (confirm("Apakah Anda yakin ingin menghapus produk obat ini dari sistem?")) {
    products = products.filter(p => p.id !== id);
    localStorage.setItem("customProducts", JSON.stringify(products));
    renderMasterTable();
    renderPOSGrid();
    updateDashboardCounts();
  }
}

// -----------------------------------------------------------------------------
// POINT OF SALE (POS) LOGIC
// -----------------------------------------------------------------------------
function renderPOSGrid(data = products) {
  const grid = document.getElementById("posGridProducts");
  if (!grid) return;

  grid.innerHTML = "";
  data.forEach(p => {
    const isOut = p.stock === 0;
    grid.innerHTML += `
      <div class="card product-card ${isOut ? 'disabled' : ''}" onclick="${isOut ? '' : `addToCart(${p.id})`}" style="${isOut ? 'opacity: 0.5; cursor: not-allowed;' : ''}">
        <div>
          <span class="badge ${p.stock < 10 ? 'badge-danger' : 'badge-neutral'}" style="margin-bottom: 0.5rem;">Stok: ${p.stock}</span>
          <div class="product-card-title">${p.name}</div>
          <div class="product-card-meta">${p.cat}</div>
        </div>
        <div class="product-card-price">Rp ${p.sell.toLocaleString("id-ID")}</div>
      </div>
    `;
  });
}

function filterPOSProducts() {
  const query = document.getElementById("posSearchInput").value.toLowerCase();
  const filtered = products.filter(p => p.name.toLowerCase().includes(query) || p.code.toLowerCase().includes(query));
  renderPOSGrid(filtered);
}

// POS Cart Add/Sub/Edit Operations
function addToCart(productId) {
  const prod = products.find(p => p.id === productId);
  if (!prod) return;

  // Check if already in cart
  const cartItem = cart.find(item => item.product.id === productId);
  if (cartItem) {
    if (cartItem.qty + 1 > prod.stock) {
      alert("Stok tidak mencukupi untuk ditambah lagi.");
      return;
    }
    cartItem.qty++;
  } else {
    cart.push({ product: prod, qty: 1 });
  }

  renderCart();
}

function renderCart() {
  const cartItems = document.getElementById("posCartItems");
  if (!cartItems) return;

  if (cart.length === 0) {
    cartItems.innerHTML = `
      <div style="text-align: center; color: var(--neutral-400); margin-top: 4rem;">
        Keranjang kosong. Klik produk di sebelah kiri untuk berbelanja.
      </div>
    `;
    updateCartTotals(0, 0, 0);
    return;
  }

  cartItems.innerHTML = "";
  let subtotal = 0;

  cart.forEach((item, index) => {
    const itemTotal = item.product.sell * item.qty;
    subtotal += itemTotal;

    cartItems.innerHTML += `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.product.name}</div>
          <div class="cart-item-price">@ Rp ${item.product.sell.toLocaleString("id-ID")} | Rp ${itemTotal.toLocaleString("id-ID")}</div>
        </div>
        <div class="cart-item-actions">
          <button class="btn btn-secondary btn-sm" style="padding: 2px 8px;" onclick="changeQty(${index}, -1)">-</button>
          <span class="cart-item-qty">${item.qty}</span>
          <button class="btn btn-secondary btn-sm" style="padding: 2px 8px;" onclick="changeQty(${index}, 1)">+</button>
        </div>
      </div>
    `;
  });

  const pajak = Math.round(subtotal * 0.11);
  const discountInput = document.getElementById("posVoucherCode").value;
  let diskon = 0;
  
  if (discountInput.toUpperCase() === "MEDIMASUK") {
    diskon = Math.round(subtotal * 0.10); // 10% Coupon discount
  }

  const total = subtotal + pajak - diskon;
  updateCartTotals(subtotal, pajak, total);
}

function changeQty(index, delta) {
  const item = cart[index];
  const newQty = item.qty + delta;

  if (newQty <= 0) {
    cart.splice(index, 1);
  } else {
    if (newQty > item.product.stock) {
      alert("Stok produk tidak cukup di gudang.");
      return;
    }
    item.qty = newQty;
  }
  renderCart();
}

function updateCartTotals(subtotal, pajak, total) {
  document.getElementById("posSummarySubtotal").innerText = "Rp " + subtotal.toLocaleString("id-ID");
  document.getElementById("posSummaryPajak").innerText = "Rp " + pajak.toLocaleString("id-ID");
  document.getElementById("posSummaryTotal").innerText = "Rp " + total.toLocaleString("id-ID");
}

function applyPOSDiscount() {
  renderCart();
}

function clearCart() {
  cart = [];
  renderCart();
}

// Hold POS transaction to save queue (PRD requirement)
function holdPOSCart() {
  if (cart.length === 0) {
    alert("Keranjang kosong, tidak ada transaksi untuk di-hold.");
    return;
  }
  holdCartState = [...cart];
  cart = [];
  renderCart();
  
  const btnResume = document.getElementById("btnResumePOS");
  if (btnResume) {
    btnResume.style.display = "inline-block";
    btnResume.innerText = `Resume (${holdCartState.length} Item)`;
  }
  alert("Transaksi berhasil di-hold / ditahan.");
}

function resumePOSCart() {
  if (!holdCartState) return;
  cart = [...holdCartState];
  holdCartState = null;
  renderCart();
  
  const btnResume = document.getElementById("btnResumePOS");
  if (btnResume) {
    btnResume.style.display = "none";
  }
}

// Process payment, update inventory stock, and trigger receipt modal
function openPaymentModal() {
  if (cart.length === 0) {
    alert("Keranjang belanja kosong!");
    return;
  }

  const apotekName = localStorage.getItem("apotekName") || "Apotek Utama MediTrack";
  
  // Update simulated inventory stock
  cart.forEach(item => {
    const prod = products.find(p => p.id === item.product.id);
    if (prod) {
      prod.stock = Math.max(0, prod.stock - item.qty);
      if (prod.stock === 0) prod.status = "Out of Stock";
      else if (prod.stock < 10) prod.status = "Low Stock";
    }
  });
  localStorage.setItem("customProducts", JSON.stringify(products));

  // Render variables to receipt
  document.getElementById("receiptApotekName").innerText = apotekName.toUpperCase();
  
  const invCode = "INV-" + new Date().toISOString().slice(0, 10).replace(/-/g, "") + "-" + Math.floor(100 + Math.random() * 900);
  document.getElementById("receiptInvoiceCode").innerText = invCode;
  
  const timeString = new Date().toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
  document.getElementById("receiptTime").innerText = timeString;

  // Insert items to receipt
  const receiptItemsContainer = document.getElementById("receiptItems");
  receiptItemsContainer.innerHTML = "";
  
  let subtotal = 0;
  cart.forEach(item => {
    const itemTotal = item.product.sell * item.qty;
    subtotal += itemTotal;
    receiptItemsContainer.innerHTML += `
      <div style="display: flex; justify-content: space-between; margin-bottom: 2px;">
        <span>${item.product.name} (x${item.qty})</span>
        <span>Rp ${itemTotal.toLocaleString("id-ID")}</span>
      </div>
    `;
  });

  const pajak = Math.round(subtotal * 0.11);
  const discountInput = document.getElementById("posVoucherCode").value;
  let diskon = 0;
  if (discountInput.toUpperCase() === "MEDIMASUK") {
    diskon = Math.round(subtotal * 0.10);
    receiptItemsContainer.innerHTML += `
      <div style="display: flex; justify-content: space-between; color: var(--danger-500); margin-top: 4px;">
        <span>Diskon Kupon (10%)</span>
        <span>- Rp ${diskon.toLocaleString("id-ID")}</span>
      </div>
    `;
  }

  const total = subtotal + pajak - diskon;

  document.getElementById("receiptSubtotal").innerText = "Rp " + subtotal.toLocaleString("id-ID");
  document.getElementById("receiptTax").innerText = "Rp " + pajak.toLocaleString("id-ID");
  document.getElementById("receiptTotal").innerText = "Rp " + total.toLocaleString("id-ID");

  // Push new invoice transaction simulation onto Recent Transactions table
  const tbodyTransactions = document.getElementById("tblRecentTransactions");
  if (tbodyTransactions) {
    const newTr = document.createElement("tr");
    newTr.innerHTML = `
      <td><strong>${invCode}</strong></td>
      <td>Hari Ini (Baru)</td>
      <td>Andi (Kasir)</td>
      <td>Bebas / OTC</td>
      <td>Rp ${total.toLocaleString("id-ID")}</td>
      <td>Tunai / Qris</td>
      <td><span class="badge badge-success">Selesai</span></td>
    `;
    tbodyTransactions.prepend(newTr);
  }

  // Clear current POS Cart state
  cart = [];
  renderCart();
  renderPOSGrid();
  renderMasterTable();
  updateDashboardCounts();

  // Show receipt popup modal
  openModal("modalPayment");
}

// -----------------------------------------------------------------------------
// HELPER UTILITIES
// -----------------------------------------------------------------------------
function updateDashboardCounts() {
  const valStockAlerts = document.getElementById("valStockAlerts");
  if (!valStockAlerts) return;

  const lowStockCount = products.filter(p => p.status === "Low Stock" || p.status === "Out of Stock").length;
  valStockAlerts.innerText = `${lowStockCount} Produk`;
}

function openModal(id) {
  document.getElementById(id).classList.add("active");
}

function closeModal(id) {
  document.getElementById(id).classList.remove("active");
}

function handleLogout() {
  localStorage.clear();
  alert("Log out berhasil.");
}

function toggleNotificationCenter() {
  alert("Pusat Notifikasi: \n1. Amoxicillin kadaluarsa dalam 3 bulan.\n2. Laporan mingguan shift siap didownload.");
  document.getElementById("notiCount").style.display = "none";
}
