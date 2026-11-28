const {test}=require('node:test');
const assert=require('node:assert/strict');
const {setup,settle,read}=require('./helpers.cjs');
for(const firefox of [false,true]) {
  const browser=firefox?'Firefox promise API':'Chrome callback API';
  test(`${browser}: migrates legacy toggle to local storage`,async()=>{
    const h=await setup({firefox,legacy:{showSponsored:true}});try{assert.equal(h.data.local.preferences.showSponsored,true);assert.deepEqual(h.data.sync,{showSponsored:true});}finally{h.close();}
  });
  test(`${browser}: popup persists switches and trusted brands`,async()=>{
    const h=await setup({firefox,popup:true,url:'https://extension.example/popup.html'});
    try{
      const d=h.w.document;assert.equal(d.getElementById('controls').disabled,false);
      const input=d.getElementById('filter-prices');input.checked=false;input.dispatchEvent(new h.w.Event('change'));await settle();
      assert.equal(h.data.local.preferences.filterPrices,false);
      d.getElementById('trusted-brands').value=' ZQXWK, My Local Brand, zqxwk';d.getElementById('save-brands').click();await settle();
      assert.deepEqual(h.data.local.preferences.trustedBrands,['zqxwk','my local brand']);
      assert.equal(d.getElementById('status').textContent,'Saved on this device');
      assert.deepEqual(h.data.sync,{});
    }finally{h.close();}
  });
  test(`${browser}: failed save restores switch and reports error`,async()=>{
    const h=await setup({firefox,popup:true,failSave:true,preferences:{showSponsored:false,filterPrices:true}});
    try{const input=h.w.document.getElementById('filter-prices');input.checked=false;input.dispatchEvent(new h.w.Event('change'));await settle();assert.equal(input.checked,true);assert.match(h.w.document.getElementById('status').textContent,/Could not save/);}finally{h.close();}
  });
}
test('existing local preferences take precedence over legacy sync settings',async()=>{
  const h=await setup({preferences:{showSponsored:false,filterBrands:false,trustedBrands:['LOCAL']},legacy:{showSponsored:true}});try{const p=await h.w.ClearCartSettings.load();assert.equal(p.showSponsored,false);assert.equal(p.filterBrands,false);assert.deepEqual([...p.trustedBrands],['local']);}finally{h.close();}
});
test('manifest includes ordered local scripts, Walmart, Firefox and no network permissions',()=>{
  const manifest=JSON.parse(read('manifest.json'));
  assert.deepEqual(manifest.permissions,['storage']);
  assert.deepEqual(manifest.content_scripts[0].js,['rules.js','settings.js','content.js']);
  assert.ok(manifest.content_scripts[0].matches.includes('*://www.walmart.com/*'));
  assert.equal(manifest.browser_specific_settings.gecko.strict_min_version,'142.0');
  assert.deepEqual(manifest.browser_specific_settings.gecko.data_collection_permissions.required,['none']);
  for(const file of ['content.js','rules.js','settings.js','popup.js']) assert.doesNotMatch(read(file),/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\s*\(/);
});
