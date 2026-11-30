import {BadRequestException} from '@nestjs/common';
type Node={id:string;name:string;englishName?:string;parentId?:string|null;status:string};
export function sharedStayDestination<T extends {destinationId?:string;destination:string;destinationEn?:string}>(property:T,nodes:Node[],validate=false):T{
 if(!property.destinationId)return property;
 const node=nodes.find(n=>n.id===property.destinationId);let cursor=node;const seen=new Set<string>();
 while(cursor){
  if(cursor.status!=='ACTIVE'||seen.has(cursor.id))break;
  seen.add(cursor.id);
  if(!cursor.parentId)return {...property,destination:node!.name,destinationEn:node!.englishName||''};
  cursor=nodes.find(n=>n.id===cursor!.parentId);
 }
 if(validate)throw new BadRequestException('Chọn điểm đến đang hoạt động trong danh sách dùng chung.');
 return property;
}
