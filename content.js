(() => {
  const { assess, parsePrice, settings, inferBrand } = ClearCartRules;
  const HIDDEN = 'clearcart-filtered';
  const OWN = 'data-clearcart-ui';
  const AMAZON_CARDS = '[data-component-type="s-search-result"], [data-cel-widget^="search_result_"], .AdHolder';
  const WALMART_CARDS = '[data-testid="item-stack"] [data-item-id], [data-testid="item-stack"] [data-dca-card-id], [data-testid="list-view"] [data-item-id]';
  const states = new Map();
  let preferences = settings();
  let timer;
  let observer;
  function store() {
    if (/(^|\.)amazon\.(com|in|co\.uk|ca|com\.au|de|fr|it|es|co\.jp|com\.br|com\.mx|nl|se|pl|sg|ae|sa)$/.test(location.hostname)) return 'amazon';
    return /(^|\.)walmart\.com$/.test(location.hostname) ? 'walmart' : null;
  }
  function searchPage(site) {
    return site === 'amazon' ? /^\/(s(?:\/|$)|gp\/search(?:\/|$))/.test(location.pathname)
      : site === 'walmart' && /^\/(search|browse)(?:\/|$)/.test(location.pathname);
  }
  const text = (card, selector) => card.querySelector(selector)?.textContent.trim() || '';
  function productData(card, site) {
    const title = text(card, site === 'amazon' ? 'h2' : '[data-automation-id="product-title"], [data-testid="product-title"]');
    const link = card.querySelector(site === 'amazon' ? 'a[href*="/dp/"], a[href*="/gp/aw/d/"], a[href*="/sspa/click"]' : 'a[href*="/ip/"], a[href*="/sp/track"]');
    if (!title || !link) return null; // Unknown structure: leave it alone.
    const brandText = card.getAttribute('data-brand') || text(card, site === 'amazon'
      ? '[data-cy="brand"], [data-testid="brand"]'
      : '[data-automation-id="product-brand"], [data-testid="product-brand"]');
    const brand = brandText || inferBrand(title, preferences.trustedBrands);
    const sponsored = /(?:view\s+sponsored\s+information|leave\s+ad\s+feedback)/i.test(card.textContent)
      || Boolean(card.querySelector('[aria-label*="Sponsored" i], [title*="Sponsored" i], [data-component-type*="sponsored" i]'))
      || [...card.querySelectorAll('span, a')].some(el => /^sponsored(?:\s*[·:])?$/i.test(el.textContent.trim()));
    let currentText;
    let listText;
    if (site === 'amazon') {
      currentText = text(card, '.a-price:not(.a-text-price) .a-offscreen');
      listText = text(card, '.a-price.a-text-price .a-offscreen');
    } else {
      const price = card.querySelector('[data-automation-id="product-price"], [data-testid="product-price"]');
      currentText = price?.getAttribute('aria-label') || text(card, '[itemprop="price"]');
      if (!currentText && price) currentText = price.textContent.match(/current price\s*(?:now\s*)?([$£€₹]?\s*[\d.,]+)/i)?.[1] || '';
      listText = text(card, '[data-testid="was-price"], [data-test-id="gpt-was-price-value"], [data-automation-id="product-price"] del');
    }
    const range = /\d\s*[-–—]\s*[$£€₹]?\s*\d/;
    const differentCurrency = /[$£€₹]/.test(currentText || '') && /[$£€₹]/.test(listText || '')
      && (currentText.match(/[$£€₹]/)?.[0] !== listText.match(/[$£€₹]/)?.[0]);
    const price = range.test(currentText || '') || differentCurrency ? null : parsePrice(currentText);
    const listPrice = parsePrice(listText);
    return { title, brand, brandExplicit: Boolean(brandText), sponsored, price, listPrice,
      key: JSON.stringify([card.getAttribute('data-asin'), card.getAttribute('data-item-id'), link.getAttribute('href'), title, brand, price, listPrice]) };
  }
  function restore(card, state) {
    card.classList.remove(HIDDEN);
    state.bar?.remove();
    state.bar = null;
  }
  function scan() {
    observer?.disconnect();
    try {
      const site = store();
      const selectors = site === 'amazon' ? AMAZON_CARDS : WALMART_CARDS;
      const cards = searchPage(site) ? [...document.querySelectorAll(selectors)] : [];
      // Keep the original full-width ad coverage without hiding mixed result wrappers.
      const adBlocks = searchPage(site) && site === 'amazon'
        ? [...document.querySelectorAll('.rush-component, [data-ad-details]')].filter(card =>
          !card.closest(AMAZON_CARDS) && !card.querySelector(AMAZON_CARDS)
          && /(?:view\s+sponsored\s+information|leave\s+ad\s+feedback)/i.test(card.textContent)) : [];
      const leafAds = new Set(adBlocks.filter(card => !adBlocks.some(other => other !== card && card.contains(other))));
      const selected = new Set([...cards.filter(card => !card.querySelector(selectors)), ...leafAds]);
      for (const [card, state] of states) {
        if (!card.isConnected || !selected.has(card)) { restore(card, state); states.delete(card); }
      }
      for (const card of selected) {
        const product = leafAds.has(card)
          ? { title: 'Sponsored placement', sponsored: true, key: card.textContent.trim() }
          : productData(card, site);
        let state = states.get(card);
        if (!product) {
          if (state) { restore(card, state); states.delete(card); }
          continue;
        }
        if (!state) { state = { key: product.key, revealed: false, bar: null }; states.set(card, state); }
        if (state.key !== product.key) { restore(card, state); state.key = product.key; state.revealed = false; }
        const result = assess(product, preferences);
        if (!result.hidden || state.revealed) { restore(card, state); continue; }
        const reason = result.reasons.join(' · ');
        if (!state.bar?.isConnected) {
          const bar = document.createElement('div');
          bar.setAttribute(OWN, '');
          bar.className = 'clearcart-reason';
          const label = document.createElement('span');
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = 'Show listing';
          button.setAttribute('aria-label', `Show listing: ${product.title}`);
          button.addEventListener('click', () => { state.revealed = true; restore(card, state); });
          bar.append(label, button);
          card.before(bar);
          state.bar = bar;
        }
        state.bar.firstElementChild.textContent = `ClearCart: ${reason}`;
        card.classList.add(HIDDEN);
      }
    } finally {
      observer?.observe(document.documentElement, { childList: true, characterData: true, subtree: true,
        attributes: true, attributeFilter: ['data-asin', 'data-item-id', 'data-brand', 'href', 'aria-label'] });
    }
  }
  function queueScan() {
    if (timer) return;
    timer = setTimeout(() => { timer = null; scan(); }, 120);
  }
  ClearCartSettings.load().then(value => {
    preferences = value;
    const style = document.createElement('style');
    style.setAttribute(OWN, '');
    style.textContent = `.${HIDDEN}{display:none!important}
      .clearcart-reason{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;grid-column:span 1;padding:12px;margin:4px;align-self:start;border:1px solid #c9dedb;border-radius:8px;background:#f0f8f6;color:#173e38;font:13px/1.5 system-ui,sans-serif;overflow-wrap:anywhere}
      .clearcart-reason button{flex-shrink:0;cursor:pointer;padding:6px 9px;border:1px solid #3e7168;border-radius:5px;background:#fff;color:#173e38;font:inherit}
      .clearcart-reason button:focus-visible{outline:3px solid #087ea4;outline-offset:3px}`;
    (document.head || document.documentElement).append(style);
    observer = new MutationObserver(queueScan);
    scan();
    addEventListener('popstate', queueScan);
    ClearCartSettings.extension.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.preferences) {
        preferences = settings(changes.preferences.newValue);
        for (const state of states.values()) state.revealed = false;
        scan();
      }
    });
  }).catch(() => { /* Storage unavailable: leave the storefront untouched. */ });
})();
