# Barigain Angular + Supabase Setup

## 1) اعمل Project على Supabase
افتح Supabase وأنشئ مشروع جديد، ثم من:

**Project Settings > API**

انسخ:

- Project URL
- anon public key

وحطهم في:

```ts
src/environments/environment.ts
src/environments/environment.prod.ts
```

بدل:

```ts
supabaseUrl: 'https://YOUR-PROJECT-REF.supabase.co',
supabaseAnonKey: 'YOUR_SUPABASE_ANON_KEY',
```

## 2) شغّل SQL
افتح **SQL Editor** في Supabase وشغّل الملف:

```txt
supabase/schema.sql
```

الملف بيعمل الجداول والسياسات والبكتس المطلوبة:

- products
- promo_codes
- newsletter_subscribers
- contact_messages
- career_applications
- cart_items
- orders
- order_items
- Storage buckets: product-images, career-pdfs

## 3) اعمل Admin
سجّل حساب عادي من صفحة التسجيل في الموقع، وبعدها عندك اختيارين:

### الاختيار الأسهل
حط إيميل الأدمن في:

```ts
adminEmails: ['your-admin-email@example.com']
```

في `environment.ts` و `environment.prod.ts`.

ثم افتح `supabase/schema.sql` وغيّر:

```sql
admin@barigain.com
```

لنفس إيميل الأدمن وشغّل الجزء الخاص بـ `public.is_admin()` أو شغّل الملف كله مرة أخرى.

### أو من Supabase Auth
من جدول المستخدمين في Supabase، خليه يحتوي في user metadata:

```json
{ "role": "admin" }
```

## 4) تشغيل المشروع

```bash
npm install
npm start
```

وللـ build:

```bash
npm run build
```

## ملاحظات مهمة
- تم إزالة روابط `.NET` القديمة بالكامل من المشروع.
- المشروع يستخدم Supabase REST/Auth/Storage مباشرة بدون إضافة مكتبة خارجية جديدة.
- صور المنتجات تترفع على bucket باسم `product-images`.
- ملفات CV/PDF تترفع على bucket باسم `career-pdfs`.
- السلة للزائر محفوظة في localStorage، وبعد تسجيل الدخول يتم نقلها إلى جدول `cart_items` في Supabase.
