import {saleWindowAlerts,type WindowVariant} from './sale-window-alerts';
import {areaSearchText} from './ride-area-search';
import {destinationDescendants,type DestinationNode} from './destinations';
export type ProductListStatus='ACTIVE'|'PUBLISHED'|'DRAFT'|'ARCHIVED';
export type ProductListSort='CURRENT'|'DISPLAY'|'NAME';
type Item={variants?:WindowVariant[];id:string;name:string;slug:string;destination:string;destinationId?:string;type:string;status:string;displayOrder?:number};
export function adminProductList<T extends Item>(items:T[],nodes:DestinationNode[],filters:{status:ProductListStatus;destinationId:string;type:string;query:string;sort:ProductListSort;deadline?:'ALL'|'ENDING'|'EXPIRED'},today?:string){
 const selected=filters.destinationId?destinationDescendants(nodes,filters.destinationId):null,names=new Set(nodes.filter(node=>selected?.has(node.id)).map(node=>areaSearchText(node.name))),words=areaSearchText(filters.query).split(' ').filter(Boolean);
 return items.map((item,index)=>({item,index})).filter(({item})=>{
  if(filters.status==='ACTIVE'?item.status==='ARCHIVED':item.status!==filters.status)return false;
  if(filters.type&&item.type!==filters.type)return false;
  if(filters.deadline&&filters.deadline!=='ALL'){const alerts=saleWindowAlerts(item.variants||[],today);if(filters.deadline==='ENDING'?!alerts.ending.length:!alerts.expired.length)return false;}
  if(selected&&(item.destinationId?!selected.has(item.destinationId):!names.has(areaSearchText(item.destination))))return false;
  const path:string[]=[],seen=new Set<string>();let node=nodes.find(row=>row.id===item.destinationId);
  while(node&&!seen.has(node.id)){seen.add(node.id);path.push(node.name);node=nodes.find(row=>row.id===node!.parentId);}
  const value=areaSearchText([item.name,item.slug,item.destination,...path].join(' '));return words.every(word=>value.includes(word));
 }).sort((a,b)=>{
  const difference=filters.sort==='DISPLAY'?(a.item.displayOrder??10001)-(b.item.displayOrder??10001):filters.sort==='NAME'?a.item.name.localeCompare(b.item.name,'vi'):0;
  return difference||a.index-b.index;
 }).map(({item})=>item);
}
