<script setup lang="ts">
import { computed, ref } from 'vue'
import { buildHomeworkPrompt } from '@core/prompts/homework'
import type { ImageInput } from '@core/types/chat'
import { stripThinking } from '@core/utils/thinking'
import { runFeature } from '../services/aiRuntime'
import { getPlatform } from '../services/platform'
import { useSettingsStore } from '../stores/settings'
import MarkdownView from '../components/MarkdownView.vue'
import ImagePicker from '../components/ImagePicker.vue'

type SheetStatus = 'pending' | 'running' | 'done' | 'error'

interface Sheet {
  index: number
  label: string
  image: ImageInput | null
  text: string
  status: SheetStatus
  output: string
  error: string
}

const settingsStore = useSettingsStore()

const standardText = ref('')
const standardImage = ref<ImageInput | null>(null)
const maxScore = ref('')
const totalInput = ref(5)

const started = ref(false)
const sheets = ref<Sheet[]>([])
const currentIndex = ref(0)
const draftImage = ref<ImageInput | null>(null)
const draftText = ref('')
const draftLabel = ref('')
const running = ref(false)
const exported = ref(false)
const copied = ref(false)

let controller: AbortController | null = null

const total = computed(() => sheets.value.length)
const finishedCount = computed(() => sheets.value.filter((item) => item.status === 'done').length)
const currentSheet = computed<Sheet | undefined>(() => sheets.value[currentIndex.value])
const allDone = computed(() => total.value > 0 && sheets.value.every((item) => item.status === 'done' || item.status === 'error'))
const displayIndex = computed(() => Math.min(currentIndex.value + 1, total.value))

const canStart = computed(
  () => totalInput.value >= 1 && (standardText.value.trim().length > 0 || !!standardImage.value)
)

const canGrade = computed(() => !!draftImage.value || draftText.value.trim().length > 0)

function safeCount(value: number): number {
  const n = Math.round(Number(value) || 0)
  return Math.min(50, Math.max(1, n))
}

function start(): void {
  if (!canStart.value) return
  totalInput.value = safeCount(totalInput.value)
  sheets.value = Array.from({ length: totalInput.value }, (_, i) => ({
    index: i + 1,
    label: '',
    image: null,
    text: '',
    status: 'pending' as SheetStatus,
    output: '',
    error: ''
  }))
  currentIndex.value = 0
  draftImage.value = null
  draftText.value = ''
  draftLabel.value = ''
  started.value = true
}

function reset(): void {
  abort()
  started.value = false
  sheets.value = []
  currentIndex.value = 0
  draftImage.value = null
  draftText.value = ''
  exported.value = false
}

function describeError(error: unknown): string {
  if (error && typeof error === 'object' && 'message' in error) {
    const err = error as { title?: string; message?: string; hint?: string }
    return [err.title, err.message, err.hint].filter(Boolean).join(' · ')
  }
  return error instanceof Error ? error.message : '批改失败'
}

function scoreLine(text: string): string {
  const matched = text.match(/得分[:：]\s*([^\n]+)/)
  if (matched) return `得分 ${matched[1].trim()}`
  const en = text.match(/Score[:：]\s*([^\n]+)/i)
  return en ? `Score ${en[1].trim()}` : ''
}

async function gradeCurrent(): Promise<void> {
  const sheet = currentSheet.value
  if (!sheet || !canGrade.value || running.value || allDone.value) return

  sheet.image = draftImage.value
  sheet.text = draftText.value.trim()
  sheet.label = draftLabel.value.trim()
  sheet.status = 'running'
  sheet.output = ''
  sheet.error = ''
  running.value = true

  const images: ImageInput[] = []
  if (standardImage.value) images.push(standardImage.value)
  if (sheet.image) images.push(sheet.image)

  const prompt = buildHomeworkPrompt({
    stage: settingsStore.settings.stage,
    subject: settingsStore.settings.subject,
    standardAnswer: standardText.value,
    studentAnswer: sheet.text,
    hasStandardImage: !!standardImage.value,
    hasStudentImage: !!sheet.image,
    index: sheet.index,
    total: total.value,
    maxScore: maxScore.value
  })

  controller = new AbortController()
  try {
    await runFeature('homework', {
      systemPrompt: prompt.system,
      messages: [{ role: 'user', content: prompt.user }],
      imageBytes: images.length ? images : undefined,
      signal: controller.signal,
      onDelta: (delta) => {
        sheet.output += delta
      }
    })
    sheet.status = 'done'
    draftImage.value = null
    draftText.value = ''
    draftLabel.value = ''
    if (currentIndex.value < total.value - 1) currentIndex.value += 1
  } catch (error) {
    if (controller.signal.aborted) {
      sheet.status = 'error'
      sheet.error = '已停止批改'
    } else {
      sheet.status = 'error'
      sheet.error = describeError(error)
    }
  } finally {
    running.value = false
    controller = null
  }
}

function abort(): void {
  controller?.abort()
}

function regenerate(sheet: Sheet): void {
  if (running.value) return
  currentIndex.value = sheet.index - 1
  draftImage.value = sheet.image
  draftText.value = sheet.text
  draftLabel.value = sheet.label
  sheet.status = 'pending'
  sheet.output = ''
  sheet.error = ''
}

function buildSummary(): string {
  const now = new Date()
  const lines = [
    '# 作业批改汇总',
    '',
    `- 生成时间：${now.toLocaleString()}`,
    `- 学科：${settingsStore.settings.subject}`,
    `- 份数：${total.value}`,
    ''
  ]
  sheets.value.forEach((sheet) => {
    lines.push(`## 第 ${sheet.index} 份${sheet.label ? ` · ${sheet.label}` : ''}`, '')
    if (sheet.status === 'done') {
      lines.push(sheet.output.trim())
    } else {
      lines.push(`（未完成：${sheet.error || '尚未批改'}）`)
    }
    lines.push('')
  })
  return lines.join('\n')
}

async function exportSummary(): Promise<void> {
  const platform = await getPlatform()
  const stamp = new Date().toISOString().slice(0, 10)
  await platform.saveFile({
    defaultName: `homework-grading-${stamp}.md`,
    text: buildSummary(),
    mimeType: 'text/markdown',
    filters: [{ name: 'Markdown', extensions: ['md'] }]
  })
  exported.value = true
  window.setTimeout(() => {
    exported.value = false
  }, 1500)
}

async function copySummary(): Promise<void> {
  await navigator.clipboard.writeText(stripThinking(buildSummary()))
  copied.value = true
  window.setTimeout(() => {
    copied.value = false
  }, 1500)
}
</script>

<template>
  <div class="layout">
    <section class="card panel">
      <div class="section-title">
        <h2>标准答案</h2>
        <span class="hint">{{ started ? '已锁定' : '先录入标准答案' }}</span>
      </div>

      <div class="field">
        <label>答案文本（可粘贴，也可拍照）</label>
        <textarea
          v-model="standardText"
          rows="8"
          :disabled="started"
          placeholder="粘贴标准答案、评分要点或参考解析；纯图片题可直接拍照。"
        />
        <ImagePicker v-if="!started" v-model="standardImage" />
        <span v-else class="hint">{{ standardImage ? '标准答案：图片已录入' : '' }}</span>
      </div>

      <div class="field">
        <label for="max-score">分值说明（可选）</label>
        <input id="max-score" v-model="maxScore" type="text" :disabled="started" placeholder="例如：每题 10 分，共 5 题" />
      </div>

      <div class="field">
        <label for="sheet-count">学生卷份数</label>
        <input id="sheet-count" v-model.number="totalInput" type="number" min="1" max="50" :disabled="started" />
      </div>

      <div class="row">
        <button v-if="!started" class="btn primary" type="button" :disabled="!canStart" @click="start">
          开始逐份批改
        </button>
        <template v-else>
          <button class="btn sm ghost" type="button" @click="reset">重新开始</button>
          <button class="btn sm" type="button" :disabled="!finishedCount" @click="exportSummary">
            {{ exported ? '已导出' : '导出汇总 .md' }}
          </button>
        </template>
      </div>

      <template v-if="started">
        <hr class="divider" />

        <div class="section-title">
          <h3>录入第 {{ displayIndex }} / {{ total }} 份</h3>
          <span class="hint">已批改 {{ finishedCount }} / {{ total }}</span>
        </div>

        <div class="field">
          <label for="sheet-label">学生姓名 / 学号（可选）</label>
          <input id="sheet-label" v-model="draftLabel" type="text" :disabled="running" placeholder="例如：张三 / 20240101" />
        </div>

        <div class="field">
          <label>学生卷</label>
          <ImagePicker v-model="draftImage" />
          <textarea v-model="draftText" rows="4" :disabled="running" placeholder="可补充手写不便识别的内容，或直接粘贴作答文字（可留空，仅拍照）。" />
        </div>

        <div class="row">
          <button class="btn primary" type="button" :disabled="!canGrade || running || allDone" @click="gradeCurrent">
            <span v-if="running" class="spinner" />
            {{ running ? '批改中…' : '批改这一份' }}
          </button>
          <button v-if="running" class="btn" type="button" @click="abort">停止</button>
        </div>

        <p class="hint">
          录一份批一份：批改完成后自动切到下一份，不需要等全部录完。
          <template v-if="allDone">本批已全部完成，可导出汇总。</template>
        </p>
      </template>
    </section>

    <section class="card panel results">
      <div class="section-title">
        <h2>批改结果</h2>
        <span class="hint">{{ finishedCount }} / {{ total || totalInput }} 份</span>
      </div>

      <div v-if="!started" class="empty">设置好答案与份数后，右侧会按份显示批改结果。</div>

      <div v-else class="sheet-list">
        <article v-for="sheet in sheets" :key="sheet.index" class="sheet" :class="sheet.status">
          <header class="sheet-head">
            <strong>第 {{ sheet.index }} 份</strong>
            <span v-if="sheet.label" class="hint">{{ sheet.label }}</span>
            <span class="status" :class="sheet.status">
              <template v-if="sheet.status === 'pending'">待录入</template>
              <template v-else-if="sheet.status === 'running'">批改中</template>
              <template v-else-if="sheet.status === 'done'">{{ scoreLine(sheet.output) || '已完成' }}</template>
              <template v-else>失败</template>
            </span>
            <button
              v-if="sheet.status === 'done'"
              class="btn sm ghost"
              type="button"
              :disabled="running"
              @click="regenerate(sheet)"
            >
              重批
            </button>
          </header>

          <p v-if="sheet.status === 'error'" class="error-box">
            <strong>批改失败</strong><br />
            {{ sheet.error }}
          </p>

          <div v-if="sheet.output" class="sheet-body">
            <MarkdownView :text="sheet.output" />
          </div>
          <p v-else-if="sheet.status === 'pending'" class="hint">等待录入</p>
          <p v-else-if="sheet.status === 'running' && !sheet.output" class="hint">正在识别并批改…</p>
        </article>
      </div>

      <div v-if="started && finishedCount" class="row">
        <button class="btn sm" type="button" @click="exportSummary">
          {{ exported ? '已导出' : '导出汇总 .md' }}
        </button>
        <button class="btn sm ghost" type="button" @click="copySummary">
          {{ copied ? '已复制' : '复制汇总' }}
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: minmax(0, 420px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

.panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.divider {
  border: none;
  border-top: 1px solid var(--border);
  width: 100%;
}

.results {
  max-height: 82vh;
}

.sheet-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  overflow-y: auto;
  max-height: 66vh;
  padding-right: 4px;
}

.sheet {
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--surface-2);
}

.sheet.done {
  border-color: color-mix(in srgb, var(--brand) 40%, var(--border));
}

.sheet.error {
  border-color: var(--danger);
}

.sheet-head {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.sheet-head .status {
  margin-left: auto;
  font-size: 13px;
  color: var(--muted);
}

.sheet-head .status.done {
  color: var(--brand);
  font-weight: 600;
}

.sheet-head .status.error {
  color: var(--danger);
}

.sheet-body {
  margin-top: 10px;
  max-height: 320px;
  overflow-y: auto;
  font-size: 14px;
}

@media (max-width: 1180px) {
  .layout {
    grid-template-columns: 1fr;
  }

  .sheet-list {
    max-height: none;
  }
}
</style>
