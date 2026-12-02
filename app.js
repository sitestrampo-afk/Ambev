"use strict";

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const formatPrice = (cents) => money.format(cents / 100);
const normalize = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
const storageKey = "vila-bebidas-carrinho-v1";
const maxQuantity = 99;
const phone = loja.whatsapp.trim();
const hasWhatsApp = /^[1-9]\d{7,14}$/.test(phone);
const productsById = new Map(produtos.map((product) => [product.id, product]));
const cart = restoreCart();

const search = document.querySelector("#search");
const catalog = document.querySelector("#catalogo");
const filters = document.querySelector("#filters");
const grid = document.querySelector("#products");
const productTemplate = document.querySelector("#product-template");
const resultCount = document.querySelector("#result-count");
const emptyProducts = document.querySelector("#empty-products");
const openCart = document.querySelector("#open-cart");
const cartCount = document.querySelector("#cart-count");
const dialog = document.querySelector("#cart");
const cartBody = document.querySelector("#cart-body");
const cartSummary = document.querySelector("#cart-summary");
const subtotal = document.querySelector("#subtotal");
const checkout = document.querySelector("#checkout");
const checkoutWarning = document.querySelector("#checkout-warning");
const announcement = document.querySelector("#announcement");
const notice = document.querySelector("#notice");

let activeCategory = "";
let noticeTimer;

function restoreCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
    return new Map(produtos.flatMap(({ id }) => {
      const quantity = saved?.[id];
      return Number.isInteger(quantity) && quantity > 0
        ? [[id, Math.min(quantity, maxQuantity)]]
        : [];
    }));
  } catch {
    return new Map();
  }
}

function changeQuantity(id, difference) {
  const quantity = (cart.get(id) || 0) + difference;

  if (quantity > 0) {
    cart.set(id, quantity);
  } else {
    cart.delete(id);
  }
  try {
    localStorage.setItem(storageKey, JSON.stringify(Object.fromEntries(cart)));
  } catch {
    // O carrinho continua disponível durante a visita.
  }
  renderCart();
}

function whatsAppUrl(message) {
  const url = new URL(`https://wa.me/${phone}`);
  url.searchParams.set("text", message);
  return url.href;
}

function notify(message) {
  clearTimeout(noticeTimer);
  notice.textContent = message;
  notice.hidden = false;
  noticeTimer = setTimeout(() => {
    notice.hidden = true;
  }, 3200);
}

function renderProducts() {
  const terms = normalize(search.value.trim()).split(/\s+/).filter(Boolean);
  const visible = produtos.filter((product) => {
    const searchable = normalize(`${product.nome} ${product.categoria} ${product.tamanho}`);
    return (!activeCategory || product.categoria === activeCategory)
      && terms.every((term) => searchable.includes(term));
  });

  const cards = visible.map((product) => {
    const card = productTemplate.content.cloneNode(true);
    card.querySelector("img").src = product.imagem;
    card.querySelector(".product-category").textContent = product.categoria;
    card.querySelector("h3").textContent = product.nome;
    card.querySelector(".product-size").textContent = product.tamanho;
    card.querySelector(".price").textContent = formatPrice(product.preco);
    const add = card.querySelector(".add-button");
    add.dataset.product = product.id;
    add.setAttribute("aria-label", `Adicionar ${product.nome} ao carrinho`);
    return card;
  });

  grid.replaceChildren(...cards);
  emptyProducts.hidden = visible.length !== 0;
  resultCount.textContent = `${visible.length} ${visible.length === 1 ? "produto" : "produtos"}`;
  for (const button of filters.children) {
    button.setAttribute("aria-pressed", String(button.dataset.category === activeCategory));
  }
}

function cartRow(product, quantity) {
  const row = document.createElement("div");
  row.className = "cart-item";
  row.innerHTML = `
    <div><h3></h3><p></p></div>
    <strong class="cart-line-total"></strong>
    <div class="quantity">
      <button type="button" class="icon-button" data-change="-1"><svg class="icon" aria-hidden="true"><use href="#i-minus"></use></svg></button>
      <span></span>
      <button type="button" class="icon-button" data-change="1"><svg class="icon" aria-hidden="true"><use href="#i-plus"></use></svg></button>
    </div>
  `;
  row.querySelector("h3").textContent = product.nome;
  row.querySelector("p").textContent = `${product.tamanho} · ${formatPrice(product.preco)} por unidade`;
  row.querySelector(".cart-line-total").textContent = formatPrice(product.preco * quantity);
  row.querySelector(".quantity span").textContent = quantity;
  const [decrease, increase] = row.querySelectorAll("button");
  decrease.dataset.product = product.id;
  increase.dataset.product = product.id;
  decrease.setAttribute("aria-label", quantity === 1 ? `Remover ${product.nome}` : `Diminuir quantidade de ${product.nome}`);
  increase.setAttribute("aria-label", `Aumentar quantidade de ${product.nome}`);
  increase.disabled = quantity >= maxQuantity;
  return row;
}

function renderCart() {
  const focusedButton = cartBody.contains(document.activeElement) ? document.activeElement : null;
  const rows = [];
  const orderLines = [];
  let units = 0;
  let total = 0;

  for (const [id, quantity] of cart) {
    const product = productsById.get(id);
    const lineTotal = product.preco * quantity;
    units += quantity;
    total += lineTotal;
    rows.push(cartRow(product, quantity));
    orderLines.push(`• ${quantity} × ${product.nome} (${product.tamanho}) — ${formatPrice(lineTotal)}`);
  }

  cartCount.textContent = units;
  openCart.setAttribute("aria-label", `Meu carrinho, ${units} ${units === 1 ? "item" : "itens"}`);
  cartSummary.hidden = rows.length === 0;
  if (rows.length === 0) {
    const empty = document.createElement("p");
    empty.className = "cart-empty";
    empty.textContent = "Seu carrinho está vazio.";
    rows.push(empty);
  }
  cartBody.replaceChildren(...rows);
  if (focusedButton) {
    const enabledButtons = [...cartBody.querySelectorAll("button:not(:disabled)")];
    const sameProduct = enabledButtons.filter((button) => button.dataset.product === focusedButton.dataset.product);
    const current = sameProduct.find((button) => button.dataset.change === focusedButton.dataset.change);
    (current || sameProduct[0] || enabledButtons[0] || dialog.querySelector(".cart-heading button")).focus();
  }

  subtotal.textContent = formatPrice(total);
  checkout.hidden = !hasWhatsApp || units === 0;
  checkoutWarning.hidden = hasWhatsApp || units === 0;
  if (checkout.hidden) {
    checkout.removeAttribute("href");
  } else {
    const message = [
      `Olá, ${loja.nome}! Gostaria de fazer este pedido:`,
      "",
      ...orderLines,
      "",
      `Subtotal: ${formatPrice(total)}`,
      "Podem confirmar a disponibilidade e as opções de entrega ou retirada?",
    ].join("\n");
    checkout.href = whatsAppUrl(message);
  }
}

for (const category of ["", ...new Set(produtos.map((product) => product.categoria))]) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "filter";
  button.dataset.category = category;
  button.textContent = category || "Todas";
  filters.append(button);
}

filters.addEventListener("click", (event) => {
  const button = event.target.closest(".filter");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderProducts();
});
search.addEventListener("input", renderProducts);
document.querySelector("#search-form").addEventListener("submit", (event) => {
  event.preventDefault();
  catalog.scrollIntoView();
});
document.querySelector("#reset-filter").addEventListener("click", () => {
  search.value = "";
  activeCategory = "";
  renderProducts();
  filters.firstElementChild.focus();
});
grid.addEventListener("click", (event) => {
  const button = event.target.closest("[data-product]");
  if (!button) return;
  const product = productsById.get(button.dataset.product);
  if ((cart.get(product.id) || 0) >= maxQuantity) {
    notify("Limite de 99 unidades por produto.");
    return;
  }
  changeQuantity(product.id, 1);
  notify(`${product.nome} adicionado ao carrinho.`);
});
cartBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-change]");
  if (!button) return;
  const id = button.dataset.product;
  changeQuantity(id, Number(button.dataset.change));
  const quantity = cart.get(id) || 0;
  announcement.textContent = `${productsById.get(id).nome}, ${quantity} no carrinho.`;
});
openCart.addEventListener("click", () => dialog.showModal());
dialog.addEventListener("click", (event) => {
  if (event.target === dialog && event.clientX < dialog.getBoundingClientRect().left) dialog.close();
});
for (const button of document.querySelectorAll("[data-contact]")) {
  button.addEventListener("click", () => {
    if (!hasWhatsApp) {
      notify("WhatsApp da loja ainda não configurado.");
      return;
    }
    window.open(whatsAppUrl(`Olá, ${loja.nome}! Gostaria de falar sobre o catálogo.`), "_blank", "noopener,noreferrer");
  });
}

renderProducts();
renderCart();
