import {test} from 'node:test';
import assert from 'node:assert/strict';
import {installStayPrintPrivacy} from './stay-print';

function fixture(){
 let url=new URL('https://example.test/en/stays/booking?email=guest%40example.test#JH0123456789:'+ 'a'.repeat(64));
 const listeners=new Map<string,()=>void>(),document={title:'Your stay booking'},state={framework:'keep'},seen:{url:string;title:string}[]=[];
 const page={get location(){return {pathname:url.pathname,search:url.search,hash:url.hash};},history:{state,replaceState(saved:unknown,_unused:string,path?:string|URL|null){assert.equal(saved,state);url=new URL(String(path),url);}},print(){listeners.get('beforeprint')?.();seen.push({url:url.toString(),title:document.title});listeners.get('afterprint')?.();},addEventListener(event:string,listener:()=>void){listeners.set(event,listener);},removeEventListener(event:string,listener:()=>void){if(listeners.get(event)===listener)listeners.delete(event);}};
 return {page,document,listeners,seen,url:()=>url.toString(),navigate(path:string){url=new URL(path,url);}};
}
test('stay printing removes private query/hash from browser headers and restores the original page after printing',()=>{
 const f=fixture(),original=f.url(),privacy=installStayPrintPrivacy(f.page,f.document,'JinMemo - Stay confirmation - JH0123456789');
 privacy.print();assert.equal(f.seen[0].url,'https://example.test/en/stays/booking');assert.doesNotMatch(f.seen[0].title,/guest@|a{64}/);assert.equal(f.url(),original);assert.equal(f.document.title,'Your stay booking');
 privacy.print();assert.equal(f.seen.length,2);assert.equal(f.url(),original);privacy.dispose();assert.equal(f.listeners.size,0);
});
test('print cancellation/unmount, print errors and navigation never leave credentials in a printable URL or overwrite a new page',()=>{
 const f=fixture(),original=f.url(),privacy=installStayPrintPrivacy(f.page,f.document,'JinMemo print');
 f.listeners.get('beforeprint')?.();assert.equal(f.url(),'https://example.test/en/stays/booking');privacy.dispose();assert.equal(f.url(),original);
 const error=fixture(),errorOriginal=error.url();error.page.print=()=>{throw new Error('printer unavailable');};const broken=installStayPrintPrivacy(error.page,error.document,'JinMemo print');assert.throws(()=>broken.print(),/printer unavailable/);assert.equal(error.url(),errorOriginal);assert.equal(error.document.title,'Your stay booking');broken.dispose();
 const navigation=fixture(),old=installStayPrintPrivacy(navigation.page,navigation.document,'JinMemo print');navigation.listeners.get('beforeprint')?.();navigation.navigate('/en/stays');navigation.document.title='Other stays';old.dispose();assert.equal(navigation.url(),'https://example.test/en/stays');assert.equal(navigation.document.title,'Other stays');
});
