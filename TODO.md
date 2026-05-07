# TODO - Firestore debt/status integration

## Step 1 (checkout.js)
- Update `processPayment()` to compute `transactionStatus`:
  - full cash/card/gcash/bank_transfer => `completed`
  - cash with amountReceived === 0 => `pending_debt`
  - cash with amountReceived < total and > 0 => `partial`
- Save every checkout into `sales` with:
  - `status`, `total` (full sale total)
  - `amountPaid` (paid portion or 0)
  - `remainingBalance` (total - amountPaid)
- Ensure inventory stock update happens for all non-custom cart items as it does today.
- Add/replace debt persistence via `saveDebtRecord(transaction)`:
  - Create a doc in `debts` with: `receiptNumber, originalDate, customer, vehicle, items, totalAmount, amountPaid, remainingBalance, status, paymentHistory[]`.
  - LocalStorage `motorPartsDebts` mirror should match same shape.

## Step 2 (reports.js)
- Add helper methods:
  - `getFilteredSales()`
  - `calculateTotalSalesAmount(sales)` (exclude `pending_debt`, include `partial` via amountPaid)
  - `calculateTotalItemsSold(sales)` (exclude `pending_debt`)
  - `calculateDebtOutstanding()` and `calculateDebtCollectedToday()` using `debts` from localStorage (pending/partial).
- Update `renderSummaryCards()` to use those helpers.
- Update `renderTransactions()` to render status-based styling + conditional actions.

## Step 3 (reports.css)
- Ensure `.status-badge` and optional row styling classes support the new statuses.

## Step 4 (sanity)
- Run build/lint if applicable (or open pages and manually verify console errors).

