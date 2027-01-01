export const MODULES_PREVIEW_SCRIPT = `<script>(function(){
  const carts = new WeakMap();
  function cartFor(section){
    if (!carts.has(section)) carts.set(section,new Map());
    return carts.get(section);
  }
  function updateCartBadges(section){
    let total = 0; cartFor(section).forEach(item => total += item.qty);
    section.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = String(total); });
  }
  function renderCart(drawer){
    const cart = cartFor(drawer.closest('section'));
    const title = drawer.querySelector('[data-drawer-title]');
    const body = drawer.querySelector('[data-drawer-body]');
    if (!body) return;
    if (title) title.textContent = 'Your Cart';
    if (cart.size === 0) { body.innerHTML = '<p style="margin:0;opacity:.7">Your cart is empty. Add a product to get started.</p>'; return; }
    let subtotal = 0; let currency = '$'; let html = '';
    cart.forEach((item, id) => {
      currency = item.currency || '$';
      subtotal += item.price * item.qty;
      html += '<div class="os-cart-item"><div><strong>' + item.name.replace(/</g,'&lt;') + '</strong><div style="font-size:12px;opacity:.7">' + currency + item.price + ' each</div></div><div class="os-cart-qty"><button type="button" data-qty-dec="' + id + '">−</button><span>' + item.qty + '</span><button type="button" data-qty-inc="' + id + '">+</button></div></div>';
    });
    html += '<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0"><strong>Subtotal</strong><strong>' + currency + subtotal + '</strong></div>';
    html += '<button type="button" class="os-mod-btn" style="width:100%;justify-content:center" data-cart-checkout>Preview checkout</button>';
    body.innerHTML = html;
  }
  document.addEventListener('click', function(e){
    const t = e.target;
    if (!t || !t.closest) return;
    const storeCat = t.closest('[data-store-cat]');
    if (storeCat) {
      const sec = storeCat.closest('section');
      const cat = storeCat.getAttribute('data-store-cat');
      sec.querySelectorAll('[data-store-cat]').forEach(b => b.classList.toggle('is-active', b === storeCat));
      sec.querySelectorAll('.os-store-card').forEach(card => {
        card.style.display = (cat === 'All' || card.getAttribute('data-category') === cat) ? '' : 'none';
      });
      return;
    }
    const addBtn = t.closest('[data-store-add]');
    if (addBtn) {
      const section = addBtn.closest('section');
      if (!section) return;
      const card = addBtn.closest('.os-store-card') || Array.from(section.querySelectorAll('.os-store-card')).find(c => c.getAttribute('data-product-id') === addBtn.getAttribute('data-store-add'));
      if (!card || card.getAttribute('data-in-stock') !== 'true') return;
      const drawer = section.querySelector('[data-store-drawer]');
      if (section.getAttribute('data-checkout-mode') === 'inquiry') {
        if (drawer) { drawer.querySelector('[data-drawer-body]').textContent = 'Preview only — inquiry delivery is not connected. No message was sent.'; drawer.hidden = false; }
        return;
      }
      const cart = cartFor(section);
      const id = card.getAttribute('data-product-id');
      const prev = cart.get(id);
      cart.set(id, {
        name: card.getAttribute('data-product-name') || 'Item',
        price: Number(card.getAttribute('data-product-price') || 0),
        currency: card.getAttribute('data-product-currency') || '$',
        qty: prev ? prev.qty + 1 : 1
      });
      updateCartBadges(section);
      if (drawer) { renderCart(drawer); drawer.hidden = false; }
      return;
    }
    const detailBtn = t.closest('[data-store-detail]');
    if (detailBtn) {
      const card = detailBtn.closest('.os-store-card');
      const drawer = card.closest('section').querySelector('[data-store-drawer]');
      if (drawer) {
        const title = drawer.querySelector('[data-drawer-title]');
        const body = drawer.querySelector('[data-drawer-body]');
        if (title) title.textContent = card.getAttribute('data-product-name') || 'Product';
        if (body) body.innerHTML = '<p style="line-height:1.6;margin:0 0 14px">' + (card.getAttribute('data-product-desc') || '').replace(/</g,'&lt;') + '</p><button type="button" class="os-mod-btn" data-store-add="' + card.getAttribute('data-product-id') + '"' + (card.getAttribute('data-in-stock') === 'true' ? '' : ' disabled') + '>' + (card.getAttribute('data-in-stock') !== 'true' ? 'Out of stock' : card.closest('section').getAttribute('data-checkout-mode') === 'inquiry' ? 'Inquire' : 'Add to cart') + ' · ' + (card.getAttribute('data-product-currency') || '$') + (card.getAttribute('data-product-price') || '0') + '</button>';
        drawer.hidden = false;
      }
      return;
    }
    const cartOpen = t.closest('[data-cart-open]');
    if (cartOpen) {
      const drawer = cartOpen.closest('section').querySelector('[data-store-drawer]');
      if (drawer) { renderCart(drawer); drawer.hidden = false; }
      return;
    }
    const inc = t.closest('[data-qty-inc]');
    if (inc) { const section=inc.closest('section'); const cart=cartFor(section); const item = cart.get(inc.getAttribute('data-qty-inc')); if (item) { item.qty += 1; updateCartBadges(section); renderCart(inc.closest('[data-store-drawer]')); } return; }
    const dec = t.closest('[data-qty-dec]');
    if (dec) { const section=dec.closest('section'); const cart=cartFor(section); const key = dec.getAttribute('data-qty-dec'); const item = cart.get(key); if (item) { item.qty -= 1; if (item.qty <= 0) cart.delete(key); updateCartBadges(section); renderCart(dec.closest('[data-store-drawer]')); } return; }
    const checkout = t.closest('[data-cart-checkout]');
    if (checkout) {
      const drawer = checkout.closest('[data-store-drawer]');
      drawer.querySelector('[data-drawer-body]').innerHTML = '<p style="font-weight:700;margin:0">Preview only — checkout is not connected. No order or payment was made.</p>';
      return;
    }
    if (t.closest('[data-drawer-close]')) { t.closest('[data-store-drawer]').hidden = true; return; }
    const blogCat = t.closest('[data-blog-cat]');
    if (blogCat) {
      const sec = blogCat.closest('section');
      sec.querySelectorAll('[data-blog-cat]').forEach(b => b.classList.toggle('is-active', b === blogCat));
      sec.querySelector('[data-blog-search]').dispatchEvent(new Event('input', {bubbles:true}));
      return;
    }
    const readBtn = t.closest('[data-blog-read]');
    if (readBtn) {
      const card = readBtn.closest('.os-blog-card');
      const drawer = card.closest('section').querySelector('[data-blog-drawer]');
      if (drawer) {
        drawer.querySelector('[data-blog-drawer-title]').textContent = card.getAttribute('data-post-title') || '';
        drawer.querySelector('[data-blog-drawer-meta]').textContent = card.getAttribute('data-post-meta') || '';
        drawer.querySelector('[data-blog-drawer-body]').textContent = card.getAttribute('data-post-body') || '';
        drawer.hidden = false;
      }
      return;
    }
    if (t.closest('[data-blog-close]')) { t.closest('[data-blog-drawer]').hidden = true; return; }
    const bookSvc = t.closest('[data-book-service]');
    if (bookSvc) { bookSvc.closest('.os-book-list').querySelectorAll('[data-book-service]').forEach(b => b.classList.toggle('is-active', b === bookSvc)); return; }
    const bookSlot = t.closest('[data-book-slot]');
    if (bookSlot) { bookSlot.parentElement.querySelectorAll('[data-book-slot]').forEach(b => b.classList.toggle('is-active', b === bookSlot)); return; }
    const wsFilter = t.closest('[data-ws-filter]');
    if (wsFilter) {
      const sec = wsFilter.closest('section');
      const st = wsFilter.getAttribute('data-ws-filter');
      sec.querySelectorAll('[data-ws-filter]').forEach(b => b.classList.toggle('is-active', b === wsFilter));
      sec.querySelectorAll('.os-ws-row').forEach(row => { row.style.display = (st === 'All' || row.getAttribute('data-ws-status') === st) ? '' : 'none'; });
      return;
    }
    const wsToggle = t.closest('[data-ws-toggle]');
    if (wsToggle) {
      const row = wsToggle.closest('.os-ws-row');
      const isDone = wsToggle.classList.toggle('is-done');
      const nextStatus = isDone ? 'Done' : 'Active';
      row.setAttribute('data-ws-status', nextStatus);
      row.querySelector('.os-ws-status').textContent = nextStatus;
      return;
    }
  });
  document.addEventListener('input', function(e){
    const s = e.target;
    if (s && s.matches && s.matches('[data-blog-search]')) {
      const q = s.value.trim().toLowerCase();
      const section = s.closest('section');
      const cat = section.querySelector('[data-blog-cat].is-active')?.getAttribute('data-blog-cat');
      section.querySelectorAll('.os-blog-card').forEach(card => {
        const hay = (card.getAttribute('data-post-title') + ' ' + card.textContent).toLowerCase();
        card.style.display = (!cat || cat === 'All' || card.getAttribute('data-category') === cat) && (!q || hay.includes(q)) ? '' : 'none';
      });
    }
  });
  document.addEventListener('submit', function(e){
    const f = e.target;
    if (!f || !f.matches) return;
    if (f.matches('[data-mod-subscribe]')) {
      e.preventDefault();
      if (!f.checkValidity()) return;
      f.querySelector('[data-sub-feedback]').textContent = 'Preview only — no subscription was made and no email was sent.';
      f.reset();
    } else if (f.matches('[data-book-form]')) {
      e.preventDefault();
      const slot = f.querySelector('[data-book-slot].is-active');
      const date = f.querySelector('[data-book-date]').value;
      f.querySelector('[data-book-feedback]').textContent = 'Preview only — no reservation was made for ' + date + (slot ? ' at ' + slot.textContent : '') + '.';
      f.reset();
    } else if (f.matches('[data-intake-form]')) {
      e.preventDefault();
      if (!f.checkValidity()) return;
      f.querySelector('[data-intake-feedback]').textContent = 'Preview only — no inquiry was submitted and no email was sent.';
      f.reset();
    } else if (f.matches('[data-ws-add-form]')) {
      e.preventDefault();
      const input = f.querySelector('input');
      const val = input.value.trim();
      if (!val) return;
      const list = f.closest('section').querySelector('.os-ws-list');
      const row = document.createElement('div');
      row.className = 'os-ws-row';
      row.setAttribute('data-ws-status', 'Active');
      row.innerHTML = '<button type="button" class="os-ws-check" data-ws-toggle aria-label="Toggle status">✓</button><div class="os-ws-main"><strong>' + val.replace(/</g,'&lt;') + '</strong><span>General · Just added</span></div><span class="os-ws-status">Active</span>';
      list.prepend(row);
      input.value = '';
    }
  });
})();</script>`
