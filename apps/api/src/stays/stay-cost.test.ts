import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {stayRoom} from './stay-pricing';
import {snapshotStayCost,stayCostTotal,summarizeStayFinance} from './stay-cost';

test('hotel costs follow nightly priority independently of sale prices and freeze zero, unknown and partial costs',()=>{
 const room=stayRoom.parse({id:randomUUID(),name:'Double',price:500000,cost:300000,stock:5,maxGuests:2,maxAdults:2,maxChildren:0,active:true,rates:[
  {id:randomUUID(),from:'2099-06-01',to:'2099-06-30',cost:350000,priority:10},
  {id:randomUUID(),from:'2099-06-01',to:'2099-06-01',cost:400000,priority:10},
  {id:randomUUID(),from:'2099-06-02',to:'2099-06-02',cost:0,priority:30},
  {id:randomUUID(),from:'2099-06-01',to:'2099-06-30',price:700000,priority:100}
 ]});
 const frozen=snapshotStayCost(room,['2099-06-01','2099-06-02','2099-07-01'],2);
 assert.deepEqual(frozen.nights.map(n=>n.unitCost),[400000,0,300000]);assert.equal(frozen.total,1400000);
 room.cost=900000;room.rates=[];assert.equal(frozen.total,1400000,'later edits cannot change a stored order');
 assert.equal(snapshotStayCost(room,['2099-07-01'],2).total,1800000);
 room.rates=[{id:randomUUID(),from:'2099-07-02',to:'2099-07-02',weekdays:[],cost:null,priority:10,note:''}];
 const partial=snapshotStayCost(room,['2099-07-01','2099-07-02'],2);assert.equal(partial.total,null);assert.deepEqual(partial.nights.map(n=>n.total),[1800000,null]);
 room.cost=undefined;assert.equal(snapshotStayCost(room,['2099-07-01'],1).total,null);
 assert.equal(stayCostTotal({}),null,'legacy orders remain unknown instead of using today’s rates');
 assert.equal(stayRoom.safeParse({...room,cost:-1}).success,false);assert.equal(stayRoom.safeParse({...room,cost:1.5}).success,false);
});

test('gross profit uses only complete snapshots, keeps losses and excludes cancelled/expired orders',()=>{
 const cost=(total:number|null)=>({version:1 as const,nights:[],total});
 const summary=summarizeStayFinance([
  {status:'CONFIRMED',data:{total:100,costSnapshot:cost(60)}},
  {status:'COMPLETED',data:{total:0,costSnapshot:cost(20)}},
  {status:'PENDING',data:{total:90}},
  {status:'CONFIRMED',data:{total:50,costSnapshot:cost(null)}},
  {status:'CANCELLED',data:{total:999,costSnapshot:cost(600)}},
  {status:'EXPIRED',data:{total:999,costSnapshot:cost(0)}}
 ]);
 assert.deepEqual(summary,{orders:4,revenue:240,pricedOrders:2,unknownOrders:2,revenueWithCost:100,cost:80,grossProfit:20});
});
