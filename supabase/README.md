# Jibens Supabase setup

The connected Jibens project already has the schema in these migrations. Its public catalog is `jibens_products` with size/colour stock in `jibens_variants`; checkout must use the `jibens_place_order` RPC so prices and stock are checked by the database.

## Customer registration

The connected Jibens project currently has automatic email confirmation enabled, so new customers can use their email and password immediately after signup. If you connect a different Supabase project, open **Authentication → Providers → Email** and disable **Confirm email** there. Do not remove password authentication.

## Admin sign-in and order handling

Administrators use the separate `/admin/login` page and must have an entry in `public.jibens_admins`. Customers cannot sign themselves up for admin access. When a customer reports payment from their order page, the site records the claim and opens WhatsApp with the order summary; check the receipt there before approving payment in **Admin → Orders**. Once an order is confirmed, mark it delivered from the same page.

The admin customer page shows registered account names, emails, phone numbers and join dates. Passwords are managed only by Supabase Auth and are never available in the customer profile table or admin interface.

## Grant the store owner admin access

Create the owner's account through the Jibens customer sign-in page, then run this in the Supabase SQL Editor, replacing the email with the exact owner email:

```sql
insert into public.jibens_admins (user_id)
select id
from auth.users
where lower(email) = lower('owner@example.com')
on conflict (user_id) do nothing;
```

Admin access is not self-service. Never expose a service-role key in the browser or grant admin access through customer signup.
