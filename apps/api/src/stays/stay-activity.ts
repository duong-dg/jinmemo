export const stayActivityLabels:Record<string,string>={
 'stay.booking.create':'Tạo đặt phòng thủ công',
 'stay.booking.update':'Cập nhật đơn (nhật ký cũ)',
 'stay.booking.status.CONFIRMED':'Xác nhận phòng',
 'stay.booking.status.CHECKED_IN':'Ghi nhận khách đã nhận phòng',
 'stay.booking.status.COMPLETED':'Hoàn tất lưu trú',
 'stay.booking.status.CANCELLED':'Hủy đơn phòng',
 'stay.booking.arrival.update':'Cập nhật mã / hướng dẫn nhận phòng',
 'stay.booking.note.update':'Cập nhật ghi chú nội bộ',
 'stay.pay':'Ghi nhận đã thu đủ tiền',
 'stay.reconcile':'Gắn giao dịch đối soát vào đơn',
 'stay.mail.resend':'Yêu cầu gửi lại email trạng thái'
};
export function stayBookingActions(status:string,statusChanged:boolean,arrivalChanged:boolean,noteChanged:boolean){
 return [...(statusChanged?['stay.booking.status.'+status]:[]),...(arrivalChanged?['stay.booking.arrival.update']:[]),...(noteChanged?['stay.booking.note.update']:[])];
}
export function stayActivityRow(row:{id:string;action:string;admin_id:string;email?:string|null;created_at:string|Date}){
 const gateway=/^gateway:(VNPAY|SEPAY|SEPAY_CARD|PAYPAL)$/.exec(row.admin_id);
 // Never return raw actor IDs: legacy/system actors may contain sensitive values.
 return {id:row.id,label:stayActivityLabels[row.action],actor:row.email|| (gateway?'Cổng thanh toán '+gateway[1]:'Hệ thống / tài khoản cũ'),createdAt:row.created_at};
}
