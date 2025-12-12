/* app.js - CODEx demo app (vanilla JS) */

/* ========== Utilities & Initial Data ========== */
const LS = (k, v) => v===undefined ? JSON.parse(localStorage.getItem(k)||'null') : localStorage.setItem(k, JSON.stringify(v));
const uid = () => 'id_' + Math.random().toString(36).slice(2,9);
const currency = n => `₹${Number(n).toLocaleString('en-IN')}`;
const now = () => new Date().toISOString();

/* Default products (sample) */
const DEFAULT_PRODUCTS = [
  {
    id: 'p1',
    title: "Classic White Tee",
    price: 699,
    category: "tshirts",
    image: "https://images.unsplash.com/photo-1520975666571-0c3a76b4d0a1?q=80&w=800&auto=format&fit=crop",
    images: [],
    desc: "Soft cotton tee with modern fit. Breathable, machine washable.",
    stock: 40,
    variants: { sizes: ["S","M","L","XL"], colors: ["White","Black","Grey"] },
    reviews: []
  },
  {
    id: 'p2',
    title: "Navy Slim Trousers",
    price: 1499,
    category: "trousers",
    image: "https://images.unsplash.com/photo-1612402040832-d7f2fe5323a1?q=80&w=800&auto=format&fit=crop",
    images: [],
    desc: "Comfort stretch fabric with clean lines for everyday wear.",
    stock: 20,
    variants: { sizes: ["30","32","34","36"], colors: ["Navy","Black"] },
    reviews: []
  },
  {
    id: 'p3',
    title: "Striped Long Sleeve",
    price: 799,
    category: "tshirts",
    image: "https://images.unsplash.com/photo-1602810318069-2c8b1a3f7ed9?q=80&w=800&auto=format&fit=crop",
    images: [],
    desc: "Fine cotton striped long-sleeve tee. Classic look.",
    stock: 15,
    variants: { sizes: ["S","M","L"], colors: ["Blue/White","Red/White"] },
    reviews: []
  },
  {
    id: 'p4',
    title: "Canvas Tote Bag",
    price: 499,
    category: "accessories",
    image: "https://images.unsplash.com/photo-1515548210895-7a9c5f3d6f8c?q=80&w=800&auto=format&fit=crop",
    images: [],
    desc: "Reusable tote for daily essentials.",
    stock: 80,
    variants: { sizes: [], colors: ["Natural"] },
    reviews: []
  },
  {
    id: 'p5',
    title: "Graphic Tee",
    price: 899,
    category: "tshirts",
    image: "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?q=80&w=800&auto=format&fit=crop",
    images: [],
    desc: "Bold print, relaxed fit.",
    stock: 26,
    variants: { sizes: ["M","L","XL"], colors: ["Black","White"] },
    reviews: []
  },
  {
    id: 'p6',
    title: "Casual Chinos",
    price: 1299,
    category: "trousers",
    image: "https://images.unsplash.com/photo-1551024709-8f23befc6f1f?q=80&w=800&auto=format&fit=crop",
    images: [],
    desc: "Versatile chinos with stretch for comfort.",
    stock: 12,
    variants: { sizes: ["30","32","34"], colors:["Khaki","Olive"] },
    reviews: []
  }
];

/* Seed localStorage if empty */
if (!LS('codex_products')) LS('codex_products', DEFAULT_PRODUCTS);
if (!LS('codex_cart')) LS('codex_cart', []);
if (!LS('codex_users')) LS('codex_users', [{id:'admin',email:'admin@codex.local',password:'admin',name:'Admin'}]); // WARNING: plain passwords for demo
if (!LS('codex_wishlist')) LS('codex_wishlist', []);
if (!LS('codex_orders')) LS('codex_orders', []);
if (!LS('codex_currentUser')) LS('codex_currentUser', null);

/* ========== Generic DOM helpers ========== */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const on = (el, ev, fn) => el && el.addEventListener(ev, fn);

/* ========== Theme & Ready UI common tasks ========== */
document.addEventListener('DOMContentLoaded', () => {
  // year
  const y = new Date().getFullYear();
  document.getElementById('year')?.textContent && (document.getElementById('year').textContent = y);

  // set theme (persist)
  const t = localStorage.getItem('codex_theme') || 'light';
  document.documentElement.setAttribute('data-theme', t);
  const themeButtons = $$('[id^=themeToggle]');
  themeButtons.forEach(b => {
    b.addEventListener('click', () => {
      const cur = document.documentElement.getAttribute('data-theme') || 'light';
      const next = cur === 'light' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', next);
      localStorage.setItem('codex_theme', next);
      b.setAttribute('aria-pressed', next === 'dark');
      b.textContent = next==='dark' ? '☀️' : '🌙';
    });
  });

  // header counts
  renderCartCount();
  renderWishCount();

  // search
  on($('#searchInput'), 'input', e => { renderProducts({q:e.target.value}); });
  on($('#searchInputProduct'), 'input', e => { localSearchNavigate(e.target.value); });

  // init page-specific UI
  const page = document.body;
  if (page) {
    if (location.pathname.endsWith('index.html') || location.pathname === '/' ) initIndexPage();
    if (location.pathname.endsWith('product.html')) initProductPage();
    if (location.pathname.endsWith('cart.html')) initCartPage();
    if (location.pathname.endsWith('checkout.html')) initCheckoutPage();
    if (location.pathname.endsWith('account.html')) initAccountPage();
    if (location.pathname.endsWith('admin.html')) initAdminPage();
  }

  // auth modal events
  on($('#loginBtn'), 'click', openAuth);
  on($('#loginBtnProduct'), 'click', openAuth);
  on($('#loginBtnCart'), 'click', openAuth);
  on($('#closeAuth'), 'click', closeAuth);
  on($('#showLogin'), 'click', ()=> renderAuthForm('login'));
  on($('#showRegister'), 'click', ()=> renderAuthForm('register'));

  // menu toggle for small screens
  on($('#menuToggle'), 'click', e=>{
    const nav = $('#mainNav');
    const expanded = e.currentTarget.getAttribute('aria-expanded') === 'true';
    e.currentTarget.setAttribute('aria-expanded', String(!expanded));
    nav.style.display = expanded ? 'none' : 'block';
  });
});

/* ========== Data helpers ========== */
function products() { return LS('codex_products') || []; }
function saveProducts(list) { LS('codex_products', list); }
function cart() { return LS('codex_cart') || []; }
function saveCart(c) { LS('codex_cart', c); }
function users() { return LS('codex_users') || []; }
function currentUser() { return LS('codex_currentUser'); }
function setCurrentUser(id) { LS('codex_currentUser', id); }
function wishlist() { return LS('codex_wishlist') || []; }
function orders() { return LS('codex_orders') || []; }

/* ========== Index Page ========== */
function initIndexPage(){
  renderCategories();
  renderFeaturedCarousel();
  renderProducts();
  // carousel controls
  on($('#prevSlide'), 'click', ()=> shiftCarousel(-1));
  on($('#nextSlide'), 'click', ()=> shiftCarousel(1));
  // product card events delegated
  document.addEventListener('click', e=>{
    const btn = e.target.closest('[data-action-add]');
    if (btn) {
      const id = btn.dataset.id;
      addToCart(id, 1);
      showToast('Added to cart');
    }
    if (e.target.matches('.card') || e.target.closest('.card')) {
      const card = e.target.closest('.card');
      if (card && card.dataset.id) location.href = `product.html?id=${card.dataset.id}`;
    }
    if (e.target.matches('[data-action-wish]')) {
      const id = e.target.dataset.id;
      toggleWish(id);
    }
    if (e.target.matches('[data-cat]')) {
      e.preventDefault();
      const cat = e.target.dataset.cat;
      filterByCategory(cat);
    }
  });
}

/* categories */
function renderCategories(){
  const cats = [...new Set(products().map(p=>p.category))];
  const ul = $('#categoryList');
  if (!ul) return;
  ul.innerHTML = '';
  const allLi = document.createElement('li');
  allLi.innerHTML = `<a href="#" data-cat="all">All</a>`;
  ul.appendChild(allLi);
  cats.forEach(c=>{
    const li = document.createElement('li');
    li.innerHTML = `<a href="#" data-cat="${c}">${c[0].toUpperCase()+c.slice(1)}</a>`;
    ul.appendChild(li);
  });
}

/* products grid */
function renderProducts({q='', cat='all'}={}) {
  const container = $('#products');
  if (!container) return;
  const list = products().filter(p => {
    const matchesQ = q ? (p.title.toLowerCase().includes(q.toLowerCase()) || p.desc.toLowerCase().includes(q.toLowerCase())) : true;
    const matchesCat = cat && cat!=='all' ? p.category === cat : true;
    return matchesQ && matchesCat;
  });
  container.innerHTML = list.map(p => `
    <article class="card" data-id="${p.id}" role="article" aria-labelledby="t_${p.id}">
      <img src="${p.image}" alt="${p.title}" loading="lazy" />
      <div class="meta">
        <div>
          <h3 id="t_${p.id}">${p.title}</h3>
          <div class="muted">${p.category}</div>
        </div>
        <div>
          <div>${currency(p.price)}</div>
          <button data-action-add data-id="${p.id}" aria-label="Add ${p.title} to cart">Add</button>
          <button data-action-wish data-id="${p.id}" aria-label="Add to wishlist">♡</button>
        </div>
      </div>
    </article>
  `).join('');
}

/* search navigation for product page */
function localSearchNavigate(q){
  const match = products().find(p => p.title.toLowerCase().includes(q.toLowerCase()));
  if (match) location.href = `product.html?id=${match.id}`;
}

/* filter */
function filterByCategory(cat){ renderProducts({cat}); }

/* featured carousel */
function renderFeaturedCarousel(){
  const featured = products().slice(0,4);
  const slides = $('#carouselSlides');
  if(!slides) return;
  slides.innerHTML = featured.map(p => `
    <div class="slide" data-id="${p.id}">
      <img src="${p.image}" alt="${p.title}" />
      <h4>${p.title}</h4>
      <div>${currency(p.price)}</div>
    </div>
  `).join('');
  // simple auto rotate
  window._codex_carousel_index = 0;
  setInterval(()=> shiftCarousel(1), 5000);
}
function shiftCarousel(delta){
  const slides = $$('.slide');
  if(!slides.length) return;
  window._codex_carousel_index = (window._codex_carousel_index + delta + slides.length) % slides.length;
  const idx = window._codex_carousel_index;
  slides.forEach((s,i)=> s.style.transform = `translateX(${(i-idx)*110}%)`);
}

/* ========== Product Page ========== */
function initProductPage(){
  const params = new URLSearchParams(location.search);
  const id = params.get('id') || products()[0].id;
  const p = products().find(x=>x.id===id);
  if (!p) return;
  // fill UI
  $('#mainImage').src = p.image;
  $('#mainImage').alt = p.title;
  $('#prodTitle').textContent = p.title;
  $('#prodPrice').textContent = currency(p.price);
  $('#prodDesc').textContent = p.desc;
  // variants
  const ssel = $('#sizeSelect');
  const csel = $('#colorSelect');
  ssel.innerHTML = (p.variants.sizes.length ? p.variants.sizes : ['One Size']).map(s=>`<option>${s}</option>`).join('');
  csel.innerHTML = (p.variants.colors.length ? p.variants.colors : ['Default']).map(c=>`<option>${c}</option>`).join('');
  // thumbs
  const thumbs = $('#thumbs');
  thumbs.innerHTML = (p.images.length? p.images : [p.image]).map(src=>`<img src="${src}" alt="${p.title}" />`).join('');
  // reviews
  renderReviews(p);
  // related
  renderRelated(p);
  // events
  on($('#addToCartBtn'), 'click', ()=> {
    const qty = parseInt($('#qty').value)||1;
    addToCart(p.id, qty, {size: ssel.value, color: csel.value});
    showToast('Added to cart');
    renderCartCount();
  });
  on($('#addToWishBtn'), 'click', ()=> toggleWish(p.id));
  // image zoom
  on($('#mainImage'), 'click', e=>{
    $('#zoomImage').src = e.target.src;
    openZoom();
  });
  on($('#closeZoom'), 'click', closeZoom);
  // thumbs click
  thumbs.querySelectorAll('img').forEach(img=>{
    img.addEventListener('click', e=>{
      $('#mainImage').src = e.currentTarget.src;
    });
  });
  // review submission
  on($('#reviewForm'), 'submit', e=>{
    e.preventDefault();
    const txt = $('#reviewText').value.trim();
    if(!txt) return alert('Please write a review.');
    addReview(p.id, {id: uid(), text: txt, date: now()});
    $('#reviewText').value = '';
    renderReviews(p);
    showToast('Review added');
  });
}

function renderReviews(product){
  const container = $('#reviewsList');
  if (!container) return;
  const r = product.reviews || [];
  container.innerHTML = r.length ? r.map(rv=>`<div class="review"><strong>Anonymous</strong><div class="muted">${new Date(rv.date).toLocaleString()}</div><p>${rv.text}</p></div>`).join('') : '<p class="muted">No reviews yet.</p>';
}

function addReview(pid, review){
  const prods = products();
  const idx = prods.findIndex(p=>p.id===pid);
  if(idx===-1) return;
  prods[idx].reviews = prods[idx].reviews || [];
  prods[idx].reviews.push(review);
  saveProducts(prods);
}

/* related products */
function renderRelated(product){
  const list = products().filter(p => p.category === product.category && p.id !== product.id).slice(0,4);
  const el = $('#relatedProducts');
  if(!el) return;
  el.innerHTML = list.map(p => `<article class="card" data-id="${p.id}"><img src="${p.image}" alt="${p.title}" /><div class="meta"><strong>${p.title}</strong><div>${currency(p.price)}</div></div></article>`).join('');
  // quick navigation
  el.addEventListener('click', e=>{
    const card = e.target.closest('.card');
    if(card) location.href = `product.html?id=${card.dataset.id}`;
  });
}

/* ========== Cart Management ========== */
function addToCart(productId, qty=1, opts={}) {
  const prods = products();
  const prod = prods.find(p=>p.id===productId);
  if(!prod) return showToast('Product not found', true);
  const c = cart();
  const itemIndex = c.findIndex(i=> i.productId === productId && JSON.stringify(i.opts)===JSON.stringify(opts));
  if(itemIndex > -1) {
    c[itemIndex].qty += qty;
  } else {
    c.push({id: uid(), productId, qty, opts});
  }
  saveCart(c);
  renderCartCount();
}

function renderCartCount(){
  const count = cart().reduce((s,i)=> s + i.qty, 0);
  $$('#cartCount, #cartCountP').forEach(el => el && (el.textContent = count));
}

function renderWishCount(){
  const count = wishlist().length;
  $$('#wishCount').forEach(el => el && (el.textContent = count));
}

/* Cart page */
function initCartPage(){
  renderCartItems();
  on($('#applyCoupon'), 'click', applyCoupon);
  document.addEventListener('click', e=>{
    if (e.target.matches('[data-remove-cart]')) {
      const id = e.target.dataset.id;
      removeCartItem(id);
    }
    if (e.target.matches('[data-update-qty]')) {
      const id = e.target.dataset.id;
      const input = document.querySelector(`input[data-qty-for="${id}"]`);
      const val = parseInt(input.value)||1;
      updateCartQty(id, val);
    }
  });
  renderCartSummary();
}

function renderCartItems(){
  const c = cart();
  const container = $('#cartContainer');
  if(!container) return;
  if(!c.length){ container.innerHTML = '<p>Your cart is empty.</p>'; return; }
  container.innerHTML = c.map(item=>{
    const p = products().find(x=>x.id===item.productId) || {};
    return `
      <div class="cart-item" data-id="${item.id}">
        <img src="${p.image||''}" alt="${p.title||''}" />
        <div>
          <strong>${p.title||'Product'}</strong>
          <div class="muted">${item.opts.size ? 'Size: '+item.opts.size+' ' : ''}${item.opts.color ? 'Color: '+item.opts.color : ''}</div>
        </div>
        <div style="margin-left:auto; text-align:right">
          <div>${currency(p.price || 0)}</div>
          <div>
            <input type="number" data-qty-for="${item.id}" value="${item.qty}" min="1" style="width:68px" />
            <button data-update-qty data-id="${item.id}">Update</button>
            <button data-remove-cart data-id="${item.id}">Remove</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
  renderCartSummary();
}

function removeCartItem(id){
  const c = cart().filter(i=>i.id !== id);
  saveCart(c);
  renderCartItems();
  renderCartCount();
}

function updateCartQty(id, qty){
  const c = cart();
  const idx = c.findIndex(i=>i.id===id);
  if(idx===-1) return;
  c[idx].qty = qty;
  saveCart(c);
  renderCartItems();
  renderCartCount();
}

function cartTotals(){
  const c = cart();
  const prods = products();
  const subtotal = c.reduce((s,i)=>{
    const p = prods.find(x=>x.id===i.productId);
    return s + ((p?.price||0) * i.qty);
  },0);
  return {subtotal, discount:0, total:subtotal};
}

function renderCartSummary(){
  const t = cartTotals();
  $('#subtotal') && ($('#subtotal').textContent = `Subtotal: ${currency(t.subtotal)}`);
  $('#discount') && ($('#discount').textContent = `Discount: ${currency(t.discount)}`);
  $('#total') && ($('#total').textContent = `Total: ${currency(t.total)}`);
}

/* coupon */
function applyCoupon(){
  const code = $('#couponInput').value.trim();
  if(!code) return alert('Enter coupon code.');
  // demo coupon
  if(code.toUpperCase() === 'SAVE50') {
    const t = cartTotals();
    const discount = Math.min(50, Math.floor(t.subtotal*0.05));
    showToast(`Coupon applied: ${currency(discount)} off`);
    // store discount in session (for demo)
    sessionStorage.setItem('codex_coupon', JSON.stringify({code, discount}));
    renderCartSummary();
  } else alert('Invalid coupon');
}

/* ========== Checkout ========== */
function initCheckoutPage(){
  const summaryEl = $('#checkoutSummary');
  const t = cartTotals();
  if(summaryEl) summaryEl.innerHTML = `<p>Items: ${cart().length}</p><p>Subtotal: ${currency(t.subtotal)}</p><p>Total: ${currency(t.total)}</p>`;
  on($('#checkoutForm'), 'submit', (e)=>{
    e.preventDefault();
    // simple validation
    const name = $('#fullName').value.trim();
    if(!name) return alert('Please enter your name');
    // simulate payment
    showSpinner(true);
    setTimeout(()=> {
      showSpinner(false);
      const order = {
        id: uid(),
        date: now(),
        items: cart(),
        total: cartTotals().total,
        shipping: {
          name, address: $('#address').value, city: $('#city').value, postal: $('#postal').value, phone: $('#phone').value
        },
        payment: {method:'card', last4:($('#cardNum').value||'').slice(-4)}
      };
      // save order
      const os = orders();
      os.push(order);
      LS('codex_orders', os);
      // clear cart
      LS('codex_cart', []);
      renderCartCount();
      // redirect to success with order id via query
      location.href = `checkout.html?success=1&order=${order.id}`;
    }, 1200);
  });

  // check success
  const params = new URLSearchParams(location.search);
  if (params.get('success') === '1') {
    const orderId = params.get('order');
    document.body.innerHTML = `<main style="max-width:800px;margin:24px auto;padding:12px"><h1>Payment Successful</h1><p>Order <strong>${orderId}</strong> received. Thank you</p><a href="index.html">Continue shopping</a></main>`;
  }
}

function showSpinner(show){
  const s = $('#spinner');
  if(!s) return;
  if(show) s.classList.add('show'); else s.classList.remove('show');
}

/* ========== Account Page ========== */
function initAccountPage(){
  const userId = currentUser();
  if(!userId) {
    document.getElementById('ordersList').innerHTML = '<p>Please login to see your orders.</p>';
    return;
  }
  const os = orders().filter(o => o.userId === userId || true); // demo: show all
  const list = $('#ordersList');
  list.innerHTML = os.length ? os.map(o=>`<div class="order"><strong>${o.id}</strong><div class="muted">${new Date(o.date).toLocaleString()}</div><p>Total: ${currency(o.total)}</p></div>`).join('') : '<p>No orders yet.</p>';
  // wishlist
  const w = wishlist();
  const wEl = $('#wishlistItems');
  wEl.innerHTML = w.length ? w.map(id => {
    const p = products().find(x=>x.id===id);
    return `<div class="card"><img src="${p.image}" alt="${p.title}" /><div><strong>${p.title}</strong><div>${currency(p.price)}</div></div></div>`;
  }).join('') : '<p>No wishlist items.</p>';
}

/* ========== Admin Page ========== */
function initAdminPage(){
  // Very simple auth gate: require admin email in prompt (demo)
  const u = prompt('Enter admin password (demo: admin)') || '';
  if(u !== 'admin') {
    document.body.innerHTML = '<main style="max-width:800px;margin:24px auto;padding:12px"><h1>Access denied</h1></main>';
    return;
  }
  const form = $('#productForm');
  const list = $('#adminProducts');
  renderAdminProducts();
  on(form, 'submit', e=>{
    e.preventDefault();
    const p = {
      id: uid(),
      title: $('#pTitle').value,
      price: Number($('#pPrice').value),
      category: $('#pCategory').value,
      image: $('#pImage').value,
      desc: $('#pDesc').value,
      stock: Number($('#pStock').value),
      variants: { sizes:[], colors:[]},
      reviews: []
    };
    const arr = products();
    arr.push(p);
    saveProducts(arr);
    form.reset();
    renderAdminProducts();
    showToast('Product saved');
  });
  function renderAdminProducts(){
    const arr = products();
    list.innerHTML = arr.map(p => `
      <div class="product-row">
        <img src="${p.image}" style="width:64px;height:64px;object-fit:cover;border-radius:8px" />
        <div>
          <strong>${p.title}</strong><div class="muted">${p.category}</div>
          <div>${currency(p.price)}</div>
        </div>
        <div style="margin-left:auto">
          <button data-edit="${p.id}">Edit</button>
          <button data-del="${p.id}">Delete</button>
        </div>
      </div>
    `).join('');
    // delegate
    list.querySelectorAll('[data-del]').forEach(b=>{
      b.addEventListener('click', ()=>{
        const id = b.dataset.del;
        const res = confirm('Delete product?');
        if(!res) return;
        const arr = products().filter(x=>x.id!==id);
        saveProducts(arr);
        renderAdminProducts();
      });
    });
  }
}

/* ========== Wishlist ========== */
function toggleWish(id){
  const w = wishlist();
  const i = w.indexOf(id);
  if(i>-1) w.splice(i,1); else w.push(id);
  LS('codex_wishlist', w);
  renderWishCount();
}

/* ========== Auth modal (very simple demo) ========== */
function openAuth(){
  const modal = $('#authModal');
  if(!modal) return;
  modal.setAttribute('aria-hidden','false');
  modal.classList.add('open');
  renderAuthForm('login');
}
function closeAuth(){
  const modal = $('#authModal');
  if(!modal) return;
  modal.setAttribute('aria-hidden','true');
  modal.classList.remove('open');
}
function renderAuthForm(mode='login'){
  $('#showLogin') && $('#showLogin').classList.toggle('active', mode==='login');
  $('#showRegister') && $('#showRegister').classList.toggle('active', mode==='register');
  const form = $('#authForm');
  if(!form) return;
  if(mode === 'login'){
    form.innerHTML = `
      <label for="email">Email</label>
      <input id="email" type="email" required />
      <label for="password">Password</label>
      <input id="password" type="password" required />
      <button id="doLogin" class="btn-primary">Login</button>
    `;
    on($('#doLogin'),'click',e=>{
      e.preventDefault();
      const email = $('#email').value.trim();
      const pw = $('#password').value.trim();
      const u = users().find(u=>u.email===email && u.password===pw);
      if(!u) return alert('Invalid credentials (demo).');
      setCurrentUser(u.id);
      closeAuth();
      showToast('Logged in');
    });
  } else {
    form.innerHTML = `
      <label for="regName">Name</label>
      <input id="regName" required />
      <label for="regEmail">Email</label>
      <input id="regEmail" type="email" required />
      <label for="regPassword">Password</label>
      <input id="regPassword" type="password" required />
      <button id="doRegister" class="btn-primary">Register</button>
    `;
    on($('#doRegister'),'click', e=>{
      e.preventDefault();
      const name = $('#regName').value.trim(), email = $('#regEmail').value.trim(), pw = $('#regPassword').value.trim();
      if(!name||!email||!pw) return alert('Fill fields.');
      const arr = users();
      if(arr.find(u=>u.email===email)) return alert('Email exists.');
      const newU = {id: uid(), name, email, password: pw};
      arr.push(newU); LS('codex_users', arr);
      setCurrentUser(newU.id);
      closeAuth();
      showToast('Welcome!');
    });
  }
}

/* ========== Small helpers ========== */
function showToast(msg, isError=false){
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  t.style = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#111827;color:#fff;padding:10px 14px;border-radius:8px;z-index:9999;opacity:0;transition:opacity .2s';
  document.body.appendChild(t);
  requestAnimationFrame(()=> t.style.opacity = 1);
  setTimeout(()=> {
    t.style.opacity = 0;
    setTimeout(()=> t.remove(), 300);
  }, 1800);
}

/* Zoom modal */
function openZoom(){
  const m = $('#zoomModal');
  if(m) { m.setAttribute('aria-hidden','false'); m.classList.add('open'); }
}
function closeZoom(){
  const m = $('#zoomModal');
  if(m) { m.setAttribute('aria-hidden','true'); m.classList.remove('open'); }
}
