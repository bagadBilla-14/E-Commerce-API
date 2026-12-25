const $ = (s, r = document) => r.querySelector(s);
const app = $("#app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = c => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(c / 100);
const token = () => localStorage.getItem("token");
const hue = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);
const fmtDate = d => new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
const badge = s => `<span class="badge ${s}">${s}</span>`;
const needLogin = () => { location.href = "/auth?next=" + encodeURIComponent(location.pathname + location.search); };

async function api(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token()) headers.Authorization = "Bearer " + token();
  const res = await fetch("/api" + path, { method, headers, body: body && JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) localStorage.removeItem("token");
    const detail = data.errors ? data.errors.map(e => e.message).join(", ") : "";
    throw Object.assign(new Error(detail || data.message || "Something went wrong"), { status: res.status });
  }
  return data;
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 2600);
}

const refreshCount = () => token() && api("/cart")
  .then(c => { const el = $("#cc"); if (el) el.textContent = c.items.reduce((n, i) => n + i.quantity, 0); })
  .catch(() => {});

function renderNav() {
  $("#nav").innerHTML = `<div class="nav"><a class="logo" href="/">NOVA</a>
    <div class="links"><a href="/">Shop</a><a href="/orders">Orders</a></div>
    <a class="icon" href="/cart">Cart <b id="cc">0</b></a>
    ${token() ? '<button class="btn sm" id="out">Log out</button>' : '<a class="btn sm" href="/auth">Log in</a>'}</div>`;
  const out = $("#out");
  if (out) out.onclick = () => { localStorage.removeItem("token"); location.href = "/"; };
  refreshCount();
}

const initial = n => esc((n || "?")[0].toUpperCase());

const card = p => `<article class="card">
  <div class="ph" style="--h:${hue(p.name)}"><span>${initial(p.name)}</span></div>
  <div class="info"><small class="mut">${esc(p.category || "")}</small>
    <h3>${esc(p.name)}</h3><p class="mut">${esc(p.description || "")}</p>
    <div class="row"><b>${money(p.price)}</b>
    ${p.stock > 0 ? `<button class="btn sm" data-add="${p._id}">Add to cart</button>` : '<span class="mut">Sold out</span>'}</div>
  </div></article>`;

const orderSummary = o => `<div class="panel">
  <div class="row"><div><b>Order #${o._id.slice(-6).toUpperCase()}</b><br><small class="mut">${fmtDate(o.createdAt)}</small></div>${badge(o.status)}</div>
  ${o.items.map(i => `<div class="line"><div class="grow">${esc(i.name)}<br><small class="mut">${money(i.price)} each, qty ${i.quantity}</small></div><b>${money(i.price * i.quantity)}</b></div>`).join("")}
  <div class="r tot sum"><span>Total</span><span>${money(o.totalAmount)}</span></div></div>`;

async function home() {
  app.innerHTML = `<section class="hero"><h1>Smooth <i class="pill"></i> Movement</h1>
    <p>Pick your pieces, pay securely with Stripe, and track every order.</p></section>
    <div class="bar"><input id="q" type="search" placeholder="Search products"><div class="chips" id="cats"></div></div>
    <div class="grid" id="grid"></div>`;
  const state = { search: "", category: "" };
  const load = async () => {
    const p = new URLSearchParams({ limit: 24 });
    if (state.search) p.set("search", state.search);
    if (state.category) p.set("category", state.category);
    const { products } = await api("/products?" + p);
    $("#grid").innerHTML = products.length ? products.map(card).join("") : '<p class="mut" style="padding:24px">No products match. Try another search.</p>';
  };
  const all = await api("/products?limit=100");
  const cats = [...new Set(all.products.map(p => p.category).filter(Boolean))];
  $("#cats").innerHTML = ["", ...cats].map(c => `<button class="chip ${c ? "" : "on"}" data-c="${esc(c)}">${c ? esc(c) : "All"}</button>`).join("");
  $("#cats").onclick = e => {
    const b = e.target.closest("[data-c]"); if (!b) return;
    state.category = b.dataset.c;
    document.querySelectorAll(".chip").forEach(x => x.classList.toggle("on", x === b));
    load();
  };
  let t; $("#q").oninput = e => { clearTimeout(t); t = setTimeout(() => { state.search = e.target.value.trim(); load(); }, 300); };
  $("#grid").onclick = async e => {
    const b = e.target.closest("[data-add]"); if (!b) return;
    if (!token()) return needLogin();
    try { await api("/cart", { method: "POST", body: { productId: b.dataset.add } }); toast("Added to cart"); refreshCount(); }
    catch (x) { if (x.status === 401) return needLogin(); toast(x.message); }
  };
  await load();
}

function auth() {
  let mode = "login";
  const n = new URLSearchParams(location.search).get("next");
  const next = n && n.startsWith("/") && !n.startsWith("//") ? n : "/";
  const draw = () => {
    const login = mode === "login";
    app.innerHTML = `<div class="authbox"><h1>${login ? "Welcome back" : "Create your account"}</h1>
      <form id="f">${login ? "" : '<input name="username" placeholder="Username" required>'}
        <input name="email" type="email" placeholder="Email" required>
        <input name="password" type="password" placeholder="Password, at least 6 characters" minlength="6" required>
        <button class="btn">${login ? "Log in" : "Sign up"}</button><p id="err" class="err"></p></form>
      <p class="mut">${login ? "New here?" : "Already have an account?"} <a href="#" id="sw"><u>${login ? "Create an account" : "Log in"}</u></a></p></div>`;
    $("#sw").onclick = e => { e.preventDefault(); mode = login ? "signup" : "login"; draw(); };
    $("#f").onsubmit = async e => {
      e.preventDefault();
      try {
        const r = await api("/auth/" + mode, { method: "POST", body: Object.fromEntries(new FormData(e.target)) });
        localStorage.setItem("token", r.token); location.href = next;
      } catch (x) { $("#err").textContent = x.message; }
    };
  };
  draw();
}

const summary = (c, bad) => `<aside class="panel sum"><h2>Order summary</h2>
  <div class="r"><span>Subtotal</span><span>${money(c.cartTotal)}</span></div>
  <div class="r"><span>Delivery</span><span>Free</span></div>
  <div class="r tot"><span>Total</span><span>${money(c.cartTotal)}</span></div>
  <a class="btn wide ${bad ? "off" : ""}" href="/checkout">Checkout</a>
  ${bad ? '<p class="err">Some items are out of stock. Remove them to continue.</p>' : ""}</aside>`;

async function cart() {
  if (!token()) return needLogin();
  const c = await api("/cart");
  if (!c.items.length) { app.innerHTML = '<h1 class="h">Cart</h1><p class="mut">Your cart is empty. <a href="/"><u>Browse products</u></a></p>'; return; }
  const bad = c.items.some(i => i.outOfStock || i.lowOnStock);
  app.innerHTML = `<h1 class="h">Cart</h1><div class="split"><div class="panel">
    ${c.items.map(i => `<div class="line"><div class="ph sm" style="--h:${hue(i.name)}"><span>${initial(i.name)}</span></div>
      <div class="grow"><h3>${esc(i.name)}</h3>${i.outOfStock || i.lowOnStock ? '<small class="err">Not enough stock</small>' : ""}
        <div class="qty"><button data-dec="${i.product}" aria-label="Remove one">−</button><span>${i.quantity}</span></div></div>
      <div class="right"><b>${money(i.lineTotal)}</b><br><button class="link" data-rm="${i.product}" data-n="${i.quantity}">Remove</button></div></div>`).join("")}
    </div>${summary(c, bad)}</div>`;
  app.onclick = async e => {
    const dec = e.target.closest("[data-dec]"), rm = e.target.closest("[data-rm]");
    if (!dec && !rm) return;
    try {
      const times = dec ? 1 : Number(rm.dataset.n);
      for (let k = 0; k < times; k++) await api("/cart/" + (dec || rm).dataset[dec ? "dec" : "rm"], { method: "DELETE" });
    } catch (x) { toast(x.message); }
    refreshCount(); cart();
  };
}

async function checkout() {
  if (!token()) return needLogin();
  const c = await api("/cart");
  if (!c.items.length) { location.href = "/cart"; return; }
  app.innerHTML = `<h1 class="h">Checkout</h1><div class="split"><div class="panel"><h2>Review your items</h2>
    ${c.items.map(i => `<div class="r line"><span>${esc(i.name)} x ${i.quantity}</span><b>${money(i.lineTotal)}</b></div>`).join("")}
    <p class="mut">You'll pay on Stripe's secure page. In test mode, use card 4242 4242 4242 4242 with any future date and CVC.</p></div>
    <aside class="panel sum"><h2>Amount due</h2><div class="r tot"><span>Total</span><span>${money(c.cartTotal)}</span></div>
    <button class="btn wide" id="pay">Pay with Stripe</button><p id="err" class="err"></p></aside></div>`;
  $("#pay").onclick = async e => {
    const b = e.target; b.disabled = true; b.textContent = "Opening Stripe";
    try { const { url } = await api("/orders/checkout", { method: "POST" }); location.href = url; }
    catch (x) { $("#err").textContent = x.message; b.disabled = false; b.textContent = "Pay with Stripe"; }
  };
}

async function orders() {
  if (!token()) return needLogin();
  const { orders: list } = await api("/orders?limit=50");
  app.innerHTML = '<h1 class="h">Your orders</h1>' + (list.length
    ? `<div class="panel">${list.map(o => `<a class="line orow" href="/order?id=${o._id}">
        <div class="grow"><b>Order #${o._id.slice(-6).toUpperCase()}</b><br><small class="mut">${fmtDate(o.createdAt)}, ${o.items.reduce((n, i) => n + i.quantity, 0)} items</small></div>
        ${badge(o.status)}<b>${money(o.totalAmount)}</b></a>`).join("")}</div>`
    : '<p class="mut">No orders yet. <a href="/"><u>Start shopping</u></a></p>');
}

async function order() {
  if (!token()) return needLogin();
  const id = new URLSearchParams(location.search).get("id");
  const o = await api("/orders/" + encodeURIComponent(id));
  app.innerHTML = `<h1 class="h">Order summary</h1>${orderSummary(o)}<p style="margin:20px 0 60px"><a href="/orders"><u>Back to your orders</u></a></p>`;
}

async function success() {
  if (!token()) return needLogin();
  app.innerHTML = '<h1 class="h">Thank you for your order</h1><p class="mut" id="msg">Confirming your payment...</p><div id="os" style="margin-top:20px"></div>';
  for (let i = 0; i < 10; i++) {
    const { orders: [o] } = await api("/orders?limit=1");
    if (o) {
      $("#os").innerHTML = orderSummary(o);
      if (o.status !== "pending") { $("#msg").textContent = "Payment received. Here is your order summary."; refreshCount(); return; }
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  $("#msg").innerHTML = 'Payment is still being confirmed. Check <a href="/orders"><u>your orders</u></a> in a moment.';
}

function cancel() {
  app.innerHTML = '<h1 class="h">Payment cancelled</h1><p class="mut">You were not charged, and your cart is unchanged.</p><p style="margin-top:20px"><a class="btn" href="/cart">Back to cart</a></p>';
}

renderNav();
Promise.resolve({ home, auth, cart, checkout, orders, order, success, cancel }[document.body.dataset.page]?.())
  .catch(e => { if (e.status === 401) return needLogin(); app.innerHTML = `<p class="err">${esc(e.message)}</p>`; });
