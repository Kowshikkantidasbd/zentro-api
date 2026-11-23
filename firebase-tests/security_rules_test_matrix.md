# Firestore Security Rules Test Matrix & Verification

This document provides automated specifications and manual test cases verifying the Attribute-Based Access Control (ABAC) and Zero-Trust Firestore Security rules in `firestore.rules`.

---

## Test Suite 1: Customer & Seller / Support Chats (`/chats/{chatId}`)

| # | Action | Actor / Auth State | Payload / Condition | Expected Result | Reason |
|---|--------|-------------------|---------------------|-----------------|--------|
| 1.1 | `get` chat | Customer (`customerId == auth.uid`) | Target `/chats/chat_merchant_uid123` | **ALLOW** | Participant access granted via `customerId` check. |
| 1.2 | `get` chat | Admin (`admin == true` or role in `users`) | Any chat ID | **ALLOW** | Admin privilege override. |
| 1.3 | `get` chat | Attacker (`auth.uid != customerId`) | Any other user's chat ID | **DENY** | Non-participant access blocked by `isChatParticipant`. |
| 1.4 | `list` chats | Customer (`auth.uid`) | Query `where('customerId', '==', auth.uid)` | **ALLOW** | Scoped strictly to own customer chats. |
| 1.5 | `list` chats | Unauthenticated | Any query on `/chats` | **DENY** | `isSignedIn()` requirement fails. |
| 1.6 | `create` chat | Customer | `customerId: auth.uid`, `userId: auth.uid`, `participants: [auth.uid]` | **ALLOW** | Valid participant room initialization. |
| 1.7 | `create` chat | Attacker | `customerId: 'victim123'` | **DENY** | Impersonation blocked: must match `auth.uid` or be admin. |
| 1.8 | `read` message | Participant customer | Subcollection `/chats/{chatId}/messages/{msgId}` | **ALLOW** | Relational Master Gate confirms chat participant. |
| 1.9 | `read` message | Third-party user | Subcollection `/chats/{chatId}/messages/{msgId}` | **DENY** | Parent chat participant verification fails. |
| 1.10 | `create` message | Participant customer | `senderId: auth.uid`, `text: "Hello"` | **ALLOW** | Valid sender identity and participant verification. |
| 1.11 | `create` message | Participant customer | `senderId: 'impersonated_seller'`, `text: "Fake reply"` | **DENY** | `request.resource.data.senderId == request.auth.uid` fails. |
| 1.12 | `create` message | Non-participant | Any message payload | **DENY** | Not listed in parent chat participants. |

---

## Test Suite 2: Product Q&A (`/productQuestions/{questionId}`)

| # | Action | Actor / Auth State | Payload / Condition | Expected Result | Reason |
|---|--------|-------------------|---------------------|-----------------|--------|
| 2.1 | `read` questions | Public / Anyone | Any question document or query | **ALLOW** | Public product Q&A transparency. |
| 2.2 | `create` question | Authenticated customer | Valid keys: `productId`, `question`, `userId: auth.uid`, `askedBy`, `upvotes: 1` | **ALLOW** | Passes `isValidProductQuestion` schema validation. |
| 2.3 | `create` question | Authenticated customer | Question text length = 2 chars (< 3 chars) | **DENY** | Boundary constraint: minimum size is 3 chars. |
| 2.4 | `create` question | Authenticated customer | Question text length > 1,000 chars | **DENY** | Boundary constraint: maximum size is 1,000 chars. |
| 2.5 | `create` question | Authenticated customer | Extra shadow field: `isApproved: true` | **DENY** | `hasOnly` strict allowed-keys check fails. |
| 2.6 | `create` question | Authenticated customer | Spoofed identity: `userId: 'different_user'` | **DENY** | Identity integrity: `userId` must strictly match `auth.uid`. |
| 2.7 | `update` upvote | Authenticated customer | `affectedKeys().hasOnly(['upvotes'])` with increment | **ALLOW** | Targeted action-based update permitted for community upvoting. |
| 2.8 | `update` question | Authenticated customer | Modifying `question`, `answer`, or `askedBy` | **DENY** | Non-admins may only alter `upvotes`. |
| 2.9 | `update` answer | Admin | Answering question or editing response | **ALLOW** | Admin privilege override. |
| 2.10 | `delete` question | Regular user | Any question | **DENY** | Deletions strictly reserved for `isAdmin()`. |
| 2.11 | `delete` question | Admin | Any inappropriate or spam question | **ALLOW** | Admin moderation privilege. |

---

## Test Suite 3: Merchant Onboarding Applications (`/merchantApplications/{appId}`)

| # | Action | Actor / Auth State | Payload / Condition | Expected Result | Reason |
|---|--------|-------------------|---------------------|-----------------|--------|
| 3.1 | `create` application | Public / Guest | Valid payload: `shopName`, `ownerName`, `phone`, `status: 'pending'` | **ALLOW** | Public merchant signup enabled. |
| 3.2 | `create` application | Public / Spammer | Missing `phone` or `shopName` | **DENY** | `hasAll(['shopName', 'ownerName', 'phone', 'status'])` fails. |
| 3.3 | `create` application | Public / Attacker | Self-approving: `status: 'approved'` | **DENY** | `status == 'pending'` strictly enforced on creation. |
| 3.4 | `create` application | Public / Spammer | Excessive buffer string: `phone: "017..."` (size > 30) | **DENY** | Length guard: phone must be between 6 and 30 chars. |
| 3.5 | `create` application | Public / Spammer | Excessive buffer string: `shopName` (size > 100) | **DENY** | Length guard: shopName capped at 100 chars. |
| 3.6 | `read` application | Public / Applicant | Any application ID | **DENY** | Sensitive merchant PII isolated from public view. |
| 3.7 | `read` applications | Admin | List or get applications | **ALLOW** | Admins review pending merchant applicants. |
| 3.8 | `update` application | Public / Applicant | Any update | **DENY** | Only admins can approve or modify merchant status. |
| 3.9 | `update` application | Admin | Setting `status: 'approved'` | **ALLOW** | Admin status transition allowed. |

---

## Test Suite 4: Customer Reviews & Ratings (`/reviews/{reviewId}`)

| # | Action | Actor / Auth State | Payload / Condition | Expected Result | Reason |
|---|--------|-------------------|---------------------|-----------------|--------|
| 4.1 | `read` reviews | Public / Anyone | Any review document | **ALLOW** | Public product reviews and ratings. |
| 4.2 | `create` review | Authenticated customer | `userId: auth.uid`, `comment: "Great item"`, `rating: 5` | **ALLOW** | Verified reviewer identity. |
| 4.3 | `create` review | Unauthenticated | Any review | **DENY** | Must be authenticated to submit reviews. |
| 4.4 | `update` review | Author customer | Updating `comment: "Updated text"`, `rating: 4` | **ALLOW** | `affectedKeys().hasOnly(['comment', 'text', 'rating', 'updatedAt', 'title', 'images'])` matches. |
| 4.5 | `update` review | Author customer | Attempting to forge `sellerReply: "Official store reply"` | **DENY** | Seller reply fields blocked from customer update. |
| 4.6 | `update` review | Author customer | Attempting to modify `sellerReplyDate` or `status` | **DENY** | Shadow field modification rejected. |
| 4.7 | `update` review | Other customer | Attempting to edit someone else's review | **DENY** | Must be owner (`resource.data.userId == request.auth.uid`). |
| 4.8 | `update` review | Admin | Adding official merchant reply (`sellerReply: "..."`) | **ALLOW** | Admin privilege override. |
| 4.9 | `delete` review | Author customer | Deleting own review | **ALLOW** | Customer retains data erasure right for their review. |
| 4.10 | `delete` review | Other customer | Deleting another user's review | **DENY** | Cross-user deletion blocked. |
| 4.11 | `delete` review | Admin | Moderating and removing offensive review | **ALLOW** | Admin privilege override. |
