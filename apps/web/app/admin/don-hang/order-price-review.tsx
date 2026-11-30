import React from 'react';
type PriceLine = {customerType:string;quantity:number;unitPrice:number;originalUnitPrice?:number};
const labels:Record<string,string>={ADULT:'Người lớn',CHILD:'Trẻ em',SENIOR:'Người cao tuổi',LOCAL_ADULT:'Người lớn · Địa phương',LOCAL_CHILD:'Trẻ em · Địa phương',LOCAL_SENIOR:'Người cao tuổi · Địa phương'};
const money=(value:number)=>value.toLocaleString('vi-VN')+'đ';

// Compare only prices captured when the order was created, never today's catalog.
export function OrderPriceReview({channel,lines}:{channel?:string;lines:PriceLine[]}){
  const changed=lines.filter(line=>line.quantity>0&&line.originalUnitPrice!==undefined&&line.originalUnitPrice!==line.unitPrice);
  if(channel!=='POS'||!changed.length)return null;
  const difference=changed.reduce((sum,line)=>sum+(line.unitPrice-line.originalUnitPrice!)*line.quantity,0);
  const change=(amount:number)=>amount===0?'Không đổi':(amount<0?'−':'+')+money(Math.abs(amount));
  return <details className="order-price-review">
    <summary><span>Điều chỉnh giá tại quầy <small>{changed.length} nhóm khách</small></span><strong>{change(difference)}</strong></summary>
    <div className="order-price-review-scroll" role="region" aria-label="Đối chiếu giá bán tại quầy" tabIndex={0}>
      <table><thead><tr><th scope="col">Nhóm khách</th><th scope="col">SL</th><th scope="col">Niêm yết / vé</th><th scope="col">Thực bán / vé</th><th scope="col">Chênh lệch</th></tr></thead>
        <tbody>{changed.map(line=><tr key={line.customerType}><th scope="row">{labels[line.customerType]||line.customerType}</th><td>{line.quantity}</td><td>{money(line.originalUnitPrice!)}</td><td>{money(line.unitPrice)}</td><td>{change((line.unitPrice-line.originalUnitPrice!)*line.quantity)}</td></tr>)}</tbody>
      </table>
    </div>
    <p>Chênh lệch đã tính theo số lượng. Giá niêm yết được lưu lúc tạo đơn; đây là đối chiếu giá bán, chưa trừ giá vốn.</p>
  </details>;
}
