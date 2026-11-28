export type StayCostSnapshot={version:1;nights:{date:string;quantity:number;unitCost:number|null;total:number|null}[];total:number|null};
export type StayFinance={from:string;to:string;orders:number;revenue:number;pricedOrders:number;unknownOrders:number;revenueWithCost:number;cost:number;grossProfit:number};
export function stayOrderCost(snapshot:StayCostSnapshot|undefined){return snapshot?.version===1&&typeof snapshot.total==='number'?snapshot.total:null;}
