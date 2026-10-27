import { MoonIcon, MonitorIcon, SunIcon } from './icons'
import { useTheme } from '../hooks/useTheme'

const LABEL: Record<string, string> = {
  light: '浅色',
  dark: '深色',
  system: '跟随系统',
}

export function ThemeToggle() {
  const { theme, cycle } = useTheme()
  const Icon = theme === 'light' ? SunIcon : theme === 'dark' ? MoonIcon : MonitorIcon

  return (
    <button
      type="button"
      className="icon-button"
      onClick={cycle}
      aria-label={`当前主题：${LABEL[theme]}，点击切换`}
      title={`主题：${LABEL[theme]}`}
    >
      <Icon width={18} height={18} />
      <span className="icon-button__text">{LABEL[theme]}</span>
    </button>
  )
}
