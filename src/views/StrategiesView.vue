<script setup lang="ts">
import { onMounted } from 'vue'
import { useStrategiesStore } from '@/stores/strategies'

const store = useStrategiesStore()

onMounted(() => store.fetchStrategies())

async function remove(id: string, name: string) {
  const ok = window.confirm(
    `¿Borrar la estrategia "${name}"? Tus trades se mantienen con su nombre y checklist guardados.`,
  )
  if (!ok) return
  await store.deleteStrategy(id)
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-white p-6">
    <header class="flex items-center justify-between mb-6">
      <div class="flex items-center gap-4">
        <RouterLink :to="{ name: 'dashboard' }" class="text-slate-400 hover:text-white text-sm">
          ← Dashboard
        </RouterLink>
        <h1 class="text-2xl font-bold">Estrategias</h1>
      </div>
      <RouterLink
        :to="{ name: 'strategy-new' }"
        class="rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-sm font-semibold"
      >
        + Nueva estrategia
      </RouterLink>
    </header>

    <p v-if="store.error" class="mb-4 text-sm text-red-400">{{ store.error }}</p>
    <p v-if="store.loading" class="text-slate-400">Cargando...</p>

    <p v-else-if="store.strategies.length === 0" class="text-slate-400">
      Aún no tienes estrategias. Crea la primera con el botón de arriba.
    </p>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="s in store.strategies"
        :key="s.id"
        class="rounded-xl bg-slate-800 p-5 flex flex-col"
      >
        <h2 class="font-semibold text-lg">{{ s.name }}</h2>
        <p class="text-sm text-slate-400 mt-1 line-clamp-3">
          {{ s.description || 'Sin descripción' }}
        </p>
        <p class="text-xs text-slate-500 mt-3">
          {{ s.checklist.length }} {{ s.checklist.length === 1 ? 'regla' : 'reglas' }} en el
          checklist
        </p>
        <div class="mt-4 pt-3 border-t border-slate-700 flex justify-end gap-4 text-sm">
          <RouterLink
            :to="{ name: 'strategy-edit', params: { id: s.id } }"
            class="text-slate-300 hover:text-white"
          >
            Editar
          </RouterLink>
          <button class="text-red-400 hover:text-red-300" @click="remove(s.id, s.name)">
            Borrar
          </button>
        </div>
      </article>
    </div>
  </div>
</template>
