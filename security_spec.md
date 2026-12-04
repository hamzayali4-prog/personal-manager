# Security Specification — ALI HAMZA

## 1. Data Invariants
1. **Strict Ownership**: Every document in `users`, `accounts`, `categories`, `transactions`, `transfers`, `budgets`, `savingsGoals`, `debts`, `vaultFolders`, `vaultFiles`, and `memories` belongs exclusively to the authenticated, email-verified user whose `request.auth.uid` matches `userId` (or `uid` on `/users/{userId}`).
2. **Email Verification Enforcement**: All writes and private reads require `request.auth != null && request.auth.token.email_verified == true`.
3. **Referential Integrity**: Transactions must reference a valid existing (or same-batch created) `accountId` owned by the user; transfers must reference two distinct `fromAccountId` and `toAccountId` accounts owned by the user.
4. **Immutable Ownership & Creation Timestamps**: `userId` (and `uid`) and `createdAt` can never be reassigned on update (`incoming().userId == existing().userId`, `incoming().createdAt == existing().createdAt`).
5. **Server Timestamps**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Terminal State Locking**: Settled debts (`status == 'settled'`) and completed savings goals (`status == 'completed'`) cannot be mutated back once settled/completed.
7. **Volumetric & Regex Guardrails**: Every document ID passes `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, max 128 chars), every string enforces bounded `.size()`, numbers validate bounds (`amount > 0`), and arrays (`memories.tags`) are capped at `<= 10` string items.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Cross-User Read (`users/{otherUid}`)**: Authenticated user B attempts `get /users/userA`.
2. **Cross-User List (`transactions`)**: Authenticated user B runs `list /transactions` without `where('userId', '==', B)` or queries user A's `userId`.
3. **Identity Spoofing on Create (`accounts`)**: User B creates an account with `userId: "userA"`.
4. **Shadow / Ghost Field Injection (`users`)**: User A updates `/users/userA` with `{ displayName: "Ali", isAdmin: true }`.
5. **Unverified Email Bypass (`transactions`)**: Authenticated user with `email_verified: false` creates a transaction.
6. **ID Poisoning (`accounts/{2000_char_id}`)**: User creates an account with an oversized or special-character document ID (`../../etc/passwd`).
7. **Client Timestamp Forgery (`transactions`)**: User creates a transaction with `createdAt` set to a past client date instead of `request.time`.
8. **Immutable Field Hijack (`transactions`)**: User updates a transaction attempting to change `userId` or `createdAt`.
9. **Negative / Zero Amount Injection (`transactions`)**: User creates a transaction with `amount: -5000` or `amount: 0`.
10. **Self-Transfer / Cross-Account Reference Spoof (`transfers`)**: User creates a transfer where `fromAccountId == toAccountId` or `toAccountId` belongs to another user.
11. **Terminal State Mutation (`debts`)**: User updates a debt whose existing `status == 'settled'` to `status: 'open'`.
12. **Array Exhaustion (`memories`)**: User creates a memory with 25 tags (`tags.size() > 10`) or non-string tag element `[123]`.
