// Local diary. Every log lives under its own local calendar date, so a new day starts empty.
// Subscription status is deliberately NOT stored here: only the server decides it.
const KEY = 'tawazun_state_v2';
const OLD_KEY = 'tawazun_state_v1';

export const todayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const emptyDay = () => ({ autoSteps: 0, waterCups: 0, meals: [], workouts: [] });
const fresh = () => ({
  goals: { calories: 2000, protein: 150, carbs: 200, fat: 65, steps: 8000, waterCups: 8 },
  profile: null,
  days: {},
});
export let state = fresh();

const num = (v, max = 100000) => Math.min(max, Math.max(0, Number(v) || 0));

function migrate(old) {
  const s = fresh();
  Object.assign(s.goals, old.goals || {});
  s.profile = old.profile || null;
  // v1 had no dates; entry ids are Date.now() timestamps, so use them.
  for (const kind of ['meals', 'workouts']) {
    for (const item of old.daily?.[kind] || []) {
      const d = new Date(Number(item.id));
      if (Number.isNaN(d.getTime())) continue;
      (s.days[todayKey(d)] ||= emptyDay())[kind].push(item);
    }
  }
  return s;
}

export function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw);
      state = { ...fresh(), ...p, goals: { ...fresh().goals, ...p.goals } };
    } else {
      const old = localStorage.getItem(OLD_KEY);
      if (old) { state = migrate(JSON.parse(old)); save(); }
    }
    localStorage.removeItem(OLD_KEY);
    localStorage.removeItem('tawazun_ai_user_id');
  } catch {}
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}

export function day() {
  const k = todayKey();
  return (state.days[k] ||= emptyDay());
}

export function resetToday() {
  const autoSteps = day().autoSteps || 0; // measured by the phone, not user data to reset
  state.days[todayKey()] = { ...emptyDay(), autoSteps };
  save();
}
// Sensor totals only grow within a day.
export function setSteps(key, n) {
  const d = (state.days[key] ||= emptyDay());
  const v = Math.min(100000, Math.round(Math.max(d.autoSteps || 0, Number(n) || 0)));
  if (v !== d.autoSteps) { d.autoSteps = v; save(); }
}
export function wipe() {
  state = fresh();
  try {
    Object.keys(localStorage).filter((k) => k.startsWith('tawazun_') && k !== 'tawazun_lang').forEach((k) => localStorage.removeItem(k));
  } catch {}
}

export function addMeal(m) {
  day().meals.unshift({
    id: Date.now(), name: String(m.name).slice(0, 80), category: m.category, icon: m.icon || '🍽️',
    foodId: m.foodId, grams: m.grams,
    cals: Math.round(num(m.cals, 10000)), prot: num(m.prot, 1000), carb: num(m.carb, 1000), fat: num(m.fat, 1000),
  });
  save();
}

export const STEP_KCAL = 0.04;
export function totals() {
  const d = day();
  const sum = (list, k) => list.reduce((s, x) => s + (Number(x[k]) || 0), 0);
  const eaten = sum(d.meals, 'cals');
  const burned = sum(d.workouts, 'cals') + Math.round((d.autoSteps || 0) * STEP_KCAL);
  return { eaten, burned, prot: sum(d.meals, 'prot'), carb: sum(d.meals, 'carb'), fat: sum(d.meals, 'fat'),
    remaining: Math.round(state.goals.calories - eaten + burned) };
}

export function computeGoals({ gender, age, weight, height, activity, goalType }) {
  const inRange = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  if (!inRange(age, 18, 100)) return { error: 'العمر يجب أن يكون بين 18 و100' };
  if (!inRange(weight, 30, 300)) return { error: 'الوزن يجب أن يكون بين 30 و300 كجم' };
  if (!inRange(height, 120, 230)) return { error: 'الطول يجب أن يكون بين 120 و230 سم' };
  const bmr = 10 * weight + 6.25 * height - 5 * age + (gender === 'male' ? 5 : -161);
  const calories = Math.max(1200, Math.round(bmr * activity + goalType));
  return { goals: { calories, protein: Math.round((calories * 0.3) / 4), carbs: Math.round((calories * 0.45) / 4), fat: Math.round((calories * 0.25) / 9) } };
}
