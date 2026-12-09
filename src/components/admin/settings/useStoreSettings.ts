import { computed, onMounted, ref } from 'vue'
import SettingsService, { type SettingsDTO } from '@/services/SettingsService'
import { useConfirm } from '@/composables/useConfirm'
import { useToast } from '@/composables/useToast'

/** ISO del backend -> valor de <input type="datetime-local"> en hora local. */
function toLocalInput(value?: string | null) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** Formulario de Configuración: carga, cambios sin guardar, validación, guardado y "aplicar IVA al catálogo". */
export function useStoreSettings() {
  const settings = ref<SettingsDTO | null>(null)
  const ivaRate = ref(15)
  const pricesIncludeIva = ref(true)
  const deliveryPricePerKm = ref(0)
  const pointsEnabled = ref(true)
  const pointsEarnDollars = ref(1)
  const pointsEarnAmount = ref(1)
  const pointsRedeemPerDollar = ref(100)
  // Promoción global: % de descuento sobre productos. El envío nunca se descuenta.
  const promoEnabled = ref(false)
  const promoPercent = ref(0)
  const promoLabel = ref('')
  const promoStartsAt = ref('')
  const promoEndsAt = ref('')
  const loading = ref(true)
  const saving = ref(false)
  const applying = ref(false)
  const { confirm } = useConfirm()
  const { success, error } = useToast()

  /** Foto de lo guardado: si el formulario difiere, aparece la barra de "cambios sin guardar". */
  const savedSnapshot = ref('')
  const snapshot = () => JSON.stringify([ivaRate.value, pricesIncludeIva.value, deliveryPricePerKm.value, pointsEnabled.value, pointsEarnDollars.value, pointsEarnAmount.value, pointsRedeemPerDollar.value, promoEnabled.value, promoPercent.value, promoLabel.value, promoStartsAt.value, promoEndsAt.value])
  const dirty = computed(() => !loading.value && savedSnapshot.value !== '' && snapshot() !== savedSnapshot.value)
  const promoOn = computed(() => promoEnabled.value && Number(promoPercent.value) > 0)

  function discard() {
    if (settings.value) hydrate(settings.value)
  }

  function hydrate(data: SettingsDTO) {
    settings.value = data
    ivaRate.value = data.ivaRate ?? 15
    pricesIncludeIva.value = data.pricesIncludeIva ?? true
    // El precio por km se guarda en centavos.
    deliveryPricePerKm.value = (data.deliveryPricePerKm ?? 0) / 100
    pointsEnabled.value = data.pointsEnabled ?? true
    pointsEarnDollars.value = data.pointsEarnDollars || 1
    pointsEarnAmount.value = data.pointsEarnAmount ?? 1
    pointsRedeemPerDollar.value = data.pointsRedeemPerDollar || 100
    promoEnabled.value = data.promoEnabled ?? false
    promoPercent.value = data.promoPercent ?? 0
    promoLabel.value = data.promoLabel || ''
    // Los <input type="datetime-local"> usan hora local sin zona: se recorta la ISO.
    promoStartsAt.value = toLocalInput(data.promoStartsAt)
    promoEndsAt.value = toLocalInput(data.promoEndsAt)
    savedSnapshot.value = snapshot()
  }

  async function load() {
    try { hydrate((await SettingsService.fetch()).data) }
    catch { error('No se pudo cargar la configuración') }
    finally { loading.value = false }
  }

  async function save() {
    if (ivaRate.value < 0 || ivaRate.value > 100) { error('El IVA debe estar entre 0 y 100'); return }
    if (promoPercent.value < 0 || promoPercent.value > 100) { error('El descuento de la promo debe estar entre 0 y 100'); return }
    if (promoEnabled.value && Number(promoPercent.value) <= 0) { error('Escribe el porcentaje de la promo antes de activarla'); return }
    if (promoStartsAt.value && promoEndsAt.value && new Date(promoStartsAt.value) > new Date(promoEndsAt.value)) {
      error('La promo no puede terminar antes de empezar'); return
    }
    try {
      saving.value = true
      hydrate((await SettingsService.update({
        ivaRate: Number(ivaRate.value),
        pricesIncludeIva: pricesIncludeIva.value,
        deliveryPricePerKm: Math.round(Number(deliveryPricePerKm.value) * 100),
        pointsEnabled: pointsEnabled.value,
        pointsEarnDollars: Math.max(0.01, Number(pointsEarnDollars.value) || 1),
        pointsEarnAmount: Math.max(0, Number(pointsEarnAmount.value) || 0),
        pointsRedeemPerDollar: Math.max(1, Number(pointsRedeemPerDollar.value) || 100),
        promoEnabled: promoEnabled.value,
        promoPercent: Math.min(100, Math.max(0, Number(promoPercent.value) || 0)),
        promoLabel: promoLabel.value.trim(),
        promoStartsAt: promoStartsAt.value ? new Date(promoStartsAt.value).toISOString() : null,
        promoEndsAt: promoEndsAt.value ? new Date(promoEndsAt.value).toISOString() : null,
      })).data)
      success('Configuración guardada')
    } catch { error('No se pudo guardar la configuración') }
    finally { saving.value = false }
  }

  /** Cambiar la tasa en settings no reescribe los productos ya guardados; esto sí. */
  async function applyIva() {
    const ok = await confirm({
      title: `Aplicar IVA del ${ivaRate.value}% a todo el catálogo`,
      message: 'Se reescribirá el IVA de todos los productos. Los precios no cambian: siguen incluyendo IVA, solo se ajusta el desglose que va en la factura y en el cobro.',
      confirmText: 'Aplicar a todos',
      cancelText: 'Cancelar',
      type: 'warning',
      icon: 'fa-solid fa-percent',
    })
    if (!ok) return
    try {
      applying.value = true
      const response = await SettingsService.applyIvaToCatalog({ ivaRate: Number(ivaRate.value), hasIva: true })
      hydrate(response.data.settings)
      success(response.data.message)
    } catch { error('No se pudo aplicar el IVA al catálogo') }
    finally { applying.value = false }
  }

  onMounted(load)

  return {
    ivaRate, pricesIncludeIva, deliveryPricePerKm, pointsEnabled, pointsEarnDollars, pointsEarnAmount, pointsRedeemPerDollar,
    promoEnabled, promoPercent, promoLabel, promoStartsAt, promoEndsAt, loading, saving, applying, dirty, promoOn,
    discard, save, applyIva,
  }
}
