import {test} from 'node:test';
import assert from 'node:assert/strict';
import {staysCsv,type StayCsvRow} from './stays-csv';

test('hotel CSV whitelists customer data, escapes formulas and keeps phone zeros, Vietnamese and numeric losses',()=>{
 const base:StayCsvRow={code:'JH0123456789',created_at:'2026-11-01T17:00:00Z',check_in:'2099-06-01',check_out:'2099-06-03',rooms:2,status:'CONFIRMED',data:{hotelName:'Khách sạn Hội An',hotelConfirmation:'CONFIRM-123',roomName:'Phòng, "Đôi"',nights:[{},{}],adults:3,children:1,total:600000,paymentStatus:'PAID',paidAmount:600000,contact:{name:'  =HYPERLINK("https://invalid.test")',phone:'0901234567',email:'guest@example.test',note:'Dòng 1\nDòng 2'},costSnapshot:{version:1,nights:[],total:700000}}};
 const row={...base,secret:'PRIVATE-KEY',access_hash:'PRIVATE-HASH',data:{...base.data,operatorNote:'PRIVATE-NOTE'}};
 const csv=staysCsv([row]);assert.ok(csv.startsWith('\uFEFF'));assert.match(csv,/2026-11-02 00:00:00/);assert.ok(csv.includes('Khách sạn Hội An'));assert.ok(csv.includes('Phòng, ""Đôi""'));assert.ok(csv.includes("'  =HYPERLINK"));assert.ok(csv.includes("'0901234567"));assert.ok(csv.includes('Dòng 1\nDòng 2'));assert.doesNotMatch(csv,/700000|PRIVATE-|costSnapshot|Giá vốn|Lãi gộp/);
 assert.ok(csv.includes('CONFIRM-123'));assert.ok(!staysCsv([{...row,status:'PENDING'}]).includes('CONFIRM-123'));
 const finance=staysCsv([row],true);assert.ok(finance.includes('"700000","-100000"'),'loss must be a numeric value that Excel can sum');assert.ok(!finance.includes("'-100000"));assert.doesNotMatch(finance,/PRIVATE-/);
 const zero=staysCsv([{...base,data:{...base.data,costSnapshot:{version:1,nights:[],total:0}}}],true);assert.ok(zero.includes('"0","600000","Đã có giá vốn"'));
 const unknown=staysCsv([{...base,data:{...base.data,costSnapshot:undefined}}],true);assert.ok(unknown.includes('"","","Chưa đủ giá vốn"'));
 const cancelled=staysCsv([{...base,status:'CANCELLED'}],true);assert.ok(cancelled.includes('"700000","","Đã có giá vốn; không tính lãi đơn hủy/hết hạn"'));
 for(const malicious of ['+1+1','-1+1','@SUM(1,2)','\t=1+1']){const exported=staysCsv([{...base,data:{...base.data,contact:{name:malicious}}}]);assert.ok(exported.includes("'"+malicious));}
 assert.equal(staysCsv([]).split('\r\n').length,2,'zero results still produce a valid header');
});
