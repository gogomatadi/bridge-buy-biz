# SweepSouth-Style Home Services Upgrade

This is a large, multi-phase upgrade. I'll break it into shippable phases so you can review and approve as we go, rather than landing everything at once and risking regressions to the working marketplace.

## Proposed Phases

### Phase 1 — Verification workflow + Admin foundation
- Extend `verification_status` to: `pending`, `submitted`, `under_review`, `approved`, `rejected`, `suspended`.
- Stop auto-verifying on registration; new providers start `pending`.
- Add `verification_documents` structured fields: ID, proof of address, business reg, tax doc, work permit, references, certifications (stored in `profile-images` storage bucket, metadata in jsonb).
- Add `admin` role via `user_roles` + `has_role()` (security-definer, separate table — required pattern).
- Build `/admin` dashboard: queue of providers, doc viewer, approve/reject with `rejection_reason`.
- Update public-facing RLS + queries so only `approved` providers appear in search.

### Phase 2 — Home services booking schema
- New `service_bookings` table (separate from existing `bookings` to avoid breaking current flows), with:
  - lifecycle status enum: `draft`, `pending_payment`, `paid`, `provider_assigned`, `confirmed`, `in_progress`, `completed`, `cancelled`, `refunded`, `disputed`, `no_show`
  - polymorphic `service_type`: `cleaning`, `gardening`, `handyman`
  - typed jsonb `service_details` validated client+server side per service type with all the fields you listed (bedrooms/bathrooms/laundry, garden_size, problem_category, photos, etc.)
  - `recurrence`: `once_off | weekly | biweekly`, `preferred_provider_id`, parent booking link for recurring series
- "Book a Cleaner" and "Book a Gardener" guided flows at `/book/cleaner` and `/book/gardener` with instant price estimate (rules table: base + per-bedroom + per-bathroom + extras).
- Handyman flow at `/book/handyman` with photo upload + urgency.

### Phase 3 — Payments-before-confirmation
- New `booking_payments` table linking booking → payment with `platform_fee`, `provider_payout`, `tip_amount`, `refund_amount`, `payment_status`.
- Wire Paystack (primary) + Peach as checkout options; PayPal kept optional.
- Move booking to `paid` only on verified webhook/callback.
- Auto-generate invoice via existing `generate-invoice` function on success.

### Phase 4 — Provider matching + assignment
- `match_providers()` SQL function scoring by category, distance (existing `calculate_distance`), service_radius, availability (existing `calendar_availability`), rating, price, verification, and `preferred_provider_id`.
- On `paid`, auto-assign top match → status `provider_assigned`; provider accepts → `confirmed`.
- Fallback: broadcast to top N providers if first declines.

### Phase 5 — Recurring bookings
- Series generator: creates child bookings on schedule, reserves preferred provider.
- Customer controls: pause, reschedule, cancel series (with policy).

### Phase 6 — Payouts
- `provider_payouts` table: `pending | approved | paid | failed`, linked to completed bookings.
- Admin payout dashboard; provider-side "Earnings" view with expected payout per job.

### Phase 7 — Trust & Safety
- Badges on profiles: `background_check`, `verified_id`, `insured`.
- `cancellation_policies`, `no_show_reports`, `disputes`, `support_tickets` tables.
- Customer job-completion confirmation step before payout release.
- Before/after photo upload on completed jobs.

### Phase 8 — Notifications + Tipping + Rebook
- Extend existing `send-booking-notification` to cover full lifecycle (email via Resend already wired).
- SMS/WhatsApp: needs a provider — recommend Twilio (requires `TWILIO_*` secrets). I'll confirm with you before adding.
- Tipping step after completion → adds to `booking_payments.tip_amount`.
- "Rebook this provider" button on past bookings.

### Phase 9 — Provider dashboard refresh (mobile-first)
- Tabs: Upcoming, Completed, Ratings, Payouts, Requests.
- Accept/reject/reschedule actions; calendar + business-hours + holiday blocking already exist — surface them better.

### Phase 10 — Navigation split
- Home page primary CTAs: **Shop Products**, **Find Suppliers**, **Book Home Services**, **Find Professional Services**.
- Keep existing supplier/product/quote/subscription/ads/analytics/bulk-order flows intact behind their respective entry points.

## Technical Notes
- All new public tables follow the GRANT + RLS pattern. Anon visitors can start a booking (write to `service_bookings` + `booking_payments`) like they can already message providers.
- Admin role uses the `user_roles` + `has_role()` security-definer pattern (no role column on profiles).
- Ratings auto-update triggers already exist and will be extended to the new bookings table.
- The existing `bookings` table stays for backward compatibility; new home-services flow uses `service_bookings`. We can migrate/merge later if you prefer one table.
- Document storage: reuse `profile-images` bucket with a `verification/{user_id}/...` path and tightened RLS, or create a private `verification-docs` bucket (recommended for sensitive IDs). I'll go with a **private bucket**.

## What I need from you before starting
1. **Approve this phased approach** (or tell me to collapse phases).
2. **SMS/WhatsApp**: confirm you want Twilio (I'll request `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`, and `TWILIO_WHATSAPP_FROM`). Skip for now and use email-only?
3. **Admin user**: tell me which existing email should be granted the first admin role (I'll insert it after the migration).
4. **Pricing rules for instant estimates** (cleaning/gardening/handyman base + per-unit) — share your numbers or let me seed sensible ZAR defaults you can edit in an admin pricing screen.

Once you approve, I'll start with **Phase 1 (Verification + Admin)** since everything else depends on "approved providers only" being enforced.
