import { api } from "./api.js";
import { currentLanguage, formatNumber, setLanguage, translate } from "./i18n.js";
import {
  getCurrentRole,
  getCurrentUser,
  initializeAuth,
  isAuthenticated,
  login,
  logout,
  register
} from "./auth.js";
import {
  closeDialog,
  dateTime,
  emptyState,
  errorState,
  escapeHtml,
  initials,
  loadingState,
  money,
  safeExternalUrl,
  showDialog,
  showToast
} from "./utils.js";

const app = document.querySelector("#app");
const CART_KEY = "fieldwork.cartId";
const CHECKOUT_SNAPSHOT_KEY = "fieldwork.checkoutSnapshot";
let products = [];
let knownCategoryIds = [];
let currentRoute = "shop";
let activeCategory = "";
let activeSort = "featured";
let searchTerm = "";
let userSort = "name";

document.querySelector("#year").textContent = String(new Date().getFullYear());

function cartId() {
  return localStorage.getItem(CART_KEY);
}

function saveCartId(value) {
  if (value) localStorage.setItem(CART_KEY, value);
  else localStorage.removeItem(CART_KEY);
}

function setCartCount(count) {
  document.querySelector("#cart-count").textContent = formatNumber(count);
}

function updateHeader() {
  const signedIn = isAuthenticated();
  const role = getCurrentRole();
  document.querySelectorAll(".auth-nav").forEach(element => element.classList.toggle("hidden", !signedIn));
  document.querySelectorAll(".admin-nav").forEach(element => element.classList.toggle("hidden", !signedIn || role !== "ADMIN"));
  const button = document.querySelector("#auth-button");
  button.textContent = translate(signedIn ? "Sign out" : "Sign in");
  button.dataset.action = signedIn ? "logout" : "go-login";
  document.querySelectorAll(".primary-nav a").forEach(link => {
    link.classList.toggle("active", link.dataset.nav === currentRoute);
  });
}

function navigate(route) {
  window.location.hash = `#/${route}`;
}

function getRoute() {
  return (window.location.hash.replace(/^#\/?/, "").split("?")[0] || "shop").replace(/\/+$/, "") || "shop";
}

function protectRoute(route) {
  if (isAuthenticated()) return true;
  const requestedRoute = route === "checkout-success"
    ? window.location.hash.replace(/^#\/?/, "")
    : route;
  sessionStorage.setItem("fieldwork.afterLogin", requestedRoute);
  navigate("login");
  return false;
}

function productCard(product, index) {
  const id = Number(product.id);
  return `<article class="product-card">
    <button class="product-art" type="button" data-action="product-detail" data-id="${id}" aria-label="View ${escapeHtml(product.name)} details">
      <span class="product-object" aria-hidden="true"></span>
    </button>
    <div class="product-info">
      <p class="product-category">Category #${escapeHtml(product.categoryId ?? "—")}</p>
      <h3 title="${escapeHtml(product.name)}">${escapeHtml(product.name)}</h3>
      <div class="product-bottom"><span class="product-price">${money(product.price)}</span>
        <button class="button button-outline" type="button" data-action="add-cart" data-id="${id}">Add to bag</button>
      </div>
    </div>
  </article>`;
}

function filteredProducts() {
  const normalized = searchTerm.trim().toLowerCase();
  const result = products.filter(product =>
    `${product.name ?? ""} ${product.description ?? ""}`.toLowerCase().includes(normalized)
  );
  if (activeSort === "price-low") result.sort((a, b) => Number(a.price) - Number(b.price));
  if (activeSort === "price-high") result.sort((a, b) => Number(b.price) - Number(a.price));
  if (activeSort === "name") result.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  return result;
}

function catalogMarkup() {
  const categories = [...new Set([
    ...knownCategoryIds,
    ...products.map(product => String(product.categoryId ?? "")).filter(Boolean)
  ])].sort((a, b) => Number(a) - Number(b));
  const listing = filteredProducts();
  return `<section class="hero">
    <div class="hero-copy">
      <p class="eyebrow">Good things, thoughtfully chosen</p>
      <h1>Make room for the everyday.</h1>
      <p>Useful essentials and little upgrades, selected to bring a bit more intention to your day.</p>
      <a class="button button-dark" href="#catalog">Explore the collection <span aria-hidden="true">→</span></a>
    </div>
    <div class="hero-art" aria-hidden="true"><span class="art-sun"></span><span class="art-oval"></span><span class="art-stem"></span><span class="art-leaf art-leaf-one"></span><span class="art-leaf art-leaf-two"></span><span class="art-vase"></span></div>
  </section>
  <section id="catalog">
    <div class="section-heading"><div><p class="eyebrow">Made for living</p><h2>Shop the collection</h2></div><p>${products.length} ${products.length === 1 ? "thoughtful find" : "thoughtful finds"}</p></div>
    <div class="catalog-tools">
      <label class="search-field"><input id="product-search" type="search" value="${escapeHtml(searchTerm)}" placeholder="Search products…" aria-label="Search products"></label>
      <div class="form-grid" style="grid-template-columns: repeat(2, minmax(125px, 1fr)); gap: 9px">
        <label class="field" style="margin:0"><span class="hidden">Category</span><select id="category-filter" aria-label="Filter by category"><option value="">All categories</option>${categories.map(id => `<option value="${escapeHtml(id)}" ${activeCategory === id ? "selected" : ""}>Category #${escapeHtml(id)}</option>`).join("")}</select></label>
        <label class="field" style="margin:0"><span class="hidden">Sort</span><select id="product-sort" aria-label="Sort products">
          <option value="featured" ${activeSort === "featured" ? "selected" : ""}>Featured</option>
          <option value="price-low" ${activeSort === "price-low" ? "selected" : ""}>Price: low to high</option>
          <option value="price-high" ${activeSort === "price-high" ? "selected" : ""}>Price: high to low</option>
          <option value="name" ${activeSort === "name" ? "selected" : ""}>Name: A to Z</option>
        </select></label>
      </div>
    </div>
    ${listing.length ? `<div class="product-grid">${listing.map(productCard).join("")}</div>` : emptyState("Nothing found just yet", "Try another search or choose a different category.")}
  </section>`;
}

async function loadShop() {
  app.innerHTML = loadingState("Finding the good stuff…");
  try {
    products = await api.get("products", activeCategory ? { categoryId: activeCategory } : undefined);
    if (!Array.isArray(products)) throw new Error("The products response was not a list.");
    knownCategoryIds = [...new Set([...knownCategoryIds, ...products.map(product => String(product.categoryId ?? "")).filter(Boolean)])];
    app.innerHTML = catalogMarkup();
  } catch (error) {
    app.innerHTML = errorState(error.message);
  }
}

function loginMarkup() {
  return `<div class="page-title"><p class="eyebrow">Welcome back</p><h1>Sign in</h1><p>Sign in to view your orders and continue to secure checkout.</p></div>
    <div class="panel" style="max-width:470px">
      <form data-form="login" novalidate>
        <div class="form-error" role="alert"></div>
        <div class="field"><label for="login-email">Email address</label><input id="login-email" name="email" type="email" autocomplete="email" required></div>
        <div class="field"><label for="login-password">Password</label><input id="login-password" name="password" type="password" autocomplete="current-password" required></div>
        <div class="form-footer"><span class="form-switch">New to Fieldwork? <a href="#/register">Create an account</a></span><button class="button button-dark" type="submit">Sign in</button></div>
      </form>
    </div>`;
}

function registerMarkup() {
  return `<div class="page-title"><p class="eyebrow">A good place to start</p><h1>Create your account</h1><p>Join us to check out and keep track of your orders.</p></div>
    <div class="panel" style="max-width:520px">
      <form data-form="register" novalidate>
        <div class="form-error" role="alert"></div>
        <div class="field"><label for="register-name">Name</label><input id="register-name" name="name" type="text" maxlength="255" autocomplete="name" required></div>
        <div class="field"><label for="register-email">Email address</label><input id="register-email" name="email" type="email" autocomplete="email" required><p class="field-help">Use lowercase letters, as required by the API.</p></div>
        <div class="field"><label for="register-password">Password</label><input id="register-password" name="password" type="password" minlength="6" maxlength="25" autocomplete="new-password" required><p class="field-help">Use 6–25 characters.</p></div>
        <div class="form-footer"><span class="form-switch">Already registered? <a href="#/login">Sign in</a></span><button class="button button-dark" type="submit">Create account</button></div>
      </form>
    </div>`;
}

async function loadCart() {
  const id = cartId();
  if (!id) {
    setCartCount(0);
    return null;
  }
  try {
    const cart = await api.get(`carts/${encodeURIComponent(id)}`);
    setCartCount((cart.items ?? []).reduce((sum, item) => sum + Number(item.quantity || 0), 0));
    return cart;
  } catch (error) {
    if (error.status === 404) {
      saveCartId(null);
      setCartCount(0);
      return null;
    }
    throw error;
  }
}

async function renderCart() {
  app.innerHTML = loadingState("Opening your bag…");
  try {
    const cart = await loadCart();
    if (!cart || !cart.items?.length) {
      app.innerHTML = `<div class="page-title"><p class="eyebrow">Your selection</p><h1>Your bag</h1><p>A good find is waiting to come along.</p></div>
        ${emptyState("Your bag is taking a breather", "When something catches your eye, add it here and it will be ready when you are.", '<a href="#/shop" class="button button-primary">Explore the collection</a>')}`;
      return;
    }
    const rows = cart.items.map(item => `<div class="cart-row">
      <div class="cart-thumb"><span class="product-object" aria-hidden="true"></span></div>
      <div><p class="cart-item-name">${escapeHtml(item.product?.name)}</p><p class="cart-item-detail">${money(item.product?.price)} each</p>
        <div class="cart-item-controls"><label class="hidden" for="qty-${Number(item.product?.id)}">Quantity for ${escapeHtml(item.product?.name)}</label><input class="quantity-input" id="qty-${Number(item.product?.id)}" type="number" min="1" max="1000" value="${Number(item.quantity)}" data-quantity-id="${Number(item.product?.id)}"><button class="button-link" type="button" data-action="remove-cart" data-id="${Number(item.product?.id)}">Remove</button></div>
      </div>
      <div class="cart-row-end"><strong>${money(item.totalPrice)}</strong></div>
    </div>`).join("");
    app.innerHTML = `<div class="page-title"><p class="eyebrow">Your selection</p><h1>Your bag</h1><p>Review your items before checking out.</p></div>
      <div class="content-grid"><section class="panel"><h2>Items <span class="subtle">(${cart.items.length})</span></h2>${rows}
        <button class="button-link" type="button" data-action="clear-cart">Clear bag</button></section>
        <aside class="panel"><h2>Order summary</h2><div class="summary-line"><span>Subtotal</span><span>${money(cart.totalPrice)}</span></div><div class="summary-line"><span>Shipping &amp; taxes</span><span>Calculated at checkout</span></div><div class="summary-line summary-total"><span>Total</span><span>${money(cart.totalPrice)}</span></div>
        <button class="button button-primary full-width" type="button" data-action="checkout">Continue to checkout <span aria-hidden="true">→</span></button>
        <p class="summary-note">Checkout requires an account. You’ll complete payment securely on Stripe.</p></aside></div>`;
  } catch (error) {
    app.innerHTML = errorState(error.message);
  }
}

async function renderOrders() {
  app.innerHTML = loadingState("Finding your orders…");
  try {
    const orders = await api.get("orders");
    app.innerHTML = `<div class="page-title"><p class="eyebrow">Your purchases</p><h1>Order history</h1><p>Every order, all in one place.</p></div>
      ${orders.length ? `<div class="data-list">${orders.map(order => {
        const status = String(order.status ?? "UNKNOWN").toLowerCase();
        return `<div class="data-row"><div class="data-row-main"><strong>Order #${escapeHtml(order.id)}</strong><span>${dateTime(order.createdAt)} · ${Number(order.items?.length ?? 0)} ${order.items?.length === 1 ? "item" : "items"}</span></div>
          <div class="data-row-actions"><span class="badge badge-${escapeHtml(status)}">${escapeHtml(order.status)}</span><strong>${money(order.totalPrice)}</strong><button class="button-link" type="button" data-action="order-detail" data-id="${Number(order.id)}">Details</button></div></div>`;
      }).join("")}</div>` : emptyState("No orders yet", "Once you place your first order, you’ll find it here.", '<a href="#/shop" class="button button-primary">Browse the collection</a>')}`;
  } catch (error) {
    app.innerHTML = errorState(error.message);
  }
}

async function renderCheckoutSuccess() {
  const orderId = new URLSearchParams(window.location.hash.split("?")[1] ?? "").get("orderId");
  if (!orderId || !/^\d+$/.test(orderId)) {
    app.innerHTML = emptyState("Order confirmation", "The checkout return URL did not include a valid order reference.", '<a href="#/orders" class="button button-primary">View order history</a>');
    return;
  }
  app.innerHTML = loadingState("Confirming your order…");
  try {
    const order = await api.get(`orders/${encodeURIComponent(orderId)}`);
    localStorage.removeItem(CHECKOUT_SNAPSHOT_KEY);
    app.innerHTML = `<div class="page-title"><p class="eyebrow">Checkout complete</p><h1>Thank you.</h1><p>Your order has been received. Payment status may take a moment to update.</p></div>
      <section class="panel" style="max-width:620px"><div class="data-row" style="padding-left:0;padding-right:0;border-top:0"><div class="data-row-main"><strong>Order #${escapeHtml(order.id)}</strong><span>${dateTime(order.createdAt)}</span></div><span class="badge badge-${escapeHtml(String(order.status).toLowerCase())}">${escapeHtml(order.status)}</span></div>
      ${(order.items ?? []).map(item => `<div class="order-detail-item"><span>${escapeHtml(item.product?.name)} × ${Number(item.quantity)}</span><strong>${money(item.totalPrice)}</strong></div>`).join("")}
      <div class="summary-line summary-total"><span>Total</span><span>${money(order.totalPrice)}</span></div><a class="button button-primary" href="#/orders">View all orders</a></section>`;
  } catch (error) {
    app.innerHTML = errorState(error.message);
  }
}

function renderCheckoutCancel() {
  let items = [];
  try {
    items = JSON.parse(localStorage.getItem(CHECKOUT_SNAPSHOT_KEY) ?? "[]");
  } catch {
    localStorage.removeItem(CHECKOUT_SNAPSHOT_KEY);
  }
  const recoverable = Array.isArray(items) && items.length > 0;
  app.innerHTML = `<div class="page-title"><p class="eyebrow">Checkout</p><h1>No payment was made.</h1><p>You can return to the shop, or restore your previous bag and try again.</p></div>
    ${recoverable ? `<section class="panel" style="max-width:650px"><h2>Your saved selection</h2>${items.map(item => `<div class="order-detail-item"><span>${escapeHtml(item.name)} × ${Number(item.quantity)}</span><strong>${money(Number(item.price) * Number(item.quantity))}</strong></div>`).join("")}
      <button class="button button-primary" type="button" data-action="restore-cart">Restore my bag</button> <a class="button button-outline" href="#/shop">Continue shopping</a></section>` : emptyState("Your bag is ready when you are", "Your saved selection is no longer available.", '<a href="#/shop" class="button button-primary">Return to shop</a>')}`;
}

async function renderAccount() {
  app.innerHTML = loadingState("Opening your account…");
  try {
    const user = getCurrentUser();
    const profile = await api.get(`users/${encodeURIComponent(user.id)}`);
    app.innerHTML = `<div class="page-title"><p class="eyebrow">Personal details</p><h1>Your account</h1><p>Keep your account information up to date.</p></div>
      <div class="profile-card"><div class="profile-avatar">${escapeHtml(initials(profile.name))}</div><div><strong>${escapeHtml(profile.name)}</strong><span>${escapeHtml(profile.email)}</span></div></div>
      <div class="content-grid"><section class="panel"><h2>Profile information</h2><form data-form="profile" data-id="${Number(profile.id)}" novalidate><div class="form-error" role="alert"></div>
        <div class="field"><label for="profile-name">Name</label><input id="profile-name" name="name" value="${escapeHtml(profile.name)}" maxlength="255" required></div>
        <div class="field"><label for="profile-email">Email address</label><input id="profile-email" name="email" type="email" value="${escapeHtml(profile.email)}" required></div>
        <button class="button button-primary" type="submit">Save changes</button></form></section>
        <section class="panel"><h2>Change password</h2><form data-form="password" data-id="${Number(profile.id)}" novalidate><div class="form-error" role="alert"></div>
        <div class="field"><label for="old-password">Current password</label><input id="old-password" name="oldPassword" type="password" autocomplete="current-password" required></div>
        <div class="field"><label for="new-password">New password</label><input id="new-password" name="newPassword" type="password" autocomplete="new-password" required></div>
        <button class="button button-outline" type="submit">Update password</button><p class="field-help" style="margin-top:13px">The API verifies your current password but does not publish additional password rules.</p></form></section></div>`;
  } catch (error) {
    app.innerHTML = errorState(error.message);
  }
}

function categoryInput(selected = "") {
  const ids = [...new Set(products.map(product => Number(product.categoryId)).filter(Number.isInteger))].sort((a, b) => a - b);
  const datalist = ids.map(id => `<option value="${id}">`).join("");
  return `<input id="product-category" name="categoryId" type="number" min="1" max="127" list="category-ids" value="${escapeHtml(selected)}" required>
    <datalist id="category-ids">${datalist}</datalist>
    <p class="field-help">Enter an existing category ID${ids.length ? ` (seen on products: ${ids.join(", ")})` : ""}. No category-list API is available.</p>`;
}

function productForm(product = null) {
  const editing = Boolean(product);
  showDialog(`<p class="eyebrow">${editing ? "Product details" : "New listing"}</p><h2 id="dialog-title" class="dialog-heading">${editing ? "Edit product" : "Add a product"}</h2>
    <form data-form="product" data-id="${editing ? Number(product.id) : ""}" novalidate><div class="form-error" role="alert"></div>
      <div class="field"><label for="product-name">Name</label><input id="product-name" name="name" maxlength="255" value="${escapeHtml(product?.name ?? "")}" required></div>
      <div class="field"><label for="product-price">Price</label><input id="product-price" name="price" type="number" min="0.01" step="0.01" value="${escapeHtml(product?.price ?? "")}" required></div>
      <div class="field"><label for="product-description">Description</label><textarea id="product-description" name="description" required>${escapeHtml(product?.description ?? "")}</textarea></div>
      <div class="field"><label for="product-category">Category ID</label>${categoryInput(product?.categoryId ?? "")}</div>
      <div class="form-footer"><span></span><button class="button button-primary" type="submit">${editing ? "Save product" : "Create product"}</button></div>
    </form>`);
  document.querySelector("#product-category").focus();
}

function adminMarkup(message) {
  const categories = [...new Set(products.map(product => String(product.categoryId ?? "")).filter(Boolean))];
  return `<div class="page-title"><p class="eyebrow">Store administration</p><h1>Manage the store</h1><p>Maintain the catalog and customer accounts.</p></div>
    <div class="admin-intro"><div><h2>${escapeHtml(message || "Administrator access")}</h2><p>Changes here are saved directly through the store API.</p></div><span class="badge">Admin</span></div>
    <section><div class="toolbar"><div><h2>Product catalog</h2><p class="subtle">${products.length} items · ${categories.length} category IDs</p></div><button class="button button-primary" type="button" data-action="new-product">＋ Add product</button></div>
      ${products.length ? `<div class="table-wrap"><table><thead><tr><th>Product</th><th>Category ID</th><th>Price</th><th>Actions</th></tr></thead><tbody>${products.map(product => `<tr><td><strong>${escapeHtml(product.name)}</strong><br><span class="subtle">${escapeHtml(product.description)}</span></td><td>#${escapeHtml(product.categoryId ?? "—")}</td><td>${money(product.price)}</td><td><button class="button-link" type="button" data-action="edit-product" data-id="${Number(product.id)}">Edit</button><button class="button-link" type="button" data-action="delete-product" data-id="${Number(product.id)}">Delete</button></td></tr>`).join("")}</tbody></table></div>` : emptyState("No products in the catalog", "Add products after choosing a valid category ID.")}</section>
    <section style="margin-top:42px"><div class="toolbar"><div><h2>Customer accounts</h2><p class="subtle">Sort by name or email. Account deletion is permanent.</p></div>
      <button class="button button-outline" type="button" data-action="load-users">Load accounts</button></div><div id="users-area"></div></section>`;
}

async function renderAdmin() {
  app.innerHTML = loadingState("Checking administrator access…");
  try {
    const [message, listing] = await Promise.all([api.get("admin/hello"), api.get("products")]);
    products = Array.isArray(listing) ? listing : [];
    knownCategoryIds = [...new Set([...knownCategoryIds, ...products.map(product => String(product.categoryId ?? "")).filter(Boolean)])];
    app.innerHTML = adminMarkup(message);
  } catch (error) {
    app.innerHTML = errorState(error.message);
  }
}

async function renderRoute() {
  currentRoute = getRoute();
  updateHeader();
  if (["orders", "account", "admin", "checkout-success"].includes(currentRoute) && !protectRoute(currentRoute)) return;
  if (currentRoute === "admin" && getCurrentRole() !== "ADMIN") {
    app.innerHTML = emptyState("Administrator access only", "Your account cannot open store management.", '<a href="#/shop" class="button button-primary">Return to shop</a>');
    return;
  }
  switch (currentRoute) {
    case "shop": await loadShop(); break;
    case "cart": await renderCart(); break;
    case "orders": await renderOrders(); break;
    case "checkout-success": await renderCheckoutSuccess(); break;
    case "checkout-cancel": renderCheckoutCancel(); break;
    case "account": await renderAccount(); break;
    case "admin": await renderAdmin(); break;
    case "login": app.innerHTML = loginMarkup(); break;
    case "register": app.innerHTML = registerMarkup(); break;
    default: navigate("shop");
  }
  updateHeader();
}

function showFormError(form, error) {
  const element = form.querySelector(".form-error");
  if (!element) return;
  element.textContent = translate(error.message || "Something went wrong. Please try again.");
  element.classList.add("visible");
}

async function addToCart(id, button) {
  button.disabled = true;
  try {
    let idOfCart = cartId();
    if (!idOfCart) {
      const created = await api.post("carts");
      if (!created?.id) throw new Error("The API did not return a cart ID.");
      idOfCart = created.id;
      saveCartId(idOfCart);
    }
    await api.post(`carts/${encodeURIComponent(idOfCart)}/items`, { productId: Number(id) });
    const cart = await loadCart();
    showToast("Added to your bag.");
    if (currentRoute === "cart" && cart) renderCart();
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    button.disabled = false;
  }
}

async function showProductDetail(id) {
  showDialog(loadingState("Loading product details…"));
  try {
    const product = await api.get(`products/${encodeURIComponent(id)}`);
    document.querySelector("#dialog-content").innerHTML = `<p class="eyebrow">A closer look</p><h2 id="dialog-title" class="dialog-heading">${escapeHtml(product.name)}</h2>
      <p class="product-category">Category #${escapeHtml(product.categoryId ?? "—")}</p><div class="detail-meta"><span>Price</span><strong>${money(product.price)}</strong></div>
      <p class="detail-description">${escapeHtml(product.description || "No description provided.")}</p>
      <button class="button button-primary full-width" type="button" data-action="dialog-add-cart" data-id="${Number(product.id)}">Add to bag</button>`;
  } catch (error) {
    document.querySelector("#dialog-content").innerHTML = `<p class="eyebrow">Product details</p><h2 id="dialog-title" class="dialog-heading">We couldn't open this product</h2><p class="dialog-copy">${escapeHtml(error.message)}</p>`;
  }
}

async function showOrderDetail(id) {
  showDialog(loadingState("Loading order…"));
  try {
    const order = await api.get(`orders/${encodeURIComponent(id)}`);
    document.querySelector("#dialog-content").innerHTML = `<p class="eyebrow">Order details</p><h2 id="dialog-title" class="dialog-heading">Order #${escapeHtml(order.id)}</h2>
      <p class="dialog-copy">${dateTime(order.createdAt)} · <span class="badge badge-${escapeHtml(String(order.status).toLowerCase())}">${escapeHtml(order.status)}</span></p>
      <div class="order-detail-items">${(order.items ?? []).map(item => `<div class="order-detail-item"><span>${escapeHtml(item.product?.name)} × ${Number(item.quantity)}</span><strong>${money(item.totalPrice)}</strong></div>`).join("")}</div>
      <div class="summary-line summary-total"><span>Total</span><span>${money(order.totalPrice)}</span></div>`;
  } catch (error) {
    document.querySelector("#dialog-content").innerHTML = `<p class="eyebrow">Order details</p><h2 id="dialog-title" class="dialog-heading">We couldn't open this order</h2><p class="dialog-copy">${escapeHtml(error.message)}</p>`;
  }
}

async function runCheckout(button) {
  if (!protectRoute("cart")) return;
  const id = cartId();
  if (!id) {
    showToast("Your bag is empty.", "error");
    return;
  }
  button.disabled = true;
  let checkoutCreated = false;
  try {
    const cart = await api.get(`carts/${encodeURIComponent(id)}`);
    localStorage.setItem(CHECKOUT_SNAPSHOT_KEY, JSON.stringify((cart.items ?? []).map(item => ({
      productId: Number(item.product?.id),
      name: item.product?.name,
      price: item.product?.price,
      quantity: Number(item.quantity)
    }))));
    const result = await api.post("checkout", { cartId: id });
    checkoutCreated = true;
    const checkoutUrl = safeExternalUrl(result?.checkoutUrl);
    if (!checkoutUrl) {
      saveCartId(null);
      navigate("checkout-cancel");
      throw new Error("Checkout was created, but the API returned an invalid checkout URL. You can restore your bag.");
    }
    saveCartId(null);
    setCartCount(0);
    window.location.assign(checkoutUrl);
  } catch (error) {
    if (!checkoutCreated) localStorage.removeItem(CHECKOUT_SNAPSHOT_KEY);
    showToast(error.message, "error");
    button.disabled = false;
  }
}

async function restoreCheckoutCart(button) {
  let items;
  try {
    items = JSON.parse(localStorage.getItem(CHECKOUT_SNAPSHOT_KEY) ?? "[]");
  } catch {
    localStorage.removeItem(CHECKOUT_SNAPSHOT_KEY);
    showToast("The saved bag could not be read. Please shop again.", "error");
    renderCheckoutCancel();
    return;
  }
  if (!Array.isArray(items) || !items.length) {
    showToast("There is no saved bag to restore.", "error");
    renderCheckoutCancel();
    return;
  }
  button.disabled = true;
  try {
    const cart = await api.post("carts");
    if (!cart?.id) throw new Error("The API did not return a cart ID.");
    saveCartId(cart.id);
    for (const item of items) {
      if (!Number.isInteger(item.productId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) {
        throw new Error("A saved cart item is invalid and could not be restored.");
      }
      await api.post(`carts/${encodeURIComponent(cart.id)}/items`, { productId: item.productId });
      if (item.quantity > 1) {
        await api.put(`carts/${encodeURIComponent(cart.id)}/items/${item.productId}`, { quantity: item.quantity });
      }
    }
    localStorage.removeItem(CHECKOUT_SNAPSHOT_KEY);
    showToast("Your bag has been restored.");
    navigate("cart");
  } catch (error) {
    showToast(`${error.message} Your partially restored bag is available in the bag page.`, "error");
    button.disabled = false;
  }
}

async function loadUsers() {
  const area = document.querySelector("#users-area");
  if (!area) return;
  area.innerHTML = loadingState("Loading customer accounts…");
  try {
    const users = await api.get("users", { sort: userSort });
    area.innerHTML = `<div class="toolbar"><span class="subtle">${users.length} accounts</span><label class="field" style="margin:0"><span class="hidden">Sort accounts</span><select id="user-sort" aria-label="Sort accounts"><option value="name" ${userSort === "name" ? "selected" : ""}>Sort by name</option><option value="email" ${userSort === "email" ? "selected" : ""}>Sort by email</option></select></label></div>
      ${users.length ? `<div class="data-list">${users.map(user => `<div class="data-row"><div class="data-row-main"><strong>${escapeHtml(user.name)}</strong><span>${escapeHtml(user.email)} · #${escapeHtml(user.id)}</span></div>
        <div class="data-row-actions"><button class="button-link" type="button" data-action="edit-user" data-id="${Number(user.id)}">Edit</button><button class="button-link" type="button" data-action="delete-user" data-id="${Number(user.id)}">Delete</button></div></div>`).join("")}</div>` : emptyState("No customer accounts", "There are no accounts to display.")}`;
  } catch (error) {
    area.innerHTML = errorState(error.message, "load-users");
  }
}

async function editProduct(id) {
  try {
    const product = await api.get(`products/${encodeURIComponent(id)}`);
    productForm(product);
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function editUser(id) {
  try {
    const user = await api.get(`users/${encodeURIComponent(id)}`);
    showDialog(`<p class="eyebrow">Customer account #${escapeHtml(user.id)}</p><h2 id="dialog-title" class="dialog-heading">Edit customer</h2>
      <form data-form="user" data-id="${Number(user.id)}" novalidate><div class="form-error" role="alert"></div>
        <div class="field"><label for="user-name">Name</label><input id="user-name" name="name" maxlength="255" value="${escapeHtml(user.name)}" required></div>
        <div class="field"><label for="user-email">Email address</label><input id="user-email" name="email" type="email" value="${escapeHtml(user.email)}" required></div>
        <div class="form-footer"><span></span><button class="button button-primary" type="submit">Save changes</button></div></form>`);
  } catch (error) {
    showToast(error.message, "error");
  }
}

async function onFormSubmit(form) {
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  const values = Object.fromEntries(new FormData(form).entries());
  const submit = form.querySelector('[type="submit"]');
  submit.disabled = true;
  form.querySelector(".form-error")?.classList.remove("visible");
  try {
    switch (form.dataset.form) {
      case "login": {
        const user = await login(values.email.trim(), values.password);
        showToast(`Welcome back, ${user.name}.`);
        navigate(sessionStorage.getItem("fieldwork.afterLogin") || "shop");
        sessionStorage.removeItem("fieldwork.afterLogin");
        break;
      }
      case "register": {
        if (values.email !== values.email.toLowerCase()) throw new Error("Email must be in lowercase.");
        await register(values.name.trim(), values.email.trim(), values.password);
        showToast("Your account is ready. Sign in to continue.");
        navigate("login");
        break;
      }
      case "profile": {
        if (!values.name.trim() || !values.email.trim()) throw new Error("Name and email are required.");
        await api.put(`users/${form.dataset.id}`, { name: values.name.trim(), email: values.email.trim() });
        const user = getCurrentUser();
        user.name = values.name.trim();
        user.email = values.email.trim();
        showToast("Your profile has been updated.");
        await renderAccount();
        break;
      }
      case "password": {
        try {
          await api.post(`users/${form.dataset.id}/change-password`, { oldPassword: values.oldPassword, newPassword: values.newPassword });
        } catch (error) {
          if (error.status === 401) throw new Error("The current password may be incorrect, or your sign-in may have expired. Check the password and try again.");
          throw error;
        }
        showToast("Your password has been updated.");
        form.reset();
        break;
      }
      case "product": {
        const payload = {
          name: values.name.trim(),
          price: Number(values.price),
          description: values.description.trim(),
          categoryId: Number(values.categoryId)
        };
        if (!Number.isInteger(payload.categoryId) || payload.categoryId < 1 || payload.categoryId > 127) {
          throw new Error("Category ID must be an integer from 1 to 127 and match an existing category.");
        }
        if (!payload.name || !payload.description || !Number.isFinite(payload.price) || payload.price <= 0) {
          throw new Error("Name, description, and a price greater than zero are required.");
        }
        if (form.dataset.id) {
          payload.id = Number(form.dataset.id);
          await api.put(`products/${form.dataset.id}`, payload);
        } else {
          await api.post("products", payload);
        }
        closeDialog();
        showToast(form.dataset.id ? "Product updated." : "Product created.");
        await renderAdmin();
        break;
      }
      case "user": {
        if (!values.name.trim() || !values.email.trim()) throw new Error("Name and email are required.");
        await api.put(`users/${form.dataset.id}`, { name: values.name.trim(), email: values.email.trim() });
        closeDialog();
        showToast("Customer account updated.");
        await loadUsers();
        break;
      }
    }
  } catch (error) {
    if (form.dataset.form === "product" && error.status === 400) {
      showFormError(form, new Error("The API rejected these product details. Confirm the category ID exists and all required fields are filled in."));
    } else {
      showFormError(form, error);
    }
  } finally {
    if (submit.isConnected) submit.disabled = false;
  }
}

document.addEventListener("click", async event => {
  const actionElement = event.target.closest("[data-action]");
  if (!actionElement) return;
  const action = actionElement.dataset.action;
  const id = actionElement.dataset.id;
  switch (action) {
    case "language-toggle":
      setLanguage(currentLanguage() === "ar" ? "en" : "ar");
      break;
    case "go-login": navigate("login"); break;
    case "logout":
      logout();
      showToast("You’ve signed out on this device.");
      navigate("shop");
      break;
    case "close-dialog": closeDialog(); break;
    case "add-cart": await addToCart(id, actionElement); break;
    case "dialog-add-cart": closeDialog(); await addToCart(id, actionElement); break;
    case "product-detail": await showProductDetail(id); break;
    case "order-detail": await showOrderDetail(id); break;
    case "checkout": await runCheckout(actionElement); break;
    case "restore-cart": await restoreCheckoutCart(actionElement); break;
    case "clear-cart":
      if (!cartId() || !window.confirm(translate("Remove every item from your bag?"))) return;
      try {
        await api.delete(`carts/${encodeURIComponent(cartId())}/items`);
        setCartCount(0);
        await renderCart();
        showToast("Your bag is clear.");
      } catch (error) { showToast(error.message, "error"); }
      break;
    case "remove-cart":
      try {
        await api.delete(`carts/${encodeURIComponent(cartId())}/items/${encodeURIComponent(id)}`);
        await renderCart();
        showToast("Item removed.");
      } catch (error) { showToast(error.message, "error"); }
      break;
    case "new-product": productForm(); break;
    case "edit-product": await editProduct(id); break;
    case "delete-product":
      if (!window.confirm(translate("Delete this product? This cannot be undone."))) return;
      try {
        await api.delete(`products/${encodeURIComponent(id)}`);
        showToast("Product deleted.");
        await renderAdmin();
      } catch (error) { showToast(error.message, "error"); }
      break;
    case "load-users": await loadUsers(); break;
    case "edit-user": await editUser(id); break;
    case "delete-user":
      if (Number(id) === Number(getCurrentUser()?.id)) {
        showToast("Sign in as a different administrator before deleting this account.", "error");
        return;
      }
      if (!window.confirm(translate("Permanently delete this account? This cannot be undone."))) return;
      try {
        await api.delete(`users/${encodeURIComponent(id)}`);
        showToast("Customer account deleted.");
        await loadUsers();
      } catch (error) { showToast(error.message, "error"); }
      break;
    case "retry-page": await renderRoute(); break;
    default: break;
  }
});

document.addEventListener("submit", async event => {
  const form = event.target.closest("form[data-form]");
  if (!form) return;
  event.preventDefault();
  await onFormSubmit(form);
});

document.addEventListener("change", async event => {
  if (event.target.id === "category-filter") {
    activeCategory = event.target.value;
    await loadShop();
  } else if (event.target.id === "product-sort") {
    activeSort = event.target.value;
    app.innerHTML = catalogMarkup();
  } else if (event.target.matches("[data-quantity-id]")) {
    const quantity = Number(event.target.value);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000) {
      showToast("Quantity must be between 1 and 1000.", "error");
      await renderCart();
      return;
    }
    try {
      await api.put(`carts/${encodeURIComponent(cartId())}/items/${encodeURIComponent(event.target.dataset.quantityId)}`, { quantity });
      await renderCart();
      showToast("Quantity updated.");
    } catch (error) { showToast(error.message, "error"); }
  } else if (event.target.id === "user-sort") {
    userSort = event.target.value;
    await loadUsers();
  }
});

document.addEventListener("input", event => {
  if (event.target.id !== "product-search") return;
  const start = event.target.selectionStart;
  const end = event.target.selectionEnd;
  searchTerm = event.target.value;
  app.innerHTML = catalogMarkup();
  const replacement = document.querySelector("#product-search");
  replacement.focus();
  replacement.setSelectionRange(start, end);
});

window.addEventListener("hashchange", renderRoute);
window.addEventListener("store:auth-changed", () => {
  updateHeader();
  if (["orders", "account", "admin"].includes(currentRoute) && !isAuthenticated()) navigate("login");
});

async function start() {
  try {
    await initializeAuth();
  } catch (error) {
    showToast(error.message, "error");
  }
  updateHeader();
  await renderRoute();
}

start();
