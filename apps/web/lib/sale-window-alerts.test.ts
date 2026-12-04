import {test} from 'node:test';
import assert from 'node:assert/strict';
import {saleWindowAlerts} from './sale-window-alerts';
import {adminProductList} from './admin-product-list';
test('usage-window warnings include today and 30-day boundary without inventing expiry for open-ended packages',()=>{
 const variants=[{id:'old',name:'Old',saleWindow:{endDate:'2026-12-03'}},{id:'today',name:'Today',saleWindow:{endDate:'2026-12-04'}},{id:'edge',name:'30 days',saleWindow:{endDate:'2027-01-03'}},{id:'later',name:'Later',saleWindow:{endDate:'2027-01-04'}},{id:'open',name:'Open',saleWindow:{startDate:'2027-01-01'}},{id:'plain',name:'Plain'},{id:'bad',name:'Bad',saleWindow:{endDate:'2027-02-30'}}],before=structuredClone(variants),result=saleWindowAlerts(variants,'2026-12-04');
 assert.deepEqual(result.expired.map(row=>row.id),['old']);assert.deepEqual(result.ending.map(row=>row.daysLeft),[0,30]);assert.deepEqual(variants,before);
 assert.equal(saleWindowAlerts([{id:'leap',name:'Leap',saleWindow:{endDate:'2028-02-29'}}],'2028-02-28').ending[0].daysLeft,1);
});
test('deadline filters combine with publication status and match individual packages rather than hiding a whole product',()=>{
 const base={name:'Vé',slug:'ve',destination:'Hội An',type:'TICKET',status:'PUBLISHED'},items=[{...base,id:'mixed',variants:[{id:'old',name:'Old',saleWindow:{endDate:'2026-12-03'}},{id:'soon',name:'Soon',saleWindow:{endDate:'2026-12-20'}}]},{...base,id:'open',variants:[{id:'open',name:'Open'}]},{...base,id:'draft',status:'DRAFT',variants:[{id:'v',name:'V',saleWindow:{endDate:'2026-12-10'}}]}],filters={status:'ACTIVE' as const,destinationId:'',type:'',query:'',sort:'CURRENT' as const};
 assert.deepEqual(adminProductList(items,[],{...filters,deadline:'ENDING'},'2026-12-04').map(row=>row.id),['mixed','draft']);assert.deepEqual(adminProductList(items,[],{...filters,deadline:'EXPIRED'},'2026-12-04').map(row=>row.id),['mixed']);assert.deepEqual(adminProductList(items,[],{...filters,status:'DRAFT',deadline:'EXPIRED'},'2026-12-04'),[]);
});
