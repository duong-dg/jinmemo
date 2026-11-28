import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PartnerAuthService} from '../partners/partner-auth.service';
import {PosAuthService} from '../pos/pos-auth.service';

test('POS and partner login limit password spraying before database work and ignore spoofed forwarding headers',async()=>{
 const previous=process.env.ADMIN_PROXY_SECRET;delete process.env.ADMIN_PROXY_SECRET;
 const databaseError=new Error('database reached');
 try{
  for(const [kind,header] of [['pos','x-jinmemo-pos'],['partner','x-jinmemo-partner']] as const){
   let queries=0;
   const db={pool:{query:async()=>{queries++;throw databaseError;},connect:async()=>{queries++;throw databaseError;}}};
   const service=kind==='pos'?new PosAuthService(db as any,{} as any):new PartnerAuthService(db as any);
   const headers:Record<string,string>={},res={setHeader:(name:string,value:string)=>{headers[name]=value;}} as any;
   const request=(i:number,peer='127.0.0.1')=>({method:'POST',headers:{[header]:'1','x-forwarded-for':'203.0.113.'+i,'x-real-ip':'203.0.113.'+i,'x-jinmemo-client-ip':'203.0.113.'+i},socket:{remoteAddress:peer}} as any);
   for(let i=0;i<100;i++)await assert.rejects(service.login('spray-'+i+'@example.test','bad',request(i),res),error=>error===databaseError);
   assert.equal(queries,100);
   await assert.rejects(service.login('another@example.test','bad',request(101),res),(error:any)=>error.getStatus()===429);
   assert.equal(queries,100,'blocked request never reaches SQL or scrypt');
   assert.ok(Number(headers['Retry-After'])>0&&Number(headers['Retry-After'])<=900);
   await assert.rejects(service.login('other-peer@example.test','bad',request(102,'127.0.0.2'),res),error=>error===databaseError);
   assert.equal(queries,101,'another actual peer retains its quota');
  }
 }finally{if(previous===undefined)delete process.env.ADMIN_PROXY_SECRET;else process.env.ADMIN_PROXY_SECRET=previous;}
});
