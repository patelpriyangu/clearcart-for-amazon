const { JSDOM } = require('jsdom');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const read = name => readFileSync(join(__dirname,'..',name),'utf8');
const settle = () => new Promise(resolve=>setTimeout(resolve,180));
function amazon({id='one', title='Local Headphones', brand='', price='₹999', list='₹1,499', sponsored=false, redirect=false}={}) {
  return `<div data-component-type="s-search-result" data-asin="${id}" ${brand ? `data-brand="${brand}"`:''}>
    <a href="${redirect?'/sspa/click?url=%2Fdp%2F'+id:'/dp/'+id}"><h2 ${sponsored?'aria-label="Sponsored Ad"':''}>${title}</h2></a>
    ${sponsored?'<span>Sponsored</span>':''}<span class="a-price"><span class="a-offscreen">${price}</span></span>
    <span class="a-price a-text-price"><span class="a-offscreen">${list}</span></span></div>`;
}
function walmart({id='one',title='Local Headphones',brand='',price='$20.99',list='$179.98',sponsored=false,redirect=false}={}) {
  return `<div data-item-id="${id}" ${brand?`data-brand="${brand}"`:''}><a href="${redirect?'/sp/track?item='+id:'/ip/'+id}">Item</a>
    <h3 data-automation-id="product-title">${title}</h3>${sponsored?'<span>Sponsored</span>':''}
    <div data-automation-id="product-price"><div aria-hidden="true">Now $20<span>99</span></div>
    <span class="ld_Ec">current price Now ${price}, Was ${list}</span><span data-test-id="gpt-was-price-value">${list}</span></div></div>`;
}
async function setup({html=amazon(),url='https://www.amazon.in/s?k=headphones',preferences,legacy={},firefox=false,popup=false,failGet=false,failSave=false}={}) {
  const dom = new JSDOM(popup?read('popup.html'):`<!doctype html><html><head></head><body>${html}</body></html>`,{url,runScripts:'outside-only',pretendToBeVisual:true});
  const w=dom.window, listeners=[];
  const data={local: preferences?{preferences}: {},sync:legacy};
  const emit=(changes,area='local')=>listeners.forEach(fn=>fn(changes,area));
  const api={runtime:{lastError:null},storage:{onChanged:{addListener:fn=>listeners.push(fn)}}};
  for(const area of ['local','sync']) {
    api.storage[area]={
      get: firefox ? async()=>{if(failGet)throw Error('unavailable'); return structuredClone(data[area]);} : (_,callback)=>{api.runtime.lastError=failGet?{message:'unavailable'}:null; callback(structuredClone(data[area])); api.runtime.lastError=null;},
      set: firefox ? async value=>{if(failSave)throw Error('quota'); write(area,value);} : (value,callback)=>{api.runtime.lastError=failSave?{message:'quota'}:null;if(!failSave)write(area,value);callback();api.runtime.lastError=null;}
    };
  }
  function write(area,value) {Object.assign(data[area],structuredClone(value));emit(Object.fromEntries(Object.entries(value).map(([k,v])=>[k,{newValue:v}])),area);}
  w[firefox?'browser':'chrome']=api;
  w.eval(read('rules.js')); w.eval(read('settings.js')); w.eval(read(popup?'popup.js':'content.js'));
  await settle();
  return {w,dom,data,emit,close:()=>w.close()};
}
module.exports={read,settle,amazon,walmart,setup};
