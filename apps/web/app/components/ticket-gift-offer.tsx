'use client';
import {useEffect,useState} from 'react';
import {useTicketCart} from '../../lib/ticket-cart';
import {useLocale} from './locale-context';
import {GiftRewardCard,type GiftReward} from './gift-reward-card';
type Offer={id:string;name:string;minTickets:number;productIds:string[];giftNames:string[];gifts?:GiftReward[]};
export function TicketGiftOffer({productId}:{productId?:string}){
 const en=useLocale()==='en',items=useTicketCart('WEB'),[offers,setOffers]=useState<Offer[]>([]);
 useEffect(()=>{let active=true;fetch('/api/v1/gifts?lang='+(en?'en':'vi'),{cache:'no-store'}).then(response=>response.ok?response.json():null).then(result=>{if(active)setOffers(result?.data?.promotions||[]);}).catch(()=>{});return()=>{active=false;};},[en]);
 const visible=offers.filter(offer=>!productId||!offer.productIds.length||offer.productIds.includes(productId));
 if(!visible.length)return null;
 return <div className="ticket-gift-offers">{visible.map(offer=>{const count=items.filter(line=>!offer.productIds.length||offer.productIds.includes(line.productId)).reduce((sum,line)=>sum+Object.entries(line.quantities).filter(([type])=>['ADULT','LOCAL_ADULT'].includes(type)).reduce((n,[,value])=>n+Number(value||0),0),0);return <aside key={offer.id} className="ticket-gift-offer"><strong>{en?`Buy ${offer.minTickets} adult tickets, get 1 free gift`:`Mua ${offer.minTickets} vé người lớn, tặng 1 quà`}</strong><div className="ticket-gift-rewards">{offer.gifts?.length?offer.gifts.map((gift,index)=><GiftRewardCard key={index} gift={gift} en={en}/>):<p>{offer.giftNames.join(' / ')}</p>}</div><small aria-live="polite">{count>=offer.minTickets?(en?'Eligible — a gift is added when you place your ticket order.':'Đã đủ mốc — quà được kèm khi bạn xác nhận đặt vé.'):(en?`Add ${offer.minTickets-count} qualifying adult tickets to receive a gift.`:`Thêm ${offer.minTickets-count} vé người lớn áp dụng để nhận quà.`)} {en?'Adult tickets only. Highest eligible tier applies; collect after payment.':'Chỉ tính vé người lớn. Áp dụng mốc cao nhất; nhận quà sau thanh toán.'}</small></aside>;})}</div>;
}
