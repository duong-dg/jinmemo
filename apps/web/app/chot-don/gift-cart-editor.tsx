'use client';

import {giftAdditionLimit} from '../../lib/gift-availability';
import {updateGiftCart, type useGiftCart} from '../../lib/gift-cart';
import {giftMoney, type GiftItem} from '../qua-luu-niem/shop';

export function GiftCartEditor({items,cart,en}:{items:GiftItem[];cart:ReturnType<typeof useGiftCart>;en:boolean}){
 function change(id:string,delta:number){
  updateGiftCart(current=>{
   const line=current[id];
   if(!line||delta>0&&giftAdditionLimit(items,current,id)<delta)return current;
   const next={...current},quantity=line.quantity+delta;
   if(quantity<=0)delete next[id];
   else next[id]={...line,quantity};
   return next;
  });
 }
 function remove(id:string){updateGiftCart(current=>{const next={...current};delete next[id];return next;});}
 return <ul className="checkout-gift-list">{Object.entries(cart).map(([id,line])=>{
  const item=items.find(row=>row.id===id),name=item?.name||line.name;
  const used=item?items.filter(row=>(row.parentId||row.id)===(item.parentId||item.id)).reduce((sum,row)=>sum+(cart[row.id]?.quantity||0),0):0;
  const unavailable=!item||!item.unlimitedStock&&used>item.stock;
  return <li key={id} className="checkout-gift-item">
   <div className="checkout-gift-photo">{item?.imageId?<img src={'/api/v1/media/'+item.imageId} alt="" width={76} height={76} loading="lazy"/>:<span aria-hidden="true">✦</span>}</div>
   <div className="checkout-gift-info"><strong>{name}</strong><span>{item?giftMoney(item.price)+(en?' / item':' / sản phẩm'):(en?'This item is no longer available. Please remove it.':'Sản phẩm không còn mở bán. Vui lòng xóa khỏi giỏ.')}</span>{item&&unavailable&&<small role="status">{en?'Not enough stock for the selected styles. Reduce the quantity.':'Không đủ hàng cho các mẫu đã chọn. Vui lòng giảm số lượng.'}</small>}</div>
   <button type="button" className="checkout-gift-remove" aria-label={(en?'Remove ':'Xóa ')+name} onClick={()=>remove(id)}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7" strokeLinecap="round" strokeLinejoin="round"/></svg></button>
   <div className="checkout-gift-controls"><div className="checkout-gift-stepper" role="group" aria-label={(en?'Quantity: ':'Số lượng: ')+name}><button type="button" aria-label={(en?'Decrease quantity: ':'Giảm số lượng: ')+name} onClick={()=>change(id,-1)}>−</button><output aria-live="polite" aria-atomic="true">{line.quantity}</output><button type="button" aria-label={(en?'Increase quantity: ':'Tăng số lượng: ')+name} disabled={giftAdditionLimit(items,cart,id)<1} onClick={()=>change(id,1)}>+</button></div>{item&&<strong className="checkout-gift-price">{giftMoney(item.price*line.quantity)}</strong>}</div>
  </li>;
 })}</ul>;
}
