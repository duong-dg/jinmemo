import {getCountries,getCountryCallingCode,type CountryCode} from 'libphonenumber-js/max';
export type PhoneCountry={code:CountryCode;name:string;englishName:string;vietnameseName:string;dial:string};
const fold=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
export function phoneCountries(en=false):PhoneCountry[]{
  const vi=new Intl.DisplayNames(['vi'],{type:'region'}),english=new Intl.DisplayNames(['en'],{type:'region'});
  return getCountries().map(code=>({code,name:(en?english:vi).of(code)||code,englishName:english.of(code)||code,vietnameseName:vi.of(code)||code,dial:getCountryCallingCode(code)})).sort((a,b)=>a.code==='VN'?-1:b.code==='VN'?1:a.name.localeCompare(b.name,en?'en':'vi'));
}
export function searchPhoneCountries(countries:PhoneCountry[],query:string){
  const text=fold(query.trim()),digits=text.replace(/^\+|^00/,'');
  if(!text)return countries;
  return countries.filter(c=>fold(c.name+' '+c.englishName+' '+c.vietnameseName+' '+c.code).includes(text)||/^\d+$/.test(digits)&&c.dial.startsWith(digits));
}
