import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Test} from '@nestjs/testing';
import {newDb} from 'pg-mem';
import {AppModule} from '../app.module';
import {productSchema} from './product.schema';

test('admin draft unit-price preview is authenticated, private and read-only for saved and unsaved products',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://preview.example.test';process.env.ADMIN_EMAIL='preview@example.test';process.env.ADMIN_PASSWORD='preview-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';
 const call=(path:string,body?:unknown,cookie='',headers:Record<string,string>={})=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json','X-JinMemo-Admin':'1',Origin:process.env.PUBLIC_BASE_URL!,...(cookie?{Cookie:cookie}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
 const product=productSchema.parse({id:'preview-original',name:'Vé kiểm tra',slug:'preview-original',destination:'Hội An',type:'TICKET',description:'Vé kiểm tra giá',status:'PUBLISHED',version:0,demo:false,onlineDiscount:{type:'PERCENT',value:10},variants:[{id:'eco',name:'ECO',prices:{ADULT:100000,CHILD:0}}]});
 const save=await call('/admin/products',product,cookie);assert.equal(save.status,201,await save.clone().text());const saved=(await save.json()).data;
 const draft=structuredClone(saved);draft.variants[0].prices.ADULT=200000;draft.onlineDiscount={type:'AMOUNT',value:10000};draft.rules=[{id:'draft-rule',productId:draft.id,variantId:'eco',customerType:'ADULT',startDate:'2099-06-01',endDate:'2099-06-01',priority:20,amount:220000}];
 const body={product:draft,variantId:'eco',date:'2099-06-01'},path='/admin/products/price-preview';
 const snapshot=async()=>({products:(await pool.query('SELECT id,data,version FROM jinmemo_products ORDER BY id')).rows,orders:(await pool.query('SELECT id FROM jinmemo_orders')).rows,audit:(await pool.query('SELECT id FROM jinmemo_audit ORDER BY id')).rows});
 const before=await snapshot();
 assert.equal((await call(path,body)).status,401);assert.equal((await call(path,body,cookie,{'X-JinMemo-Admin':''})).status,403);assert.equal((await call(path,body,cookie,{Origin:'https://foreign.example.test'})).status,403);
 const response=await call(path,body,cookie);assert.equal(response.status,201,await response.clone().text());assert.match(response.headers.get('cache-control')!,/private.*no-store/);const result=(await response.json()).data;
 assert.equal(result.lines[0].listPrice,220000);assert.equal(result.lines[0].onlinePrice,210000);assert.equal(result.lines[0].ruleId,'draft-rule');assert.equal(result.lines[1].onlinePrice,0);assert.equal('total' in result,false);assert.equal('inventory' in result,false);
 const quantityResponse=await call(path,{...body,quantities:{ADULT:2,CHILD:1}},cookie);assert.equal(quantityResponse.status,201);const quantityResult=(await quantityResponse.json()).data;assert.equal(quantityResult.total,440000);assert.equal(quantityResult.onlineTotal,420000);assert.equal(quantityResult.guestCount,3);
 assert.equal((await call(path,{...body,quantities:{ADULT:1.5}},cookie)).status,400);
 const newDraft={...draft,id:'not-saved',slug:'not-saved',version:0,status:'DRAFT',rules:[]};assert.equal((await call(path,{...body,product:newDraft},cookie)).status,201);assert.equal((await pool.query('SELECT id FROM jinmemo_products WHERE id=$1',[newDraft.id])).rows.length,0);
 for(const invalid of [{...body,date:'2099-02-30'},{...body,variantId:'missing'},{...body,slotId:'missing'},{...body,product:{...draft,variants:[{...draft.variants[0],prices:{ADULT:-1}}]}},{...body,unexpected:true}])assert.equal((await call(path,invalid,cookie)).status,400);
 assert.deepEqual(await snapshot(),before,'preview must not write products, orders or audit entries');
 const publicPrice=await(await call('/products/'+saved.slug+'/prices?date=2099-06-01&variantId=eco')).json();assert.equal(publicPrice.lines[0].unitPrice,90000,'public website keeps saved pricing');
 }finally{await app.close();}
});
