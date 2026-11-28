import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lookupBundlePayment} from './bundle-payment';

test('bundle payment lookup posts private credentials and accepts only the requested order status',async()=>{
 const code='JB1234567890',accessKey='private-access-key',controller=new AbortController();
 for(const paymentStatus of ['PAID','UNPAID'] as const){
  const request:typeof fetch=async(url,init)=>{
   assert.equal(url,'/api/v1/payments/bundles/lookup');
   assert.equal(init?.method,'POST');assert.equal(init?.cache,'no-store');
   assert.equal(init?.signal,controller.signal);
   assert.deepEqual(JSON.parse(String(init?.body)),{code,accessKey});
   return Response.json({code,paymentStatus});
  };
  assert.equal(await lookupBundlePayment(code,accessKey,controller.signal,request),paymentStatus);
 }
});

test('failed, malformed and unrelated responses cannot mark a bundle paid or expose proxy HTML',async()=>{
 const code='JB1234567890';
 const responses=[
  new Response('<html>Internal Server Error</html>',{status:502}),
  new Response('Internal Server Error'),Response.json(null),
  Response.json({code:'JB0000000000',paymentStatus:'PAID'}),
  Response.json({code,paymentStatus:'SUCCESS'}),
  Response.json({code,paymentStatus:['PAID']}),
  Response.json({code}),
 ];
 for(const response of responses){
  await assert.rejects(lookupBundlePayment(code,'key',undefined,async()=>response),error=>
   error instanceof Error&&!error.message.includes('<html>')&&/payment status/i.test(error.message));
 }
 await assert.rejects(lookupBundlePayment(code,'key',undefined,async()=>{throw new Error('Network unavailable');}));
});
