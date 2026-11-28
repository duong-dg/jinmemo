export type GiftScope={productIds?:string[];packageRules?:{productId:string;variantIds:string[]}[]};
export function matchesGiftScope(scope:GiftScope,line:{productId:string;variantId?:string}){
 if(scope.productIds?.length&&!scope.productIds.includes(line.productId))return false;
 const rule=scope.packageRules?.find(row=>row.productId===line.productId);
 return !rule||!!line.variantId&&rule.variantIds.includes(line.variantId);
}
