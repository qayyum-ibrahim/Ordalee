# Ordalee API Contract — v1

Base URL: /api/v1
All responses follow the EB's envelope:
  Success: { "success": true, "data": {...}, "message": "..." }
  Error:   { "success": false, "error": { "code": "...", "message": "..." } }

## Auth
POST   /auth/register          { phone, password } -> { accessToken } (logs in straight away, refresh token set as httpOnly cookie)
                               { email, password } still works for older installed copies of the app
POST   /auth/verify-email      { token }
POST   /auth/login             { identifier, password } (identifier = phone or email) -> { accessToken } (refresh token set as httpOnly cookie)
POST   /auth/refresh           (cookie) -> { accessToken }
POST   /auth/logout
POST   /auth/forgot-password   { identifier } (sends a link only if the account has an email)
POST   /auth/reset-password    { token, newPassword }
GET    /auth/me                -> { userId, phone?, email?, emailVerified }
PATCH  /auth/phone             { phone, password } (add or change the login number)

Phone numbers are stored as +<country code><number>. A number with no country
code is treated as Nigerian. Numbers are not verified yet.

## Business
POST   /businesses             { name, phone, email?, address?, currency?, receiptPrefix?, taxPercentage? }
GET    /businesses/me
PATCH  /businesses/:id

## Receipts
POST   /businesses/:businessId/receipts
  Body: { clientReceiptId, customerName?, items[], discountType?, discountValue?, notes?, paymentMethod, clientCreatedAt }
  An item's quantity can be a part, like 0.6 or 0.006, but must be above 0.
  Each line total is rounded to a whole kobo.
  Idempotent on clientReceiptId — if a receipt with that clientReceiptId
  already exists for this business, return the existing one (200) instead
  of creating a duplicate. This is what makes retried offline syncs safe.

GET    /businesses/:businessId/receipts
  Query: from?, to?, search?, page?, limit?

GET    /businesses/:businessId/receipts/:id
GET    /businesses/:businessId/receipts/:id/pdf   (server-side backup copy)

## Products
Things a business sells often. Receipts keep their own copy of the name and
price, so changing or removing a product never changes an old receipt.

GET    /businesses/:businessId/products
  Returns: products[] of { _id, clientProductId, name, priceMinor, timesSold },
           most sold in the last 90 days first
POST   /businesses/:businessId/products       { clientProductId, name, priceMinor }
  Idempotent on clientProductId. 409 PRODUCT_EXISTS if the name is used,
  ignoring capital letters and extra spaces. 409 PRODUCT_LIMIT above 500.
PATCH  /businesses/:businessId/products/:id   { name, priceMinor }
DELETE /businesses/:businessId/products/:id

## Dashboard
GET    /businesses/:businessId/dashboard
  Returns: todayRevenueMinor, weekRevenueMinor, monthRevenueMinor,
           todayReceiptCount, recentReceipts[]