import {test} from 'node:test';
import assert from 'node:assert/strict';
import {NextRequest} from 'next/server';
import {proxy} from '../proxy';
import {isPrivatePage} from './private-pages';

test('private pages in both languages deny framing and caching without blocking public product SEO',()=>{
 const privatePaths=['/admin','/admin/bai-viet/xem-truoc/123','/jinmemo-'+'a'.repeat(24),'/quay','/quay/ban-xe','/ctv','/gio-hang','/dat-ve','/nhan-ve','/tra-cuu','/chot-don','/dat-phong/tra-cuu','/thanh-toan/paypal','/en/checkout','/en/gio-hang','/en/stays/booking','/en/tra-cuu'];
 for(const path of privatePaths){
  assert.equal(isPrivatePage(path),true,path);
  const response=proxy(new NextRequest('https://jinmemo.example.test'+path+'?code=private-code'));
  assert.equal(response.headers.get('X-Frame-Options'),'DENY',path);
  assert.equal(response.headers.get('Content-Security-Policy'),"frame-ancestors 'none'");
  assert.equal(response.headers.get('Cache-Control'),'private, no-store');
  assert.equal(response.headers.get('Referrer-Policy'),'no-referrer');
  assert.match(response.headers.get('X-Robots-Tag')||'',/noindex/);
 }
 for(const path of ['/','/en','/ve/ky-uc-hoi-an','/en/blog/hoi-an','/qua-luu-niem','/en/souvenirs','/dat-xe','/dat-phong/hotel-one','/en/stays/hotel-one','/trang/chinh-sach','/admin-guide']){
  assert.equal(isPrivatePage(path),false,path);
  const response=proxy(new NextRequest('https://jinmemo.example.test'+path));
  assert.equal(response.headers.get('Cache-Control'),null,path);
  assert.equal(response.headers.get('X-Robots-Tag'),null,path);
 }
 const english=proxy(new NextRequest('https://jinmemo.example.test/en/checkout'));
 assert.equal(english.headers.get('x-middleware-request-x-jinmemo-locale'),'en');
});
