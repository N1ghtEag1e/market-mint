const LINKS = [
  { icon: '❓', label: 'О магазине', id: 'about' },
  { icon: '💬', label: 'Контакты', id: 'contacts' },
  { icon: 'FAQ', label: 'FAQ', id: 'faq' },
  { icon: '🗓', label: 'Профиль / Важные даты', id: 'profile' },
]

const THEMES = [
  { id: 'mint', label: 'Уникальная' },
  { id: 'light', label: 'Светлая' },
  { id: 'dark', label: 'Тёмная' },
]

export default function Drawer({ open, onClose, onNavigate, isAdmin = false, user = null, theme = 'mint', onTheme }) {
  const handleNavigate = (id) => {
    onNavigate?.(id)
  }

  const links = isAdmin
    ? [...LINKS, { icon: '🛠', label: 'Управление магазинов', id: 'admin' }]
    : LINKS
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ')

  return (
    <>
      {open && (
        <div className="fixed inset-0 app-overlay z-50" onClick={onClose} aria-hidden="true" />
      )}
      <aside
        className={`fixed left-0 top-0 h-full w-72 max-w-[80vw] app-surface z-50
          shadow-2xl transition-transform duration-300 ease-out flex flex-col
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-3 px-4 py-5 border-b app-border">
          {user ? (
            <img src="/assets/logo-market-mint.png" alt="" className="w-10 h-10 rounded-full object-cover bg-mint-soft ring-1 ring-mint" />
          ) : (
            <img src="/assets/logo-market-mint.png" alt="" className="w-10 h-10 rounded-full object-cover bg-mint-soft ring-1 ring-mint" />
          )}
          <div>
            <div className="font-bold app-text">{user ? name || 'Профиль' : 'Market Mint'}</div>
            <div className="text-xs app-faint">{user ? user.phone || 'Telegram-профиль' : 'More Leads. More Sales. More Growth.'}</div>
          </div>
          <button onClick={onClose} className="ml-auto app-faint text-xl leading-none">✕</button>
        </div>

        <nav className="flex-1 py-2 overflow-y-auto">
          {links.map(link => (
            <button
              key={link.id}
              onClick={() => handleNavigate(link.id)}
              className="w-full flex items-center gap-4 px-5 py-4 text-left
                hover:bg-[var(--app-soft)] active:bg-[var(--app-soft)] transition-colors border-b app-border"
            >
              <span className={`${link.icon === 'FAQ' ? 'text-[11px] font-extrabold text-accent' : 'text-xl'} w-7 text-center`}>
                {link.icon}
              </span>
              <span className="text-sm font-semibold app-text">{link.label}</span>
              <span className="ml-auto app-faint text-lg">›</span>
            </button>
          ))}

          <div className="px-5 py-4 border-b app-border">
            <p className="text-xs font-bold app-faint uppercase tracking-widest mb-2">Тема</p>
            <div className="grid grid-cols-3 gap-1.5 rounded-2xl app-soft p-1">
              {THEMES.map(item => (
                <button
                  key={item.id}
                  onClick={() => onTheme?.(item.id)}
                  className={`min-w-0 rounded-xl px-2 py-2 text-[11px] font-bold transition-colors
                    ${theme === item.id ? 'bg-accent text-white shadow-sm' : 'app-muted'}`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </nav>

        <div className="px-5 py-4 text-xs app-faint border-t app-border">
          Market Mint © 2026
        </div>
      </aside>
    </>
  )
}
