import { describe, expect, it } from 'vitest'
import { EULA_HIGHLIGHTS, EULA_URL, EULA_VERSION, needsEulaConsent } from '../../core/legal/eula'

describe('needsEulaConsent', () => {
  it('未同意时需要弹窗', () => {
    expect(needsEulaConsent({})).toBe(true)
    expect(needsEulaConsent({ eulaAcceptedVersion: '' })).toBe(true)
  })

  it('同意当前版本后不再弹窗', () => {
    expect(needsEulaConsent({ eulaAcceptedVersion: EULA_VERSION })).toBe(false)
  })

  it('条款版本变更后需要重新同意', () => {
    expect(needsEulaConsent({ eulaAcceptedVersion: '2020-01-01' })).toBe(true)
  })
})

describe('EULA 常量', () => {
  it('版本号非空且形如日期', () => {
    expect(EULA_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it('完整条款链接指向 Wiki', () => {
    expect(EULA_URL.startsWith('https://')).toBe(true)
    expect(EULA_URL).toContain('11-使用条款')
  })

  it('摘要三组均非空', () => {
    expect(EULA_HIGHLIGHTS.can.length).toBeGreaterThan(0)
    expect(EULA_HIGHLIGHTS.cannot.length).toBeGreaterThan(0)
    expect(EULA_HIGHLIGHTS.liability.length).toBeGreaterThan(0)
  })
})
