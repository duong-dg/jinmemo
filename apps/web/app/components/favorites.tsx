'use client';
import {UiIcon} from './ui-icon';
import {useState} from 'react';
import Link from 'next/link';
import {useFavorites,clearFavorites,savedTicketRows} from '../../lib/favorites';
import {localizedPath} from '../../lib/i18n';
import {useLocale} from './locale-context';
import type {Product} from '../../lib/content-api';
import {ProductCard} from './product-card';
import './engagement.css';

export function FavoriteTickets({products,unavailable=false}:{products:Product[];unavailable?:boolean}){
 const ids=useFavorites(),locale=useLocale(),en=locale==='en',[query,setQuery]=useState(''),[sort,setSort]=useState('saved'),[error,setError]=useState(false);
 const available=savedTicketRows(products,ids),rows=savedTicketRows(products,ids,query,sort),browse=localizedPath('/',locale)+'#experiences';
 function clear(){if(!window.confirm(en?'Remove all saved tickets on this browser?':'Bỏ lưu tất cả vé trên trình duyệt này?'))return;setError(!clearFavorites());}
 return <section className="favorite-list">
 <p className="muted">{en?'Saved on this browser. Prices and availability are checked again when you book.':'Lưu trên trình duyệt này. Giá và lịch bán được kiểm tra lại khi đặt vé.'}</p>
 <div className="favorites-heading"><strong>{ids.length} {en?'saved tickets':'vé đã lưu'}</strong><div><Link className="outline-button" href={browse}>{en?'Browse tickets':'Chọn thêm vé'} <UiIcon size={16}/></Link>{ids.length>0&&<button type="button" className="favorites-clear" onClick={clear}>{en?'Remove all':'Bỏ lưu tất cả'}</button>}</div></div>
 {error&&<p className="notice" role="alert">{en?'Unable to update saved tickets on this device.':'Chưa cập nhật được vé đã lưu trên thiết bị này.'}</p>}
 {unavailable?<div className="notice" role="status"><p>{en?'Ticket information could not be loaded. Your saved list is unchanged. Please try again.':'Chưa tải được thông tin vé. Danh sách đã lưu vẫn được giữ nguyên. Vui lòng thử lại.'}</p><a className="outline-button" href={localizedPath('/yeu-thich',locale)}>{en?'Try again':'Thử lại'}</a></div>:<>
 {available.length>0&&<div className="favorites-controls"><label>{en?'Find a saved ticket':'Tìm vé đã lưu'}<input type="search" value={query} maxLength={100} onChange={e=>setQuery(e.target.value)} placeholder={en?'Ticket, destination or category':'Tên vé, điểm đến hoặc loại vé'}/></label><label>{en?'Sort by':'Sắp xếp'}<select value={sort} onChange={e=>setSort(e.target.value)}><option value="saved">{en?'Recently saved':'Mới lưu trước'}</option><option value="price-asc">{en?'Price: low to high':'Giá tăng dần'}</option><option value="price-desc">{en?'Price: high to low':'Giá giảm dần'}</option></select></label></div>}
 {ids.length===0?<div className="favorites-empty"><span aria-hidden="true">♡</span><h2>{en?'Keep your next experience here':'Lưu lại trải nghiệm bạn yêu thích'}</h2><p>{en?'Tap the heart on a ticket to find it here next time.':'Bấm trái tim ở vé để tìm lại dễ dàng trong lần ghé sau.'}</p></div>:<>
 {ids.length>available.length&&<p className="muted">{en?'Some saved tickets are not currently available in this language. They stay saved so you can check again later.':'Một số vé hiện chưa mở bán hoặc chưa có trong ngôn ngữ này. Vé vẫn được lưu để bạn kiểm tra lại sau.'}</p>}
 {available.length>0&&<p className="favorites-result" role="status">{en?'Showing ':'Hiển thị '}{rows.length}/{available.length} {en?'available tickets':'vé hiện có'}</p>}
 {!rows.length&&available.length>0&&<div className="notice"><p>{en?'No saved tickets match your search.':'Chưa có vé đã lưu khớp nội dung tìm kiếm.'}</p><button type="button" className="outline-button" onClick={()=>setQuery('')}>{en?'Clear search':'Xóa tìm kiếm'}</button></div>}
 <div className="cards">{rows.map((p,i)=><ProductCard key={p.id} product={p} index={i} locale={locale}/>)}</div>
 </>}
 </>}
 </section>;
}
