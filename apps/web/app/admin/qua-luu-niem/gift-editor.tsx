'use client';
import {useEffect,useRef,useState} from 'react';
import {GiftOrders} from './gift-orders';
import {adminApi} from '../shared/admin-api';
import {ImageField} from '../shared/media-picker';
import {areaSearchText} from '../../../lib/ride-area-search';
import './gift-admin.css';
import {giftMoney,type GiftConfig,type GiftPromotion} from '../../qua-luu-niem/shop';

type Config=GiftConfig&{version:number};
export function GiftEditor({view='products'}:{view?:'products'|'orders'|'settings'}){
 const [config,setConfig]=useState<Config>();
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 const [query,setQuery]=useState(''),[editing,setEditing]=useState(false);
 const search=areaSearchText(query);
 const visibleItems=config?.items.filter(row=>areaSearchText(row.name+' '+row.description).includes(search))||[];
 function openEditor(){setError('');setNotice('');setEditing(true);dialog.current?.showModal();}
 const [draft,setDraft]=useState({id:'',name:'',description:'',nameEn:'',descriptionEn:'',price:'',stock:'',imageId:undefined as string|undefined,active:false});
 const [shippingFee,setShippingFee]=useState(''),[enabled,setEnabled]=useState(false),[promotions,setPromotions]=useState<GiftPromotion[]>([]);
 const product= draft.id ? config?.items.find(item=>item.id===draft.id) : undefined;
 const valid=!!draft.name.trim()&&draft.price!==''&&draft.stock!==''&&Number.isInteger(Number(draft.price))&&Number(draft.price)>0&&Number(draft.price)<=100000000&&Number.isSafeInteger(Number(draft.stock))&&Number(draft.stock)>=0;
 const item={...draft,name:draft.name.trim(),price:Number(draft.price),stock:Number(draft.stock)};
 const dirty=!product||(['name','description','nameEn','descriptionEn','price','stock','active','imageId'] as const).some(key=>product[key]!==item[key]);
 function reset(){setDraft({id:'',name:'',description:'',nameEn:'',descriptionEn:'',price:'',stock:'',imageId:undefined,active:false});}
 async function run(action:()=>Promise<void>){
  setBusy(true);setError('');setNotice('');
  try{await action();}catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function load(){const data=await adminApi('gifts');setConfig(data.config);setShippingFee(String(data.config.shippingFee));setEnabled(data.config.enabled);setPromotions(data.config.promotions||[]);}
 useEffect(()=>{if(view!=='orders')void run(load);},[view]);
 return <section>
  {error&&!editing&&<p className="admin-error" role="alert">{error}</p>}
  {notice&&<p className="admin-success" role="status">{notice}</p>}
  {view==='products'&&config&&<>
   <div className="gift-admin-toolbar">
    <label>Tìm sản phẩm<input type="search" placeholder="Tên hoặc mô tả sản phẩm…" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <button type="button" className="button" disabled={busy||config.items.length>=200} onClick={()=>{reset();openEditor();}}>Thêm sản phẩm</button>
   </div>
   <div className="gift-admin-table">
    <table>
     <thead><tr><th scope="col">Sản phẩm</th><th scope="col">Giá bán</th><th scope="col">Còn bán</th><th scope="col">Hiển thị</th><th scope="col">Thao tác</th></tr></thead>
     <tbody>{visibleItems.map(row=><tr key={row.id}>
      <td><strong>{row.name}</strong></td><td>{giftMoney(row.price)}</td><td>{row.stock}</td><td>{row.active?'Đang hiện':'Đang ẩn'}</td>
      <td><button className="outline-button" type="button" aria-label={'Sửa '+row.name} disabled={busy} onClick={()=>{
       setDraft({...row,nameEn:row.nameEn||'',descriptionEn:row.descriptionEn||'',price:String(row.price),stock:String(row.stock),imageId:row.imageId});
       openEditor();
      }}>Sửa</button>
      <button className="outline-button gift-delete" type="button" aria-label={'Xóa '+row.name} disabled={busy} onClick={()=>{
       if(!window.confirm('Xóa sản phẩm “'+row.name+'”?'))return;
       void run(async()=>{
        setConfig(await adminApi('gifts',{...config,items:config.items.filter(item=>item.id!==row.id)}));
        setNotice('Đã xóa sản phẩm.');
       });
      }}>Xóa</button></td>
     </tr>)}</tbody>
    </table>
    {!visibleItems.length&&<p>{search?'Không tìm thấy sản phẩm phù hợp.':'Chưa có sản phẩm.'}</p>}
   </div>
   <dialog ref={dialog} className="gift-admin-dialog" aria-labelledby="gift-editor-title" onCancel={e=>{if(busy)e.preventDefault();}} onClose={()=>{setEditing(false);setError('');reset();}}>
   <form onSubmit={e=>{
    e.preventDefault();if(!valid||!dirty||busy||(!draft.id&&config.items.length>=200))return;
    void run(async()=>{
     const saved={...item,id:draft.id||crypto.randomUUID()};
     const items=draft.id?config.items.map(row=>row.id===saved.id?saved:row):[saved,...config.items];
     setConfig(await adminApi('gifts',{...config,items}));dialog.current?.close();setNotice('Đã lưu sản phẩm.');
    });
   }}>
    <fieldset className="config-card" disabled={busy}>
     <div className="gift-admin-dialog-heading">
      <h2 id="gift-editor-title">{draft.id?'Sửa sản phẩm':'Thêm sản phẩm'}</h2>
      <button type="button" className="outline-button" aria-label="Đóng popup sản phẩm" onClick={()=>dialog.current?.close()}>×</button>
     </div>
     <div className="field-grid">
      <label>Tên sản phẩm<input required maxLength={150} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
      <label>Tên sản phẩm · English<input maxLength={150} value={draft.nameEn} onChange={e=>setDraft({...draft,nameEn:e.target.value})}/></label>
      <label>Mô tả · English<textarea maxLength={2000} value={draft.descriptionEn} onChange={e=>setDraft({...draft,descriptionEn:e.target.value})}/></label>
      <label>Giá bán (VND)<input type="number" min={1} max={100000000} required value={draft.price} onChange={e=>setDraft({...draft,price:e.target.value})}/></label>
      <label>Số lượng còn bán<input type="number" min={0} required value={draft.stock} onChange={e=>setDraft({...draft,stock:e.target.value})}/></label>
      <label>Mô tả<textarea maxLength={2000} value={draft.description} onChange={e=>setDraft({...draft,description:e.target.value})}/></label>
     </div>
     <ImageField label="Ảnh sản phẩm" value={draft.imageId?{id:draft.imageId,alt:draft.name}:null} onChange={image=>setDraft({...draft,imageId:image?.id})}/>
     <label className="checkbox-label"><input type="checkbox" checked={draft.active} onChange={e=>setDraft({...draft,active:e.target.checked})}/> Hiện sản phẩm</label>
     {error&&<p className="admin-error" role="alert">{error}</p>}
     <div className="gift-admin-actions"><button className="button" disabled={!valid||!dirty||(!draft.id&&config.items.length>=200)}>{draft.id?'Lưu thay đổi':'Thêm sản phẩm'}</button>
     <button className="outline-button" type="button" onClick={()=>dialog.current?.close()}>Hủy</button></div>
    </fieldset>
   </form>
   </dialog>
  </>}
  {view==='settings'&&config&&<form onSubmit={e=>{
   e.preventDefault();if(!e.currentTarget.reportValidity()||busy||(!shippingFee.trim()||enabled===config.enabled&&Number(shippingFee)===config.shippingFee))return;
   void run(async()=>{setConfig(await adminApi('gifts',{...config,enabled,shippingFee:Number(shippingFee),promotions}));setNotice('Đã lưu thiết lập giao hàng và ưu đãi.');});
  }}>
   <fieldset className="config-card" disabled={busy}>
    <h2>Thiết lập giao hàng</h2>
    <p className="admin-hint">Bật/tắt quà lưu niệm tại <a href="/admin/phan-he">Cài đặt → Bật / tắt phân hệ</a>.</p>
    <label>Phí giao mỗi đơn trong Việt Nam (VND)<input type="number" min={0} max={10000000} step={1} required value={shippingFee} onChange={e=>setShippingFee(e.target.value)}/></label>
   <p className="admin-hint">Nhận tại quầy miễn phí.</p>
   <h2>Ưu đãi tặng quà theo số vé</h2>
   <p className="admin-hint">Chọn mốc số vé và kênh áp dụng. Phần hiển thị/quà tặng trong giỏ sẽ dùng đúng cấu hình này.</p>
   {promotions.map((promo,index)=><div key={promo.id} className="config-card" style={{margin:'12px 0'}}><div className="field-grid"><label>Tên chương trình<input value={promo.name} onChange={e=>setPromotions(rows=>rows.map((row,i)=>i===index?{...row,name:e.target.value}:row))}/></label><label>Số vé tối thiểu<input type="number" min={1} value={promo.minTickets} onChange={e=>setPromotions(rows=>rows.map((row,i)=>i===index?{...row,minTickets:Number(e.target.value)}:row))}/></label><label>Quà được chọn<select multiple value={promo.giftIds} onChange={e=>setPromotions(rows=>rows.map((row,i)=>i===index?{...row,giftIds:[...e.currentTarget.selectedOptions].map(option=>option.value)}:row))}>{config.items.filter(item=>item.active).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label>Kênh áp dụng<select multiple value={promo.channels} onChange={e=>setPromotions(rows=>rows.map((row,i)=>i===index?{...row,channels:[...e.currentTarget.selectedOptions].map(option=>option.value as 'WEB'|'POS'|'CTV')}:row))}><option value="WEB">Website</option><option value="POS">Tại quầy</option><option value="CTV">CTV</option></select></label></div><label className="checkbox-label"><input type="checkbox" checked={promo.enabled} onChange={e=>setPromotions(rows=>rows.map((row,i)=>i===index?{...row,enabled:e.target.checked}:row))}/> Đang áp dụng</label><button type="button" className="outline-button gift-delete" onClick={()=>setPromotions(rows=>rows.filter((_,i)=>i!==index))}>Xóa chương trình</button></div>)}
   <button type="button" className="outline-button" onClick={()=>setPromotions(rows=>[...rows,{id:crypto.randomUUID(),name:'Mua vé tặng quà',minTickets:5,giftIds:config.items.filter(item=>item.active).slice(0,1).map(item=>item.id),channels:['WEB'],enabled:false,maxUses:null}])}>Thêm chương trình</button>
   <br/><button className="button" disabled={!shippingFee.trim()||!Number.isInteger(Number(shippingFee))||Number(shippingFee)<0||Number(shippingFee)>10000000}>Lưu thiết lập</button>
   </fieldset>
  </form>}
  {view==='orders'&&<GiftOrders/>}
 </section>;
}
