(() => {
  const HIDDEN_CLASS = "amazon-sponsored-product-hider-hidden";
  const STYLE_ID = "amazon-sponsored-product-hider-style";
  const RESULT_SELECTORS = [
    '[role="listitem"]',
    '[data-component-type="s-search-result"]',
    '[data-cel-widget^="search_result_"]',
    ".AdHolder"
  ].join(",");

  const AD_TEXT = /(?:view\s+sponsored\s+information|leave\s+ad\s+feedback)/i;
  const SPONSORED_ONLY = /^sponsored(?:\s*[·:])?$/i;
  let showSponsored = false;
  let scanQueued = false;

  function installStyle() {
    if (document.getElementById(STYLE_ID)) return;

    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `.${HIDDEN_CLASS} { display: none !important; }`;
    (document.head || document.documentElement).appendChild(style);
  }

  function isSponsoredContainer(container) {
    if (AD_TEXT.test(container.textContent || "")) return true;
    if (container.querySelector([
      '[aria-label*="Sponsored" i]',
      '[title*="Sponsored" i]',
      '[data-component-type*="sponsored" i]',
      '[class*="sponsored" i]'
    ].join(","))) return true;

    return [...container.querySelectorAll("a, span")].some((marker) => {
      const text = (marker.textContent || "").replace(/\s+/g, " ").trim();
      return text.length < 40 && SPONSORED_ONLY.test(text);
    });
  }

  function hideSponsored(root = document) {
    if (showSponsored) return;

    for (const container of root.querySelectorAll(RESULT_SELECTORS)) {
      if (isSponsoredContainer(container)) container.classList.add(HIDDEN_CLASS);
    }

    // Some full-width placements are not marked as search-result list items.
    for (const container of root.querySelectorAll(".rush-component, [data-ad-details]")) {
      if (AD_TEXT.test(container.textContent || "")) {
        container.classList.add(HIDDEN_CLASS);
      }
    }
  }

  function applyPreference() {
    installStyle();
    document.querySelectorAll(`.${HIDDEN_CLASS}`).forEach((element) => {
      element.classList.toggle(HIDDEN_CLASS, !showSponsored);
    });
    if (!showSponsored) hideSponsored();
  }

  function queueScan() {
    if (scanQueued || showSponsored) return;
    scanQueued = true;
    requestAnimationFrame(() => {
      scanQueued = false;
      hideSponsored();
    });
  }

  chrome.storage.sync.get({ showSponsored: false }, (settings) => {
    showSponsored = settings.showSponsored;
    applyPreference();

    const observer = new MutationObserver(queueScan);
    observer.observe(document.documentElement, { childList: true, subtree: true });
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "sync" || !changes.showSponsored) return;
    showSponsored = changes.showSponsored.newValue;
    applyPreference();
  });
})();
