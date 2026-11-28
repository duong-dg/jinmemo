'use client';
import {useEffect,useRef,useState} from 'react';
import {GiftOrders} from './gift-orders';
import {adminApi} from '../shared/admin-api';
import {ImageField} from '../shared/media-picker';
import {areaSearchText} from '../../../lib/ride-area-search';
import {blogProductChoices} from '../../../lib/product-domains';
import './gift-admin.css';
import {giftMoney,type GiftConfig,type GiftPromotion} from '../../qua-luu-niem/shop';

type Config=GiftConfig&{version:number};
export function GiftEditor({view='products'}:{view?:'products'|'orders'|'settings'}){
 const [config,setConfig]=useState<Config>();
 const [ticketProducts,setTicketProducts]=useState<{id:string;name:string}[]>([]);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const dialog=useRef<HTMLDialogElement>(null);
 const [query,setQuery]=useState(''),[editing,setEditing]=useState(false);
 const search=areaSearchText(query);
 const visibleItems=config?.items.filter(row=>areaSearchText(row.name+' '+row.description).includes(search))||[];
 function openEditor(){setError('');setNotice('');setEditing(true);dialog.current?.showModal();}
 const [draft,setDraft]=useState({id:'',name:'',description:'',nameEn:'',descriptionEn:'',price:'',stock:'',imageId:undefined as string|undefined,active:false,options:[] as {id:string;name:string;nameEn?:string;imageId?:string}[]});
 const [shippingFee,setShippingFee]=useState(''),[enabled,setEnabled]=useState(false),[promotions,setPromotions]=useState<GiftPromotion[]>([]);
 const product= draft.id ? config?.items.find(item=>item.id===draft.id) : undefined;
 const valid=!!draft.name.trim()&&draft.price!==''&&draft.stock!==''&&Number.isInteger(Number(draft.price))&&Number(draft.price)>0&&Number(draft.price)<=100000000&&Number.isSafeInteger(Number(draft.stock))&&Number(draft.stock)>=0;
 const item={...draft,name:draft.name.trim(),price:Number(draft.price),stock:Number(draft.stock)};
 const dirty=!product||(['name','description','nameEn','descriptionEn','price','stock','active','imageId','options'] as const).some(key=>product[key]!==item[key]);
 function reset(){setDraft({id:'',name:'',description:'',nameEn:'',descriptionEn:'',price:'',stock:'',imageId:undefined,active:false,options:[]});}
 async function run(action:()=>Promise<void>){
  setBusy(true);setError('');setNotice('');
  try{await action();}catch(e){setError((e as Error).message);}finally{setBusy(false);}
 }
 async function load(){const data=await adminApi('gifts');setConfig(data.config);setShippingFee(String(data.config.shippingFee));setEnabled(data.config.enabled);setPromotions(data.config.promotions||[]);if(view==='settings'){const products=await adminApi('products');setTicketProducts(blogProductChoices<{id:string;name:string;transport?:unknown;status?:string}>(products.data));}}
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
       setDraft({...row,nameEn:row.nameEn||'',descriptionEn:row.descriptionEn||'',price:String(row.price),stock:String(row.stock),imageId:row.imageId,options:row.options||[]});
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
     const saved={...item,options:draft.options.filter(option=>option.name.trim()).map(option=>({...option,name:option.name.trim()})),id:draft.id||crypto.randomUUID()};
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
     <section className="gift-model-admin"><h3>Mẫu / màu — cùng giá</h3><p className="admin-hint">Mỗi mẫu có tên Việt, tên Anh và hình riêng. Tồn kho dùng chung.</p>{draft.options.map((option,index)=><div className="config-card" key={option.id}><div className="field-grid"><label>Tên mẫu · Tiếng Việt<input required maxLength={100} value={option.name} onChange={e=>setDraft({...draft,options:draft.options.map((row,i)=>i===index?{...row,name:e.target.value}:row)})}/></label><label>Style name · English<input maxLength={100} value={option.nameEn||''} onChange={e=>setDraft({...draft,options:draft.options.map((row,i)=>i===index?{...row,nameEn:e.target.value}:row)})}/></label></div><ImageField label="Ảnh riêng của mẫu" value={option.imageId?{id:option.imageId,alt:option.name}:null} onChange={image=>setDraft({...draft,options:draft.options.map((row,i)=>i===index?{...row,imageId:image?.id}:row)})}/><button type="button" className="outline-button gift-delete" onClick={()=>setDraft({...draft,options:draft.options.filter((_,i)=>i!==index)})}>Xóa mẫu</button></div>)}<button type="button" className="outline-button" disabled={draft.options.length>=50} onClick={()=>setDraft({...draft,options:[...draft.options,{id:crypto.randomUUID(),name:'',nameEn:''}]})}>Thêm mẫu / màu</button></section>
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
   e.preventDefault();if(!e.currentTarget.reportValidity()||busy||!shippingFee.trim())return;
   void run(async()=>{setConfig(await adminApi('gifts',{...config,enabled,shippingFee:Number(shippingFee),promotions}));setNotice('Đã lưu thiết lập giao hàng và ưu đãi.');});
  }}>
   <fieldset className="config-card" disabled={busy}>
    <h2>Thiết lập giao hàng</h2>
    <h3>Nhận quà tại điểm trải nghiệm</h3>
    <div className="field-grid"><label>Tên điểm nhận<input value={config.ticketPickup?.name||''} placeholder="Ký Ức Hội An" onChange={e=>setConfig({...config,ticketPickup:{...(config.ticketPickup||{name:'',address:'',productIds:[]}),name:e.target.value}})}/></label><label>Địa chỉ điểm nhận<input value={config.ticketPickup?.address||''} onChange={e=>setConfig({...config,ticketPickup:{...(config.ticketPickup||{name:'',address:'',productIds:[]}),address:e.target.value}})}/></label><label>Pickup name · English<input value={config.ticketPickup?.nameEn||''} onChange={e=>setConfig({...config,ticketPickup:{...(config.ticketPickup||{name:'',address:'',productIds:[]}),nameEn:e.target.value}})}/></label><label>Address · English<input value={config.ticketPickup?.addressEn||''} onChange={e=>setConfig({...config,ticketPickup:{...(config.ticketPickup||{name:'',address:'',productIds:[]}),addressEn:e.target.value}})}/></label></div>
    <p>Hiện lựa chọn này khi khách mua kèm một trong các vé sau:</p>
    {ticketProducts.map(product=><label className="checkbox-label" key={product.id}><input type="checkbox" checked={config.ticketPickup?.productIds.includes(product.id)||false} onChange={e=>{const current=config.ticketPickup||{name:'',address:'',productIds:[]};setConfig({...config,ticketPickup:{...current,productIds:e.target.checked?[...current.productIds,product.id]:current.productIds.filter(id=>id!==product.id)}});}}/>{product.name}</label>)}
    <p className="admin-hint">Bật/tắt quà lưu niệm tại <a href="/admin/phan-he">Cài đặt → Bật / tắt phân hệ</a>.</p>
    <label>Phí giao mỗi đơn trong Việt Nam (VND)<input type="number" min={0} max={10000000} step={1} required value={shippingFee} onChange={e=>setShippingFee(e.target.value)}/></label>
   <p className="admin-hint">Nhận tại quầy miễn phí.</p>
   <h2>Ưu đãi tặng quà theo số vé</h2>
   <p className="admin-hint">Chọn mốc số vé và kênh áp dụng. Phần hiển thị/quà tặng trong giỏ sẽ dùng đúng cấu hình này.</p>
   {promotions.map((promo,index)=>{const update=(patch:Partial<GiftPromotion>)=>setPromotions(rows=>rows.map((row,i)=>i===index?{...row,...patch}:row));const toggle=(values:string[],id:string)=>values.includes(id)?values.filter(value=>value!==id):[...values,id];return <div key={promo.id} className="config-card gift-promotion"><div className="field-grid"><label>Tên chương trình<input required maxLength={120} value={promo.name} onChange={e=>update({name:e.target.value})}/></label><label>Số vé tối thiểu<input required type="number" min={1} max={10000} value={promo.minTickets} onChange={e=>update({minTickets:Number(e.target.value)})}/></label></div>
    <div className="field-grid"><label>Bắt đầu áp dụng<input type="date" value={promo.startDate||''} max={promo.endDate||undefined} onChange={e=>update({startDate:e.target.value||undefined})}/></label><label>Kết thúc áp dụng<input type="date" value={promo.endDate||''} min={promo.startDate||undefined} onChange={e=>update({endDate:e.target.value||undefined})}/></label></div><p className="admin-hint">Theo ngày đặt đơn, giờ Việt Nam. Để trống để không giới hạn ngày bắt đầu hoặc kết thúc.</p>
    <fieldset className="gift-promotion-options"><legend>Vé / tour áp dụng</legend><label className="checkbox-label"><input type="checkbox" checked={!promo.productIds?.length} onChange={e=>update({productIds:e.target.checked?[]:ticketProducts.slice(0,1).map(product=>product.id)})}/> Tất cả vé / tour</label><small>Chỉ số vé thuộc các sản phẩm được chọn mới tính vào mốc nhận quà.</small><div className="gift-promotion-checks">{ticketProducts.map(product=><label className="checkbox-label" key={product.id}><input type="checkbox" checked={!!promo.productIds?.includes(product.id)} onChange={()=>update({productIds:toggle(promo.productIds||[],product.id)})}/>{product.name}</label>)}</div></fieldset>
    <fieldset className="gift-promotion-options"><legend>Quà khách được chọn</legend><div className="gift-promotion-checks">{config.items.filter(item=>item.active||promo.giftIds.includes(item.id)).map(item=><label className="checkbox-label" key={item.id}><input type="checkbox" checked={promo.giftIds.includes(item.id)} onChange={()=>update({giftIds:toggle(promo.giftIds,item.id)})}/>{item.name}{!item.active?' (đang ẩn)':''}</label>)}</div>{!promo.giftIds.length&&<small role="alert">Chọn ít nhất một món quà trước khi lưu.</small>}</fieldset>
    <fieldset className="gift-promotion-options"><legend>Kênh áp dụng</legend><div className="gift-promotion-channels">{(['WEB','POS','CTV'] as const).map(channel=><label className="checkbox-label" key={channel}><input type="checkbox" checked={promo.channels.includes(channel)} onChange={()=>update({channels:toggle(promo.channels,channel) as GiftPromotion['channels']})}/>{({WEB:'Website online',POS:'Bán tại quầy',CTV:'Cộng tác viên'})[channel]}</label>)}</div>{!promo.channels.length&&<small role="alert">Chọn ít nhất một kênh bán.</small>}</fieldset>
    <label className="checkbox-label"><input type="checkbox" checked={promo.enabled} onChange={e=>update({enabled:e.target.checked})}/> Đang áp dụng</label><button type="button" className="outline-button gift-delete" onClick={()=>setPromotions(rows=>rows.filter((_,i)=>i!==index))}>Xóa chương trình</button></div>;})}
   <button type="button" className="outline-button" onClick={()=>setPromotions(rows=>[...rows,{id:crypto.randomUUID(),name:'Mua vé tặng quà',minTickets:5,giftIds:config.items.filter(item=>item.active).slice(0,1).map(item=>item.id),channels:['WEB'],enabled:false,maxUses:null}])}>Thêm chương trình</button>
   <br/><button className="button" disabled={!shippingFee.trim()||!Number.isInteger(Number(shippingFee))||Number(shippingFee)<0||Number(shippingFee)>10000000}>Lưu thiết lập</button>
   </fieldset>
  </form>}
  {view==='orders'&&<GiftOrders/>}
 </section>;
}
