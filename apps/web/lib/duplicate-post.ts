type Translation={slug?:string;title:string;excerpt:string;contentHtml:string;seoTitle:string;seoDescription:string;category?:string};
type Source={id:string;slug:string;title:string;excerpt:string;contentHtml:string;cover:{id:string;alt:string}|null;category:string;author:string;seoTitle:string;seoDescription:string;relatedProductIds:string[];relatedRideIds?:string[];english?:Translation};
function copySlug(slug:string,id:string){const suffix='-ban-sao-'+id.replace(/-/g,'').slice(0,12);return slug.slice(0,160-suffix.length).replace(/-+$/,'')+suffix;}
export function duplicatePost(source:Source,makeId:()=>string=()=>crypto.randomUUID()){
 const id=makeId(),copy=structuredClone(source),suffix=' (bản sao)';
 return {id,slug:copySlug(copy.slug,id),title:copy.title.slice(0,200-suffix.length)+suffix,excerpt:copy.excerpt,contentHtml:copy.contentHtml,cover:copy.cover,category:copy.category,author:copy.author,seoTitle:'',seoDescription:copy.seoDescription,relatedProductIds:copy.relatedProductIds,relatedRideIds:copy.relatedRideIds||[],status:'DRAFT' as const,publishedAt:null,featured:false,version:0,
  ...(copy.english?{english:{title:copy.english.title.slice(0,193)+' (copy)',excerpt:copy.english.excerpt,contentHtml:copy.english.contentHtml,seoTitle:'',seoDescription:copy.english.seoDescription,category:copy.english.category||'',status:'DRAFT' as const,slug:copySlug(copy.english.slug||copy.slug,id)}}:{})};
}
