export type ChecklistPost={title:string;slug:string;excerpt:string;contentHtml:string;seoTitle:string;seoDescription:string;cover:{id:string;alt:string}|null};
export type PostCheck={id:string;ok:boolean;label:string;detail:string;section:'content'|'seo'};
const cleanSpace=(value:string)=>value.replace(/&nbsp;|&#160;|&#xa0;/gi,' ').trim();
/** Local editorial hints, not a search ranking score or a security sanitizer. */
export function postChecklist(post:ChecklistPost){
 const html=post.contentHtml.replace(/<!--[\s\S]*?-->/g,'').replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi,''),text=cleanSpace(html.replace(/<(?:[^"'>]|"[^"]*"|'[^']*')*>/g,' '));
 const images=html.match(/<img\b(?:[^"'>]|"[^"]*"|'[^']*')*>/gi)||[],missingAlt=images.filter(image=>{const match=[...image.matchAll(/\s([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)].find(attribute=>attribute[1].toLowerCase()==='alt');return !match||!cleanSpace(match[2]??match[3]??match[4]??'');}).length;
 const title=post.seoTitle.trim()||post.title.trim(),description=post.seoDescription.trim()||post.excerpt.trim(),headings=(html.match(/<h[23]\b/gi)||[]).length,h1=(html.match(/<h1\b/gi)||[]).length;
 const checks:PostCheck[]=[
  {id:'title',ok:!!title,label:'Tiêu đề chia sẻ',detail:title?'Dùng '+(post.seoTitle.trim()?'tiêu đề SEO đã nhập.':'tiêu đề bài viết làm tiêu đề SEO.'): 'Điền tiêu đề bài viết hoặc tiêu đề SEO.',section:'seo'},
  {id:'description',ok:!!description,label:'Mô tả chia sẻ',detail:description?'Dùng '+(post.seoDescription.trim()?'mô tả SEO đã nhập.':'đoạn giới thiệu làm mô tả SEO.'):'Điền đoạn giới thiệu hoặc mô tả SEO để trang chia sẻ có nội dung mô tả.',section:'seo'},
  {id:'slug',ok:/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(post.slug)&&post.slug.length<=160,label:'Đường dẫn',detail:post.slug?'Kiểm tra đường dẫn: '+post.slug:'Chưa có đường dẫn bài viết.',section:'content'},
  {id:'cover',ok:!!post.cover?.id,label:'Ảnh đại diện',detail:post.cover?.id?'Đã chọn ảnh đại diện dùng khi chia sẻ.':'Chọn ảnh đại diện cho bài viết.',section:'content'},
  {id:'cover-alt',ok:!!post.cover?.id&&!!cleanSpace(post.cover.alt),label:'Mô tả ảnh đại diện',detail:post.cover?.id&&cleanSpace(post.cover.alt)?'Ảnh đại diện đã có mô tả.':'Bổ sung mô tả ngắn về ảnh đại diện.',section:'content'},
  {id:'body',ok:!!text,label:'Nội dung chữ',detail:text?'Đã có nội dung chữ.':'Bài hiện chưa có nội dung chữ; chỉ ảnh hoặc khoảng trắng chưa đủ để xuất bản.',section:'content'},
  {id:'headings',ok:headings>0,label:'Tiêu đề mục trong bài',detail:headings?'Có '+headings+' mục H2/H3.':'Có thể chia bài thành các mục H2/H3 để dễ đọc; bài ngắn không bắt buộc.',section:'content'},
  {id:'images',ok:missingAlt===0,label:'Mô tả ảnh trong bài',detail:missingAlt?missingAlt+'/'+images.length+' ảnh chưa có mô tả. Ảnh trang trí có thể để mô tả trống.':images.length?'Các ảnh trong bài đã có mô tả.':'Bài chưa có ảnh trong nội dung.',section:'content'},
  {id:'h1',ok:h1===0,label:'Tiêu đề chính',detail:h1?'Có '+h1+' thẻ H1 trong nội dung. Trang đã có tiêu đề chính; cân nhắc chuyển các mục này thành H2/H3.':'Nội dung không lặp thẻ H1 của tiêu đề trang.',section:'content'}
 ];
 return {checks,title,description,imageCount:images.length,missingAlt};
}
