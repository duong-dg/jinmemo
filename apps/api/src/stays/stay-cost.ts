import {stayRules,type StayRoom} from './stay-pricing';

export type StayCostSnapshot={version:1;nights:{date:string;quantity:number;unitCost:number|null;total:number|null}[];total:number|null};

// Keep purchase costs outside public nightly quotes and freeze them when the order is created.
export function snapshotStayCost(room:StayRoom,dates:string[],quantity:number):StayCostSnapshot{
 const nights=dates.map(date=>{
  const override=stayRules(room,date).find(rule=>rule.cost!==undefined);
  const unitCost=override?override.cost??null:room.cost??null;
  return {date,quantity,unitCost,total:unitCost===null?null:unitCost*quantity};
 });
 return {version:1,nights,total:nights.some(n=>n.total===null)?null:nights.reduce((sum,n)=>sum+n.total!,0)};
}

export function stayCostTotal(data:{costSnapshot?:StayCostSnapshot}){
 const snapshot=data.costSnapshot;
 return snapshot?.version===1&&typeof snapshot.total==='number'&&Number.isSafeInteger(snapshot.total)&&snapshot.total>=0?snapshot.total:null;
}

export function summarizeStayFinance(rows:{status:string;data:{total:number;costSnapshot?:StayCostSnapshot}}[]){
 const active=rows.filter(row=>!['CANCELLED','EXPIRED'].includes(row.status));
 let pricedOrders=0,revenueWithCost=0,cost=0;
 for(const row of active){const amount=stayCostTotal(row.data);if(amount!==null){pricedOrders++;revenueWithCost+=row.data.total;cost+=amount;}}
 return {orders:active.length,revenue:active.reduce((sum,row)=>sum+row.data.total,0),pricedOrders,unknownOrders:active.length-pricedOrders,revenueWithCost,cost,grossProfit:revenueWithCost-cost};
}
