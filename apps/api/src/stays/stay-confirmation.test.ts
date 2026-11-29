import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {MailService} from '../mail/mail.module';
import {stayConfirmationSheet} from './stay-confirmation-sheet';
import {visibleStayConfirmation,stayConfirmationMail} from './stay-confirmation';

test('confirmation details are only public for confirmed/in-house/completed stays and use the requested language',()=>{
 const data={hotelConfirmation:'HS-001',guestInstructions:'Đến quầy lễ tân',guestInstructionsEn:'Please visit reception'};
 for(const status of ['PENDING','CANCELLED','EXPIRED']){assert.equal(visibleStayConfirmation(status,data),null);assert.equal(stayConfirmationMail(status,data,true),'');}
 for(const status of ['CONFIRMED','CHECKED_IN','COMPLETED'])assert.equal(visibleStayConfirmation(status,data)?.reference,'HS-001');
 assert.match(stayConfirmationMail('CONFIRMED',data,true),/Please visit reception/);assert.doesNotMatch(stayConfirmationMail('CONFIRMED',data,true),/Đến quầy/);assert.match(stayConfirmationMail('CONFIRMED',data),/Đến quầy/);
 const privateData={...data,hotelName:'Snapshot hotel',roomName:'Snapshot room',checkIn:'2099-06-01',checkOut:'2099-06-03',rooms:2,adults:3,children:1,nights:[{},{}],total:765432,contact:{name:'Guest',email:'guest@example.test',phone:'0901234567'},costSnapshot:{total:111111},operatorNote:'PRIVATE NOTE',accessKey:'PRIVATE ACCESS',paymentReference:'PRIVATE BANK REFERENCE'};
 for(const status of ['PENDING','CANCELLED','EXPIRED'])assert.throws(()=>stayConfirmationSheet({code:'JH0123456789',version:1,status,data:privateData}),/Chỉ in phiếu/);
 const sheet=stayConfirmationSheet({code:'JH0123456789',version:1,status:'CONFIRMED',data:privateData});assert.equal(sheet.total,765432);assert.equal(sheet.nights,2);assert.equal(sheet.confirmation.reference,'HS-001');assert.doesNotMatch(JSON.stringify(sheet),/PRIVATE|costSnapshot|111111|operatorNote|accessKey/);
 assert.equal(visibleStayConfirmation('CONFIRMED',{operatorNote:'LEGACY PRIVATE CONFIRMATION'} as any)?.reference,'','never copy private notes into customer details');
});

test('admin confirmation preserves legacy requests, hides drafts and private notes, and avoids emails for internal-only/no-op saves',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://stay-confirm.example.test';process.env.ADMIN_EMAIL='confirm@example.test';process.env.ADMIN_PASSWORD='confirm-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';let cookie='';
  const call=(path:string,body?:unknown,admin=false,origin=process.env.PUBLIC_BASE_URL!)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:origin,'X-JinMemo-Admin':'1','X-JinMemo-Stay':'1',...(admin?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
  const flags=await(await call('/admin/features',undefined,true)).json();assert.equal((await call('/admin/features',{...flags,staysEnabled:true},true)).status,201);
  const hotelId=randomUUID(),roomId=randomUUID();assert.equal((await call('/admin/stays',{id:hotelId,version:0,slug:'confirmation-test',name:'Confirmation hotel',destination:'Hoi An',address:'12 Fixture Street',status:'PUBLISHED',rooms:[{id:roomId,name:'Double',price:500000,cost:300000,stock:5,maxGuests:2,maxAdults:2,maxChildren:0,active:true}]},true)).status,201);
  const id=randomUUID(),accessKey=randomBytes(32).toString('hex'),created=await(await call('/stays',{hotelId,roomId,checkIn:'2099-12-01',checkOut:'2099-12-03',rooms:1,adults:2,children:0,requestId:id,accessKey,expectedTotal:1000000,paymentMethod:'PAY_LATER',accepted:true,locale:'en',contact:{name:'Guest',phone:'0901234567',email:'guest@example.test'}})).json();assert.ok(created.code);
  const endpoint='/admin/stays/bookings/'+id,raw=async()=>(await pool.query('SELECT status,version,data FROM jinmemo_stay_bookings WHERE id=$1',[id])).rows[0],jobs=async()=>(await pool.query('SELECT id,event,status FROM jinmemo_stay_mail WHERE booking_id=$1',[id])).rows,lookup=async()=>(await(await call('/stays/lookup',{code:created.code,accessKey})).json()).data;
  const draft={version:1,status:'PENDING',operatorNote:'PRIVATE OPERATOR NOTE',hotelConfirmation:'HOTEL-ABC',guestInstructions:'Hướng dẫn bí mật trước xác nhận',guestInstructionsEn:'Present your passport at reception'};
  assert.equal((await call(endpoint,draft)).status,401);assert.equal((await call(endpoint,draft,true,'https://evil.example')).status,403);assert.equal((await call(endpoint,draft,true)).status,201);
  assert.equal((await raw()).version,2);assert.equal((await jobs()).length,1);const pending=await lookup();assert.equal(pending.confirmation,null);
  const printPath='/admin/stays/bookings/'+id+'/confirmation',guestPrint={code:created.code,accessKey};
  assert.equal((await call(printPath)).status,401);assert.equal((await call(printPath,undefined,true)).status,409);assert.equal((await call('/stays/confirmation',guestPrint)).status,409);assert.equal((await call('/stays/confirmation',{...guestPrint,accessKey:'0'.repeat(64)})).status,404);assert.equal((await call('/stays/confirmation',{code:created.code})).status,400);assert.doesNotMatch(JSON.stringify(pending),/HOTEL-ABC|Present your passport|PRIVATE OPERATOR|guestInstructions|hotelConfirmation|costSnapshot/);
  for(const patch of [{hotelConfirmation:'A\nB'},{hotelConfirmation:'x'.repeat(121)},{guestInstructions:'x'.repeat(2001)},{hotelConfirmedAt:'2000-01-01'}])assert.equal((await call(endpoint,{version:2,status:'CONFIRMED',...patch},true)).status,400);
  assert.equal((await call(endpoint,{version:2,status:'CONFIRMED'},true)).status,201);const confirmed=await raw(),firstConfirmedAt=confirmed.data.hotelConfirmedAt;assert.ok(Number.isFinite(Date.parse(firstConfirmedAt)));assert.equal(confirmed.data.operatorNote,draft.operatorNote);
  const printResponse=await call('/stays/confirmation',guestPrint);assert.equal(printResponse.status,201);assert.equal(printResponse.headers.get('cache-control'),'private, no-store');assert.match(printResponse.headers.get('x-robots-tag')||'',/noindex/);const guestSheet=await printResponse.json();assert.equal(guestSheet.confirmation.reference,'HOTEL-ABC');assert.equal(guestSheet.paymentStatus,'UNPAID');assert.doesNotMatch(JSON.stringify(guestSheet),/PRIVATE OPERATOR|costSnapshot|accessKey|600000/);const adminSheet=await(await call(printPath,undefined,true)).json();assert.deepEqual(adminSheet,guestSheet);
  const publicData=await lookup();assert.equal(publicData.confirmation.reference,'HOTEL-ABC');assert.equal(publicData.confirmation.instructionsEn,draft.guestInstructionsEn);assert.equal(publicData.hotelConfirmation,undefined);assert.doesNotMatch(JSON.stringify(publicData),/PRIVATE OPERATOR|costSnapshot/);
  const mail=module.get(MailService),sent:any[]=[];(mail as any).transport=async()=>({sendMail:async(message:any)=>{sent.push(message);},close(){}});const config={enabled:true,fromName:'JinMemo',fromEmail:'hello@example.test'} as any;
  await mail.processStayOne(config);await mail.processStayOne(config);assert.equal(sent.length,2);for(const message of sent){assert.match(message.text,/HOTEL-ABC/);assert.match(message.text,/Present your passport/);assert.doesNotMatch(message.text,/Hướng dẫn bí mật|PRIVATE OPERATOR|costSnapshot/);}
  assert.equal((await call(endpoint,{version:3,status:'CONFIRMED',operatorNote:'CHANGED PRIVATE NOTE'},true)).status,201);assert.equal((await jobs()).length,2);assert.equal((await raw()).version,4);assert.equal((await raw()).data.hotelConfirmation,'HOTEL-ABC');
  assert.equal((await call(endpoint,{version:4,status:'CONFIRMED',operatorNote:'CHANGED PRIVATE NOTE'},true)).status,201);assert.equal((await raw()).version,4);assert.equal((await jobs()).length,2);
  assert.equal((await call(endpoint,{version:4,status:'CONFIRMED',guestInstructionsEn:'Updated public arrival instructions'},true)).status,201);assert.equal((await jobs()).length,3);assert.equal((await raw()).data.hotelConfirmedAt,firstConfirmedAt);assert.equal((await raw()).data.guestInstructions,draft.guestInstructions);
  assert.equal((await call(endpoint,{version:4,status:'CONFIRMED',hotelConfirmation:'STALE'},true)).status,409);
  assert.equal((await call(endpoint,{version:5,status:'CANCELLED'},true)).status,201);const cancelled=await lookup();assert.equal(cancelled.confirmation,null);assert.equal((await call(printPath,undefined,true)).status,409);assert.equal((await call('/stays/confirmation',guestPrint)).status,409);assert.doesNotMatch(JSON.stringify(cancelled),/HOTEL-ABC|Updated public arrival|CHANGED PRIVATE NOTE/);
  await mail.processStayOne(config);await mail.processStayOne(config);assert.equal(sent.length,4);for(const message of sent.slice(2))assert.doesNotMatch(message.text,/HOTEL-ABC|Updated public arrival|CHANGED PRIVATE NOTE/);
  const final=await raw();assert.equal(final.data.total,1000000);assert.equal(final.data.costSnapshot.total,600000);assert.equal(final.data.hotelConfirmation,'HOTEL-ABC','admin history retains the supplied reference');
 }finally{await app.close();}
});
