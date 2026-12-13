# KHARCHA Security Specification (Phase 0)

## Data Invariants
1. Every document lives under `/users/{userId}` and is strictly owned by `request.auth.uid == userId`.
2. Unauthenticated users and unverified emails (`request.auth.token.email_verified != true`) are denied all access.
3. No user can read, list, create, update, or delete another user's profile, preferences, wallets, cards, transactions, categories, budgets, recurring transactions, savings goals, subscriptions, or subscription payment history.
4. Every document ID path variable is validated with `isValidId(...)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars).
5. Every write passes a standalone `isValid[Entity]` validator checking required keys, allowed keys (`hasOnly`), types, string lengths, enums, numeric bounds, and server timestamps (`request.time`).
6. On updates, `userId`, `id`, and `createdAt` are immutable, `updatedAt == request.time`, and `affectedKeys().hasOnly(...)` restricts modifiable fields.
7. Transfers require `toWalletId` and `toWalletId != walletId`. Transaction amounts, subscription amounts, and exchange rates must be strictly positive numbers.
8. Cards under `/users/{userId}/cards/{cardId}` store masked card metadata (`lastFourDigits` must match `^[0-9]{4}$`, strict `hasOnly` keys); full card numbers, CVVs, PINs, OTPs, and sensitive credentials are strictly rejected by schema rules.
9. Subscriptions under `/users/{userId}/subscriptions/{subscriptionId}` validate `walletId` existence, strict `billingInterval` (`count` 1..365, bounded `unit`), strict `reminderSettings` boolean map, safe HTTP(S) `websiteUrl`, and no sensitive card credentials.
10. Subscription payment history records under `/users/{userId}/subscriptionPayments/{paymentId}` verify atomic co-existence (`existsAfter`) of the parent `subscriptionId`, linked `transactionId`, and `walletId`, preventing orphaned or forged payment records.

## The Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Read**: User A attempts `get(/users/userB/transactions/tx1)` or `get(/users/userB/subscriptions/sub1)` -> DENIED.
2. **Cross-User List**: User A attempts `list(/users/userB/wallets)` or `list(/users/userB/subscriptions)` -> DENIED.
3. **UID Spoofing on Create**: User A writes `/users/userA/subscriptions/sub1` with `userId: "userB"` -> DENIED.
4. **Shadow / Ghost Field**: User A writes `cvv` / `cardNumber` into `/users/userA/cards/c1` or `/users/userA/subscriptions/sub1` -> DENIED (`hasOnly`).
5. **Unverified Email Write**: User A with `email_verified: false` writes `/users/userA/subscriptions/sub1` -> DENIED.
6. **ID Poisoning**: User A writes `/users/userA/subscriptions/../../evil` or 500-char ID -> DENIED (`isValidId`).
7. **Client Timestamp Spoofing**: User A creates subscription or payment with `createdAt` 1 year in the past -> DENIED (`createdAt == request.time`).
8. **Immutable Field Tampering**: User A updates subscription payment trying to change `subscriptionId`, `transactionId`, or `createdAt` -> DENIED.
9. **Negative Amount Poisoning**: User A creates subscription with `amount: -50` or `billingInterval.count: 0` -> DENIED (`amount > 0`, `count >= 1`).
10. **Invalid Card Masking**: User A creates `/users/userA/cards/c1` with `lastFourDigits: "4111111111111111"` -> DENIED (`size() == 4 && matches('^[0-9]{4}$')`).
11. **1MB Notes / URL Exhaustion & XSS URL**: User A sends `websiteUrl: "javascript:alert(1)"` or 50,000-char `notes` string -> DENIED (`matches('^https?://.*')`, `size() <= 400`).
12. **Blanket Root Access**: Any user attempts `get(/databases/test/documents/random/doc)` -> DENIED (default-deny net).
