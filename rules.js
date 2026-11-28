/* Original local heuristics; these signals do not establish fraud or product quality. */
(() => {
  const DEFAULTS = Object.freeze({ showSponsored: false, filterBrands: true, filterPrices: true, trustedBrands: [] });
  // A small safeguard, not a comprehensive brand database.
  const KNOWN_BRANDS = new Set(('amazon basics|amazonbasics|amazon essentials|great value|onn|mainstays|apple|samsung|sony|lg|hp|dell|asus|acer|lenovo|msi|bose|jbl|sennheiser|anker|soundcore|boat|noise|oneplus|xiaomi|realme|oppo|vivo|nokia|motorola|nothing|philips|panasonic|bosch|dewalt|makita|stanley|black+decker|black & decker|3m|ikea|lego|nike|adidas|puma|reebok|levis|crocs|tata|titan|casio|fossil|timex|bajaj|havells|crompton|prestige|pigeon|milton|cello|borosil|wipro|syska|usha|logitech|razer|corsair|sandisk|kingston|crucial|seagate|wd').split('|'));
  const normalizeBrand = value => String(value || '').trim().replace(/\s+/g, ' ').toLowerCase();
  function settings(value = {}) {
    return {
      showSponsored: value.showSponsored === true,
      filterBrands: value.filterBrands !== false,
      filterPrices: value.filterPrices !== false,
      trustedBrands: Array.isArray(value.trustedBrands)
        ? [...new Set(value.trustedBrands.filter(v => typeof v === 'string').map(normalizeBrand).filter(Boolean))].slice(0, 200) : []
    };
  }
  function parsePrice(value) {
    const raw = String(value || '').replace(/[\s\u00a0\u202f]/g, '');
    const match = raw.match(/\d[\d.,]*/);
    if (!match) return null;
    let number = match[0].replace(/[.,]+$/, '');
    const decimal = Math.max(number.lastIndexOf(','), number.lastIndexOf('.'));
    if (decimal >= 0 && number.length - decimal - 1 === 2) {
      number = number.slice(0, decimal).replace(/[.,]/g, '') + '.' + number.slice(decimal + 1);
    } else number = number.replace(/[.,]/g, '');
    const result = Number(number);
    return Number.isFinite(result) && result > 0 ? result : null;
  }
  function inferBrand(title, trustedBrands = []) {
    const normalized = normalizeBrand(title);
    const known = [...KNOWN_BRANDS, ...trustedBrands.map(normalizeBrand)]
      .filter(brand => brand && (normalized === brand || normalized.startsWith(brand + ' ')))
      .sort((a, b) => b.length - a.length)[0];
    if (known) return String(title).trim().slice(0, known.length);
    const token = String(title).trim().split(/\s+/)[0];
    return /^[A-Z]{5,14}$/.test(token) ? token : '';
  }
  function assess(product, preference = DEFAULTS) {
    const config = settings(preference);
    const reasons = [];
    const brand = normalizeBrand(product.brand);
    const trusted = brand && (KNOWN_BRANDS.has(brand) || config.trustedBrands.includes(brand));
    if (product.sponsored && !config.showSponsored) reasons.push('Sponsored placement');
    if (config.filterBrands && !trusted) {
      const token = String(product.brand || '').trim().replace(/[\s-]/g, '');
      const upper = /^[A-Z]{5,14}$/.test(token);
      const consonants = upper && (token.match(/[AEIOUY]/g) || []).length / token.length < 0.2;
      const title = String(product.title || '');
      const stuffed = /\b(?:for men women kids|men women kids|\d{4} (?:new )?upgraded|100% (?:brand new|best))\b/i.test(title) || title.length > 220;
      // Inferred title tokens need another signal; capitals alone are never enough.
      if ((consonants && product.brandExplicit) || (upper && stuffed)) {
        reasons.push(stuffed ? 'Unusual brand pattern and keyword-heavy title' : 'Unusual brand pattern (many consonants)');
      }
    }
    if (config.filterPrices && Number.isFinite(product.price) && product.price > 0 && Number.isFinite(product.listPrice) && product.listPrice >= product.price * 4) {
      reasons.push(`List price is ${(product.listPrice / product.price).toFixed(1)}× the current price; discount may be misleading`);
    }
    return { reasons, hidden: reasons.length > 0, trusted: Boolean(trusted) };
  }
  const api = { DEFAULTS, settings, normalizeBrand, inferBrand, parsePrice, assess };
  globalThis.ClearCartRules = api;
  if (typeof module !== 'undefined') module.exports = api;
})();
