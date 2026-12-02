import'reflect-metadata';import{test}from'node:test';import assert from'node:assert/strict';import{randomUUID}from'node:crypto';import{Test}from'@nestjs/testing';import{newDb,DataType}from'pg-mem';import{AppModule}from'../app.module';import{DatabaseService}from'../database/database.module';
test('contact form stores requests privately, validates origin/input, deduplicates retries, limits spam and protects inbox actions',async()=>{
 process.env.NODE_ENV='test';process.env.ADMIN_EMAIL='contact-admin@example.test';process.env.ADMIN_PASSWORD='contact-test-password-123';process.env.PUBLIC_BASE_URL='http://localhost:3000';const memory=newDb({noAstCoverageCheck:true});memory.public.registerFunction({name:'strpos',args:[DataType.text,DataType.text],returns:DataType.integer,implementation:(haystack:string,needle:string)=>haystack.indexOf(needle)+1});const a=memory.adapters.createPg(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(new a.Pool()).compile(),app=module.createNestApplication();app.setGlobalPrefix('api/v1');await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1',db=app.get(DatabaseService);let cookie='';const call=(path:string,body?:unknown,auth=false,headers:Record<string,string>={})=>fetch(base+path,{method:body===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:'http://localhost:3000','X-JinMemo-Contact':'1',...(auth?{'X-JinMemo-Admin':'1',Cookie:cookie}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})});
 const data={id:randomUUID(),name:'Khách liên hệ',email:'guest@example.test',phone:'0901234567',subject:'Tư vấn vé cho đoàn',message:'Cần hỗ trợ chọn vé cho đoàn 30 người.',locale:'vi',website:''};
 try{
 assert.equal((await call('/admin/contact-requests')).status,401);assert.equal((await call('/site/contact/requests',data,false,{'X-JinMemo-Contact':''})).status,403);assert.equal((await call('/site/contact/requests',data,false,{Origin:'https://untrusted.test'})).status,403);assert.equal((await call('/site/contact/requests',{...data,email:'bad'})).status,400);assert.equal((await call('/site/contact/requests',{...data,phone:'12345678'})).status,400);assert.equal((await call('/site/contact/requests',{...data,phone:'+999123456789'})).status,400);assert.equal((await call('/site/contact/requests',{...data,message:'x'.repeat(5001)})).status,400);
 assert.equal((await call('/site/contact/requests',{...data,website:'spam.test'})).status,201);assert.equal((await db.pool.query('SELECT id FROM jinmemo_contact_requests')).rowCount,0);
 assert.equal((await call('/site/contact/requests',data)).status,201);assert.equal((await call('/site/contact/requests',data)).status,201);assert.equal((await db.pool.query('SELECT id FROM jinmemo_contact_requests')).rowCount,1);assert.equal((await call('/site/contact/requests',{...data,message:'Nội dung khác nhưng mã cũ'})).status,409);
 cookie=(await call('/admin/login',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD},true)).headers.get('set-cookie')!.split(';')[0];let list=(await(await call('/admin/contact-requests',undefined,true)).json()).data;assert.equal(list.length,1);assert.equal(list[0].data.message,data.message);
 assert.equal((await call('/admin/contact-requests/'+data.id,{status:'DONE'},true,{'X-JinMemo-Admin':''})).status,403);for(const status of ['DONE','TRASH','NEW']){assert.equal((await call('/admin/contact-requests/'+data.id,{status},true)).status,201);assert.equal((await(await call('/admin/contact-requests?status='+status,undefined,true)).json()).data[0].id,data.id);}assert.equal((await call('/admin/contact-requests?status=oops',undefined,true)).status,400);
 for(let i=0;i<2;i++)assert.equal((await call('/site/contact/requests',{...data,id:randomUUID()})).status,201);assert.equal((await call('/site/contact/requests',{...data,id:randomUUID()})).status,429);

 const notePath='/admin/contact-requests/'+data.id+'/note';
 assert.equal((await call(notePath,{text:'Private staff note',version:0},false,{'X-JinMemo-Admin':'1'})).status,401);
 assert.equal((await call(notePath,{text:'Private staff note',version:0},true,{'X-JinMemo-Admin':''})).status,403);
 const noteResponse=await call(notePath,{text:'  Đã gọi khách, hẹn tư vấn lại ngày mai.  ',version:0},true);assert.equal(noteResponse.status,201);
 const note=(await noteResponse.json()).note;assert.equal(note.version,1);assert.equal(note.text,'Đã gọi khách, hẹn tư vấn lại ngày mai.');
 const stored=(await db.pool.query('SELECT data,status FROM jinmemo_contact_requests WHERE id=$1',[data.id])).rows[0];assert.equal(stored.status,'NEW');for(const field of ['name','email','phone','subject','message','locale'] as const)assert.equal(stored.data[field],data[field]);
 assert.equal((await call(notePath,{text:'Stale overwrite',version:0},true)).status,409);assert.equal((await db.pool.query('SELECT data FROM jinmemo_contact_requests WHERE id=$1',[data.id])).rows[0].data.staffNote.text,note.text);
 assert.equal((await call('/site/contact/requests',data)).status,201,'internal note must not break a customer retry');
 assert.equal((await call('/site/contact/requests',{...data,staffNote:{text:'Injected'}})).status,400);
 for(const body of [{text:'x'.repeat(2001),version:1},{text:'test',version:-1},{text:'test'},{text:'test',version:1,status:'DONE'},{text:'test',version:1,email:'changed@example.test'}])assert.equal((await call(notePath,body,true)).status,400);
 assert.equal((await call('/admin/contact-requests/'+randomUUID()+'/note',{text:'test',version:0},true)).status,404);
 await call('/admin/contact-requests/'+data.id,{status:'TRASH'},true);await call('/admin/contact-requests/'+data.id,{status:'NEW'},true);assert.equal((await db.pool.query('SELECT data FROM jinmemo_contact_requests WHERE id=$1',[data.id])).rows[0].data.staffNote.version,1);
 const cleared=await(await call(notePath,{text:'',version:1},true)).json();assert.equal(cleared.note.version,2);assert.equal(cleared.note.text,'');
 assert.equal((await call(notePath,{text:'New private note',version:1},true)).status,409);
 assert.equal((await db.pool.query("SELECT id FROM jinmemo_audit WHERE action='contact.note'")).rowCount,2);
 assert.deepEqual(await(await call('/site/contact/requests',data)).json(),{ok:true},'public retry never returns staff notes');

 const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10),yesterday=new Date(Date.parse(today+'T00:00:00Z')-86400000).toISOString().slice(0,10),tomorrow=new Date(Date.parse(today+'T00:00:00Z')+86400000).toISOString().slice(0,10);
 const setFollow=async(version:number,followUpOn:string|null)=>{const response=await call(notePath,{text:'Follow-up note',version,followUpOn},true);assert.equal(response.status,201,await response.clone().text());return(await response.json()).note;};
 const dueList=async(due:string,extra='')=>await(await call('/admin/contact-requests?due='+due+extra,undefined,true)).json();
 assert.equal((await setFollow(2,today)).version,3);assert.equal((await dueList('TODAY')).total,1);assert.equal((await dueList('DUE')).dueCount,1);assert.equal((await dueList('NONE')).total,2);assert.equal((await dueList('TODAY','&locale=en')).total,0);
 assert.equal((await call(notePath,{text:'Stale reminder',version:2,followUpOn:tomorrow},true)).status,409);
 const legacyEdit=await(await call(notePath,{text:'Updated without changing date',version:3},true)).json();assert.equal(legacyEdit.note.followUpOn,today);assert.equal(legacyEdit.note.version,4);
 await setFollow(4,yesterday);assert.equal((await dueList('OVERDUE')).total,1);assert.equal((await dueList('TODAY')).total,0);
 await setFollow(5,tomorrow);assert.equal((await dueList('UPCOMING')).total,1);assert.equal((await dueList('DUE')).total,0);assert.equal((await dueList('DUE')).dueCount,0);
 await setFollow(6,yesterday);await call('/admin/contact-requests/'+data.id,{status:'TRASH'},true);assert.equal((await dueList('DUE')).dueCount,0);await call('/admin/contact-requests/'+data.id,{status:'NEW'},true);assert.equal((await dueList('DUE')).dueCount,1);
 await setFollow(7,null);assert.equal((await dueList('NONE')).total,3);assert.equal((await dueList('DUE')).dueCount,0);
 for(const followUpOn of ['2027-02-30','2027-13-01','not-a-date','2027-01-01T12:00:00Z'])assert.equal((await call(notePath,{text:'Invalid date',version:8,followUpOn},true)).status,400);
 assert.equal((await call('/admin/contact-requests?due=invalid',undefined,true)).status,400);
 const page=(await db.pool.query('SELECT id,data FROM jinmemo_pages WHERE slug=$1',['lien-he'])).rows[0];assert.equal(page.data.contact.email,'');await db.pool.query('UPDATE jinmemo_pages SET data=$1 WHERE id=$2',[JSON.stringify({...page.data,status:'DRAFT'}),page.id]);assert.equal((await call('/site/contact/requests',{...data,id:randomUUID(),email:'other@example.test'})).status,404);
 assert.equal((await call('/site/contact-requests')).status,404);assert.equal((await db.pool.query("SELECT id FROM jinmemo_audit WHERE action='contact.done'")).rowCount,1);
 let throttled=false;for(let i=0;i<21;i++){const response=await call('/site/contact/requests',{...data,id:randomUUID(),email:'bad'},false,{'X-Forwarded-For':'198.51.100.'+i});if(response.status===429){assert.ok(Number(response.headers.get('Retry-After'))>0);throttled=true;break;}}assert.ok(throttled,'changing untrusted forwarding headers must not evade the contact IP budget');

 // The inbox must reach older requests beyond the former 100-row cap.
 for(let index=0;index<205;index++)await db.pool.query('INSERT INTO jinmemo_contact_requests(id,data)VALUES($1,$2)',[randomUUID(),JSON.stringify({name:index===0?'Guest 100%_special':'Guest '+index,email:'seed-'+index+'@example.test',phone:index===0?'+84909999999':'',subject:'Tư vấn mới '+index,message:'Nội dung kiểm tra '+index,locale:index%2?'en':'vi'})]);
 const path='/admin/contact-requests',firstResponse=await call(path,undefined,true),first=await firstResponse.json(),second=await(await call(path+'?page=2',undefined,true)).json();
 assert.match(firstResponse.headers.get('cache-control')!,/private.*no-store/);assert.equal(first.total,208);assert.equal(first.newCount,208);assert.equal(first.data.length,20);assert.equal(first.pages,11);assert.ok(first.data.every((row:any)=>!second.data.some((other:any)=>other.id===row.id)));
 const last=await(await call(path+'?page=999',undefined,true)).json();assert.equal(last.page,11);assert.equal(last.data.length,8);
 assert.equal((await(await call(path+'?locale=en',undefined,true)).json()).total,102);
 const literal=await(await call(path+'?q='+encodeURIComponent('100%_special'),undefined,true)).json();assert.equal(literal.total,1);
 assert.equal((await(await call(path+'?q=seed-101%40example.test&locale=en',undefined,true)).json()).total,1);
 assert.equal((await(await call(path+'?q=seed-101%40example.test&locale=vi',undefined,true)).json()).total,0);
 assert.equal((await(await call(path+'?q=%2B84909999999',undefined,true)).json()).total,1);
 assert.equal((await(await call(path+'?q='+encodeURIComponent('Nội dung kiểm tra 204'),undefined,true)).json()).total,1);
 assert.equal((await call(path+'?q=seed')).status,401);
 for(const query of ['page=0','page=-1','page=1.5','page=100001','locale=fr','q='+('x'.repeat(101)),'limit=500'])assert.equal((await call(path+'?'+query,undefined,true)).status,400);
 await call(path+'/'+literal.data[0].id,{status:'DONE'},true);
 const refreshed=await(await call(path+'?page=11',undefined,true)).json();assert.equal(refreshed.total,207);assert.equal(refreshed.newCount,207);assert.equal(refreshed.data.length,7);
 assert.equal((await(await call(path+'?status=DONE&q='+encodeURIComponent('100%_special'),undefined,true)).json()).total,1);
 }finally{await app.close();}
});
