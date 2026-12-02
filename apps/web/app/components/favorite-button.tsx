'use client';
import {UiIcon} from './ui-icon';
import {useState} from 'react';
import Link from 'next/link';
import {useFavorites,toggleFavorite} from '../../lib/favorites';
import {localizedPath} from '../../lib/i18n';
import {useLocale} from './locale-context';
import './engagement.css';
export function FavoriteButton({productId,compact=false}:{productId:string;compact?:boolean}){const en=useLocale()==='en',ids=useFavorites(),saved=ids.includes(productId),[error,setError]=useState(false);return <span className={compact?'card-favorite':'ticket-favorite'}><button type="button" aria-pressed={saved} aria-label={saved?(en?'Remove saved ticket':'Bỏ lưu vé'):(en?'Save ticket':'Lưu vé yêu thích')} title={en?'Save this ticket on this device':'Lưu vé trên thiết bị này'} onClick={()=>setError(!toggleFavorite(productId))}><svg width="20" height="20" viewBox="0 0 24 24" fill={saved?'currentColor':'none'} stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 1 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg>{!compact&&(saved?(en?'Saved':'Đã lưu vé'):(en?'Save ticket':'Lưu vé'))}</button>{error&&<small role="alert">{en?'Unable to save on this device.':'Chưa lưu được trên thiết bị này.'}</small>}{!compact&&<Link href={localizedPath('/yeu-thich',en?'en':'vi')}>{en?'Saved tickets':'Vé đã lưu'} <UiIcon name="arrow-right" size={16}/></Link>}</span>;}
