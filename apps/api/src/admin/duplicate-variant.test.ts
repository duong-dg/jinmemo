import {test} from 'node:test';
import assert from 'node:assert/strict';
import {duplicateVariant} from '../../../web/lib/duplicate-variant';
import {productSchema} from './product.schema';

const fixture=()=>productSchema.parse({id:'ticket',name:'Vé gốc',slug:'ve-goc',destination:'Hội An',type:'TICKET',description:'Mô tả',status:'PUBLISHED',version:8,variants:[
 {id:'eco',name:'Eco',displayOrder:2,prices:{ADULT:600000,CHILD:0},conditions:{CHILD:'Dưới 1m'},saleWindow:{startDate:'2027-01-01',endDate:'2027-12-31'},onlineDiscount:{type:'PERCENT',value:10},timeSlots:[{id:'early',start:'19:00',end:'20:00'}],schedulePeriods:[{id:'summer',startDate:'2027-06-01',endDate:'2027-08-31',weekdays:[6,7],timeSlots:[{id:'late',start:'20:30',end:'21:30'}]}]},
 {id:'high',name:'High',prices:{ADULT:800000}}
 ],rules:[{id:'eco-rule',productId:'ticket',variantId:'eco',customerType:'ADULT',startDate:'2027-01-01',endDate:'2027-01-31',amount:650000,priority:20,weekdays:[6,7]},{id:'high-rule',productId:'ticket',variantId:'high',customerType:'ADULT',startDate:'2027-01-01',endDate:'2027-01-31',amount:850000,priority:10}],closures:[{productId:'ticket',variantId:'eco',startDate:'2027-01-01',endDate:'2027-12-31',weekdays:[2],reason:'Nghỉ thứ Ba'},{productId:'ticket',startDate:'2027-02-01',endDate:'2027-02-02',reason:'Nghỉ chung'}],english:{name:'Tickets',description:'Description',seoTitle:'Tickets',seoDescription:'Description',status:'PUBLISHED',variants:[{id:'eco',name:'Economy',conditions:{CHILD:'Under 1m'}},{id:'high',name:'High'}]}});

test('duplicate package produces a valid independent draft within the same product with remapped schedules and translations',()=>{
 const source=fixture(),original=structuredClone(source);let sequence=0;
 const result=duplicateVariant(source,'eco',()=>`copy-${++sequence}`),copy=result.product,variant=copy.variants[1];
 assert.equal(productSchema.safeParse(copy).success,true);
 assert.equal(copy.id,source.id);assert.equal(copy.slug,source.slug);assert.equal(copy.version,8);assert.equal(copy.status,'PUBLISHED');
 assert.deepEqual(copy.variants.map(row=>row.id),['eco',result.variantId,'high']);assert.equal(variant.name,'Eco (bản sao)');assert.deepEqual(variant.prices,{ADULT:600000,CHILD:0});assert.deepEqual(variant.saleWindow,source.variants[0].saleWindow);assert.deepEqual(variant.onlineDiscount,source.variants[0].onlineDiscount);
 assert.notEqual(variant.timeSlots[0].id,source.variants[0].timeSlots[0].id);assert.equal(variant.timeSlots[0].start,'19:00');assert.notEqual(variant.schedulePeriods[0].id,source.variants[0].schedulePeriods[0].id);assert.notEqual(variant.schedulePeriods[0].timeSlots[0].id,source.variants[0].schedulePeriods[0].timeSlots[0].id);assert.equal(variant.schedulePeriods[0].timeSlots[0].start,'20:30');
 assert.equal(copy.rules.length,3);assert.equal(copy.rules[2].variantId,variant.id);assert.equal(copy.rules[2].productId,'ticket');assert.equal(copy.rules[2].amount,650000);assert.notEqual(copy.rules[2].id,source.rules[0].id);assert.equal(copy.closures.length,3);assert.equal(copy.closures[2].variantId,variant.id);assert.equal(copy.closures.filter(row=>!row.variantId).length,1);
 assert.equal(copy.english!.status,'PUBLISHED');assert.equal(copy.english!.variants[1].id,variant.id);assert.equal(copy.english!.variants[1].name,'Economy (copy)');assert.equal(copy.english!.variants[1].conditions!.CHILD,'Under 1m');assert.equal(copy.english!.variants[0].name,'Economy');
 variant.prices.ADULT=1;variant.conditions!.CHILD='Changed';variant.schedulePeriods[0].weekdays!.push(1);copy.rules[2].amount=1;copy.english!.variants[1].conditions!.CHILD='Changed';
 assert.deepEqual(source,original);assert.equal(copy.variants[0].prices.ADULT,600000);assert.equal(copy.english!.variants[0].conditions!.CHILD,'Under 1m');
});

test('package copies get unique bounded names, do not invent translations and respect product limits',()=>{
 const source=fixture();let sequence=0;
 const first=duplicateVariant(source,'eco',()=>`one-${++sequence}`),second=duplicateVariant(first.product,'eco',()=>`two-${++sequence}`);
 assert.equal(second.name,'Eco (bản sao 2)');assert.equal(second.product.english!.variants[1].name,'Economy (copy 2)');
 const plain={...source,english:undefined,variants:source.variants.map((variant,index)=>({...variant,name:index===0?'A'.repeat(100):variant.name}))};
 const long=duplicateVariant(plain,'eco');assert.ok(long.name.length<=100);assert.equal(long.product.english,undefined);assert.equal(productSchema.safeParse(long.product).success,true);
 assert.throws(()=>duplicateVariant(source,'missing'),/Không tìm thấy/);
 assert.throws(()=>duplicateVariant({...source,variants:Array.from({length:30},(_,index)=>({...source.variants[0],id:index?'v'+index:'eco'}))},'eco'),/30 gói/);
 assert.throws(()=>duplicateVariant({...source,rules:Array.from({length:1000},(_,index)=>({...source.rules[0],id:'r'+index}))},'eco'),/1000/);
 assert.throws(()=>duplicateVariant({...source,closures:Array.from({length:500},()=>source.closures[0])},'eco'),/500/);
});
