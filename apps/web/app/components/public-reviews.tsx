'use client';
import {useEffect,useState} from 'react';

type Review={id:string;rating:number;display_name:string;comment:string;created_at:string};
type Reviews={count:number;average:number;page:number;pages:number;data:Review[]};

export function PublicReviews({productId,locale}:{productId:string;locale:string}){
 const en=locale==='en', [reviews,setReviews]=useState<Reviews|null>(null),[page,setPage]=useState(1),[attempt,setAttempt]=useState(0),[loading,setLoading]=useState(true),[error,setError]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();let active=true;setLoading(true);setError(false);
  void fetch('/api/v1/engagement/products/'+encodeURIComponent(productId)+'/reviews?page='+page,{cache:'no-store',signal:controller.signal})
   .then(async response=>{if(!response.ok)throw new Error('reviews');return await response.json() as Reviews;})
   .then(data=>{if(active)setReviews(previous=>({...data,data:page===1?data.data:[...new Map([...(previous?.data||[]),...data.data].map(row=>[row.id,row])).values()]}));})
   .catch(()=>{if(active)setError(true);}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;controller.abort();};
 },[productId,page,attempt]);
 return <section className="product-reviews" aria-busy={loading}>
  <div className="review-title"><h2>{en?'Reviews':'Đánh giá'}</h2><details className="review-info" onKeyDown={event=>{if(event.key==='Escape'){event.currentTarget.open=false;event.currentTarget.querySelector('summary')?.focus();}}}><summary aria-label={en?'About reviews':'Điều kiện gửi đánh giá'} title={en?'About reviews':'Điều kiện gửi đánh giá'}><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></svg></summary><p>{en?'Only paid bookings with a private booking link can submit a review on or after the visit date. Reviews are moderated before publication.':'Chỉ đơn đã thanh toán, tới ngày sử dụng và có liên kết riêng mới được gửi đánh giá. Nội dung được duyệt trước khi hiển thị.'}</p></details></div>
  {reviews&&<><p>{reviews.count?<><strong>★ {reviews.average.toFixed(1)}/5</strong> · {reviews.count} {en?'reviews':'đánh giá'}</>:(en?'No reviews yet.':'Chưa có đánh giá.')}</p>{reviews.data.map(r=><article key={r.id}><header><strong>{r.display_name}</strong><span aria-label={r.rating+'/5'}>{'★'.repeat(r.rating)}{'☆'.repeat(5-r.rating)}</span></header><p>{r.comment}</p><small>{new Date(r.created_at).toLocaleDateString(en?'en-GB':'vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} · {en?'Verified paid booking':'Đơn đã thanh toán'}</small></article>)}</>}
  <div className="review-load-more">
   {loading&&<p role="status">{en?'Loading reviews…':'Đang tải đánh giá…'}</p>}
   {error&&<><p role="alert">{en?'Unable to load reviews. Please try again.':'Chưa tải được đánh giá. Vui lòng thử lại.'}</p><button type="button" className="outline-button" disabled={loading} onClick={()=>{setLoading(true);setError(false);setAttempt(value=>value+1);}}>{en?'Try again':'Thử lại'}</button></>}
   {!error&&reviews&&reviews.page<reviews.pages&&<button type="button" className="outline-button" disabled={loading} onClick={()=>{setLoading(true);setPage(reviews.page+1);}}>{loading?(en?'Loading…':'Đang tải…'):(en?'Show more reviews':'Xem thêm đánh giá')}</button>}
  </div>
 </section>;
}
