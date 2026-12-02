import {test} from 'node:test';
import assert from 'node:assert/strict';
import {adminPostList} from './admin-post-list';

test('admin post filters distinguish drafts, scheduled, public and trash at the publication boundary',()=>{
 const now=Date.parse('2026-12-02T05:00:00Z'),base={title:'Kinh nghiệm Hội An',slug:'hoi-an',category:'Du lịch',author:'JinMemo',publishedAt:null,updatedAt:'2026-12-01T00:00:00Z'},posts=[{...base,id:'draft',status:'DRAFT',featured:true,views:50},{...base,id:'live',status:'PUBLISHED',publishedAt:'2026-12-02T05:00:00Z',views:100},{...base,id:'scheduled',status:'PUBLISHED',publishedAt:'2026-12-02T05:00:01Z',featured:true,views:0},{...base,id:'trash',status:'TRASH',views:500}],filters={status:'ACTIVE' as const,category:'',featuredOnly:false,query:'',sort:'UPDATED' as const},before=JSON.stringify(posts);
 assert.deepEqual(adminPostList(posts,filters,now).map(row=>row.id),['draft','live','scheduled']);
 for(const [status,ids] of [['DRAFT',['draft']],['PUBLISHED',['live']],['SCHEDULED',['scheduled']],['TRASH',['trash']]] as const)assert.deepEqual(adminPostList(posts,{...filters,status},now).map(row=>row.id),ids);
 assert.deepEqual(adminPostList(posts,{...filters,featuredOnly:true,query:'HOI AN jinmemo'},now).map(row=>row.id),['draft','scheduled']);
 assert.equal(adminPostList(posts,{...filters,category:'Khác'},now).length,0);assert.equal(adminPostList(posts,{...filters,query:'không tồn tại'},now).length,0);
 assert.deepEqual(adminPostList(posts,{...filters,sort:'VIEWS'},now).map(row=>row.id),['live','draft','scheduled']);assert.equal(JSON.stringify(posts),before);
});

test('sorts use saved views or update times and do not mix scheduled posts into published ones',()=>{
 const base={slug:'slug',category:'Tour',author:'Admin',status:'PUBLISHED',publishedAt:null},posts=[{...base,id:'b',title:'Bài B',views:4,updatedAt:'2026-01-01'},{...base,id:'a',title:'Bài A',views:4,updatedAt:'2026-12-01'},{...base,id:'c',title:'Bài C'}],filters={status:'PUBLISHED' as const,category:'Tour',featuredOnly:false,query:'',sort:'UPDATED' as const};
 assert.deepEqual(adminPostList(posts,filters).map(row=>row.id),['a','b','c']);assert.deepEqual(adminPostList(posts,{...filters,sort:'TITLE'}).map(row=>row.id),['a','b','c']);assert.deepEqual(adminPostList(posts,{...filters,sort:'VIEWS'}).map(row=>row.id),['b','a','c']);
});
