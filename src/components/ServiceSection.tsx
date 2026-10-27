import { useState } from 'react'
import { ArrowRightIcon, CheckIcon, CopyIcon, GlobeIcon, LockIcon, ShieldIcon } from './icons'
import { SERVICES, type ShortlinkService } from '../data/site'
import { useCopy } from '../hooks/useCopy'

function ServiceCard({ service }: { service: ShortlinkService }) {
  const { copy, state } = useCopy()
  const protected_ = service.access === 'protected'
  const AccessIcon = protected_ ? LockIcon : GlobeIcon

  return (
    <article className="card service-card">
      <header className="service-card__head">
        <div>
          <h3 className="service-card__title">{service.host}</h3>
          <p className="service-card__summary">{service.summary}</p>
        </div>
        <span className={`badge ${protected_ ? 'badge--warn' : 'badge--ok'}`}>
          <AccessIcon width={14} height={14} />
          {service.accessLabel}
        </span>
      </header>

      <ul className="service-card__list">
        {service.features.map((feature) => (
          <li key={feature}>
            <ShieldIcon width={14} height={14} />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <p className="service-card__checked">{service.checked}</p>

      <footer className="service-card__actions">
        <a
          className="button button--primary"
          href={service.url}
          target="_blank"
          rel="noopener noreferrer"
        >
          访问 {service.host}
          <ArrowRightIcon />
        </a>
        <button
          type="button"
          className="button button--ghost"
          onClick={() => copy(service.host)}
          aria-label={`复制域名 ${service.host}`}
        >
          {state === 'copied' ? <CheckIcon /> : <CopyIcon />}
          {state === 'copied' ? '已复制域名' : '复制域名'}
        </button>
      </footer>
    </article>
  )
}

export function ServiceSection() {
  const [tab, setTab] = useState<'entry' | 'status'>('entry')

  return (
    <section className="section" id="services" aria-labelledby="services-title">
      <div className="section__head">
        <h2 className="section__title" id="services-title">
          服务入口
        </h2>
        <p className="section__sub">
          两个短链接服务各自独立运行与维护。门户只提供入口，不介入其生成、存储与跳转逻辑。
        </p>
      </div>

      <div className="service-grid">
        {SERVICES.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>

      <div className="callout">
        <div className="callout__tabs" role="tablist" aria-label="服务状态说明">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'entry'}
            className={`callout__tab ${tab === 'entry' ? 'is-active' : ''}`}
            onClick={() => setTab('entry')}
          >
            状态说明
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'status'}
            className={`callout__tab ${tab === 'status' ? 'is-active' : ''}`}
            onClick={() => setTab('status')}
          >
            监控口径
          </button>
        </div>
        {tab === 'entry' ? (
          <p className="callout__body">
            上表中的“访问方式”与“核对结论”均为人工核对结果，用于说明该如何访问，不代表实时可用性。
            若入口无法打开，请直接访问对应域名确认。
          </p>
        ) : (
          <p className="callout__body">
            本门户没有接入任何监控或探活系统，页面不展示实时在线率、响应时间或可用性指标。
            如需监控，请在各自服务侧配置。
          </p>
        )}
      </div>
    </section>
  )
}
