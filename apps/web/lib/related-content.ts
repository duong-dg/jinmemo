import {areaSearchText} from './ride-area-search';
export type RelatedContentOption={id:string;name:string;detail?:string;searchText?:string};
export function filterRelatedContent<T extends RelatedContentOption>(options:T[],query:string,selected:string[],selectedOnly=false){
 const words=areaSearchText(query).split(' ').filter(Boolean),ids=new Set(selected);
 return options.filter(option=>(!selectedOnly||ids.has(option.id))&&words.every(word=>areaSearchText([option.name,option.detail||'',option.searchText||''].join(' ')).includes(word)));
}
export function updateRelatedSelection(selected:string[],id:string,checked:boolean,limit:number){
 const ids=[...new Set(selected)];
 if(!checked)return ids.filter(value=>value!==id);
 if(ids.includes(id)||ids.length>=limit)return ids;
 return [...ids,id];
}
