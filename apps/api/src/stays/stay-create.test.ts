import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
test('manual stay bookings use admin authorization, normal stock/prices, one mail job and scoped idempotency',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://manual-stay.example.test';process.env.ADMIN_EMAIL='manual-stay@example.test';process.env.ADMIN_PASSWORD='manual-stay-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';let cookie='';const call=(path:string,body:unknown,admin=false,origin=process.env.PUBLIC_BASE_URL!)=>fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json',Origin:origin,'X-JinMemo-Admin':'1','X-JinMemo-Stay':'1',...(admin?{Cookie:cookie}:{})},body:JSON.stringify(body)});
 cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
 const flags=await(await fetch(base+'/admin/features',{headers:{Cookie:cookie}})).json();assert.equal((await call('/admin/features',{...flags,staysEnabled:true},true)).status,201);
 const hotelId=randomUUID(),roomId=randomUUID();assert.equal((await call('/admin/stays',{id:hotelId,version:0,slug:'manual-stay',name:'Manual hotel',destination:'Hoi An',address:'12 Fixture Street',status:'PUBLISHED',rooms:[{id:roomId,name:'Double',price:500000,cost:300000,stock:1,maxGuests:2,maxAdults:2,maxChildren:0,active:true}]},true)).status,201);
 const selection={hotelId,roomId,checkIn:'2099-12-01',checkOut:'2099-12-03',rooms:1,adults:2,children:0};
 const input={...selection,requestId:randomUUID(),accessKey:randomBytes(32).toString('hex'),expectedTotal:1000000,paymentMethod:'PAY_LATER',accepted:true,contact:{name:'Guest',phone:'0901234567',email:'guest@example.test'}};
 const endpoint='/admin/stays/bookings/new';assert.equal((await call(endpoint,input)).status,401);assert.equal((await call(endpoint,input,true,'https://evil.example')).status,403);
 assert.equal((await call('/admin/stays/bookings/quote',selection)).status,401);assert.equal((await(await call('/admin/stays/bookings/quote',selection,true)).json()).total,1000000);
 assert.equal((await call(endpoint,{...input,expectedTotal:1},true)).status,409);assert.equal((await call(endpoint,{...input,paymentStatus:'PAID'},true)).status,400);
 for(const contact of [{...input.contact,phone:'12345678'},{...input.contact,email:'wrong@@gmail.com'}])assert.equal((await call(endpoint,{...input,contact},true)).status,400);
 const response=await call(endpoint,input,true);assert.equal(response.status,201,await response.clone().text());assert.equal(response.headers.get('cache-control'),'private, no-store');const created=await response.json();assert.match(created.code,/^JH/);
 assert.deepEqual(await(await call(endpoint,input,true)).json(),created);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_bookings')).rows.length,1);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,1);assert.equal((await pool.query("SELECT id FROM jinmemo_audit WHERE action='stay.booking.create'")).rows.length,1);
 const row=(await pool.query('SELECT status,data FROM jinmemo_stay_bookings WHERE id=$1',[input.requestId])).rows[0];assert.equal(row.status,'PENDING');assert.equal(row.data.paymentStatus,'UNPAID');assert.equal(row.data.total,1000000);assert.equal(row.data.costSnapshot.total,600000);
 assert.equal((await call('/stays',input)).status,409,'a public request cannot replay an admin-created identity');
 assert.equal((await call(endpoint,{...input,requestId:randomUUID()},true)).status,409,'manual booking cannot oversell the last room');
 assert.equal((await call('/admin/stays/bookings/'+input.requestId,{version:1,status:'CONFIRMED',hotelConfirmation:'HOTEL-MANUAL'},true)).status,201);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,2);
 const lookup=await(await call('/stays/lookup',{code:created.code,accessKey:input.accessKey})).json();assert.equal(lookup.data.confirmation.reference,'HOTEL-MANUAL');assert.equal(lookup.paymentStatus,'UNPAID');
 }finally{await app.close();}
});
