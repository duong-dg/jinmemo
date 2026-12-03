import {BadRequestException} from '@nestjs/common';
import {z} from 'zod';
import {productSchema} from './product.schema';
import {calculateQuote} from '../pricing/pricing';
import {calculateOnlineQuote} from '../pricing/online-discount';

const guestCount=z.number().int().min(0).max(50);
const quantitiesSchema=z.object({ADULT:guestCount.optional(),CHILD:guestCount.optional(),SENIOR:guestCount.optional(),LOCAL_ADULT:guestCount.optional(),LOCAL_CHILD:guestCount.optional(),LOCAL_SENIOR:guestCount.optional()}).strict();
const previewSchema=z.object({quantities:quantitiesSchema.optional(),product:productSchema,variantId:z.string().min(1).max(80),date:z.iso.date(),slotId:z.string().min(1).max(80).optional()}).strict();
/** Calculate only. Never save the draft, reserve stock or create an order. */
export function previewProductPrices(body:unknown,now=Date.now()){
 const parsed=previewSchema.safeParse(body);
 if(!parsed.success)throw new BadRequestException(parsed.error.issues.slice(0,5).map(issue=>issue.path.join('.')+': '+issue.message).join('\n'));
 const {product,variantId,date,slotId}=parsed.data,variant=product.variants.find(row=>row.id===variantId);
 if(!variant)throw new BadRequestException('Gói vé không tồn tại trong bản đang sửa.');
 try{
  const withGuests=parsed.data.quantities!==undefined,quantities=parsed.data.quantities??Object.fromEntries(Object.keys(variant.prices).map(group=>[group,1]));
  const listed=calculateQuote(product,variantId,date,quantities,product.rules,product.closures,slotId,now,withGuests),online=calculateOnlineQuote(product,variantId,date,quantities,product.rules,product.closures,slotId,now,withGuests);
  return {productId:product.id,variantId,date,...(withGuests?{total:listed.total,onlineTotal:online.total,discountTotal:listed.total-online.total,guestCount:listed.lines.reduce((sum,line)=>sum+line.quantity,0)}:{}),...(listed.timeSlot?{timeSlot:listed.timeSlot}:{}),lines:listed.lines.map(line=>{
   const onlinePrice=online.lines.find(row=>row.customerType===line.customerType)!.unitPrice,rule=product.rules.find(row=>row.id===line.ruleId&&row.productId===product.id&&row.variantId===variantId&&row.customerType===line.customerType&&row.startDate<=date&&row.endDate>=date&&(!row.weekdays||row.weekdays.includes(new Date(date+'T00:00:00Z').getUTCDay()||7)));
   return {customerType:line.customerType,...(withGuests?{quantity:line.quantity,listSubtotal:line.subtotal,onlineSubtotal:onlinePrice*line.quantity}:{}),listPrice:line.unitPrice,onlinePrice,discount:line.unitPrice-onlinePrice,ruleId:line.ruleId,...(rule?{rule:{id:rule.id,startDate:rule.startDate,endDate:rule.endDate,priority:rule.priority,...(rule.weekdays?{weekdays:rule.weekdays}:{})}}:{})};
  })};
 }catch(error){throw new BadRequestException(error instanceof Error?error.message:'Không kiểm tra được giá bản đang sửa.');}
}
