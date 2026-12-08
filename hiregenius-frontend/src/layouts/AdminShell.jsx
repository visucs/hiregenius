import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, Users, BarChart3, Key,
  Settings, LogOut, Menu, X,
  Sun, Moon, Shield, ChevronRight,
  UserCircle, ChevronDown, Search,
  PanelLeftClose, PanelLeftOpen,
} from 'lucide-react';
import { logout, selectUser } from '../features/auth/authSlice';
import useTheme from '../hooks/useTheme';
import NotificationsDropdown from '../components/Notifications/NotificationsDropdown';
import DashboardSidebar from '../components/Sidebar/DashboardSidebar';

/* ─── Nav config ─────────────────────────────────────────────── */
const NAV_ITEMS = [
  { to: '/admin/dashboard', label: 'Dashboard',        icon: LayoutDashboard },
  { to: '/admin/users',     label: 'User Management',  icon: Users },
  { to: '/admin/analytics', label: 'Platform Analytics',icon: BarChart3 },
  { to: '/admin/api-keys',  label: 'AI Provider Keys', icon: Key },
  { to: '/admin/settings',  label: 'System Settings',  icon: Settings },
];

/* ─── Avatar initials helper ─────────────────────────────────── */
const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'A';
  const parts = name.trim().split(' ').filter(Boolean);
  return parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : parts[0] ? parts[0].slice(0, 2).toUpperCase() : 'A';
};

/* ─── Admin color palette (indigo/violet, keeps identity) ─────── */
const ADMIN = {
  sidebarBg:   'linear-gradient(168deg, #1e1b4b 0%, #12103a 55%, #0c0a2e 100%)',
  border:      'rgba(99,102,241,0.20)',
  borderSub:   'rgba(99,102,241,0.14)',
  accent:      '#6366f1',
  accentSoft:  'rgba(99,102,241,0.15)',
  accentText:  '#a5b4fc',
  cardBg:      'rgba(99,102,241,0.09)',
  activeGrad:  'linear-gradient(135deg, rgba(79,70,229,0.85), rgba(124,58,237,0.55))',
  activeShadow:'0 2px 14px rgba(79,70,229,0.40)',
  textMuted:   'rgba(165,180,252,0.55)',
  textSub:     'rgba(165,180,252,0.75)',
  iconGrad:    'linear-gradient(135deg, #4f46e5, #7c3aed)',
};

/* ─── Shared sidebar item base ───────────────────────────────── */
const sidebarItemBase = {
  display: 'flex', alignItems: 'center', gap: 10,
  padding: '9px 12px', borderRadius: 12, fontSize: 13,
  fontWeight: 500, textDecoration: 'none', cursor: 'pointer',
  transition: 'all 0.15s ease', position: 'relative',
  width: '100%', border: 'none', background: 'transparent',
};

/* ════════════════════════════════════════════════════════════════
   ADMIN SIDEBAR
════════════════════════════════════════════════════════════════ */
const AdminSidebar = ({ isOpen, isCollapsed, onClose, onToggleCollapse }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user     = useSelector(selectUser);
  const initials = getInitials(user?.name);

  const handleLogout = () => { dispatch(logout()); navigate('/'); };

  const renderSidebarContent = (collapsed, isMobile) => (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>

      {/* ── Logo ── */}
      <div style={{
        height: 64, display: 'flex', alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        padding: collapsed ? '0 12px' : '0 16px',
        borderBottom: `1px solid ${ADMIN.borderSub}`, flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {/* Brand shield icon */}
          <div style={{
            width: 32, height: 32, borderRadius: 10, flexShrink: 0,
            background: ADMIN.iconGrad,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 2px 14px rgba(79,70,229,0.50)',
          }}>
            <Shield size={16} color="#fff" strokeWidth={2} />
          </div>
          {!collapsed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }}>
              <p style={{ fontSize: 14, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                HireGenius
              </p>
              <p style={{ fontSize: 10, color: ADMIN.accentText, fontWeight: 600, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                Admin Console
              </p>
            </motion.div>
          )}
        </div>
        {/* Mobile close */}
        {isMobile && (
          <button
            onClick={onClose}
            style={{
              width: 44, height: 44, borderRadius: 10,
              background: 'rgba(255,255,255,0.06)', border: `1px solid ${ADMIN.borderSub}`,
              color: ADMIN.textSub, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
            aria-label="Close menu"
            id="admin-sidebar-close-btn"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* ── Admin Access badge ───────────────────────────────── */}
      {!collapsed && (
        <div style={{ margin: '12px 12px 6px', padding: '8px 12px', borderRadius: 10, background: ADMIN.accentSoft, border: `1px solid ${ADMIN.border}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: ADMIN.accent, boxShadow: `0 0 0 3px ${ADMIN.accentSoft}`, flexShrink: 0 }} />
            <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: ADMIN.accentText }}>
              ⚡ Admin Access — Full Control
            </p>
          </div>
        </div>
      )}

      {/* ── Section label ────────────────────────────────────── */}
      {!collapsed && (
        <p style={{
          fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
          letterSpacing: '0.08em', color: ADMIN.textMuted,
          padding: '8px 16px 4px',
        }}>
          Menu
        </p>
      )}

      {/* ── Nav ──────────────────────────────────────────────── */}
      <nav style={{ flex: 1, overflowY: 'auto', padding: '2px 8px' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              title={collapsed ? label : undefined}
              id={`admin-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
              style={({ isActive }) => ({
                ...sidebarItemBase,
                minHeight: isMobile ? 44 : 38,
                background: isActive ? ADMIN.activeGrad : 'transparent',
                color: isActive ? '#fff' : ADMIN.textSub,
                boxShadow: isActive ? ADMIN.activeShadow : 'none',
                justifyContent: collapsed ? 'center' : 'flex-start',
              })}
              onMouseEnter={(e) => {
                if (!e.currentTarget.style.boxShadow || e.currentTarget.style.boxShadow === 'none') {
                  e.currentTarget.style.background = ADMIN.cardBg;
                  e.currentTarget.style.color = '#fff';
                }
              }}
              onMouseLeave={(e) => {
                if (e.currentTarget.style.boxShadow === 'none' || !e.currentTarget.style.boxShadow) {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = ADMIN.textSub;
                }
              }}
            >
              {({ isActive }) => (
                <>
                  <div style={{
                    width: 30, height: 30, borderRadius: 8, flexShrink: 0,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    background: isActive ? 'rgba(255,255,255,0.14)' : 'transparent',
                    transition: 'background 0.15s',
                  }}>
                    <Icon size={17} strokeWidth={1.75} />
                  </div>
                  {!collapsed && <span style={{ flex: 1 }}>{label}</span>}
                  {!collapsed && isActive && (
                    <ChevronRight size={13} style={{ color: 'rgba(255,255,255,0.45)', flexShrink: 0 }} />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: ADMIN.borderSub, margin: '14px 4px' }} />

        {/* Account section */}
        {!collapsed && (
          <p style={{
            fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
            letterSpacing: '0.08em', color: ADMIN.textMuted,
            padding: '0 10px', marginBottom: 6,
          }}>
            Account
          </p>
        )}
        <NavLink
          to="/admin/profile"
          onClick={onClose}
          id="admin-nav-profile"
          style={() => ({
            ...sidebarItemBase,
            minHeight: isMobile ? 44 : 38,
            color: ADMIN.textSub,
            justifyContent: collapsed ? 'center' : 'flex-start',
          })}
          onMouseEnter={(e) => { e.currentTarget.style.background = ADMIN.cardBg; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = ADMIN.textSub; }}
        >
          <div style={{ width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <UserCircle size={17} strokeWidth={1.75} />
          </div>
          {!collapsed && <span>Profile</span>}
        </NavLink>
      </nav>

      {/* ── User card ────────────────────────────────────────── */}
      <div style={{ borderTop: `1px solid ${ADMIN.borderSub}`, padding: collapsed ? '10px 8px' : '10px 12px', flexShrink: 0 }}>
        {collapsed ? (
          <div style={{
            width: 36, height: 36, borderRadius: '50%', margin: '0 auto',
            background: ADMIN.iconGrad,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 13, fontWeight: 800,
          }} title={user?.name}>
            {initials}
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 14, background: ADMIN.cardBg, border: `1px solid ${ADMIN.border}` }}>
            <div style={{
              width: 34, height: 34, borderRadius: '50%', flexShrink: 0,
              background: ADMIN.iconGrad,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 12, fontWeight: 800,
            }}>
              {initials}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', lineHeight: 1.3 }}>{user?.name ?? 'Admin'}</p>
              <span style={{
                fontSize: 10, fontWeight: 600, padding: '1px 7px', borderRadius: 999,
                background: ADMIN.accentSoft, color: ADMIN.accentText,
                textTransform: 'uppercase', letterSpacing: '0.05em',
              }}>
                Admin
              </span>
            </div>
            <button
              onClick={handleLogout}
              title="Logout"
              id="admin-sidebar-logout"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.65)', padding: 4, borderRadius: 8, flexShrink: 0 }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.12)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(239,68,68,0.65)'; e.currentTarget.style.background = 'none'; }}
            >
              <LogOut size={15} />
            </button>
          </div>
        )}
      </div>

      {/* ── Collapse toggle ── desktop only, bottom of sidebar ── */}
      {!isMobile && (
        <motion.button
          className="hidden md:flex"
          whileTap={{ scale: 0.96 }}
          onClick={onToggleCollapse}
          id="admin-sidebar-collapse-btn"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'flex-start',
            gap: 10,
            width: '100%', padding: collapsed ? '12px 0' : '12px 20px',
            background: 'transparent',
            border: 'none',
            borderTop: `1px solid ${ADMIN.borderSub}`,
            color: ADMIN.textMuted,
            cursor: 'pointer',
            fontSize: 12, fontWeight: 600,
            transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
          onMouseEnter={e => { e.currentTarget.style.background = ADMIN.cardBg; e.currentTarget.style.color = ADMIN.accentText; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = ADMIN.textMuted; }}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={collapsed ? 'expand' : 'collapse'}
              initial={{ rotate: -20, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 20, opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}
            >
              {collapsed
                ? <PanelLeftOpen size={16} />
                : <PanelLeftClose size={16} />}
            </motion.div>
          </AnimatePresence>
          {!collapsed && <span>Collapse sidebar</span>}
        </motion.button>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 bg-black/65 md:hidden"
            style={{ backdropFilter: 'blur(4px)' }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Desktop sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 64 : 260 }}
        transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
        className="hidden md:flex flex-col flex-shrink-0 h-screen sticky top-0 z-40 overflow-hidden"
        style={{ background: ADMIN.sidebarBg, borderRight: `1px solid ${ADMIN.border}` }}
        aria-label="Admin navigation"
      >
        {renderSidebarContent(isCollapsed, false)}
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="fixed top-0 left-0 z-50 h-full w-[280px] max-w-[85vw] flex flex-col md:hidden overflow-hidden"
            style={{
              background: ADMIN.sidebarBg,
              borderRight: `1px solid ${ADMIN.border}`,
              boxShadow: '8px 0 36px rgba(0,0,0,0.65)',
            }}
          >
            {renderSidebarContent(false, true)}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

/* ════════════════════════════════════════════════════════════════
   ADMIN TOPBAR
════════════════════════════════════════════════════════════════ */
const AdminTopbar = ({ onMenuToggle }) => {
  const { theme, toggleTheme } = useTheme();
  const user       = useSelector(selectUser);
  const dispatch   = useDispatch();
  const navigate   = useNavigate();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchValue,  setSearchValue]  = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const userRef  = useRef(null);
  const initials = getInitials(user?.name);

  useEffect(() => {
    const handler = (e) => {
      if (userRef.current && !userRef.current.contains(e.target)) setShowUserMenu(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = () => { dispatch(logout()); navigate('/'); };

  const iconBtn = {
    padding: '8px', borderRadius: 10,
    background: 'var(--card-row-bg)', border: '1px solid var(--border)',
    color: 'var(--text-secondary)', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'border-color 0.15s', position: 'relative',
  };

  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 30 }}>
      <style>{`
        @media (max-width: 480px) {
          .admin-dropdown-responsive {
            position: fixed !important;
            top: 66px !important;
            left: 12px !important;
            right: 12px !important;
            width: auto !important;
            max-width: calc(100vw - 24px) !important;
          }
        }
      `}</style>
      <header
        id="admin-topbar"
        className="flex items-center justify-between"
        style={{
          minHeight: 64,
          paddingTop: 12,
          paddingBottom: 12,
          paddingLeft: 'clamp(22px, 3vw, 34px)',
          paddingRight: 'clamp(16px, 3vw, 32px)',
          background: 'var(--bg-surface)',
          backdropFilter: 'blur(20px) saturate(180%)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {/* Left — Responsive Admin Console header */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              flexShrink: 0,
              background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 10px rgba(61,80,22,0.25)',
            }}
          >
            <Shield size={17} color="#fff" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h2
                style={{
                  fontSize: 'clamp(15px, 2vw, 18px)',
                  fontWeight: 800,
                  letterSpacing: '-0.02em',
                  color: 'var(--text-primary)',
                  margin: 0,
                  lineHeight: 1.2,
                }}
              >
                Admin Console
              </h2>
              <span
                className="hidden sm:inline-flex"
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  textTransform: 'uppercase',
                  letterSpacing: '0.07em',
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'var(--step-active-bg)',
                  color: 'var(--primary)',
                  border: '1px solid var(--border)',
                }}
              >
                Control Center
              </span>
            </div>
            <p
              className="hidden sm:block"
              style={{ fontSize: 11.5, color: 'var(--text-muted)', margin: '2px 0 0', lineHeight: 1.2 }}
            >
              Manage users, platform analytics, API keys &amp; system settings
            </p>
          </div>
        </div>

        {/* Right — Live system status pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 11px',
              borderRadius: 999,
              background: 'rgba(22,163,74,0.10)',
              border: '1px solid rgba(22,163,74,0.24)',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: '#16A34A',
                boxShadow: '0 0 0 3px rgba(22,163,74,0.20)',
              }}
            />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#16A34A', letterSpacing: '0.03em' }}>
              System Online
            </span>
          </div>
        </div>
      </header>

      {/* Expandable Mobile Search */}
      <AnimatePresence>
        {mobileSearchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="sm:hidden overflow-hidden"
            style={{
              background: 'rgba(10,10,28,0.95)',
              borderBottom: `1px solid ${ADMIN.border}`,
              padding: '8px 12px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
              <input
                autoFocus
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                placeholder="Search users, settings…"
                id="admin-topbar-mobile-search-input"
                style={{
                  width: '100%',
                  height: 38,
                  paddingLeft: 34,
                  paddingRight: 12,
                  borderRadius: 10,
                  background: 'var(--card-row-bg)',
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)',
                  fontSize: 13,
                  outline: 'none',
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ════════════════════════════════════════════════════════════════
   ADMIN SHELL (Layout)
════════════════════════════════════════════════════════════════ */
const AdminShell = () => {
  const [sidebarOpen,      setSidebarOpen]      = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1280px)');
    const handler = (e) => setSidebarCollapsed(e.matches);
    handler(mq);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-base)' }}>
      <DashboardSidebar
        role="ADMIN"
        isOpen={sidebarOpen}
        isCollapsed={sidebarCollapsed}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
      />


      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <AdminTopbar onMenuToggle={() => setSidebarOpen((o) => !o)} />
        <main className="flex-1 overflow-y-auto" style={{ backgroundColor: 'var(--bg-base)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminShell;
