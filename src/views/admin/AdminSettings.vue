<script setup lang="ts">
import AdminLayout from '@/components/admin/AdminLayout.vue'
import PageHead from '@/components/admin/catalog-ui/PageHead.vue'
import '@/components/admin/catalog-ui/ui.scss'
import { useStoreSettings } from '@/components/admin/settings/useStoreSettings'

const {
  ivaRate, pricesIncludeIva, deliveryPricePerKm, pointsEnabled, pointsEarnDollars, pointsEarnAmount, pointsRedeemPerDollar,
  promoEnabled, promoPercent, promoLabel, promoStartsAt, promoEndsAt, loading, saving, applying, dirty, promoOn,
  discard, save, applyIva,
} = useStoreSettings()
</script>

<template>
  <!-- Envoltorio: así el reset del SCSS con scope de esta vista no le quita el padding a AdminLayout. -->
  <div class="cui-root">
    <AdminLayout>
      <main class="cui-page settings" :class="{ 'has-bar': dirty }">
        <PageHead eyebrow="Ajustes de la tienda" title="Configuración" description="Promociones, puntos, impuestos y envío. Vale para la web y para WhatsApp." />

        <!-- Promoción -->
        <section class="block cui-panel">
          <header class="cui-section__head block__head">
            <i class="fa-solid fa-tag" aria-hidden="true" />
            <div><h2>Promoción global</h2><p>Descuento en todos los productos. El envío nunca se descuenta.</p></div>
            <span class="cui-chip" :class="promoOn ? 'cui-chip--yellow' : ''">{{ promoOn ? `Activa · -${promoPercent}%` : 'Apagada' }}</span>
          </header>
          <div class="block__body">
            <button type="button" class="cui-switch" :class="{ 'is-on': promoEnabled }" role="switch" :aria-checked="promoEnabled" :disabled="loading || saving" @click="promoEnabled = !promoEnabled">
              <i class="fa-solid fa-bolt" aria-hidden="true" /><span><strong>Promoción activa</strong><small>Sin fechas corre hasta que la apagues; con fechas se prende y apaga sola</small></span><span class="cui-switch__knob" />
            </button>
            <label class="cui-field half"><span>Descuento (%)</span><input v-model.number="promoPercent" type="number" min="0" max="100" step="1" :disabled="loading || saving" /></label>
            <label class="cui-field half"><span>Texto para el cliente</span><input v-model="promoLabel" type="text" maxlength="120" placeholder="20% de descuento en todo" :disabled="loading || saving" /></label>
            <label class="cui-field half"><span>Empieza <em>opcional</em></span><input v-model="promoStartsAt" type="datetime-local" :disabled="loading || saving" /></label>
            <label class="cui-field half"><span>Termina <em>opcional</em></span><input v-model="promoEndsAt" type="datetime-local" :disabled="loading || saving" /></label>
            <p class="block__note">Se calcula al crear el pedido y queda guardado: cambiar la promo no altera pedidos ya hechos.</p>
          </div>
        </section>

        <!-- Puntos -->
        <section class="block cui-panel">
          <header class="cui-section__head block__head">
            <i class="fa-solid fa-star" aria-hidden="true" />
            <div><h2>Programa de puntos</h2><p>El cliente gana puntos al comprar y los canjea como descuento.</p></div>
            <span class="cui-chip" :class="pointsEnabled ? 'cui-chip--good' : ''">{{ pointsEnabled ? 'Activo' : 'Apagado' }}</span>
          </header>
          <div class="block__body">
            <button type="button" class="cui-switch" :class="{ 'is-on': pointsEnabled }" role="switch" :aria-checked="pointsEnabled" :disabled="loading || saving" @click="pointsEnabled = !pointsEnabled">
              <i class="fa-solid fa-star" aria-hidden="true" /><span><strong>Puntos activos</strong><small>Al apagarlo no se ganan ni se canjean puntos; los saldos se conservan</small></span><span class="cui-switch__knob" />
            </button>
            <label class="cui-field third"><span>Cada cuántos $</span><input v-model.number="pointsEarnDollars" type="number" min="0.01" step="0.5" :disabled="loading || saving" /></label>
            <label class="cui-field third"><span>Se dan estos puntos</span><input v-model.number="pointsEarnAmount" type="number" min="0" step="1" :disabled="loading || saving" /></label>
            <label class="cui-field third"><span>Puntos que valen $1</span><input v-model.number="pointsRedeemPerDollar" type="number" min="1" step="10" :disabled="loading || saving" /></label>
            <p class="block__summary" aria-live="polite">
              <i class="fa-solid fa-calculator" aria-hidden="true" />
              Cada <strong>${{ pointsEarnDollars }}</strong> de compra = <strong>{{ pointsEarnAmount }} {{ pointsEarnAmount === 1 ? 'punto' : 'puntos' }}</strong> · <strong>{{ pointsRedeemPerDollar }} puntos</strong> = <strong>$1</strong> de descuento. Los puntos por producto (Rewards) se suman aparte.
            </p>
          </div>
        </section>

        <!-- IVA y envío -->
        <section class="block cui-panel">
          <header class="cui-section__head block__head">
            <i class="fa-solid fa-percent" aria-hidden="true" />
            <div><h2>IVA y envío</h2><p>Los precios ya incluyen IVA: cambiar la tasa no cambia lo que paga el cliente.</p></div>
          </header>
          <div class="block__body">
            <label class="cui-field half"><span>IVA vigente (%)</span><input v-model.number="ivaRate" type="number" min="0" max="100" step="0.5" :disabled="loading || saving" /></label>
            <label class="cui-field half"><span>Envío por km (USD)</span><input v-model.number="deliveryPricePerKm" type="number" min="0" step="0.05" :disabled="loading || saving" /><small>Solo si Picker no devuelve una cotización.</small></label>
            <button type="button" class="cui-switch" :class="{ 'is-on': pricesIncludeIva }" role="switch" :aria-checked="pricesIncludeIva" :disabled="loading || saving" @click="pricesIncludeIva = !pricesIncludeIva">
              <i class="fa-solid fa-receipt" aria-hidden="true" /><span><strong>Los precios incluyen IVA</strong><small>Apágalo solo si el catálogo pasa a precios sin impuesto</small></span><span class="cui-switch__knob" />
            </button>
            <div class="block__apply">
              <p>Guardar cambia el IVA de los productos <strong>nuevos</strong>. Para los que ya existen:</p>
              <button type="button" class="cui-btn cui-btn--ghost" :disabled="loading || applying" @click="applyIva">
                <i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true" /> {{ applying ? 'Aplicando…' : `Aplicar ${ivaRate}% a todo el catálogo` }}
              </button>
            </div>
          </div>
        </section>

        <!-- Delivery -->
        <section class="cui-section__head delivery cui-panel">
          <i class="fa-solid fa-truck-fast" aria-hidden="true" />
          <div>
            <h2>Delivery con Picker <span class="cui-chip cui-chip--good">Activo</span></h2>
            <p>Picker cotiza el envío, asigna el motorizado y da el seguimiento. Cada sucursal necesita su cuenta de Picker conectada (en Sucursales). Repartidores propios: requiere un perfil de logística, todavía no disponible.</p>
          </div>
        </section>

        <Transition name="save-bar">
          <div v-if="dirty" class="save-bar" role="region" aria-label="Cambios sin guardar">
            <span><i class="fa-solid fa-circle-exclamation" aria-hidden="true" /> Tienes cambios sin guardar</span>
            <div>
              <button type="button" class="cui-btn cui-btn--ghost" :disabled="saving" @click="discard">Descartar</button>
              <button type="button" class="cui-btn cui-btn--primary" :disabled="saving" @click="save"><i class="fa-solid fa-floppy-disk" aria-hidden="true" /> {{ saving ? 'Guardando…' : 'Guardar cambios' }}</button>
            </div>
          </div>
        </Transition>
      </main>
    </AdminLayout>
  </div>
</template>

<style scoped lang="scss">
.settings { max-width: 980px; }
.settings.has-bar { padding-bottom: 7rem; }

.block { overflow: hidden; }

/* Ícono, título y ayuda vienen de .cui-section__head; aquí solo el separador y el chip a la derecha. */
.block__head {
  align-items: flex-start;
  border-bottom: 1px solid var(--admin-line);
  flex-wrap: wrap;
  padding: 1rem;

  > div { flex: 1 1 180px; min-width: 0; }
  p { line-height: 1.4; }
}

.block__body {
  display: flex;
  flex-flow: row wrap;
  gap: 0.85rem;
  padding: 1rem;

  > * { flex: 1 1 100%; }
  /* De a dos por fila (Descuento + Texto, Empieza + Termina); en celular, uno debajo del otro. */
  > .half { flex: 1 1 calc(50% - 0.45rem); min-width: 200px; }
  > .third { flex: 1 1 160px; }
}

.block__note { color: var(--admin-muted); font-size: 0.76rem; line-height: 1.4; margin: 0; }

.block__summary {
  align-items: flex-start;
  background: var(--admin-surface-2);
  border: 1px dashed var(--admin-line-strong);
  border-radius: 12px;
  color: var(--admin-muted);
  display: flex;
  font-size: 0.82rem;
  gap: 0.5rem;
  line-height: 1.5;
  margin: 0;
  padding: 0.7rem 0.85rem;

  i { color: var(--admin-accent); margin-top: 0.2rem; }
  strong { color: var(--admin-text); }
}

.block__apply {
  align-items: center;
  border-top: 1px solid var(--admin-line);
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem;
  justify-content: space-between;
  padding-top: 0.85rem;

  p { color: var(--admin-muted); flex: 1 1 260px; font-size: 0.8rem; margin: 0; }
  strong { color: var(--admin-text); }
  .cui-btn { min-height: 44px; text-align: center; white-space: normal; }
}

.delivery {
  align-items: flex-start;
  padding: 1rem;

  h2 { align-items: center; display: flex; flex-wrap: wrap; gap: 0.45rem; }
  p { font-size: 0.8rem; line-height: 1.5; margin: 0.3rem 0 0; }
}

.cui-switch:disabled { cursor: not-allowed; opacity: 0.55; }

.save-bar {
  align-items: center;
  background: var(--admin-surface);
  border: 1px solid var(--admin-line-strong);
  border-radius: 18px;
  bottom: max(1rem, env(safe-area-inset-bottom, 0px));
  box-shadow: var(--admin-shadow-lg);
  display: flex;
  flex-wrap: wrap;
  gap: 0.6rem 1rem;
  justify-content: space-between;
  left: 50%;
  max-width: calc(100vw - 1.5rem);
  padding: 0.7rem 0.75rem 0.7rem 1rem;
  position: fixed;
  transform: translateX(-50%);
  width: 640px;
  z-index: 60;

  > span { align-items: center; color: var(--admin-text); display: flex; font-size: 0.86rem; font-weight: 700; gap: 0.45rem; }
  > span i { color: var(--admin-warning); }
  > div { display: flex; gap: 0.45rem; margin-left: auto; }
  .cui-btn { min-height: 44px; }
}

.save-bar-enter-active, .save-bar-leave-active { transition: opacity 0.25s ease, transform 0.3s var(--admin-ease, ease); }
.save-bar-enter-from, .save-bar-leave-to { opacity: 0; transform: translate(-50%, 16px); }

@media (prefers-reduced-motion: reduce) { .save-bar-enter-active, .save-bar-leave-active { transition: opacity 0.15s ease; } .save-bar-enter-from, .save-bar-leave-to { transform: translateX(-50%); } }
</style>
