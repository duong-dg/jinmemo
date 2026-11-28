import {stayDay,stayNextDay,type StayProperty,type StayRoom,type StayVoucher} from './stays';

export function validStayDay(value:string|undefined):value is string{
 if(!value||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const date=new Date(value+'T00:00:00Z');
 return Number.isFinite(+date)&&date.toISOString().slice(0,10)===value;
}
export function stayCount(value:unknown,min:number,max:number,fallback=min){
 if(value===''||value===null||value===undefined)return fallback;
 const number=Number(value);
 return Number.isFinite(number)?Math.max(min,Math.min(max,Math.trunc(number))):fallback;
}
export function stayDateRange(checkIn:string|undefined,checkOut:string|undefined,limits:{minNights?:number;maxNights?:number}={},today=stayDay()){
 const start=validStayDay(checkIn)&&checkIn>=today?checkIn:today;
 const minNights=stayCount(limits.minNights,1,30),maxNights=stayCount(limits.maxNights,minNights,30,30);
 const minimum=stayNextDay(start,minNights),maximum=stayNextDay(start,maxNights);
 const end=!validStayDay(checkOut)||checkOut<minimum?minimum:checkOut>maximum?maximum:checkOut;
 return {checkIn:start,checkOut:end};
}
export function stayGuestHint(room:Pick<StayRoom,'maxGuests'|'maxAdults'|'maxChildren'>|undefined,rooms:number,adults:number,children:number,en=false){
 if(!room)return '';
 if(children>0&&!room.maxChildren)return en?'This room does not accommodate children. Please choose another room.':'Loại phòng này không nhận trẻ em. Vui lòng chọn loại phòng khác.';
 const needed=Math.max(Math.ceil((adults+children)/room.maxGuests),Math.ceil(adults/room.maxAdults),children?Math.ceil(children/room.maxChildren):0);
 return needed>rooms?(en?`Please select at least ${needed} rooms or choose another room type for this group.`:`Cần ít nhất ${needed} phòng hoặc chọn loại phòng khác cho số khách này.`):'';
}
export function stayContactError(contact:{name:string;phone:string},en=false){
 if(contact.name.trim().length<2)return en?'Please enter the guest’s full name.':'Vui lòng điền họ tên người đặt phòng.';
 const phone=contact.phone.trim(),digits=phone.replace(/\D/g,'').length;
 if(!/^\+?[0-9 ()-]{8,25}$/.test(phone)||digits<8||digits>15)return en?'Please enter a phone number with 8–15 digits.':'Số điện thoại cần có từ 8 đến 15 chữ số.';
 return '';
}
const integer=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=min&&value<=max;
export type StayRateDraft={from:string;to:string;price:string;stock:string;closed:string;discount:string;discountValue:string;priority:number;costMode?:string;cost?:string};
export function stayRateFormError(draft:StayRateDraft,selectedCount:number){
 if(!selectedCount)return 'Chọn ít nhất một loại phòng còn trong danh sách.';
 if(!validStayDay(draft.from)||!validStayDay(draft.to)||draft.from>draft.to)return 'Chọn khoảng đêm hợp lệ; đêm kết thúc không trước đêm bắt đầu.';
 if(!draft.price&&!draft.stock&&!draft.closed&&!draft.discount&&!draft.costMode)return 'Điền ít nhất một thay đổi về giá, tồn, mở/khóa bán hoặc ưu đãi.';
 if(draft.price!==''&&!integer(Number(draft.price),0,100000000))return 'Giá riêng cần là số nguyên từ 0 đến 100.000.000 VND.';
 if(draft.stock!==''&&!integer(Number(draft.stock),0,1000))return 'Tồn riêng cần là số nguyên từ 0 đến 1.000 phòng.';
 if(draft.costMode==='SET'&&(draft.cost===undefined||draft.cost===''||!integer(Number(draft.cost),0,100000000)))return 'Giá vốn riêng cần là số nguyên từ 0 đến 100.000.000 VND.';
 if(!integer(draft.priority,0,1000))return 'Độ ưu tiên cần là số nguyên từ 0 đến 1.000.';
 if(draft.discount&&draft.discount!=='NONE'&&(draft.discountValue===''||!integer(Number(draft.discountValue),0,draft.discount==='PERCENT'?100:100000000)))return draft.discount==='PERCENT'?'Điền mức giảm phần trăm từ 0 đến 100.':'Điền mức giảm là số nguyên từ 0 đến 100.000.000 VND.';
 return '';
}
export function stayPropertyFormError(property:StayProperty):{tab:string;message:string;roomId?:string}|null{
 const general=(message:string)=>({tab:'general',message});
 if(!property.name.trim()||!property.destination.trim()||property.address.trim().length<3)return general('Điền tên cơ sở, điểm đến và địa chỉ đầy đủ trong tab Thông tin cơ sở.');
 const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
 if(!slug.test(property.slug)||['booking','tra-cuu'].includes(property.slug)||property.slugEn&&(!slug.test(property.slugEn)||['booking','tra-cuu'].includes(property.slugEn)))return general('Đường dẫn không hợp lệ hoặc trùng trang tra cứu. Kiểm tra đường dẫn Việt/Anh.');
 if(!integer(property.minNights,1,30)||!integer(property.maxNights,property.minNights,30))return general('Số đêm cần là số nguyên từ 1 đến 30; tối đa không nhỏ hơn tối thiểu.');
 if(!/^([01]\d|2[0-3]):[0-5]\d$/.test(property.checkInTime)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(property.checkOutTime))return general('Chọn đầy đủ giờ và phút nhận/trả phòng.');
 if(!integer(property.sortOrder,0,10000))return general('Thứ tự hiển thị cần là số nguyên từ 0 đến 10.000.');
 if(property.status==='PUBLISHED'&&!property.rooms.some(room=>room.active))return {tab:'rooms',message:'Thêm ít nhất một loại phòng đang mở bán trước khi xuất bản.'};
 if(property.mapUrl){try{const url=new URL(property.mapUrl);if(url.protocol!=='https:'||url.username||url.password)return general('Link bản đồ cần bắt đầu bằng https:// và không chứa tài khoản đăng nhập.');}catch{return general('Link bản đồ không hợp lệ.');}}
 for(const room of property.rooms){
  const invalid=(message:string)=>({tab:'rooms',roomId:room.id,message:(room.name||'Loại phòng mới')+': '+message});
  if(!room.name.trim())return invalid('điền tên loại phòng.');
  if(!integer(room.price,1,100000000)||!integer(room.stock,0,1000))return invalid('giá cần là số nguyên lớn hơn 0, tồn từ 0 đến 1.000 phòng.');
  if(room.cost!==undefined&&room.cost!==null&&!integer(room.cost,0,100000000))return invalid('giá vốn cần là số nguyên từ 0 đến 100.000.000 VND hoặc để trống.');
  if(!integer(room.maxGuests,1,30)||!integer(room.maxAdults,1,room.maxGuests)||!integer(room.maxChildren,0,Math.min(20,room.maxGuests)))return invalid('sức chứa người lớn/trẻ em không được vượt tổng khách; dùng số nguyên.');
  if(room.saleFrom&&!validStayDay(room.saleFrom)||room.saleTo&&!validStayDay(room.saleTo)||room.saleFrom&&room.saleTo&&room.saleFrom>room.saleTo)return invalid('khoảng đêm đã có giá không hợp lệ.');
  if(!integer(room.discount.value,0,room.discount.type==='PERCENT'?100:100000000))return invalid('kiểm tra lại mức ưu đãi cơ bản.');
 }
 return null;
}
export function stayVoucherFormError(voucher:StayVoucher){
 if(!validStayDay(voucher.validFrom)||!validStayDay(voucher.validTo)||voucher.validFrom>voucher.validTo)return 'Ngày kết thúc hiệu lực không trước ngày bắt đầu.';
 if(voucher.checkInFrom&&!validStayDay(voucher.checkInFrom)||voucher.checkInTo&&!validStayDay(voucher.checkInTo)||voucher.checkInFrom&&voucher.checkInTo&&voucher.checkInFrom>voucher.checkInTo)return 'Khoảng ngày nhận phòng áp dụng voucher không hợp lệ.';
 if(!integer(voucher.value,1,voucher.type==='PERCENT'?100:100000000))return 'Mức giảm phải là số nguyên; phần trăm tối đa 100%.';
 if(!integer(voucher.minNights,1,30)||!integer(voucher.minSubtotal,0,15000000000)||voucher.maxDiscount!==null&&!integer(voucher.maxDiscount,1,15000000000)||voucher.maxUses!==null&&!integer(voucher.maxUses,1,1000000))return 'Kiểm tra giới hạn số đêm, giá trị đơn, mức giảm tối đa và số lượt dùng; các giá trị phải là số nguyên.';
 return '';
}
