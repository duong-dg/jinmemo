import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contactPhoneInput,optionalContactPhoneInput,contactEmailInput} from './contact-input';

test('contact phone accepts national Vietnam, landline and explicit international numbers',()=>{
  for(const phone of ['0901234567','+84 (901) 234-567','02438252666','+1 213 373 4253','+44 20 7946 0018','0084 901234567'])assert.ok(contactPhoneInput.safeParse(phone).success,phone);
  for(const phone of ['12345678','0000000000','090123456','09012345678','+84 111234567','+999123456789','Call 0901234567','+1 123 456 7890','0901234567 ext 123','-'.repeat(12)])assert.equal(contactPhoneInput.safeParse(phone).success,false,phone);
  assert.ok(optionalContactPhoneInput.safeParse('   ').success);
  assert.equal(contactPhoneInput.safeParse('').success,false);
  assert.equal(optionalContactPhoneInput.safeParse('123').success,false);
  assert.equal(contactPhoneInput.parse(' 0901234567 '),'0901234567','validation must not rewrite historical phone representations');
});
test('contact email trims whitespace but rejects malformed and injected addresses',()=>{
  assert.equal(contactEmailInput.parse(' guest+ticket@example.com '),'guest+ticket@example.com');
  for(const email of ['bad','a@','a@@gmail.com','a b@gmail.com','a..b@gmail.com','a@gmail..com','a@gmail.com\r\nBcc:bad@example.com'])assert.equal(contactEmailInput.safeParse(email).success,false,email);
});
