// Keys are the Arabic strings; values are English.
import legacy from './translations.json';

const EN = {
  ...legacy,
  'دهون (جرام)': 'Fat (g)',
  'الزيادة': 'Over by', 'الهدف:': 'Goal:',
  'الحساب والخصوصية': 'Account & Privacy', 'تسجيل الدخول / إنشاء حساب': 'Sign in / Create account',
  'تسجيل الخروج': 'Sign out', 'سياسة الخصوصية': 'Privacy Policy', 'شروط الاستخدام والاشتراك': 'Terms & Subscription',
  'تنبيه صحي وطريقة الحساب': 'Health notice & method', 'الدعم': 'Support',
  'سحب موافقة تحليل الصور': 'Withdraw photo-analysis consent', 'حذف بياناتي من هذا الجهاز': 'Delete my data on this device',
  'حذف حسابي نهائياً': 'Permanently delete my account',
  'النتائج تقديرية وليست نصيحة طبية. راجعها قبل الإضافة.': 'Results are estimates, not medical advice. Review before adding.',
  'الاشتراك يفتح تحليل صور الوجبات بالذكاء الاصطناعي (بحد يومي للاستخدام العادل).': 'A subscription unlocks AI meal photo analysis (with a daily fair-use limit).',
  'شهري': 'Monthly', 'سنوي': 'Yearly', 'اشترك الآن': 'Subscribe', 'استعادة المشتريات': 'Restore purchases',
  'إدارة الاشتراك أو إلغاؤه': 'Manage or cancel subscription',
  'يتجدد الاشتراك تلقائياً بنفس السعر والمدة ما لم تلغه قبل 24 ساعة على الأقل من نهاية الفترة الحالية. يُخصم المبلغ من حسابك في المتجر، ويمكنك الإلغاء من إعدادات المتجر.': 'The subscription renews automatically at the same price and period unless cancelled at least 24 hours before the current period ends. Payment is charged to your store account; cancel in your store settings.',
  'تسجيل الدخول': 'Sign in', 'البريد الإلكتروني': 'Email', 'رمز التحقق من البريد': 'Code from email', 'تأكيد الرمز': 'Confirm code',
  'قبل إرسال صورتك': 'Before we send your photo', 'أوافق وأرسل الصورة': 'I agree, send the photo',
  'معلومات': 'Information', 'تأكيد الحذف': 'Confirm deletion',
  'حذف': 'Delete', 'الاشتراك': 'Subscribe',
  'اختر': 'Select', 'لكل 100جم:': 'Per 100g:', 'اختيار': 'Select', 'سعرة/دقيقة': 'kcal/min', 'المدة:': 'Duration:', 'دقيقة': 'min', 'حرق': 'burned',
  'وجبة ذكية': 'AI Meal',
  'انتهت المحاولات المجانية لتصوير الوجبات': 'You have used your free photo analyses',
  'ملخص السعرات اليومي': 'Daily Calorie Summary',
  'عرض تفاصيل الاشتراك': 'View subscription',
  'ابحث عن: كبسة، صدر دجاج، تمر، شوفان، بيض...': 'Search: kabsa, chicken breast, dates, oats, eggs...',
  'قاعدة الأكل وحاسبة الميزان': 'Food list & scale calculator',
  '/ 2.0 لتر': '/ 2.0 L',
  "أدخل بريدك وسنرسل لك رمز دخول. لا تحتاج كلمة مرور.": "Enter your email and we will send a sign-in code. No password needed.",
  "أرسل الرمز": "Send code",
  "تغيير البريد": "Change email",
  "أرسلنا رمز الدخول إلى": "We sent a sign-in code to",
  "تحقق من البريد غير المرغوب أيضاً.": "Check your spam folder too.",
  "إعادة الإرسال بعد": "Resend in",
  "إعادة إرسال الرمز": "Resend code",
  "أدخل الرمز المكوّن من أرقام كما وصلك": "Enter the numeric code exactly as received",
  "محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.": "Too many attempts. Wait a moment and try again.",
  "الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.": "The code is wrong or has expired. Request a new one.",
  "خدمة البريد غير مُعدّة بعد (SMTP). تواصل مع الدعم.": "Email delivery is not set up yet (SMTP). Contact support.",
  "الدخول بالبريد غير مفعّل في إعدادات الخادم.": "Email sign-in is disabled in the server settings.",
  "تعذر إرسال البريد. إعدادات SMTP في الخادم تحتاج مراجعة.": "Could not send the email. The server SMTP settings need checking.",
  "تعذر الاتصال. تحقق من الإنترنت.": "No connection. Check your internet.",
  "تفعيل / ربط عداد الخطوات": "Enable step counter",
  "فتح إعدادات الجهاز": "Open device settings",
  "العد التلقائي للخطوات متاح على تطبيق الجوال (iOS / Android) فقط.": "Automatic step counting is available in the mobile app (iOS / Android) only.",
  "فعّل عداد الخطوات لتُحسب خطواتك تلقائياً.": "Enable the step counter to count your steps automatically.",
  "إذن النشاط الحركي مرفوض. فعّله من إعدادات الجهاز.": "Motion & activity permission is denied. Allow it in device settings.",
  "هذا الجهاز لا يدعم عد الخطوات، أو تحتاج خدمات Google Play إلى تحديث.": "This device cannot count steps, or Google Play services needs an update.",
  "تعذر قراءة الخطوات. سنعيد المحاولة تلقائياً.": "Could not read steps. Will retry automatically.",
  "تُحدَّث خطواتك تلقائياً.": "Your steps update automatically.",
  "سيتم مسح وجبات وتمارين وأكواب ماء اليوم. الخطوات تأتي من جهازك فلا تُصفَّر.": "Today's meals, workouts and water will be cleared. Steps come from your device and are not reset.",
  // messages
  'يرجى إدخال وزن صحيح (1 - 5000 جم)': 'Enter a valid weight (1–5000 g)',
  'تمت إضافة الوجبة': 'Meal added', 'تم حذف الوجبة': 'Meal deleted', 'تم تسجيل التمرين': 'Workout logged',
  'أدخل اسم الوجبة وقيماً صحيحة غير سالبة': 'Enter a meal name and valid non-negative values',
  'العمر يجب أن يكون بين 18 و100': 'Age must be 18–100', 'الوزن يجب أن يكون بين 30 و300 كجم': 'Weight must be 30–300 kg',
  'الطول يجب أن يكون بين 120 و230 سم': 'Height must be 120–230 cm', 'تم تحديث هدفك اليومي': 'Daily goal updated',
  'تم تصفير اليوم بنجاح': 'Today was reset', 'مسجّل الدخول': 'Signed in', 'غير مسجّل. التسجيل مطلوب فقط لتحليل الصور والاشتراك.': 'Not signed in. An account is only needed for photo analysis and subscriptions.',
  'سجّل الدخول': 'Sign in', 'تجارب متبقية': 'trials left', 'مشترك': 'Subscribed', 'تعذر التحقق': 'Unverified',
  'الاشتراك مفعل': 'Subscription active', 'غير مفعل حالياً': 'Not active',
  'أدخل بريداً صحيحاً': 'Enter a valid email', 'تم تسجيل الدخول': 'Signed in', 'تعذر إتمام العملية. تحقق من البيانات والاتصال.': 'Could not complete. Check your details and connection.',
  'الشراء متاح داخل تطبيق iOS أو Android بعد إعداد المتجر.': 'Purchases are available in the iOS/Android app once the store is set up.',
  'سجّل الدخول أولاً': 'Please sign in first', 'تم تفعيل الاشتراك': 'Subscription activated',
  'تمت العملية وجارٍ تأكيدها من الخادم': 'Done. Waiting for server confirmation',
  'لا توجد مشتريات سابقة': 'No previous purchases found', 'تعذر إتمام الشراء': 'Purchase failed',
  'جارٍ التنفيذ...': 'Working...',
  'تعذر قراءة الصورة': 'Could not read the image', 'جاري تحليل صورة الوجبة...': 'Analyzing meal photo...',
  'انتهت المهلة. حاول مرة أخرى.': 'Timed out. Please try again.', 'تعذر تحليل الصورة': 'Could not analyze the image',
  'بلغت حد الاستخدام اليومي. حاول غداً.': 'Daily limit reached. Try again tomorrow.',
  'تم سحب الموافقة': 'Consent withdrawn',
  'ستُحذف وجباتك وتمارينك وأهدافك من هذا الجهاز ولا يمكن استرجاعها.': 'Your meals, workouts and goals on this device will be erased permanently.',
  'سيُحذف حسابك وبياناته من الخادم نهائياً. هذا لا يلغي اشتراك المتجر: ألغِه أولاً من «إدارة الاشتراك».': 'Your account and server data will be permanently deleted. This does NOT cancel a store subscription: cancel it first under "Manage subscription".',
  'تم الحذف': 'Deleted',
  'وزن الميزان غير صحيح': 'Invalid weight',
};

export let lang = 'ar';
try { lang = localStorage.getItem('tawazun_lang') === 'en' ? 'en' : 'ar'; } catch {}
export const t = (ar) => (lang === 'en' ? EN[ar] ?? ar : ar);

export function setLang(next) {
  lang = next === 'en' ? 'en' : 'ar';
  try { localStorage.setItem('tawazun_lang', lang); } catch {}
}

export function applyStatic(root = document) {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-title]').forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  root.querySelectorAll('[data-i18n-rate]').forEach((el) => { el.textContent = `${el.dataset.i18nRate} ${t('سعرة/دقيقة')}`; });
}
