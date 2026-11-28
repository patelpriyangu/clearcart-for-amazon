const { test } = require('node:test');
const assert = require('node:assert/strict');
const { setup, amazon, walmart, settle } = require('./helpers.cjs');
const hidden=w=>w.document.querySelectorAll('.clearcart-filtered');
const bars=w=>w.document.querySelectorAll('.clearcart-reason');
test('Amazon.in: hides ads, brand patterns, extreme prices and preserves organic results', async()=>{
  const h=await setup({html:amazon({id:'normal'})+amazon({id:'ad',sponsored:true,redirect:true})+amazon({id:'brand',brand:'ZQXWK'})+amazon({id:'price',price:'₹249',list:'₹1,500'})});
  try {assert.equal(hidden(h.w).length,3);assert.equal(bars(h.w).length,3);assert.match(h.w.document.body.textContent,/may be misleading/);assert.equal(h.w.getComputedStyle(hidden(h.w)[0]).display,'none');}finally{h.close();}
});
test('reveal persists across mutations; recycled results get rechecked',async()=>{
  const h=await setup({html:amazon({sponsored:true})});
  try {
    h.w.document.querySelector('.clearcart-reason button').click();await settle();assert.equal(hidden(h.w).length,0);
    h.w.document.body.append(h.w.document.createElement('div'));await settle();assert.equal(hidden(h.w).length,0);
    h.w.document.querySelector('h2').textContent='Another product';await settle();assert.equal(hidden(h.w).length,1);
    assert.equal(bars(h.w).length,1);
  }finally{h.close();}
});
test('dynamic results and removed/reinserted cards do not leak bars',async()=>{
  const h=await setup();
  try {
    h.w.document.body.insertAdjacentHTML('beforeend',amazon({id:'dynamic',sponsored:true}));await settle();assert.equal(hidden(h.w).length,1);
    const card=hidden(h.w)[0];card.remove();await settle();assert.equal(bars(h.w).length,0);
    h.w.document.body.append(card);await settle();assert.equal(bars(h.w).length,1);
  }finally{h.close();}
});
test('local preference changes restore results without reload',async()=>{
  const h=await setup({html:amazon({sponsored:true,brand:'ZQXWK',price:'₹100',list:'₹1,000'})});
  try{h.emit({preferences:{newValue:{showSponsored:true,filterBrands:false,filterPrices:false}}});assert.equal(hidden(h.w).length,0);assert.equal(bars(h.w).length,0);}finally{h.close();}
});
test('Walmart observed split-price markup and tracked sponsored links',async()=>{
  const h=await setup({url:'https://www.walmart.com/search?q=headphones',html:`<div data-testid="item-stack">${walmart({id:'organic',price:'$49.95',list:'$89.95'})}${walmart({id:'sale'})}${walmart({id:'ad',sponsored:true,redirect:true,price:'$20',list:'$30'})}</div>`});
  try {assert.equal(hidden(h.w).length,2);assert.equal(bars(h.w).length,2);assert.match(h.w.document.body.textContent,/8.6×/);}finally{h.close();}
});
for(const url of ['https://www.amazon.in/gp/cart/view.html','https://www.amazon.com/checkout','https://www.amazon.com/dp/B000000001','https://www.walmart.com/cart','https://www.walmart.com/account','https://unrelated.example/s']) {
  test(`leaves non-search page alone: ${url}`,async()=>{const h=await setup({url,html:amazon({sponsored:true})+`<div data-testid="item-stack">${walmart({sponsored:true})}</div>`});try{assert.equal(hidden(h.w).length,0);assert.equal(bars(h.w).length,0);}finally{h.close();}});
}
test('navigation away from search restores results',async()=>{
  const h=await setup({html:amazon({sponsored:true})});try{h.w.history.pushState({},'','/gp/cart/view.html');h.w.dispatchEvent(new h.w.PopStateEvent('popstate'));await settle();assert.equal(hidden(h.w).length,0);assert.equal(bars(h.w).length,0);}finally{h.close();}
});
test('unknown layouts and cross-currency/range prices fail open',async()=>{
  const h=await setup({html:'<div data-component-type="s-search-result"><span>Sponsored</span></div>'+amazon({id:'range',price:'$10 – $20',list:'$100'})+amazon({id:'currency',price:'$10',list:'₹1000'})});try{assert.equal(hidden(h.w).length,0);}finally{h.close();}
});
test('nested result structures create a single placeholder',async()=>{
  const h=await setup({html:`<div class="AdHolder">${amazon({sponsored:true})}</div>`});try{assert.equal(hidden(h.w).length,1);assert.equal(bars(h.w).length,1);}finally{h.close();}
});
test('does not confuse delivery dates for brands',async()=>{
  const h=await setup({html:amazon({title:'ZQXWK 2026 Upgraded Headphones'}).replace('</h2>','</h2><div class="a-row a-size-base a-color-secondary"><span class="a-text-bold">Tomorrow</span></div>')});try{assert.equal(hidden(h.w).length,1);}finally{h.close();}
});
test('storage errors leave storefront untouched',async()=>{
  const h=await setup({failGet:true,html:amazon({sponsored:true})});try{assert.equal(hidden(h.w).length,0);assert.equal(h.w.document.querySelector('[data-clearcart-ui]'),null);}finally{h.close();}
});

test('full-width explicit ad blocks preserve mixed organic wrappers',async()=>{
  const h=await setup({html:'<section class="rush-component"><aside data-ad-details="banner">Leave ad feedback</aside></section><section class="rush-component">Leave ad feedback'+amazon()+'</section>'});
  try{assert.equal(hidden(h.w).length,1);assert.equal(hidden(h.w)[0].tagName,'ASIDE');assert.equal(bars(h.w).length,1);}finally{h.close();}
});

test('mixed outer wrappers never hide adjacent organic results',async()=>{
  const h=await setup({html:'<div class="AdHolder">'+amazon({id:'ad',sponsored:true})+amazon({id:'organic'})+'</div>'});
  try{assert.equal(hidden(h.w).length,1);assert.equal(hidden(h.w)[0].getAttribute('data-asin'),'ad');}finally{h.close();}
});
test('inferred multiword known and custom brands skip brand filtering',async()=>{
  const h=await setup({preferences:{trustedBrands:['zqxwk workshop']},html:amazon({id:'known',title:'AMAZON BASICS 2026 Upgraded Headphones'})+amazon({id:'custom',title:'ZQXWK WORKSHOP 2026 Upgraded Headphones'})});
  try{assert.equal(hidden(h.w).length,0);}finally{h.close();}
});
