import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BadRequestException} from '@nestjs/common';
import {productSchema} from './product.schema';
import {previewProductPrices} from './price-preview';

const date='2027-06-01',now=Date.parse('2027-05-31T00:00:00Z');
const fixture=()=>productSchema.parse({id:'unsaved-ticket',slug:'unsaved-ticket',name:'Vé chưa lưu',destination:'Hội An',type:'TICKET',description:'Bản đang sửa',status:'DRAFT',version:0,onlineDiscount:{type:'PERCENT',value:10},variants:[{id:'eco-copy',name:'ECO mới',prices:{ADULT:600000,CHILD:0,SENIOR:400000,LOCAL_ADULT:350000},saleWindow:{startDate:'2027-01-01',endDate:'2027-12-31'}}],rules:[{id:'holiday',productId:'unsaved-ticket',variantId:'eco-copy',customerType:'ADULT',startDate:'2027-06-01',endDate:'2027-06-03',priority:20,amount:650000,weekdays:[2]}],closures:[]});

test('unsaved price preview uses draft rules and online reductions per group without mutating source or suggesting a booking total',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date},before=structuredClone(body),result=previewProductPrices(body,now);
 assert.equal(result.productId,product.id);assert.equal(result.variantId,'eco-copy');assert.equal(result.date,date);
 assert.equal('total' in result,false);assert.equal('inventory' in result,false);
 assert.deepEqual(result.lines.map(line=>[line.customerType,line.listPrice,line.onlinePrice,line.discount]),[['ADULT',650000,585000,65000],['CHILD',0,0,0],['SENIOR',400000,360000,40000],['LOCAL_ADULT',350000,315000,35000]]);
 const adult=result.lines.find(line=>line.customerType==='ADULT')!,child=result.lines.find(line=>line.customerType==='CHILD')!;
 assert.equal(adult.ruleId,'holiday');assert.deepEqual(adult.rule,{id:'holiday',startDate:'2027-06-01',endDate:'2027-06-03',priority:20,weekdays:[2]});assert.equal(child.ruleId,'base');assert.equal(child.rule,undefined);
 for(const line of result.lines){assert.equal('quantity' in line,false);assert.equal('subtotal' in line,false);}
 adult.rule!.weekdays!.push(3);adult.listPrice=1;assert.deepEqual(body,before);
});

test('preview respects inherited discount, explicit package override, no-discount override and free-price clamping',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date};
 product.variants[0].onlineDiscount={type:'NONE',value:0};assert.equal(previewProductPrices(body,now).lines[0].onlinePrice,650000);
 product.variants[0].onlineDiscount={type:'AMOUNT',value:10000};let result=previewProductPrices(body,now);assert.equal(result.lines[0].onlinePrice,640000);assert.equal(result.lines[1].onlinePrice,0);assert.equal(result.lines[1].discount,0);
 product.variants[0].onlineDiscount={type:'AMOUNT',value:1000000};result=previewProductPrices(body,now);assert.equal(result.lines[0].onlinePrice,0);assert.equal(result.lines[0].discount,650000);
 product.variants[0].onlineDiscount=undefined;product.rules=[];product.variants[0].prices.ADULT=99;assert.equal(previewProductPrices(body,now).lines[0].onlinePrice,90);
});

test('preview retains sale-window and closure checks including exact date and weekday rules',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date};
 for(const outside of ['2026-12-31','2028-01-01'])assert.throws(()=>previewProductPrices({...body,date:outside},now),BadRequestException);
 for(const boundary of ['2027-01-01','2027-12-31'])assert.ok(previewProductPrices({...body,date:boundary},now).lines.length);
 product.closures=[{productId:product.id,variantId:'eco-copy',startDate:'2027-06-01',endDate:'2027-06-30',weekdays:[2]}];
 assert.throws(()=>previewProductPrices(body,now),/khóa bán/);assert.equal(previewProductPrices({...body,date:'2027-06-02'},now).lines[0].listPrice,600000);
 product.variants.push({...structuredClone(product.variants[0]),id:'high',name:'HIGH'});assert.equal(previewProductPrices({...body,variantId:'high'},now).lines[0].listPrice,600000);
 product.closures[0].variantId=undefined;assert.throws(()=>previewProductPrices({...body,variantId:'high'},now),/khóa bán/);
});

test('preview validates current draft slots, exact Vietnam departure cutoff and phase-specific schedules',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date},cutoff=Date.parse('2027-06-01T02:00:00Z');
 product.variants[0].timeSlots=[{id:'morning',start:'09:00',end:'10:00'},{id:'afternoon',start:'15:00'}];
 assert.throws(()=>previewProductPrices(body,cutoff-1),/khung giờ/);assert.throws(()=>previewProductPrices({...body,slotId:'wrong'},cutoff-1),BadRequestException);
 assert.equal(previewProductPrices({...body,slotId:'morning'},cutoff-1).timeSlot?.start,'09:00');assert.throws(()=>previewProductPrices({...body,slotId:'morning'},cutoff),/quá giờ/);assert.equal(previewProductPrices({...body,slotId:'afternoon'},cutoff).timeSlot?.start,'15:00');
 product.variants[0].schedulePeriods=[{id:'new-summer',startDate:'2027-06-01',endDate:'2027-06-30',priority:30,reopenWeeklyClosures:false,timeSlots:[{id:'show-one',start:'19:00',end:'20:00'},{id:'show-two',start:'20:30',end:'21:30'}]}];
 assert.throws(()=>previewProductPrices({...body,slotId:'morning'},cutoff-1),/khung giờ/);assert.equal(previewProductPrices({...body,slotId:'show-two'},cutoff-1).timeSlot?.end,'21:30');
});

test('preview validates complete draft data and rejects conflicts, missing package, invalid dates or unsupported fields',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date};
 for(const invalid of [{...body,variantId:'missing'},{...body,date:'2027-02-30'},{...body,date:'2027-6-1'},{...body,unexpected:true},{...body,product:{...product,version:-1}},{...body,product:{...product,variants:[{...product.variants[0],prices:{ADULT:0.5}}]}}])assert.throws(()=>previewProductPrices(invalid,now),BadRequestException);
 product.rules.push({...product.rules[0],id:'conflict'});assert.throws(()=>previewProductPrices(body,now),BadRequestException);
});

test('unit-price preview deliberately bypasses tour guest minimum, maximum and adult-accompaniment requirements',()=>{
 const product=fixture();product.type='TOUR';product.tourInfo={minGuests:10,maxGuests:20};product.rules=[];product.variants[0].prices={CHILD:0};
 const result=previewProductPrices({product,variantId:'eco-copy',date},now);assert.deepEqual(result.lines.map(line=>[line.customerType,line.listPrice,line.onlinePrice]),[['CHILD',0,0]]);assert.equal('total' in result,false);
});

test('a real rule named base only appears as metadata when it applies to that exact group and date',()=>{
 const product=fixture();product.rules[0].id='base';
 const result=previewProductPrices({product,variantId:'eco-copy',date},now),adult=result.lines.find(line=>line.customerType==='ADULT')!;
 assert.equal(adult.listPrice,650000);assert.equal(adult.ruleId,'base');assert.equal(adult.rule?.id,'base');
 for(const line of result.lines.filter(line=>line.customerType!=='ADULT')){assert.equal(line.ruleId,'base');assert.equal(line.rule,undefined,'other guest groups use the base price, not the adult rule');}
 const outsideWeekday=previewProductPrices({product,variantId:'eco-copy',date:'2027-06-02'},now).lines.find(line=>line.customerType==='ADULT')!;
 assert.equal(outsideWeekday.listPrice,600000);assert.equal(outsideWeekday.ruleId,'base');assert.equal(outsideWeekday.rule,undefined);
 const outsideDates=previewProductPrices({product,variantId:'eco-copy',date:'2027-06-08'},now).lines.find(line=>line.customerType==='ADULT')!;
 assert.equal(outsideDates.listPrice,600000);assert.equal(outsideDates.rule,undefined);
});
test('quantity preview computes totals from real guests, keeps unit mode intact and does not mutate input',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date,quantities:{ADULT:2,CHILD:1,SENIOR:1}},before=structuredClone(body),result=previewProductPrices(body,now);
 assert.equal(result.total,1700000);assert.equal(result.onlineTotal,1530000);assert.equal(result.discountTotal,170000);assert.equal(result.guestCount,4);
 assert.equal(result.lines[0].quantity,2);assert.equal(result.lines[0].listSubtotal,1300000);assert.equal(result.lines[0].onlineSubtotal,1170000);assert.equal(result.lines[1].onlineSubtotal,0);assert.equal(result.lines.some(line=>line.customerType==='LOCAL_ADULT'),false);assert.deepEqual(body,before);
 const unit=previewProductPrices({product,variantId:'eco-copy',date},now);assert.equal('total' in unit,false);assert.equal('quantity' in unit.lines[0],false);
});

test('quantity preview enforces group, count and tour rules before presenting a booking total',()=>{
 const product=fixture(),body={product,variantId:'eco-copy',date};
 for(const quantities of [{},{ADULT:0},{ADULT:-1},{ADULT:1.5},{ADULT:51},{ADULT:50,CHILD:50,SENIOR:50,LOCAL_ADULT:1},{UNKNOWN:1},{LOCAL_CHILD:1}])assert.throws(()=>previewProductPrices({...body,quantities},now),BadRequestException);
 product.tourInfo={minGuests:2,maxGuests:4};
 assert.throws(()=>previewProductPrices({...body,quantities:{ADULT:1}},now),/ít nhất 2/);assert.throws(()=>previewProductPrices({...body,quantities:{ADULT:5}},now),/tối đa 4/);assert.throws(()=>previewProductPrices({...body,quantities:{CHILD:2}},now),/người lớn đi cùng/);
 const valid=previewProductPrices({...body,quantities:{ADULT:1,CHILD:1}},now);assert.equal(valid.guestCount,2);assert.equal(valid.onlineTotal,585000);
 assert.ok(previewProductPrices(body,now).lines.length,'unit inspection still bypasses guest-count constraints');
});
