import {test} from 'node:test';
import assert from 'node:assert/strict';
import {postChecklist,type ChecklistPost} from './post-checklist';
const post=():ChecklistPost=>({title:'Kinh nghiệm Hội An',slug:'kinh-nghiem-hoi-an',excerpt:'Gợi ý lịch trình',contentHtml:'<h2>Lịch trình</h2><p>Nội dung hữu ích.</p><img src="/image" alt="Phố Hội">',cover:{id:'cover',alt:'Ảnh Hội An'},seoTitle:'',seoDescription:''});
test('editorial checks honor title and excerpt fallbacks without requiring duplicate SEO entries',()=>{
 const source=post(),before=structuredClone(source),result=postChecklist(source);assert.equal(result.title,source.title);assert.equal(result.description,source.excerpt);assert.equal(result.checks.every(check=>check.ok),true);assert.deepEqual(source,before);
 const custom=postChecklist({...source,seoTitle:'Tiêu đề riêng',seoDescription:'Mô tả riêng'});assert.equal(custom.title,'Tiêu đề riêng');assert.equal(custom.description,'Mô tả riêng');
});
test('checklist detects missing text, covers, URL, headings and image descriptions without executing HTML',()=>{
 const result=postChecklist({...post(),slug:'Sai URL',cover:null,excerpt:'',contentHtml:'<!-- <h2>Fake</h2> --><script><h2>Fake</h2></script><style>body{}</style><p>&nbsp;&#160;</p><img src=x><img src=x alt=" "><img src=x data-alt="not alt"><img src=x alt=valid><img src=x alt="A > B">'});
 assert.equal(result.imageCount,5);assert.equal(result.missingAlt,3);for(const id of ['description','slug','cover','cover-alt','body','headings','images'])assert.equal(result.checks.find(check=>check.id===id)!.ok,false,id);
 assert.equal(postChecklist({...post(),contentHtml:'<h1>Trùng tiêu đề chính</h1>'}).checks.find(check=>check.id==='h1')!.ok,false);
});
