const STEPS = [
  {
    title: '选择服务入口',
    body: '在首页输入框下方选择 shr.fs.kg/slink 或 shr.fs.kg/sr，也可以直接点击上方的服务卡片进入。',
  },
  {
    title: '在目标服务生成',
    body: '把长链接粘贴到目标服务的输入框中，由该服务生成短码。门户不参与生成，也不保存任何网址。',
  },
  {
    title: '分享短链接',
    body: '复制服务返回的短链接并分享。后续统计、有效期与跳转规则均由对应服务负责。',
  },
]

export function HowItWorks() {
  return (
    <section className="section" id="guide" aria-labelledby="guide-title">
      <div className="section__head">
        <h2 className="section__title" id="guide-title">
          使用说明
        </h2>
        <p className="section__sub">三步完成：选入口 → 生成 → 分享。</p>
      </div>

      <ol className="steps">
        {STEPS.map((step, index) => (
          <li className="steps__item" key={step.title}>
            <span className="steps__index" aria-hidden="true">
              {index + 1}
            </span>
            <div>
              <h3 className="steps__title">{step.title}</h3>
              <p className="steps__body">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
