import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adminProductList} from './admin-product-list';
import type {DestinationNode} from './destinations';
const nodes:DestinationNode[]=[{id:'ha',name:'Hội An',slug:'hoi-an',parentId:null,sortOrder:0},{id:'ct',name:'Cẩm Thanh',slug:'cam-thanh',parentId:'ha',sortOrder:0},{id:'dn',name:'Đà Nẵng',slug:'da-nang',parentId:null,sortOrder:1}];
const items=[{id:'a',name:'Tour nấu ăn',slug:'tour-nau-an',destination:'Cẩm Thanh',destinationId:'ct',type:'TOUR',status:'PUBLISHED',displayOrder:3},{id:'b',name:'Bà Nà',slug:'ba-na',destination:'Đà Nẵng',destinationId:'dn',type:'TICKET',status:'DRAFT',displayOrder:0},{id:'c',name:'Ký Ức',slug:'ky-uc',destination:'Hội An',type:'TICKET',status:'ARCHIVED'},{id:'d',name:'Chèo thuyền',slug:'cheo-thuyen',destination:'Hội An',type:'TOUR',status:'DRAFT'}];
const filters={status:'ACTIVE' as const,destinationId:'',type:'',query:'',sort:'CURRENT' as const};
test('catalog filters include destination descendants, exact legacy names and intersect status/type/search',()=>{
 const before=JSON.stringify({items,nodes});assert.deepEqual(adminProductList(items,nodes,filters).map(row=>row.id),['a','b','d']);
 assert.deepEqual(adminProductList(items,nodes,{...filters,destinationId:'ha'}).map(row=>row.id),['a','d']);assert.deepEqual(adminProductList(items,nodes,{...filters,destinationId:'ct'}).map(row=>row.id),['a']);
 assert.deepEqual(adminProductList(items,nodes,{...filters,query:'hoi an nau'}).map(row=>row.id),['a']);assert.deepEqual(adminProductList(items,nodes,{...filters,query:'DA NANG'}).map(row=>row.id),['b']);
 assert.deepEqual(adminProductList(items,nodes,{...filters,status:'ARCHIVED',destinationId:'ha'}).map(row=>row.id),['c']);assert.equal(adminProductList(items,nodes,{...filters,status:'PUBLISHED',type:'TICKET'}).length,0);assert.equal(JSON.stringify({items,nodes}),before);
});
test('catalog sorts are stable, keep zero display order and do not mutate the original',()=>{
 assert.deepEqual(adminProductList(items,nodes,{...filters,sort:'DISPLAY'}).map(row=>row.id),['b','a','d']);assert.deepEqual(adminProductList(items,nodes,{...filters,sort:'NAME'}).map(row=>row.id),['b','d','a']);
 assert.deepEqual(adminProductList(items,nodes,{...filters,query:'không có'}),[]);assert.equal(items[0].id,'a');
});
