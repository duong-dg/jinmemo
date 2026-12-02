'use client';
import {PhoneField,EmailField} from '../components/contact-fields';
import {PolicyAgreement} from '../components/policy-agreement';
import {translator,errorText} from '../../lib/i18n';
import {useLocale} from '../components/locale-context';
import {useEffect,useRef,useState} from 'react';
import './shop.css';
import {useGiftCart,updateGiftCart} from '../../lib/gift-cart';
import {GiftModelPicker} from './gift-model-picker';
import {giftAdditionLimit,giftCartAvailable} from '../../lib/gift-availability';
import {saveGiftHandoff} from '../../lib/gift-handoff';
import {CartIcon} from '../components/cart-icon';
import {PickupCounter,type PickupLocation} from './pickup-counter';
import {GiftAddress} from './gift-address';
import {localizedPath} from '../../lib/i18n';

export type GiftItem={id:string;name:string;description:string;nameEn?:string;descriptionEn?:string;imageId?:string;galleryIds?:string[];price:number;stock:number;unlimitedStock?:boolean;active:boolean;options?:{id:string;name:string;nameEn?:string;imageId?:string}[];parentId?:string;parentImageId?:string;baseName?:string;optionName?:string};
export type GiftPromotion={id:string;name:string;minTickets:number;giftIds:string[];productIds?:string[];packageRules?:{productId:string;variantIds:string[]}[];channels:('WEB'|'POS'|'CTV')[];enabled:boolean;startDate?:string;endDate?:string;maxUses?:number|null};
export type GiftConfig={enabled:boolean;shippingFee:number;items:GiftItem[];promotions?:GiftPromotion[];ticketPickup?:{name:string;nameEn?:string;address:string;addressEn?:string;productIds:string[]};pickupCounters?:PickupLocation[]};
export const giftMoney=(n:number)=>n.toLocaleString('vi-VN')+' đ';

export function GiftShop({catalog,initialCheckout=false,initialProductId}:{catalog:GiftConfig;initialCheckout?:boolean;initialProductId?:string}){
 const locale=useLocale(),t=translator(locale);
 const gifts=useGiftCart();
 const [picking,setPicking]=useState<{parentId:string;checkout:boolean}|null>(()=>{const item=catalog.items.find(item=>(item.parentId||item.id)===initialProductId);return item?{parentId:item.parentId||item.id,checkout:false}:null;});
 const browseItems=catalog.items.filter(item=>!item.parentId||item.id===catalog.items.find(row=>row.parentId===item.parentId)?.id);
 const counts=Object.fromEntries(catalog.items.map(item=>[item.id,gifts[item.id]?.quantity||0]));
 const giftReady=giftCartAvailable(catalog.items,gifts);
 const [delivery,setDelivery]=useState(false);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[code,setCode]=useState('');
 const [address,setAddress]=useState(''),[checkout,setCheckout]=useState(initialCheckout),[receiving,setReceiving]=useState(initialCheckout);
 const heading=useRef<HTMLHeadingElement>(null);
 const receiveHeading=useRef<HTMLHeadingElement>(null);
 function showCheckout(open:boolean){setCheckout(open);setReceiving(false);heading.current?.scrollIntoView({block:'start'});}
 useEffect(()=>{
  if(receiving){receiveHeading.current?.focus({preventScroll:true});receiveHeading.current?.scrollIntoView({block:'start'});}
 },[receiving]);
 useEffect(()=>{
  const open=()=>{setCheckout(true);setReceiving(true);};
  window.addEventListener('jinmemo-checkout-gifts',open);
  return()=>window.removeEventListener('jinmemo-checkout-gifts',open);
 },[]);
 const [pickup,setPickup]=useState('');
 const locations=catalog.pickupCounters||[];
 const pickupCounterId=locations.find(location=>location.id===pickup)?.id||locations[0]?.id;
 const request=useRef<{key:string;id:string}|null>(null);
 const lines=catalog.items.filter(item=>counts[item.id]>0);
 const subtotal=lines.reduce((sum,item)=>sum+item.price*counts[item.id],0),fee=delivery?catalog.shippingFee:0;
 return <main className="section gift-shop" id="main">
  {picking&&<GiftModelPicker buyNow={picking.checkout} items={catalog.items.filter(item=>(item.parentId||item.id)===picking.parentId).map(item=>({...item,stock:giftAdditionLimit(catalog.items,gifts,item.id)}))} en={locale==='en'} onClose={()=>setPicking(null)} onSelect={(item,amount)=>{updateGiftCart(current=>{if(!current[item.id]&&Object.keys(current).length>=20)return current;const quantity=(current[item.id]?.quantity||0)+Math.min(giftAdditionLimit(catalog.items,current,item.id),amount);return quantity?{...current,[item.id]:{name:item.name,quantity}}:current;});const open=picking.checkout;setPicking(null);if(open)showCheckout(true);}}/>}
  <h1 ref={heading}>{t("Quà lưu niệm")}</h1>
  {!code&&checkout&&<div className="gift-view-actions"><button type="button" className="outline-button" disabled={busy} onClick={()=>showCheckout(false)}>{t("← Xem sản phẩm")}</button></div>}
  {code?<p role="status">{t("Đã đặt hàng. Mã đơn")}<strong>{code}</strong>{t(". JinMemo sẽ liên hệ để xác nhận.")}</p>:<form onSubmit={async event=>{
   event.preventDefault();if(!checkout||!receiving||!lines.length||busy||!giftReady||delivery&&!address)return;
   const form=new FormData(event.currentTarget);
   if(delivery){saveGiftHandoff({name:String(form.get('name')||'').trim(),phone:String(form.get('phone')||'').trim(),address,signature:JSON.stringify(gifts)});window.location.assign(localizedPath('/chot-don',locale));return;}
   const order={fulfillment:delivery?'DELIVERY':'PICKUP',name:String(form.get('name')),phone:String(form.get('phone')),address:delivery?address:'',...(!delivery&&pickupCounterId?{pickupCounterId}:{}),expectedTotal:subtotal+fee,lines:lines.map(item=>({id:item.id,quantity:counts[item.id]}))};
   const key=JSON.stringify(order);
   if(request.current?.key!==key)request.current={key,id:crypto.randomUUID()};
   setBusy(true);setError('');
   try{
    const res=await fetch('/api/v1/gifts',{method:'POST',headers:{'Content-Type':'application/json','X-JinMemo-Gifts':'1'},body:JSON.stringify({...order,requestId:request.current.id})});
    const result=await res.json();
    if(!res.ok)throw new Error(result.message||t('Chưa đặt được quà.'));
    updateGiftCart(current=>{
     const next={...current};
     for(const line of order.lines){
      const remaining=(next[line.id]?.quantity||0)-line.quantity;
      if(remaining>0)next[line.id]={...next[line.id],quantity:remaining};
      else delete next[line.id];
     }
     return next;
    });
    setCode(result.code);
   }catch(e){setError(errorText((e as Error).message,locale));}finally{setBusy(false);}
  }}>
   <fieldset disabled={busy} className={checkout?'gift-layout':'gift-browse'}>
    <section className="gift-products" aria-label={t("Sản phẩm")}>
     {(checkout?lines:browseItems).map(item=>{
      const quantity=counts[item.id]||0;
      const canAdd=catalog.items.some(row=>(row.parentId||row.id)===(item.parentId||item.id)&&giftAdditionLimit(catalog.items,gifts,row.id)>0);
      const adjust=(amount:number)=>updateGiftCart(current=>{
       if(!current[item.id]&&Object.keys(current).length>=20)return current;
       const next={...current};
       const quantity=Math.max(0,(current[item.id]?.quantity||0)+(amount>0?Math.min(amount,giftAdditionLimit(catalog.items,current,item.id)):amount));
       if(quantity)next[item.id]={name:item.name,quantity};
       else delete next[item.id];
       return next;
      });
      return <article className="gift-product" key={item.id}>
       <button type="button" className="gift-product-photo" aria-label={(locale==='en'?'View photos of ':'Xem ảnh ')+(item.baseName||item.name)} onClick={()=>setPicking({parentId:item.parentId||item.id,checkout:false})}>{(checkout?item.imageId:item.parentImageId||item.imageId)?<img src={'/api/v1/media/'+(checkout?item.imageId:item.parentImageId||item.imageId)} alt={item.name} width={240} height={180} loading="lazy"/>:<div className="gift-placeholder" aria-hidden="true">✦</div>}<span>{locale==='en'?'View photos':'Xem ảnh'} ↗</span></button>
       <div className="gift-product-copy">
        <h2>{checkout?item.name:item.baseName||item.name}</h2>{item.description&&<p>{item.description}</p>}
        <strong>{giftMoney(item.price)}</strong>
        <small>{item.unlimitedStock?(locale==='en'?'Available':'Sẵn hàng'):item.stock?t('Còn ')+item.stock+t(' sản phẩm'):t('Hết hàng')}</small>
        {checkout?<div className="package-stepper gift-stepper">
         <button type="button" aria-label={t('Giảm ')+item.name} disabled={!quantity} onClick={()=>adjust(-1)}>−</button>
         <output aria-label={t('Số lượng ')+item.name}>{quantity}</output>
         <button type="button" aria-label={t('Thêm ')+item.name} disabled={!giftAdditionLimit(catalog.items,gifts,item.id)} onClick={()=>adjust(1)}>+</button>
        </div>:<div className="gift-select"><button type="button" className="button" disabled={!canAdd} onClick={()=>{
         setPicking({parentId:item.parentId||item.id,checkout:true});
        }}>{item.stock?t('Chọn'):t('Hết hàng')}</button>
         <button type="button" className="gift-add-to-cart" title={t("Thêm vào giỏ")} aria-label={t('Thêm ')+item.name+t(' vào giỏ')} disabled={!canAdd} onClick={()=>setPicking({parentId:item.parentId||item.id,checkout:false})}>
          <CartIcon/> {t("Thêm vào giỏ")}
         </button>
        </div>}
       </div>
      </article>;
     })}
     {!catalog.items.length&&<p>{t("Quà lưu niệm đang được cập nhật.")}</p>}
     {checkout&&Object.entries(gifts).filter(([id])=>!catalog.items.some(item=>item.id===id)).map(([id,line])=><article className="gift-product" key={id}><p>{line.name} · {locale==='en'?'No longer available':'Không còn mở bán'}</p><button type="button" className="outline-button" onClick={()=>updateGiftCart(current=>{const next={...current};delete next[id];return next;})}>{locale==='en'?'Remove from cart':'Xóa khỏi giỏ'}</button></article>)}
    </section>
    {checkout&&<aside className="gift-checkout" aria-label={t("Đơn hàng của bạn")}>
     <h2>{t("Đơn hàng của bạn")}</h2>
     {!lines.length?<p>{t("Chọn sản phẩm để bắt đầu đặt hàng.")}</p>:<>
      {!giftReady&&<p role="alert">{locale==='en'?'A selected item is unavailable or the combined styles exceed stock. Reduce quantities or remove it from your cart.':'Có món không còn đủ hàng hoặc tổng các mẫu vượt tồn. Vui lòng giảm số lượng hoặc xóa món trong giỏ.'}</p>}
      <ul className="gift-order-lines">{lines.map(item=><li key={item.id}><span>{item.name} × {counts[item.id]}</span><strong>{giftMoney(item.price*counts[item.id])}</strong></li>)}</ul>
      {!receiving?<><p>{t("Tiền hàng")}<strong>{giftMoney(subtotal)}</strong></p>
       <button type="button" className="button" onClick={()=>setReceiving(true)}>{t("Thanh toán")}</button></>:<section>
       <h3 ref={receiveHeading} tabIndex={-1} className="gift-receive-heading">{t("Thông tin nhận hàng")}</h3>
      <fieldset className="gift-fulfillment"><legend>{t("Hình thức nhận hàng")}</legend>
       <label><input type="radio" name="fulfillment" checked={!delivery} onChange={()=>{setDelivery(false);setAddress('');}}/>{t("Nhận tại quầy")}</label>
       <label><input type="radio" name="fulfillment" checked={delivery} onChange={()=>setDelivery(true)}/>{t("Giao trong Việt Nam")}</label>
      </fieldset>
      <div className="gift-contact">
       <label>{t("Họ tên")}<input name="name" required minLength={2} maxLength={120} autoComplete="name"/></label>
       <label>{t("Số điện thoại")}<PhoneField en={locale==='en'} required/></label>
       {delivery?<GiftAddress onChange={setAddress}/>:<PickupCounter locations={locations} id={pickup} onChange={setPickup}/>}
      </div>
      <dl className="gift-totals"><div><dt>{t("Tiền hàng")}</dt><dd>{giftMoney(subtotal)}</dd></div><div><dt>{t("Phí giao")}</dt><dd>{giftMoney(fee)}</dd></div><div><dt>{t("Tổng cộng")}</dt><dd>{giftMoney(subtotal+fee)}</dd></div></dl>
      <p>{delivery?(locale==='en'?'Advance online payment required. Continue to checkout.':'Giao trong Việt Nam cần thanh toán trước. Tiếp tục đến trang thanh toán.'):t('Thanh toán khi nhận hàng')}</p>
      {error&&<p role="alert">{error}</p>}
      <PolicyAgreement disabled={busy}/>
      <button className="button" disabled={busy||!giftReady||delivery&&!address}>{busy?t('Đang đặt…'):t('Đặt hàng')}</button>
      </section>}
     </>}
    </aside>}
   </fieldset>
  </form>}
 </main>;
}
