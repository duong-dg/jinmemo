import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readStaySearch,staySearchParams} from './stay-search';
test('public stay search round trips filters without private or unknown URL data',()=>{
 const input={checkIn:'2099-06-01',checkOut:'2099-06-05',rooms:2,adults:3,children:1,query:'Hội An & Đà Nẵng'};
 const params=staySearchParams({...input,email:'private@example.test',accessKey:'private',locale:'en'} as typeof input);
 assert.deepEqual(readStaySearch(params,'2099-05-01'),input);assert.doesNotMatch(params.toString(),/private|accessKey|locale|email/);
 assert.equal(readStaySearch(new URLSearchParams('email=private@example.test')),null);
});
test('search URLs clamp counts, reject impossible dates and limit long searches',()=>{
 const value=readStaySearch(new URLSearchParams({checkIn:'2099-02-30',checkOut:'2000-01-01',rooms:'999',adults:'bad',children:'-1',query:'x'.repeat(150)}),'2099-02-01')!;
 assert.deepEqual({...value,query:''},{checkIn:'2099-02-01',checkOut:'2099-02-02',rooms:20,adults:2,children:0,query:''});assert.equal(value.query.length,120);
 assert.equal(readStaySearch(new URLSearchParams('rooms='),'2099-02-01')!.rooms,1);
});
