import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stayCount,stayDateRange,stayGuestHint,stayContactError,stayRateFormError,stayPropertyFormError,stayVoucherFormError} from './stay-forms';
import {newStayProperty,newStayRoom,type StayVoucher} from './stays';

test('stay dates respect real calendar days, minimum/maximum nights and changed check-in',()=>{
 assert.deepEqual(stayDateRange('2028-02-28','2028-02-29',{minNights:3,maxNights:5},'2028-02-20'),{checkIn:'2028-02-28',checkOut:'2028-03-02'});
 assert.deepEqual(stayDateRange('2028-02-28','2028-04-01',{minNights:3,maxNights:5},'2028-02-20'),{checkIn:'2028-02-28',checkOut:'2028-03-04'});
 assert.deepEqual(stayDateRange('2027-02-29','not-a-date',{},'2027-02-20'),{checkIn:'2027-02-20',checkOut:'2027-02-21'});
 assert.deepEqual(stayDateRange('2027-01-01','2027-02-23',{},'2027-02-20'),{checkIn:'2027-02-20',checkOut:'2027-02-23'});
 for(const [value,expected] of [['',1],['2.9',2],['0',1],['999',20],['NaN',1],['Infinity',1]] as const)assert.equal(stayCount(value,1,20),expected);
 assert.match(stayGuestHint({maxGuests:3,maxAdults:2,maxChildren:1},1,3,1),/2 phòng/);
 assert.match(stayGuestHint({maxGuests:2,maxAdults:2,maxChildren:0},1,1,1,true),/does not accommodate children/);
 assert.equal(stayGuestHint({maxGuests:3,maxAdults:2,maxChildren:1},2,3,1),'');
 for(const phone of ['--------','1234567','1234567890123456','090123456a'])assert.ok(stayContactError({name:'Test guest',phone}));
 assert.equal(stayContactError({name:'Test guest',phone:'+84 (901) 234-567'},true),'');
 assert.ok(stayContactError({name:'  ',phone:'0901234567'}));
});
test('hotel admin forms reject hidden-tab errors and invalid bulk rates without losing zero stock/price',()=>{
 const draft={from:'2027-01-01',to:'2027-01-05',price:'',stock:'0',closed:'',discount:'',discountValue:'',priority:10};
 assert.equal(stayRateFormError(draft,1),'');assert.equal(stayRateFormError({...draft,stock:'',price:'0'},1),'');
 for(const invalid of [{stock:'-1'},{price:'1.5'},{discount:'PERCENT',discountValue:'101'},{discount:'PERCENT',discountValue:''},{priority:1.5},{from:'2027-02-30'},{to:'2026-12-31'}])assert.ok(stayRateFormError({...draft,...invalid},1));
 assert.ok(stayRateFormError(draft,0));
 assert.equal(stayRateFormError({...draft,stock:'',costMode:'SET',cost:'0'},1),'');
 assert.equal(stayRateFormError({...draft,stock:'',costMode:'UNKNOWN'},1),'');
 assert.ok(stayRateFormError({...draft,costMode:'SET',cost:''},1));assert.ok(stayRateFormError({...draft,costMode:'SET',cost:'-1'},1));
 const property={...newStayProperty(),name:'Fixture hotel',slug:'fixture-hotel',destination:'Hoi An',address:'12 Fixture Street',rooms:[{...newStayRoom(),name:'Deluxe'}]};
 assert.equal(stayPropertyFormError(property),null);
 assert.equal(stayPropertyFormError({...property,checkInTime:''})?.tab,'general');
 assert.equal(stayPropertyFormError({...property,status:'PUBLISHED',rooms:[]})?.tab,'rooms');
 property.rooms[0].maxChildren=3;assert.equal(stayPropertyFormError(property)?.tab,'rooms');assert.equal(stayPropertyFormError(property)?.roomId,property.rooms[0].id);
 property.rooms[0].maxChildren=0;property.minNights=4;property.maxNights=2;assert.equal(stayPropertyFormError(property)?.tab,'general');
 const voucher={validFrom:'2027-01-01',validTo:'2027-02-01',checkInFrom:'2027-03-02',checkInTo:'2027-03-01',type:'PERCENT',value:10,minNights:1,minSubtotal:0,maxDiscount:null,maxUses:null} as StayVoucher;
 assert.ok(stayVoucherFormError(voucher));assert.equal(stayVoucherFormError({...voucher,checkInTo:'2027-03-03'}),'');
});
