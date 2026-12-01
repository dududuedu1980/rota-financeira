import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Wallet } from 'lucide-react';
import {
  BankId,
  BillFreq,
  DAY_NAMES,
  DEFAULT_BILLS,
  FinanceState,
  MONTHS,
  WEEKS,
  formatBRL,
  formatShortDate,
  getPeriodSummary,
  loadInitialState,
  saveFinanceState,
} from './financeLogic';

interface NumericFieldProps {
  id?: string;
  value: number;
  step?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
  onValueChange: (val: number) => void;
}

function NumericField({
  id,
  value,
  step,
  min,
  max,
  placeholder,
  className,
  onValueChange,
}: NumericFieldProps) {
  const [draft, setDraft] = useState<string>(String(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(String(value));
    }
  }, [value, focused]);

  return (
    <input
      id={id}
      type="number"
      min={min}
      max={max}
      step={step}
      placeholder={placeholder}
      value={focused ? draft : String(value)}
      onFocus={() => {
        setFocused(true);
        setDraft(String(value));
      }}
      onBlur={() => {
        setFocused(false);
        const parsed = Number(draft);
        let next = Number.isFinite(parsed) ? parsed : 0;
        if (min !== undefined) next = Math.max(min, next);
        if (max !== undefined) next = Math.min(max, next);
        setDraft(String(next));
        onValueChange(next);
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw === '' || raw === '-') return;
        const parsed = Number(raw);
        if (Number.isFinite(parsed)) {
          let next = parsed;
          if (min !== undefined) next = Math.max(min, next);
          if (max !== undefined) next = Math.min(max, next);
          onValueChange(next);
        }
      }}
      className={className}
    />
  );
}

interface BillNameFieldProps {
  value: string;
  className?: string;
  onCommit: (name: string) => void;
}

function BillNameField({ value, className, onCommit }: BillNameFieldProps) {
  const [draft, setDraft] = useState(value);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDraft(value);
    }
  }, [value, focused]);

  return (
    <input
      type="text"
      value={focused ? draft : value}
      onFocus={() => {
        setFocused(true);
        setDraft(value);
      }}
      onBlur={() => {
        setFocused(false);
        const trimmed = draft.trim();
        if (trimmed) {
          onCommit(trimmed);
        } else {
          setDraft(value);
        }
      }}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw.trim()) {
          onCommit(raw.trim());
        }
      }}
      className={className}
    />
  );
}

export default function App() {
  const [state, setState] = useState<FinanceState>(() => loadInitialState());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newBillName, setNewBillName] = useState('');
  const [newBillAmount, setNewBillAmount] = useState('');
  const [newBillBank, setNewBillBank] = useState<BankId>('pagbank');
  const [newBillFreq, setNewBillFreq] = useState<BillFreq>('once');
  const [newBillDay, setNewBillDay] = useState('10');
  const [newBillDate, setNewBillDate] = useState('2026-12-10');

  const newBillNameRef = useRef<HTMLInputElement>(null);

  const updateState = (updater: (prev: FinanceState) => FinanceState) => {
    setState((prev) => {
      const next = updater(prev);
      saveFinanceState(next);
      return next;
    });
  };

  const summary = getPeriodSummary(state);
  const isMonthly = state.mode === 'monthly';
  const diff = summary.earned - summary.total;

  const toggleMode = () => {
    updateState((prev) => ({
      ...prev,
      mode: prev.mode === 'weekly' ? 'monthly' : 'weekly',
    }));
  };

  const handlePrevPeriod = () => {
    updateState((prev) => {
      if (prev.mode === 'weekly' && prev.weekIdx > 0) {
        return { ...prev, weekIdx: prev.weekIdx - 1 };
      }
      if (prev.mode === 'monthly' && prev.monthIdx > 0) {
        return { ...prev, monthIdx: prev.monthIdx - 1 };
      }
      return prev;
    });
  };

  const handleNextPeriod = () => {
    updateState((prev) => {
      if (prev.mode === 'weekly' && prev.weekIdx < WEEKS.length - 1) {
        return { ...prev, weekIdx: prev.weekIdx + 1 };
      }
      if (prev.mode === 'monthly' && prev.monthIdx < MONTHS.length - 1) {
        return { ...prev, monthIdx: prev.monthIdx + 1 };
      }
      return prev;
    });
  };

  const handleShowAddForm = () => {
    setShowAddForm((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => newBillNameRef.current?.focus(), 0);
      }
      return next;
    });
  };

  const handleAddBillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newBillName.trim();
    if (!name) return;
    const amount = Math.max(0, Number(newBillAmount) || 0);
    const dayVal = Math.min(31, Math.max(1, Number(newBillDay) || 10));
    const exactDate = newBillDate || '2026-12-10';

    updateState((prev) => ({
      ...prev,
      bills: [
        {
          id: 'custom_' + Date.now(),
          name,
          amount,
          bank: newBillBank,
          freq: newBillFreq,
          day:
            newBillFreq === 'weekly'
              ? 5
              : newBillFreq === 'once' || newBillFreq === 'biweekly'
                ? Number(exactDate.split('-')[2]) || 10
                : dayVal,
          date: newBillFreq === 'once' || newBillFreq === 'biweekly' ? exactDate : undefined,
          active: true,
        },
        ...prev.bills,
      ],
    }));

    setNewBillName('');
    setNewBillAmount('');
    setNewBillBank('pagbank');
    setNewBillFreq('once');
    setNewBillDay('10');
    setNewBillDate('2026-12-10');
    setShowAddForm(false);
  };

  const handlePayBill = (paidKey: string, amt: number, bank: BankId) => {
    updateState((prev) => {
      const nextPaidMap = { ...prev.paidMap };
      const currentBal = prev.balances[bank] || 0;
      let nextBal: number;

      if (nextPaidMap[paidKey]) {
        delete nextPaidMap[paidKey];
        nextBal = currentBal + amt;
      } else {
        nextPaidMap[paidKey] = true;
        nextBal = currentBal - amt;
      }

      return {
        ...prev,
        paidMap: nextPaidMap,
        balances: {
          ...prev.balances,
          [bank]: nextBal,
        },
      };
    });
  };

  const handleResetAll = () => {
    updateState((prev) => ({
      ...prev,
      bills: JSON.parse(JSON.stringify(DEFAULT_BILLS)),
      paidMap: {},
      includeDiaria: true,
    }));
  };

  return (
    <div className="bg-slate-950 text-slate-100 min-h-screen antialiased">
      <div className="max-w-3xl mx-auto px-4 py-6 sm:px-6 space-y-6">
        {/* Topo: Título + Chavinha Semanal / Mensal */}
        <header className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Rota Financeira</h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Valores em <span className="text-emerald-400 font-semibold">R$ (Reais)</span> · Semana útil{' '}
              <span className="text-slate-200 font-medium">Segunda a Sexta</span>
            </p>
          </div>

          {/* Chavinha Semanal / Mensal */}
          <div className="flex items-center gap-3 bg-slate-950 border border-slate-800 rounded-2xl px-4 py-2.5 self-start sm:self-auto">
            <span
              id="labelSemanal"
              onClick={() => updateState((prev) => ({ ...prev, mode: 'weekly' }))}
              className={
                !isMonthly
                  ? 'text-sm font-bold text-emerald-400 cursor-pointer'
                  : 'text-sm font-medium text-slate-400 cursor-pointer'
              }
            >
              Semanal
            </span>
            <button
              id="togglePeriodSwitch"
              type="button"
              role="switch"
              aria-checked={isMonthly}
              aria-label="Alternar entre Semanal e Mensal"
              onClick={toggleMode}
              className="relative inline-flex h-7 w-14 shrink-0 cursor-pointer rounded-full border-2 border-transparent bg-emerald-500 transition-colors duration-200 focus:outline-none"
            >
              <span
                id="toggleKnob"
                className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-slate-950 shadow transition duration-200 ${
                  isMonthly ? 'translate-x-7' : 'translate-x-0'
                }`}
              />
            </button>
            <span
              id="labelMensal"
              onClick={() => updateState((prev) => ({ ...prev, mode: 'monthly' }))}
              className={
                isMonthly
                  ? 'text-sm font-bold text-emerald-400 cursor-pointer'
                  : 'text-sm font-medium text-slate-400 cursor-pointer'
              }
            >
              Mensal
            </span>
          </div>
        </header>

        {/* Seletor do Período */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
          <button
            id="btnPrevPeriod"
            type="button"
            onClick={handlePrevPeriod}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
            aria-label="Período anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex-1 text-center">
            <select
              id="selectPeriod"
              value={state.mode === 'weekly' ? state.weekIdx : state.monthIdx}
              onChange={(e) => {
                const idx = Number(e.target.value);
                updateState((prev) =>
                  prev.mode === 'weekly' ? { ...prev, weekIdx: idx } : { ...prev, monthIdx: idx },
                );
              }}
              className="w-full sm:w-auto bg-slate-950 border border-slate-700 rounded-xl px-4 py-2 text-sm font-bold text-white focus:outline-none focus:border-emerald-500 text-center"
            >
              {state.mode === 'weekly'
                ? WEEKS.map((w) => (
                    <option key={w.key} value={w.index}>
                      {w.label}
                    </option>
                  ))
                : MONTHS.map((m) => (
                    <option key={m.key} value={m.index}>
                      {m.label}
                    </option>
                  ))}
            </select>
            <p id="periodSubinfo" className="text-xs text-slate-400 mt-1.5">
              {summary.subinfo}
            </p>
          </div>

          <button
            id="btnNextPeriod"
            type="button"
            onClick={handleNextPeriod}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors cursor-pointer"
            aria-label="Próximo período"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </section>

        {/* Meus 3 Bancos (Saldos Guardados + Lazer + Combustível) */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-white">Meus 3 Bancos (Dinheiro Guardado)</h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Quando você clicar em <span className="text-emerald-400 font-medium">Pagar</span> numa conta abaixo, o
                valor abate automático do banco escolhido.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Banco Inter */}
            <div className="bg-slate-950 border border-orange-500/30 rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-orange-400">Banco Inter</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300">
                  Entrada PIX
                </span>
              </div>
              <p id="interReceived" className="text-lg font-extrabold text-white tabular-nums">
                {formatBRL(summary.earned)}
              </p>
              <p className="text-[11px] text-slate-400">Soma do que lançou no período</p>
            </div>

            {/* PagBank */}
            <div className="bg-slate-950 border border-emerald-500/30 rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="inputPagbankBal" className="text-xs font-bold text-emerald-400">
                  PagBank (Guardado)
                </label>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                  Contas/Dívidas
                </span>
              </div>
              <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 focus-within:border-emerald-500">
                <span className="text-xs text-slate-400 mr-1">R$</span>
                <NumericField
                  id="inputPagbankBal"
                  step={10}
                  value={state.balances.pagbank}
                  onValueChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      balances: { ...prev.balances, pagbank: val },
                    }))
                  }
                  className="w-full bg-transparent text-base font-extrabold text-white text-right focus:outline-none tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-400">Abate ao pagar contas do PagBank</p>
            </div>

            {/* PicPay */}
            <div className="bg-slate-950 border border-sky-500/30 rounded-xl p-3.5 space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="inputPicpayBal" className="text-xs font-bold text-sky-400">
                  PicPay (Guardado)
                </label>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300">Rua & Lazer</span>
              </div>
              <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 focus-within:border-sky-500">
                <span className="text-xs text-slate-400 mr-1">R$</span>
                <NumericField
                  id="inputPicpayBal"
                  step={10}
                  value={state.balances.picpay}
                  onValueChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      balances: { ...prev.balances, picpay: val },
                    }))
                  }
                  className="w-full bg-transparent text-base font-extrabold text-white text-right focus:outline-none tabular-nums"
                />
              </div>
              <p className="text-[11px] text-slate-400">Abate ao pagar gastos do PicPay</p>
            </div>
          </div>

          {/* Lazer + Combustível */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
              <div>
                <label htmlFor="inputLazerSem" className="block text-xs font-semibold text-slate-200">
                  Lazer por semana (PicPay)
                </label>
                <p className="text-[11px] text-slate-400">Entra na meta e vai pro PicPay</p>
              </div>
              <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 w-28">
                <span className="text-xs text-slate-400 mr-1">R$</span>
                <NumericField
                  id="inputLazerSem"
                  min={0}
                  step={10}
                  value={state.lazerSemanal}
                  onValueChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      lazerSemanal: Math.max(0, val),
                    }))
                  }
                  className="w-full bg-transparent text-sm font-bold text-white text-right focus:outline-none tabular-nums"
                />
              </div>
            </div>

            <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-3">
              <div>
                <label htmlFor="inputFuelDay" className="block text-xs font-semibold text-slate-200">
                  Combustível por dia (PicPay)
                </label>
                <p className="text-[11px] text-slate-400">Multiplica pelos dias úteis (Seg–Sex)</p>
              </div>
              <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 w-28">
                <span className="text-xs text-slate-400 mr-1">R$</span>
                <NumericField
                  id="inputFuelDay"
                  min={0}
                  step={5}
                  value={state.fuelPerDay}
                  onValueChange={(val) =>
                    updateState((prev) => ({
                      ...prev,
                      fuelPerDay: Math.max(0, val),
                    }))
                  }
                  className="w-full bg-transparent text-sm font-bold text-white text-right focus:outline-none tabular-nums"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Resumo Principal (3 blocos espaçosos) */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <p className="text-xs font-medium text-slate-400">Falta Pagar no Período</p>
            <p id="kpiTotal" className="text-2xl font-extrabold text-white mt-1.5 tabular-nums">
              {formatBRL(summary.total)}
            </p>
            <p id="kpiTotalSub" className="text-xs text-slate-400 mt-1">
              PagBank {formatBRL(summary.destPagbank)} + PicPay {formatBRL(summary.destPicpay)}
            </p>
          </div>

          <div className="bg-emerald-950/40 border border-emerald-500/40 rounded-2xl p-5">
            <p className="text-xs font-semibold text-emerald-300">Meta / Dia (Seg–Sex)</p>
            <p id="kpiDaily" className="text-2xl font-extrabold text-emerald-400 mt-1.5 tabular-nums">
              {formatBRL(summary.dailyNet)}
            </p>
            <p id="kpiDailySub" className="text-xs text-emerald-300/80 mt-1">
              Para fechar em {summary.workDays} dias úteis
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-400">Diárias R$ 110 (PagBank)</p>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-xs text-slate-300">
                <input
                  id="chkIncludeDiaria"
                  type="checkbox"
                  checked={state.includeDiaria}
                  onChange={(e) =>
                    updateState((prev) => ({
                      ...prev,
                      includeDiaria: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 rounded accent-sky-400 cursor-pointer"
                />
                <span>Incluir</span>
              </label>
            </div>
            <p id="kpiDiarias" className="text-2xl font-extrabold text-sky-400 mt-1.5 tabular-nums">
              {formatBRL(summary.diariasSum)}
            </p>
            <p id="kpiDiariasCount" className="text-xs text-slate-400 mt-1">
              {state.includeDiaria
                ? `${summary.diariasCount} pagamentos de R$ 110`
                : 'Diária desativada neste cálculo'}
            </p>
          </div>
        </section>

        {/* Contador de Ganhos (Seg-Sex + Extra Sáb/Dom) & Destino do Dinheiro */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div>
            <h2 id="counterHeading" className="text-base font-bold text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              <span>
                {state.mode === 'weekly'
                  ? 'Contador de Ganhos (Seg a Sex) + Destino'
                  : 'Resumo de Ganhos do Mês + Destino'}
              </span>
            </h2>
            <p id="counterSub" className="text-xs text-slate-400 mt-0.5">
              {state.mode === 'weekly'
                ? 'Lance o bruto recebido no Inter de Seg a Sex. Se faltar na sexta, use o Extra (Sáb/Dom).'
                : 'Soma tudo o que você lançou no Inter neste mês e mostra quanto vai para o PagBank e PicPay.'}
            </p>
          </div>

          {/* Seg a Sex (obrigatório) */}
          {state.mode === 'weekly' && (
            <div id="workdaysInputsWrap" className="space-y-3">
              <div id="workdaysGrid" className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                {summary.workDaysList.map((d) => {
                  const val = state.earningsByDate[d.iso] ?? '';
                  return (
                    <div key={d.iso} className="rounded-xl p-2.5 border bg-slate-950 border-slate-800">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-slate-200">{DAY_NAMES[d.dow]}</span>
                        <span className="text-[11px] text-slate-400">{formatShortDate(d.iso)}</span>
                      </div>
                      <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 focus-within:border-emerald-500">
                        <span className="text-[11px] text-slate-400 mr-1">R$</span>
                        <input
                          type="number"
                          min={0}
                          step={10}
                          placeholder="0"
                          value={val}
                          onChange={(e) => {
                            const raw = e.target.value;
                            updateState((prev) => {
                              const nextEarnings = { ...prev.earningsByDate };
                              if (raw === '') delete nextEarnings[d.iso];
                              else nextEarnings[d.iso] = Math.max(0, Number(raw) || 0);
                              return { ...prev, earningsByDate: nextEarnings };
                            });
                          }}
                          className="w-full bg-transparent text-sm font-bold text-white text-right focus:outline-none tabular-nums"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Extra por fora (Sáb e Dom) */}
              <div className="bg-slate-950/60 border border-dashed border-sky-500/35 rounded-xl p-3 space-y-2">
                <p className="text-[11px] font-semibold text-sky-300 uppercase tracking-wider">
                  Extra por fora (Sábado e Domingo — só se precisar bater a meta)
                </p>
                <div id="weekendGrid" className="grid grid-cols-2 gap-2.5">
                  {summary.weekendDaysList.map((d) => {
                    const val = state.earningsByDate[d.iso] ?? '';
                    return (
                      <div key={d.iso} className="rounded-xl p-2.5 border bg-slate-950 border-sky-500/25">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-bold text-sky-300">{DAY_NAMES[d.dow]} (Extra)</span>
                          <span className="text-[11px] text-slate-400">{formatShortDate(d.iso)}</span>
                        </div>
                        <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 focus-within:border-sky-400">
                          <span className="text-[11px] text-slate-400 mr-1">R$</span>
                          <input
                            type="number"
                            min={0}
                            step={10}
                            placeholder="0"
                            value={val}
                            onChange={(e) => {
                              const raw = e.target.value;
                              updateState((prev) => {
                                const nextEarnings = { ...prev.earningsByDate };
                                if (raw === '') delete nextEarnings[d.iso];
                                else nextEarnings[d.iso] = Math.max(0, Number(raw) || 0);
                                return { ...prev, earningsByDate: nextEarnings };
                              });
                            }}
                            className="w-full bg-transparent text-sm font-bold text-white text-right focus:outline-none tabular-nums"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Placar: Já fiz / Devo / Total (Vermelho ou Verde) */}
          <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300 font-medium">Valor bruto que já fiz (Inter):</span>
              <span id="scoreEarned" className="font-bold text-white tabular-nums">
                {formatBRL(summary.earned)}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span id="scoreOwedLabel" className="text-slate-300 font-medium">
                {state.mode === 'weekly' ? 'Valor que devo na semana (Seg–Sex):' : 'Valor que devo no mês:'}
              </span>
              <span id="scoreOwed" className="font-bold text-slate-200 tabular-nums">
                {formatBRL(summary.total)}
              </span>
            </div>
            <div
              id="scoreBalanceBox"
              className={
                diff >= 0
                  ? 'pt-2.5 border-t border-emerald-500/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-xl p-3 border bg-emerald-950/50'
                  : 'pt-2.5 border-t border-rose-500/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 rounded-xl p-3 border bg-rose-950/50'
              }
            >
              <span
                id="scoreBalanceLabel"
                className={diff >= 0 ? 'text-sm font-bold text-emerald-300' : 'text-sm font-bold text-rose-300'}
              >
                {diff >= 0
                  ? 'Meta batida! Sobrou:'
                  : state.mode === 'weekly'
                    ? 'Abaixo da meta (falta — usar Extra Sáb/Dom):'
                    : 'Abaixo da meta do mês (falta):'}
              </span>
              <span
                id="scoreBalanceValue"
                className={
                  diff >= 0
                    ? 'text-lg font-extrabold tabular-nums text-emerald-400'
                    : 'text-lg font-extrabold tabular-nums text-rose-400'
                }
              >
                {diff >= 0 ? `+ ${formatBRL(diff)}` : `- ${formatBRL(Math.abs(diff))}`}
              </span>
            </div>
          </div>

          {/* Para onde transferir do Banco Inter */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-emerald-950/25 border border-emerald-500/30 rounded-xl p-3.5">
              <p className="text-xs font-bold text-emerald-300">Destino 1: Transferir p/ PagBank</p>
              <p id="destPagbank" className="text-lg font-extrabold text-white mt-1 tabular-nums">
                {formatBRL(summary.destPagbank)}
              </p>
              <p id="destPagbankSub" className="text-[11px] text-slate-400 mt-0.5">
                Para cobrir contas PagBank + {summary.diariasCount} diárias
              </p>
            </div>
            <div className="bg-sky-950/25 border border-sky-500/30 rounded-xl p-3.5">
              <p className="text-xs font-bold text-sky-300">Destino 2: Transferir p/ PicPay</p>
              <p id="destPicpay" className="text-lg font-extrabold text-white mt-1 tabular-nums">
                {formatBRL(summary.destPicpay)}
              </p>
              <p id="destPicpaySub" className="text-[11px] text-slate-400 mt-0.5">
                Semana + Comb. ({formatBRL(summary.fuelSum)}) + Lazer ({formatBRL(summary.lazerSum)})
              </p>
            </div>
          </div>
        </section>

        {/* Lista de Contas Editável */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 id="billsHeading" className="text-base font-bold text-white">
                {state.mode === 'weekly'
                  ? `Contas desta Semana (${summary.visibleBills.length})`
                  : `Contas do Mês (${summary.visibleBills.length})`}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Edite nome, dia do vencimento, banco ou valor em R$. Clique em <strong>Pagar</strong> para abater do
                banco.
              </p>
            </div>
            <button
              id="btnShowAddForm"
              type="button"
              onClick={handleShowAddForm}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Adicionar conta</span>
            </button>
          </div>

          {/* Formulário rápido para adicionar conta */}
          {showAddForm && (
            <form
              id="addBillForm"
              onSubmit={handleAddBillSubmit}
              className="bg-slate-950 border border-emerald-500/40 rounded-xl p-4 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-5">
                  <label htmlFor="newBillName" className="block text-xs text-slate-400 mb-1">
                    Nome da conta
                  </label>
                  <input
                    ref={newBillNameRef}
                    id="newBillName"
                    type="text"
                    placeholder="Ex: Oficina / Luz / Cartão"
                    required
                    value={newBillName}
                    onChange={(e) => setNewBillName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label htmlFor="newBillAmount" className="block text-xs text-slate-400 mb-1">
                    Valor (R$)
                  </label>
                  <input
                    id="newBillAmount"
                    type="number"
                    min={0}
                    step={1}
                    placeholder="150"
                    required
                    value={newBillAmount}
                    onChange={(e) => setNewBillAmount(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500 tabular-nums"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label htmlFor="newBillBank" className="block text-xs text-slate-400 mb-1">
                    Qual banco paga?
                  </label>
                  <select
                    id="newBillBank"
                    value={newBillBank}
                    onChange={(e) => setNewBillBank(e.target.value as BankId)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="pagbank">PagBank (Contas/Dívidas)</option>
                    <option value="picpay">PicPay (Rua/Semana)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="newBillFreq" className="block text-xs text-slate-400 mb-1">
                    Frequência
                  </label>
                  <select
                    id="newBillFreq"
                    value={newBillFreq}
                    onChange={(e) => setNewBillFreq(e.target.value as BillFreq)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="once">Só uma vez (escolher data exata)</option>
                    <option value="biweekly">A cada 15 dias (escolher 1ª data)</option>
                    <option value="monthly">Todo mês (escolher dia)</option>
                    <option value="weekly">Toda semana</option>
                  </select>
                </div>
                {newBillFreq === 'monthly' && (
                  <div id="newBillDayWrap">
                    <label htmlFor="newBillDay" className="block text-xs text-slate-400 mb-1">
                      Dia do vencimento (1 a 31)
                    </label>
                    <input
                      id="newBillDay"
                      type="number"
                      min={1}
                      max={31}
                      value={newBillDay}
                      onChange={(e) => setNewBillDay(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </div>
                )}
                {(newBillFreq === 'once' || newBillFreq === 'biweekly') && (
                  <div id="newBillDateWrap">
                    <label htmlFor="newBillDate" className="block text-xs text-slate-400 mb-1">
                      Data exata do pagamento
                    </label>
                    <input
                      id="newBillDate"
                      type="date"
                      value={newBillDate}
                      onChange={(e) => setNewBillDate(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white tabular-nums"
                    />
                  </div>
                )}
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  id="btnCancelAdd"
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-slate-800 hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                >
                  Salvar conta
                </button>
              </div>
            </form>
          )}

          {/* Lista espaçada */}
          <div id="billsList" className="space-y-3">
            {summary.visibleBills.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-400 text-center">
                Nenhuma conta vence nesta semana — apenas diárias, combustível e lazer.
              </div>
            ) : (
              summary.visibleBills.map((b) => (
                <div
                  key={b.id}
                  className={`p-4 rounded-xl border transition-all space-y-3 ${
                    b.isPaid
                      ? 'bg-emerald-950/20 border-emerald-500/35 opacity-80'
                      : b.active
                        ? 'bg-slate-950 border-slate-800'
                        : 'bg-slate-950/40 border-slate-800/50 opacity-50'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <input
                        type="checkbox"
                        checked={b.active}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            bills: prev.bills.map((x) => (x.id === b.id ? { ...x, active: e.target.checked } : x)),
                          }))
                        }
                        title="Ativar ou pular esta conta"
                        className="w-5 h-5 rounded accent-emerald-500 cursor-pointer shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <BillNameField
                          value={b.name}
                          onCommit={(name) =>
                            updateState((prev) => ({
                              ...prev,
                              bills: prev.bills.map((x) => (x.id === b.id ? { ...x, name } : x)),
                            }))
                          }
                          className={`w-full bg-transparent text-sm sm:text-base font-semibold ${
                            !b.active || b.isPaid ? 'line-through text-slate-400' : 'text-white'
                          } focus:outline-none focus:bg-slate-900 focus:px-2 rounded`}
                        />
                        <p className="text-xs text-slate-400 mt-0.5">
                          {b.subtitle}
                          {!b.active && (
                            <>
                              {' '}
                              · <span className="text-amber-400">Pulada</span>
                            </>
                          )}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-8 sm:pl-0">
                      <div className="flex items-center bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 w-28 focus-within:border-emerald-500">
                        <span className="text-xs text-slate-400 mr-1">R$</span>
                        <NumericField
                          min={0}
                          step={1}
                          value={b.amount}
                          onValueChange={(val) =>
                            updateState((prev) => ({
                              ...prev,
                              bills: prev.bills.map((x) =>
                                x.id === b.id ? { ...x, amount: Math.max(0, val) } : x,
                              ),
                            }))
                          }
                          className="w-full bg-transparent text-sm font-bold text-white text-right focus:outline-none tabular-nums"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => handlePayBill(b.paidKey, b.amount * (b.mult || 1), b.bank)}
                        className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors shrink-0 cursor-pointer ${
                          b.isPaid
                            ? 'bg-emerald-500 text-slate-950'
                            : 'bg-slate-800 hover:bg-emerald-600 hover:text-slate-950 text-slate-200 border border-slate-700'
                        }`}
                      >
                        {b.isPaid ? 'Paga ✓' : 'Pagar'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateState((prev) => ({
                            ...prev,
                            bills: prev.bills.filter((x) => x.id !== b.id),
                          }))
                        }
                        title="Remover conta"
                        className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 border border-slate-800 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Linha inferior: editar frequência, data/dia e banco */}
                  <div className="flex flex-wrap items-center gap-3 pl-8 text-xs text-slate-400">
                    <label className="flex items-center gap-1.5">
                      <span>Frequência:</span>
                      <select
                        value={b.freq}
                        onChange={(e) => {
                          const nextFreq = e.target.value as BillFreq;
                          updateState((prev) => ({
                            ...prev,
                            bills: prev.bills.map((x) => {
                              if (x.id !== b.id) return x;
                              const nextDate =
                                (nextFreq === 'once' || nextFreq === 'biweekly') && !x.date
                                  ? WEEKS[prev.weekIdx].friISO
                                  : x.date;
                              return { ...x, freq: nextFreq, date: nextDate };
                            }),
                          }));
                        }}
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                      >
                        <option value="weekly">Toda semana</option>
                        <option value="biweekly">A cada 15 dias</option>
                        <option value="monthly">Todo mês</option>
                        <option value="once">Só uma vez</option>
                      </select>
                    </label>
                    {b.freq === 'monthly' && (
                      <label className="flex items-center gap-1.5">
                        <span>Dia:</span>
                        <NumericField
                          min={1}
                          max={31}
                          value={b.day}
                          onValueChange={(val) =>
                            updateState((prev) => ({
                              ...prev,
                              bills: prev.bills.map((x) =>
                                x.id === b.id ? { ...x, day: Math.min(31, Math.max(1, val || 1)) } : x,
                              ),
                            }))
                          }
                          className="w-14 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white text-center tabular-nums"
                        />
                      </label>
                    )}
                    {(b.freq === 'once' || b.freq === 'biweekly') && (
                      <label className="flex items-center gap-1.5">
                        <span>{b.freq === 'biweekly' ? 'A partir de:' : 'Data:'}</span>
                        <input
                          type="date"
                          value={b.date || WEEKS[state.weekIdx].friISO}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (!val) return;
                            updateState((prev) => ({
                              ...prev,
                              bills: prev.bills.map((x) =>
                                x.id === b.id
                                  ? { ...x, date: val, day: Number(val.split('-')[2]) || x.day }
                                  : x,
                              ),
                            }));
                          }}
                          className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white tabular-nums"
                        />
                      </label>
                    )}
                    <label className="flex items-center gap-1.5">
                      <span>Banco:</span>
                      <select
                        value={b.bank}
                        onChange={(e) =>
                          updateState((prev) => ({
                            ...prev,
                            bills: prev.bills.map((x) =>
                              x.id === b.id ? { ...x, bank: e.target.value as BankId } : x,
                            ),
                          }))
                        }
                        className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-xs text-white"
                      >
                        <option value="pagbank">PagBank</option>
                        <option value="picpay">PicPay</option>
                      </select>
                    </label>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <footer className="flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 px-1 pb-4">
          <span>Contas de Sáb/Dom são puxadas para Sexta para manter sua meta fechada de Seg a Sex.</span>
          <button
            id="btnResetAll"
            type="button"
            onClick={handleResetAll}
            className="text-slate-400 hover:text-white underline cursor-pointer"
          >
            Restaurar padrão
          </button>
        </footer>
      </div>
    </div>
  );
}
