import {areaSearchText} from './ride-area-search';
export type AdminPostStatus='ACTIVE'|'DRAFT'|'PUBLISHED'|'SCHEDULED'|'TRASH';
export type AdminPostSort='UPDATED'|'VIEWS'|'TITLE';
type Row={id:string;title:string;slug:string;category:string;author:string;status:string;publishedAt:string|null;updatedAt?:string;featured?:boolean;views?:number};
export function adminPostList<T extends Row>(posts:T[],filters:{status:AdminPostStatus;category:string;featuredOnly:boolean;query:string;sort:AdminPostSort},now=Date.now()){
 const words=areaSearchText(filters.query).split(' ').filter(Boolean);
 return posts.map((post,index)=>({post,index})).filter(({post})=>{
  const scheduled=post.status==='PUBLISHED'&&!!post.publishedAt&&Date.parse(post.publishedAt)>now;
  if(filters.status==='ACTIVE'?post.status==='TRASH':filters.status==='SCHEDULED'?!scheduled:filters.status==='PUBLISHED'?(post.status!=='PUBLISHED'||scheduled):post.status!==filters.status)return false;
  if(filters.category&&post.category!==filters.category||filters.featuredOnly&&!post.featured)return false;
  const value=areaSearchText([post.title,post.slug,post.category,post.author].join(' '));
  return words.every(word=>value.includes(word));
 }).sort((a,b)=>{
  const difference=filters.sort==='VIEWS'?(b.post.views||0)-(a.post.views||0):filters.sort==='TITLE'?a.post.title.localeCompare(b.post.title,'vi'):((Date.parse(b.post.updatedAt||'')||0)-(Date.parse(a.post.updatedAt||'')||0));
  return difference||a.index-b.index;
 }).map(({post})=>post);
}
