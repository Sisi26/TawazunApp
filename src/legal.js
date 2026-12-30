// In-app legal texts. scripts/build.mjs also renders them to docs/legal/*.html for hosting.
// Have these reviewed (including Saudi PDPL) before publishing.
import { CONFIG } from './config.js';

export const UPDATED = '2026-12-30';
const mail = (ar) => CONFIG.SUPPORT_EMAIL || (ar ? '[بريد الدعم]' : '[support email]');

export const LEGAL = {
  privacy: {
    ar: () => ['سياسة الخصوصية', [
      `آخر تحديث: ${UPDATED}. المسؤول عن التطبيق: ${CONFIG.APP_OWNER}.`,
      'ما يبقى على جهازك: الوجبات والتمارين والماء وبيانات حاسبة الأهداف.',
      'الخطوات: بعد إذنك نقرأ عدد خطواتك من مستشعر جهازك. تبقى على الجهاز، وإذا سجّلت الدخول يُحفظ مجموعها اليومي وتاريخه في حسابك. لا نستخدمها للإعلانات.',
      'ما يُرسل للخادم (فقط إذا أنشأت حساباً): البريد الإلكتروني، ومعرّف الحساب، وعدد مرات التحليل، وحالة الاشتراك.',
      `صور الوجبات: تُرسل فقط بعد موافقتك إلى خادمنا ثم إلى مزود الذكاء الاصطناعي ${CONFIG.AI_PROVIDER_NAME} لتقدير القيم الغذائية. لا نحفظ الصورة على خادمنا. يطبّق المزود سياسة الاحتفاظ الخاصة به.`,
      'الأطراف الأخرى: Supabase (الحساب وقاعدة البيانات)، وRevenueCat وApple وGoogle (الاشتراكات). لا نبيع بياناتك ولا نستخدمها للإعلانات. نلزم هذه الأطراف بحماية مماثلة أو أعلى.',
      'الاحتفاظ والحذف: نحتفظ ببيانات الحساب حتى تحذفه من «أهدافي ← حذف حسابي». يمكنك سحب موافقة الصور في أي وقت، وحذف بيانات الجهاز.',
      `للتواصل أو طلب الاطلاع أو التصحيح أو الحذف: ${mail(true)}`,
    ]],
    en: () => ['Privacy Policy', [
      `Last updated: ${UPDATED}. App owner: ${CONFIG.APP_OWNER}.`,
      'Stays on your device: meals, workouts, water and goal-calculator inputs.',
      'Steps: with your permission we read the step count from your phone sensor. It stays on the device; if you are signed in, the daily total and date are saved to your account. Never used for ads.',
      'Sent to our server (only if you create an account): email, account ID, analysis count and subscription status.',
      `Meal photos: sent only after you agree, to our server and then to the AI provider ${CONFIG.AI_PROVIDER_NAME} to estimate nutrition. We do not store the photo. The provider applies its own retention policy.`,
      'Other parties: Supabase (account and database), RevenueCat, Apple and Google (subscriptions). We do not sell your data or use it for ads. These parties must give equal or stronger protection.',
      'Retention and deletion: account data is kept until you delete it under Goals → Delete my account. You can withdraw photo consent at any time and erase device data.',
      `Contact us to access, correct or delete data: ${mail(false)}`,
    ]],
  },
  terms: {
    ar: () => ['شروط الاستخدام والاشتراك', [
      'التطبيق أداة لتتبع الغذاء والنشاط للبالغين (18 سنة فأكثر) وليس خدمة طبية.',
      'الاشتراك شهري أو سنوي، ويظهر السعر من المتجر قبل الشراء. يتجدد تلقائياً ما لم يُلغَ قبل 24 ساعة على الأقل من نهاية الفترة.',
      'الإلغاء من إعدادات App Store أو Google Play. حذف الحساب لا يلغي الاشتراك. طلبات الاسترداد تخضع لسياسة المتجر.',
      'تحليل الصور تقديري وقد يخطئ، ويخضع لحد استخدام عادل.',
      `للتواصل: ${mail(true)}`,
    ]],
    en: () => ['Terms & Subscription', [
      'This app tracks food and activity for adults (18+). It is not a medical service.',
      'Subscriptions are monthly or yearly; the store shows the price before purchase. They renew automatically unless cancelled at least 24 hours before the period ends.',
      'Cancel in App Store or Google Play settings. Deleting your account does not cancel a subscription. Refunds follow store policy.',
      'Photo analysis is an estimate, can be wrong, and has a fair-use limit.',
      `Contact: ${mail(false)}`,
    ]],
  },
  health: {
    ar: () => ['تنبيه صحي وطريقة الحساب', [
      'المعلومات تقديرية ولا تغني عن الطبيب أو أخصائي التغذية. استشر مختصاً قبل أي تغيير في غذائك أو نشاطك، خاصة مع الحمل أو الرضاعة أو المرض.',
      'معدل الأيض: معادلة Mifflin-St Jeor = ‏10×الوزن + 6.25×الطول − 5×العمر، ثم +5 للذكر أو −161 للأنثى.',
      'الهدف اليومي = معدل الأيض × معامل النشاط (1.2 إلى 1.725) ثم −400 أو 0 أو +350، وبحد أدنى 1200 سعرة.',
      'التوزيع: 30% بروتين، 45% كربوهيدرات، 25% دهون. حرق الخطوات ≈ 0.04 سعرة للخطوة، وحرق التمارين معدل تقريبي للدقيقة.',
    ]],
    en: () => ['Health notice & method', [
      'All figures are estimates and do not replace a doctor or dietitian. Ask a professional before changing your diet or activity, especially if pregnant, breastfeeding or unwell.',
      'Basal rate: Mifflin-St Jeor = 10×weight + 6.25×height − 5×age, then +5 (male) or −161 (female).',
      'Daily goal = basal rate × activity factor (1.2–1.725), then −400, 0 or +350, with a 1200 kcal minimum.',
      'Split: 30% protein, 45% carbs, 25% fat. Steps ≈ 0.04 kcal each; workouts use an approximate per-minute rate.',
    ]],
  },
  support: {
    ar: () => ['الدعم', [`راسلنا: ${mail(true)}`]],
    en: () => ['Support', [`Email us: ${mail(false)}`]],
  },
  deletion: {
    ar: () => ['حذف الحساب', [
      'من داخل التطبيق: أهدافي ← حذف حسابي نهائياً.',
      `أو راسلنا من بريد الحساب على ${mail(true)} بعنوان «حذف الحساب».`,
      'يُحذف البريد والمعرّف وحالة الاشتراك وسجل الاستخدام. ألغِ اشتراك المتجر بنفسك.',
    ]],
    en: () => ['Account deletion', [
      'In the app: Goals → Permanently delete my account.',
      `Or email ${mail(false)} from your account address with the subject "Delete account".`,
      'Email, ID, subscription status and usage records are deleted. Cancel any store subscription yourself.',
    ]],
  },
};
