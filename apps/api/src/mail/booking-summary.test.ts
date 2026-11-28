import{test}from'node:test';import assert from'node:assert/strict';import{bookingMailSummary}from'./booking-summary';
const item=(code:string,variantName:string,timeSlot?:{start:string;end?:string;requiresSelection?:boolean})=>({code,snapshot:{productName:'Show fixture',variantName,date:'2027-06-01',total:100000,...(timeSlot?{timeSlot}:{})}});
test('basket mail places each selected time beside its own package and preserves Vietnam visit date',()=>{const text=bookingMailSummary([item('JM1','Eco',{start:'18:00',end:'19:00',requiresSelection:true}),item('JM2','High',{start:'20:00',requiresSelection:true})]);const lines=text.split('\n');assert.equal(lines.length,2);assert.match(lines[0],/Eco.*01\/06\/2027.*18:00 – 19:00/);assert.doesNotMatch(lines[0],/20:00/);assert.match(lines[1],/High.*01\/06\/2027.*20:00/);assert.doesNotMatch(lines[1],/18:00/);assert.doesNotMatch(text,/GMT/);});
test('mail hides the implicit single slot, omits absent times and keeps legacy explicit slots',()=>{assert.doesNotMatch(bookingMailSummary([item('JM1','Eco',{start:'20:00',requiresSelection:false})]),/20:00|Giờ sử dụng/);assert.doesNotMatch(bookingMailSummary([item('JM2','Day pass')]),/Giờ sử dụng/);assert.match(bookingMailSummary([item('JM3','Legacy',{start:'09:00'})],true),/Visit date: 01\/06\/2027.*Time: 09:00/);});

test('mixed booking mail marks cancelled packages individually and preserves their saved prices',()=>{
 const rows=[{...item('JM1','Eco'),booking_status:'CANCELLED'},{...item('JM2','High'),booking_status:'CONFIRMED'}];
 const vi=bookingMailSummary(rows).split('\n'),en=bookingMailSummary(rows,true).split('\n');
 assert.match(vi[0],/Đã hủy/);assert.doesNotMatch(vi[1],/Đã hủy/);
 assert.match(en[0],/Status: Cancelled/);assert.doesNotMatch(en[1],/Cancelled/);
 assert.match(vi[0],/100.000đ/);assert.equal(rows[0].snapshot.total,100000);
});
