import {test} from 'node:test';
import assert from 'node:assert/strict';
import {phoneCountries,searchPhoneCountries} from './phone-countries';
test('country picker finds calling codes, ISO and both languages without Vietnamese accents',()=>{
 const countries=phoneCountries();assert.equal(countries[0].code,'VN');
 for(const query of ['+84','84','0084','viet nam','Vietnam'])assert.deepEqual(searchPhoneCountries(countries,query).map(c=>c.code),['VN'],query);
 for(const query of ['duc','Đức','Germany','DE'])assert.ok(searchPhoneCountries(countries,query).some(c=>c.code==='DE'),query);
 assert.ok(searchPhoneCountries(countries,'+1').some(c=>c.code==='US'));
 assert.ok(searchPhoneCountries(countries,'+1').some(c=>c.code==='CA'));
 assert.ok(searchPhoneCountries(countries,'United Kingdom').some(c=>c.code==='GB'));
 assert.deepEqual(searchPhoneCountries(countries,'not-a-country'),[]);
 assert.equal(searchPhoneCountries(countries,'  ').length,countries.length);
 assert.equal(phoneCountries(true).find(c=>c.code==='VN')?.name,'Vietnam');
});
