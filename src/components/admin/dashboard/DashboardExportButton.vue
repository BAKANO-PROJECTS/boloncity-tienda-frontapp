<script setup lang="ts">
import { ref } from 'vue'
import SalesReportService from '@/services/SalesReportService'

/** Descarga el reporte de ventas del rango elegido en Excel. */
const props = defineProps<{ from: string; to: string; rangeLabel: string }>()

const downloading = ref(false)
const error = ref('')

async function download() {
  if (downloading.value) return
  downloading.value = true
  error.value = ''
  try {
    await SalesReportService.downloadExcel(props.from, props.to)
  } catch (err) {
    const status = (err as { status?: number })?.status
    error.value = status === 400
      ? 'Revisa las fechas: el reporte puede abarcar hasta un año.'
      : 'No se pudo generar el Excel. Intenta de nuevo en un momento.'
  } finally {
    downloading.value = false
  }
}
</script>

<template>
  <div class="export">
    <button type="button" class="cui-btn cui-btn--ghost export__btn" :disabled="downloading" :aria-busy="downloading" @click="download">
      <i :class="downloading ? 'fa-solid fa-spinner fa-spin' : 'fa-solid fa-file-excel'" aria-hidden="true" />
      {{ downloading ? 'Generando Excel…' : `Descargar ventas en Excel (${rangeLabel})` }}
    </button>
    <p v-if="error" class="export__error" role="alert">
      <i class="fa-solid fa-circle-exclamation" aria-hidden="true" /> {{ error }}
    </p>
  </div>
</template>

<style scoped lang="scss">
.export { align-items: center; display: flex; flex-wrap: wrap; gap: 0.5rem 0.75rem; }
.export__btn { min-height: 44px; }
.export__btn[disabled] { cursor: progress; opacity: 0.7; }
.export__error { align-items: center; color: var(--admin-danger, #c0392b); display: flex; font-size: 0.85rem; gap: 0.4rem; margin: 0; }
</style>
