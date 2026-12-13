/**
 * 使用条款（EULA）的版本与摘要。
 * 版本号变化时，已同意过的用户会再次看到同意弹窗。
 */
export const EULA_VERSION = '2026-12-13'

export const EULA_URL = 'https://github.com/dxx114514-stack/studypal/wiki/11-使用条款'

export interface EulaHighlights {
  can: string[]
  cannot: string[]
  liability: string[]
}

export const EULA_HIGHLIGHTS: EulaHighlights = {
  can: [
    '免费用于个人学习、教学与工作，安装到你拥有的任意设备',
    '在遵守 MIT 协议的前提下阅读、修改与分发源代码',
    '导出自己的卡片、导图、批改结果与备份数据'
  ],
  cannot: [
    '用于考试作弊、代考或违反所在学校与考试规则的行为',
    '冒用官方名义发布修改版，或谎称提供官方付费服务',
    '利用本软件生成、传播违法或侵害他人权益的内容'
  ],
  liability: [
    'AI 输出可能出错，学习安排与考试结果由你自行负责',
    '应用不自带 API Key，模型费用由你直接付给服务商',
    '数据只存在本机，卸载或清空后无法恢复，请自行备份'
  ]
}

/** 是否需要弹出同意框：版本为空或与当前版本不一致时需要 */
export function needsEulaConsent(settings: { eulaAcceptedVersion?: string }): boolean {
  return settings.eulaAcceptedVersion !== EULA_VERSION
}
