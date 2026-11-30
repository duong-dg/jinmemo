import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyPosPrices,posPriceInput} from './pos-price';
test('POS override preserves listed prices and quantities, recalculates totals and validates groups',()=>{
 const quote:{total:number;lines:{customerType:string;quantity:number;unitPrice:number;subtotal:number;originalUnitPrice?:number}[]}={total:1500000,lines:[{customerType:'ADULT',quantity:2,unitPrice:600000,subtotal:1200000},{customerType:'CHILD',quantity:1,unitPrice:300000,subtotal:300000}]};
 assert.equal(posPriceInput.safeParse({ADULT:540000}).success,true);
 const custom=applyPosPrices(quote,{ADULT:540000});assert.equal(custom.total,1380000);assert.equal(custom.lines[0].originalUnitPrice,600000);assert.equal(custom.lines[0].quantity,2);assert.equal(quote.total,1500000);assert.equal(quote.lines[0].unitPrice,600000);
 assert.equal(applyPosPrices(quote,{ADULT:0}).total,300000);assert.equal(applyPosPrices(quote,{ADULT:650000}).total,1600000);
 for(const prices of ([{ADULT:-1},{ADULT:1.5},{ADULT:100000001},{OTHER:1},{SENIOR:100}] as Record<string,number>[]))assert.throws(()=>applyPosPrices(quote,prices));
});
