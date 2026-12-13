import type { StudyStage } from '../types/curriculum'
import { basePersona } from './base'
import type { BuiltPrompt } from './qa'

export interface HomeworkPromptOptions {
  stage: StudyStage
  subject: string
  /** 标准答案文本，可为空（此时由图片提供） */
  standardAnswer: string
  /** 学生作答文本，可为空（此时由图片提供） */
  studentAnswer?: string
  /** 标准答案是否以图片形式提供 */
  hasStandardImage?: boolean
  /** 学生卷是否以图片形式提供 */
  hasStudentImage?: boolean
  /** 当前是第几份（从 1 开始） */
  index: number
  /** 本批总份数 */
  total: number
  /** 可选的满分或分值说明 */
  maxScore?: string
}

const GRADING_RULES = [
  '你是经验丰富的阅卷老师，负责按标准答案逐份批改学生作业。',
  '评分原则：',
  '- 以标准答案为准，同时接受等价表述与合理的其他解法，学生用另一种正确方法作答不得扣分；',
  '- 若题目本身存在多解，只在学生答案确实错误时判错；',
  '- 标准答案未标注分值时，按要点等权计分。',
  '严格按照以下结构输出：',
  '### 批改结论',
  '第一行写「得分：X / Y」，若无可判定满分则写「得分：X / N（要点）」。',
  '第二行写判定，只能是以下之一：完全正确 / 部分正确 / 错误。',
  '### 逐项对照',
  '用 Markdown 表格逐条对照，列为：序号 | 标准答案要点 | 学生作答 | 判定 | 说明。',
  '判定只能填 正确 / 部分正确 / 错误 / 未作答。',
  '### 错因分析',
  '指出错误属于概念理解、计算、单位与符号、表达不完整还是漏答，并引用学生原句或原式。',
  '### 改进建议',
  '给出 1-3 条具体可执行的改进建议，不要空泛鼓励。',
  '严禁虚构学生未写的内容；学生留空必须明确写「未作答」。'
].join('\n')

export function buildHomeworkPrompt(options: HomeworkPromptOptions): BuiltPrompt {
  const system = [
    basePersona({ stage: options.stage, subject: options.subject }),
    '',
    GRADING_RULES
  ].join('\n')

  const standardParts = [
    options.hasStandardImage ? '标准答案见上传的第 1 张图片，请先完整识别其中的文字、公式与图形。' : '',
    options.standardAnswer.trim() ? options.standardAnswer.trim() : ''
  ].filter(Boolean)

  const studentParts = [
    options.hasStudentImage ? '学生作答见上传的最后 1 张图片，请先识别再批改。' : '',
    options.studentAnswer?.trim() ?? ''
  ].filter(Boolean)

  const user = [
    `本批共 ${options.total} 份，这是第 ${options.index} 份。`,
    options.maxScore?.trim() ? `分值说明：${options.maxScore.trim()}` : '',
    '标准答案：',
    standardParts.join('\n\n') || '（未提供，请根据题目本身判断）',
    '学生作答：',
    studentParts.join('\n\n') || '（学生未作答）'
  ]
    .filter(Boolean)
    .join('\n\n')

  return { system, user }
}
