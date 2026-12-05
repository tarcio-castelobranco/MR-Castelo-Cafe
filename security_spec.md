# Security Specification — MR Castelo Café

## 1. Data Invariants
1. **Identity Isolation**: Users can only read/write their own `profiles/{uid}` and `addresses` where `userId == request.auth.uid`.
2. **RBAC Protection**: Users cannot assign themselves `'admin'` in `user_roles/{uid}`; only verified admins (bootstrapped admin email with `email_verified == true` or existing admin role doc) can manage roles, products, categories, banners, store settings, delivery zones, and coupons.
3. **Order Integrity**: A customer can only create an order with `userId == request.auth.uid`, initial `status` in `['recebido', 'aguardando_pagamento']`, and initial `paymentStatus` in `['pending', 'awaiting_payment']`. Customers can never self-mark an order or payment as `'paid'`.
4. **Inventory Integrity**: Customers cannot create or inflate inventory. During atomic checkout transactions, customers can only decrement `stockAvailable` (strictly `>= 0` and `< existing`) and log a corresponding `inventory_movements` entry tied to their order.
5. **PII Isolation**: Customer orders, addresses, profiles, payments, and newsletter subscriber lists are never publicly readable or listable without matching `userId == request.auth.uid` or `isAdmin()`.
6. **Temporal Integrity**: `createdAt` and `updatedAt` timestamps must match `request.time`; `createdAt` and `userId` are immutable after creation.

## 2. Dirty Dozen Payloads (Must Return PERMISSION_DENIED)
1. **Privilege Escalation**: Customer writes `user_roles/{uid}` with `{ uid, role: "admin" }`.
2. **Order Payment Spoofing**: Customer creates `orders/{id}` with `paymentStatus: "paid"` or `status: "pago"`.
3. **Cross-User Order Read**: Customer A reads or lists Customer B's order (`userId != auth.uid`).
4. **Shadow Field Injection**: Customer creates `profiles/{uid}` with unallowed field `isAdmin: true`.
5. **Inventory Inflation**: Customer updates `products/{id}` setting `stockAvailable: 9999`.
6. **Price Tampering**: Customer updates `products/{id}` setting `price: 0.01` during checkout.
7. **Unverified Admin Email**: Unverified token (`email_verified: false`) attempts admin write on `store_settings/main`.
8. **Malformed Document ID**: Client writes `orders/../../etc/passwd` or >128 char ID (blocked by `isValidId`).
9. **Newsletter Scraping**: Unauthenticated or non-admin user runs `list` on `newsletter_subscribers`.
10. **PII Leak on Addresses**: Customer queries `addresses` without `userId == auth.uid`.
11. **Backdated Order Timestamp**: Customer submits `createdAt` from client clock instead of `request.time`.
12. **Payment Self-Approval**: Customer updates `payments/{id}` changing `status` to `"paid"`.
