<script setup lang="ts">
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStrategiesStore } from '@/stores/strategies'

interface Row {
  key: string
  text: string
}

const route = useRoute()
const router = useRouter()
const store = useStrategiesStore()

const editingId = computed(() => (route.params.id as string | undefined) ?? null)
const isEdit = computed(() => editingId.value !== null)

const loading = ref(true)
const notFound = ref(false)
const saving = ref(false)
const submitted = ref(false)

const newRow = (text = ''): Row => ({ key: crypto.randomUUID(), text })

const form = reactive({ name: '', description: '', rules: '' })
const items = ref<Row[]>([newRow()])

const inputClass =
  'w-full rounded-lg bg-slate-700 text-white px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-500'
const labelClass = 'block text-sm text-slate-300 mb-1'
const iconBtn =
  'rounded-lg bg-slate-700 hover:bg-slate-600 px-2.5 py-2 text-sm disabled:opacity-30 disabled:hover:bg-slate-700'

const nameError = computed(() => submitted.value && !form.name.trim())

onMounted(async () => {
  if (isEdit.value) {
    if (store.strategies.length === 0) await store.fetchStrategies()
    const s = store.strategies.find((x) => x.id === editingId.value)
    if (!s) {
      notFound.value = true
    } else {
      form.name = s.name
      form.description = s.description ?? ''
      form.rules = s.rules ?? ''
      items.value = s.checklist.length ? s.checklist.map((t) => newRow(t)) : [newRow()]
    }
  }
  loading.value = false
})

function focusRow(key: string) {
  nextTick(() => document.querySelector<HTMLInputElement>(`[data-key="${key}"]`)?.focus())
}

function addAfter(index: number) {
  const row = newRow()
  items.value.splice(index + 1, 0, row)
  focusRow(row.key)
}

function removeAt(index: number) {
  items.value.splice(index, 1)
  if (items.value.length === 0) items.value.push(newRow())
}

function move(index: number, dir: -1 | 1) {
  const target = index + dir
  if (target < 0 || target >= items.value.length) return
  const list = items.value
  const a = list[index]!
  const b = list[target]!
  list[index] = b
  list[target] = a
}

async function handleSubmit() {
  submitted.value = true
  if (!form.name.trim()) return

  const payload = {
    name: form.name.trim(),
    description: form.description.trim() || null,
    rules: form.rules.trim() || null,
    checklist: items.value.map((r) => r.text.trim()).filter(Boolean),
  }

  saving.value = true
  const result =
    isEdit.value && editingId.value
      ? await store.updateStrategy(editingId.value, payload)
      : await store.addStrategy(payload)
  saving.value = false

  if (result) router.push({ name: 'strategies' })
}
</script>

<template>
  <div class="min-h-screen bg-slate-900 text-white p-6">
    <header class="flex items-center gap-4 mb-6">
      <RouterLink :to="{ name: 'strategies' }" class="text-slate-400 hover:text-white text-sm">
        ← Estrategias
      </RouterLink>
      <h1 class="text-2xl font-bold">{{ isEdit ? 'Editar estrategia' : 'Nueva estrategia' }}</h1>
    </header>

    <p v-if="loading" class="text-slate-400">Cargando...</p>
    <p v-else-if="notFound" class="text-red-400">No se encontró esa estrategia.</p>

    <form v-else class="max-w-2xl space-y-6" novalidate @submit.prevent="handleSubmit">
      <section class="rounded-xl bg-slate-800 p-5 space-y-4">
        <div>
          <label for="name" :class="labelClass">Nombre</label>
          <input
            id="name"
            v-model="form.name"
            type="text"
            placeholder="Ej: Ruptura de rango"
            :class="inputClass"
          />
          <p v-if="nameError" class="mt-1 text-xs text-red-400">El nombre es obligatorio.</p>
        </div>
        <div>
          <label for="description" :class="labelClass">Descripción</label>
          <textarea
            id="description"
            v-model="form.description"
            rows="3"
            :class="inputClass"
          ></textarea>
        </div>
        <div>
          <label for="rules" :class="labelClass">Reglas (texto libre)</label>
          <textarea
            id="rules"
            v-model="form.rules"
            rows="5"
            placeholder="Contexto de mercado, gestión del trade, cuándo NO operar..."
            :class="inputClass"
          ></textarea>
        </div>
      </section>

      <section class="rounded-xl bg-slate-800 p-5 space-y-4">
        <div>
          <h2 class="font-semibold">Checklist de entrada</h2>
          <p class="text-xs text-slate-400">
            Pasos de sí/no que marcarás al abrir cada trade. Enter agrega otro paso. Si cambias la
            lista después, los trades ya guardados no se modifican.
          </p>
        </div>

        <ul class="space-y-2">
          <li v-for="(row, i) in items" :key="row.key" class="flex items-center gap-2">
            <span class="w-6 text-right text-sm text-slate-500">{{ i + 1 }}.</span>
            <input
              v-model="row.text"
              type="text"
              :data-key="row.key"
              placeholder="Ej: ¿La tendencia en 4H va a mi favor?"
              :class="inputClass"
              @keydown.enter.prevent="addAfter(i)"
            />
            <button
              type="button"
              :class="iconBtn"
              :disabled="i === 0"
              aria-label="Subir"
              @click="move(i, -1)"
            >
              ↑
            </button>
            <button
              type="button"
              :class="iconBtn"
              :disabled="i === items.length - 1"
              aria-label="Bajar"
              @click="move(i, 1)"
            >
              ↓
            </button>
            <button type="button" :class="iconBtn" aria-label="Quitar" @click="removeAt(i)">
              ✕
            </button>
          </li>
        </ul>

        <button
          type="button"
          class="text-sm text-emerald-400 hover:text-emerald-300"
          @click="addAfter(items.length - 1)"
        >
          + Agregar paso
        </button>
      </section>

      <p v-if="store.error" class="text-sm text-red-400">{{ store.error }}</p>

      <button
        type="submit"
        :disabled="saving"
        class="rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold px-6 py-2 transition"
      >
        {{ saving ? 'Guardando...' : isEdit ? 'Guardar cambios' : 'Crear estrategia' }}
      </button>
    </form>
  </div>
</template>
