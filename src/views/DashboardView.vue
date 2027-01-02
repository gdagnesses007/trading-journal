<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useTradesStore } from '@/stores/trades'
import { useStrategiesStore } from '@/stores/strategies'
import StatCard from '@/components/StatCard.vue'
import BreakdownTable from '@/components/BreakdownTable.vue'
import EquityChart from '@/components/EquityChart.vue'
import {
  closedTrades,
  complianceStats,
  equityCurve,
  excursionStats,
  filterTrades,
  groupStats,
  groupStatsMulti,
  summarize,
} from '@/utils/stats'
import { EXIT_LABELS } from '@/constants/trade'
import { durationMinutes, formatDuration, sessionOf, weekdayOf } from '@/utils/tradeTime'
import { fmt, fmtPF, toneClass } from '@/utils/format'

const auth = useAuthStore()
const tradesStore = useTradesStore()
const strategiesStore = useStrategiesStore()
const router = useRouter()

const periods = [
  { label: 'Todo', days: null },
  { label: '7 días', days: 7 },
  { label: '30 días', days: 30 },
  { label: '90 días', days: 90 },
  { label: '1 año', days: 365 },
]
const periodDays = ref<number | null>(null)
const symbol = ref('')

onMounted(() => {
  if (tradesStore.trades.length === 0) tradesStore.fetchTrades()
})

const symbols = computed(() => [...new Set(tradesStore.trades.map((t) => t.symbol))].sort())

const filtered = computed(() =>
  filterTrades(tradesStore.trades, { days: periodDays.value, symbol: symbol.value || null }),
)
const summary = computed(() => summarize(filtered.value))
const curve = computed(() => equityCurve(filtered.value))
const openCount = computed(() => filtered.value.filter((t) => t.exit_price === null).length)
const byStrategy = computed(() =>
  groupStats(filtered.value, (t) => t.setup?.trim() || 'Sin estrategia'),
)
const byEmotion = computed(() => groupStats(filtered.value, (t) => t.emotion || 'Sin registrar'))
const compliance = computed(() => complianceStats(filtered.value))

const bySession = computed(() => groupStats(filtered.value, (t) => sessionOf(t.opened_at)))
const byWeekday = computed(() => groupStats(filtered.value, (t) => weekdayOf(t.opened_at)))
const byExitReason = computed(() =>
  groupStats(filtered.value, (t) => (t.exit_reason ? EXIT_LABELS[t.exit_reason] : 'Sin registrar')),
)
const byPlan = computed(() =>
  groupStats(filtered.value, (t) =>
    t.followed_plan === null
      ? 'Sin registrar'
      : t.followed_plan
        ? 'Siguió el plan'
        : 'No siguió el plan',
  ),
)
const byMistake = computed(() => groupStatsMulti(filtered.value, (t) => t.mistakes ?? []))
const byQuality = computed(() =>
  groupStats(filtered.value, (t) => (t.setup_quality ? `${t.setup_quality} / 5` : 'Sin registrar')),
)
const excursion = computed(() => excursionStats(filtered.value))

const avgDuration = computed(() => {
  const mins = closedTrades(filtered.value)
    .map((t) => durationMinutes(t.opened_at, t.closed_at))
    .filter((m): m is number => m !== null)
  return mins.length ? Math.round(mins.reduce((a, b) => a + b, 0) / mins.length) : null
})

const rFmt = (n: number | null) => (n === null ? '—' : fmt(n) + 'R')

const pfTone = computed(() => {
  const pf = summary.value.profitFactor
  return pf === null ? 'text-white' : toneClass(pf - 1)
})

async function handleSignOut() {
  await auth.signOut()
  tradesStore.clear()
  strategiesStore.clear()
  router.push({ name: 'login' })
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-white p-6">
    <header class="flex flex-wrap items-center justify-between gap-4 mb-6">
      <h1 class="text-2xl font-bold">Dashboard</h1>
      <div class="flex items-center gap-4">
        <span class="text-sm text-slate-400">{{ auth.user?.email }}</span>
        <button
          class="rounded-lg bg-slate-700 hover:bg-slate-600 px-3 py-1.5 text-sm"
          @click="handleSignOut"
        >
          Salir
        </button>
      </div>
    </header>

    <div class="flex flex-wrap gap-3 mb-6">
      <RouterLink
        :to="{ name: 'trade-new' }"
        class="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 font-semibold"
      >
        + Nuevo trade
      </RouterLink>
      <RouterLink
        :to="{ name: 'trades' }"
        class="rounded-lg bg-slate-700 hover:bg-slate-600 px-4 py-2 font-semibold"
      >
        Mis trades
      </RouterLink>
      <RouterLink
        :to="{ name: 'strategies' }"
        class="rounded-lg bg-slate-700 hover:bg-slate-600 px-4 py-2 font-semibold"
      >
        Mis estrategias
      </RouterLink>
    </div>

    <!-- Filtros -->
    <div class="flex flex-wrap items-center gap-3 mb-6">
      <div class="flex gap-1 rounded-lg bg-slate-800 p-1">
        <button
          v-for="p in periods"
          :key="p.label"
          type="button"
          class="rounded-md px-3 py-1 text-sm transition"
          :class="
            periodDays === p.days ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
          "
          @click="periodDays = p.days"
        >
          {{ p.label }}
        </button>
      </div>
      <select
        v-model="symbol"
        aria-label="Filtrar por símbolo"
        class="rounded-lg bg-slate-800 text-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500"
      >
        <option value="">Todos los símbolos</option>
        <option v-for="s in symbols" :key="s" :value="s">{{ s }}</option>
      </select>
    </div>

    <p v-if="tradesStore.error" class="mb-4 text-sm text-red-400">{{ tradesStore.error }}</p>
    <p v-if="tradesStore.loading" class="text-slate-400">Cargando...</p>

    <p v-else-if="summary.count === 0" class="text-slate-400">
      No hay trades cerrados en este periodo. Cierra un trade (añadiendo su precio de salida) para
      ver tus estadísticas.
    </p>

    <template v-else>
      <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Trades cerrados"
          :value="String(summary.count)"
          :hint="`${openCount} abiertos`"
        />
        <StatCard
          label="PnL neto"
          :value="fmt(summary.netPnl)"
          :value-class="toneClass(summary.netPnl)"
          hint="Después de comisiones"
        />
        <StatCard
          label="Win rate"
          :value="summary.winRate === null ? '—' : fmt(summary.winRate, 1) + '%'"
          :hint="`${summary.wins} G · ${summary.losses} P · ${summary.breakeven} BE`"
        />
        <StatCard
          label="Profit factor"
          :value="fmtPF(summary.profitFactor)"
          :value-class="pfTone"
          hint="Ganancia bruta / pérdida bruta"
        />
        <StatCard
          label="R promedio"
          :value="summary.avgR === null ? '—' : fmt(summary.avgR) + 'R'"
          :value-class="toneClass(summary.avgR)"
          :hint="`R total: ${fmt(summary.totalR)}`"
        />
        <StatCard
          label="Expectativa"
          :value="fmt(summary.expectancy)"
          :value-class="toneClass(summary.expectancy)"
          hint="Promedio por trade"
        />
        <StatCard
          label="Drawdown máx."
          :value="fmt(summary.maxDrawdown)"
          :value-class="summary.maxDrawdown > 0 ? 'text-red-400' : undefined"
          hint="Sobre el PnL acumulado"
        />
        <StatCard
          label="Ratio G/P"
          :value="fmt(summary.payoff)"
          hint="Ganancia prom. / pérdida prom."
        />
        <StatCard
          label="Ganancia / pérdida prom."
          :value="`${fmt(summary.avgWin)} / ${fmt(summary.avgLoss)}`"
        />
        <StatCard
          label="Mejor trade"
          :value="fmt(summary.best)"
          :value-class="toneClass(summary.best)"
        />
        <StatCard
          label="Peor trade"
          :value="fmt(summary.worst)"
          :value-class="toneClass(summary.worst)"
        />
        <StatCard
          label="Rachas"
          :value="`${summary.maxWinStreak} / ${summary.maxLossStreak}`"
          hint="Máx. ganadora / perdedora"
        />
        <StatCard label="Duración promedio" :value="formatDuration(avgDuration)" />
      </div>

      <section class="rounded-xl bg-slate-800 p-5 mb-6">
        <h2 class="font-semibold mb-4">Curva de equity (PnL acumulado)</h2>
        <EquityChart :points="curve" />
      </section>

      <div class="grid gap-6 lg:grid-cols-2">
        <BreakdownTable title="Por estrategia" :rows="byStrategy" />
        <BreakdownTable title="Por emoción" :rows="byEmotion" />
        <div class="lg:col-span-2">
          <BreakdownTable
            title="Cumplimiento del checklist"
            :rows="compliance.rows"
            :note="
              compliance.withoutChecklist > 0
                ? `${compliance.withoutChecklist} trades sin checklist no se incluyen aquí.`
                : undefined
            "
          />
        </div>
      </div>

      <section v-if="excursion.count > 0" class="mt-6">
        <h2 class="font-semibold mb-3">MAE / MFE</h2>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="Trades con MAE/MFE" :value="String(excursion.count)" />
          <StatCard
            label="MAE prom. (ganadores)"
            :value="rFmt(excursion.avgMaeWinnersR)"
            hint="Cuánto aguantan en contra"
          />
          <StatCard
            label="MFE prom. (perdedores)"
            :value="rFmt(excursion.avgMfeLosersR)"
            hint="Cuánto llegaron a ir a favor"
          />
          <StatCard
            label="Captura del MFE"
            :value="excursion.avgCapture === null ? '—' : fmt(excursion.avgCapture, 0) + '%'"
            hint="En ganadores"
          />
        </div>
        <p class="mt-2 text-xs text-slate-500">
          El R solo se calcula en trades con stop loss. Necesitas bastantes trades antes de mover SL
          o TP por estos números.
        </p>
      </section>

      <div class="grid gap-6 lg:grid-cols-2 mt-6">
        <BreakdownTable
          title="Por sesión"
          :rows="bySession"
          note="Aproximada, según la hora UTC de apertura."
        />
        <BreakdownTable title="Por día de la semana" :rows="byWeekday" />
        <BreakdownTable title="Por motivo de salida" :rows="byExitReason" />
        <BreakdownTable title="Seguir el plan" :rows="byPlan" />
        <BreakdownTable
          title="Por errores cometidos"
          :rows="byMistake"
          note="Un trade con varios errores cuenta en cada uno."
        />
        <BreakdownTable title="Por calidad del setup" :rows="byQuality" />
      </div>

      <p class="mt-6 text-xs text-slate-500">
        Con pocos trades por grupo, los porcentajes engañan: fíjate siempre en la columna Trades
        antes de sacar conclusiones.
      </p>
    </template>
  </div>
</template>
