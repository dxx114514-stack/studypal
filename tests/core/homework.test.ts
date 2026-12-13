import { describe, expect, it } from 'vitest'
import { buildHomeworkPrompt } from '../../core/prompts/homework'
import { buildWritingPrompt } from '../../core/prompts/writing'

const baseOptions = {
  stage: 'junior' as const,
  subject: 'math',
  standardAnswer: 'x = 2',
  studentAnswer: 'x = 3',
  index: 2,
  total: 10
}

describe('buildHomeworkPrompt', () => {
  it('包含份号、总数与标准答案', () => {
    const { user } = buildHomeworkPrompt(baseOptions)
    expect(user).toContain('本批共 10 份，这是第 2 份')
    expect(user).toContain('x = 2')
    expect(user).toContain('x = 3')
  })

  it('要求结构化输出与得分行', () => {
    const { system } = buildHomeworkPrompt(baseOptions)
    expect(system).toContain('### 批改结论')
    expect(system).toContain('得分：X / Y')
    expect(system).toContain('### 逐项对照')
    expect(system).toContain('未作答')
  })

  it('图片模式下提示先识别标准答案与学生卷', () => {
    const { user } = buildHomeworkPrompt({
      ...baseOptions,
      standardAnswer: '',
      studentAnswer: '',
      hasStandardImage: true,
      hasStudentImage: true
    })
    expect(user).toContain('第 1 张图片')
    expect(user).toContain('最后 1 张图片')
    expect(user).not.toContain('x = 2')
  })

  it('学生未作答时给出明确标记', () => {
    const { user } = buildHomeworkPrompt({ ...baseOptions, studentAnswer: '' })
    expect(user).toContain('（学生未作答）')
  })

  it('透传分值说明', () => {
    const { user } = buildHomeworkPrompt({ ...baseOptions, maxScore: '每题 10 分，共 5 题' })
    expect(user).toContain('每题 10 分，共 5 题')
  })
})

describe('buildWritingPrompt 拍照批改', () => {
  it('有图片时要求先识别、不编造内容', () => {
    const { user } = buildWritingPrompt({
      language: 'zh',
      stage: 'senior',
      subject: 'chinese',
      topic: '以“成长”为题',
      essay: '',
      hasImage: true
    })
    expect(user).toContain('请先逐字识别图片里的作文')
    expect(user).toContain('不要编造')
    expect(user).not.toContain('（未提供）')
  })

  it('无正文且无图片时标记未提供', () => {
    const { user } = buildWritingPrompt({
      language: 'en',
      stage: 'senior',
      subject: 'english',
      topic: '',
      essay: ''
    })
    expect(user).toContain('（未提供）')
  })
})
