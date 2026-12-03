import {test} from 'node:test';
import assert from 'node:assert/strict';
import {draftQuoteText,draftQuoteHtml,type DraftQuote} from './draft-quote';
const quote=():DraftQuote=>({productName:'Ký Ức Hội An',variantName:'ECO',date:'2027-06-01',timeSlot:{start:'19:00',end:'20:00'},total:1200000,onlineTotal:1080000,discountTotal:120000,guestCount:3,lines:[{customerType:'ADULT',quantity:2,listPrice:600000,onlinePrice:540000},{customerType:'CHILD',quantity:1,listPrice:0,onlinePrice:0}]});
test('shareable quote reflects real quantities, free guests and online reduction without claiming a confirmed booking',()=>{
 const source=quote(),before=structuredClone(source),text=draftQuoteText(source,new Date('2026-12-02T17:30:00Z'));
 for(const value of ['JinMemo','ECO','01/06/2027','19:00–20:00','Người lớn: 2 × 540.000đ = 1.080.000đ','Trẻ em: 1 × 0đ = 0đ','Số khách: 3','Tổng niêm yết: 1.200.000đ','Ưu đãi online: −120.000đ','Tổng online: 1.080.000đ','chưa tạo đơn hoặc giữ chỗ'])assert.ok(text.includes(value),value);
 assert.match(text,/3\/12\/2026/);assert.deepEqual(source,before);
});
test('quote printing escapes product names and guest labels and includes no executable customer content',()=>{
 const source=quote();source.productName='<img src=x onerror="alert(1)">';source.variantName='</title><script>alert(2)</script>';source.lines[0].customerType='<svg onload="alert(3)">';const html=draftQuoteHtml(source);
 assert.doesNotMatch(html,/<img|<script|<svg|javascript:/i);assert.match(html,/&lt;img/);assert.match(html,/&lt;script&gt;/);assert.match(html,/Báo giá tham khảo/);assert.match(html,/1\.080\.000đ/);
});
test('quote export rejects unit inspection, mismatched totals, invalid quantities and incomplete responses',()=>{
 const source=quote();
 for(const invalid of [{...source,total:undefined},{...source,total:1},{...source,onlineTotal:1},{...source,discountTotal:1},{...source,guestCount:1},{...source,lines:[]},{...source,lines:source.lines.map(line=>({...line,quantity:undefined}))},{...source,lines:[{...source.lines[0],quantity:1.5}]},{...source,lines:[{...source.lines[0],onlinePrice:700000}]}]){assert.throws(()=>draftQuoteText(invalid));assert.throws(()=>draftQuoteHtml(invalid));}
});
