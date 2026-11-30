import {parsePhoneNumberFromString,type CountryCode} from 'libphonenumber-js/max';

export function contactPhone(value:string,country:CountryCode='VN'){
  const raw=value.trim().replace(/^00/,'+');
  if(!raw||raw.length>40||!/^\+?[0-9 ().-]+$/.test(raw))return null;
  const phone=parsePhoneNumberFromString(raw,{defaultCountry:country,extract:false});
  return phone?.isValid()?phone:null;
}
export function contactPhoneError(value:string,en=false,required=true,country:CountryCode='VN'){
  if(!required&&!value.trim())return '';
  return contactPhone(value,country)?'':en?'Enter a valid phone number and check the country code.':'Nhập số điện thoại hợp lệ và kiểm tra mã quốc gia.';
}
export function emailSuggestion(value:string){
  const [local,domain,...extra]=value.trim().split('@');
  if(!local||!domain||extra.length)return '';
  const corrections:Record<string,string>={'gmail.con':'gmail.com','gmai.com':'gmail.com','gmial.com':'gmail.com','gmail.cmo':'gmail.com','hotmail.con':'hotmail.com','outlook.con':'outlook.com','yahoo.con':'yahoo.com'};
  return corrections[domain.toLowerCase()]?local+'@'+corrections[domain.toLowerCase()]:'';
}
