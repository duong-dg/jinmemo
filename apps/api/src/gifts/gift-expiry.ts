import {Injectable,Logger,OnModuleDestroy,OnModuleInit} from '@nestjs/common';
import {DatabaseService} from '../database/database.module';
import {cancelTicketGift} from './ticket-gift';
@Injectable()
export class GiftExpiry implements OnModuleInit,OnModuleDestroy{
 private timer?:NodeJS.Timeout;private running=false;private cursor='';private readonly logger=new Logger('GiftExpiry');
 constructor(private readonly db:DatabaseService){}
 onModuleInit(){if(process.env.NODE_ENV==='test')return;this.timer=setInterval(()=>void this.tick().catch(()=>this.logger.error('Gift expiry failed; pending gifts retained for retry.')),60000);this.timer.unref();}
 onModuleDestroy(){if(this.timer)clearInterval(this.timer);}
 async tick(){if(this.running)return;this.running=true;try{
  const rows=(await this.db.pool.query("SELECT DISTINCT c.id FROM jinmemo_gift_orders g JOIN jinmemo_carts c ON c.id=g.id::text LEFT JOIN jinmemo_checkout_members m ON m.entity_id=c.id AND m.kind='cartId' JOIN jinmemo_gateway_attempts a ON (a.config->>'cartId'=c.id OR a.config->>'bundleId'=m.bundle_id::text) WHERE c.id>$1 AND g.status='PENDING' AND g.data->>'promotionCartId'=c.id AND c.channel='WEB' AND a.mode='LIVE' AND a.status IN ('PENDING','FAILED') AND a.expires_at<=now() AND (a.provider='SEPAY' OR (a.provider='VNPAY' AND a.config->>'qr'='true')) ORDER BY c.id LIMIT 50",[this.cursor])).rows;
  this.cursor=rows.length===50?rows[rows.length-1].id:'';
  for(const row of rows)await this.expireCart(row.id);
 }finally{this.running=false;}}
 async expireCart(cartId:string,now=new Date()){
  const db=await this.db.pool.connect();try{
   await db.query('BEGIN');
   // Match payment/bundle lock order, then lock gift stock last.
   await db.query("SELECT id FROM jinmemo_migrations WHERE id='037_cart_requests' FOR UPDATE");
   const membership=(await db.query("SELECT bundle_id FROM jinmemo_checkout_members WHERE kind='cartId' AND entity_id=$1",[cartId])).rows[0];
   const bundle=membership?(await db.query('SELECT * FROM jinmemo_checkout_bundles WHERE id=$1 FOR UPDATE',[membership.bundle_id])).rows[0]:undefined;
   const cart=(await db.query('SELECT * FROM jinmemo_carts WHERE id=$1 FOR UPDATE',[cartId])).rows[0];
   const orders=cart?(await db.query('SELECT o.* FROM jinmemo_cart_orders m JOIN jinmemo_orders o ON o.id=m.order_id WHERE m.cart_id=$1 ORDER BY o.id FOR UPDATE',[cartId])).rows:[];
   if(!cart||cart.channel!=='WEB'||!orders.length||bundle?.status==='PAID'||bundle&&!['SEPAY','VNPAY_QR'].includes(bundle.data.method)||orders.some(order=>order.payment_status!=='UNPAID'||order.contact?.paymentPreference)){await db.query('COMMIT');return false;}
   const attempts=(await db.query("SELECT provider,mode,status,expires_at,config FROM jinmemo_gateway_attempts WHERE config->>'cartId'=$1 OR config->>'bundleId'=$2",[cartId,membership?.bundle_id||''])).rows.filter(a=>a.mode==='LIVE');
   const expiredQr=attempts.some(a=>['PENDING','FAILED'].includes(a.status)&&new Date(a.expires_at)<=now&&(a.provider==='SEPAY'||a.provider==='VNPAY'&&a.config.qr===true));
   if(!expiredQr||attempts.some(a=>a.status==='PAID'||a.status==='PENDING'&&new Date(a.expires_at)>now)){await db.query('COMMIT');return false;}
   await db.query("SELECT id FROM jinmemo_migrations WHERE id='gift_shop_lock' FOR UPDATE");
   const gift=(await db.query('SELECT id,status,data FROM jinmemo_gift_orders WHERE id=$1 FOR UPDATE',[cartId])).rows[0];
   if(!gift||gift.status!=='PENDING'||gift.data.promotionCartId!==cartId){await db.query('COMMIT');return false;}
   await cancelTicketGift(db,gift,'system:gift-expiry','Hết thời gian thanh toán QR; quà chưa nhận đã được trả về kho.','QR_EXPIRED');
   await db.query('COMMIT');return true;
  }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
 }
}
