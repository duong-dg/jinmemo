import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sharedStayDestination} from './stay-destination';
import 'reflect-metadata';
import {randomUUID} from 'node:crypto';
import {newDb} from 'pg-mem';
import {Test} from '@nestjs/testing';
import {AppModule} from '../app.module';
import {StaysService} from './stays.module';
import {DestinationsService} from '../destinations/destinations.module';
test('stays reuse shared destination translations, preserve legacy text and reject inactive or broken trees',()=>{
 const root={id:'root',name:'Việt Nam',status:'ACTIVE',parentId:null},child={id:'child',name:'Hội An',englishName:'Hoi An',status:'ACTIVE',parentId:'root'},old={destination:'Tên cũ',destinationEn:'Old name',address:'12 Street'};
 assert.equal(sharedStayDestination(old,[]),old);
 const linked={...old,destinationId:'child'};assert.deepEqual(sharedStayDestination(linked,[root,child],true),{...linked,destination:'Hội An',destinationEn:'Hoi An'});
 assert.equal(sharedStayDestination(linked,[root,{...child,englishName:'Updated English'}]).destinationEn,'Updated English');
 for(const nodes of [[],[child],[{...root,status:'ARCHIVED'},child],[root,{...child,parentId:'child'}]])assert.throws(()=>sharedStayDestination(linked,nodes,true),/đang hoạt động/);
 assert.deepEqual(sharedStayDestination(linked,[]),linked);
 assert.equal(sharedStayDestination(linked,[root,{...child,englishName:''}],true).destinationEn,'');
});
test('hotel saves use the ticket dictionary and follow renamed translations without rewriting stored hotels',async()=>{
 process.env.NODE_ENV='test';process.env.SEED_DEMO_DATA='false';process.env.ADMIN_EMAIL='shared-stay@example.test';process.env.ADMIN_PASSWORD='shared-stay-fixture-password';
 const pool=new(newDb({noAstCoverageCheck:true}).adapters.createPg().Pool)(),module=await Test.createTestingModule({imports:[AppModule]}).overrideProvider('DB_POOL').useValue(pool).compile(),app=module.createNestApplication();
 try{await app.init();const destinations=module.get(DestinationsService),stays=module.get(StaysService),destinationId=randomUUID();
  let node=(await destinations.save({id:destinationId,name:'Hội An',englishName:'Hoi An',slug:'shared-stay-hoi-an',parentId:null,status:'ACTIVE',version:0},'fixture'))!;
  const hotel=await stays.save({id:randomUUID(),version:0,slug:'shared-stay-hotel',name:'Hotel',destinationId,destination:'Wrong name',destinationEn:'Wrong English',address:'Private hotel address',status:'DRAFT',rooms:[]},'fixture');
  assert.equal(hotel!.destination,'Hội An');assert.equal(hotel!.destinationEn,'Hoi An');
  const before=(await pool.query('SELECT data,version FROM jinmemo_stays WHERE id=$1',[hotel!.id])).rows[0];
  node=(await destinations.save({...node,englishName:'Updated Hoi An'},'fixture'))!;
  assert.equal((await stays.properties())[0].destinationEn,'Updated Hoi An');assert.deepEqual((await pool.query('SELECT data,version FROM jinmemo_stays WHERE id=$1',[hotel!.id])).rows[0],before);
  await assert.rejects(()=>destinations.save({...node,status:'ARCHIVED'},'fixture'),/cơ sở lưu trú/);
  const {updatedAt,...editable}=hotel!;await assert.rejects(()=>stays.save({...editable,version:1,destinationId:randomUUID()},'fixture'),/đang hoạt động/);
 }finally{await app.close();}
});
