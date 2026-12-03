# CampusSwap Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity**: Every document created under `/users/{userId}` or `/users/{userId}/private/{docId}` must belong to `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. **PII Isolation**: Student email addresses are stored exclusively in `/users/{userId}/private/info` and are strictly unreadable and unwritable by any other user.
3. **Listing Ownership & Immutability**: Only the authenticated, verified seller (`sellerId == request.auth.uid`) can create or edit a listing. `sellerId` and `createdAt` are immutable.
4. **Atomic Booking & Anti-Double-Book**: A `Booking` document cannot exist without an existing `available` `Listing` whose `bookedSlots` does not yet contain `booking.slot`, and both `bookings/{bookingId}` creation and `listings/{listingId}` transition to `booked` must occur in the same atomic batch (`getAfter` / `existsAfter`).
5. **Self-Booking Prevention**: A seller cannot book their own listing (`buyerId != sellerId`).
6. **Terminal State Locking**: Once a `Listing` reaches `completed` or `cancelled`, or a `Booking` reaches `completed` or `cancelled`, no further updates are permitted.
7. **Strict Key & Size Enforcement**: Every collection enforces exact required/allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update) and explicit `.size()` bounds on all strings and lists.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Unauthenticated Listing Create**: Missing `request.auth` creating `/listings/item1`.
2. **Identity Spoofing on Listing Create**: Authenticated as `userA` trying to set `sellerId: "userB"`.
3. **Shadow Field Injection on Listing Create**: Including extra ghost key `isVerified: true` in `/listings/item2`.
4. **Invalid Photo Payload**: Setting `photoDataUrl` to `"http://evil.com/fake.png"` instead of a valid image data URI, or exceeding 450,000 bytes.
5. **Client Timestamp Tampering**: Setting `createdAt` to a past/future client timestamp instead of `request.time`.
6. **Self-Booking Attempt**: Seller `userA` trying to create a booking for their own listing `item1`.
7. **Orphaned Booking Create**: Creating `/bookings/b1` without atomically updating `/listings/item1` to `status: 'booked'` and `activeBookingId: 'b1'`.
8. **Double-Booking Slot**: Booking a slot on a listing whose `status` is already `'booked'` or where the slot is not in `availableSlots`.
9. **Terminal State Resurrection**: Trying to update a `'completed'` listing back to `'available'`.
10. **Cross-User PII Read**: `userB` attempting `get` on `/users/userA/private/info`.
11. **ID Poisoning**: Creating `/listings/invalid$id!with*spaces` or a >128 char document ID.
12. **Unauthorized Listing Price Tamper**: `userB` attempting to update `price` to `0` during a booking update on `userA`'s listing.
