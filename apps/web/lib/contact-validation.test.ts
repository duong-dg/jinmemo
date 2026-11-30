import {test} from 'node:test';
import assert from 'node:assert/strict';
import {contactPhone,contactPhoneError,emailSuggestion} from './contact-validation';

test('phone field normalizes national input using the selected country and recognizes pasted international numbers',()=>{
  assert.equal(contactPhone('0901 234 567')?.number,'+84901234567');
  assert.equal(contactPhone('0084 901234567')?.number,'+84901234567');
  assert.equal(contactPhone('(213) 373-4253','US')?.number,'+12133734253');
  assert.equal(contactPhone('+44 20 7946 0018','VN')?.country,'GB');
  assert.equal(contactPhone('020 7946 0018','GB')?.number,'+442079460018');
  assert.ok(contactPhoneError('12345678'));
  assert.ok(contactPhoneError('09012345678',true));
  assert.equal(contactPhoneError('',false,false),'');
  assert.ok(contactPhoneError(''));
  assert.equal(contactPhone('Call 0901234567'),null);
});
test('email typo hints never rewrite the address or suggest changes to valid custom domains',()=>{
  assert.equal(emailSuggestion('guest@gmail.con'),'guest@gmail.com');
  for(const email of ['guest@jinmemo.com','guest@gmail.com','bad','guest@company.co'])assert.equal(emailSuggestion(email),'');
});
