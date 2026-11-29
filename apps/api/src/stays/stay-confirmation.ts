import {z} from 'zod';

export const stayConfirmationFields={
 hotelConfirmation:z.string().trim().max(120).regex(/^[^\u0000-\u001f\u007f]*$/,'Mã xác nhận không chứa ký tự điều khiển.').optional(),
 guestInstructions:z.string().trim().max(2000).optional(),
 guestInstructionsEn:z.string().trim().max(2000).optional()
};
type Details={hotelConfirmation?:string;guestInstructions?:string;guestInstructionsEn?:string;hotelConfirmedAt?:string};
export function visibleStayConfirmation(status:string,data:Details){
 if(!['CONFIRMED','CHECKED_IN','COMPLETED'].includes(status))return null;
 return {reference:data.hotelConfirmation||'',instructions:data.guestInstructions||'',instructionsEn:data.guestInstructionsEn||'',confirmedAt:data.hotelConfirmedAt||null};
}
export function stayConfirmationMail(status:string,data:Details,en=false){
 const c=visibleStayConfirmation(status,data);if(!c)return '';
 const instructions=en?(c.instructionsEn||c.instructions):c.instructions;
 return [c.reference?(en?'Property confirmation: ':'Mã xác nhận khách sạn: ')+c.reference:'',instructions?(en?'Arrival instructions:':'Hướng dẫn nhận phòng:')+'\n'+instructions:''].filter(Boolean).join('\n\n');
}
