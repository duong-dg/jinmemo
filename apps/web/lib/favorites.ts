'use client';
import {useMemo,useSyncExternalStore} from 'react';
import type {Product} from './content-api';
import {adultStartingPrice} from './retail-price';
const key='jinmemo-favorite-tickets:v1',event='jinmemo-favorites';
export function parseFavorites(raw:string|null):string[]{try{const values=JSON.parse(raw||'[]');return Array.isArray(values)?[...new Set(values.filter(v=>typeof v==='string'&&v.length>0&&v.length<=100))].slice(0,100):[];}catch{return[];}}
function snapshot(){try{return localStorage.getItem(key)||'[]';}catch{return'[]';}}
function subscribe(callback:()=>void){window.addEventListener(event,callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener(event,callback);window.removeEventListener('storage',callback);};}
export function useFavorites(){const raw=useSyncExternalStore(subscribe,snapshot,()=> '[]');return useMemo(()=>parseFavorites(raw),[raw]);}
export function toggleFavorite(id:string){try{const values=parseFavorites(snapshot());if(!values.includes(id)&&values.length>=100)return false;localStorage.setItem(key,JSON.stringify(values.includes(id)?values.filter(value=>value!==id):[id,...values]));window.dispatchEvent(new Event(event));return true;}catch{return false;}}
export function clearFavorites(){try{localStorage.removeItem(key);window.dispatchEvent(new Event(event));return true;}catch{return false;}}
export function savedTicketRows(products:Product[],ids:string[],query='',sort='saved'){
 const fold=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim(),words=fold(query).split(/\s+/).filter(Boolean),lookup=new Map(products.filter(p=>!p.transport).map(p=>[p.id,p]));
 const rows=[...new Set(ids)].flatMap(id=>{const product=lookup.get(id);return product&&words.every(word=>fold(product.name+' '+product.destination+' '+(product.typeName||'')).includes(word))?[product]:[];});
 if(sort==='price-asc'||sort==='price-desc')rows.sort((a,b)=>{const x=adultStartingPrice(a),y=adultStartingPrice(b);return x===null?(y===null?0:1):y===null?-1:(sort==='price-desc'?y-x:x-y);});return rows;
}
