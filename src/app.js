import { CONFIG, CONSENT_VERSION } from './config.js';
import { t, lang, setLang, applyStatic } from './i18n.js';
import * as S from './state.js';
import { supabase, account, refreshStatus, watchAuth, callFunction, analyzeMeal, sendEmailCode, verifyEmailCode } from './cloud.js';
import { authErrorMessage, retryAfter, toLatinDigits } from './auth-errors.js';
import { steps, refreshSteps, enableSteps } from './steps.js';
import * as billing from './billing.js';
import { LEGAL } from './legal.js';

const FOODS = [
  { id: 1, ar: 'صدر دجاج مشوي', en: 'Grilled Chicken Breast', icon: '🍗', cals: 165, prot: 31, carb: 0, fat: 3.6 },
  { id: 2, ar: 'أرز أبيض مطبوخ', en: 'Cooked White Rice', icon: '🍚', cals: 130, prot: 2.7, carb: 28, fat: 0.3 },
  { id: 3, ar: 'شوفان', en: 'Oats', icon: '🥣', cals: 389, prot: 16.9, carb: 66.3, fat: 6.9 },
  { id: 4, ar: 'بيض مسلوق', en: 'Boiled Egg', icon: '🥚', cals: 155, prot: 13, carb: 1.1, fat: 11 },
  { id: 5, ar: 'تمر خلاص', en: 'Khalas Dates', icon: '🌴', cals: 282, prot: 2.5, carb: 75, fat: 0.4 },
  { id: 6, ar: 'كبسة دجاج', en: 'Chicken Kabsa', icon: '🍛', cals: 175, prot: 11, carb: 21, fat: 5.5 },
];
const WORKOUTS = { 'مشي سريع': 5.5, 'بيلاتس / إطالة': 4.0, 'نط الحبل': 11.5, 'تمارين مقاومة': 6.5, 'جري / كارديو': 10.0 };

const $ = (id) => document.getElementById(id);
const show = (id, on = true) => $(id).classList.toggle('hidden', !on);
const text = (id, v) => { $(id).textContent = v; };
// All dynamic DOM goes through this: strings become text nodes, never HTML.
function h(tag, cls, ...kids) {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  el.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}
const foodName = (f) => (lang === 'en' ? f.en : f.ar);
const mealName = (m) => {
  const f = FOODS.find((x) => x.id === m.foodId);
  return f ? `${foodName(f)} (${m.grams}${t('جم')})` : m.name;
};
const fmt = (n) => Number(n).toLocaleString('en-US');

let selectedFood = null;
let workout = { name: 'مشي سريع', duration: 30 };
let shownDate = S.todayKey();
const scan = { image: null, estimate: null, busy: false, seq: 0 };
const sub = { plan: 'monthly', packages: {}, busy: false };
let pendingConfirm = null;

function toast(message, type = 'success') {
  const colors = { success: 'bg-slate-800 border-emerald-500', error: 'bg-red-600 border-red-400', info: 'bg-slate-700 border-slate-500' };
  const el = h('div', `${colors[type]} text-white px-4 py-3 rounded-2xl shadow-lg border-s-4 text-xs font-bold`, message);
  $('toastContainer').append(el);
  setTimeout(() => el.remove(), 2800);
}

/* ---------- rendering ---------- */
function renderDashboard() {
  const g = S.state.goals, d = S.day(), x = S.totals();
  const over = x.remaining < 0;
  text('dashEaten', Math.round(x.eaten));
  text('dashBurned', x.burned);
  text('remainingLabel', t(over ? 'الزيادة' : 'المتبقي'));
  text('dashRemaining', over ? `+${-x.remaining}` : x.remaining);
  $('dashRemaining').classList.toggle('text-rose-600', over);
  text('dashGoalText', `${t('الهدف:')} ${g.calories}`);
  const ring = $('calorieRing');
  ring.style.strokeDashoffset = 314.16 * (1 - Math.min(1, x.eaten / Math.max(1, g.calories)));
  ring.classList.toggle('text-rose-500', over);
  for (const [name, value, goal] of [['Protein', x.prot, g.protein], ['Carbs', x.carb, g.carbs], ['Fat', x.fat, g.fat]]) {
    text(`macro${name}`, Math.round(value));
    text(`goal${name}`, goal);
    $(`bar${name}`).style.width = `${Math.min(100, (value / Math.max(1, goal)) * 100)}%`;
  }
  const count = d.autoSteps || 0;
  const percent = Math.min(100, Math.round((count / Math.max(1, g.steps)) * 100));
  text('stepsCount', fmt(count));
  text('walkedSteps', fmt(count));
  text('stepsGoalDisplay', fmt(g.steps));
  text('remainingSteps', fmt(Math.max(0, g.steps - count)));
  text('stepsPercent', `${percent}%`);
  text('stepsCalories', Math.round(count * S.STEP_KCAL));
  $('stepsProgressBar').style.width = `${percent}%`;

  const cups = [];
  for (let i = 0; i < g.waterCups; i++) {
    const b = h('button', `h-10 rounded-xl flex items-center justify-center ${i < d.waterCups ? 'bg-sky-500 text-white' : 'bg-sky-50 text-sky-300'}`, h('i', 'ph-fill ph-drop text-lg'));
    b.type = 'button';
    b.dataset.action = 'toggleWaterCup';
    b.dataset.arg = i;
    cups.push(b);
  }
  $('waterCupsGrid').replaceChildren(...cups);
  text('waterLiters', (d.waterCups * 0.25).toFixed(1));
  renderStepsStatus();
}

const STEPS_TEXT = {
  web: 'العد التلقائي للخطوات متاح على تطبيق الجوال (iOS / Android) فقط.',
  prompt: 'فعّل عداد الخطوات لتُحسب خطواتك تلقائياً.',
  denied: 'إذن النشاط الحركي مرفوض. فعّله من إعدادات الجهاز.',
  unavailable: 'هذا الجهاز لا يدعم عد الخطوات، أو تحتاج خدمات Google Play إلى تحديث.',
  error: 'تعذر قراءة الخطوات. سنعيد المحاولة تلقائياً.',
  granted: 'تُحدَّث خطواتك تلقائياً.',
};
function renderStepsStatus() {
  text('stepsStatus', t(STEPS_TEXT[steps.status]));
  show('stepsEnableBtn', steps.status === 'prompt' || steps.status === 'denied');
  text('stepsEnableBtn', t(steps.status === 'denied' ? 'فتح إعدادات الجهاز' : 'تفعيل / ربط عداد الخطوات'));
}
async function syncSteps() {
  await refreshSteps();
  renderDashboard();
}

function deleteButton(action, id) {
  const b = h('button', 'p-2 text-slate-400 hover:text-red-500 shrink-0', h('i', 'ph ph-trash text-lg'));
  b.type = 'button';
  b.title = t('حذف');
  b.dataset.action = action;
  b.dataset.arg = id;
  return b;
}
const card = 'bg-white p-4 rounded-2xl border border-slate-100 flex justify-between items-center gap-2';
const emptyCard = (...lines) => h('div', 'bg-white rounded-3xl p-6 text-center border border-slate-100', ...lines.map((l) => h('p', 'text-xs text-slate-500', t(l))));

function renderMeals() {
  const meals = S.day().meals;
  $('loggedMealsContainer').replaceChildren(...(meals.length ? meals.map((m) => h('div', card,
    h('div', 'flex items-center gap-3 min-w-0',
      h('div', 'w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xl shrink-0', m.icon || '🍽️'),
      h('div', 'min-w-0',
        h('div', 'flex items-center gap-2 flex-wrap',
          h('span', 'text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700', t(m.category)),
          h('h4', 'font-bold text-sm text-slate-800 break-words', mealName(m))),
        h('p', 'text-xs text-slate-500 mt-1', `${m.cals} ${t('سعرة')} • ${t('بروتين')} ${m.prot}g • ${t('كارب')} ${m.carb}g • ${t('دهون')} ${m.fat}g`))),
    deleteButton('deleteMeal', m.id))) : [emptyCard('لم تسجل أي وجبة اليوم بعد', 'اختر أكلة من القائمة بالأعلى وحدد وزنها بالجرام')]));
}

function renderWorkouts() {
  const list = S.day().workouts;
  $('loggedWorkoutsContainer').replaceChildren(...(list.length ? list.map((w) => h('div', card,
    h('div', '',
      h('h4', 'font-bold text-sm text-slate-800', t(w.name)),
      h('p', 'text-xs text-slate-500', `${t('المدة:')} ${w.duration} ${t('دقيقة')} • ${t('حرق')} ${w.cals} ${t('سعرة')}`)),
    deleteButton('deleteWorkout', w.id))) : [emptyCard('لا توجد تمارين مسجلة اليوم.')]));
}

function renderFoods() {
  const q = $('foodSearchInput').value.trim().toLowerCase();
  $('foodDatabaseList').replaceChildren(...FOODS.filter((f) => f.ar.includes(q) || f.en.toLowerCase().includes(q)).map((f) => {
    const b = h('button', 'w-full p-3 rounded-2xl bg-slate-50 hover:bg-emerald-50 border border-slate-100 flex justify-between items-center text-start',
      h('div', 'flex items-center gap-2.5', h('span', 'text-xl', f.icon),
        h('div', '', h('div', 'font-bold text-sm text-slate-800', foodName(f)), h('div', 'text-[11px] text-slate-400', `${t('لكل 100جم:')} ${f.cals} ${t('سعرة')}`))),
      h('span', 'text-xs font-bold text-emerald-600', t('اختيار')));
    b.type = 'button';
    b.dataset.action = 'selectFood';
    b.dataset.arg = f.id;
    return b;
  }));
  if (selectedFood) text('selectedFoodName', foodName(selectedFood));
}

function renderDate() {
  text('currentDateText', new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date()));
}

function renderAccount() {
  const signed = !!account.user;
  const subscribed = account.known && account.subscribed;
  text('subHeaderBadge', subscribed ? 'PRO' : t('الاشتراك'));
  text('subCardStatus', t(subscribed ? 'الاشتراك مفعل' : signed && !account.known ? 'تعذر التحقق' : 'غير مفعل حالياً'));
  text('accountStatus', signed ? `${t('مسجّل الدخول')}: ${account.user.email}` : t('غير مسجّل. التسجيل مطلوب فقط لتحليل الصور والاشتراك.'));
  text('aiScanQuotaBadge', !signed ? t('سجّل الدخول') : !account.known ? '—' : subscribed ? t('مشترك') : `${account.freeLeft} ${t('تجارب متبقية')}`);
  show('signInBtn', !signed);
  show('signOutBtn', signed);
  show('deleteAccountBtn', signed);
  show('manageBtn', billing.billingAvailable() && signed);
  show('aiPaywallBox', account.known && !subscribed && account.freeLeft <= 0);
  let hasConsent = false;
  try { hasConsent = localStorage.getItem('tawazun_ai_consent') === CONSENT_VERSION; } catch {}
  show('revokeBtn', hasConsent);
  renderPlans();
}

function renderPlans() {
  for (const k of ['monthly', 'annual']) {
    $(`plan-${k}`).classList.toggle('!border-emerald-500', sub.plan === k);
    $(`plan-${k}`).classList.toggle('!border-2', sub.plan === k);
    // Prices come from the store only, in the buyer's currency.
    text(`price-${k}`, sub.packages[k]?.product.priceString ?? '—');
  }
  $('purchaseBtn').disabled = sub.busy || account.subscribed || !sub.packages[sub.plan];
  $('restoreBtn').disabled = sub.busy || !billing.billingAvailable();
}

function renderEstimate() {
  const e = scan.estimate;
  show('mealAiResultBox', !!e);
  if (!e) return;
  text('aiMealTitle', e.name);
  text('aiMealCals', `${e.calories} ${t('سعرة')}`);
  text('aiMealProt', `${e.protein}g`);
  text('aiMealCarb', `${e.carbs}g`);
  text('aiMealFat', `${e.fat}g`);
  text('aiMealNotes', e.notes);
}

function renderAll() {
  applyStatic();
  text('langToggleBtn', lang === 'en' ? 'AR' : 'EN');
  renderDate(); renderDashboard(); renderFoods(); renderMeals(); renderWorkouts(); renderAccount(); renderEstimate(); renderAuth();
  updateWorkout(workout.duration);
}

/* ---------- helpers ---------- */
function updateWorkout(mins) {
  workout.duration = parseInt(mins, 10) || 30;
  text('workoutDurationVal', workout.duration);
  text('workoutEstCals', Math.round(workout.duration * WORKOUTS[workout.name]));
}
function scaled() {
  const grams = Number($('foodGramsInput').value);
  const ok = Number.isFinite(grams) && grams >= 1 && grams <= 5000;
  const f = ok ? grams / 100 : 0;
  const r = (v) => Math.round(v * f * 10) / 10;
  return { ok, grams, cals: Math.round(selectedFood.cals * f), prot: r(selectedFood.prot), carb: r(selectedFood.carb), fat: r(selectedFood.fat) };
}
function recalc() {
  if (!selectedFood) return;
  const v = scaled();
  text('calcCals', v.cals); text('calcProt', v.prot); text('calcCarb', v.carb); text('calcFat', v.fat);
}
function switchTab(name) {
  document.querySelectorAll('[id^="view-"]').forEach((el) => el.classList.toggle('hidden', el.id !== `view-${name}`));
  document.querySelectorAll('nav button').forEach((b) => {
    const on = b.dataset.arg === name;
    b.classList.toggle('text-emerald-600', on);
    b.classList.toggle('font-bold', on);
    b.classList.toggle('text-slate-400', !on);
    const icon = b.querySelector('i');
    icon.classList.toggle('ph-fill', on);
    icon.classList.toggle('ph', !on);
  });
}
function restoreProfileForm() {
  const p = S.state.profile;
  if (!p) return;
  $('calcGender').value = p.gender;
  $('calcAge').value = p.age;
  $('calcWeight').value = p.weight;
  $('calcHeight').value = p.height;
  $('calcActivity').value = String(p.activity);
  $('calcGoalType').value = String(p.goalType);
}
function openInfo(key) {
  const [title, lines] = LEGAL[key][lang]();
  delete $('infoModalTitle').dataset.i18n;
  text('infoModalTitle', title);
  $('infoBody').replaceChildren(...lines.map((l) => h('p', '', l)));
  show('infoModal');
}
function say(id, message, good = false) {
  text(id, message ? t(message) : '');
  $(id).classList.toggle('text-emerald-600', good);
  $(id).classList.toggle('text-rose-600', !good);
}

/* ---------- auth: email one-time code ---------- */
const auth = { email: '', busy: false, wait: 0, timer: null };

function renderAuth() {
  const onCode = !!auth.email;
  show('authEmailStep', !onCode);
  show('authCodeStep', onCode);
  text('authSentTo', onCode ? `${t('أرسلنا رمز الدخول إلى')} ${auth.email}. ${t('تحقق من البريد غير المرغوب أيضاً.')}` : '');
  text('authResend', auth.wait > 0 ? `${t('إعادة الإرسال بعد')} ${auth.wait}` : t('إعادة إرسال الرمز'));
  $('authSend').disabled = auth.busy || auth.wait > 0;
  $('authResend').disabled = auth.busy || auth.wait > 0;
  $('authVerify').disabled = auth.busy;
}
function startCooldown(seconds) {
  clearInterval(auth.timer);
  auth.wait = seconds;
  auth.timer = setInterval(() => { if (--auth.wait <= 0) clearInterval(auth.timer); renderAuth(); }, 1000);
}
function openAuth() {
  auth.email = '';
  $('authCode').value = '';
  say('authMsg', '');
  renderAuth();
  show('authModal');
}
async function authStep(fn) {
  if (auth.busy) return;
  auth.busy = true;
  say('authMsg', 'جارٍ التنفيذ...', true);
  renderAuth();
  try { await fn(); }
  catch (error) {
    console.warn('auth', error?.status, error?.code, error?.message);
    if (error?.code === 'over_email_send_rate_limit' || error?.status === 429) startCooldown(retryAfter(error));
    say('authMsg', authErrorMessage(error));
  } finally { auth.busy = false; renderAuth(); }
}
const send = (email) => authStep(async () => {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return say('authMsg', 'أدخل بريداً صحيحاً');
  const { error } = await sendEmailCode(email);
  if (error) throw error;
  auth.email = email;
  $('authCode').value = '';
  startCooldown(60);
  say('authMsg', '');
});

/* ---------- subscription ---------- *//* ---------- subscription ---------- */
async function openSubscription() {
  say('subMsg', '');
  show('subscriptionModal');
  if (!billing.billingAvailable()) say('subMsg', 'الشراء متاح داخل تطبيق iOS أو Android بعد إعداد المتجر.');
  else if (!account.user) say('subMsg', 'سجّل الدخول أولاً');
  else {
    try { await billing.setBillingUser(account.user.id); sub.packages = await billing.getPackages(); } catch {}
  }
  renderPlans();
}
async function confirmWithServer() {
  await callFunction('sync-subscription').catch(() => {});
  await refreshStatus();
  renderAccount();
}
async function storeAction(fn) {
  if (sub.busy) return;
  if (!account.user) { openAuth(); return; }
  sub.busy = true; renderPlans();
  say('subMsg', 'جارٍ التنفيذ...', true);
  try { await fn(); }
  catch { say('subMsg', 'تعذر إتمام الشراء'); }
  finally { sub.busy = false; renderPlans(); }
}

/* ---------- AI photo ---------- */
function compress(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}
function scanStatus(message) {
  text('mealAiStatus', message ? t(message) : '');
  show('mealAiStatus', !!message);
}
async function photoSelected(input) {
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  const seq = ++scan.seq;
  scan.image = null; scan.estimate = null; renderEstimate(); scanStatus('');
  $('analyzeMealBtn').disabled = true;
  try {
    const url = await compress(file);
    if (seq !== scan.seq) return;
    scan.image = url.split(',')[1];
    $('mealPreviewImg').src = url;
    show('mealPreviewBox');
    $('analyzeMealBtn').disabled = scan.busy;
  } catch { scanStatus('تعذر قراءة الصورة'); }
}
async function analyze() {
  if (!scan.image || scan.busy) return;
  if (!account.user) { openAuth(); return; }
  let consent = null;
  try { consent = localStorage.getItem('tawazun_ai_consent'); } catch {}
  if (consent !== CONSENT_VERSION) {
    text('consentText', lang === 'en'
      ? `Your meal photo will be sent to our server and then to ${CONFIG.AI_PROVIDER_NAME}, a third-party AI provider, to estimate calories and macros. Avoid photos showing faces or personal documents. You can withdraw consent anytime.`
      : `ستُرسل صورة وجبتك إلى خادمنا ثم إلى مزود ذكاء اصطناعي خارجي هو ${CONFIG.AI_PROVIDER_NAME} لتقدير السعرات والمغذيات. تجنّب الصور التي تظهر فيها وجوه أو مستندات شخصية. يمكنك سحب موافقتك في أي وقت.`);
    show('consentModal');
    return;
  }
  const seq = scan.seq;
  scan.busy = true;
  $('analyzeMealBtn').disabled = true;
  scan.estimate = null; renderEstimate();
  scanStatus('جاري تحليل صورة الوجبة...');
  try {
    const { status, data } = await analyzeMeal(scan.image, lang);
    if (seq !== scan.seq) return;
    if (status === 402) {
      Object.assign(account, { known: true, subscribed: false, freeLeft: 0 }); // server refused: drop access
      scanStatus('');
    } else if (status === 429) scanStatus('بلغت حد الاستخدام اليومي. حاول غداً.');
    else if (status === 401 || status === 403) { await supabase.auth.signOut({ scope: 'local' }); scanStatus('سجّل الدخول أولاً'); }
    else if (status !== 200 || !data.meal) scanStatus('تعذر تحليل الصورة');
    else {
      const n = (v) => Math.max(0, Math.round(Number(v) || 0));
      scan.estimate = { name: String(data.meal.name || t('وجبة ذكية')).slice(0, 80), calories: n(data.meal.calories),
        protein: n(data.meal.protein), carbs: n(data.meal.carbs), fat: n(data.meal.fat), notes: String(data.meal.notes || '').slice(0, 300) };
      scanStatus('');
      renderEstimate();
    }
    if (status === 200) await refreshStatus();
    renderAccount();
  } catch (e) {
    scanStatus(e?.name === 'AbortError' ? 'انتهت المهلة. حاول مرة أخرى.' : 'تعذر تحليل الصورة');
    await refreshStatus(); renderAccount();
  } finally {
    scan.busy = false;
    $('analyzeMealBtn').disabled = !scan.image;
  }
}

/* ---------- actions ---------- */
const actions = {
  switchTab,
  toggleAppLanguage() { setLang(lang === 'ar' ? 'en' : 'ar'); scanStatus(''); renderAll(); },
  closeModal(id) { show(id, false); },
  openInfo,
  async enableSteps() { await enableSteps(); renderDashboard(); },
  toggleWaterCup(i) { const n = Number(i) + 1, d = S.day(); d.waterCups = d.waterCups === n ? n - 1 : n; S.save(); renderDashboard(); },
  toggleCustomFoodForm() { $('customFoodForm').classList.toggle('hidden'); },
  addCustomMealDirectly() {
    const name = $('custName').value.trim();
    const [cals, prot, carb, fat] = ['custCals', 'custProt', 'custCarb', 'custFat'].map((id) => Number($(id).value || 0));
    const valid = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
    if (!name || !(cals > 0 && cals <= 10000) || ![prot, carb, fat].every((v) => valid(v, 1000)))
      return toast(t('أدخل اسم الوجبة وقيماً صحيحة غير سالبة'), 'error');
    S.addMeal({ name, category: $('custCategory').value, cals, prot, carb, fat });
    for (const id of ['custName', 'custCals', 'custProt', 'custCarb', 'custFat']) $(id).value = '';
    show('customFoodForm', false);
    renderDashboard(); renderMeals(); toast(t('تمت إضافة الوجبة'));
  },
  selectFood(id) {
    selectedFood = FOODS.find((f) => f.id === Number(id));
    text('selectedFoodName', foodName(selectedFood));
    $('foodGramsInput').value = 100;
    show('scaleCalculatorCard');
    recalc();
  },
  closeScaleCalculator() { selectedFood = null; show('scaleCalculatorCard', false); },
  setQuickGrams(g) { $('foodGramsInput').value = g; recalc(); },
  confirmAddFoodFromScale() {
    if (!selectedFood) return;
    const v = scaled();
    if (!v.ok) return toast(t('يرجى إدخال وزن صحيح (1 - 5000 جم)'), 'error');
    S.addMeal({ ...v, foodId: selectedFood.id, name: selectedFood.ar, icon: selectedFood.icon, category: $('mealCategorySelect').value });
    actions.closeScaleCalculator();
    renderDashboard(); renderMeals(); toast(t('تمت إضافة الوجبة'));
  },
  deleteMeal(id) { S.day().meals = S.day().meals.filter((m) => m.id !== Number(id)); S.save(); renderDashboard(); renderMeals(); toast(t('تم حذف الوجبة'), 'info'); },
  selectWorkoutType(name, btn) {
    workout.name = name;
    document.querySelectorAll('.workout-btn').forEach((b) => {
      const on = b === btn;
      for (const c of ['border-2', 'border-emerald-500', 'bg-emerald-50']) b.classList.toggle(c, on);
      for (const c of ['border', 'border-slate-200', 'bg-white']) b.classList.toggle(c, !on);
    });
    updateWorkout(workout.duration);
  },
  addWorkoutSession() {
    S.day().workouts.unshift({ id: Date.now(), name: workout.name, duration: workout.duration, cals: Math.round(workout.duration * WORKOUTS[workout.name]) });
    S.save(); renderDashboard(); renderWorkouts(); toast(t('تم تسجيل التمرين'));
  },
  deleteWorkout(id) { S.day().workouts = S.day().workouts.filter((w) => w.id !== Number(id)); S.save(); renderDashboard(); renderWorkouts(); },
  calculateAndApplyGoals() {
    const n = (id) => ($(id).value.trim() === '' ? NaN : Number($(id).value));
    const profile = { gender: $('calcGender').value, age: n('calcAge'), weight: n('calcWeight'), height: n('calcHeight'), activity: n('calcActivity'), goalType: n('calcGoalType') };
    const { goals, error } = S.computeGoals(profile);
    if (error) return toast(t(error), 'error');
    S.state.profile = profile;
    Object.assign(S.state.goals, goals);
    S.save(); renderDashboard(); switchTab('home'); toast(`${t('تم تحديث هدفك اليومي')}: ${goals.calories}`);
  },
  openResetModal() { show('resetConfirmModal'); },
  closeResetModal() { show('resetConfirmModal', false); },
  confirmResetDay() { S.resetToday(); actions.closeResetModal(); renderDashboard(); renderMeals(); renderWorkouts(); switchTab('home'); toast(t('تم تصفير اليوم بنجاح'), 'info'); },

  openAuth,
  sendCode() { if (!auth.wait) send($('authEmail').value.trim().toLowerCase()); },
  resendCode() { if (!auth.wait) send(auth.email); },
  changeEmail() { auth.email = ''; say('authMsg', ''); renderAuth(); },
  verifyCode: () => authStep(async () => {
    const token = toLatinDigits($('authCode').value).replace(/\s/g, '');
    if (!/^\d{6,10}$/.test(token)) return say('authMsg', 'أدخل الرمز المكوّن من أرقام كما وصلك');
    const { error } = await verifyEmailCode(auth.email, token);
    if (error) throw error;
    clearInterval(auth.timer); auth.wait = 0;
    show('authModal', false);
    toast(t('تم تسجيل الدخول'));
  }),
  async signOut() { await supabase.auth.signOut({ scope: 'local' }); },

  openSubscriptionModal: openSubscription,
  selectPlan(k) { sub.plan = k; renderPlans(); },
  purchase: () => storeAction(async () => {
    await billing.setBillingUser(account.user.id);
    if (!(await billing.buy(sub.packages[sub.plan]))) return say('subMsg', '');
    await confirmWithServer();
    say('subMsg', account.subscribed ? 'تم تفعيل الاشتراك' : 'تمت العملية وجارٍ تأكيدها من الخادم', true);
  }),
  restorePurchases: () => storeAction(async () => {
    await billing.setBillingUser(account.user.id);
    const found = await billing.restore();
    await confirmWithServer();
    say('subMsg', account.subscribed ? 'تم تفعيل الاشتراك' : found ? 'تمت العملية وجارٍ تأكيدها من الخادم' : 'لا توجد مشتريات سابقة', account.subscribed || found);
  }),
  async manageSubscription() { window.open(await billing.managementUrl(), '_blank'); },

  triggerMealPhotoPicker() { $('mealPhotoInput').click(); },
  analyzeMealImage: analyze,
  acceptConsent() {
    try { localStorage.setItem('tawazun_ai_consent', CONSENT_VERSION); } catch {}
    show('consentModal', false); renderAccount(); analyze();
  },
  revokeAiConsent() {
    try { localStorage.removeItem('tawazun_ai_consent'); } catch {}
    renderAccount(); toast(t('تم سحب الموافقة'), 'info');
  },
  addAiMealToLog() {
    const e = scan.estimate;
    if (!e) return;
    scan.estimate = null; // one estimate can be added once
    renderEstimate();
    S.addMeal({ name: e.name, category: 'وجبة ذكية', cals: e.calories, prot: e.protein, carb: e.carbs, fat: e.fat, icon: '📸' });
    renderDashboard(); renderMeals(); toast(t('تمت إضافة الوجبة'));
  },

  askDeleteData() {
    pendingConfirm = async () => { await supabase.auth.signOut({ scope: 'local' }); S.wipe(); location.reload(); };
    text('confirmText', t('ستُحذف وجباتك وتمارينك وأهدافك من هذا الجهاز ولا يمكن استرجاعها.'));
    show('confirmModal');
  },
  askDeleteAccount() {
    pendingConfirm = async () => {
      const { status } = await callFunction('delete-account', { confirm: true });
      if (status !== 200) throw new Error('delete');
      await supabase.auth.signOut({ scope: 'local' }); S.wipe(); location.reload();
    };
    text('confirmText', t('سيُحذف حسابك وبياناته من الخادم نهائياً. هذا لا يلغي اشتراك المتجر: ألغِه أولاً من «إدارة الاشتراك».'));
    show('confirmModal');
  },
  async runConfirm() {
    const fn = pendingConfirm;
    if (!fn) return;
    pendingConfirm = null;
    $('confirmBtn').disabled = true;
    try { await fn(); }
    catch { pendingConfirm = fn; toast(t('تعذر إتمام العملية. تحقق من البيانات والاتصال.'), 'error'); }
    finally { $('confirmBtn').disabled = false; }
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || el.tagName === 'INPUT') return;
  actions[el.dataset.action]?.(el.dataset.arg, el);
});
$('foodSearchInput').addEventListener('input', renderFoods);
$('foodGramsInput').addEventListener('input', recalc);
$('workoutDurationRange').addEventListener('input', (e) => updateWorkout(e.target.value));
for (const [id, action] of [['authEmail', 'sendCode'], ['authCode', 'verifyCode']]) {
  $(id).addEventListener('keydown', (e) => { if (e.key === 'Enter') actions[action](); });
}
$('mealPhotoInput').addEventListener('change', (e) => photoSelected(e.target));

// A new calendar day while the app is open or resumed.
function checkDay() {
  if (S.todayKey() !== shownDate) { shownDate = S.todayKey(); renderAll(); }
}
setInterval(checkDay, 30000);
setInterval(() => { if (!document.hidden) syncSteps(); }, 10000);
document.addEventListener('visibilitychange', async () => {
  if (document.hidden) return;
  checkDay();
  syncSteps();
  await refreshStatus(); renderAccount();
});

S.load();
restoreProfileForm();
renderAll();
syncSteps();
watchAuth(async (user) => {
  sub.packages = {};
  try { await billing.setBillingUser(user?.id ?? null); } catch {}
  await refreshStatus();
  renderAccount();
  syncSteps();
});
