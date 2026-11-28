'use client';
import {useEffect,useState} from 'react';
import {useTicketCart} from '../../lib/ticket-cart';
import {useLocale} from './locale-context';
import {GiftRewardCard,type GiftReward} from './gift-reward-card';
import {matchesGiftScope} from '../../lib/gift-scope';
type Offer={id:string;name:string;minTickets:number;productIds:string[];packageRules?:{productId:string;variantIds:string[]}[];giftNames:string[];packageNames?:string[];gifts?:GiftReward[]};
export function TicketGiftOffer({productId}:{productId?:string}){
 const en=useLocale()==='en',items=useTicketCart('WEB'),[offers,setOffers]=useState<Offer[]>([]);
 useEffect(()=>{let active=true;fetch('/api/v1/gifts?lang='+(en?'en':'vi'),{cache:'no-store'}).then(response=>response.ok?response.json():null).then(result=>{if(active)setOffers(result?.data?.promotions||[]);}).catch(()=>{});return()=>{active=false;};},[en]);
 const visible=offers.filter(offer=>!productId||!offer.productIds.length||offer.productIds.includes(productId));
 if(!visible.length)return null;
 return <div className="ticket-gift-offers">{visible.map(offer=>{const count=items.filter(line=>matchesGiftScope(offer,line)).reduce((sum,line)=>sum+Object.entries(line.quantities).filter(([type])=>['ADULT','LOCAL_ADULT'].includes(type)).reduce((n,[,value])=>n+Number(value||0),0),0);return <aside key={offer.id} className="ticket-gift-offer"><strong>{en?`Buy ${offer.minTickets} adult tickets, get 1 free gift`:`Mua ${offer.minTickets} vé người lớn, tặng 1 quà`}</strong><div>{!!offer.packageNames?.length&&<p style={{fontSize:13,margin:'8px 0'}}>{en?'Eligible packages: ':'Gói áp dụng: '}{offer.packageNames.join(', ')}</p>}</div><div className="ticket-gift-rewards">{offer.gifts?.length?offer.gifts.map((gift,index)=><GiftRewardCard key={index} gift={gift} en={en}/>):<p>{offer.giftNames.join(' / ')}</p>}</div><p className="ticket-gift-progress">{en?`Qualifying adult tickets in your cart: ${count}/${offer.minTickets}`:`Vé người lớn áp dụng trong giỏ: ${count}/${offer.minTickets}`}</p><small aria-live="polite">{count>=offer.minTickets?(en?'You qualify for a free gift. It is included when you confirm your ticket order.':'Đã đủ điều kiện nhận quà. Quà sẽ được kèm khi xác nhận đặt vé.'):(en?`Add ${offer.minTickets-count} more qualifying adult tickets to your cart to receive a gift.`:`Cần thêm ${offer.minTickets-count} vé người lớn áp dụng vào giỏ để nhận quà.`)} {en?'Collect after payment. One gift per order; eligible offers are not combined.':'Chỉ tính các gói vé được áp dụng. Nhận quà sau thanh toán. Mỗi đơn tặng 1 quà, không cộng dồn chương trình.'}</small></aside>;})}</div>;
}
