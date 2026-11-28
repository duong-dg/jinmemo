type Gift={code:string;status:string;data:{promotionCartId?:string;cancellationKind?:string;cancellationReason?:string;pickupCounterName?:string;address?:string;lines:{name:string;nameEn?:string;quantity:number}[]}};
export function giftMailSummary(gift:Gift|undefined,en=false){
 if(!gift?.data.promotionCartId)return '';
 const cancelled=gift.status==='CANCELLED',completed=gift.status==='COMPLETED';
 return [en?'COMPLIMENTARY GIFT':'QUÀ TẶNG KÈM',gift.code,...gift.data.lines.map(line=>(en?line.nameEn||line.name:line.name)+' × '+line.quantity+' · 0 VND'),cancelled?(en?(gift.data.cancellationKind==='QR_EXPIRED'?'Gift reservation expired because the QR payment window ended.':'Gift cancelled: the ticket order no longer qualifies.'):gift.data.cancellationReason||'Quà đã hủy do đơn vé không còn đủ điều kiện.'):completed?(en?'Gift collected.':'Quà đã được giao / nhận.'):(en?'Collect after paying for the qualifying adult tickets. Show this gift code and your booking code.':'Nhận quà sau khi thanh toán đủ vé người lớn áp dụng. Xuất trình mã quà và mã đặt vé.'),...(!cancelled?[gift.data.pickupCounterName,gift.data.address]:[])].filter(Boolean).join('\n');
}
