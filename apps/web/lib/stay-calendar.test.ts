import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stayCalendar} from './stay-calendar';
import type {StayConfirmationSheet} from './stay-print';
const sheet={code:'JH0123456789',version:3,status:'CONFIRMED',hotelName:'Khách sạn Hội An',roomName:'Deluxe',address:'12 Đường mẫu, Hội An',checkIn:'2099-12-31',checkOut:'2100-01-02',checkInTime:'14:00',checkOutTime:'12:00',guest:{name:'PRIVATE GUEST',email:'private@example.test',phone:'PRIVATE PHONE',note:'PRIVATE NOTE'},total:987654,confirmation:{reference:'HOTEL-001',instructions:'PRIVATE ARRIVAL',instructionsEn:'PRIVATE EN',confirmedAt:null}} as StayConfirmationSheet;
test('calendar exports Vietnam check-in/out times as UTC and only whitelisted booking details',()=>{
 const value=stayCalendar(sheet,false,new Date('2099-01-01T00:00:00Z')),text=value.content.replace(/\r\n /g,'');
 assert.equal(value.filename,'jinmemo-JH0123456789.ics');assert.match(text,/DTSTART:20991231T070000Z/);assert.match(text,/DTEND:21000102T050000Z/);assert.match(text,/SEQUENCE:3/);assert.match(text,/HOTEL-001/);assert.match(text,/Đường mẫu\\, Hội An/);assert.doesNotMatch(text,/PRIVATE|private@example|987654|accessKey|https?:|BEGIN:VALARM/);
 assert.match(stayCalendar(sheet,true).content.replace(/\r\n /g,''),/SUMMARY:Stay/);
 for(const status of ['PENDING','CANCELLED','EXPIRED','COMPLETED'])assert.throws(()=>stayCalendar({...sheet,status}));
 for(const patch of [{checkIn:'2099-02-30'},{checkOut:'2099-01-01'},{checkInTime:'25:00'},{code:'../unsafe'},{version:-1}])assert.throws(()=>stayCalendar({...sheet,...patch}));
});
test('calendar escapes injected properties and folds long Vietnamese text at UTF-8 boundaries',()=>{
 const value=stayCalendar({...sheet,hotelName:'ệ'.repeat(100)+'\r\nBEGIN:VALARM;X,',address:'Place\\Room; One, Two'}).content;
 assert.ok(value.endsWith('\r\n'));for(const line of value.split('\r\n'))assert.ok(new TextEncoder().encode(line).length<=75);
 const unfolded=value.replace(/\r\n /g,'');assert.equal(unfolded.split('\r\n').filter(line=>line.startsWith('BEGIN:')).length,2);assert.match(unfolded,/\\nBEGIN:VALARM\\;X\\,/);assert.match(unfolded,/LOCATION:Place\\\\Room\\; One\\, Two/);
 assert.equal(unfolded.includes('ệ'.repeat(100)),true);
});
