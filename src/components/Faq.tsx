import { ChevronIcon } from './icons'

const FAQS = [
  {
    q: 'shr.fs.kg 是什么？',
    a: '它是短链接服务的门户站点，用于品牌展示、服务导航与使用说明。门户本身不提供短链接生成能力。',
  },
  {
    q: '可以直接在这里生成短链接吗？',
    a: '不能。现有服务未提供可供本域名跨域调用并验证过的公开接口，因此门户不会调用任何生成接口，也不会新建一套短码存储。请先复制长链接，再前往对应服务生成。',
  },
  {
    q: '两个服务共用同一套后端吗？',
    a: '未经源码或配置验证，无法确认两者的内部架构关系。门户按“相互独立的服务”对待，仅提供各自的入口。',
  },
  {
    q: '我填写的长链接会被保存吗？',
    a: '不会。门户是纯静态站点，没有后端、数据库或数据上报，输入内容只停留在当前浏览器页面内。',
  },
  {
    q: '短链接数据、统计与过期规则在哪里管理？',
    a: '由各自的服务自行管理。门户不读取、不迁移、不修改这些数据。',
  },
]

export function Faq() {
  return (
    <section className="section" id="faq" aria-labelledby="faq-title">
      <div className="section__head">
        <h2 className="section__title" id="faq-title">
          常见问题
        </h2>
        <p className="section__sub">关于门户能力边界与短链接服务的分工。</p>
      </div>

      <div className="faq">
        {FAQS.map((item) => (
          <details className="faq__item" key={item.q}>
            <summary className="faq__q">
              {item.q}
              <ChevronIcon className="faq__chevron" width={18} height={18} />
            </summary>
            <p className="faq__a">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
