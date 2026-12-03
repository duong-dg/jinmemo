'use client';
import {useState} from 'react';
import {draftQuoteHtml,draftQuoteText,type DraftQuote} from '../../../lib/draft-quote';
export function DraftQuoteActions({quote}:{quote:DraftQuote}){
 const [notice,setNotice]=useState(''),[fallback,setFallback]=useState('');
 async function copy(){setNotice('');setFallback('');let text='';try{text=draftQuoteText(quote);await navigator.clipboard.writeText(text);setNotice('Đã sao chép báo giá. Bạn có thể dán để gửi khách.');}catch(error){if(text){setFallback(text);setNotice('Chưa sao chép tự động được. Chọn nội dung bên dưới để sao chép thủ công.');}else setNotice((error as Error).message);}}
 function print(){setNotice('');try{const html=draftQuoteHtml(quote),popup=window.open('','_blank','width=900,height=900');if(!popup){setNotice('Trình duyệt đã chặn cửa sổ in. Cho phép cửa sổ bật lên để in báo giá.');return;}popup.opener=null;popup.document.open();popup.document.write(html);popup.document.close();popup.document.getElementById('print-quote')?.addEventListener('click',()=>popup.print());popup.focus();popup.print();}catch(error){setNotice((error as Error).message);}}
 return <div className="draft-quote-actions"><div><button type="button" className="outline-button" onClick={()=>void copy()}>Sao chép báo giá</button><button type="button" className="outline-button" onClick={print}>In báo giá / PDF</button></div>{notice&&<p role="status">{notice}</p>}{fallback&&<label>Nội dung báo giá<textarea readOnly rows={8} value={fallback} onFocus={event=>event.currentTarget.select()}/></label>}</div>;
}
