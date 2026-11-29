import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID,randomBytes} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {MailService} from '../mail/mail.module';
import {StaysService} from './stays.module';
import {enqueueStayReminders,stayReminderAt,stayReminderDecision,stayReminderId} from './stay-reminders';

test('reminder clock follows Vietnam midnight, configured lead time and late/disabled guards',()=>{
 const settings={version:1,enabled:true,daysBefore:1,sendHour:9},row={id:randomUUID(),status:'CONFIRMED',check_in:'2099-01-01'},id=stayReminderId(row.id,row.check_in);
 assert.equal(stayReminderAt(row.check_in,settings).toISOString(),'2098-12-31T02:00:00.000Z');
 assert.equal(stayReminderDecision(row,id,settings,new Date('2098-12-31T01:59:59Z')).action,'WAIT');
 assert.equal(stayReminderDecision(row,id,settings,new Date('2098-12-31T02:00:00Z')).action,'SEND');
 assert.equal(stayReminderDecision(row,id,settings,new Date('2098-12-31T17:00:00Z')).action,'SKIP');
 for(const status of ['PENDING','CANCELLED','EXPIRED','CHECKED_IN','COMPLETED'])assert.equal(stayReminderDecision({...row,status},id,settings,new Date('2098-12-31T03:00:00Z')).action,'SKIP');
 assert.equal(stayReminderDecision(row,id,{...settings,enabled:false},new Date('2098-12-31T03:00:00Z')).action,'WAIT');
 assert.equal(stayReminderDecision({...row,check_in:'2099-01-02'},id,settings,new Date('2098-12-31T03:00:00Z')).action,'SKIP');
});

test('admin opt-in queues one reminder per confirmed booking/date and dispatch rechecks status, retries and language',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.PUBLIC_BASE_URL='https://stay-reminders.example.test';process.env.ADMIN_EMAIL='stay-reminders@example.test';process.env.ADMIN_PASSWORD='stay-reminder-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{
  await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';let cookie='';
  const call=(path:string,body?:unknown,admin=false)=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:process.env.PUBLIC_BASE_URL!,'X-JinMemo-Admin':'1',...(admin?{Cookie:cookie}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  assert.equal((await call('/admin/stays/reminders')).status,401);
  cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD})).headers.get('set-cookie')!.split(';')[0];
  const initial=await(await call('/admin/stays/reminders',undefined,true)).json();assert.equal(initial.enabled,false);assert.equal(initial.daysBefore,1);assert.equal(initial.sendHour,9);assert.equal(initial.smtpEnabled,false);
  const settings={version:0,enabled:true,daysBefore:1,sendHour:9};assert.equal((await call('/admin/stays/reminders',{...settings,daysBefore:0},true)).status,400);assert.equal((await call('/admin/stays/reminders',{...settings,sendHour:25},true)).status,400);
  assert.equal((await call('/admin/stays/reminders',settings,true)).status,201);assert.equal((await call('/admin/stays/reminders',settings,true)).status,409);
  const stays=module.get(StaysService),mail=module.get(MailService),hotelId=randomUUID(),roomId=randomUUID();
  await stays.save({id:hotelId,version:0,slug:'reminder-test',name:'Reminder hotel',destination:'Hoi An',address:'12 Fixture Street',status:'PUBLISHED',rooms:[{id:roomId,name:'Deluxe',price:500000,cost:300000,stock:20,maxGuests:2,maxAdults:2,maxChildren:0,active:true}]},'fixture');
  // Seed private, isolated orders: no real customer or SMTP server is used.
  const orders:string[]=[];
  for(const [status,locale] of [['CONFIRMED','vi'],['CONFIRMED','en'],['PENDING','vi'],['CANCELLED','vi'],['CHECKED_IN','vi'],['CONFIRMED','vi']] as const){
   const id=randomUUID(),code='JH'+randomBytes(5).toString('hex').toUpperCase(),checkIn=orders.length===5?'2099-06-03':'2099-06-02';orders.push(id);
   await pool.query('INSERT INTO jinmemo_stay_bookings(id,code,hotel_id,room_id,check_in,check_out,rooms,status,access_hash,secret,request_hash,data)VALUES($1,$2,$3,$4,$5,$6,1,$7,$8,$9,$10,$11)',[id,code,hotelId,roomId,checkIn,'2099-06-04',status,'fixture',await mail.encrypt('a'.repeat(64)),'fixture',JSON.stringify({locale,hotelName:'Reminder hotel',roomName:'Deluxe',address:'12 Fixture Street',checkIn,checkOut:'2099-06-04',checkInTime:'14:00',checkOutTime:'12:00',nights:[{date:checkIn,total:500000}],total:500000,rooms:1,paymentStatus:'UNPAID',policy:'Fixture property policy',operatorNote:'PRIVATE OPERATOR NOTE',costSnapshot:{total:300000},contact:{name:'Fixture guest',phone:'0901234567',email:locale+'@example.test'}})]);
  }
  const before=new Date('2099-06-01T01:59:59Z'),due=new Date('2099-06-01T02:00:00Z');
  await enqueueStayReminders(pool,before);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,0);await enqueueStayReminders(pool,due);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,2);await enqueueStayReminders(pool,due);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,2);
  const sent:any[]=[];let fail=false;(mail as any).transport=async()=>({sendMail:async(message:any)=>{if(fail)throw new Error('private SMTP credentials');sent.push(message);},close(){}});
  const config={enabled:true,fromName:'JinMemo',fromEmail:'hello@example.test',notificationEmails:['ops@example.test']} as any;
  await mail.processStayOne(config,due);await mail.processStayOne(config,due);await mail.processStayOne(config,due);assert.equal(sent.length,2);
  assert.ok(sent.some(m=>m.subject.startsWith('Nhắc lịch nhận phòng')));assert.ok(sent.some(m=>m.subject.startsWith('Reminder: your upcoming check-in')));
  for(const message of sent){assert.equal(message.bcc,undefined);assert.match(message.text,/14:00/);assert.doesNotMatch(JSON.stringify(message),/costSnapshot|300000|PRIVATE OPERATOR NOTE/);}
  const queue=async(id:string)=>{const key=stayReminderId(id,'2099-06-02');await pool.query("INSERT INTO jinmemo_stay_mail(id,booking_id,event)VALUES($1,$2,'REMINDER')",[key,id]);return key;};
  const cancelled=await queue(orders[2]);await pool.query("UPDATE jinmemo_stay_bookings SET status='CANCELLED' WHERE id=$1",[orders[2]]);await mail.processStayOne(config,due);assert.equal(sent.length,2);assert.equal((await pool.query('SELECT status FROM jinmemo_stay_mail WHERE id=$1',[cancelled])).rows[0].status,'SKIPPED');
  const retry=await queue(orders[3]);await pool.query("UPDATE jinmemo_stay_bookings SET status='CONFIRMED' WHERE id=$1",[orders[3]]);fail=true;await mail.processStayOne(config,due);assert.equal((await pool.query('SELECT status FROM jinmemo_stay_mail WHERE id=$1',[retry])).rows[0].status,'PENDING');
  await pool.query('UPDATE jinmemo_stay_mail SET next_at=$1 WHERE id=$2',[new Date(0),retry]);fail=false;await mail.processStayOne(config,new Date('2099-06-01T17:00:00Z'));assert.equal(sent.length,2);assert.equal((await pool.query('SELECT status FROM jinmemo_stay_mail WHERE id=$1',[retry])).rows[0].status,'SKIPPED');
  const paused=await queue(orders[4]);await pool.query("UPDATE jinmemo_stay_bookings SET status='CONFIRMED' WHERE id=$1",[orders[4]]);await call('/admin/stays/reminders',{...settings,version:1,enabled:false},true);await mail.processStayOne(config,due);const held=(await pool.query('SELECT status,attempts FROM jinmemo_stay_mail WHERE id=$1',[paused])).rows[0];assert.equal(held.status,'PENDING');assert.equal(held.attempts,0);assert.equal(sent.length,2);
  await enqueueStayReminders(pool,due);assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,5);assert.equal((await pool.query("SELECT id FROM jinmemo_audit WHERE action='stay.reminders.save'")).rowCount,2);
  assert.equal((await call('/admin/stays/reminders',{...settings,version:2,sendHour:10},true)).status,201);await pool.query('UPDATE jinmemo_stay_mail SET next_at=$1 WHERE id=$2',[new Date(0),paused]);await mail.processStayOne(config,due);const moved=(await pool.query('SELECT status,attempts,next_at FROM jinmemo_stay_mail WHERE id=$1',[paused])).rows[0];assert.equal(moved.status,'PENDING');assert.equal(moved.attempts,0);assert.equal(new Date(moved.next_at).toISOString(),'2099-06-01T03:00:00.000Z');
  await pool.query('UPDATE jinmemo_stay_mail SET next_at=$1 WHERE id=$2',[new Date(0),paused]);await mail.processStayOne(config,new Date('2099-06-01T03:00:00Z'));assert.equal(sent.length,3);assert.equal((await pool.query('SELECT status FROM jinmemo_stay_mail WHERE id=$1',[paused])).rows[0].status,'SENT');
  await enqueueStayReminders(pool,new Date('2099-06-01T03:00:00Z'));assert.equal((await pool.query('SELECT id FROM jinmemo_stay_mail')).rows.length,5);
 }finally{await app.close();}
});
