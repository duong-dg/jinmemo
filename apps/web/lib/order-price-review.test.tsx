import {test} from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {OrderPriceReview} from '../app/admin/don-hang/order-price-review';

test('historical POS price review accounts for quantity, free tickets and increases',()=>{
  const lines=[{customerType:'ADULT',quantity:2,originalUnitPrice:600000,unitPrice:540000},{customerType:'CHILD',quantity:1,originalUnitPrice:300000,unitPrice:0},{customerType:'SENIOR',quantity:1,originalUnitPrice:400000,unitPrice:450000}];
  const before=JSON.stringify(lines),html=renderToStaticMarkup(<OrderPriceReview channel="POS" lines={lines}/>);
  assert.match(html,/−370\.000đ/);
  assert.match(html,/−120\.000đ/);
  assert.match(html,/−300\.000đ/);
  assert.match(html,/\+50\.000đ/);
  assert.match(html,/600\.000đ/);
  assert.match(html,/chưa trừ giá vốn/);
  assert.equal(JSON.stringify(lines),before);
});

test('regular legacy and online discounted orders do not appear as staff price edits',()=>{
  for(const [channel,lines] of [
    ['POS',[{customerType:'ADULT',quantity:1,unitPrice:500000}]],
    ['POS',[{customerType:'ADULT',quantity:1,unitPrice:500000,originalUnitPrice:500000}]],
    ['WEB',[{customerType:'ADULT',quantity:1,unitPrice:450000,originalUnitPrice:500000}]],
    ['CTV',[{customerType:'ADULT',quantity:1,unitPrice:450000,originalUnitPrice:500000}]],
  ] as const) assert.equal(renderToStaticMarkup(<OrderPriceReview channel={channel} lines={[...lines]}/>),'');
});

test('offsetting edits still remain visible even when the net difference is zero',()=>{
  const html=renderToStaticMarkup(<OrderPriceReview channel="POS" lines={[{customerType:'ADULT',quantity:1,unitPrice:550000,originalUnitPrice:600000},{customerType:'CHILD',quantity:1,unitPrice:350000,originalUnitPrice:300000}]}/>);
  assert.match(html,/Không đổi/);
  assert.match(html,/−50\.000đ/);
  assert.match(html,/\+50\.000đ/);
});
