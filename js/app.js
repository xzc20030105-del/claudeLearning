(function () {
  const MENU = window.MENU, OPT = window.OPTIONS;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const CART_KEY = 'lumen-cart-v1';
  const yuan = n => '¥' + n;

  const drinkById = id => MENU.find(d => d.id === id);

  /* ---------- 价格与描述 ---------- */
  function calcPrice(cfg) {
    const d = drinkById(cfg.drink);
    const pick = (key, v) => (OPT[key].items.find(i => i.value === v) || {}).price || 0;
    let p = d.price;
    p += pick('size', cfg.size) + pick('milk', cfg.milk) + pick('topping', cfg.topping);
    p += Math.max(0, cfg.shots - d.defaults.shots) * OPT.shots.pricePerExtra;
    p += cfg.syrups.reduce((s, v) => s + pick('syrups', v), 0);
    return p;
  }

  function describe(cfg) {
    const label = (key, v) => (OPT[key].items.find(i => i.value === v) || {}).label;
    const parts = [
      label('size', cfg.size),
      cfg.temp === 'ice' ? '冰' : '热',
      cfg.shots + ' 份浓缩',
      label('milk', cfg.milk),
      OPT.sweet.items[cfg.sweet]
    ];
    if (cfg.syrups.length) parts.push(cfg.syrups.map(v => label('syrups', v)).join('+') + '糖浆');
    if (cfg.topping !== 'none') parts.push(label('topping', cfg.topping));
    return parts.join(' · ');
  }

  /* ---------- 菜单 ---------- */
  function renderMenu() {
    $('#menuGrid').innerHTML = MENU.map(d => {
      const cfg = { drink: d.id, ...structuredClone(d.defaults) };
      return `<article class="menu-card">
        <div class="menu-cup">${renderCup(cfg, d)}</div>
        <div class="menu-body">
          <p class="menu-en">${d.en}</p>
          <h3>${d.name}</h3>
          <p class="menu-desc">${d.desc}</p>
          <div class="menu-foot">
            <span class="price">${yuan(d.price)}<small> 起</small></span>
            <button class="btn btn-ghost" data-custom="${d.id}">定制这一杯</button>
          </div>
        </div>
      </article>`;
    }).join('');
    $('#menuGrid').addEventListener('click', e => {
      const b = e.target.closest('[data-custom]');
      if (!b) return;
      selectDrink(b.dataset.custom);
      $('#customize').scrollIntoView({ behavior: 'smooth' });
    });
  }

  /* ---------- 定制工作台 ---------- */
  let state;

  function segment(key) {
    const o = OPT[key];
    return `<fieldset class="opt" data-key="${key}">
      <legend>${o.label}</legend>
      <div class="seg">${o.items.map(i => `
        <label class="chip">
          <input type="radio" name="${key}" value="${i.value}">
          <span>${i.label}${i.hint ? `<em>${i.hint}</em>` : ''}${i.price ? `<b>+${i.price}</b>` : ''}</span>
        </label>`).join('')}
      </div></fieldset>`;
  }

  function buildOptions() {
    $('#drinkTabs').innerHTML = MENU.map(d =>
      `<button type="button" class="tab" data-drink="${d.id}">${d.name}</button>`).join('');
    $('#drinkTabs').addEventListener('click', e => {
      const b = e.target.closest('[data-drink]');
      if (b) selectDrink(b.dataset.drink);
    });

    $('#optionsRoot').innerHTML = [
      segment('size'),
      segment('temp'),
      `<fieldset class="opt" data-key="shots">
        <legend>${OPT.shots.label}<span class="legend-hint">超出默认每份 +${OPT.shots.pricePerExtra}</span></legend>
        <div class="stepper" id="shotsStepper">
          <button type="button" data-step="-1" aria-label="减少一份">−</button>
          <output id="shotsOut">2</output>
          <button type="button" data-step="1" aria-label="增加一份">+</button>
          <div class="shot-dots" id="shotDots" aria-hidden="true"></div>
        </div>
      </fieldset>`,
      segment('milk'),
      `<fieldset class="opt" data-key="sweet">
        <legend>${OPT.sweet.label}<span class="legend-hint" id="sweetOut"></span></legend>
        <input type="range" id="sweetRange" min="0" max="${OPT.sweet.items.length - 1}" step="1" aria-label="甜度">
        <div class="range-ticks">${OPT.sweet.items.map(s => `<span>${s}</span>`).join('')}</div>
      </fieldset>`,
      `<fieldset class="opt" data-key="syrups">
        <legend>${OPT.syrups.label}<span class="legend-hint">${OPT.syrups.hint}</span></legend>
        <div class="seg">${OPT.syrups.items.map(i => `
          <label class="chip">
            <input type="checkbox" name="syrups" value="${i.value}">
            <span><i class="dot dot-${i.value}"></i>${i.label}<b>+${i.price}</b></span>
          </label>`).join('')}
        </div></fieldset>`,
      segment('topping'),
      `<fieldset class="opt">
        <legend>备注</legend>
        <textarea id="note" rows="2" maxlength="60" placeholder="例如：少冰、分开装、杯上写个名字…"></textarea>
      </fieldset>`
    ].join('');

    const form = $('#customForm');
    form.addEventListener('change', e => {
      const t = e.target;
      if (t.name === 'syrups') {
        state.syrups = $$('input[name=syrups]:checked').map(i => i.value);
      } else if (['size', 'temp', 'milk', 'topping'].includes(t.name)) {
        state[t.name] = t.value;
      }
      update();
    });
    $('#sweetRange').addEventListener('input', e => { state.sweet = +e.target.value; update(); });
    $('#note').addEventListener('input', e => { state.note = e.target.value; });
    $('#shotsStepper').addEventListener('click', e => {
      const b = e.target.closest('[data-step]');
      if (!b) return;
      state.shots = Math.min(OPT.shots.max, Math.max(OPT.shots.min, state.shots + +b.dataset.step));
      update();
    });
    $('#qtyStepper').addEventListener('click', e => {
      const b = e.target.closest('[data-step]');
      if (!b) return;
      state.qty = Math.min(20, Math.max(1, state.qty + +b.dataset.step));
      update();
    });
    form.addEventListener('submit', e => {
      e.preventDefault();
      addToCart();
    });
  }

  function selectDrink(id) {
    const d = drinkById(id);
    state = { drink: id, ...structuredClone(d.defaults), note: '', qty: 1 };
    syncForm();
    update();
  }

  function syncForm() {
    const d = drinkById(state.drink);
    ['size', 'temp', 'milk', 'topping'].forEach(k => {
      $$(`input[name=${k}]`).forEach(i => { i.checked = i.value === state[k]; });
    });
    $$('input[name=syrups]').forEach(i => { i.checked = state.syrups.includes(i.value); });
    $('input[name=temp][value=hot]').disabled = !!d.icedOnly;
    $('#sweetRange').value = state.sweet;
    $('#note').value = state.note;
    $$('#drinkTabs .tab').forEach(t => t.classList.toggle('active', t.dataset.drink === state.drink));
  }

  function update() {
    const d = drinkById(state.drink);
    $('#cupStage').innerHTML = renderCup(state, d);
    $('#pvName').textContent = d.name;
    $('#pvEn').textContent = d.en;
    $('#pvSummary').textContent = describe(state);
    $('#shotsOut').textContent = state.shots;
    $('#shotDots').innerHTML = Array.from({ length: OPT.shots.max }, (_, i) => `<i class="${i < state.shots ? 'on' : ''}"></i>`).join('');
    $('#sweetOut').textContent = OPT.sweet.items[state.sweet];
    $('#sweetRange').style.setProperty('--pct', (state.sweet / (OPT.sweet.items.length - 1)) * 100 + '%');
    $('#qtyOut').textContent = state.qty;
    const unit = calcPrice(state);
    $('#unitPrice').textContent = yuan(unit);
    $('#totalPrice').textContent = yuan(unit * state.qty);
  }

  /* ---------- 购物车 ---------- */
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (_) { cart = []; }
  const saveCart = () => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (_) { /* 存储不可用时仅保留内存 */ } };

  function addToCart() {
    const { qty, ...cfg } = state;
    cfg.note = (cfg.note || '').trim();
    cfg.syrups = [...cfg.syrups].sort();
    const key = JSON.stringify(cfg);
    const hit = cart.find(i => i.key === key);
    if (hit) hit.qty += qty;
    else cart.push({ key, cfg, qty, unit: calcPrice(cfg) });
    saveCart();
    renderCart();
    toast(`已加入购物车：${drinkById(cfg.drink).name} × ${qty}`);
    const badge = $('#cartCount');
    badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
  }

  function cartTotal() { return cart.reduce((s, i) => s + i.unit * i.qty, 0); }
  function cartCount() { return cart.reduce((s, i) => s + i.qty, 0); }

  function renderCart() {
    $('#cartCount').textContent = cartCount();
    $('#cartCount').hidden = cartCount() === 0;
    const list = $('#cartList');
    if (!cart.length) {
      list.innerHTML = `<div class="empty"><p>购物车还是空的</p><a href="#menu" class="btn btn-ghost" data-close>去挑一杯</a></div>`;
    } else {
      list.innerHTML = cart.map((it, idx) => {
        const d = drinkById(it.cfg.drink);
        return `<li class="cart-item">
          <div class="cart-cup">${renderCup(it.cfg, d)}</div>
          <div class="cart-info">
            <div class="cart-row"><strong>${d.name}</strong><span>${yuan(it.unit * it.qty)}</span></div>
            <p class="cart-desc">${describe(it.cfg)}</p>
            ${it.cfg.note ? `<p class="cart-note">备注：${escapeHtml(it.cfg.note)}</p>` : ''}
            <div class="cart-row">
              <div class="stepper sm">
                <button type="button" data-cart="${idx}" data-step="-1" aria-label="减少">−</button>
                <output>${it.qty}</output>
                <button type="button" data-cart="${idx}" data-step="1" aria-label="增加">+</button>
              </div>
              <button type="button" class="link" data-remove="${idx}">移除</button>
            </div>
          </div>
        </li>`;
      }).join('');
    }
    $('#cartTotal').textContent = yuan(cartTotal());
    $('#checkoutBtn').disabled = !cart.length;
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function openCart(open) {
    document.body.classList.toggle('cart-open', open);
    $('#cart').setAttribute('aria-hidden', String(!open));
    if (open) $('#cart .drawer-close').focus();
  }

  function bindCart() {
    $('#cartBtn').addEventListener('click', () => openCart(true));
    $('#overlay').addEventListener('click', () => openCart(false));
    $('#cart').addEventListener('click', e => {
      if (e.target.closest('.drawer-close') || e.target.closest('[data-close]')) return openCart(false);
      const s = e.target.closest('[data-step]');
      if (s) {
        const it = cart[+s.dataset.cart];
        it.qty += +s.dataset.step;
        if (it.qty <= 0) cart.splice(+s.dataset.cart, 1);
      }
      const r = e.target.closest('[data-remove]');
      if (r) cart.splice(+r.dataset.remove, 1);
      if (s || r) { saveCart(); renderCart(); }
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') openCart(false); });
    $('#checkoutBtn').addEventListener('click', openCheckout);
  }

  /* ---------- 结算 ---------- */
  function openCheckout() {
    openCart(false);
    const dlg = $('#checkout');
    $('#checkoutForm').hidden = false;
    $('#successView').hidden = true;
    $('#coSummary').innerHTML = cart.map(it =>
      `<li><span>${drinkById(it.cfg.drink).name} × ${it.qty}</span><span>${yuan(it.unit * it.qty)}</span></li>`).join('');
    $('#coTotal').textContent = yuan(cartTotal());
    toggleAddress();
    dlg.showModal();
  }

  function toggleAddress() {
    const delivery = $('input[name=method]:checked').value === 'delivery';
    $('#addressField').hidden = !delivery;
    $('#coAddress').required = delivery;
  }

  function bindCheckout() {
    const dlg = $('#checkout');
    const form = $('#checkoutForm');
    form.addEventListener('change', e => { if (e.target.name === 'method') toggleAddress(); });
    $$('[data-dismiss]', dlg).forEach(b => b.addEventListener('click', () => dlg.close()));
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    form.addEventListener('submit', e => {
      e.preventDefault();
      const phone = $('#coPhone');
      phone.setCustomValidity(/^1\d{10}$/.test(phone.value.trim()) ? '' : '请输入 11 位手机号');
      if (!form.reportValidity()) return;
      const delivery = $('input[name=method]:checked').value === 'delivery';
      const no = (delivery ? 'D' : 'A') + String(Math.floor(Math.random() * 900) + 100);
      const mins = delivery ? 30 + cartCount() * 2 : 8 + cartCount() * 2;
      const eta = new Date(Date.now() + mins * 60000);
      $('#orderNo').textContent = no;
      $('#orderEta').textContent = `${delivery ? '预计送达' : '预计可取'} ${String(eta.getHours()).padStart(2, '0')}:${String(eta.getMinutes()).padStart(2, '0')}（约 ${mins} 分钟）`;
      $('#orderName').textContent = $('#coName').value.trim();
      form.hidden = true;
      $('#successView').hidden = false;
      cart = [];
      saveCart();
      renderCart();
      form.reset();
    });
    $('#coPhone').addEventListener('input', e => e.target.setCustomValidity(''));
  }

  /* ---------- 小工具 ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  function bindHeader() {
    const h = $('.site-header');
    const onScroll = () => h.classList.toggle('scrolled', window.scrollY > 10);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- 启动 ---------- */
  renderMenu();
  buildOptions();
  selectDrink('latte');
  renderCart();
  bindCart();
  bindCheckout();
  bindHeader();
  $('#year').textContent = new Date().getFullYear();

  window.__coffee = { calcPrice, describe };
})();
