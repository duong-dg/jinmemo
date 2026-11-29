import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {stayActivityRow,stayBookingActions} from './stay-activity';

test('stay audit distinguishes changes and never exposes raw system actors',()=>{
 assert.deepEqual(stayBookingActions('CONFIRMED',true,true,true),['stay.booking.status.CONFIRMED','stay.booking.arrival.update','stay.booking.note.update']);
 assert.deepEqual(stayBookingActions('CONFIRMED',false,false,false),[]);
 const row={id:'event',action:'stay.pay',admin_id:'private-actor-token',created_at:'2099-01-01'};
 assert.equal(stayActivityRow(row).actor,'Hệ thống / tài khoản cũ');
 assert.equal(stayActivityRow({...row,admin_id:'gateway:SEPAY'}).actor,'Cổng thanh toán SEPAY');
 assert.equal(stayActivityRow({...row,email:'staff@example.test'}).actor,'staff@example.test');
 assert.doesNotMatch(JSON.stringify(stayActivityRow(row)),/private-actor-token|admin_id/);
});

test('stay activity is admin-only, paginated, isolated to one booking and read-only',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://stay-activity.example.test';process.env.ADMIN_EMAIL='activity@example.test';process.env.ADMIN_PASSWORD='activity-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{
  await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';let cookie='';
  const call=(path:string,body?:unknown,admin=false)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:process.env.PUBLIC_BASE_URL!,'X-JinMemo-Admin':'1','X-JinMemo-Stay':'1',...(admin?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
  const flags=await(await call('/admin/features',undefined,true)).json();assert.equal((await call('/admin/features',{...flags,staysEnabled:true},true)).status,201);
  const hotelId=randomUUID(),roomId=randomUUID(),id=randomUUID();assert.equal((await call('/admin/stays',{id:hotelId,version:0,slug:'activity-test',name:'Activity hotel',destination:'Hoi An',address:'12 Fixture Street',status:'PUBLISHED',rooms:[{id:roomId,name:'Double',price:500000,cost:300000,stock:5,maxGuests:2,maxAdults:2,maxChildren:0,active:true}]},true)).status,201);
  const created=await(await call('/stays',{hotelId,roomId,checkIn:'2099-12-01',checkOut:'2099-12-03',rooms:1,adults:2,children:0,requestId:id,accessKey:randomBytes(32).toString('hex'),expectedTotal:1000000,paymentMethod:'PAY_LATER',accepted:true,contact:{name:'Guest',phone:'0901234567',email:'private-guest@example.test',note:'PRIVATE GUEST NOTE'}})).json();assert.ok(created.code);
  const endpoint='/admin/stays/bookings/'+id,activity=endpoint+'/activity';
  const unauthorized=await call(activity);assert.equal(unauthorized.status,401);assert.equal(unauthorized.headers.get('cache-control'),'private, no-store');
  for(const suffix of ['?page=0','?page=1.5','?page=100001','?other=1'])assert.equal((await call(activity+suffix,undefined,true)).status,400);
  assert.equal((await call('/admin/stays/bookings/bad-id/activity',undefined,true)).status,400);
  assert.equal((await call('/admin/stays/bookings/'+randomUUID()+'/activity',undefined,true)).status,404);
  const get=async(page=1)=>{const response=await call(activity+'?page='+page,undefined,true);assert.equal(response.status,200,await response.clone().text());assert.equal(response.headers.get('cache-control'),'private, no-store');return response.json();};
  assert.equal((await get()).total,0);
  const confirm={version:1,status:'CONFIRMED',hotelConfirmation:'HOTEL-PRIVATE-REF',guestInstructions:'PRIVATE ARRIVAL',operatorNote:'PRIVATE OPERATOR NOTE'};
  assert.equal((await call(endpoint,confirm,true)).status,201);
  let history=await get();assert.equal(history.total,3);assert.ok(history.data.every((r:any)=>r.actor==='activity@example.test'));assert.deepEqual(new Set(history.data.map((r:any)=>r.label)),new Set(['Xác nhận phòng','Cập nhật mã / hướng dẫn nhận phòng','Cập nhật ghi chú nội bộ']));
  assert.equal((await call(endpoint,{...confirm,version:2},true)).status,201);assert.equal((await get()).total,3,'no-op writes do not create audit noise');
  assert.equal((await call(endpoint,{...confirm,version:1},true)).status,409);assert.equal((await get()).total,3,'stale writes do not create audit records');
  const collection={expectedTotal:1000000,method:'CASH',requestId:randomUUID(),verified:true};assert.equal((await call(endpoint+'/collect',collection,true)).status,201);assert.equal((await call(endpoint+'/collect',collection,true)).status,201);assert.equal((await get()).total,4,'repeated cash receipt is idempotent');
  assert.equal((await call(endpoint,{version:3,status:'CHECKED_IN'},true)).status,201);assert.equal((await call(endpoint,{version:4,status:'COMPLETED'},true)).status,201);
  assert.equal((await call(endpoint,{version:5,status:'CANCELLED'},true)).status,409);
  const resend={requestId:randomUUID()};assert.equal((await call(endpoint+'/email',resend,true)).status,201);assert.equal((await get()).total,7);
  for(let i=0;i<25;i++)await pool.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),'legacy-admin','stay.booking.update',id]);
  await pool.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id,created_at)VALUES($1,$2,$3,$4,$5)',[randomUUID(),'gateway:SEPAY','stay.pay',id,new Date('2099-12-01')]);
  await pool.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id,created_at)VALUES($1,$2,$3,$4,$5)',[randomUUID(),'PRIVATE ACTOR TOKEN','stay.pay',id,new Date('2099-12-02')]);
  for(const [action,target] of [['backup.download',id],['stay.pay',randomUUID()]])await pool.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),'PRIVATE OTHER ACTOR',action,target]);
  const before=(await pool.query('SELECT status,version,data FROM jinmemo_stay_bookings WHERE id=$1',[id])).rows[0],mailCount=Number((await pool.query('SELECT COUNT(*) AS total FROM jinmemo_stay_mail')).rows[0].total);
  history=await get();assert.equal(history.total,34);assert.equal(history.data.length,20);assert.equal(history.code,created.code);assert.equal(history.data[0].actor,'Hệ thống / tài khoản cũ');assert.equal(history.data[1].actor,'Cổng thanh toán SEPAY');
  const older=await get(999);assert.equal(older.page,2);assert.equal(older.data.length,14);assert.ok(older.data.every((row:any)=>!history.data.some((first:any)=>first.id===row.id)));
  const all=JSON.stringify([history,older]);assert.doesNotMatch(all,/PRIVATE|HOTEL-PRIVATE|private-guest|costSnapshot|paymentReference|password_hash|access_hash|secret|admin_id/);
  assert.deepEqual((await pool.query('SELECT status,version,data FROM jinmemo_stay_bookings WHERE id=$1',[id])).rows[0],before);assert.equal(Number((await pool.query('SELECT COUNT(*) AS total FROM jinmemo_stay_mail')).rows[0].total),mailCount);
 }finally{await app.close();}
});
