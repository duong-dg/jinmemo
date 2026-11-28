import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {GiftExpiry} from './gift-expiry';
test('QR gift expiry releases once, handles mixed checkout and protects renewed, paid, offline and collected gifts',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.ADMIN_EMAIL='';process.env.ADMIN_PASSWORD='';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();
 try{await app.init();const expiry=app.get(GiftExpiry),productId=randomUUID(),now=new Date(),past=new Date(now.getTime()-60000),future=new Date(now.getTime()+60000);
  await pool.query("INSERT INTO jinmemo_settings(id,data)VALUES('gifts',$1)",[JSON.stringify({enabled:true,shippingFee:0,items:[{id:productId,stock:0,unlimitedStock:false}]})]);
  const stock=async()=>Number((await pool.query("SELECT data FROM jinmemo_settings WHERE id='gifts'")).rows[0].data.items[0].stock);
  async function fixture(options:{channel?:string;paid?:boolean;manual?:boolean;status?:string;bundle?:boolean}={}){
   const id=randomUUID(),orderId=randomUUID();await pool.query('INSERT INTO jinmemo_carts(id,code,request_id,request_hash,channel,access_hash,secret,total)VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[id,'JC'+id.replace(/-/g,'').slice(0,10).toUpperCase(),randomUUID(),'fixture',options.channel||'WEB','fixture','fixture',600000]);
   await pool.query('INSERT INTO jinmemo_orders(id,code,request_id,request_hash,access_hash,snapshot,contact,booking_status,payment_status)VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[orderId,'JM'+orderId,randomUUID(),'fixture','fixture',JSON.stringify({productId:'show',total:600000,lines:[{customerType:'ADULT',quantity:10}]}),JSON.stringify(options.manual?{paymentPreference:'CASH'}:{}),'CONFIRMED',options.paid?'PAID':'UNPAID']);
   await pool.query('INSERT INTO jinmemo_cart_orders(cart_id,order_id,position)VALUES($1,$2,0)',[id,orderId]);
   await pool.query('INSERT INTO jinmemo_gift_orders(id,code,status,data)VALUES($1,$2,$3,$4)',[id,'JM-G'+id,options.status||'PENDING',JSON.stringify({promotionCartId:id,promotionMinTickets:10,total:0,lines:[{id:productId,parentId:productId,quantity:1}]})]);
   const bundleId=options.bundle?randomUUID():undefined;if(bundleId){await pool.query('INSERT INTO jinmemo_checkout_bundles(id,code,access_hash,total,data)VALUES($1,$2,$3,$4,$5)',[bundleId,'JB'+bundleId,'fixture',600000,JSON.stringify({method:'SEPAY'})]);await pool.query('INSERT INTO jinmemo_checkout_members(kind,entity_id,bundle_id)VALUES($1,$2,$3)',['cartId',id,bundleId]);}
   async function attempt(options:{expires?:Date;provider?:string;mode?:string;status?:string;qr?:boolean}={}){await pool.query('INSERT INTO jinmemo_gateway_attempts(id,order_id,provider,mode,amount,config_version,config,expires_at,status)VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[randomUUID(),bundleId?null:orderId,options.provider||'SEPAY',options.mode||'LIVE',600000,1,JSON.stringify({...bundleId?{bundleId}:{cartId:id},qr:options.qr}),options.expires||past,options.status||'PENDING']);}
   return{id,attempt};
  }
  const expired=await fixture();await expired.attempt();assert.equal(await expiry.expireCart(expired.id,now),true);assert.equal(await stock(),1);assert.equal(await expiry.expireCart(expired.id,now),false);assert.equal(await stock(),1);
  assert.equal((await pool.query('SELECT data FROM jinmemo_gift_orders WHERE id=$1',[expired.id])).rows[0].data.cancellationKind,'QR_EXPIRED');
  const noQr=await fixture();assert.equal(await expiry.expireCart(noQr.id,now),false);
  const renewed=await fixture();await renewed.attempt();await renewed.attempt({expires:future});assert.equal(await expiry.expireCart(renewed.id,now),false);
  const card=await fixture();await card.attempt();await card.attempt({provider:'VNPAY',expires:future});assert.equal(await expiry.expireCart(card.id,now),false);
  const testMode=await fixture();await testMode.attempt({mode:'TEST'});assert.equal(await expiry.expireCart(testMode.id,now),false);
  for(const options of [{paid:true},{manual:true},{status:'COMPLETED'},{channel:'POS'}]){const row=await fixture(options);await row.attempt();assert.equal(await expiry.expireCart(row.id,now),false);}
  const mixed=await fixture({bundle:true});await mixed.attempt();assert.equal(await expiry.expireCart(mixed.id,now),true);assert.equal(await stock(),2);
  const vn=await fixture();await vn.attempt({provider:'VNPAY',qr:true});assert.equal(await expiry.expireCart(vn.id,now),true);
  const vnCard=await fixture();await vnCard.attempt({provider:'VNPAY',qr:false});assert.equal(await expiry.expireCart(vnCard.id,now),false);
  const failed=await fixture();await failed.attempt({status:'FAILED'});assert.equal(await expiry.expireCart(failed.id,now),true,'failed QR also releases the gift after its deadline');
  assert.equal(await stock(),4);await expiry.tick();assert.equal(await stock(),4,'periodic scan leaves protected orders untouched');
 }finally{await app.close();}
});
