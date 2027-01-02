<script setup lang="ts">
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Filler,
} from 'chart.js'
import type { ChartOptions } from 'chart.js'
import type { EquityPoint } from '@/utils/stats'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Filler)

const props = defineProps<{ points: EquityPoint[] }>()

const data = computed(() => ({
  labels: ['Inicio', ...props.points.map((p) => new Date(p.date).toLocaleDateString())],
  datasets: [
    {
      label: 'PnL acumulado',
      data: [0, ...props.points.map((p) => p.equity)],
      borderColor: '#10b981',
      backgroundColor: 'rgba(16, 185, 129, 0.15)',
      fill: true,
      tension: 0.2,
      pointRadius: props.points.length > 60 ? 0 : 3,
    },
  ],
}))

const options: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    x: { ticks: { color: '#94a3b8', maxTicksLimit: 8 }, grid: { color: 'rgba(148,163,184,0.1)' } },
    y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,0.1)' } },
  },
}
</script>

<template>
  <div class="h-72">
    <Line :data="data" :options="options" />
  </div>
</template>
