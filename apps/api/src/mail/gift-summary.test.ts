import {test} from 'node:test';
import assert from 'node:assert/strict';
import {giftMailSummary} from './gift-summary';
test('gift email shows free item and pickup instructions in both languages, without claiming payment',()=>{
 const gift={code:'JM-G123',status:'PENDING',data:{promotionCartId:'cart',pickupCounterName:'Quầy Hội An',address:'12 Trần Phú',lines:[{name:'Búp bê A',nameEn:'Doll A',quantity:1}]}};
 assert.equal(giftMailSummary(undefined),'');
 assert.match(giftMailSummary(gift),/Búp bê A × 1 · 0 VND/);assert.match(giftMailSummary(gift),/sau khi thanh toán đủ vé người lớn/);assert.match(giftMailSummary(gift),/12 Trần Phú/);
 assert.match(giftMailSummary(gift,true),/Doll A/);
 const cancelled=giftMailSummary({...gift,status:'CANCELLED'});assert.match(cancelled,/đã hủy/);assert.doesNotMatch(cancelled,/12 Trần Phú|Xuất trình/);
 assert.match(giftMailSummary({...gift,status:'COMPLETED'}),/đã được giao/);
 assert.match(giftMailSummary({...gift,status:'CANCELLED',data:{...gift.data,cancellationKind:'QR_EXPIRED',cancellationReason:'Hết thời gian thanh toán QR'}}),/Hết thời gian thanh toán QR/);
 assert.match(giftMailSummary({...gift,status:'CANCELLED',data:{...gift.data,cancellationKind:'QR_EXPIRED'}},true),/QR payment window ended/);
});
