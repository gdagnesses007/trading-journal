<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useTradesStore } from '@/stores/trades'
import { calculateTrade } from '@/utils/tradeCalc'
import { fmt, fromLocalInput, parseNum, toLocalInput } from '@/utils/format'
import { useStrategiesStore } from '@/stores/strategies'
import { checklistProgress } from '@/utils/checklist'
import type { Direction, ExitReason, TradeChecklistItem, TradeInsert } from '@/types/trade'
import { calculateExcursions } from '@/utils/excursions'
import { EXIT_REASONS, MISTAKES, TIMEFRAMES } from '@/constants/trade'

type TradePayload = Omit<TradeInsert, 'screenshot_url'>

const route = useRoute()
const router = useRouter()
const store = useTradesStore()
const strategiesStore = useStrategiesStore()

const editingId = computed(() => (route.params.id as string | undefined) ?? null)
const isEdit = computed(() => editingId.value !== null)

const loading = ref(true)
const notFound = ref(false)
const saving = ref(false)
const submitted = ref(false)

const form = reactive({
  strategyId: '',
  symbol: '',
  direction: 'long' as Direction,
  openedAt: toLocalInput(new Date().toISOString()),
  closedAt: '',
  entry: '',
  stopLoss: '',
  takeProfit: '',
  plannedRR: '',
  size: '',
  exit: '',
  fees: '',
  pointValue: '1',
  accountBalance: '',
  riskMode: 'amount' as 'amount' | 'percent',
  riskValue: '',
  setup: '',
  emotion: '',
  notes: '',
  timeframe: '',
  maePrice: '',
  mfePrice: '',
  exitReason: '' as ExitReason | '',
  followedPlan: '' as '' | 'yes' | 'no',
  setupQuality: '',
  review: '',
})

const mistakes = ref<string[]>([])
const checklist = ref<TradeChecklistItem[]>([])
const progress = computed(() => checklistProgress(checklist.value))
const selectedStrategy = computed(
  () => strategiesStore.strategies.find((s) => s.id === form.strategyId) ?? null,
)

// Al elegir otra estrategia, el checklist se reinicia con sus pasos, todos sin marcar
function onStrategyChange(event: Event) {
  const id = (event.target as HTMLSelectElement).value
  form.strategyId = id
  const s = strategiesStore.strategies.find((x) => x.id === id)
  checklist.value = s ? s.checklist.map((text) => ({ text, checked: false })) : []
}

const emotions = [
  'Calmado',
  'Confiado',
  'Ansioso',
  'FOMO',
  'Miedo',
  'Venganza',
  'Aburrido',
  'Eufórico',
]

// Clases reutilizadas
const inputClass =
  'w-full rounded-lg bg-slate-700 text-white px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500 [color-scheme:dark]'
const labelClass = 'block text-sm text-slate-300 mb-1'
const dirBtn = 'flex-1 rounded-lg py-2 font-semibold transition'

// Cálculo en vivo: se recalcula cada vez que cambia cualquier campo
const calc = computed(() => {
  const entry = parseNum(form.entry)
  if (entry === null) return null
  const risk = parseNum(form.riskValue)
  return calculateTrade({
    direction: form.direction,
    entryPrice: entry,
    exitPrice: parseNum(form.exit),
    stopLoss: parseNum(form.stopLoss),
    takeProfit: parseNum(form.takeProfit),
    size: parseNum(form.size),
    fees: parseNum(form.fees),
    pointValue: parseNum(form.pointValue),
    accountBalance: parseNum(form.accountBalance),
    riskAmount: form.riskMode === 'amount' ? risk : null,
    riskPercent: form.riskMode === 'percent' ? risk : null,
    plannedRR: parseNum(form.plannedRR),
  })
})

type Row = { label: string; value: string; tone?: 'pos' | 'neg' }

const rows = computed<Row[]>(() => {
  const c = calc.value
  if (!c) return []
  const sign = (n: number | null): 'pos' | 'neg' | undefined =>
    n === null || n === 0 ? undefined : n > 0 ? 'pos' : 'neg'
  return [
    { label: 'Tamaño', value: fmt(c.size, 8) },
    { label: 'Stop loss', value: fmt(c.stopLoss, 8) },
    { label: 'Take profit', value: fmt(c.takeProfit, 8) },
    { label: 'Riesgo ($)', value: fmt(c.riskAmount) },
    { label: 'Riesgo (%)', value: c.riskPercent === null ? '—' : fmt(c.riskPercent) + '%' },
    { label: 'Ganancia potencial ($)', value: fmt(c.rewardAmount) },
    { label: 'RR planeado', value: c.plannedRR === null ? '—' : fmt(c.plannedRR) },
    { label: 'PnL', value: fmt(c.pnl), tone: sign(c.pnl) },
    {
      label: 'R obtenido',
      value: c.rMultiple === null ? '—' : fmt(c.rMultiple) + 'R',
      tone: sign(c.rMultiple),
    },
  ]
})

const exc = computed(() => {
  const entry = parseNum(form.entry)
  if (entry === null) return null
  return calculateExcursions({
    direction: form.direction,
    entryPrice: entry,
    exitPrice: parseNum(form.exit),
    stopLoss: calc.value?.stopLoss ?? null,
    size: calc.value?.size ?? null,
    pointValue: parseNum(form.pointValue),
    maePrice: parseNum(form.maePrice),
    mfePrice: parseNum(form.mfePrice),
  })
})

const excRows = computed<Row[]>(() => {
  const e = exc.value
  if (!e) return []
  const withR = (d: number, r: number | null) =>
    `${fmt(d, 8)}${r !== null ? ' · ' + fmt(r) + 'R' : ''}`
  const out: Row[] = []
  if (e.maeDistance !== null)
    out.push({ label: 'MAE (en contra)', value: withR(e.maeDistance, e.maeR) })
  if (e.mfeDistance !== null)
    out.push({ label: 'MFE (a favor)', value: withR(e.mfeDistance, e.mfeR) })
  if (e.capture !== null) out.push({ label: 'Captura del MFE', value: fmt(e.capture, 0) + '%' })
  return out
})

// Errores que impiden guardar (se muestran al intentar guardar)
const formErrors = computed(() => {
  const errs: string[] = []
  if (!form.symbol.trim()) errs.push('Falta el símbolo.')
  if (!form.openedAt) errs.push('Falta la fecha de apertura.')
  if (parseNum(form.entry) === null) errs.push('Falta el precio de entrada.')
  if (
    form.riskMode === 'percent' &&
    parseNum(form.riskValue) !== null &&
    parseNum(form.accountBalance) === null
  ) {
    errs.push('Para el riesgo en % necesitas indicar el capital de la cuenta.')
  }
  if (calc.value) {
    errs.push(...calc.value.errors)
    if (calc.value.size === null) {
      errs.push('No se pudo determinar el tamaño: indícalo, o dame stop loss + riesgo.')
    }
  }
  return errs
})

onMounted(async () => {
  await Promise.all([
    store.trades.length === 0 ? store.fetchTrades() : null,
    strategiesStore.strategies.length === 0 ? strategiesStore.fetchStrategies() : null,
  ])

  if (isEdit.value) {
    const t = store.trades.find((x) => x.id === editingId.value)
    if (!t) {
      notFound.value = true
    } else {
      form.symbol = t.symbol
      form.strategyId = t.strategy_id ?? ''
      checklist.value = (t.checklist ?? []).map((i) => ({ ...i }))
      form.direction = t.direction
      form.openedAt = toLocalInput(t.opened_at)
      form.closedAt = toLocalInput(t.closed_at)
      form.entry = String(t.entry_price)
      form.stopLoss = t.stop_loss?.toString() ?? ''
      form.takeProfit = t.take_profit?.toString() ?? ''
      form.size = String(t.size)
      form.exit = t.exit_price?.toString() ?? ''
      form.fees = t.fees ? String(t.fees) : ''
      form.pointValue = String(t.point_value)
      form.accountBalance = t.account_balance?.toString() ?? ''
      form.setup = t.setup ?? ''
      form.emotion = t.emotion ?? ''
      form.notes = t.notes ?? ''
      form.timeframe = t.timeframe ?? ''
      form.maePrice = t.mae_price?.toString() ?? ''
      form.mfePrice = t.mfe_price?.toString() ?? ''
      form.exitReason = t.exit_reason ?? ''
      form.followedPlan = t.followed_plan === null ? '' : t.followed_plan ? 'yes' : 'no'
      form.setupQuality = t.setup_quality?.toString() ?? ''
      form.review = t.review ?? ''
      mistakes.value = [...(t.mistakes ?? [])]
      // riskValue y plannedRR se dejan vacíos: se recalculan desde tamaño + SL + TP
    }
  } else {
    // Trade nuevo: reutiliza el capital del último trade que lo tenga
    const withBalance = store.trades.find((x) => x.account_balance !== null)
    if (withBalance?.account_balance) form.accountBalance = String(withBalance.account_balance)
  }

  loading.value = false
})

async function handleSubmit() {
  submitted.value = true
  const c = calc.value
  const entry = parseNum(form.entry)
  const openedAt = fromLocalInput(form.openedAt)
  if (formErrors.value.length > 0 || !c || c.size === null || entry === null || !openedAt) return

  const exit = parseNum(form.exit)
  let closedAt = fromLocalInput(form.closedAt)
  if (exit !== null && !closedAt) closedAt = new Date().toISOString()

  const payload: TradePayload = {
    symbol: form.symbol.trim().toUpperCase(),
    direction: form.direction,
    entry_price: entry,
    exit_price: exit,
    stop_loss: c.stopLoss,
    take_profit: c.takeProfit,
    size: c.size,
    fees: parseNum(form.fees) ?? 0,
    pnl: c.pnl,
    r_multiple: c.rMultiple,
    opened_at: openedAt,
    closed_at: closedAt,
    setup: selectedStrategy.value?.name ?? (form.setup.trim() || null),
    strategy_id: form.strategyId || null,
    checklist: checklist.value.length ? checklist.value : null,
    emotion: form.emotion || null,
    notes: form.notes.trim() || null,
    account_balance: parseNum(form.accountBalance),
    risk_amount: c.riskAmount,
    risk_percent: c.riskPercent,
    planned_rr: c.plannedRR,
    point_value: parseNum(form.pointValue) ?? 1,
    timeframe: form.timeframe || null,
    mae_price: parseNum(form.maePrice),
    mfe_price: parseNum(form.mfePrice),
    exit_reason: form.exitReason || null,
    followed_plan: form.followedPlan === '' ? null : form.followedPlan === 'yes',
    mistakes: mistakes.value.length ? mistakes.value : null,
    setup_quality: parseNum(form.setupQuality),
    review: form.review.trim() || null,
  }

  saving.value = true
  const result =
    isEdit.value && editingId.value
      ? await store.updateTrade(editingId.value, payload)
      : await store.addTrade({ ...payload, screenshot_url: null })
  saving.value = false

  if (result) router.push({ name: 'trades' })
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-white p-6">
    <header class="flex items-center gap-4 mb-6">
      <RouterLink :to="{ name: 'trades' }" class="text-slate-400 hover:text-white text-sm">
        ← Trades
      </RouterLink>
      <h1 class="text-2xl font-bold">{{ isEdit ? 'Editar trade' : 'Nuevo trade' }}</h1>
    </header>

    <p v-if="loading" class="text-slate-400">Cargando...</p>
    <p v-else-if="notFound" class="text-red-400">No se encontró ese trade.</p>

    <form
      v-else
      class="grid gap-6 lg:grid-cols-[1fr_20rem] max-w-5xl"
      novalidate
      @submit.prevent="handleSubmit"
    >
      <div class="space-y-6">
        <!-- Operación -->
        <section class="rounded-xl bg-slate-800 p-5 space-y-4">
          <h2 class="font-semibold">Operación</h2>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="symbol" :class="labelClass">Símbolo</label>
              <input
                id="symbol"
                v-model="form.symbol"
                type="text"
                placeholder="EURUSD, BTCUSDT, ES..."
                :class="inputClass"
              />
            </div>
            <div>
              <span :class="labelClass">Dirección</span>
              <div class="flex gap-2">
                <button
                  type="button"
                  :class="[
                    dirBtn,
                    form.direction === 'long'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-700 text-slate-300',
                  ]"
                  @click="form.direction = 'long'"
                >
                  Long
                </button>
                <button
                  type="button"
                  :class="[
                    dirBtn,
                    form.direction === 'short'
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-700 text-slate-300',
                  ]"
                  @click="form.direction = 'short'"
                >
                  Short
                </button>
              </div>
            </div>
            <div>
              <label for="openedAt" :class="labelClass">Apertura</label>
              <input
                id="openedAt"
                v-model="form.openedAt"
                type="datetime-local"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="closedAt" :class="labelClass">Cierre (opcional)</label>
              <input
                id="closedAt"
                v-model="form.closedAt"
                type="datetime-local"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="timeframe" :class="labelClass">Temporalidad</label>
              <select id="timeframe" v-model="form.timeframe" :class="inputClass">
                <option value="">—</option>
                <option v-for="tf in TIMEFRAMES" :key="tf" :value="tf">{{ tf }}</option>
              </select>
            </div>
          </div>
        </section>

        <!-- Estrategia y checklist -->
        <section class="rounded-xl bg-slate-800 p-5 space-y-4">
          <div class="flex items-center justify-between">
            <h2 class="font-semibold">Estrategia y checklist</h2>
            <span
              v-if="checklist.length"
              class="text-sm font-semibold"
              :class="progress.done === progress.total ? 'text-emerald-400' : 'text-amber-300'"
            >
              {{ progress.done }}/{{ progress.total }} reglas
            </span>
          </div>

          <div>
            <label for="strategy" :class="labelClass">Estrategia</label>
            <select
              id="strategy"
              :value="form.strategyId"
              :class="inputClass"
              @change="onStrategyChange"
            >
              <option value="">Sin estrategia</option>
              <option v-for="s in strategiesStore.strategies" :key="s.id" :value="s.id">
                {{ s.name }}
              </option>
            </select>
            <p v-if="strategiesStore.strategies.length === 0" class="mt-1 text-xs text-slate-400">
              Aún no tienes estrategias.
              <RouterLink
                :to="{ name: 'strategy-new' }"
                class="text-emerald-400 hover:text-emerald-300"
              >
                Crea una
              </RouterLink>
              (perderás lo escrito en este formulario).
            </p>
          </div>

          <div v-if="!form.strategyId">
            <label for="setup" :class="labelClass">Setup (texto libre)</label>
            <input id="setup" v-model="form.setup" type="text" :class="inputClass" />
          </div>

          <ul v-if="checklist.length" class="space-y-2">
            <li v-for="(item, i) in checklist" :key="i">
              <label
                class="flex items-start gap-3 cursor-pointer rounded-lg bg-slate-700/50 px-3 py-2"
              >
                <input
                  v-model="item.checked"
                  type="checkbox"
                  class="mt-1 h-4 w-4 accent-emerald-500"
                />
                <span :class="item.checked ? 'text-white' : 'text-slate-300'">{{ item.text }}</span>
              </label>
            </li>
          </ul>

          <p
            v-if="checklist.length && progress.done < progress.total"
            class="text-xs text-amber-300"
          >
            Hay reglas sin cumplir. Puedes guardar igual: queda registrado para tu análisis.
          </p>
        </section>

        <!-- Precios -->
        <section class="rounded-xl bg-slate-800 p-5 space-y-4">
          <h2 class="font-semibold">Precios</h2>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="entry" :class="labelClass">Entrada</label>
              <input
                id="entry"
                v-model="form.entry"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="exit" :class="labelClass">Salida (vacío si sigue abierto)</label>
              <input
                id="exit"
                v-model="form.exit"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="stopLoss" :class="labelClass">Stop loss</label>
              <input
                id="stopLoss"
                v-model="form.stopLoss"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="takeProfit" :class="labelClass">Take profit</label>
              <input
                id="takeProfit"
                v-model="form.takeProfit"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="plannedRR" :class="labelClass"
                >RR planeado (calcula el TP si no lo das)</label
              >
              <input
                id="plannedRR"
                v-model="form.plannedRR"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="fees" :class="labelClass">Comisiones ($)</label>
              <input
                id="fees"
                v-model="form.fees"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
          </div>
        </section>

        <!-- Riesgo y tamaño -->
        <section class="rounded-xl bg-slate-800 p-5 space-y-4">
          <h2 class="font-semibold">Riesgo y tamaño</h2>
          <p class="text-xs text-slate-400">
            Si das el tamaño y el SL, calculo el riesgo. Si dejas el tamaño vacío, lo calculo a
            partir del SL y el riesgo. Si das riesgo y tamaño pero no SL, calculo el SL.
          </p>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="size" :class="labelClass">Tamaño (unidades/lotes/contratos)</label>
              <input
                id="size"
                v-model="form.size"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="pointValue" :class="labelClass"
                >Valor por punto (1 en acciones/cripto)</label
              >
              <input
                id="pointValue"
                v-model="form.pointValue"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="accountBalance" :class="labelClass">Capital de la cuenta ($)</label>
              <input
                id="accountBalance"
                v-model="form.accountBalance"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="riskValue" :class="labelClass">Riesgo</label>
              <div class="flex gap-2">
                <input
                  id="riskValue"
                  v-model="form.riskValue"
                  type="text"
                  inputmode="decimal"
                  :class="inputClass"
                />
                <select
                  v-model="form.riskMode"
                  :class="[inputClass, 'w-24']"
                  aria-label="Unidad del riesgo"
                >
                  <option value="amount">$</option>
                  <option value="percent">%</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <!-- Resultado y excursiones -->
        <section class="rounded-xl bg-slate-800 p-5 space-y-4">
          <h2 class="font-semibold">Resultado y excursiones</h2>
          <p class="text-xs text-slate-400">
            MAE: el peor precio que tocó el mercado mientras el trade estuvo abierto. MFE: el mejor.
            Se leen directo del gráfico. Con el SL y el tamaño calculo la distancia, el R y cuánto
            del recorrido cobraste.
          </p>
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label for="maePrice" :class="labelClass">MAE (peor precio)</label>
              <input
                id="maePrice"
                v-model="form.maePrice"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="mfePrice" :class="labelClass">MFE (mejor precio)</label>
              <input
                id="mfePrice"
                v-model="form.mfePrice"
                type="text"
                inputmode="decimal"
                :class="inputClass"
              />
            </div>
            <div>
              <label for="exitReason" :class="labelClass">Motivo de salida</label>
              <select id="exitReason" v-model="form.exitReason" :class="inputClass">
                <option value="">—</option>
                <option v-for="r in EXIT_REASONS" :key="r.value" :value="r.value">
                  {{ r.label }}
                </option>
              </select>
            </div>
          </div>
        </section>

        <!-- Contexto -->
        <section class="rounded-xl bg-slate-800 p-5 space-y-4">
          <h2 class="font-semibold">Contexto y revisión</h2>
          <div class="grid gap-4 sm:grid-cols-3">
            <div>
              <label for="emotion" :class="labelClass">Emoción</label>
              <select id="emotion" v-model="form.emotion" :class="inputClass">
                <option value="">—</option>
                <option v-for="e in emotions" :key="e" :value="e">{{ e }}</option>
              </select>
            </div>
            <div>
              <label for="setupQuality" :class="labelClass">Calidad del setup</label>
              <select id="setupQuality" v-model="form.setupQuality" :class="inputClass">
                <option value="">—</option>
                <option v-for="n in 5" :key="n" :value="String(n)">{{ n }} / 5</option>
              </select>
            </div>
            <div>
              <label for="followedPlan" :class="labelClass">¿Seguí el plan?</label>
              <select id="followedPlan" v-model="form.followedPlan" :class="inputClass">
                <option value="">—</option>
                <option value="yes">Sí</option>
                <option value="no">No</option>
              </select>
            </div>
          </div>

          <div>
            <span :class="labelClass">Errores cometidos</span>
            <div class="flex flex-wrap gap-2">
              <label v-for="m in MISTAKES" :key="m" class="cursor-pointer">
                <input v-model="mistakes" type="checkbox" :value="m" class="peer sr-only" />
                <span
                  class="inline-block rounded-full bg-slate-700 px-3 py-1 text-sm text-slate-300 peer-checked:bg-red-600 peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500"
                >
                  {{ m }}
                </span>
              </label>
            </div>
          </div>

          <div>
            <label for="notes" :class="labelClass">Notas</label>
            <textarea id="notes" v-model="form.notes" rows="3" :class="inputClass"></textarea>
          </div>
          <div>
            <label for="review" :class="labelClass">Revisión posterior (qué aprendí)</label>
            <textarea id="review" v-model="form.review" rows="3" :class="inputClass"></textarea>
          </div>
        </section>
      </div>

      <!-- Panel de cálculo en vivo -->
      <aside class="lg:sticky lg:top-6 self-start rounded-xl bg-slate-800 p-5 space-y-4">
        <h2 class="font-semibold">Cálculo en vivo</h2>

        <p v-if="!calc" class="text-sm text-slate-400">
          Escribe el precio de entrada para empezar.
        </p>

        <dl v-else class="space-y-2 text-sm">
          <div v-for="r in rows" :key="r.label" class="flex justify-between gap-4">
            <dt class="text-slate-400">{{ r.label }}</dt>
            <dd
              class="font-semibold"
              :class="
                r.tone === 'pos' ? 'text-emerald-400' : r.tone === 'neg' ? 'text-red-400' : ''
              "
            >
              {{ r.value }}
            </dd>
          </div>
        </dl>

        <dl v-if="excRows.length" class="space-y-2 text-sm border-t border-slate-700 pt-3">
          <div v-for="r in excRows" :key="r.label" class="flex justify-between gap-4">
            <dt class="text-slate-400">{{ r.label }}</dt>
            <dd class="font-semibold">{{ r.value }}</dd>
          </div>
        </dl>
        <ul v-if="exc && exc.warnings.length" class="text-xs text-amber-300 space-y-1">
          <li v-for="w in exc.warnings" :key="w">⚠ {{ w }}</li>
        </ul>

        <ul v-if="calc && calc.warnings.length" class="text-xs text-amber-300 space-y-1">
          <li v-for="w in calc.warnings" :key="w">⚠ {{ w }}</li>
        </ul>
        <ul v-if="calc && calc.errors.length" class="text-xs text-red-400 space-y-1">
          <li v-for="e in calc.errors" :key="e">✖ {{ e }}</li>
        </ul>

        <ul
          v-if="submitted && formErrors.length"
          class="text-xs text-red-400 space-y-1 border-t border-slate-700 pt-3"
        >
          <li v-for="e in formErrors" :key="e">✖ {{ e }}</li>
        </ul>
        <p v-if="store.error" class="text-xs text-red-400">{{ store.error }}</p>

        <button
          type="submit"
          :disabled="saving"
          class="w-full rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2 transition"
        >
          {{ saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Guardar trade' }}
        </button>
      </aside>
    </form>
  </div>
</template>
