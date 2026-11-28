import {test} from 'node:test';
import assert from 'node:assert/strict';
import {giftAdditionLimit,giftCartAvailable} from './gift-availability';
import {parseGiftHandoff} from './gift-handoff';
test('models share stock, per-model limits and cart capacity without silently reducing requested amounts',()=>{
 const items=[{id:'a',parentId:'doll',stock:3},{id:'b',parentId:'doll',stock:3},{id:'other',stock:10}];
 const cart={a:{name:'A',quantity:2},b:{name:'B',quantity:1}};
 assert.equal(giftAdditionLimit(items,cart,'b'),0);assert.equal(giftCartAvailable(items,cart),true);
 assert.equal(giftCartAvailable(items,{...cart,b:{name:'B',quantity:2}}),false);
 assert.equal(giftCartAvailable(items,{deleted:{name:'Old model',quantity:1}}),false);
 assert.equal(giftAdditionLimit([{id:'a',stock:0,unlimitedStock:true}],{a:{name:'A',quantity:49}},'a'),1);
 const full=Object.fromEntries(Array.from({length:20},(_,index)=>[String(index),{name:'Gift',quantity:1}]));
 assert.equal(giftAdditionLimit([{id:'new',stock:10}],full,'new'),0);
 assert.equal(giftAdditionLimit([{id:'0',stock:10}],full,'0'),9);
});
test('delivery handoff is limited to this basket, valid fields and a short expiration',()=>{
 const now=1000,signature='cart-v1',draft={name:'Guest',phone:'0901234567',address:'12 Tran Phu, Hoi An',signature,expiresAt:now+60000};
 assert.deepEqual(parseGiftHandoff(JSON.stringify(draft),signature,now),draft);
 assert.equal(parseGiftHandoff(JSON.stringify(draft),'different-cart',now),null);
 assert.equal(parseGiftHandoff(JSON.stringify(draft),signature,now+60000),null);
 assert.equal(parseGiftHandoff(JSON.stringify({...draft,address:{}}),signature,now),null);
 assert.equal(parseGiftHandoff('invalid',signature,now),null);
});
