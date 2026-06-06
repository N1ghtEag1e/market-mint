const LINKS = [
  { icon: '🏪', label: 'О магазине', id: 'about' },
  { icon: '🚚', label: 'Доставка', id: 'delivery' },
  { icon: '🗓', label: 'Профиль / Важные даты', id: 'profile' },
]

export default function Drawer({ open, onClose, onNavigate, isAdmin = false, user = null }) {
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
        <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} aria-hidden="true" />
      )}
      <aside
        className={`fixed left-0 top-0 h-full w-72 max-w-[80vw] bg-white z-50
          shadow-2xl transition-transform duration-300 ease-out flex flex-col
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="flex items-center gap-3 px-4 py-5 border-b border-gray-100">
          {user ? (
            user.photo_url ? (
              <img src={user.photo_url} alt="" className="w-10 h-10 rounded-full object-cover" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
                <span className="text-white font-bold">{(name || 'D')[0]}</span>
              </div>
            )
          ) : (
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center">
              <span className="text-white font-bold">D</span>
            </div>
          )}
          <div>
            <div className="font-bold text-gray-900">{user ? name || 'Профиль' : 'Dobro Flowers'}</div>
            <div className="text-xs text-gray-400">{user ? user.phone || 'Telegram-профиль' : 'Магазин цветов'}</div>
          </div>
          <button onClick={onClose} className="ml-auto text-gray-400 text-xl leading-none">✕</button>
        </div>

        <nav className="flex-1 py-2">
          {links.map(link => (
            <button
              key={link.id}
              onClick={() => handleNavigate(link.id)}
              className="w-full flex items-center gap-4 px-5 py-4 text-left
                hover:bg-gray-50 active:bg-gray-100 transition-colors border-b border-gray-50"
            >
              <span className="text-xl">{link.icon}</span>
              <span className="text-sm font-semibold text-gray-800">{link.label}</span>
              <span className="ml-auto text-gray-300 text-lg">›</span>
            </button>
          ))}
        </nav>

        <div className="px-5 py-4 text-xs text-gray-400 border-t border-gray-100">
          Dobro Flowers © 2026
        </div>
      </aside>
    </>
  )
}
