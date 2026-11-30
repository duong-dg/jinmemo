'use client';
import {useEffect,useId,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {PhoneCountryPicker} from './phone-country-picker';
import {getCountryCallingCode,type CountryCode} from 'libphonenumber-js/max';
import {contactPhone,contactPhoneError,emailSuggestion} from '../../lib/contact-validation';
import './contact-fields.css';

export function PhoneField({name='phone',en=false,required=false,defaultValue=''}:{name?:string;en?:boolean;required?:boolean;defaultValue?:string}){
  const [value,setValue]=useState(defaultValue),[country,setCountry]=useState<CountryCode>('VN'),[touched,setTouched]=useState(false),[choosing,setChoosing]=useState(false);
  const input=useRef<HTMLInputElement>(null),edited=useRef(false),id=useId();
  const parsed=contactPhone(value,country),error=contactPhoneError(value,en,required,country);
  const trigger=useRef<HTMLButtonElement>(null);
  function closePicker(){setChoosing(false);trigger.current?.focus();}
  useEffect(()=>{if(!edited.current)setValue(defaultValue);},[defaultValue]);
  useEffect(()=>{input.current?.setCustomValidity(error);},[error]);
  useEffect(()=>{if(parsed?.country&&(value.trim().startsWith('+')||value.trim().startsWith('00')))setCountry(parsed.country);},[value,parsed?.country]);
  return <span className="contact-phone-field">
    <span className="contact-phone-controls"><button ref={trigger} type="button" className="contact-phone-country" aria-label={(en?'Phone country code: ':'Mã quốc gia điện thoại: ')+country+' +'+getCountryCallingCode(country)} aria-haspopup="dialog" aria-expanded={choosing} onClick={e=>{e.preventDefault();setChoosing(true);}}><span>{country} +{getCountryCallingCode(country)}</span><span aria-hidden="true">⌄</span></button>
    <input ref={input} aria-label={en?'Phone number':'Số điện thoại'} aria-describedby={touched&&error?id:undefined} aria-invalid={touched&&!!error} type="tel" inputMode="tel" autoComplete="tel" required={required} maxLength={40} value={value} placeholder={en?'Phone number':'Số điện thoại'} onInvalid={()=>setTouched(true)} onBlur={()=>setTouched(true)} onChange={e=>{edited.current=true;setValue(e.target.value);e.target.setCustomValidity(contactPhoneError(e.target.value,en,required,country));}}/></span>
    <input type="hidden" name={name} value={parsed?.number||value.trim()}/>
    {choosing&&createPortal(<PhoneCountryPicker value={country} en={en} onClose={closePicker} onChoose={code=>{if(parsed&&(value.trim().startsWith('+')||value.trim().startsWith('00')))setValue(parsed.nationalNumber);setCountry(code);setTouched(true);edited.current=true;closePicker();input.current?.focus();}}/>,document.body)}
    {touched&&error&&<small id={id} className="contact-field-error" role="status">{error}</small>}
  </span>;
}

export function EmailField({name='email',en=false,required=false,defaultValue=''}:{name?:string;en?:boolean;required?:boolean;defaultValue?:string}){
  const [value,setValue]=useState(defaultValue),[touched,setTouched]=useState(false),input=useRef<HTMLInputElement>(null),id=useId(),suggestion=emailSuggestion(value);
  return <span className="contact-email-field"><input ref={input} name={name} type="email" autoComplete="email" required={required} maxLength={200} value={value} placeholder="name@example.com" aria-describedby={touched&&suggestion?id:undefined} onChange={e=>setValue(e.target.value)} onBlur={()=>{setValue(value.trim());setTouched(true);}}/>
    {touched&&suggestion&&<small id={id} className="contact-email-suggestion">{en?'Did you mean ':'Có phải bạn muốn nhập '}<button type="button" onClick={()=>{setValue(suggestion);input.current?.focus();}}>{suggestion}</button>?</small>}
  </span>;
}
