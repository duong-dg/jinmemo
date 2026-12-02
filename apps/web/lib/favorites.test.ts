import {test} from 'node:test';import assert from 'node:assert/strict';import {parseFavorites,savedTicketRows,clearFavorites} from './favorites';
test('saved ticket IDs are bounded, deduplicated and cannot carry object payloads',()=>{assert.deepEqual(parseFavorites('{broken'),[]);assert.deepEqual(parseFavorites(JSON.stringify(['ticket-a','ticket-a',null,{},'ticket-b','x'.repeat(101)])),['ticket-a','ticket-b']);assert.equal(parseFavorites(JSON.stringify(Array.from({length:140},(_,i)=>'ticket-'+i))).length,100);assert.deepEqual(parseFavorites('{"id":"x"}'),[]);});
test('saved tickets keep saved order and use current adult prices; search accepts unaccented Vietnamese',()=>{
 const products=[{id:'a',name:'Ký Ức Hội An',destination:'Hội An',typeName:'Vé diễn',variants:[{prices:{ADULT:600000,CHILD:10000}}]},{id:'b',name:'Đà Nẵng',destination:'Đà Nẵng',variants:[{prices:{ADULT:500000}}]},{id:'c',name:'Liên hệ',destination:'Huế',variants:[{prices:{CHILD:1000}}]},{id:'d',name:'Miễn phí',destination:'Hội An',variants:[{prices:{ADULT:0}}]},{id:'ride',name:'Xe',destination:'Hội An',transport:{},variants:[]}] as import('./content-api').Product[];
 const ids=['a','c','b','d','a','missing','ride'],original=JSON.stringify({products,ids});
 assert.deepEqual(savedTicketRows(products,ids).map(p=>p.id),['a','c','b','d']);
 assert.deepEqual(savedTicketRows(products,ids,'','price-asc').map(p=>p.id),['d','b','a','c']);
 assert.deepEqual(savedTicketRows(products,ids,'','price-desc').map(p=>p.id),['a','b','d','c']);
 assert.deepEqual(savedTicketRows(products,ids,'HOI   AN ky uc').map(p=>p.id),['a']);
 assert.deepEqual(savedTicketRows(products,ids,'da nang').map(p=>p.id),['b']);
 assert.deepEqual(savedTicketRows(products,ids,'không có'),[]);
 assert.equal(JSON.stringify({products,ids}),original,'filtering must not mutate saved IDs or current catalog');
});
test('clearing saved tickets leaves the checkout storage alone and reports blocked storage',()=>{
 const saved=Object.getOwnPropertyDescriptor(globalThis,'localStorage'),win=Object.getOwnPropertyDescriptor(globalThis,'window'),values=new Map([['jinmemo-favorite-tickets:v1','["ticket"]'],['checkout','keep']]);let updates=0;
 try{Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{removeItem:(key:string)=>values.delete(key)}});Object.defineProperty(globalThis,'window',{configurable:true,value:{dispatchEvent:()=>{updates++;return true;}}});assert.equal(clearFavorites(),true);assert.equal(values.has('jinmemo-favorite-tickets:v1'),false);assert.equal(values.get('checkout'),'keep');assert.equal(updates,1);Object.defineProperty(globalThis,'localStorage',{configurable:true,get:()=>{throw new Error('blocked');}});assert.equal(clearFavorites(),false);assert.equal(updates,1);}finally{if(saved)Object.defineProperty(globalThis,'localStorage',saved);else Reflect.deleteProperty(globalThis,'localStorage');if(win)Object.defineProperty(globalThis,'window',win);else Reflect.deleteProperty(globalThis,'window');}
});
