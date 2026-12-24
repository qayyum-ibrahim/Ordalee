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
  For a sale on credit, also send paidNowMinor (0 or more), customerName, and
  customerId? or customerPhone?. The rest of the total becomes creditMinor.
  Without paidNowMinor the sale is paid in full.
  Every receipt in an answer has owedMinor: what is still owed on it today.
  An item's quantity can be a part, like 0.6 or 0.006, but must be above 0.
  Each line total is rounded to a whole kobo.
  Idempotent on clientReceiptId — if a receipt with that clientReceiptId
  already exists for this business, return the existing one (200) instead
  of creating a duplicate. This is what makes retried offline syncs safe.

GET    /businesses/:businessId/receipts
  Query: from?, to?, search?, page?, limit?, payment?
  payment: cash | transfer | pos | other | owed. Voided sales are left out.
  With payment, also returns paymentSummary { saleCount, amountMinor, debtsPaidMinor }.
  amountMinor is the money paid on the day of the sale, or for owed, what is
  still to be paid. debtsPaidMinor is what customers paid towards their debts
  in the same days, with the same method.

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

## Costs, expenses and profit
Profit = sales - tax - cost of goods - expenses.
An item or product can have costMinor: what one cost the seller. It is private
and must never be shown on a receipt or PDF. Missing means not known, and then
the profit is only the most it can be.
Receipts have costTotalMinor and missingCostCount. Both are missing on sales
from before costs existed.

GET    /businesses/:businessId/dashboard
  Returns: { asOf, today, week, month, recentReceipts }. Each period has
           { salesMinor, taxMinor, costMinor, expensesMinor, saleCount, itemCount, missingCostCount }
GET    /businesses/:businessId/receipts?missingCost=1
PATCH  /businesses/:businessId/receipts/:id/costs   { costs: (number | null)[] } one for each item
GET    /businesses/:businessId/expenses?page=1
POST   /businesses/:businessId/expenses   { clientExpenseId, category, note?, amountMinor, clientCreatedAt }
  Idempotent on clientExpenseId. Goods bought to sell are not expenses.
DELETE /businesses/:businessId/expenses/:id

## Customers and payments
People who bought on credit. A customer is known by name and phone together.
What they owe is always added up from receipts and payments, never stored.
Payments clear the oldest debt first. owedMinor below 0 means paid in advance.

GET    /businesses/:businessId/customers       -> { asOf, customers[] of { _id, name, phone, owedMinor } }
GET    /businesses/:businessId/customers/:id   -> { asOf, customer, receipts[], payments[] }
PATCH  /businesses/:businessId/customers/:id   { name, phone? } (409 CUSTOMER_EXISTS)
POST   /businesses/:businessId/payments
  Body: { clientPaymentId, customerId? or customerName + customerPhone?, amountMinor, method, clientCreatedAt }
  Idempotent on clientPaymentId.
PATCH  /businesses/:businessId/payments/:id/cancel
  Payments are never edited or deleted. A mistake is cancelled.

## Dashboard
GET    /businesses/:businessId/dashboard
  Returns: todayRevenueMinor, weekRevenueMinor, monthRevenueMinor,
           todayReceiptCount, recentReceipts[]