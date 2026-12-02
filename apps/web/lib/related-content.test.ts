import {test} from 'node:test';
import assert from 'node:assert/strict';
import {filterRelatedContent,updateRelatedSelection} from './related-content';

test('related content filters support accents, word order and selected-only without dropping saved unavailable IDs',()=>{
 const options=[{id:'ride',name:'Hội An → Đà Nẵng',detail:'Xe 7 chỗ · Xe riêng'},{id:'ticket',name:'Ký Ức Hội An',detail:'Bản nháp'},{id:'bana',name:'Bà Nà Hills'}],selected=['ride','missing'],before=JSON.stringify({options,selected});
 assert.deepEqual(filterRelatedContent(options,'7 nang da',selected).map(row=>row.id),['ride']);assert.deepEqual(filterRelatedContent(options,'ky uc',selected).map(row=>row.id),['ticket']);assert.deepEqual(filterRelatedContent(options,'',selected,true).map(row=>row.id),['ride']);assert.deepEqual(filterRelatedContent(options,'bana',selected,true),[]);
 assert.equal(JSON.stringify({options,selected}),before);
});

test('selection enforces caps while allowing removal, replacement and retaining unavailable items on unrelated edits',()=>{
 for(const limit of [12,24]){
  const selected=Array.from({length:limit},(_,index)=>'item-'+index),before=[...selected];
  assert.deepEqual(updateRelatedSelection(selected,'new',true,limit),before);assert.deepEqual(updateRelatedSelection(selected,'item-0',true,limit),before);
  const removed=updateRelatedSelection(selected,'item-0',false,limit),replaced=updateRelatedSelection(removed,'new',true,limit);
  assert.equal(replaced.length,limit);assert.equal(replaced.includes('new'),true);assert.equal(replaced.includes('item-0'),false);assert.deepEqual(selected,before);
 }
 assert.deepEqual(updateRelatedSelection(['missing','a'],'b',true,12),['missing','a','b']);assert.deepEqual(updateRelatedSelection(['missing','a'],'missing',false,12),['a']);assert.deepEqual(updateRelatedSelection(['a','a'],'b',true,12),['a','b']);
});
