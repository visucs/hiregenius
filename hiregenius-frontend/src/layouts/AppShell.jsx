import { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard, FileText, MessageSquare, Target,
  History, Settings, Mic, X, Plus, LogOut,
  ChevronRight, ChevronLeft, Sparkles,
  Sun, Moon, Search, ChevronDown, Menu, HelpCircle,
  Command, BarChart3,
} from 'lucide-react';
import { logout, selectUser, selectUserRole } from '../features/auth/authSlice';
import useTheme from '../hooks/useTheme';
import NotificationsDropdown from '../components/Notifications/NotificationsDropdown';
import DashboardSidebar from '../components/Sidebar/DashboardSidebar';

/* ─── Candidate nav groups ───────────────────────────────────── */
const CANDIDATE_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/candidate/dashboard',    label: 'Dashboard',    icon: LayoutDashboard },
      { to: '/candidate/analytics',    label: 'Analytics',    icon: BarChart3       },
    ],
  },
  {
    label: 'My Career',
    items: [
      { to: '/candidate/applications', label: 'Applications', icon: FileText         },
      { to: '/candidate/interviews',   label: 'My Interviews',icon: MessageSquare    },
      { to: '/candidate/resume-score', label: 'Resume Score', icon: Target           },
      { to: '/candidate/scan-history', label: 'Scan History', icon: History          },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/candidate/settings',     label: 'Settings',     icon: Settings         },
    ],
  },
];


const getInitials = (name) => {
  if (!name) return 'C';
  const p = name.trim().split(' ');
  return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : p[0].slice(0, 2).toUpperCase();
};

/* ════════════════════════════════════════════════════════════════
   CANDIDATE SIDEBAR
════════════════════════════════════════════════════════════════ */
const CandidateSidebar = ({ isOpen, isCollapsed, onClose, onToggleCollapse }) => {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const location  = useLocation();
  const user      = useSelector(selectUser);
  const initials  = getInitials(user?.name);

  const handleLogout = () => { dispatch(logout()); navigate('/'); };

  const handleResumeCheck = () => {
    if (location.pathname === '/candidate/dashboard') {
      document.getElementById('resume-upload-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      navigate('/candidate/dashboard');
      setTimeout(() => document.getElementById('resume-upload-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
    }
    onClose();
  };

  const renderSidebarContent = (collapsed, isMobile = false) => {
    const navItem = (to, label, Icon) => (
      <NavLink
        key={to}
        to={to}
        onClick={onClose}
        title={collapsed ? label : undefined}
        id={`cand-nav-${label.toLowerCase().replace(/\s+/g, '-')}`}
        style={({ isActive }) => ({
          display: 'flex', alignItems: 'center',
          gap: collapsed ? 0 : 10,
          padding: collapsed ? '10px 0' : '10px 12px',
          minHeight: isMobile ? 44 : 38,
          justifyContent: collapsed ? 'center' : 'flex-start',
          borderRadius: 11, fontSize: 13, fontWeight: isActive ? 700 : 500,
          textDecoration: 'none', cursor: 'pointer',
          transition: 'all 0.15s ease',
          background: isActive
            ? 'linear-gradient(135deg, rgba(61,80,22,0.85), rgba(107,138,58,0.50))'
            : 'transparent',
          color: isActive ? '#fff' : 'rgba(180,210,130,0.65)',
          boxShadow: isActive ? '0 2px 14px rgba(61,80,22,0.40)' : 'none',
        })}
        onMouseEnter={e => {
          if (!window.location.pathname.startsWith(to)) {
            e.currentTarget.style.background = 'rgba(107,138,58,0.13)';
            e.currentTarget.style.color = '#fff';
          }
        }}
        onMouseLeave={e => {
          if (!window.location.pathname.startsWith(to)) {
            e.currentTarget.style.background = 'transparent';
            e.currentTarget.style.color = 'rgba(180,210,130,0.65)';
          }
        }}
      >
        {({ isActive }) => (
          <>
            <div style={{
              width: 30, height: 30, borderRadius: 8, flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: isActive ? 'rgba(255,255,255,0.14)' : 'transparent',
            }}>
              <Icon size={16} strokeWidth={isActive ? 2.2 : 1.75} />
            </div>
            {!collapsed && <span style={{ flex: 1, lineHeight: 1 }}>{label}</span>}
            {!collapsed && isActive && (
              <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'rgba(255,255,255,0.6)', flexShrink: 0 }} />
            )}
          </>
        )}
      </NavLink>
    );

    return (
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>

        {/* ── Logo ─────────────────────────────────────────────── */}
        <div style={{
          height: 64, display: 'flex', alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          padding: collapsed ? '0 10px' : '0 16px',
          borderBottom: '1px solid rgba(107,138,58,0.15)', flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 11, flexShrink: 0,
              background: 'linear-gradient(135deg, #3D5016, #6B8A3A)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 0 1px rgba(107,138,58,0.35), 0 4px 18px rgba(61,80,22,0.6)',
            }}>
              <Sparkles size={16} color="#fff" strokeWidth={2} />
            </div>
            {!collapsed && (
              <div>
                <p style={{ fontSize: 15, fontWeight: 900, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1 }}>HireGenius</p>
                <p style={{ fontSize: 9, color: 'rgba(107,138,58,0.85)', fontWeight: 700, letterSpacing: '0.09em', textTransform: 'uppercase', marginTop: 2 }}>
                  Candidate Portal
                </p>
              </div>
            )}
          </div>
          {isMobile && (
            <button
              onClick={onClose}
              style={{
                width: 44, height: 44, borderRadius: 10,
                background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(107,138,58,0.25)',
                color: 'rgba(240,237,228,0.85)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              aria-label="Close menu"
              id="cand-sidebar-close-btn"
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* ── Resume Check CTA ─────────────────────────────────── */}
        <div style={{ padding: collapsed ? '10px 8px' : '12px 10px', flexShrink: 0 }}>
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            id="sidebar-new-resume-check"
            onClick={handleResumeCheck}
            title="New Resume Check"
            style={{
              width: '100%', display: 'flex', alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              minHeight: isMobile ? 44 : 38,
              gap: 8, padding: collapsed ? '10px 0' : '10px 14px',
              borderRadius: 12, border: '1px solid rgba(107,138,58,0.30)', cursor: 'pointer',
              background: 'linear-gradient(135deg, rgba(61,80,22,0.85), rgba(107,138,58,0.65))',
              color: '#fff', fontSize: 13, fontWeight: 700,
              boxShadow: '0 2px 12px rgba(61,80,22,0.40)', transition: 'box-shadow 0.2s',
            }}
            onMouseEnter={e => e.currentTarget.style.boxShadow = '0 4px 20px rgba(61,80,22,0.6)'}
            onMouseLeave={e => e.currentTarget.style.boxShadow = '0 2px 12px rgba(61,80,22,0.40)'}
          >
            <div style={{ width: 22, height: 22, borderRadius: 7, background: 'rgba(255,255,255,0.20)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Plus size={14} strokeWidth={2.5} />
            </div>
            {!collapsed && <span>New Resume Check</span>}
          </motion.button>
        </div>

        {/* ── Nav Groups ────────────────────────────────────────── */}
        <nav
          style={{ flex: 1, overflowY: 'auto', padding: '4px 8px', display: 'flex', flexDirection: 'column', gap: 14 }}
          aria-label="Candidate navigation"
        >
          {CANDIDATE_GROUPS.map((group) => (
            <div key={group.label}>
              {!collapsed && (
                <p style={{
                  fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                  letterSpacing: '0.08em', color: 'rgba(107,138,58,0.70)',
                  padding: '4px 10px', marginBottom: 4,
                }}>
                  {group.label}
                </p>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {group.items.map(item => navItem(item.to, item.label, item.icon))}
              </div>
            </div>
          ))}
        </nav>

        {/* ── AI Interview Practice Banner ──────────────────────── */}
        {!collapsed && (
          <div style={{ padding: '0 10px 10px', flexShrink: 0 }}>
            <div style={{
              padding: '12px 14px', borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(61,80,22,0.50), rgba(107,138,58,0.25))',
              border: '1px solid rgba(107,138,58,0.25)',
              position: 'relative', overflow: 'hidden',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                <Mic size={14} style={{ color: '#a3e635' }} />
                <span style={{ fontSize: 11, fontWeight: 800, color: '#e8f5d4' }}>Practice AI Interview</span>
              </div>
              <p style={{ fontSize: 11, color: 'rgba(180,210,130,0.60)', lineHeight: 1.4, marginBottom: 8 }}>
                Generate questions tailored to your target job.
              </p>
              <NavLink
                to="/candidate/interviews"
                onClick={onClose}
                style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4,
                  fontSize: 11, fontWeight: 700, color: '#a3e635',
                  textDecoration: 'none',
                }}
              >
                Start session <ChevronRight size={11} />
              </NavLink>
            </div>
          </div>
        )}

        {/* ── Help item ─────────────────────────────────────────── */}
        <div style={{ padding: '2px 8px', flexShrink: 0 }}>
          <div
            onClick={onClose}
            title={collapsed ? 'Help & Support' : undefined}
            style={{
              display: 'flex', alignItems: 'center',
              gap: collapsed ? 0 : 10,
              padding: collapsed ? '10px 0' : '9px 12px',
              justifyContent: collapsed ? 'center' : 'flex-start',
              borderRadius: 11, color: 'rgba(180,210,130,0.50)',
              cursor: 'pointer', transition: 'all 0.15s ease',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(107,138,58,0.10)'; e.currentTarget.style.color = '#fff'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(180,210,130,0.50)'; }}
          >
            <div style={{ width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <HelpCircle size={16} strokeWidth={1.75} />
            </div>
            {!collapsed && <span style={{ fontSize: 13, fontWeight: 500 }}>Help & Support</span>}
          </div>
        </div>

        {/* ── User card ─────────────────────────────────────────── */}
        <div style={{ borderTop: '1px solid rgba(107,138,58,0.14)', padding: collapsed ? '10px 8px' : '10px 10px', flexShrink: 0 }}>
          {collapsed ? (
            <div style={{
              width: 38, height: 38, borderRadius: '50%', margin: '0 auto',
              background: 'linear-gradient(135deg, #3D5016, #6B8A3A)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 13, fontWeight: 800,
              boxShadow: '0 2px 10px rgba(61,80,22,0.4)',
            }} title={user?.name}>{initials}</div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 13, background: 'rgba(107,138,58,0.09)', border: '1px solid rgba(107,138,58,0.18)' }}>
              <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, background: 'linear-gradient(135deg, #3D5016, #6B8A3A)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 13, fontWeight: 800, boxShadow: '0 2px 10px rgba(61,80,22,0.4)' }}>
                {initials}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name ?? 'Candidate'}</p>
                <span style={{ display: 'inline-block', marginTop: 3, fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', padding: '1px 7px', borderRadius: 999, background: 'rgba(107,138,58,0.25)', color: 'rgba(163,230,53,0.90)' }}>Candidate</span>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                id="cand-sidebar-logout"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(239,68,68,0.6)', padding: 6, borderRadius: 8, flexShrink: 0, display: 'flex', transition: 'all 0.15s' }}
                onMouseEnter={e => { e.currentTarget.style.color = '#ef4444'; e.currentTarget.style.background = 'rgba(239,68,68,0.10)'; }}
                onMouseLeave={e => { e.currentTarget.style.color = 'rgba(239,68,68,0.6)'; e.currentTarget.style.background = 'none'; }}
              >
                <LogOut size={15} />
              </button>
            </div>
          )}
        </div>

        {/* ── Collapse toggle ── desktop only ── */}
        {!isMobile && (
          <motion.button
            className="hidden md:flex"
            whileTap={{ scale: 0.96 }}
            onClick={onToggleCollapse}
            id="cand-sidebar-collapse-btn"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            style={{
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: 10,
              width: '100%', padding: collapsed ? '12px 0' : '11px 20px',
              background: 'transparent',
              border: 'none',
              borderTop: '1px solid rgba(107,138,58,0.14)',
              color: 'rgba(107,138,58,0.45)',
              cursor: 'pointer',
              fontSize: 12, fontWeight: 600,
              transition: 'all 0.15s ease',
              flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(107,138,58,0.08)'; e.currentTarget.style.color = 'rgba(163,230,53,0.80)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(107,138,58,0.45)'; }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={collapsed ? 'open' : 'close'}
                initial={{ rotate: -20, opacity: 0 }}
                animate={{ rotate: 0, opacity: 1 }}
                exit={{ rotate: 20, opacity: 0 }}
                transition={{ duration: 0.18 }}
                style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}
              >
                {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
              </motion.div>
            </AnimatePresence>
            {!collapsed && <span>Collapse sidebar</span>}
          </motion.button>
        )}
      </div>
    );
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden"
            style={{ background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Desktop */}
      <motion.aside
        initial={false}
        animate={{ width: isCollapsed ? 62 : 256 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
        className="hidden md:flex flex-col flex-shrink-0 h-screen sticky top-0 z-40 overflow-hidden"
        style={{
          background: 'linear-gradient(175deg, #18280a 0%, #0e1804 55%, #091203 100%)',
          borderRight: '1px solid rgba(107,138,58,0.18)',
          boxShadow: '4px 0 32px rgba(0,0,0,0.22)',
        }}
        aria-label="Candidate navigation"
      >
        {renderSidebarContent(isCollapsed, false)}
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed top-0 left-0 z-50 h-full w-[280px] max-w-[85vw] flex flex-col md:hidden overflow-hidden"
            style={{
              background: 'linear-gradient(175deg, #18280a 0%, #0e1804 100%)',
              borderRight: '1px solid rgba(107,138,58,0.20)',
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
   CANDIDATE TOPBAR (Navbar)
════════════════════════════════════════════════════════════════ */
const CandidateTopbar = ({ onMenuToggle }) => {
  const { theme, toggleTheme }               = useTheme();
  const user                                 = useSelector(selectUser);
  const dispatch                             = useDispatch();
  const navigate                             = useNavigate();
  const [showUser,   setShowUser]            = useState(false);
  const [searchFocus, setSearchFocus]        = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const userRef   = useRef(null);
  const initials  = getInitials(user?.name);

  useEffect(() => {
    const h = e => {
      if (userRef.current && !userRef.current.contains(e.target)) setShowUser(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const handleLogout = () => { dispatch(logout()); navigate('/'); };

  /* ── Theme tokens matching the website's light/dark theme ── */
  const TB = {
    bg:         'var(--bg-surface)',
    border:     'var(--border)',
    inputBg:    'var(--card-row-bg)',
    inputBorder:'var(--border)',
    iconBg:     'var(--card-row-bg)',
    iconBorder: 'var(--border)',
    textPri:    'var(--text-primary)',
    textMuted:  'var(--text-muted)',
    accent:     'var(--secondary)',
    accentSoft: 'var(--step-active-bg)',
  };

  const iconBtnStyle = {
    width: 36, height: 36, borderRadius: 10,
    background: TB.iconBg, border: `1px solid ${TB.iconBorder}`,
    color: TB.textMuted, cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 0.14s ease', position: 'relative', flexShrink: 0,
  };

  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 30 }}>
      <style>{`
        @media (max-width: 480px) {
          .cand-dropdown-responsive {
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
        id="cand-topbar"
        style={{
          height: 62, display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 clamp(10px, 3vw, 22px)', flexShrink: 0,
          background: TB.bg,
          backdropFilter: 'blur(20px) saturate(160%)',
          borderBottom: `1px solid ${TB.border}`,
          boxShadow: '0 1px 0 rgba(107,138,58,0.10), 0 4px 24px rgba(0,0,0,0.30)',
        }}
      >
        {/* ── Left: Spacer (search & menu icon removed) ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} />

        {/* ── Right: Status only (Theme, Notifications, Profile moved to Sidebar) ── */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
          {/* Pulsing Active pill */}
          <div className="hidden md:flex" style={{ alignItems: 'center', gap: 6, padding: '5px 11px', borderRadius: 999, background: 'rgba(52,211,153,0.10)', border: '1px solid rgba(52,211,153,0.20)' }}>
            <motion.div animate={{ scale: [1, 1.4, 1] }} transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ width: 6, height: 6, borderRadius: '50%', background: '#34d399', boxShadow: '0 0 0 3px rgba(52,211,153,0.25)' }}
            />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#34d399', letterSpacing: '0.04em' }}>Active</span>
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
              background: TB.bg,
              borderBottom: `1px solid ${TB.border}`,
              padding: '8px 12px',
              boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: TB.textMuted }} />
              <input
                autoFocus
                placeholder="Search jobs, interviews…"
                id="cand-topbar-mobile-search-input"
                style={{
                  width: '100%',
                  height: 38,
                  paddingLeft: 36,
                  paddingRight: 12,
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.06)',
                  border: `1px solid ${TB.inputBorder}`,
                  color: TB.textPri,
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
   APP SHELL — Candidate layout wrapper
════════════════════════════════════════════════════════════════ */
import React from 'react';

const AppShell = () => {
  const [sidebarOpen,      setSidebarOpen]      = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const role = useSelector(selectUserRole);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1024px)');
    const h  = e => setSidebarCollapsed(e.matches);
    h(mq);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, []);

  /* Candidate gets the unified DashboardSidebar + topbar */
  if (role === 'CANDIDATE') {
    return (
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-base)' }}>
        <DashboardSidebar
          role="CANDIDATE"
          isOpen={sidebarOpen}
          isCollapsed={sidebarCollapsed}
          onOpen={() => setSidebarOpen(true)}
          onClose={() => setSidebarOpen(false)}
          onToggleCollapse={() => setSidebarCollapsed(c => !c)}
        />

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <CandidateTopbar onMenuToggle={() => setSidebarOpen(o => !o)} />
          <main style={{ flex: 1, overflowY: 'auto', backgroundColor: 'var(--bg-base)' }}>
            <Outlet />
          </main>
        </div>
      </div>
    );
  }

  /* Other roles — legacy layout (RecruiterShell / AdminShell handle their own) */
  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', backgroundColor: 'var(--bg-base)' }}>
      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <main style={{ flex: 1, overflowY: 'auto', backgroundColor: 'var(--bg-base)' }}>
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AppShell;
