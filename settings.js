(() => {
  const extension = globalThis.browser || globalThis.chrome;
  const promiseAPI = Boolean(globalThis.browser);
  const get = area => new Promise((resolve, reject) => {
    if (promiseAPI) extension.storage[area].get(null).then(resolve, reject);
    else extension.storage[area].get(null, value => {
      const error = extension.runtime.lastError;
      error ? reject(new Error(error.message)) : resolve(value);
    });
  });
  const set = value => new Promise((resolve, reject) => {
    if (promiseAPI) extension.storage.local.set(value).then(resolve, reject);
    else extension.storage.local.set(value, () => {
      const error = extension.runtime.lastError;
      error ? reject(new Error(error.message)) : resolve();
    });
  });
  async function load() {
    const local = await get('local');
    if (local.preferences) return ClearCartRules.settings(local.preferences);
    // Migrate the old sync toggle once. New preferences stay on this device.
    const legacy = await get('sync').catch(() => ({}));
    const preferences = ClearCartRules.settings({ showSponsored: legacy.showSponsored });
    await set({ preferences });
    return preferences;
  }
  globalThis.ClearCartSettings = { extension, load, save: preferences => set({ preferences: ClearCartRules.settings(preferences) }) };
})();
