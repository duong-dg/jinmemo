'use client';
import {useEffect,useRef,useState} from 'react';
import {useLocale} from './locale-context';

type Eligible={orderId:string;productName:string;variantName:string;eligible:boolean;reviewStatus:string|null};
type Draft={rating:string;displayName:string;comment:string};
const emptyDraft:Draft={rating:'5',displayName:'',comment:''};

export function BookingReview({code,accessKey}:{code:string;accessKey:string}){
 const en=useLocale()==='en';
 // A different private booking must never inherit drafts or pending responses.
 return <BookingReviewSession key={code+':'+accessKey} code={code} accessKey={accessKey} en={en}/>;
}

function BookingReviewSession({code,accessKey,en}:{code:string;accessKey:string;en:boolean}){
 const [rows,setRows]=useState<Eligible[]>([]),[drafts,setDrafts]=useState<Record<string,Draft>>({}),[error,setError]=useState(''),[busy,setBusy]=useState(false),[active,setActive]=useState(''),[notice,setNotice]=useState('');
 const submitting=useRef(false);
 useEffect(()=>{let live=true;const controller=new AbortController();if(!accessKey)return;
  void fetch('/api/v1/engagement/review-access',{method:'POST',headers:{'Content-Type':'application/json','X-JinMemo-Review':'1'},body:JSON.stringify({code,accessKey}),cache:'no-store',signal:controller.signal})
   .then(async response=>response.ok?await response.json():null).then(result=>{if(live&&result)setRows(result.data);}).catch(()=>{});
  return()=>{live=false;controller.abort();};
 },[code,accessKey]);
 if(!rows.some(row=>row.eligible||row.reviewStatus))return null;
 function change(orderId:string,field:keyof Draft,value:string){setDrafts(values=>({...values,[orderId]:{...(values[orderId]||emptyDraft),[field]:value}}));setError('');}
 function open(orderId:string){if(submitting.current)return;setActive(orderId);setError('');setNotice('');}
 async function submit(row:Eligible){
  if(submitting.current)return;
  const draft=drafts[row.orderId]||emptyDraft,displayName=draft.displayName.trim(),comment=draft.comment.trim();
  if(displayName.length<2||comment.length<15){setError(en?'Enter a display name of at least 2 characters and a review of at least 15 characters.':'Tên hiển thị cần ít nhất 2 ký tự, nội dung cần ít nhất 15 ký tự (không tính khoảng trắng đầu/cuối).');return;}
  submitting.current=true;setBusy(true);setError('');setNotice('');
  try{
   const response=await fetch('/api/v1/engagement/reviews',{method:'POST',headers:{'Content-Type':'application/json','X-JinMemo-Review':'1'},body:JSON.stringify({code,accessKey,orderId:row.orderId,rating:Number(draft.rating),displayName,comment,locale:en?'en':'vi'}),cache:'no-store'}),data=await response.json().catch(()=>null);
   if(!response.ok||!data?.ok)throw new Error(en?'Unable to submit. Please try again or check your private booking link.':typeof data?.message==='string'?data.message:'Chưa gửi được đánh giá. Vui lòng thử lại.');
   setRows(values=>values.map(value=>value.orderId===row.orderId?{...value,reviewStatus:data.status||'PENDING'}:value));setDrafts(values=>{const next={...values};delete next[row.orderId];return next;});setActive('');setNotice(en?'Thank you. Your review has been received.':'Cảm ơn bạn. Đã nhận đánh giá của bạn.');
  }catch(cause){setError(cause instanceof Error&&!(cause instanceof TypeError)?cause.message:en?'Unable to submit. Please try again.':'Chưa gửi được đánh giá. Vui lòng thử lại.');}
  finally{submitting.current=false;setBusy(false);}
 }
 return <section className="booking-review"><h3>{en?'Share your experience':'Chia sẻ trải nghiệm'}</h3>{rows.filter(row=>row.eligible||row.reviewStatus).map(row=>{
  const draft=drafts[row.orderId]||emptyDraft;
  return <div className="booking-review-item" key={row.orderId}><p><strong>{row.productName}</strong> · {row.variantName}</p>{row.reviewStatus?<small>{en?'Review received · ':'Đã nhận đánh giá · '}{row.reviewStatus==='APPROVED'?(en?'Published':'Đã duyệt'):row.reviewStatus==='PENDING'?(en?'Awaiting moderation':'Chờ duyệt'):(en?'Not published':'Không công khai')}</small>:active!==row.orderId?<button type="button" className="outline-button" disabled={busy} onClick={()=>open(row.orderId)}>{en?'Write a review':'Viết đánh giá'}</button>:<form key={row.orderId} onSubmit={event=>{event.preventDefault();void submit(row);}}>
   <fieldset disabled={busy}>
    <div className="booking-review-fields"><label>{en?'Rating':'Mức đánh giá'}<select name="rating" value={draft.rating} onChange={event=>change(row.orderId,'rating',event.target.value)} required>{[5,4,3,2,1].map(n=><option key={n} value={n}>{n} ★</option>)}</select></label>
    <label>{en?'Public display name':'Tên hiển thị công khai'}<input name="displayName" required minLength={2} maxLength={60} value={draft.displayName} onChange={event=>change(row.orderId,'displayName',event.target.value)} placeholder={en?'A display name, not your email':'Tên hiển thị, không phải email'}/></label></div>
    <label>{en?'Your experience':'Trải nghiệm của bạn'}<textarea name="comment" rows={4} required minLength={15} maxLength={2000} value={draft.comment} onChange={event=>change(row.orderId,'comment',event.target.value)}/></label>
    <div className="booking-review-help"><small>{en?'Do not include phone numbers, booking codes, QR codes or private details.':'Không điền số điện thoại, mã đơn, mã QR hoặc thông tin riêng tư.'}</small><small>{draft.comment.length}/2000</small></div>
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="booking-review-actions"><button className="button">{busy?(en?'Sending…':'Đang gửi…'):(en?'Submit review':'Gửi đánh giá')}</button><button type="button" className="outline-button" onClick={()=>{setActive('');setError('');}}>{en?'Close':'Đóng'}</button><small>{en?'Draft kept while this page is open.':'Nội dung được giữ tạm khi còn ở trang này.'}</small></div>
   </fieldset>
  </form>}</div>;
 })}{notice&&<p role="status">{notice}</p>}</section>;
}
