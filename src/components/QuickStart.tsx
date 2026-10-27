import { useState } from 'react'
import { ArrowRightIcon, CheckIcon, CopyIcon, LinkIcon } from './icons'
import { SERVICES } from '../data/site'
import { normalizeUrl, useCopy } from '../hooks/useCopy'

/**
 * 门户首页的醒目输入框。
 * 现有服务未提供可供本域名跨域调用的公开接口，因此这里不生成短链接：
 * 用户填写长链接 -> 复制到剪贴板 -> 跳转到所选服务，由该服务完成短链生成。
 */
export function QuickStart() {
  const [longUrl, setLongUrl] = useState('')
  const [serviceId, setServiceId] = useState(SERVICES[0].id)
  const [notice, setNotice] = useState('')
  const { copy, state } = useCopy()

  const service = SERVICES.find((s) => s.id === serviceId) ?? SERVICES[0]

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const normalized = normalizeUrl(longUrl)

    if (normalized) {
      const ok = await copy(normalized)
      setNotice(
        ok
          ? `已复制长链接，正在打开 ${service.host}，请在目标服务中粘贴并生成短链。`
          : `复制失败，请手动复制后前往 ${service.host}。`,
      )
    } else {
      setNotice(`正在打开 ${service.host}，可直接在服务内填写长链接。`)
    }

    window.open(service.url, '_blank', 'noopener,noreferrer')
  }

  return (
    <form className="quickstart" onSubmit={handleSubmit} noValidate>
      <div className="quickstart__field">
        <label className="quickstart__label" htmlFor="long-url">
          粘贴你的长链接
        </label>
        <div className="quickstart__input-wrap">
          <span className="quickstart__input-icon" aria-hidden="true">
            <LinkIcon />
          </span>
          <input
            id="long-url"
            className="quickstart__input"
            type="text"
            inputMode="url"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder="example.com/一篇很长的文章"
            value={longUrl}
            onChange={(e) => setLongUrl(e.target.value)}
            aria-describedby="quickstart-hint"
          />
          {longUrl.trim() && (
            <button
              type="button"
              className="icon-button icon-button--compact"
              onClick={() => copy(normalizeUrl(longUrl))}
              aria-label="复制长链接"
            >
              {state === 'copied' ? <CheckIcon /> : <CopyIcon />}
              <span className="icon-button__text">{state === 'copied' ? '已复制' : '复制'}</span>
            </button>
          )}
        </div>
        <p className="quickstart__hint" id="quickstart-hint">
          门户不会保存你填写的网址，也不会生成短链接。点击按钮后会复制该链接并前往所选服务，由服务完成短链生成。
        </p>
      </div>

      <fieldset className="quickstart__picker">
        <legend className="quickstart__label">选择要使用的服务</legend>
        <div className="segmented">
          {SERVICES.map((item) => (
            <label
              key={item.id}
              className={`segmented__item ${serviceId === item.id ? 'is-active' : ''}`}
            >
              <input
                type="radio"
                name="service"
                value={item.id}
                checked={serviceId === item.id}
                onChange={() => setServiceId(item.id)}
              />
              <span>{item.host}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <button type="submit" className="button button--primary button--lg">
        {longUrl.trim() ? `复制并前往 ${service.host}` : `访问 ${service.host}`}
        <ArrowRightIcon />
      </button>

      <p className="quickstart__status" role="status" aria-live="polite">
        {notice}
      </p>
    </form>
  )
}
