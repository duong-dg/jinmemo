'use client';
import {useEffect,useState} from 'react';
import {useTicketCart} from '../../lib/ticket-cart';
import {useLocale} from './locale-context';
type Offer={id:string;name:string;minTickets:number;productIds:string[];giftNames:string[]};
export function TicketGiftOffer({productId}:{productId?:string}){
 const en=useLocale()==='en',items=useTicketCart('WEB'),[offers,setOffers]=useState<Offer[]>([]);
 useEffect(()=>{let active=true;fetch('/api/v1/gifts?lang='+(en?'en':'vi'),{cache:'no-store'}).then(response=>response.ok?response.json():null).then(result=>{if(active)setOffers(result?.data?.promotions||[]);}).catch(()=>{});return()=>{active=false;};},[en]);
 const visible=offers.filter(offer=>!productId||!offer.productIds.length||offer.productIds.includes(productId));
 if(!visible.length)return null;
 return <div className="ticket-gift-offers">{visible.map(offer=>{const count=items.filter(line=>!offer.productIds.length||offer.productIds.includes(line.productId)).reduce((sum,line)=>sum+Object.values(line.quantities).reduce((n,value)=>n+Number(value||0),0),0);return <aside key={offer.id} style={{display:'flex',gap:14,padding:16,margin:'16px 0',border:'1px solid #f1d8b7',borderRadius:14,background:'#fff8ed',color:'#735020'}}><span aria-hidden="true" style={{fontSize:26}}>🎁</span><div><strong>{en?`Buy ${offer.minTickets} tickets, get 1 free gift`:`Mua ${offer.minTickets} vé, tặng 1 quà`}</strong><p style={{margin:'5px 0',fontSize:14}}>{offer.giftNames.join(' / ')}</p><small aria-live="polite">{count>=offer.minTickets?(en?'Eligible — a gift is added when you place your ticket order.':'Đã đủ mốc — quà được kèm khi bạn xác nhận đặt vé.'):(en?`Add ${offer.minTickets-count} qualifying tickets to receive a gift.`:`Thêm ${offer.minTickets-count} vé áp dụng để nhận quà.`)} {en?'Highest eligible tier applies; collect after payment.':'Áp dụng mốc cao nhất; nhận quà sau thanh toán.'}</small></div></aside>;})}</div>;
}
