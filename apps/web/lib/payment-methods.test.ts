import {test} from 'node:test';
import assert from 'node:assert/strict';
import {webPaymentMethods,checkoutPaymentMethods,isManualPayment,isOnlinePayment,paymentLabel} from './payment-methods';
test('manual checkout stays available without online gateways; labels and gateway methods remain separate',()=>{
 assert.deepEqual(webPaymentMethods(),['PAY_LATER']);
 assert.deepEqual(webPaymentMethods(['VNPAY','SEPAY','CASH','unknown','VNPAY_QR']),['PAY_LATER','VNPAY_QR','SEPAY']);
 for(const method of ['CASH','PAY_LATER']){assert.equal(isManualPayment(method),true);assert.equal(isOnlinePayment(method),false);}
 assert.equal(isManualPayment('MANUAL_office'),true);assert.deepEqual(webPaymentMethods([],['MANUAL_office']),['MANUAL_office']);assert.deepEqual(webPaymentMethods([],[]),[]);assert.equal(isManualPayment('CREDIT'),false);assert.equal(isManualPayment('SEPAY'),false);assert.equal(isOnlinePayment('SEPAY'),true);
 assert.equal(paymentLabel('CASH'),'Thanh toán tiền mặt');assert.equal(paymentLabel('PAY_LATER',true),'Pay later');
});

test('delivery accepts only enabled online methods, while counter pickup keeps manual choices',()=>{
 const configured=webPaymentMethods(['SEPAY','VNPAY','PAYPAL'],['CASH','PAY_LATER','MANUAL_counter']);
 assert.deepEqual(checkoutPaymentMethods(configured,true),['SEPAY','VNPAY_QR','PAYPAL']);
 assert.deepEqual(checkoutPaymentMethods(configured,false),configured);
 assert.deepEqual(checkoutPaymentMethods(['CASH','MANUAL_counter'],true),[]);
 assert.deepEqual(checkoutPaymentMethods([],true),[]);
 assert.deepEqual(checkoutPaymentMethods(['SEPAY_CARD','VNPAY_CARD','unknown'],true),['SEPAY_CARD','VNPAY_CARD']);
 assert.equal(checkoutPaymentMethods(configured,true).includes('CASH'),false);
});
