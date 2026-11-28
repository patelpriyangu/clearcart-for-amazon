const { test } = require('node:test');
const assert = require('node:assert/strict');
const { assess, parsePrice, settings } = require('../rules.js');
for (const [input, expected] of [['₹1,29,999.00',129999], ['$1,299.99',1299.99], ['1.299,99 €',1299.99], ['£19.99',19.99], ['₹999',999], ['1 299,99 €',1299.99], ['₹1,29,999',129999], ['FREE',null], ['0',null], ['',null]]) {
  test(`parses ${JSON.stringify(input)}`, () => assert.equal(parsePrice(input), expected));
}
test('does not treat unknown or missing brands as junk', () => {
  for (const brand of ['', 'My Local Brand', 'KMOUK', 'RIYA']) assert.equal(assess({brand,title:'Everyday headphones'}).hidden, false);
});
test('does not hide all-caps known brands with long titles', () => {
  for (const brand of ['SAMSUNG','DEWALT','STANLEY','ASUS','SONY','BOAT']) assert.equal(assess({brand,brandExplicit:true,title:brand+' 2026 Upgraded for Men Women Kids'}).hidden, false);
});
test('explicit consonant-heavy brands have a qualified explanation', () => {
  const result=assess({brand:'ZQXWK',brandExplicit:true,title:'Headphones'});
  assert.equal(result.hidden,true); assert.match(result.reasons[0],/pattern/); assert.doesNotMatch(result.reasons.join(),/fake|dropship/);
});
test('inferred title brands need corroboration', () => {
  assert.equal(assess({brand:'ZQXWK',brandExplicit:false,title:'ZQXWK Headphones'}).hidden,false);
  assert.equal(assess({brand:'ZQXWK',title:'ZQXWK 2026 Upgraded Headphones'}).hidden,true);
});
test('trusted brand skips brand filtering but not ads or price', () => {
  const config={trustedBrands:[' zqxwk ']};
  assert.equal(assess({brand:'ZQXWK',brandExplicit:true},config).hidden,false);
  assert.equal(assess({brand:'ZQXWK',brandExplicit:true,sponsored:true},config).hidden,true);
  assert.equal(assess({brand:'ZQXWK',price:20,listPrice:200},config).hidden,true);
});
test('only extreme valid list/current comparisons trigger price filter', () => {
  assert.equal(assess({price:25,listPrice:99}).hidden,false);
  assert.match(assess({price:25,listPrice:100}).reasons[0],/4.0×/);
  for (const price of [null,0,-1,NaN,Infinity,undefined]) assert.equal(assess({price,listPrice:9999}).hidden,false);
  assert.equal(assess({price:25,listPrice:100},{filterPrices:false}).hidden,false);
});
test('independent toggles and combined reasons', () => {
  const product={sponsored:true,brand:'ZQXWK',brandExplicit:true,price:10,listPrice:100};
  assert.equal(assess(product).reasons.length,3);
  assert.equal(assess(product,{showSponsored:true,filterBrands:false,filterPrices:false}).hidden,false);
});
test('normalizes and bounds local preferences', () => {
  assert.deepEqual(settings({trustedBrands:[' ABC ','abc',3,null,'']}).trustedBrands,['abc']);
  assert.equal(settings({trustedBrands:Array.from({length:300},(_,i)=>'brand'+i)}).trustedBrands.length,200);
});
