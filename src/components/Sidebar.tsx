import { NavLink } from 'react-router-dom';

const NAV = [
  { to: '/library',   icon: '♫',  label: 'Library'   },
  { to: '/search',    icon: '🔍', label: 'Search'    },
  { to: '/favorites', icon: '♥',  label: 'Favorites' },
  { to: '/playlists', icon: '≡',  label: 'Playlists' },
  { to: '/effects',   icon: '🎛', label: 'Effects'   },
  { to: '/settings',  icon: '⚙',  label: 'Settings'  },
];

export function Sidebar() {
  return (
    <nav className="sidebar">
      <div className="sidebar-logo">
        <span className="sidebar-logo-icon">♫</span>
        <span className="sidebar-logo-text">SonicVault</span>
      </div>
      <div className="sidebar-nav">
        {NAV.map(({ to, icon, label }) => (
          <NavLink
            key={to} to={to}
            className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
          >
            <span className="nav-item-icon">{icon}</span>
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
