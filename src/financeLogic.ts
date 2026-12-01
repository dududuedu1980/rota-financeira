export const STORAGE_KEY = 'rota_financeira_v6_3bancos';

export const HOLIDAYS = new Set(['2026-12-25', '2027-01-01', '2027-03-26']);
export const DAY_NAMES = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

export type PeriodMode = 'weekly' | 'monthly';
export type BankId = 'pagbank' | 'picpay';
export type BillFreq = 'weekly' | 'biweekly' | 'monthly' | 'once';

export interface Bill {
  id: string;
  name: string;
  amount: number;
  freq: BillFreq;
  day: number;
  date?: string;
  bank: BankId;
  active: boolean;
}

export interface VisibleBill extends Bill {
  paidKey: string;
  isPaid: boolean;
  mult: number;
  subtitle: string;
}

export interface FinanceState {
  mode: PeriodMode;
  weekIdx: number;
  monthIdx: number;
  includeDiaria: boolean;
  lazerSemanal: number;
  fuelPerDay: number;
  balances: {
    pagbank: number;
    picpay: number;
  };
  bills: Bill[];
  paidMap: Record<string, boolean>;
  earningsByDate: Record<string, number>;
}

export interface WeekPeriod {
  index: number;
  key: string;
  label: string;
  startISO: string;
  friISO: string;
  endISO: string;
}

export interface MonthPeriod {
  index: number;
  key: string;
  label: string;
  year: number;
  month: number;
}

export interface DayItem {
  iso: string;
  dow: number;
}

export interface PeriodSummary {
  workDays: number;
  diariasCount: number;
  diariasSum: number;
  fuelSum: number;
  lazerSum: number;
  destPagbank: number;
  destPicpay: number;
  total: number;
  earned: number;
  workDaysList: DayItem[];
  weekendDaysList: DayItem[];
  dailyNet: number;
  visibleBills: VisibleBill[];
  subinfo: string;
}

export const DEFAULT_BILLS: Bill[] = [
  { id: 'academia', name: 'Academia', amount: 100, freq: 'monthly', day: 2, bank: 'pagbank', active: true },
  { id: 'saude', name: 'Plano de Saúde', amount: 40, freq: 'monthly', day: 3, bank: 'pagbank', active: true },
  { id: 'youtube', name: 'YouTube', amount: 27, freq: 'monthly', day: 5, bank: 'pagbank', active: true },
  { id: 'luz', name: 'Conta de Luz', amount: 200, freq: 'monthly', day: 13, bank: 'pagbank', active: true },
  { id: 'notebook', name: 'Notebook', amount: 580, freq: 'monthly', day: 15, bank: 'pagbank', active: true },
  { id: 'celular', name: 'Celular', amount: 61, freq: 'monthly', day: 16, bank: 'pagbank', active: true },
  { id: 'divida_1350', name: 'Dívida Dia 19/12 (Principal + Juros)', amount: 1350, freq: 'once', date: '2026-12-19', day: 19, bank: 'pagbank', active: true },
  { id: 'divida_500', name: 'Dívida Dia 19/12 (R$ 500)', amount: 500, freq: 'once', date: '2026-12-19', day: 19, bank: 'pagbank', active: true },
  { id: 'seguro', name: 'Seguro do Carro', amount: 170, freq: 'monthly', day: 23, bank: 'pagbank', active: true },
  { id: 'internet', name: 'Internet', amount: 270, freq: 'monthly', day: 25, bank: 'pagbank', active: true },
  { id: 'alimentacao', name: 'Alimentação (feira)', amount: 100, freq: 'weekly', day: 5, bank: 'picpay', active: true },
  { id: 'cabelo', name: 'Corte de Cabelo', amount: 30, freq: 'weekly', day: 5, bank: 'picpay', active: true },
];

export function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatBRL(val: number): string {
  return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function formatShortDate(iso: string): string {
  const [, m, d] = iso.split('-');
  return `${d}/${m}`;
}

// 70 diárias R$ 110 (Seg-Sáb a partir de 23/11/2026)
const DIARIA_DATES: string[] = [];
{
  const cur = new Date(2026, 10, 23);
  while (DIARIA_DATES.length < 70) {
    const iso = toISO(cur);
    if (cur.getDay() !== 0 && !HOLIDAYS.has(iso)) DIARIA_DATES.push(iso);
    cur.setDate(cur.getDate() + 1);
  }
}
export const DIARIA_SET = new Set(DIARIA_DATES);

// 14 semanas (Seg a Sex como janela principal, Sáb/Dom como extra)
export const WEEKS: WeekPeriod[] = [];
for (let w = 0; w < 14; w++) {
  const mon = new Date(2026, 10, 23 + w * 7);
  const fri = new Date(mon);
  fri.setDate(fri.getDate() + 4);
  const sun = new Date(mon);
  sun.setDate(sun.getDate() + 6);
  WEEKS.push({
    index: w,
    key: `w_${toISO(mon)}`,
    label: `Semana ${String(w + 1).padStart(2, '0')} (${formatShortDate(toISO(mon))} a ${formatShortDate(toISO(fri))} · Seg–Sex)`,
    startISO: toISO(mon),
    friISO: toISO(fri),
    endISO: toISO(sun),
  });
}

export const MONTHS: MonthPeriod[] = [
  { index: 0, key: '2026-12', label: 'Dezembro / 2026', year: 2026, month: 11 },
  { index: 1, key: '2027-01', label: 'Janeiro / 2027', year: 2027, month: 0 },
  { index: 2, key: '2027-02', label: 'Fevereiro / 2027', year: 2027, month: 1 },
  { index: 3, key: '2027-03', label: 'Março / 2027', year: 2027, month: 2 },
];

export function getCurrentWeekIndex(): number {
  const todayISO = toISO(new Date());
  const idx = WEEKS.findIndex((w) => todayISO >= w.startISO && todayISO <= w.endISO);
  if (idx >= 0) return idx;
  if (todayISO > WEEKS[WEEKS.length - 1].endISO) return WEEKS.length - 1;
  return 0;
}

export function getCurrentMonthIndex(): number {
  const now = new Date();
  const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const idx = MONTHS.findIndex((m) => m.key === key);
  return idx >= 0 ? idx : 0;
}

export function loadInitialState(): FinanceState {
  let state: FinanceState = {
    mode: 'weekly',
    weekIdx: getCurrentWeekIndex(),
    monthIdx: getCurrentMonthIndex(),
    includeDiaria: true,
    lazerSemanal: 100,
    fuelPerDay: 0,
    balances: { pagbank: 0, picpay: 0 },
    bills: JSON.parse(JSON.stringify(DEFAULT_BILLS)) as Bill[],
    paidMap: {},
    earningsByDate: {},
  };

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      state = { ...state, ...JSON.parse(saved) };
    }
  } catch {
    // ignore storage errors
  }

  // Sempre abre na semana e mês atuais de acordo com o calendário de hoje
  state.weekIdx = getCurrentWeekIndex();
  state.monthIdx = getCurrentMonthIndex();

  return state;
}

export function saveFinanceState(state: FinanceState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getCurrentPeriodKey(state: FinanceState): string {
  return state.mode === 'weekly' ? WEEKS[state.weekIdx].key : MONTHS[state.monthIdx].key;
}

export function getPeriodSummary(state: FinanceState): PeriodSummary {
  const pKey = getCurrentPeriodKey(state);

  if (state.mode === 'weekly') {
    const week = WEEKS[state.weekIdx];
    const start = parseISO(week.startISO);
    const end = parseISO(week.endISO);
    let workDays = 0;
    let diariasCount = 0;
    const visibleBills: VisibleBill[] = [];
    const workDaysList: DayItem[] = [];
    const weekendDaysList: DayItem[] = [];

    const cur = new Date(start);
    const daysInWeek: Array<{ iso: string; dayOfMonth: number; dow: number }> = [];
    while (cur <= end) {
      const iso = toISO(cur);
      const dow = cur.getDay();
      if (dow >= 1 && dow <= 5 && !HOLIDAYS.has(iso)) workDays++;
      if (dow >= 1 && dow <= 5) workDaysList.push({ iso, dow });
      else weekendDaysList.push({ iso, dow });
      if (DIARIA_SET.has(iso)) diariasCount++;
      daysInWeek.push({ iso, dayOfMonth: cur.getDate(), dow });
      cur.setDate(cur.getDate() + 1);
    }

    state.bills.forEach((b) => {
      const paidKey = `${b.id}_${pKey}`;
      const isPaid = !!state.paidMap[paidKey];
      if (b.freq === 'weekly') {
        visibleBills.push({ ...b, paidKey, isPaid, mult: 1, subtitle: 'Toda semana (Seg–Sex)' });
      } else if (b.freq === 'monthly') {
        const match = daysInWeek.find((d) => d.dayOfMonth === b.day);
        if (match) {
          const isFds = match.dow === 0 || match.dow === 6;
          visibleBills.push({
            ...b,
            paidKey,
            isPaid,
            mult: 1,
            subtitle: isFds ? `Vence dia ${formatShortDate(match.iso)} (puxado p/ Sex)` : `Vence dia ${formatShortDate(match.iso)}`,
          });
        }
      } else if (b.freq === 'biweekly' && b.date) {
        const ref = parseISO(b.date);
        const match = daysInWeek.find((d) => {
          const diffDays = Math.round((parseISO(d.iso).getTime() - ref.getTime()) / 86400000);
          return diffDays >= 0 && diffDays % 14 === 0;
        });
        if (match) {
          const isFds = match.dow === 0 || match.dow === 6;
          visibleBills.push({
            ...b,
            paidKey,
            isPaid,
            mult: 1,
            subtitle: isFds
              ? `A cada 15 dias (${formatShortDate(match.iso)} · puxado p/ Sex)`
              : `A cada 15 dias (${formatShortDate(match.iso)})`,
          });
        }
      } else if (b.freq === 'once' && b.date) {
        const match = daysInWeek.find((d) => d.iso === b.date);
        if (match) {
          const isFds = match.dow === 0 || match.dow === 6;
          visibleBills.push({
            ...b,
            paidKey,
            isPaid,
            mult: 1,
            subtitle: isFds ? `Data ${formatShortDate(b.date)} (puxado p/ Sex)` : `Data fixa: ${formatShortDate(b.date)}`,
          });
        }
      }
    });

    const unpaidBills = visibleBills.filter((b) => b.active && !b.isPaid);
    const pagbankBillsSum = unpaidBills.filter((b) => b.bank === 'pagbank').reduce((s, b) => s + b.amount, 0);
    const picpayBillsSum = unpaidBills.filter((b) => b.bank === 'picpay').reduce((s, b) => s + b.amount, 0);

    const diariasSum = state.includeDiaria ? diariasCount * 110 : 0;
    const fuelSum = state.fuelPerDay * workDays;
    const lazerSum = state.lazerSemanal;

    const destPagbank = pagbankBillsSum + diariasSum;
    const destPicpay = picpayBillsSum + fuelSum + lazerSum;
    const total = destPagbank + destPicpay;
    const earned = daysInWeek.reduce((s, d) => s + (Number(state.earningsByDate[d.iso]) || 0), 0);

    return {
      workDays,
      diariasCount,
      diariasSum,
      fuelSum,
      lazerSum,
      destPagbank,
      destPicpay,
      total,
      earned,
      workDaysList,
      weekendDaysList,
      dailyNet: workDays > 0 ? total / workDays : 0,
      visibleBills,
      subinfo: `${workDays} dias úteis (Seg–Sex) · ${diariasCount} diárias de R$ 110`,
    };
  } else {
    const mObj = MONTHS[state.monthIdx];
    const start = new Date(mObj.year, mObj.month, 1);
    const end = new Date(mObj.year, mObj.month + 1, 0);
    let workDays = 0;
    let diariasCount = 0;
    let earned = 0;

    const cur = new Date(start);
    while (cur <= end) {
      const iso = toISO(cur);
      const dow = cur.getDay();
      if (dow >= 1 && dow <= 5 && !HOLIDAYS.has(iso)) workDays++;
      if (DIARIA_SET.has(iso)) diariasCount++;
      earned += Number(state.earningsByDate[iso]) || 0;
      cur.setDate(cur.getDate() + 1);
    }

    const visibleBills: VisibleBill[] = [];
    state.bills.forEach((b) => {
      const paidKey = `${b.id}_${pKey}`;
      const isPaid = !!state.paidMap[paidKey];
      if (b.freq === 'monthly') {
        visibleBills.push({
          ...b,
          paidKey,
          isPaid,
          mult: 1,
          subtitle: `Todo dia ${String(b.day).padStart(2, '0')}`,
        });
      } else if (b.freq === 'weekly') {
        visibleBills.push({
          ...b,
          paidKey,
          isPaid,
          mult: 4,
          subtitle: `Semanal (×4 = ${formatBRL(b.amount * 4)})`,
        });
      } else if (b.freq === 'biweekly' && b.date) {
        const ref = parseISO(b.date);
        let hits = 0;
        const dCur = new Date(start);
        while (dCur <= end) {
          const diffDays = Math.round((dCur.getTime() - ref.getTime()) / 86400000);
          if (diffDays >= 0 && diffDays % 14 === 0) hits++;
          dCur.setDate(dCur.getDate() + 1);
        }
        if (hits > 0) {
          visibleBills.push({
            ...b,
            paidKey,
            isPaid,
            mult: hits,
            subtitle: `A cada 15 dias (×${hits} = ${formatBRL(b.amount * hits)})`,
          });
        }
      } else if (b.freq === 'once' && b.date) {
        const d = parseISO(b.date);
        if (d.getFullYear() === mObj.year && d.getMonth() === mObj.month) {
          visibleBills.push({
            ...b,
            paidKey,
            isPaid,
            mult: 1,
            subtitle: `Data fixa: ${formatShortDate(b.date)}`,
          });
        }
      }
    });

    const unpaidBills = visibleBills.filter((b) => b.active && !b.isPaid);
    const pagbankBillsSum = unpaidBills
      .filter((b) => b.bank === 'pagbank')
      .reduce((s, b) => s + b.amount * (b.mult || 1), 0);
    const picpayBillsSum = unpaidBills
      .filter((b) => b.bank === 'picpay')
      .reduce((s, b) => s + b.amount * (b.mult || 1), 0);

    const diariasSum = state.includeDiaria ? diariasCount * 110 : 0;
    const fuelSum = state.fuelPerDay * workDays;
    const lazerSum = state.lazerSemanal * 4;

    const destPagbank = pagbankBillsSum + diariasSum;
    const destPicpay = picpayBillsSum + fuelSum + lazerSum;
    const total = destPagbank + destPicpay;

    return {
      workDays,
      diariasCount,
      diariasSum,
      fuelSum,
      lazerSum,
      destPagbank,
      destPicpay,
      total,
      earned,
      workDaysList: [],
      weekendDaysList: [],
      dailyNet: workDays > 0 ? total / workDays : 0,
      visibleBills,
      subinfo: `${workDays} dias úteis (Seg–Sex) · ${diariasCount} diárias de R$ 110`,
    };
  }
}
