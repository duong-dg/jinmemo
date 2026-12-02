import {test} from 'node:test';
import assert from 'node:assert/strict';
import {giftOfferAdultCount,showGiftOfferOnProduct} from './ticket-gift-offers';

test('product gift advertising requires an explicit eligible product, including existing package restrictions',()=>{
 assert.equal(showGiftOfferOnProduct({productIds:[]},'bana'),false);
 assert.equal(showGiftOfferOnProduct({},'memories'),false);
 const scope={productIds:['memories'],packageRules:[{productId:'memories',variantIds:['high','vip']}]};
 assert.equal(showGiftOfferOnProduct(scope,'bana',['eco']),false);
 assert.equal(showGiftOfferOnProduct(scope,'memories',['eco','high']),true);
 assert.equal(showGiftOfferOnProduct(scope,'memories',['eco']),false);
 assert.equal(showGiftOfferOnProduct({productIds:['memories']},'memories',['eco']),true);
});

test('cart counts only eligible adult tickets and preserves global offer eligibility',()=>{
 const items=[{productId:'memories',variantId:'eco',quantities:{ADULT:10}},{productId:'memories',variantId:'high',quantities:{ADULT:2,LOCAL_ADULT:1,CHILD:9,SENIOR:2}},{productId:'bana',variantId:'entry',quantities:{ADULT:5}}];
 const scope={productIds:['memories'],packageRules:[{productId:'memories',variantIds:['high']}]};
 assert.equal(giftOfferAdultCount(scope,items),3);
 assert.equal(giftOfferAdultCount(scope,[items[0],items[2]]),0);
 assert.equal(giftOfferAdultCount({productIds:[]},items),18);
 assert.equal(giftOfferAdultCount(scope,[]),0);
});
