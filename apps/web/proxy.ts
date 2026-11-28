import{NextResponse,type NextRequest}from'next/server';
import{isPrivatePage}from'./lib/private-pages';

export function proxy(request:NextRequest){
 const headers=new Headers(request.headers);
 headers.set('x-jinmemo-locale',request.nextUrl.pathname==='/en'||request.nextUrl.pathname.startsWith('/en/')?'en':'vi');
 const response=NextResponse.next({request:{headers}});
 if(isPrivatePage(request.nextUrl.pathname)){
  response.headers.set('X-Frame-Options','DENY');
  response.headers.set('Content-Security-Policy',"frame-ancestors 'none'");
  response.headers.set('X-Content-Type-Options','nosniff');
  response.headers.set('Referrer-Policy','no-referrer');
  response.headers.set('Cache-Control','private, no-store');
  response.headers.set('X-Robots-Tag','noindex, nofollow, noarchive');
 }
 return response;
}
export const config={matcher:['/((?!api|_next|favicon.ico|robots.txt|sitemap.xml).*)']};
