'use client';
import {useState} from 'react';
import {filterRelatedContent,updateRelatedSelection,type RelatedContentOption} from '../../../lib/related-content';
import './related-content-picker.css';

export function RelatedContentPicker({label,options,selected,limit,onChange}:{label:string;options:RelatedContentOption[];selected:string[];limit:number;onChange:(ids:string[])=>void}){
 const [query,setQuery]=useState(''),[selectedOnly,setSelectedOnly]=useState(false),ids=[...new Set(selected)],shown=filterRelatedContent(options,query,ids,selectedOnly),missing=ids.filter(id=>!options.some(option=>option.id===id));
 const toggle=(id:string,checked:boolean)=>onChange(updateRelatedSelection(selected,id,checked,limit));
 return <section className="related-content-picker" aria-label={'Chọn '+label}>
  <label className="related-content-search">Tìm {label}<input type="search" maxLength={100} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Tìm không dấu…"/></label>
  <div className="related-content-tools"><label><input type="checkbox" checked={selectedOnly} onChange={event=>setSelectedOnly(event.target.checked)}/>Chỉ mục đã chọn</label><small role="status">Đã chọn {ids.length}/{limit} · Hiện {shown.length}/{options.length}</small>{(query||selectedOnly)&&<button type="button" className="outline-button" onClick={()=>{setQuery('');setSelectedOnly(false);}}>Bỏ lọc</button>}</div>
  <div className="related-content-options">{shown.map(option=><label key={option.id}><input type="checkbox" checked={ids.includes(option.id)} disabled={!ids.includes(option.id)&&ids.length>=limit} onChange={event=>toggle(option.id,event.target.checked)}/><span>{option.name}{option.detail&&<small>{option.detail}</small>}</span></label>)}</div>
  {!shown.length&&<p className="admin-hint">{options.length?'Không có mục khớp bộ lọc. Thử từ khóa khác hoặc bỏ lọc.':'Chưa có mục để chọn trong danh sách đã tải.'}</p>}
  {ids.length>=limit&&<p className="admin-hint">Tối đa {limit} mục. Bỏ chọn một mục nếu muốn thay bằng mục khác.</p>}
  {missing.length>0&&<div className="related-content-missing"><p>Có {missing.length} mục đã lưu không nằm trong danh sách hiện tại. Kiểm tra trước khi bỏ; hệ thống không tự xóa lựa chọn.</p>{missing.map(id=><div key={id}><small>{id}</small><button type="button" className="outline-button" aria-label={'Bỏ mục đã chọn '+id} onClick={()=>toggle(id,false)}>Bỏ mục này</button></div>)}</div>}
 </section>;
}
