# What changed in this package

## Angular
- Removed remaining .NET/API assumptions from the frontend services.
- Added Supabase RPC support.
- Checkout now calls `create_order` RPC.
- Promo validation now calls `validate_promo` RPC with the browser/device id and customer email.
- Dashboard admin decision no longer comes from `environment.adminEmails`; it comes from Supabase `profiles.role`.
- Added browser/device identity service.
- Added browser-side rate limits for contact, newsletter, career, and checkout.
- Added upload validation for product images and CV PDFs.
- Career PDFs are stored with both `pdf_url` and `pdf_path`; dashboard download uses the private Storage path when available.

## Supabase
Run this file after the main schema:

```sql
supabase/13_production_hardening.sql
```

It adds:
- server-side request limiting;
- promo one-use protection per authenticated user, device id, and email;
- safer Storage policies;
- extra client_user_id columns;
- direct public order insert policy cleanup.

## Admin
Create only this account in Supabase Auth, then run your admin sync SQL:

Email: `Citmegypt@gmail.com`

Do not put the admin password in the frontend code.
