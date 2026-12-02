export type ServiceAccess = 'public' | 'protected'

export interface ShortlinkService {
  id: string
  /** 展示用的域名（不含协议） */
  host: string
  /** 入口地址 */
  url: string
  /** 一句话定位，均来自可核验的公开信息 */
  summary: string
  /** 访问方式 */
  access: ServiceAccess
  /** 访问方式说明 */
  accessLabel: string
  /** 最近一次人工核对的结论（非实时监控） */
  checked: string
  features: string[]
}

export const SERVICES: ShortlinkService[] = [
  {
    id: 'lukc-us-ci',
    host: 'shr.fs.kg/slink',
    url: 'https://shr.fs.kg/slink',
    summary: '面向公开访问的短链接服务，打开即可使用。',
    access: 'public',
    accessLabel: '公开访问',
    checked: '2026-10-26 人工核对：首页可正常访问，为前端单页应用。',
    features: ['无需登录即可打开首页', '短码长度为 6 位', '服务自带 API 能力（由其自身站点提供）'],
  },
  {
    id: 'lukc-cc-cd',
    host: 'shr.fs.kg/sr',
    url: 'https://shr.fs.kg/sr',
    summary: '受访问控制保护的短链接服务，需通过授权后使用。',
    access: 'protected',
    accessLabel: '需授权访问',
    checked: '2026-10-26 人工核对：未授权访问会被跳转到 Cloudflare Access 登录页。',
    features: ['启用了 Cloudflare Zero Trust 访问校验', '需持有授权身份', '具体功能以服务内部为准'],
  },
]

export const SITE = {
  domain: 'shr.fs.kg',
  origin: 'https://shr.fs.kg/',
  brand: 'shr.fs.kg',
  tagline: '小链接 · 大世界',
  intro:
    'shr.fs.kg 是短链接服务的门户站点。这里不生成短链接、不保存任何网址数据，只负责品牌展示、使用说明与现有短链接服务的入口导航。',
}
