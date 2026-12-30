// Automatic steps from the phone itself: CMPedometer (iOS) / Recording API (Android).
// Native code: ios/App/App/StepsPlugin.swift and android/.../StepsPlugin.java
import { Capacitor, registerPlugin } from '@capacitor/core';
import * as S from './state.js';
import { account, saveSteps } from './cloud.js';

const Native = registerPlugin('TawazunSteps');
const ENABLED = 'tawazun_steps_enabled';
export const steps = { status: Capacitor.isNativePlatform() ? 'prompt' : 'web' }; // web | prompt | denied | unavailable | granted | error

const flag = () => { try { return localStorage.getItem(ENABLED) === '1'; } catch { return false; } };
const uploaded = new Map(); // "user|date" -> steps already on the server
let running = null;

async function read() {
  const now = new Date();
  // Back-fill recent days so totals are complete even if the app was closed.
  for (let back = 6; back >= 0; back--) {
    const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
    const end = back === 0 ? now : new Date(now.getFullYear(), now.getMonth(), now.getDate() - back + 1);
    const { steps: n } = await Native.getSteps({ start: start.getTime(), end: end.getTime() });
    if (n > 0) S.setSteps(S.todayKey(start), n);
  }
  if (!account.user) return;
  const rows = Object.entries(S.state.days)
    .filter(([date, d]) => d.autoSteps > 0 && uploaded.get(`${account.user.id}|${date}`) !== d.autoSteps)
    .slice(-7)
    .map(([date, d]) => ({ date, steps: d.autoSteps }));
  const uid = account.user.id;
  if (await saveSteps(rows)) rows.forEach((r) => uploaded.set(`${uid}|${r.date}`, r.steps));
}

async function update() {
  if (steps.status === 'web') return;
  try {
    const st = await Native.getStatus();
    if (!st.available) steps.status = 'unavailable';
    else if (st.permission !== 'granted') steps.status = st.permission === 'denied' ? 'denied' : 'prompt';
    else if (!flag()) steps.status = 'prompt';
    else { await read(); steps.status = 'granted'; }
  } catch (e) {
    console.warn('steps', e?.message || e);
    steps.status = 'error';
  }
}

// Never two reads at once.
export function refreshSteps() {
  running ||= update().finally(() => { running = null; });
  return running;
}

export async function enableSteps() {
  if (steps.status === 'web') return;
  if (steps.status === 'denied') { await Native.openSettings(); return; }
  try {
    const st = await Native.requestPermission();
    if (st.permission === 'granted') localStorage.setItem(ENABLED, '1');
  } catch (e) { console.warn('steps', e?.message || e); }
  await refreshSteps();
}
