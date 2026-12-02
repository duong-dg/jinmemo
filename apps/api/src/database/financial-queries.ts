// These statements are shared by the live services and the read-only PostgreSQL check.
export const refundJoins=" LEFT JOIN jinmemo_cart_orders co ON co.order_id=o.id LEFT JOIN jinmemo_checkout_members cm ON cm.entity_id=co.cart_id AND cm.kind='cartId' LEFT JOIN jinmemo_refunds rf ON (rf.root_kind='ORDER' AND rf.root_id=o.id) OR (rf.root_kind='CART' AND rf.root_id=co.cart_id) OR (rf.root_kind='BUNDLE' AND rf.root_id=cm.bundle_id::text) ";
export const eligibilityJoins=' LEFT JOIN jinmemo_order_archives a ON a.order_id=o.id'+refundJoins;
export const paidConditions="o.booking_status='CONFIRMED' AND o.payment_status='PAID' AND a.order_id IS NULL AND rf.id IS NULL";
export const reportBookingsSql='SELECT id,code,snapshot,booking_status,payment_status,created_at FROM jinmemo_orders WHERE created_at >= $1 AND created_at < $2';
export const reportPaymentsSql='SELECT p.order_id,p.amount,p.reference,p.created_at,m.method FROM jinmemo_order_payments p LEFT JOIN jinmemo_payment_methods m ON m.payment_id=p.id WHERE p.created_at >= $1 AND p.created_at < $2';
export const reportSoldIdsSql='SELECT o.id FROM jinmemo_orders o'+refundJoins+'WHERE o.created_at >= $1 AND o.created_at < $2 AND rf.id IS NULL';
export const reportCostsSql='SELECT a.order_id,a.quantity,a.unit_cost,a.released FROM jinmemo_supply_allocations a JOIN jinmemo_orders o ON o.id=a.order_id WHERE o.created_at >= $1 AND o.created_at < $2';
export const eligibleTicketSql='SELECT o.id,o.snapshot FROM jinmemo_orders o'+eligibilityJoins+'WHERE o.id=$1 AND '+paidConditions;
export const reviewHighlightsSql="SELECT r.id,r.rating,r.display_name,r.comment,r.created_at,p.id AS product_id FROM jinmemo_product_reviews r JOIN jinmemo_orders o ON o.id=r.order_id JOIN jinmemo_products p ON p.id=r.product_id"+eligibilityJoins+" WHERE r.status='APPROVED' AND r.locale=$1 AND p.data->>'status'='PUBLISHED' AND "+paidConditions+' ORDER BY r.created_at DESC,r.id LIMIT 3';
export const financialChecks=[
 {key:'bookings',label:'Đơn vé theo kỳ',sql:reportBookingsSql,values:['2000-01-01T00:00:00Z','2000-01-02T00:00:00Z']},
 {key:'receipts',label:'Khoản thu và hình thức thanh toán',sql:reportPaymentsSql,values:['2000-01-01T00:00:00Z','2000-01-02T00:00:00Z']},
 {key:'refunds',label:'Hoàn tiền vé / giỏ / thanh toán chung',sql:reportSoldIdsSql,values:['2000-01-01T00:00:00Z','2000-01-02T00:00:00Z']},
 {key:'costs',label:'Phân bổ nguồn vé và giá vốn',sql:reportCostsSql,values:['2000-01-01T00:00:00Z','2000-01-02T00:00:00Z']},
 {key:'eligibility',label:'Điều kiện đánh giá đơn đã trả tiền',sql:eligibleTicketSql,values:['00000000-0000-4000-8000-000000000000']},
 {key:'reviews',label:'Đánh giá công khai trên trang chủ',sql:reviewHighlightsSql,values:['vi']}
] as const;
