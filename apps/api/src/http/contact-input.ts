import {z} from 'zod';
import {parsePhoneNumberFromString} from 'libphonenumber-js/max';

export function validContactPhone(value:string){
  const raw=value.trim().replace(/^00/,'+');
  if(!raw||raw.length>40||!/^\+?[0-9 ().-]+$/.test(raw))return false;
  return !!parsePhoneNumberFromString(raw,{defaultCountry:'VN',extract:false})?.isValid();
}
// Validate without rewriting stored values or old idempotency fingerprints.
export const contactPhoneInput=z.string().trim().max(40).refine(validContactPhone,'Số điện thoại không hợp lệ. Số quốc tế cần mã quốc gia, ví dụ +84.');
export const optionalContactPhoneInput=z.string().trim().max(40).refine(value=>!value||validContactPhone(value),'Số điện thoại không hợp lệ. Số quốc tế cần mã quốc gia, ví dụ +84.');
export const contactEmailInput=z.string().trim().max(200).pipe(z.email({error:'Địa chỉ email không hợp lệ.'}));
