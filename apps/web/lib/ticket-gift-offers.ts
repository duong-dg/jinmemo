import {matchesGiftScope,type GiftScope} from './gift-scope';
type GiftLine={productId:string;variantId?:string;quantities:Record<string,number|undefined>};

export function giftOfferAdultCount(scope:GiftScope,lines:GiftLine[]){
  return lines.filter(line=>matchesGiftScope(scope,line)).reduce((sum,line)=>sum+(line.quantities.ADULT||0)+(line.quantities.LOCAL_ADULT||0),0);
}

/** Global offers still apply at checkout, but should not advertise on every product page. */
export function showGiftOfferOnProduct(scope:GiftScope,productId:string,variantIds?:string[]){
  if(!scope.productIds?.includes(productId))return false;
  const rule=scope.packageRules?.find(row=>row.productId===productId);
  return !rule||rule.variantIds.some(id=>!variantIds||variantIds.includes(id));
}
