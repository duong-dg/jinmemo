'use client';
import {useEffect,useRef,useState} from 'react';
import type {GiftItem} from './shop';
export function GiftModelPicker({items,en,onClose,onSelect}:{items:GiftItem[];en:boolean;onClose:()=>void;onSelect:(item:GiftItem)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),[selected,setSelected]=useState('');
 const item=items.find(row=>row.id===selected),preview=item||items[0];
 useEffect(()=>{const element=dialog.current;element?.showModal();return()=>element?.close();},[]);
 return <dialog ref={dialog} className="gift-model-dialog" onCancel={onClose} aria-labelledby="gift-model-title"><div className="gift-model-heading"><h2 id="gift-model-title">{en?'Choose style / colour':'Chọn mẫu / màu'}</h2><button type="button" aria-label={en?'Close':'Đóng'} onClick={onClose}>×</button></div><h3>{preview?.baseName}</h3>{preview?.imageId&&<img className="gift-model-preview" src={'/api/v1/media/'+preview.imageId} alt={preview.name}/>}<div className="gift-model-choices">{items.map(row=><button type="button" key={row.id} aria-pressed={selected===row.id} onClick={()=>setSelected(row.id)}>{row.imageId&&<img src={'/api/v1/media/'+row.imageId} alt=""/>}<span>{row.optionName}</span></button>)}</div><p>{en?'Select a style to continue. All styles have the same price.':'Chọn một mẫu để tiếp tục. Các mẫu cùng giá.'}</p><button type="button" className="button" disabled={!item||!item.stock} onClick={()=>{if(item)onSelect(item);}}>{en?'Confirm selection':'Xác nhận mẫu'}</button></dialog>;
}
