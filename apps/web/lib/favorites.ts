'use client';
import {useMemo,useSyncExternalStore} from 'react';
const key='jinmemo-favorite-tickets:v1',event='jinmemo-favorites';
export function parseFavorites(raw:string|null):string[]{try{const values=JSON.parse(raw||'[]');return Array.isArray(values)?[...new Set(values.filter(v=>typeof v==='string'&&v.length>0&&v.length<=100))].slice(0,100):[];}catch{return[];}}
function snapshot(){try{return localStorage.getItem(key)||'[]';}catch{return'[]';}}
function subscribe(callback:()=>void){window.addEventListener(event,callback);window.addEventListener('storage',callback);return()=>{window.removeEventListener(event,callback);window.removeEventListener('storage',callback);};}
export function useFavorites(){const raw=useSyncExternalStore(subscribe,snapshot,()=> '[]');return useMemo(()=>parseFavorites(raw),[raw]);}
export function toggleFavorite(id:string){try{const values=parseFavorites(snapshot());if(!values.includes(id)&&values.length>=100)return false;localStorage.setItem(key,JSON.stringify(values.includes(id)?values.filter(value=>value!==id):[id,...values]));window.dispatchEvent(new Event(event));return true;}catch{return false;}}
