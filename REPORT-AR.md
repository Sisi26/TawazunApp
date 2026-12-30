# تقرير الإصلاحات

## ما كان مفقوداً في الأرشيف الأصلي
- لا مجلد `supabase/` ولا SQL ولا Edge Functions ولا `CLAUDE.md`.
- لا تسجيل دخول (في الأرشيف الأصلي) ولا باركود ولا تقارير ولا ربط قاعدة بيانات، ولا مبدّل للثيم. لم تُضف الباركود والتقارير والثيم لأنها خارج هذا الطلب.

## ما تم تعديله
**الأمان والاشتراكات**
- حُذف التفعيل الوهمي و`SUB_CODE` ونموذج البطاقة.
- الاشتراك يقرره الخادم فقط ولا يُحفظ على الجهاز.
- دخول برمز يُرسل إلى البريد (Supabase Auth OTP)، و`analyze-meal` يتحقق من JWT ويحسب الحدود في قاعدة البيانات: 3 تجارب لكل حساب، و20 تحليلاً خلال 24 ساعة للمشترك.
- لا `innerHTML` للبيانات، مع Content-Security-Policy تمنع السكربتات المضمنة والخارجية.

**المنطق**
- سجل لكل تاريخ (يبدأ كل يوم فارغاً ويبقى السابق محفوظاً على الجهاز). تُنقل الوجبات والتمارين القديمة حسب وقت إضافتها. خطوات وماء النسخة القديمة بلا تاريخ فلا تُنقل.
- ترجمة كاملة، استعادة بيانات الحاسبة ورفض القيم غير المنطقية (العمر 18–100)، دهون للوجبة اليدوية، عرض الزيادة.
- تصغير الصورة إلى 1280 بكسل، مهلة 45 ثانية، إضافة النتيجة مرة واحدة.

**المتاجر والبناء**
- خصوصية وشروط وتنبيه صحي ودعم وموافقة قبل إرسال الصورة وحذف البيانات والحساب.
- IAP / Play Billing عبر RevenueCat (الملف `src/billing.js` وحده يتعامل مع المتجر).
- إذن الكاميرا، `PrivacyInfo.xcprivacy`، اسم عربي، `queries`، إيقاف النسخ الاحتياطي، `launchMode=singleTop` (يلزم للمشتريات).
- أصول محلية، scheme مشترك، workflowان لـ Codemagic، توقيع Android.
- حُذف `capacitor-cordova-ios-plugins` المكرر في الجذر واختبارات القالب.

## طريقة التعديل لاحقاً
المصدر في `src/` و`www/index.html`. الملفات `www/app.js` و`app.css` و`fonts/` مولّدة.

    npm ci
    npm run sync

## المطلوب منك يدوياً (بالترتيب)
1. **Supabase** (على مشروع تجريبي أولاً):
   - **قبل النشر احفظ دالتك الحالية**: `supabase functions download analyze-meal`. القالب الجديد يستبدلها.
   - راجع الـSQL مقابل جداولك الحالية. `create table if not exists` لا يعدّل جدولاً موجوداً (مثل `profiles` السابق) وقد تفشل سياسته إذا اختلفت أعمدته.
   - `supabase link` ثم `supabase db push`
   - انسخ `supabase/.env.example` إلى `supabase/.env` واملأه، ثم `supabase secrets set --env-file supabase/.env`
   - `supabase functions deploy`
   - النسخ المنشورة سابقاً من التطبيق لا ترسل JWT وستتوقف عن التحليل.
2. **Auth**: اتبع قسم «إعداد رمز البريد» أدناه.
3. **`src/config.js`**: اسم المالك، بريد الدعم، مفتاحا RevenueCat العامان. ثم `npm run sync`.
4. **المتاجر وRevenueCat**: أنشئ الاشتراك الشهري والسنوي في المتجرين، وفي RevenueCat أنشئ entitlement باسم `pro` وoffering حالياً بحزمتي Monthly وAnnual. اضبط webhook على `.../functions/v1/revenuecat-webhook` مع Authorization مطابق لـ`REVENUECAT_WEBHOOK_AUTH`.
5. **Apple**: حساب مطور، اتفاقية Paid Apps، مفتاح App Store Connect API باسم `tawazun_asc_key` في Codemagic، شهادة وملف App Store، وقيمة `APP_STORE_APPLE_ID` في `codemagic.yaml`.
6. **Android**: أنشئ مفتاح الرفع، ارفعه إلى Codemagic باسم `tawazun_keystore` واحتفظ بنسخة آمنة. ارفع أول AAB يدوياً.
       keytool -genkeypair -v -keystore tawazun-upload.jks -alias upload -keyalg RSA -keysize 2048 -validity 10000
7. **الصفحات القانونية**: بعد تعبئة `config.js` استضف `docs/legal/` وضع الروابط في المتجرين. راجعها قانونياً (ومنها نظام حماية البيانات الشخصية). املأ App Privacy وData safety.
8. **الأيقونات وشاشة البداية** ما زالت أيقونات Capacitor الافتراضية. استبدلها قبل الإرسال.
9. **حساب تجريبي** مؤكد لمراجعي المتجرين.

## لم يُختبر
- لم يُبنَ iOS ولا Android (لا Xcode ولا Android SDK هنا). أول بناء في Codemagic هو الاختبار.
- `minifyEnabled` متوقف. بعد اختبار البناء جرّب `-PenableMinify=true` على جهاز.
- لم يُجرَ أي اتصال بمشروعك في Supabase أو RevenueCat أو مزود الذكاء الاصطناعي. الواجهة اختُبرت بخادم وهمي.

## ملاحظات
- يومياتك تبقى على الجهاز. جداول `meals` و`workouts` و`daily_logs` و`profiles` جاهزة لكن التطبيق لا يزامنها بعد.
- حذف الحساب ثم إنشاؤه بالبريد نفسه يعيد التجارب المجانية.
- ربط الشراء بحساب قد يعترض عليه مراجع Apple (5.1.1). المبرر: الميزة تعمل على الخادم وتحتاج حساباً.

## تحديث: رمز البريد والخطوات التلقائية

### إعداد رمز البريد (لوحة تحكم Supabase)
1. Authentication > Sign In / Providers > Email: فعّل المزود، وتأكد أن «Allow new users to sign up» و«Confirm email» مفعّلان.
2. Authentication > Emails > Templates: الصق محتوى `supabase/templates.md` في قالبي **Confirm signup** و**Magic link**. يجب أن يحوي كل منهما `{{ .Token }}` بلا `{{ .ConfirmationURL }}`.
3. **SMTP خاص (ضروري)**: Authentication > Emails > SMTP Settings. البريد الافتراضي يرسل لأعضاء فريق المشروع فقط وبحد رسالتين في الساعة. استخدم Resend أو Brevo أو SES أو غيرها، ووثّق نطاقك (SPF وDKIM).
4. Authentication > Rate Limits: ارفع حد الرسائل حسب حاجتك (30 في الساعة بعد تفعيل SMTP من اللوحة).
5. إن لم يصل الرمز: راجع Logs > Auth وسجل مزود SMTP ومجلد البريد غير المرغوب.

### الخطوات
- iOS: CoreMotion (`StepsPlugin.swift`) مع `NSMotionUsageDescription`. لا يلزم HealthKit ولا Capability. لا يعمل على المحاكي.
- Android: Recording API (`StepsPlugin.java`، مكتبة `play-services-fitness:21.2.0`) مع `ACTIVITY_RECOGNITION` وطلبه أثناء التشغيل. يلزم خدمات Google Play حديثة. يبدأ العد من لحظة التفعيل.
- لا يلزم إعداد إضافي في Android Studio غير مزامنة Gradle. في Play Console صرّح بجمع بيانات اللياقة (Data safety) وأجب عن إقرار التطبيقات الصحية. في App Store Connect أضف Fitness إلى App Privacy.
- تُقرأ آخر 7 أيام، وتتحدث كل 10 ثوانٍ والتطبيق مفتوح.
- الحفظ في `daily_logs.steps` يتطلب تسجيل الدخول وتطبيق الـmigration، ويتم عند فتح التطبيق (لا توجد مهمة خلفية).
- **الكود الأصلي (Swift وJava) لم يُترجم هنا.** أول بناء وتجربة على جهاز حقيقي هما الاختبار.

### مراجعة المتاجر
الدخول برمز البريد فقط يصعّب على المراجع تسجيل الدخول. قبل الإرسال نحتاج حلاً لحساب المراجعة (مثلاً دخول بكلمة مرور لحساب تجريبي واحد).
