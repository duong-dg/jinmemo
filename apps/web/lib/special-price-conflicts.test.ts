import {test} from 'node:test';
import assert from 'node:assert/strict';
import {specialPriceConflicts} from './special-price-conflicts';
import type {SpecialPriceSchedule} from './special-price-copy';
const schedule=(patch:Partial<SpecialPriceSchedule>={}):SpecialPriceSchedule=>({id:'schedule',variantId:'eco',startDate:'2027-01-01',endDate:'2027-12-31',priority:10,entries:[{id:'adult',productId:'ticket',variantId:'eco',customerType:'ADULT',startDate:'2027-01-01',endDate:'2027-12-31',priority:10,amount:600000}],...patch});
test('price warnings identify matching package, group, date range, weekday and priority without changing drafts',()=>{
 const a=schedule({weekdays:[6,7]}),b=schedule({id:'other',startDate:'2027-06-01',endDate:'2027-06-30',weekdays:[7,1]}),before=JSON.stringify([a,b]);
 assert.deepEqual(specialPriceConflicts([a,b]).conflicts,[{first:0,second:1,variantId:'eco',groups:['ADULT'],priority:10,startDate:'2027-06-01',endDate:'2027-06-30',weekdays:[7]}]);assert.equal(JSON.stringify([a,b]),before);
 for(const patch of [{variantId:'high'},{priority:20},{startDate:'2028-01-01',endDate:'2028-12-31'},{weekdays:[1]},{entries:[]}])assert.equal(specialPriceConflicts([a,schedule(patch)]).conflicts.length,0);
 const child=schedule({entries:a.entries.map(row=>({...row,customerType:'CHILD'}))});assert.equal(specialPriceConflicts([a,child]).conflicts.length,0);
});
test('warnings include equal-price overlaps, legacy all weekdays and bound output for large conflicts',()=>{
 const a=schedule();assert.equal(specialPriceConflicts([a,schedule()]).conflicts.length,1);
 const results=specialPriceConflicts(Array.from({length:10},(_,index)=>schedule({id:String(index)})));assert.equal(results.conflicts.length,20);assert.equal(results.truncated,true);assert.equal(specialPriceConflicts([a,schedule()]).truncated,false);
 assert.equal(specialPriceConflicts([a,schedule({startDate:'2027-12-31',endDate:'2028-01-01'})]).conflicts.length,1);
});
