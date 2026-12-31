import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Building2,
  ExternalLink,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  Tag,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useApiData from '../hooks/useApiData';
import { getAdminWaiting } from '../services/api';
import BrandMark from './BrandMark';
import './AdminSidebar.css';

const groups = [
  { label: 'Main', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }] },
  {
    label: 'Catalog',
    items: [
      { to: '/admin/books', label: 'Books', icon: BookOpen },
      { to: '/admin/reading-backgrounds', label: 'Reading backgrounds', icon: ImageIcon },
      { to: '/admin/community', label: 'From readers', icon: Inbox, showsWaiting: true },
      { to: '/admin/reviews', label: 'Reader reviews', icon: MessageSquare },
      { to: '/admin/authors', label: 'Authors', icon: Users },
      { to: '/admin/categories', label: 'Categories', icon: Tag },
      { to: '/admin/publishers', label: 'Publishers', icon: Building2 },
    ],
  },
  { label: 'System', items: [{ to: '/admin/settings', label: 'Settings', icon: Settings }] },
];

export default function AdminSidebar({ onNavigate }) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const waiting = useApiData(getAdminWaiting, [pathname]).data;
  const waitingCount = waiting ? waiting.requests + waiting.contributions : 0;

  function handleLogout() {
    logout();
    navigate('/admin/login', { replace: true });
  }

  return (
    <aside className="admin-sidebar" aria-label="Admin navigation">
      <NavLink to="/admin" end className="admin-sidebar__brand" onClick={onNavigate}>
        <span className="admin-sidebar__logo" aria-hidden="true"><BrandMark /></span>
        Bookoleaf Admin
      </NavLink>

      <nav className="admin-sidebar__nav">
        {groups.map((group) => (
          <div key={group.label} className="admin-sidebar__group">
            <div className="admin-sidebar__label">{group.label}</div>
            {group.items.map(({ to, label, icon: Icon, end, showsWaiting }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) => `admin-sidebar__link${isActive ? ' active' : ''}`}
              >
                <Icon size={18} aria-hidden="true" /> {label}
                {showsWaiting && waitingCount ? (
                  <span className="admin-sidebar__count">{waitingCount}<span className="sr-only"> waiting</span></span>
                ) : null}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="admin-sidebar__footer">
        <a href="/" className="admin-sidebar__link" target="_blank" rel="noreferrer">
          <ExternalLink size={18} aria-hidden="true" /> View library
        </a>
        <button type="button" className="admin-sidebar__link" onClick={handleLogout}>
          <LogOut size={18} aria-hidden="true" /> Log out
        </button>
      </div>
    </aside>
  );
}
