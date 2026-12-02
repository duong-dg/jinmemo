type VariantSource={id:string;name:string;timeSlots?:{id:string}[];schedulePeriods?:{id:string;timeSlots:{id:string}[]}[]};
type ProductSource={id:string;variants:VariantSource[];rules:{id:string;productId:string;variantId:string}[];closures:{productId:string;variantId?:string}[];english?:{name?:string;variants?:{id:string;name:string}[]}};

function copyName(name:string,existing:string[],english=false){
 for(let number=1;;number++){
  const suffix=english?` (copy${number>1?' '+number:''})`:` (bản sao${number>1?' '+number:''})`,candidate=name.slice(0,100-suffix.length).trimEnd()+suffix;
  if(!existing.includes(candidate))return candidate;
 }
}

export function duplicateVariant<T extends ProductSource>(source:T,sourceId:string,makeId:()=>string=()=>crypto.randomUUID()){
 const index=source.variants.findIndex(variant=>variant.id===sourceId);
 if(index<0)throw new Error('Không tìm thấy gói cần sao chép.');
 if(source.variants.length>=30)throw new Error('Sản phẩm đã có tối đa 30 gói.');
 const rules=source.rules.filter(rule=>rule.variantId===sourceId),closures=source.closures.filter(closure=>closure.variantId===sourceId);
 if(source.rules.length+rules.length>1000)throw new Error('Sao chép sẽ vượt giới hạn 1000 dòng lịch giá. Giảm lịch giá trước khi sao chép.');
 if(source.closures.length+closures.length>500)throw new Error('Sao chép sẽ vượt giới hạn 500 dòng khóa ngày. Giảm ngày khóa trước khi sao chép.');
 const product=structuredClone(source),variant=structuredClone(product.variants[index]);
 variant.id=makeId();variant.name=copyName(variant.name,product.variants.map(row=>row.name));
 if(variant.timeSlots)variant.timeSlots=variant.timeSlots.map(slot=>({...slot,id:makeId()}));
 if(variant.schedulePeriods)variant.schedulePeriods=variant.schedulePeriods.map(period=>({...period,id:makeId(),timeSlots:period.timeSlots.map(slot=>({...slot,id:makeId()}))}));
 product.variants.splice(index+1,0,variant);
 product.rules.push(...structuredClone(rules).map(rule=>({...rule,id:makeId(),productId:product.id,variantId:variant.id})));
 product.closures.push(...structuredClone(closures).map(closure=>({...closure,productId:product.id,variantId:variant.id})));
 const translatedIndex=product.english?.variants?.findIndex(row=>row.id===sourceId)??-1;
 if(translatedIndex>=0&&product.english?.variants){const translated=structuredClone(product.english.variants[translatedIndex]);translated.id=variant.id;translated.name=copyName(translated.name,product.english.variants.map(row=>row.name),true);product.english.variants.splice(translatedIndex+1,0,translated);}
 return {product,variantId:variant.id,name:variant.name};
}
