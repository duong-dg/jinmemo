import 'reflect-metadata';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Test} from '@nestjs/testing';
import {newDb} from 'pg-mem';
import sharp from 'sharp';
import {AppModule} from '../app.module';
import {MediaService} from '../content/media.module';

test('private API errors are not cached and public images retain their immutable cache policy',async()=>{
 process.env.NODE_ENV='test';process.env.ADMIN_EMAIL='';process.env.ADMIN_PASSWORD='';
 const directory=await mkdtemp(join(tmpdir(),'jinmemo-private-headers-'));process.env.MEDIA_DIR=directory;
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)();
 const module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile();
 const app=module.createNestApplication();app.setGlobalPrefix('api/v1');
 try{
  await app.listen(0,'127.0.0.1');const base=await app.getUrl()+'/api/v1';
  for(const [path,method,status] of [
   ['/admin/backups','GET',401],['/pos/me','GET',401],['/partner/me','GET',401],
   ['/admin/not-a-route','GET',404],['/payments/bundles/lookup','POST',400],
   ['/orders/lookup','POST',400],['/rides/status','POST',400],
  ] as const){
   const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json'},...(method==='POST'?{body:'{}'}:{})});
   assert.equal(response.status,status,path);
   assert.match(response.headers.get('Cache-Control')||'',/no-store/,path);
   assert.equal(response.headers.get('Referrer-Policy'),'no-referrer',path);
   assert.equal(response.headers.get('X-Content-Type-Options'),'nosniff',path);
  }
  const health=await fetch(base+'/health');assert.equal(health.status,200);assert.equal(health.headers.get('Cache-Control'),null);
  const bytes=await sharp({create:{width:4,height:4,channels:3,background:'#ffffff'}}).png().toBuffer();
  const image=await module.get(MediaService).upload({buffer:bytes,size:bytes.length,originalname:'fixture.png'},'Fixture','test-admin');
  const response=await fetch(base+'/media/'+image.id);
  assert.equal(response.status,200);assert.equal(response.headers.get('Cache-Control'),'public, max-age=31536000, immutable');
  assert.equal(response.headers.get('Content-Type'),'image/webp');
 }finally{await app.close();await rm(directory,{recursive:true,force:true});}
});
