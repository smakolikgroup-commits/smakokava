const tg = window.Telegram.WebApp;
tg.ready();
tg.expand();

const API_BASE_URL = "https://smakokava-api.onrender.com";

let userProfile = { bonus_stamps: 0, qr_token: "", role: "client" };
let cart = [];

function authHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": `tma ${tg.initData}`
  };
}

function switchTab(tabName, btn) {
  document.querySelectorAll(".tab").forEach(el => el.classList.remove("active"));
  document.querySelectorAll("nav button").forEach(el => el.classList.remove("active"));
  document.getElementById(`tab-${tabName}`).classList.add("active");
  btn.classList.add("active");

  if (tabName === "loyalty") loadProfile();
  if (tabName === "cart") renderCart();
}

async function loadProfile(attempt = 1) {
  const badge = document.getElementById("header-stamps");
  if (!tg.initData) {
    badge.textContent = "Немає initData";
    return;
  }
  try {
    const res = await fetch(`${API_BASE_URL}/api/tma/me`, { headers: authHeaders() });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      badge.textContent = errData.detail || `Помилка: ${res.status}`;
      return;
    }
    userProfile = await res.json();
    updateLoyaltyUI();

    if (userProfile.role !== "admin" && userProfile.role !== "barista") {
      badge.textContent = `ID: ${userProfile.tg_id} (${userProfile.role})`;
    }
  } catch (e) {
    badge.textContent = "Сервер спить...";
    if (attempt < 4) setTimeout(() => loadProfile(attempt + 1), 8000);
  }
}

function updateLoyaltyUI() {
  const stamps = userProfile.bonus_stamps || 0;
  document.getElementById("header-stamps").textContent = `Штампи: ${stamps}/5`;

  const grid = document.getElementById("stamps-grid");
  if (grid) {
    grid.innerHTML = "";
    for (let i = 1; i <= 5; i++) {
      const div = document.createElement("div");
      div.className = "stamp" + (i <= stamps ? " filled" : "");
      div.textContent = i <= stamps ? "☕" : i;
      grid.appendChild(div);
    }
  }

  const qrContainer = document.getElementById("qrcode");
  if (qrContainer) {
    qrContainer.innerHTML = "";
    if (userProfile.qr_token && typeof QRCode !== "undefined") {
      new QRCode(qrContainer, { text: userProfile.qr_token, width: 170, height: 170 });
    }
  }

  const baristaBtn = document.getElementById("nav-barista-btn");
  if (baristaBtn && (userProfile.role === "admin" || userProfile.role === "barista")) {
    baristaBtn.style.display = "flex";
  }
}
async function loadMenu(attempt = 1) {
  const container = document.getElementById("menu-container");
  if (attempt === 1) {
    container.textContent = "Завантаження меню...";
  } else {
    container.textContent = `Пробуджуємо сервер (спроба ${attempt}/4)...`;
  }

  try {
    const res = await fetch(`${API_BASE_URL}/api/tma/menu`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    container.innerHTML = "";

    data.categories.forEach(cat => {
      const title = document.createElement("div");
      title.className = "cat-title";
      title.textContent = cat.name;
      container.appendChild(title);

      cat.items.forEach(item => {
        const card = document.createElement("div");
        card.className = "card";

        const h3 = document.createElement("h3");
        h3.textContent = item.name;
        const p = document.createElement("p");
        p.textContent = item.description || "";
        card.append(h3, p);

        const variantsDiv = document.createElement("div");
        variantsDiv.className = "variants";

        item.variants.forEach(v => {
          const btn = document.createElement("button");
          btn.className = "var-btn";

          const sizeSpan = document.createElement("span");
          sizeSpan.textContent = v.size_label;
          const priceSpan = document.createElement("span");
          priceSpan.className = "var-price";
          priceSpan.textContent = `+${v.price_uah} ₴`;

          btn.append(sizeSpan, priceSpan);
          btn.onclick = () => addToCart(v.id, item.name, v.size_label, v.price_uah, item.can_earn_stamp);
          variantsDiv.appendChild(btn);
        });

        card.appendChild(variantsDiv);
        container.appendChild(card);
      });
    });
  } catch (e) {
    if (attempt < 4) {
      setTimeout(() => loadMenu(attempt + 1), 8000);
    } else {
      container.textContent = `Помилка завантаження (${e.message}).`;
    }
  }
}

function addToCart(variant_id, name, size, price, can_earn_stamp) {
  const existing = cart.find(i => i.variant_id === variant_id);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ variant_id, name, size, price, can_earn_stamp, qty: 1 });
  }
  if (tg.HapticFeedback) tg.HapticFeedback.impactOccurred("light");
  updateCartBadge();
}

function changeQty(variant_id, delta) {
  const idx = cart.findIndex(i => i.variant_id === variant_id);
  if (idx === -1) return;
  cart[idx].qty += delta;
  if (cart[idx].qty <= 0) cart.splice(idx, 1);
  updateCartBadge();
  renderCart();
}

function updateCartBadge() {
  const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
  document.getElementById("nav-cart-label").textContent = totalCount > 0 ? `Кошик (${totalCount})` : "Кошик";
}

function renderCart() {
  const container = document.getElementById("cart-items");
  const form = document.getElementById("order-form");
  const freeBox = document.getElementById("free-coffee-box");
  const useFreeCheckbox = document.getElementById("use-free-coffee");

  if (cart.length === 0) {
    container.textContent = "Кошик порожній. Оберіть напої в меню!";
    form.style.display = "none";
    return;
  }

  form.style.display = "block";
  container.innerHTML = "";

  let total = 0;
  let eligiblePrices = [];

  cart.forEach(item => {
    total += item.price * item.qty;
    if (item.can_earn_stamp) {
      for (let k = 0; k < item.qty; k++) eligiblePrices.push(item.price);
    }

    const row = document.createElement("div");
    row.className = "cart-item";

    const leftDiv = document.createElement("div");
    const strong = document.createElement("strong");
    strong.textContent = item.name;
    const sizeSpan = document.createElement("span");
    sizeSpan.style.cssText = "color: var(--hint); font-size: 13px; margin-left: 4px;";
    sizeSpan.textContent = `(${item.size})`;
    const priceDiv = document.createElement("div");
    priceDiv.style.cssText = "color: var(--accent); font-size: 13px;";
    priceDiv.textContent = `${item.price * item.qty} ₴`;
    leftDiv.append(strong, sizeSpan, priceDiv);

    const rightDiv = document.createElement("div");
    rightDiv.className = "qty-controls";
    const minusBtn = document.createElement("button");
    minusBtn.className = "qty-btn";
    minusBtn.textContent = "-";
    minusBtn.onclick = () => changeQty(item.variant_id, -1);

    const qtySpan = document.createElement("span");
    qtySpan.textContent = item.qty;

    const plusBtn = document.createElement("button");
    plusBtn.className = "qty-btn";
    plusBtn.textContent = "+";
    plusBtn.onclick = () => changeQty(item.variant_id, 1);

    rightDiv.append(minusBtn, qtySpan, plusBtn);
    row.append(leftDiv, rightDiv);
    container.appendChild(row);
  });

  if (userProfile.bonus_stamps >= 5 && eligiblePrices.length > 0) {
    freeBox.style.display = "flex";
    if (useFreeCheckbox.checked) {
      total = Math.max(0, total - Math.min(...eligiblePrices));
    }
  } else {
    freeBox.style.display = "none";
    useFreeCheckbox.checked = false;
  }

  document.getElementById("submit-order-btn").textContent = `Замовити • ${total} ₴`;
}

async function submitOrder() {
  if (!tg.initData) {
    alert("Оформлення замовлення доступне лише всередині Telegram!");
    return;
  }

  const btn = document.getElementById("submit-order-btn");
  btn.disabled = true;
  btn.textContent = "Відправка...";

  const payload = {
    items: cart.map(i => ({ variant_id: i.variant_id, quantity: i.qty })),
    pickup_time: document.getElementById("pickup-time").value,
    comment: document.getElementById("order-comment").value,
    use_free_coffee: document.getElementById("use-free-coffee").checked
  };

  try {
    const res = await fetch(`${API_BASE_URL}/api/tma/orders`, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();

    if (!res.ok) {
      tg.showAlert(data.detail || "Помилка оформлення замовлення");
    } else {
      cart = [];
      updateCartBadge();
      document.getElementById("order-comment").value = "";
      document.getElementById("use-free-coffee").checked = false;
      await loadProfile();
      renderCart();
      tg.showAlert(`✅ Замовлення #${data.order_id} прийнято! Готуємо на обраний час.`);
    }
  } catch (e) {
    tg.showAlert("Помилка з'єднання із сервером.");
  } finally {
    btn.disabled = false;
  }
}

function openQrScanner(redeemFreeCoffee) {
  if (!tg.showScanQrPopup) {
    tg.showAlert("Сканер QR доступний лише в мобільному додатку Telegram.");
    return;
  }

  tg.showScanQrPopup({ text: "Наведіть камеру на QR-код гостя" }, async (qrText) => {
    tg.closeScanQrPopup();
    const resultBox = document.getElementById("scan-result");
    resultBox.textContent = "Перевірка коду...";

    try {
      const res = await fetch(`${API_BASE_URL}/api/tma/barista/scan-qr`, {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({
          qr_token: qrText,
          redeem_free_coffee: redeemFreeCoffee
        })
      });
      const data = await res.json();

      if (!res.ok) {
        resultBox.style.color = "#ef4444";
        resultBox.textContent = `❌ ${data.detail || "Помилка сканування"}`;
      } else {
        resultBox.style.color = "#10b981";
        resultBox.textContent = `✅ ${data.guest_name}: ${data.message}`;
        if (tg.HapticFeedback) tg.HapticFeedback.notificationOccurred("success");
      }
    } catch (e) {
      resultBox.style.color = "#ef4444";
      resultBox.textContent = "❌ Помилка з'єднання із сервером.";
    }
    return true;
  });
}

loadMenu();
loadProfile();
