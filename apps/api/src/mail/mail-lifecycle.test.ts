import 'reflect-metadata';
import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes,randomUUID} from 'node:crypto';
import {mkdtemp,rm,unlink,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import nodemailer from 'nodemailer';
import {Test} from '@nestjs/testing';
import {newDb} from 'pg-mem';
import {AppModule} from '../app.module';
import {OrdersService} from '../orders/orders.service';
import {CartsService} from '../orders/carts.service';
import {TicketFilesService} from '../orders/ticket-files.module';
import {MailService} from './mail.module';
import {sourceHash} from '../content/translations';

test('queued ticket mail honors file retention, revocation, disabled partners and current cancellation status',async()=>{
 process.env.NODE_ENV='test';process.env.ADMIN_EMAIL='';process.env.ADMIN_PASSWORD='';
 process.env.PUBLIC_BASE_URL='https://jinmemo.example.test';
 const directory=await mkdtemp(join(tmpdir(),'jinmemo-mail-lifecycle-'));process.env.MEDIA_DIR=directory;
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)();
 const connect=pool.connect.bind(pool);
 pool.connect=async()=>{const client=await connect(),query=client.query.bind(client);client.query=(sql:any,...args:any[])=>query(typeof sql==='string'?sql.replace('FOR UPDATE SKIP LOCKED','FOR UPDATE'):sql,...args);return client;};
 const module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile();
 const app=module.createNestApplication(),sent:any[]=[];
 const smtp=mock.method(nodemailer,'createTransport',()=>({sendMail:async(message:any)=>{sent.push(message);return{accepted:[message.to]};},close(){}} as any));
 try{
  await app.init();
  const mail=module.get(MailService),orders=module.get(OrdersService),files=module.get(TicketFilesService);
  await mail.save({enabled:true,host:'smtp.example.test',port:587,security:'STARTTLS',user:'sender@example.test',password:'fixture-password',fromEmail:'sender@example.test',fromName:'JinMemo',version:0},'fixture');
  const saved=(await pool.query('SELECT id,data FROM jinmemo_products')).rows[0],product={...saved.data,demo:false};
  product.english={name:'Fixture show',destination:'Hoi An',description:'English fixture',detailHtml:'',seoTitle:'',seoDescription:'',variants:product.variants.map((variant:any)=>({id:variant.id,name:'Fixture package',conditions:{}})),status:'PUBLISHED',sourceHash:sourceHash('PRODUCT',product)};
  await pool.query('UPDATE jinmemo_products SET data=$1 WHERE id=$2',[JSON.stringify(product),saved.id]);
  const contact={name:'Lifecycle guest',phone:'0901234567',email:'guest@example.test',note:''};
  const selection={productId:product.id,variantId:product.variants[0].id,date:'2099-06-01',quantities:{ADULT:1},expectedTotal:product.variants[0].prices.ADULT};
  const make=async(locale:'vi'|'en'='vi')=>{
   const created=await orders.create({...selection,requestId:randomUUID(),accessKey:randomBytes(32).toString('hex'),contact,accepted:true,locale});
   return(await pool.query('SELECT id FROM jinmemo_orders WHERE code=$1',[created.code])).rows[0].id as string;
  };
  const act=async(id:string,body:any)=>orders.act(id,{requestId:randomUUID(),version:(await orders.get(id)).version,note:'Lifecycle fixture',...body},'fixture');
  const queue=async(orderId:string,event:string)=>{
   await pool.query('DELETE FROM jinmemo_mail_outbox');
   const id=randomUUID();await pool.query('INSERT INTO jinmemo_mail_outbox(id,order_id,event)VALUES($1,$2,$3)',[id,orderId,event]);return id;
  };
  const job=async(id:string)=>(await pool.query('SELECT status,sent_at,last_error FROM jinmemo_mail_outbox WHERE id=$1',[id])).rows[0];
  const id=await make('en');await act(id,{action:'PAY',amount:selection.expectedTotal,reference:randomUUID()});
  await act(id,{action:'DELIVER',tickets:[{code:'LIFECYCLE-SUPPLIER-QR',kind:'SUPPLIER_CODE',covers:1,note:''}]});
  const ticketId=(await orders.get(id)).tickets[0].id;
  const upload=async(name:string,branded=false)=>{
   const buffer=Buffer.from('%PDF-1.7 '+name);
   return files.upload(id,{ticketId,version:(await orders.get(id)).version},{buffer,size:buffer.length,originalname:name},'fixture',branded);
  };
  const original=await upload('supplier-original.pdf'),brand=await upload('JinMemo-current.pdf',true);
  await pool.query('UPDATE jinmemo_ticket_files SET deleted_at=now() WHERE id=$1',[original.id]);
  await unlink(join(directory,'.tickets',original.id+'.bin'));
  let queued=await queue(id,'TICKET_READY');await mail.processOne();
  assert.equal(sent.length,1,'expired original cannot prevent delivery of the remaining branded PDF');
  assert.deepEqual(sent[0].attachments.map((f:any)=>f.filename),['JinMemo-current.pdf']);assert.equal((await job(queued)).status,'SENT');

  await unlink(join(directory,'.tickets',brand.id+'.bin'));queued=await queue(id,'TICKET_READY');await mail.processOne();
  assert.equal(sent.length,1);assert.equal((await job(queued)).status,'PENDING','unexpected missing files remain retryable failures instead of being silently skipped');
  await writeFile(join(directory,'.tickets',brand.id+'.bin'),Buffer.from('%PDF-1.7 JinMemo-current.pdf'));

  await pool.query('UPDATE jinmemo_ticket_files SET revoked_at=now() WHERE id=$1',[brand.id]);
  queued=await queue(id,'TICKET_READY');await mail.processOne();
  assert.equal(sent.length,1,'revoked files never leave via email');
  assert.equal((await job(queued)).status,'SKIPPED');assert.equal((await job(queued)).sent_at,null);
  assert.match((await job(queued)).last_error,/không còn file vé/);
  assert.equal((await mail.journal({status:'SKIPPED'})).total,1);

  await pool.query('UPDATE jinmemo_ticket_files SET revoked_at=NULL WHERE id=$1',[brand.id]);
  const partnerId=randomUUID(),partner={id:partnerId,name:'Fixture partner',email:'ctv@example.test',status:'DISABLED'};
  await pool.query('INSERT INTO jinmemo_partners(id,email,password_hash,data)VALUES($1,$2,$3,$4)',[partnerId,partner.email,'fixture',JSON.stringify(partner)]);
  await pool.query('INSERT INTO jinmemo_partner_orders(order_id,partner_id)VALUES($1,$2)',[id,partnerId]);
  queued=await queue(id,'TICKET_READY');await mail.processOne();
  assert.equal(sent.length,1,'a queued email cannot bypass a partner account lock');
  assert.equal((await job(queued)).status,'SKIPPED');assert.match((await job(queued)).last_error,/CTV đã khóa/);
  await pool.query('UPDATE jinmemo_partners SET data=$1 WHERE id=$2',[JSON.stringify({...partner,status:'ACTIVE'}),partnerId]);
  queued=await queue(id,'TICKET_READY');await mail.processOne();assert.equal(sent.length,2);assert.equal((await job(queued)).status,'SENT');
  assert.match(sent[1].text,/Your JinMemo tickets/);assert.match(sent[1].text,/Visit date:/);assert.doesNotMatch(sent[1].text,/Vé điện tử JinMemo|#JM|#JC/);
  await act(id,{action:'ARCHIVE'});queued=await queue(id,'TICKET_READY');await mail.processOne();
  assert.equal(sent.length,2);assert.equal((await job(queued)).status,'SKIPPED');assert.match((await job(queued)).last_error,/lưu trữ/);

  for(const locale of ['vi','en'] as const){
   const cancelled=await make(locale);
   await pool.query('UPDATE jinmemo_orders SET contact=$1 WHERE id=$2',[JSON.stringify({...contact,paymentPreference:'PAY_LATER',paymentPreferenceLabel:{name:'Deferred payment',instructions:'STALE_PAYMENT_INSTRUCTIONS',englishInstructions:'STALE_PAYMENT_INSTRUCTIONS'}}),cancelled]);
   await act(cancelled,{action:'CANCEL'});
   queued=await queue(cancelled,'CREATED');await mail.processOne();
   const message=sent.at(-1);assert.match(message.subject,locale==='en'?/cancelled/:/đã được hủy/);
   assert.match(message.text,locale==='en'?/Do not pay/:/Không thanh toán/);
   assert.doesNotMatch(message.text,locale==='en'?/Booking confirmation is separate/:/Xác nhận đặt vé được ghi nhận riêng/);
   assert.doesNotMatch(message.text,/STALE_PAYMENT_INSTRUCTIONS/);
   queued=await queue(cancelled,'TICKET_READY');const before:number=sent.length;await mail.processOne();assert.equal(sent.length,before);assert.equal((await job(queued)).status,'SKIPPED');
  }

  const cart=await module.get(CartsService).create({requestId:randomUUID(),accessKey:randomBytes(32).toString('hex'),accepted:true,contact,items:[selection,{...selection,date:'2099-06-02'}]});
  const members=(await pool.query('SELECT m.order_id FROM jinmemo_cart_orders m JOIN jinmemo_carts c ON c.id=m.cart_id WHERE c.code=$1 ORDER BY m.position',[cart.code])).rows;
  await act(members[0].order_id,{action:'CANCEL'});await queue(members[0].order_id,'CART_CREATED');await mail.processOne();
  assert.match(sent.at(-1).subject,/Xác nhận/,'one cancelled package does not cancel the entire cart email');assert.match(sent.at(-1).text,/Trạng thái: Đã hủy/);
  await queue(members[0].order_id,'CANCEL');await mail.processOne();
  assert.match(sent.at(-1).subject,/Cập nhật đơn đặt vé/,'partial cancellation is an update to the whole cart');
  assert.match(sent.at(-1).text,/Một gói trong đơn đã hủy/);
  await act(members[1].order_id,{action:'CANCEL'});await queue(members[0].order_id,'CART_CREATED');await mail.processOne();
  assert.match(sent.at(-1).subject,/đã được hủy/,'fully cancelled cart uses its current status');
 }finally{smtp.mock.restore();await app.close();await rm(directory,{recursive:true,force:true});}
});
