'use client';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import type {CountryCode} from 'libphonenumber-js/max';
import {phoneCountries,searchPhoneCountries} from '../../lib/phone-countries';

export function PhoneCountryPicker({value,en,onChoose,onClose}:{value:CountryCode;en:boolean;onChoose:(code:CountryCode)=>void;onClose:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null),search=useRef<HTMLInputElement>(null),[query,setQuery]=useState(''),[active,setActive]=useState(0),id=useId();
  const countries=useMemo(()=>phoneCountries(en),[en]),results=searchPhoneCountries(countries,query);
  useEffect(()=>{const node=dialog.current;node?.showModal();search.current?.focus();return()=>node?.close();},[]);
  useEffect(()=>{dialog.current?.querySelector('[data-active="true"]')?.scrollIntoView({block:'nearest'});},[active,query]);
  function choose(code:CountryCode){dialog.current?.close();onChoose(code);}
  return <dialog ref={dialog} className="phone-country-dialog" aria-labelledby={id+'-title'} onCancel={e=>{e.stopPropagation();onClose();}} onClick={e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose();}}}>
    <div className="phone-country-heading"><h2 id={id+'-title'}>{en?'Country calling code':'Chọn mã quốc gia'}</h2><button type="button" onClick={onClose} aria-label={en?'Close':'Đóng'}>×</button></div>
    <input ref={search} className="phone-country-search" type="search" role="combobox" aria-label={en?'Search country or calling code':'Tìm quốc gia hoặc đầu số'} placeholder={en?'Country or code, e.g. Vietnam, +84':'Tên nước hoặc đầu số, VD: Việt Nam, +84'} autoComplete="off" aria-autocomplete="list" aria-expanded="true" aria-controls={id+'-list'} aria-activedescendant={results[active]?id+'-option-'+active:undefined} value={query} onChange={e=>{setQuery(e.target.value);setActive(0);}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dialog.current?.close();onClose();return;}if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();setActive(index=>Math.max(0,Math.min(results.length-1,index+(e.key==='ArrowDown'?1:-1))));}if(e.key==='Enter'){e.preventDefault();if(results[active])choose(results[active].code);}}}/>
    <div className="phone-country-list" id={id+'-list'} role="listbox" aria-label={en?'Countries':'Quốc gia'}>{results.map((country,index)=><button type="button" role="option" aria-selected={country.code===value} data-active={index===active} id={id+'-option-'+index} key={country.code} tabIndex={-1} onClick={()=>choose(country.code)}><span className="phone-country-iso">{country.code}</span><span className="phone-country-name">{country.name}{country.code===value&&<small>{en?'Selected':'Đang chọn'}</small>}</span><strong>+{country.dial}</strong></button>)}{!results.length&&<p role="status">{en?'No matching countries.':'Không tìm thấy quốc gia phù hợp.'}</p>}</div>
  </dialog>;
}
