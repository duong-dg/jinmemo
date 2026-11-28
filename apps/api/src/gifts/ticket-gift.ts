import {matchesGiftScope} from './gift-scope';
import {randomUUID} from 'node:crypto';
import type {PoolClient} from 'pg';
export async function ticketGiftEligibility(db:Pick<PoolClient,'query'>,data:any){
 const required=Number(data.promotionMinTickets)||0;
 const rows=(await db.query('SELECT o.snapshot,o.booking_status,o.payment_status,a.order_id AS archived FROM jinmemo_cart_orders m JOIN jinmemo_orders o ON o.id=m.order_id LEFT JOIN jinmemo_order_archives a ON a.order_id=o.id WHERE m.cart_id=$1',[data.promotionCartId])).rows;
 const adults=rows.filter(order=>!order.archived&&order.booking_status==='CONFIRMED'&&['PAID','CREDIT'].includes(order.payment_status)&&matchesGiftScope({productIds:data.promotionProductIds,packageRules:data.promotionPackageRules},order.snapshot)).reduce((sum,order)=>sum+order.snapshot.lines.filter((line:{customerType:string})=>['ADULT','LOCAL_ADULT'].includes(line.customerType)).reduce((n:number,line:{quantity:number})=>n+line.quantity,0),0);
 return{eligible:required>0&&adults>=required,paidAdults:adults,requiredAdults:required};
}
/** Called inside the cart transaction: a retry never reserves the gift twice. */
export async function reserveTicketGift(db:PoolClient,cart:{id:string;code:string;channel:string;counterId?:string;contact:{name:string;phone:string};items:{productId:string;variantId?:string;quantities:Record<string,number|undefined>}[]}){
 await db.query("SELECT id FROM jinmemo_migrations WHERE id='gift_shop_lock' FOR UPDATE");
 const row=(await db.query("SELECT data FROM jinmemo_settings WHERE id='gifts'")).rows[0],features=(await db.query("SELECT data FROM jinmemo_settings WHERE id='features'")).rows[0];
 if(!row?.data.enabled||features&& !features.data.giftsEnabled)return;
 const config=row.data,today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const eligible=(config.promotions||[]).filter((p:any)=>p.enabled&&p.channels.includes(cart.channel)&&(!p.startDate||p.startDate<=today)&&(!p.endDate||p.endDate>=today)&&cart.items.filter(line=>matchesGiftScope(p,line)).reduce((sum:number,line:any)=>sum+Object.entries(line.quantities).filter(([type])=>['ADULT','LOCAL_ADULT'].includes(type)).reduce((n,[,value])=>n+Number(value||0),0),0)>=p.minTickets).sort((a:any,b:any)=>b.minTickets-a.minTickets);
 for(const promo of eligible){
  if(promo.maxUses){const used=Number((await db.query("SELECT count(*) AS total FROM jinmemo_gift_orders WHERE status<>'CANCELLED' AND data->>'promotionId'=$1",[promo.id])).rows[0].total);if(used>=promo.maxUses)continue;}
  const product=config.items.find((item:any)=>promo.giftIds.includes(item.id)&&item.active&&(item.unlimitedStock||item.stock>0));if(!product)continue;
  const option=product.options?.[0],code='JM-G'+randomUUID().replace(/-/g,'').slice(0,12).toUpperCase();
  const counter=cart.counterId?(await db.query('SELECT data FROM jinmemo_counters WHERE id=$1',[cart.counterId])).rows[0]?.data:undefined;
  const event=config.ticketPickup?.address&&cart.items.some(line=>config.ticketPickup.productIds.includes(line.productId))?config.ticketPickup:undefined;
  const data={name:cart.contact.name,phone:cart.contact.phone,fulfillment:'PICKUP',pickupCounterName:counter?.name||event?.name||'Liên hệ JinMemo để nhận quà',address:counter?.address||event?.address||'',total:0,shippingFee:0,promotionId:promo.id,promotionName:promo.name,promotionCartId:cart.id,ticketCartCode:cart.code,promotionMinTickets:promo.minTickets,promotionAdultsOnly:true,promotionProductIds:promo.productIds||[],promotionPackageRules:promo.packageRules||[],lines:[{id:option?.id||product.id,parentId:product.id,name:product.name+(option?' · '+option.name:''),optionName:option?.name,imageId:option?.imageId||product.imageId,originalPrice:product.price,nameEn:(product.nameEn||product.name)+(option?' · '+(option.nameEn||option.name):''),quantity:1,price:0}]};
  if(!product.unlimitedStock){product.stock--;await db.query("UPDATE jinmemo_settings SET data=$1,version=version+1 WHERE id='gifts'",[JSON.stringify(config)]);}
  await db.query('INSERT INTO jinmemo_gift_orders(id,code,data)VALUES($1,$2,$3)',[cart.id,code,JSON.stringify(data)]);
  await db.query('INSERT INTO jinmemo_admin_notifications(kind,code,href)VALUES($1,$2,$3)',['GIFT',code,'/admin/qua-luu-niem/don-ban?order='+code]);return;
 }
}
/** Reconcile only an unfulfilled gift, using the promotion saved with the order. */
export async function releaseIneligibleTicketGift(db:PoolClient,orderId:string,actor:string){
 const member=(await db.query('SELECT cart_id FROM jinmemo_cart_orders WHERE order_id=$1',[orderId])).rows[0];if(!member)return;
 await db.query("SELECT id FROM jinmemo_migrations WHERE id='gift_shop_lock' FOR UPDATE");
 const gift=(await db.query('SELECT id,status,data FROM jinmemo_gift_orders WHERE id=$1 FOR UPDATE',[member.cart_id])).rows[0];
 if(!gift||gift.status!=='PENDING'||gift.data.promotionCartId!==member.cart_id)return;
 const rows=(await db.query('SELECT o.snapshot,o.booking_status,a.order_id AS archived FROM jinmemo_cart_orders m JOIN jinmemo_orders o ON o.id=m.order_id LEFT JOIN jinmemo_order_archives a ON a.order_id=o.id WHERE m.cart_id=$1',[member.cart_id])).rows;
 const count=rows.filter(row=>!row.archived&&row.booking_status==='CONFIRMED'&&matchesGiftScope({productIds:gift.data.promotionProductIds,packageRules:gift.data.promotionPackageRules},row.snapshot)).reduce((sum,row)=>sum+row.snapshot.lines.filter((line:{customerType:string})=>['ADULT','LOCAL_ADULT'].includes(line.customerType)).reduce((n:number,line:{quantity:number})=>n+line.quantity,0),0);
 if(count>=gift.data.promotionMinTickets)return;
 await cancelTicketGift(db,gift,actor,'Đơn vé không còn đủ điều kiện nhận quà.');
}
export async function cancelTicketGift(db:PoolClient,gift:any,actor:string,reason:string,kind?:string){
 const setting=(await db.query("SELECT data FROM jinmemo_settings WHERE id='gifts'")).rows[0];
 if(setting){const config=setting.data;for(const product of config.items){if(product.unlimitedStock)continue;product.stock+=gift.data.lines.filter((line:{id:string;parentId?:string})=>(line.parentId||line.id)===product.id).reduce((sum:number,line:{quantity:number})=>sum+line.quantity,0);}await db.query("UPDATE jinmemo_settings SET data=$1,version=version+1 WHERE id='gifts'",[JSON.stringify(config)]);}
 await db.query("UPDATE jinmemo_gift_orders SET status='CANCELLED',data=$2 WHERE id=$1",[gift.id,JSON.stringify({...gift.data,cancellationReason:reason,...(kind?{cancellationKind:kind}:{})})]);
 await db.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'gift.promotion.auto_cancel',gift.id]);
}
