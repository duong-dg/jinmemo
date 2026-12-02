import {unlocalizedPath} from './i18n';

const sections=['/yeu-thich','/admin','/quay','/ctv','/gio-hang','/dat-ve','/tra-cuu','/nhan-ve','/chot-don','/dat-phong/tra-cuu','/thanh-toan/paypal'];
export function isPrivatePage(pathname:string){
 const path=unlocalizedPath(pathname);
 return /^\/jinmemo-[a-f0-9]{24}\/?$/.test(path)||sections.some(section=>path===section||path.startsWith(section+'/'));
}
