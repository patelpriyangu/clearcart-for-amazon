(() => {
  const status = document.getElementById('status');
  const controls = document.getElementById('controls');
  const brands = document.getElementById('trusted-brands');
  const ids = { showSponsored: 'show-sponsored', filterBrands: 'filter-brands', filterPrices: 'filter-prices' };
  let preferences;
  let writing = false;
  const support = document.getElementById('support');
  const BUY_ME_A_COFFEE_URL = '';
  if (BUY_ME_A_COFFEE_URL) { support.href = BUY_ME_A_COFFEE_URL; support.hidden = false; }
  function render() {
    for (const [key, id] of Object.entries(ids)) document.getElementById(id).checked = preferences[key];
    brands.value = preferences.trustedBrands.join(', ');
  }
  async function save(next) {
    if (writing) return;
    writing = true;
    controls.disabled = true;
    try {
      await ClearCartSettings.save(next);
      preferences = next;
      status.textContent = 'Saved on this device';
    } catch {
      status.textContent = 'Could not save. Please try again.';
    } finally {
      writing = false;
      controls.disabled = false;
      render();
    }
  }
  ClearCartSettings.load().then(value => {
    preferences = value;
    render();
    controls.disabled = false;
    status.textContent = 'Free · local · no tracking';
    for (const [key, id] of Object.entries(ids)) {
      document.getElementById(id).addEventListener('change', event => save({ ...preferences, [key]: event.target.checked }));
    }
    document.getElementById('save-brands').addEventListener('click', () => save(ClearCartRules.settings({
      ...preferences, trustedBrands: brands.value.split(',')
    })));
  }).catch(() => { status.textContent = 'Preferences unavailable. Reopen the extension to retry.'; });
})();
