// Maps Supabase Auth errors to messages (Arabic keys, translated by i18n).
export function authErrorMessage(error) {
  const code = error?.code || '';
  const msg = String(error?.message || '').toLowerCase();
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || error?.status === 429) return 'محاولات كثيرة. انتظر قليلاً ثم أعد المحاولة.';
  if (code === 'otp_expired') return 'الرمز غير صحيح أو انتهت صلاحيته. اطلب رمزاً جديداً.';
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'أدخل بريداً صحيحاً';
  if (code === 'email_address_not_authorized') return 'خدمة البريد غير مُعدّة بعد (SMTP). تواصل مع الدعم.';
  if (code === 'otp_disabled' || code === 'signup_disabled' || code === 'email_provider_disabled') return 'الدخول بالبريد غير مفعّل في إعدادات الخادم.';
  if (msg.includes('sending') && msg.includes('email')) return 'تعذر إرسال البريد. إعدادات SMTP في الخادم تحتاج مراجعة.';
  if (error?.name === 'AuthRetryableFetchError' && !error?.status) return 'تعذر الاتصال. تحقق من الإنترنت.';
  return 'تعذر إتمام العملية. تحقق من البيانات والاتصال.';
}
// "...you can only request this after 42 seconds."
export const retryAfter = (error) => Number(/after (\d+) second/i.exec(error?.message || '')?.[1]) || 60;
export const toLatinDigits = (s) => s.replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15));
