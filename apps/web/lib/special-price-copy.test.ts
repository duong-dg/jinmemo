import {test} from 'node:test';
import assert from 'node:assert/strict';
import {copySpecialPriceSchedule,nextPriceYearDate,specialPriceScheduleConflicts,type SpecialPriceSchedule} from './special-price-copy';

const source:SpecialPriceSchedule={id:'source',variantId:'eco',startDate:'2026-12-01',endDate:'2026-12-31',priority:20,weekdays:[1,3,5],entries:[
 {id:'adult',productId:'ticket',variantId:'eco',customerType:'ADULT',startDate:'2026-01-01',endDate:'2026-01-02',priority:1,weekdays:[7],amount:600000},
 {id:'child',productId:'ticket',variantId:'eco',customerType:'CHILD',startDate:'2026-12-01',endDate:'2026-12-31',priority:20,amount:250000},
 {id:'senior',productId:'ticket',variantId:'eco',customerType:'SENIOR',startDate:'2026-12-01',endDate:'2026-12-31',priority:20,amount:400000}
]};
test('copy special prices preserves amounts, remaps every rule and skips unsupported groups without changing the source',()=>{
 const before=JSON.stringify(source);let sequence=0;
 const {schedule,skipped}=copySpecialPriceSchedule(source,{id:'high',name:'HIGH',prices:{ADULT:800000,CHILD:0}},'target-ticket','2027-01-01','2027-01-10',30,()=>`copy-${++sequence}`);
 assert.equal(schedule.id,'copy-1');assert.deepEqual(schedule.entries.map(row=>row.amount),[600000,250000]);assert.deepEqual(skipped.map(row=>row.customerType),['SENIOR']);
 assert.equal(new Set([schedule.id,...schedule.entries.map(row=>row.id)]).size,3);
 for(const row of schedule.entries){assert.equal(row.productId,'target-ticket');assert.equal(row.variantId,'high');assert.equal(row.priority,30);assert.equal(row.startDate,'2027-01-01');assert.equal(row.endDate,'2027-01-10');assert.deepEqual(row.weekdays,[1,3,5]);}
 schedule.weekdays!.push(2);schedule.entries[0].weekdays!.push(4);schedule.entries[0].amount=1;
 assert.equal(JSON.stringify(source),before);assert.deepEqual(schedule.entries[1].weekdays,[1,3,5]);
});
test('copy price date suggestions clamp leap day and reject invalid ranges, priorities and missing groups',()=>{
 assert.equal(nextPriceYearDate('2028-02-29'),'2029-02-28');assert.equal(nextPriceYearDate('2026-12-31'),'2027-12-31');assert.equal(nextPriceYearDate('invalid'),'invalid');
 const target={id:'high',name:'HIGH',prices:{ADULT:800000}};
 for(const [from,to] of [['2027-02-30','2027-03-01'],['2027-01-02','2027-01-01'],['','2027-01-01']])assert.throws(()=>copySpecialPriceSchedule(source,target,'ticket',from,to,20));
 for(const priority of [-1,1.5,10001,NaN])assert.throws(()=>copySpecialPriceSchedule(source,target,'ticket','2027-01-01','2027-01-02',priority));
 assert.throws(()=>copySpecialPriceSchedule(source,{id:'empty',name:'Empty',prices:{}},'ticket','2027-01-01','2027-01-02',20));
});
test('copy conflicts require a real shared date, guest group, package and equal priority',()=>{
 const existing={...source,startDate:'2026-12-07',endDate:'2026-12-13',weekdays:[1]},candidate={...existing};
 assert.equal(specialPriceScheduleConflicts(candidate,[existing]),true);
 assert.equal(specialPriceScheduleConflicts({...candidate,priority:21},[existing]),false);
 assert.equal(specialPriceScheduleConflicts({...candidate,variantId:'high'},[existing]),false);
 assert.equal(specialPriceScheduleConflicts({...candidate,weekdays:[2]},[existing]),false);
 assert.equal(specialPriceScheduleConflicts({...candidate,startDate:'2026-12-08',endDate:'2026-12-13'},[existing]),false,'the overlap has no Monday');
 assert.equal(specialPriceScheduleConflicts({...candidate,startDate:'2027-01-01',endDate:'2027-01-31'},[existing]),false);
 assert.equal(specialPriceScheduleConflicts({...candidate,entries:[]},[existing]),false);
 assert.equal(specialPriceScheduleConflicts({...candidate,weekdays:undefined},[existing]),true);
});
