import {test} from 'node:test';
import assert from 'node:assert/strict';
import {duplicatePost} from '../../../web/lib/duplicate-post';
import {postSchema} from './content.schema';

test('copying a published or scheduled post creates a private draft with fresh URLs and no inherited analytics',()=>{
 const source=postSchema.parse({id:'11111111-1111-4111-8111-111111111111',slug:'kinh-nghiem-hoi-an',title:'Kinh nghiệm Hội An',excerpt:'Giới thiệu',contentHtml:'<h2>Lịch trình</h2><p>Nội dung và ảnh</p>',cover:{id:'22222222-2222-4222-8222-222222222222',alt:'Ảnh Hội An'},category:'Du lịch',author:'JinMemo',status:'PUBLISHED',publishedAt:'2099-01-01T00:00:00Z',featured:true,seoTitle:'SEO gốc',seoDescription:'Mô tả SEO',relatedProductIds:['ticket'],relatedRideIds:['ride/PRIVATE'],version:7,english:{slug:'hoi-an-guide',title:'Hoi An guide',excerpt:'Intro',contentHtml:'<p>English body</p>',seoTitle:'Original SEO',seoDescription:'Description',status:'PUBLISHED',sourceHash:'a'.repeat(64)}}),before=structuredClone(source);
 const copy=duplicatePost({...source,views:1000,updatedAt:'2026-12-01',history:['old']} as typeof source,()=> '33333333-3333-4333-8333-333333333333');
 assert.equal(postSchema.safeParse(copy).success,true);assert.notEqual(copy.id,source.id);assert.notEqual(copy.slug,source.slug);assert.equal(copy.status,'DRAFT');assert.equal(copy.publishedAt,null);assert.equal(copy.featured,false);assert.equal(copy.version,0);assert.equal(copy.seoTitle,'');
 assert.equal(copy.title,'Kinh nghiệm Hội An (bản sao)');assert.equal(copy.contentHtml,source.contentHtml);assert.deepEqual(copy.relatedProductIds,['ticket']);assert.deepEqual(copy.relatedRideIds,['ride/PRIVATE']);
 assert.equal(copy.english!.status,'DRAFT');assert.notEqual(copy.english!.slug,source.english!.slug);assert.equal(copy.english!.contentHtml,source.english!.contentHtml);assert.equal('sourceHash' in copy.english!,false);
 for(const key of ['views','updatedAt','history'])assert.equal(key in copy,false);
 copy.cover!.alt='Changed';copy.relatedProductIds.push('new');copy.relatedRideIds.push('new');copy.english!.contentHtml='Changed';assert.deepEqual(source,before);
 const another=duplicatePost(source);assert.notEqual(another.slug,copy.slug);
});

test('post copy bounds titles and URLs and leaves absent translations absent',()=>{
 const source=postSchema.parse({id:'11111111-1111-4111-8111-111111111111',slug:'a'.repeat(160),title:'A'.repeat(200),excerpt:'',contentHtml:'',category:'Cẩm nang',author:'JinMemo',status:'DRAFT',version:1});
 const bilingual=duplicatePost({...source,english:{title:'A'.repeat(200),excerpt:'',contentHtml:'',seoTitle:'',seoDescription:''}});assert.ok(bilingual.english!.slug);assert.equal(bilingual.english!.title.length,200);assert.equal(postSchema.safeParse(bilingual).success,true);
 const copy=duplicatePost(source);assert.equal(copy.title.length,200);assert.ok(copy.slug.length<=160);assert.equal('english' in copy,false);assert.equal(postSchema.safeParse(copy).success,true);
});
