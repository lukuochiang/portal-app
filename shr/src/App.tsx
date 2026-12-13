import { BackToTop } from './components/BackToTop'
import { ThemeToggle } from './components/ThemeToggle'
import { ArrowRightIcon, CheckIcon, CopyIcon, LinkIcon } from './components/icons'
import { useCopy } from './hooks/useCopy'
import { NAV, PRINCIPLES, SITE } from './data/site'

function DomainCard() {
  const { copy, state } = useCopy()

  return (
    <div className="domain-card">
      <div className="domain-card__bar">
        <span className="domain-card__lights" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="domain-card__label">YOUR SHORT ADDRESS</span>
        <span className="domain-card__badge">SHORT & SWEET</span>
      </div>
      <div className="domain-card__body">
        <span className="domain-card__icon" aria-hidden="true">
          <LinkIcon width={24} height={24} />
        </span>
        <strong className="domain-card__value">{SITE.domain}</strong>
        <button
          type="button"
          className="domain-card__copy"
          onClick={() => copy(SITE.domain)}
          aria-label="复制域名 shr.fs.kg"
        >
          {state === 'copied' ? <CheckIcon width={18} height={18} /> : <CopyIcon width={18} height={18} />}
          <span>{state === 'copied' ? '已复制' : '复制'}</span>
        </button>
      </div>
      <p className="domain-card__status" role="status" aria-live="polite">
        {state === 'copied'
          ? '域名已复制到剪贴板'
          : state === 'error'
            ? '复制失败，请手动复制'
            : '短小、好记、属于你'}
      </p>
    </div>
  )
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        跳到主要内容
      </a>

      <header className="site-header">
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
          <div className="hero__glow" aria-hidden="true" />
          <div className="hero__grid" aria-hidden="true" />
          <div className="container hero__inner">
            <p className="hero__eyebrow">
              <span className="hero__eyebrow-dot" aria-hidden="true" />
              {SITE.eyebrow}
            </p>
            <h1 className="hero__title" id="hero-title">
              小链接<span className="hero__dot">·</span>大世界
            </h1>
            <p className="hero__lead">{SITE.intro}</p>
            <div className="hero__actions">
              <a className="button button--primary" href="#about">
                了解我们 <ArrowRightIcon />
              </a>
              <a className="button button--ghost" href="#idea">
                我们的理念
              </a>
            </div>
            <DomainCard />
          </div>
          <a className="hero__scroll" href="#about" aria-label="向下查看关于我们">
            <span>SCROLL</span>
            <span className="hero__scroll-line" aria-hidden="true" />
          </a>
        </section>

        <section className="section about" id="about" aria-labelledby="about-title">
          <div className="container">
            <div className="section__head">
              <span className="section__kicker">01 — ABOUT</span>
              <h2 className="section__title" id="about-title">
                一个关于「短」的域名
              </h2>
            </div>
            <div className="about__grid">
              <div className="about__copy">
                <p className="about__lead">互联网很长，长到我们常常忘了自己要去哪里。</p>
                <p>
                  <strong>{SITE.domain}</strong>{' '}
                  相信简洁的力量。一个好地址应该像一枚印章——短小、清晰、一眼就能记住。少几个字符，少一点犹豫，也让分享变得轻盈。
                </p>
                <p>
                  这是我们保留下来的品牌域名。它记录着我们对「短」的理解：不是更少的功能，而是更少的多余。
                </p>
              </div>
              <div className="about__visual">
                <div className="contrast" aria-hidden="true">
                  <div className="contrast__row contrast__row--long">
                    <span className="contrast__tag">LONG</span>
                    <span className="contrast__text">
                      https://example.com/articles/2026/a-really-long-title
                    </span>
                  </div>
                  <div className="contrast__arrow">
                    <span>shorten</span>
                    <ArrowRightIcon />
                  </div>
                  <div className="contrast__row contrast__row--short">
                    <span className="contrast__tag">SHORT</span>
                    <span className="contrast__text">{SITE.domain}</span>
                  </div>
                </div>
                <p className="about__note">概念示意 · 展示「短」的价值</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section ideas" id="idea" aria-labelledby="idea-title">
          <div className="container">
            <div className="section__head">
              <span className="section__kicker">02 — PHILOSOPHY</span>
              <h2 className="section__title" id="idea-title">
                我们相信的三件事
              </h2>
              <p className="section__sub">关于简洁、速度与可靠，我们的答案很简单。</p>
            </div>
            <div className="principles">
              {PRINCIPLES.map((item) => (
                <article className="principle" key={item.no}>
                  <span className="principle__no" aria-hidden="true">
                    {item.no}
                  </span>
                  <h3 className="principle__title">{item.title}</h3>
                  <p className="principle__body">{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="ending" id="end" aria-labelledby="end-title">
          <div className="ending__glow" aria-hidden="true" />
          <div className="container ending__inner">
            <p className="ending__eyebrow">SHORT LINKS · BIG WORLD</p>
            <h2 className="ending__title" id="end-title">让链接变短，让世界变大。</h2>
            <p className="ending__text">简单，是我们能给出的最好答案。</p>
          </div>
        </section>
      </main>

      <footer className="footer">
        <div className="container footer__inner">
          <div className="footer__brand">
            <span className="footer__mark" aria-hidden="true">
              <LinkIcon width={18} height={18} />
            </span>
            <strong>{SITE.brand}</strong>
            <em>{SITE.tagline}</em>
          </div>
          <p className="footer__note">本站为静态品牌站点，不生成、不存储、不追踪任何链接数据。</p>
          <p className="footer__copy">© 2026 {SITE.domain}</p>
        </div>
      </footer>

      <BackToTop />
    </>
  )
}
