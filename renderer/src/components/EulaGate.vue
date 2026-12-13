<script setup lang="ts">
import { computed, ref } from 'vue'
import { EULA_HIGHLIGHTS, EULA_URL, EULA_VERSION, needsEulaConsent } from '@core/legal/eula'
import { getPlatform } from '../services/platform'
import { useSettingsStore } from '../stores/settings'

const settingsStore = useSettingsStore()
const agreed = ref(false)
const saving = ref(false)

const visible = computed(() => settingsStore.loaded && needsEulaConsent(settingsStore.settings))

async function accept(): Promise<void> {
  if (!agreed.value || saving.value) return
  saving.value = true
  try {
    await settingsStore.update({
      eulaAcceptedVersion: EULA_VERSION,
      eulaAcceptedAt: new Date().toISOString()
    })
  } finally {
    saving.value = false
  }
}

async function openFullText(): Promise<void> {
  const platform = await getPlatform()
  await platform.openExternal(EULA_URL)
}
</script>

<template>
  <div v-if="visible" class="overlay" role="dialog" aria-modal="true" aria-labelledby="eula-title">
    <section class="dialog">
      <header class="head">
        <div>
          <p class="eyebrow">使用条款 · v{{ EULA_VERSION }}</p>
          <h2 id="eula-title">开始使用前请阅读并同意</h2>
        </div>
      </header>

      <p class="lead">
        dxx's StudyPal 是免费、开源、本地优先的学习工具。为明确双方责任，请确认以下要点；完整条款见文末链接。
      </p>

      <div class="grid">
        <div class="block ok">
          <h3>你可以</h3>
          <ul>
            <li v-for="item in EULA_HIGHLIGHTS.can" :key="item">{{ item }}</li>
          </ul>
        </div>
        <div class="block warn">
          <h3>你不可以</h3>
          <ul>
            <li v-for="item in EULA_HIGHLIGHTS.cannot" :key="item">{{ item }}</li>
          </ul>
        </div>
        <div class="block note">
          <h3>责任界限</h3>
          <ul>
            <li v-for="item in EULA_HIGHLIGHTS.liability" :key="item">{{ item }}</li>
          </ul>
        </div>
      </div>

      <button class="link" type="button" @click="openFullText">在浏览器中查看完整条款 ↗</button>

      <label class="check">
        <input v-model="agreed" type="checkbox" />
        <span>我已阅读并同意使用条款，理解 AI 输出可能出错，并对自己的学习与数据备份负责。</span>
      </label>

      <div class="actions">
        <button class="btn primary" type="button" :disabled="!agreed || saving" @click="accept">
          {{ saving ? '保存中…' : '同意并继续' }}
        </button>
        <span class="tip">未同意前无法使用任何功能；如不同意，请关闭并卸载本应用。</span>
      </div>
    </section>
  </div>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 20px;
  background: color-mix(in srgb, var(--bg) 72%, transparent);
  backdrop-filter: blur(8px);
}

.dialog {
  width: min(760px, 100%);
  max-height: 88vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 22px 24px;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: var(--shadow);
}

.head h2 {
  margin: 2px 0 0;
  font-size: 20px;
}

.eyebrow {
  margin: 0;
  font-size: 11.5px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--muted);
}

.lead {
  margin: 0;
  font-size: 14px;
  color: var(--muted);
  line-height: 1.6;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px;
}

.block {
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  background: var(--surface-2);
}

.block h3 {
  margin: 0 0 6px;
  font-size: 13.5px;
}

.block.ok h3 {
  color: var(--ok);
}

.block.warn h3 {
  color: var(--warn);
}

.block ul {
  margin: 0;
  padding-left: 18px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12.8px;
  line-height: 1.55;
  color: var(--muted);
}

.link {
  align-self: flex-start;
  border: none;
  background: none;
  padding: 0;
  font-size: 13px;
  color: var(--brand);
  cursor: pointer;
}

.check {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--brand-weak);
  font-size: 13.2px;
  line-height: 1.55;
  cursor: pointer;
}

.check input {
  margin-top: 3px;
  width: 16px;
  height: 16px;
  flex: none;
  accent-color: var(--brand);
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.tip {
  font-size: 12px;
  color: var(--muted);
  line-height: 1.5;
}
</style>
