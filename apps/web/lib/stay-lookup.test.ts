import {test} from 'node:test';
import assert from 'node:assert/strict';
import {restoreStayLookup,stayLookupIdentity,validStayLookup} from './stay-lookup';

test('stay lookup restores only validated credentials and never falls back from a broken private link to another order',()=>{
 const code='JH0123456789',accessKey='a'.repeat(64),saved=JSON.stringify({code:'JHABCDEF0123',email:'other@example.test'});
 assert.deepEqual(restoreStayLookup('#'+code+':'+accessKey,saved),{code,accessKey});
 for(const fragment of ['#bad','#'+code+':bad','#'+code+':'+accessKey+':extra','#'+code])assert.equal(restoreStayLookup(fragment,saved),null);
 assert.deepEqual(restoreStayLookup('',saved),{code:'JHABCDEF0123',email:'other@example.test'});
 for(const value of [null,{}, {code:'JHbad',email:'a@example.test'},{code,email:'bad'},{code,accessKey:'bad',email:'a@example.test'},{code,accessKey:12}])assert.equal(validStayLookup(value),null);
 assert.equal(restoreStayLookup('','not json'),null);
 assert.deepEqual(validStayLookup({code,email:' Guest@Example.test '}),{code,email:'guest@example.test'});
});
test('same booking code with different lookup credentials has a different result identity',()=>{
 const code='JH0123456789';
 assert.notEqual(stayLookupIdentity({code,accessKey:'a'.repeat(64)}),stayLookupIdentity({code,accessKey:'b'.repeat(64)}));
 assert.notEqual(stayLookupIdentity({code,email:'first@example.test'}),stayLookupIdentity({code,email:'second@example.test'}));
 assert.equal(stayLookupIdentity({code,email:' Guest@Example.test '}),stayLookupIdentity({code,email:'guest@example.test'}));
 assert.equal(stayLookupIdentity(null),'');
});
