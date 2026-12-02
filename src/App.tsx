import { Faq } from './components/Faq'
import { HowItWorks } from './components/HowItWorks'
import { QuickStart } from './components/QuickStart'
import { ServiceSection } from './components/ServiceSection'
import { ThemeToggle } from './components/ThemeToggle'
import { LinkIcon } from './components/icons'
import { SITE } from './data/site'

const NAV = [
  { href: '#services', label: '服务入口' },
  { href: '#guide', label: '使用说明' },
  { href: '#faq', label: '常见问题' },
]

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>

      <header className="header">
        <div className="container header__inner">
          <a className="brand" href="/" aria-label={`${SITE.brand} 首页`}>
            <span className="brand__mark" aria-hidden="true">
              <LinkIcon width={20} height={20} />
            </span>
            <span className="brand__text">
              <strong>{SITE.brand}</strong>
              <em>{SITE.tagline}</em>
            </span>
          </a>

          <nav className="nav" aria-label="主导航">
            {NAV.map((item) => (
              <a key={item.href} href={item.href}>
                {item.label}
              </a>
            ))}
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="container hero__inner">
            <p className="hero__eyebrow">短链接服务门户</p>
            <h1 className="hero__title" id="hero-title">
              小链接 · 大世界
            </h1>
            <p className="hero__lead">{SITE.intro}</p>
            <QuickStart />
          </div>
        </section>

        <div className="container">
          <ServiceSection />
          <HowItWorks />
          <Faq />
        </div>
      </main>

      <footer className="footer">
        <div className="container footer__inner">
          <p className="footer__brand">
            {SITE.brand} · {SITE.tagline}
          </p>
          <p className="footer__note">
            本站为静态门户，仅承担品牌展示、服务导航与使用说明；短链接的生成、存储、跳转与统计均由
            shr.fs.kg/slink 与 shr.fs.kg/sr 各自承担。
          </p>
        </div>
      </footer>
    </>
  )
}
