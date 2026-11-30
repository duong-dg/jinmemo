import {contactPhoneInput} from '../http/contact-input';
import {ticketGiftEligibility} from './ticket-gift';
import {GiftExpiry} from './gift-expiry';
import {giftOrderFilter} from './gift-order-search';
import {FeaturesService} from '../content/features.module';
import {BadRequestException,Body,ConflictException,Controller,ForbiddenException,Get,Injectable,Module,NotFoundException,Param,Post,Query,Req,Res,UseGuards} from '@nestjs/common';
import {randomUUID,createHash} from 'node:crypto';
import type {Request,Response} from 'express';
import {z} from 'zod';
import {AdminGuard,AuthModule} from '../admin/auth.module';
import {DatabaseService} from '../database/database.module';
import {RequestLimit} from '../http/request-limit';

const item=z.object({id:z.uuid(),name:z.string().trim().min(1).max(150),description:z.string().max(2000),nameEn:z.string().trim().max(150).optional(),descriptionEn:z.string().max(2000).optional(),imageId:z.uuid().optional(),galleryIds:z.array(z.uuid()).max(20).default([]),price:z.number().int().positive().max(100000000),stock:z.number().int().min(0).default(0),unlimitedStock:z.boolean().default(false),active:z.boolean(),options:z.array(z.object({id:z.uuid(),name:z.string().trim().min(1).max(100),nameEn:z.string().trim().max(100).optional(),imageId:z.uuid().optional()}).strict()).max(50).default([])}).strict();
const promotion=z.object({id:z.uuid(),name:z.string().trim().min(1).max(120),minTickets:z.number().int().min(1).max(10000),giftIds:z.array(z.uuid()).min(1).max(20),productIds:z.array(z.string().trim().min(1).max(100)).max(500).default([]),packageRules:z.array(z.object({productId:z.string().trim().min(1).max(100),variantIds:z.array(z.string().trim().min(1).max(100)).min(1).max(100)}).strict()).max(500).default([]),channels:z.array(z.enum(['WEB','POS','CTV'])).min(1).max(3),enabled:z.boolean(),startDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),endDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),maxUses:z.number().int().min(1).max(1000000).nullable().default(null)}).strict().refine(p=>!p.startDate||!p.endDate||p.startDate<=p.endDate,'Ngày kết thúc không hợp lệ.');
const settings=z.object({version:z.number().int().nonnegative(),enabled:z.boolean(),shippingFee:z.number().int().min(0).max(10000000),items:z.array(item).max(200),promotions:z.array(promotion).max(100).default([]),ticketPickup:z.object({name:z.string().trim().max(150),nameEn:z.string().trim().max(150).default(''),address:z.string().trim().max(500),addressEn:z.string().trim().max(500).default(''),productIds:z.array(z.string().min(1).max(100)).max(200)}).strict().optional()}).strict();
const order=z.object({
 requestId:z.uuid(), fulfillment:z.enum(['PICKUP','DELIVERY']),expectedTotal:z.number().int().positive(),
 name:z.string().trim().min(2).max(120),phone:contactPhoneInput,
 ticketCart:z.object({code:z.string().regex(/^JC[A-F0-9]{10}$/),accessKey:z.string().regex(/^[a-f0-9]{64}$/)}).strict().optional(),
 pickupCounterId:z.string().regex(/^[a-zA-Z0-9_-]{1,80}$/).optional(),
 address:z.string().trim().max(500).default(''),lines:z.array(z.object({id:z.uuid(),quantity:z.number().int().min(1).max(50)}).strict()).min(1).max(20),
}).strict();
const initial={version:0,enabled:false,shippingFee:50000,items:[] as z.infer<typeof item>[],promotions:[] as z.infer<typeof promotion>[]};
function parse<T>(schema:z.ZodType<T>,body:unknown):T{
 const result=schema.safeParse(body);
 if(!result.success){
  const labels:Record<string,string>={promotions:'Chương trình',items:'Sản phẩm',options:'Mẫu / màu',productIds:'Vé áp dụng',giftIds:'Quà tặng',channels:'Kênh bán',name:'Tên',nameEn:'Tên tiếng Anh',description:'Mô tả',minTickets:'Số vé tối thiểu',startDate:'Ngày bắt đầu',endDate:'Ngày kết thúc',price:'Giá bán',stock:'Tồn kho',shippingFee:'Phí giao',ticketPickup:'Điểm nhận quà',imageId:'Ảnh',version:'Phiên bản dữ liệu'};
  const messages=result.error.issues.slice(0,4).map(issue=>{const field=issue.path.map(part=>typeof part==='number'?String(part+1):labels[String(part)]||String(part)).join(' → ');const reason=issue.code==='unrecognized_keys'?'Có trường cấu hình không được hỗ trợ. Cập nhật ứng dụng rồi tải lại trang.':issue.code==='too_small'?'Chưa điền hoặc chưa chọn đủ thông tin.':issue.code==='too_big'?'Giá trị vượt giới hạn cho phép.':issue.code==='custom'?issue.message:'Giá trị không hợp lệ. Kiểm tra lại trường này.';return (field?field+': ':'')+reason;});
  throw new BadRequestException(messages);
 }
 return result.data;
}

@Injectable()
class GiftsService{
 constructor(private readonly db:DatabaseService,private readonly features:FeaturesService){}
 async config(client:Pick<DatabaseService['pool'],'query'>=this.db.pool):Promise<z.infer<typeof settings>>{
  const row=(await client.query("SELECT data,version FROM jinmemo_settings WHERE id='gifts'")).rows[0];
  return row?settings.parse({...row.data,version:row.version}):initial;
 }
 private async pickupCounters(client:Pick<DatabaseService['pool'],'query'>=this.db.pool){
  const {rows}=await client.query('SELECT id,data FROM jinmemo_counters ORDER BY id');
  return rows.filter(row=>row.data.status==='ACTIVE'&&typeof row.data.address==='string'&&row.data.address.trim()).map(row=>({id:row.id,name:row.data.name,address:row.data.address,nameEn:row.data.nameEn,addressEn:row.data.addressEn}));
 }
 async catalog(lang?:string){
  const source=await this.config(),config={...source,enabled:source.enabled&&(await this.features.read()).giftsEnabled};
  const products=(await this.db.pool.query("SELECT id,data FROM jinmemo_products WHERE data->>'status'='PUBLISHED'")).rows;
  const exhausted=new Set<string>();for(const promo of config.promotions){if(!promo.maxUses)continue;const used=Number((await this.db.pool.query("SELECT count(*) AS total FROM jinmemo_gift_orders WHERE status<>'CANCELLED' AND data->>'promotionId'=$1",[promo.id])).rows[0].total);if(used>=promo.maxUses)exhausted.add(promo.id);}
  return {enabled:config.enabled,promotions:config.enabled?config.promotions.filter(p=>p.enabled&&!exhausted.has(p.id)&&p.giftIds.some(id=>config.items.some(item=>item.id===id&&item.active&&(item.unlimitedStock||item.stock>0)))&&p.channels.includes('WEB')&&(!p.startDate||p.startDate<=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}))&&(!p.endDate||p.endDate>=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Ho_Chi_Minh'}))).map(p=>({id:p.id,name:p.name,minTickets:p.minTickets,productIds:p.productIds,packageRules:p.packageRules,packageNames:p.packageRules.flatMap(rule=>{const product=products.find(row=>row.id===rule.productId)?.data;if(!product)return [];return product.variants.filter((variant:any)=>rule.variantIds.includes(variant.id)).map((variant:any)=>(lang==='en'?product.english?.name||product.name:product.name)+' · '+(lang==='en'?product.english?.variants?.find((row:any)=>row.id===variant.id)?.name||variant.name:variant.name));}),gifts:config.items.filter(item=>p.giftIds.includes(item.id)&&item.active&&(item.unlimitedStock||item.stock>0)).map(item=>({id:item.id,name:lang==='en'?item.nameEn||item.name:item.name,imageId:item.options[0]?.imageId||item.imageId,originalPrice:item.price})),giftNames:p.giftIds.map(id=>config.items.find(item=>item.id===id)).filter(Boolean).map(item=>lang==='en'?item!.nameEn||item!.name:item!.name)})):[],ticketPickup:config.ticketPickup,pickupCounters:config.enabled?await this.pickupCounters():[],shippingFee:config.shippingFee,items:config.enabled?config.items.filter(x=>x.active).flatMap(x=>{const base={...x,imageId:x.imageId||x.galleryIds[0],stock:x.unlimitedStock?1000000:x.stock,...(lang==='en'?{name:x.nameEn||x.name,description:x.descriptionEn||x.description}:{})};return x.options.length?x.options.map(option=>({...base,id:option.id,parentId:x.id,parentImageId:base.imageId,imageId:option.imageId||base.imageId,baseName:base.name,optionName:lang==='en'?option.nameEn||option.name:option.name,name:base.name+' · '+(lang==='en'?option.nameEn||option.name:option.name)})):[base];}):[]};
 }
 async save(body:unknown){
  const {version,...data}=parse(settings,body);
  if(new Set(data.items.map(x=>x.id)).size!==data.items.length)throw new BadRequestException('Mã sản phẩm bị trùng.');
  const allIds=data.items.flatMap(product=>[product.id,...product.options.map(option=>option.id)]);if(new Set(allIds).size!==allIds.length)throw new BadRequestException('Mã mẫu / màu bị trùng.');
  const client=await this.db.pool.connect();
  try{
   await client.query('BEGIN');
   await client.query("SELECT id FROM jinmemo_migrations WHERE id='gift_shop_lock' FOR UPDATE");
   const previous=await this.config(client);
   if(previous.version!==version)throw new ConflictException('Kho vừa thay đổi. Tải lại trước khi lưu.');
   const remaining=new Set(data.items.map(item=>item.id));
   const removed=new Set(previous.items.filter(item=>!remaining.has(item.id)).map(item=>item.id));
   if(removed.size){
    const openOrders=(await client.query("SELECT data FROM jinmemo_gift_orders WHERE status IN ('PENDING','SHIPPING')")).rows;
    if(openOrders.some(row=>row.data.lines.some((line:{id:string;parentId?:string})=>removed.has(line.parentId||line.id)))){
     throw new ConflictException('Sản phẩm còn trong đơn đang xử lý. Hãy ẩn sản phẩm hoặc xử lý xong đơn trước khi xóa.');
    }
   }
   if(!version)await client.query("INSERT INTO jinmemo_settings(id,data)VALUES('gifts',$1)",[JSON.stringify(data)]);
   else await client.query("UPDATE jinmemo_settings SET data=$1,version=version+1 WHERE id='gifts'",[JSON.stringify(data)]);
   await client.query('COMMIT');
   return {...data,version:version+1};
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 async create(body:unknown){
  const input=parse(order,body);
  if(input.fulfillment==='DELIVERY'&&input.address.length<8)throw new BadRequestException('Nhập địa chỉ giao hàng đầy đủ tại Việt Nam.');
  if(new Set(input.lines.map(line=>line.id)).size!==input.lines.length)throw new BadRequestException('Giỏ quà có sản phẩm trùng.');
  const fingerprint=createHash('sha256').update(JSON.stringify(input)).digest('hex');
  const client=await this.db.pool.connect();
  try{
   await client.query('BEGIN');
   await client.query("SELECT id FROM jinmemo_migrations WHERE id='gift_shop_lock' FOR UPDATE");
   const previous=(await client.query('SELECT code,data FROM jinmemo_gift_orders WHERE id=$1',[input.requestId])).rows[0];
   if(previous){
    if(previous.data.fingerprint!==fingerprint)throw new ConflictException('Mã đặt hàng đã được dùng.');
    await client.query('COMMIT');
    return {code:previous.code,total:previous.data.total};
   }
   const {version,...config}=await this.config(client);
   if(!config.enabled||!(await this.features.read(client)).giftsEnabled)throw new ConflictException('Quà lưu niệm chưa mở bán.');
   const lines=input.lines.map(line=>{
    const product=config.items.find(x=>x.active&&(x.id===line.id||x.options.some(option=>option.id===line.id)));
    if(!product||!product.unlimitedStock&&product.stock<line.quantity)throw new ConflictException('Một món trong giỏ đã hết hàng hoặc không đủ số lượng.');
    const option=product.options.find(option=>option.id===line.id);if(product.options.length&&!option)throw new ConflictException('Chọn lại mẫu / màu sản phẩm.');return {...line,parentId:product.id,name:product.name+(option?' · '+option.name:''),optionName:option?.name,price:product.price};
   });
   for(const product of config.items){const quantity=lines.filter(line=>line.parentId===product.id).reduce((sum,line)=>sum+line.quantity,0);if(!product.unlimitedStock&&quantity>product.stock)throw new ConflictException('Tổng số mẫu đã chọn vượt tồn sản phẩm.');}
   let eventPickup:typeof config.ticketPickup;
   if(input.ticketCart){
    eventPickup=config.ticketPickup;
    const cart=(await client.query('SELECT id,access_hash,channel FROM jinmemo_carts WHERE code=$1',[input.ticketCart.code])).rows[0];
    if(!eventPickup?.address||!eventPickup.productIds.length||!cart||cart.channel!=='WEB'||cart.access_hash!==createHash('sha256').update(input.ticketCart.accessKey).digest('hex'))throw new ConflictException('Không xác minh được đơn vé nhận quà tại điểm trải nghiệm.');
    const orders=(await client.query('SELECT o.snapshot,o.booking_status FROM jinmemo_cart_orders m JOIN jinmemo_orders o ON o.id=m.order_id WHERE m.cart_id=$1',[cart.id])).rows;
    if(!orders.some(row=>row.booking_status==='CONFIRMED'&&eventPickup!.productIds.includes(row.snapshot.productId)))throw new ConflictException('Đơn cần có vé phù hợp để nhận tại điểm trải nghiệm.');
    if(input.fulfillment!=='PICKUP')throw new BadRequestException('Nhận tại điểm trải nghiệm không áp dụng giao hàng.');
   }
   const counters=input.fulfillment==='PICKUP'?await this.pickupCounters(client):[];
   const pickup=counters.find(counter=>counter.id===input.pickupCounterId);
   if(!eventPickup&&input.fulfillment==='PICKUP'&&(input.pickupCounterId||counters.length)&&!pickup)throw new ConflictException('Chọn lại quầy nhận hàng.');
   const shippingFee=input.fulfillment==='DELIVERY'?config.shippingFee:0;
   const total=lines.reduce((sum,line)=>sum+line.quantity*line.price,shippingFee);
   if(total!==input.expectedTotal)throw new ConflictException('Giá đã thay đổi. Tải lại trang để xem giá mới.');
   const code='JM-G'+randomUUID().replace(/-/g,'').slice(0,12).toUpperCase();
   const items=config.items.map(x=>({...x,stock:x.unlimitedStock?x.stock:x.stock-lines.filter(line=>line.parentId===x.id).reduce((sum,line)=>sum+line.quantity,0)}));
   await client.query("UPDATE jinmemo_settings SET data=$1,version=version+1 WHERE id='gifts'",[JSON.stringify({...config,items})]);
   await client.query('INSERT INTO jinmemo_gift_orders(id,code,data)VALUES($1,$2,$3)',[input.requestId,code,JSON.stringify({...input,ticketCart:undefined,ticketCartCode:input.ticketCart?.code,address:input.fulfillment==='DELIVERY'?input.address:eventPickup?.address||pickup?.address||'',pickupCounterName:eventPickup?.name||pickup?.name,lines,shippingFee,total,fingerprint})]);
   await client.query('INSERT INTO jinmemo_admin_notifications(kind,code,href)VALUES($1,$2,$3)',['GIFT',code,'/admin/qua-luu-niem/don-ban?order='+code]);
   await client.query('COMMIT');
   return {code,total};
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 async list(){
  return {data:(await this.db.pool.query('SELECT g.id,g.code,g.status,g.data,g.created_at,b.code AS bundle_code FROM jinmemo_gift_orders g LEFT JOIN jinmemo_checkout_members m ON m.entity_id=g.id::text AND m.kind=\'giftId\' LEFT JOIN jinmemo_checkout_bundles b ON b.id=m.bundle_id ORDER BY g.created_at DESC LIMIT 100')).rows};
 }
 async searchOrders(raw:unknown){
  const {input,params,where}=giftOrderFilter(raw),source=" FROM jinmemo_gift_orders g LEFT JOIN jinmemo_checkout_members m ON m.entity_id=g.id::text AND m.kind='giftId' LEFT JOIN jinmemo_checkout_bundles b ON b.id=m.bundle_id",client=await this.db.pool.connect();
  try{await client.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');const total=Number((await client.query('SELECT count(*) AS total'+source+where,params)).rows[0].total),pages=Math.max(1,Math.ceil(total/50)),page=Math.min(input.page,pages);
   const rows=(await client.query('SELECT g.id,g.code,g.status,g.data,g.created_at,b.code AS bundle_code'+source+where+' ORDER BY g.created_at DESC,g.id DESC LIMIT 50 OFFSET '+((page-1)*50),params)).rows;
   const eligibility=new Map<string,Awaited<ReturnType<typeof ticketGiftEligibility>>>();for(const row of rows)if(row.data.promotionCartId)eligibility.set(row.id,await ticketGiftEligibility(client,row.data));
   await client.query('COMMIT');return {data:rows.map(r=>({...r,rewardEligibility:eligibility.get(r.id),data:{...r.data,requestHash:undefined,fingerprint:undefined}})),total,page,pages,pageSize:50};
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 async update(id:string,body:unknown,actor:string){
  const {status,expectedStatus}=parse(z.object({status:z.enum(['SHIPPING','COMPLETED','CANCELLED']),expectedStatus:z.enum(['PENDING','SHIPPING','COMPLETED','CANCELLED']).optional()}).strict(),body);
  const client=await this.db.pool.connect();
  try{
   await client.query('BEGIN');
   await client.query("SELECT id FROM jinmemo_migrations WHERE id='gift_shop_lock' FOR UPDATE");
   const row=(await client.query('SELECT status,data FROM jinmemo_gift_orders WHERE id=$1 FOR UPDATE',[id])).rows[0];
   if(!row)throw new NotFoundException();
   if(row.status!==status){
    if(row.data.promotionCartId&&status!=='CANCELLED'){
     if(!(await ticketGiftEligibility(client,row.data)).eligible)throw new ConflictException('Đơn vé chưa thanh toán hoặc không còn đủ vé người lớn nhận quà.');
    }
    if(row.data.fulfillment==='DELIVERY'&&status!=='CANCELLED'&&row.data.paymentStatus!=='PAID')throw new ConflictException('Ghi nhận đủ thanh toán trước khi giao quà.');
    if(expectedStatus&&row.status!==expectedStatus)throw new ConflictException('Đơn vừa được cập nhật. Tải lại trước khi xử lý.');
    if(['COMPLETED','CANCELLED'].includes(row.status)||status==='SHIPPING'&&row.data.fulfillment!=='DELIVERY')throw new ConflictException('Không thể đổi sang trạng thái này.');
    if(status==='CANCELLED'){
     const {version,...config}=await this.config(client);
     const items=config.items.map(x=>({...x,stock:x.unlimitedStock?x.stock:x.stock+row.data.lines.filter((line:{id:string;parentId?:string})=>(line.parentId||line.id)===x.id).reduce((sum:number,line:{quantity:number})=>sum+line.quantity,0)}));
     await client.query("UPDATE jinmemo_settings SET data=$1,version=version+1 WHERE id='gifts'",[JSON.stringify({...config,items})]);
    }
    await client.query('UPDATE jinmemo_gift_orders SET status=$1 WHERE id=$2',[status,id]);
    await client.query('INSERT INTO jinmemo_audit(id,admin_id,action,entity_id)VALUES($1,$2,$3,$4)',[randomUUID(),actor,'gift.order.'+status.toLowerCase(),id]);
   }
   await client.query('COMMIT');
   return {ok:true};
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
}

@Controller('gifts')
class GiftsController{
 private readonly limit=new RequestLimit();
 constructor(private readonly gifts:GiftsService){}
 @Get()async catalog(@Query('lang')lang:string|undefined,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','no-store');return {data:await this.gifts.catalog(lang)};}
 @Post()create(@Body()body:unknown,@Req()req:Request,@Res({passthrough:true})res:Response){
  this.limit.check(req,res,'gift-order',10);
  if(req.headers['x-jinmemo-gifts']!=='1'||req.headers.origin!==new URL(process.env.PUBLIC_BASE_URL||'http://localhost:3000').origin)throw new ForbiddenException('Nguồn yêu cầu không hợp lệ.');
  return this.gifts.create(body);
 }
}
@Controller('admin/gifts')
@UseGuards(AdminGuard)
class AdminGiftsController{
 constructor(private readonly gifts:GiftsService){}
 @Get()async read(){return {config:await this.gifts.config(),...(await this.gifts.list())};}
 @Post()save(@Body()body:unknown){return this.gifts.save(body);}
 @Get('orders')orders(@Query()query:Record<string,string>,@Res({passthrough:true})res:Response){res.setHeader('Cache-Control','private, no-store');return this.gifts.searchOrders(query);}
 @Post('orders/:id')update(@Param('id')id:string,@Body()body:unknown,@Req()req:Request&{admin:{id:string}}){return this.gifts.update(id,body,req.admin.id);}
}
@Module({imports:[AuthModule],providers:[GiftsService,GiftExpiry],controllers:[GiftsController,AdminGiftsController]})
export class GiftsModule{}
