const currency = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

const menuItems = [
  { id: "idly", name: "Idly", price: 10, emoji: "🍘", img: "https://thumbs.dreamstime.com/z/idly-tomato-chutney-traditional-ethnic-south-indian-breakfast-idli-rice-cake-served-coconut-sambar-32460705.jpg" },
  { id: "dosa", name: "Dosa", price: 15, emoji: "🥞", img: "https://cdn.pixabay.com/photo/2016/10/25/13/42/indian-1768906_1280.jpg" },
  { id: "coffee", name: "Coffee", price: 20, emoji: "☕", img: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=700&q=70" },
  { id: "tea", name: "Tea", price: 15, emoji: "🫖", img: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=700&q=70" },
  { id: "vadai", name: "Vadai", price: 10, emoji: "🍩", img: "https://as2.ftcdn.net/v2/jpg/11/19/60/71/1000_F_1119607145_n1agx3z3PgO9NIdW0hd8RqQJ3FbjtFO0.jpg" },
  { id: "poori", name: "Poori", price: 30, emoji: "🥘", img: "https://i2.wp.com/www.vegrecipesofindia.com/wp-content/uploads/2020/11/puri.jpg" },
];

/** @type {Map<string, {id: string, qty: number}>} */
const cart = new Map();

const els = {
  menuGrid: document.getElementById("menuGrid"),
  cartList: document.getElementById("cartList"),
  search: document.getElementById("search"),
  clearCart: document.getElementById("clearCart"),
  subtotal: document.getElementById("subtotal"),
  total: document.getElementById("total"),
  taxRate: document.getElementById("taxRate"),
  payQr: document.getElementById("payQr"),
  printBill: document.getElementById("printBill"),
  checkout: document.getElementById("checkout"),
  modal: document.getElementById("modal"),
  receipt: document.getElementById("receipt"),
  copyReceipt: document.getElementById("copyReceipt"),
};

function money(n) {
  return currency.format(Math.round(n));
}

function getItemById(id) {
  return menuItems.find((x) => x.id === id);
}

function getTaxRate() {
  const v = Number.parseFloat(String(els.taxRate.value));
  if (!Number.isFinite(v)) return 0;
  return Math.min(28, Math.max(0, v));
}

function getTotals() {
  let subtotal = 0;
  for (const entry of cart.values()) {
    const item = getItemById(entry.id);
    if (!item) continue;
    subtotal += item.price * entry.qty;
  }
  const tax = (subtotal * getTaxRate()) / 100;
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

function upsertCart(id, deltaQty) {
  const existing = cart.get(id);
  const nextQty = (existing?.qty ?? 0) + deltaQty;
  if (nextQty <= 0) cart.delete(id);
  else cart.set(id, { id, qty: nextQty });
  renderCart();
}

function clearCart() {
  cart.clear();
  renderCart();
}

function renderMenu() {
  const q = (els.search.value ?? "").trim().toLowerCase();
  const filtered = !q
    ? menuItems
    : menuItems.filter((x) => x.name.toLowerCase().includes(q) || x.id.toLowerCase().includes(q));

  els.menuGrid.innerHTML = filtered
    .map((it, idx) => {
      const accent = idx % 2 === 1 ? "price--accent" : "";
      return `
        <button class="item" type="button" role="listitem" data-add="${it.id}" aria-label="Add ${it.name}">
          <img class="item__img" alt="${it.name}" src="${it.img}" loading="lazy" />
          <div class="item__body">
            <div class="item__name">${it.name}</div>
            <div class="price ${accent}">₹${it.price}</div>
          </div>
        </button>
      `;
    })
    .join("");
}

function renderCart() {
  if (cart.size === 0) {
    els.cartList.innerHTML = `
      <div class="cartItem" role="listitem" style="grid-template-columns: 1fr;">
        <div style="color: rgba(255,255,255,.68); font-weight: 650;">
          Cart is empty. Tap items from the menu to add.
        </div>
      </div>
    `;
  } else {
    els.cartList.innerHTML = Array.from(cart.values())
      .map((entry) => {
        const item = getItemById(entry.id);
        if (!item) return "";
        const line = item.price * entry.qty;
        return `
          <div class="cartItem" role="listitem">
            <div class="cartItem__meta">
              <img class="cartItem__thumb" alt="" src="${item.img}" loading="lazy" />
              <div class="cartItem__text">
                <div class="cartItem__name">${item.name}</div>
                <div class="cartItem__sub">${entry.qty} x ₹${item.price}</div>
              </div>
            </div>
            <div class="cartItem__right">
              <div class="qty" aria-label="Quantity">
                <button class="qty__btn" type="button" data-qty="${item.id}" data-delta="-1" aria-label="Decrease">−</button>
                <div class="qty__num">${entry.qty}</div>
                <button class="qty__btn" type="button" data-qty="${item.id}" data-delta="1" aria-label="Increase">+</button>
              </div>
              <div class="money">₹${line}</div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  const { subtotal, total } = getTotals();
  els.subtotal.textContent = money(subtotal);
  els.total.textContent = money(total);
}

function buildReceiptText({ label = "Receipt" } = {}) {
  const now = new Date();
  const { subtotal, tax, total } = getTotals();
  const lines = [];
  lines.push("Restaurant");
  lines.push(label);
  lines.push(now.toLocaleString("en-IN"));
  lines.push("—".repeat(28));

  if (cart.size === 0) lines.push("(empty)");
  for (const entry of cart.values()) {
    const item = getItemById(entry.id);
    if (!item) continue;
    const line = item.price * entry.qty;
    const left = `${item.name}  ${entry.qty} x ₹${item.price}`;
    const right = `₹${line}`;
    lines.push(left.padEnd(22, " ").slice(0, 22) + right.padStart(6, " "));
  }

  lines.push("—".repeat(28));
  lines.push(`Subtotal`.padEnd(22, " ") + money(subtotal).replace("₹", "₹").padStart(6, " "));
  lines.push(`Tax (${getTaxRate()}%)`.padEnd(22, " ") + money(tax).padStart(6, " "));
  lines.push(`TOTAL`.padEnd(22, " ") + money(total).padStart(6, " "));
  lines.push("—".repeat(28));
  lines.push("Thank you!");
  return lines.join("\n");
}

function openModal(text) {
  els.receipt.textContent = text;
  els.modal.setAttribute("aria-hidden", "false");
}

function closeModal() {
  els.modal.setAttribute("aria-hidden", "true");
}

function storageKey(month = new Date()) {
  const y = month.getFullYear();
  const m = String(month.getMonth() + 1).padStart(2, "0");
  return `pos:sales:${y}-${m}`;
}

function saveSale() {
  const { subtotal, tax, total } = getTotals();
  if (cart.size === 0) return;
  const payload = {
    at: new Date().toISOString(),
    items: Array.from(cart.values()).map((e) => ({ ...e })),
    subtotal,
    taxRate: getTaxRate(),
    tax,
    total,
  };
  const key = storageKey();
  const prev = JSON.parse(localStorage.getItem(key) || "[]");
  prev.push(payload);
  localStorage.setItem(key, JSON.stringify(prev));
}

function wireEvents() {
  els.search.addEventListener("input", renderMenu);

  els.menuGrid.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("[data-add]");
    if (!btn) return;
    const id = btn.getAttribute("data-add");
    if (!id) return;
    upsertCart(id, 1);
  });

  els.cartList.addEventListener("click", (e) => {
    const btn = e.target?.closest?.("[data-qty]");
    if (!btn) return;
    const id = btn.getAttribute("data-qty");
    const delta = Number.parseInt(btn.getAttribute("data-delta") || "0", 10);
    if (!id || !Number.isFinite(delta)) return;
    upsertCart(id, delta);
  });

  els.clearCart.addEventListener("click", clearCart);
  els.taxRate.addEventListener("input", renderCart);

  els.payQr.addEventListener("click", () => {
    openModal(buildReceiptText({ label: "Pay now (QR)" }));
  });

  els.printBill.addEventListener("click", () => {
    const text = buildReceiptText({ label: "Bill" });
    openModal(text);
    setTimeout(() => window.print(), 200);
  });

  els.checkout.addEventListener("click", () => {
    if (cart.size === 0) return;
    saveSale();
    const text = buildReceiptText({ label: "Checkout (Saved)" });
    openModal(text);
    clearCart();
  });

  document.addEventListener("click", (e) => {
    const closer = e.target?.closest?.("[data-close='true']");
    if (!closer) return;
    closeModal();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  els.copyReceipt.addEventListener("click", async () => {
    const text = els.receipt.textContent || "";
    try {
      await navigator.clipboard.writeText(text);
      els.copyReceipt.textContent = "Copied";
      setTimeout(() => (els.copyReceipt.textContent = "Copy"), 900);
    } catch {
      // Fallback: select text for manual copy
      const range = document.createRange();
      range.selectNodeContents(els.receipt);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  });

  document.querySelectorAll(".tab").forEach((t) => {
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.remove("tab--active"));
      t.classList.add("tab--active");
      const view = t.getAttribute("data-view") || "pos";
      document.querySelector(".layout")?.setAttribute("data-view", view);
      if (view !== "pos") {
        openModal(
          [
            `View: ${view}`,
            "",
            "This demo focuses on POS + Billing UI.",
            "If you want, I can add Admin CRUD + Monthly Report pages next.",
          ].join("\n"),
        );
      }
    });
  });
}

renderMenu();
renderCart();
wireEvents();

