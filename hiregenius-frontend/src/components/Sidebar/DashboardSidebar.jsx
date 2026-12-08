import { useState, useMemo, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  BarChart3,
  FileText,
  MessageSquare,
  Target,
  History,
  Settings,
  Briefcase,
  Users,
  FileSearch,
  Trophy,
  CalendarDays,
  Key,
  UserCircle,
  Bot,
  ScanLine,
  PlusSquare,
  ShieldCheck,
  Search,
  Sun,
  Moon,
  LogOut,
  X,
  Sparkles,
  Check,
} from 'lucide-react';
import { logout, selectUser } from '../../features/auth/authSlice';
import useTheme from '../../hooks/useTheme';
import NotificationsDropdown from '../Notifications/NotificationsDropdown';
import atsService from '../../services/atsService';

/* ─── Role-based navigation & score configuration ────────────── */
const ROLE_CONFIG = {
  CANDIDATE: {
    portalLabel: 'Candidate',
    quickAction: { label: 'New Resume Check', icon: ScanLine, type: 'resume-check' },
    menuItems: [
      { to: '/candidate/dashboard',    label: 'Dashboard',     icon: Home },
      { to: '/candidate/jobs',         label: 'Browse Jobs',   icon: Briefcase },
      { to: '/candidate/analytics',    label: 'Analytics',     icon: BarChart3 },
      { to: '/candidate/applications', label: 'Applications',  icon: FileText },
      { to: '/candidate/interviews',   label: 'My Interviews', icon: MessageSquare },
      { to: '/candidate/resume-score',   label: 'Resume Score',   icon: Target },
      { to: '/candidate/resume-builder', label: 'Resume Builder', icon: FileText },
      { to: '/candidate/scan-history',   label: 'Scan History',   icon: History },
    ],
    bottomItems: [
      { to: '/candidate/interviews',   label: 'AI Practice',   icon: Bot },
      { to: '/candidate/profile',      label: 'Profile',       icon: UserCircle },
      { to: '/candidate/settings',     label: 'Settings',      icon: Settings },
    ],
    scoreCard: {
      title: 'ATS SCORE',
      max: 100,
      defaultValue: 0,
      to: '/candidate/resume-score',
    },
  },
  RECRUITER: {
    portalLabel: 'Recruiter',
    quickAction: { label: 'Post a New Job', icon: PlusSquare, to: '/recruiter/jobs' },
    menuItems: [
      { to: '/recruiter/dashboard',        label: 'Dashboard',         icon: Home },
      { to: '/recruiter/analytics',        label: 'Analytics',         icon: BarChart3 },
      { to: '/recruiter/jobs',             label: 'Jobs',              icon: Briefcase },
      { to: '/recruiter/candidates',       label: 'Candidates',        icon: Users },
      { to: '/recruiter/resume-screening', label: 'Resume Screening',  icon: FileSearch },
      { to: '/recruiter/ranking',          label: 'Candidate Ranking', icon: Trophy },
      { to: '/recruiter/scheduler',        label: 'Scheduler',         icon: CalendarDays },
    ],
    bottomItems: [
      { to: '/recruiter/ai-interview', label: 'AI Interview', icon: Bot },
      { to: '/recruiter/profile',      label: 'Profile',      icon: UserCircle },
      { to: '/recruiter/settings',     label: 'Settings',     icon: Settings },
    ],
    scoreCard: {
      title: 'HIRING READINESS',
      max: 100,
      defaultValue: 84,
      to: '/recruiter/analytics',
    },
  },
  ADMIN: {
    portalLabel: 'Admin',
    quickAction: { label: 'System Health', icon: ShieldCheck, to: '/admin/analytics' },
    menuItems: [
      { to: '/admin/dashboard', label: 'Dashboard',          icon: Home },
      { to: '/admin/users',     label: 'User Management',    icon: Users },
      { to: '/admin/analytics', label: 'Platform Analytics', icon: BarChart3 },
      { to: '/admin/api-keys',  label: 'AI Provider Keys',   icon: Key },
    ],
    bottomItems: [
      { to: '/admin/profile',  label: 'Profile',  icon: UserCircle },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
    ],
    scoreCard: {
      title: 'SYSTEM HEALTH',
      max: 100,
      defaultValue: 99,
      to: '/admin/analytics',
    },
  },
};

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return parts[0] ? parts[0].slice(0, 2).toUpperCase() : 'U';
};

/**
 * CircularScoreRing — compact SVG progress ring used in the sidebar score card.
 */
const CircularScoreRing = ({ value = 0, max = 100, isDark }) => {
  const clamped = Math.max(0, Math.min(max, Number(value) || 0));
  const size = 42;
  const stroke = 3.5;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / max) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={isDark ? 'rgba(255,255,255,0.10)' : '#E5E7EB'}
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={clamped > 0 ? (isDark ? '#84CC16' : '#3D5016') : (isDark ? 'rgba(107,138,58,0.22)' : 'rgba(61,80,22,0.16)')}
          strokeWidth={stroke}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.4s ease' }}
        />
      </svg>
      <span
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: 12,
          fontWeight: 700,
          color: isDark ? '#F9FAFB' : '#111827',
        }}
      >
        {clamped}
      </span>
    </div>
  );
};

/**
 * DashboardSidebar — unified modern sidebar shared across Candidate, Recruiter, and Admin dashboards.
 * Features brand header, notification bell + search row, quick action, MENU list,
 * bottom utility links, score card, Light/Dark segmented toggle, and user profile footer.
 */
const DashboardSidebar = ({
  role = 'CANDIDATE',
  isOpen = false,
  onOpen,
  onClose,
  scoreValue,
}) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useSelector(selectUser);
  const { theme, setTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const [isHovered, setIsHovered] = useState(false);
  const [liveAtsScore, setLiveAtsScore] = useState(null);
  const desktopCollapsed = !isHovered;

  const isDark = theme === 'dark';
  const normalizedRole = String(role || 'CANDIDATE').toUpperCase();
  const config = ROLE_CONFIG[normalizedRole] || ROLE_CONFIG.CANDIDATE;

  useEffect(() => {
    if (normalizedRole !== 'CANDIDATE' || !user) return;
    let cancelled = false;
    atsService
      .getMyScans({ page: 1, limit: 1 })
      .then((res) => {
        if (cancelled) return;
        const latest = res?.data?.scans?.[0];
        if (latest) {
          const raw = Number(latest.overall_score ?? latest.result?.overallScore ?? 0);
          if (!Number.isNaN(raw)) {
            setLiveAtsScore(Math.round(raw));
          }
        }
      })
      .catch(() => {
        // Keep fallback score silently if scan history is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [normalizedRole, user, location.pathname]);

  const initials = getInitials(
    user?.fullName || user?.displayName || user?.name || user?.email?.split('@')[0]
  );
  const displayName =
    user?.fullName ||
    user?.displayName ||
    user?.name ||
    (user?.email ? user.email.split('@')[0] : config.portalLabel);
  const displayEmail = user?.email || user?.userEmail || '';
  const avatarPhoto = user?.photoURL || user?.avatarUrl || user?.picture || null;

  const resolvedScore =
    scoreValue ??
    (normalizedRole === 'CANDIDATE' ? liveAtsScore : null) ??
    user?.atsScore ??
    user?.overall_score ??
    user?.employabilityScore ??
    config.scoreCard.defaultValue;

  const palette = isDark
    ? {
        bg: 'rgba(18, 22, 10, 0.78)',
        border: 'rgba(255, 255, 255, 0.12)',
        textPrimary: 'var(--text-primary)',
        textSecondary: 'var(--text-secondary)',
        textMuted: 'var(--text-muted)',
        searchBg: 'rgba(255, 255, 255, 0.07)',
        hoverBg: 'rgba(255, 255, 255, 0.07)',
        activeBg: 'linear-gradient(180deg, rgba(163, 230, 53, 0.22) 0%, rgba(107, 138, 58, 0.13) 100%)',
        activeBorder: '1px solid rgba(163, 230, 53, 0.28)',
        activeShadow: '0 6px 18px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
        activeText: '#A3E635',
        accent: '#6B8A3A',
        cardBg: 'rgba(255, 255, 255, 0.05)',
        pillBg: 'rgba(255, 255, 255, 0.05)',
        pillActiveBg: 'rgba(255, 255, 255, 0.14)',
        pillActiveText: 'var(--text-primary)',
        avatarBg: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
      }
    : {
        bg: 'rgba(255, 255, 255, 0.78)',
        border: 'rgba(61, 80, 22, 0.12)',
        textPrimary: 'var(--text-primary)',
        textSecondary: 'var(--text-secondary)',
        textMuted: 'var(--text-muted)',
        searchBg: 'rgba(61, 80, 22, 0.06)',
        hoverBg: 'rgba(61, 80, 22, 0.05)',
        activeBg: 'linear-gradient(180deg, rgba(255, 255, 255, 0.96) 0%, rgba(235, 242, 223, 0.88) 100%)',
        activeBorder: '1px solid rgba(61, 80, 22, 0.16)',
        activeShadow: '0 6px 18px rgba(61, 80, 22, 0.12), inset 0 1px 0 rgba(255, 255, 255, 1)',
        activeText: 'var(--primary)',
        accent: 'var(--primary)',
        cardBg: 'rgba(255, 255, 255, 0.72)',
        pillBg: 'rgba(61, 80, 22, 0.05)',
        pillActiveBg: 'rgba(255, 255, 255, 0.95)',
        pillActiveText: 'var(--text-primary)',
        avatarBg: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
      };

  const filteredMenuItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return config.menuItems;
    return config.menuItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [config.menuItems, searchQuery]);

  const filteredBottomItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return config.bottomItems;
    return config.bottomItems.filter((item) => item.label.toLowerCase().includes(q));
  }, [config.bottomItems, searchQuery]);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const handleQuickAction = () => {
    const qa = config.quickAction;
    if (qa.type === 'resume-check') {
      if (location.pathname === '/candidate/dashboard') {
        document.getElementById('resume-upload-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        navigate('/candidate/dashboard');
        setTimeout(() => {
          document.getElementById('resume-upload-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 350);
      }
    } else if (qa.to) {
      navigate(qa.to);
    }
    onClose?.();
  };

  const handleSearchKeyDown = (e) => {
    if (e.key === 'Enter' && searchQuery.trim()) {
      const first = filteredMenuItems[0] || filteredBottomItems[0];
      if (first) {
        navigate(first.to);
        setSearchQuery('');
        onClose?.();
      }
    }
  };

  const renderNavLink = ({ to, label, icon: Icon }, collapsed) => (
    <NavLink
      key={`${to}-${label}`}
      to={to}
      onClick={() => onClose?.()}
      title={collapsed ? label : undefined}
      id={`sidebar-nav-${normalizedRole.toLowerCase()}-${label.toLowerCase().replace(/\s+/g, '-')}`}
      style={({ isActive }) => ({
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'flex-start',
        gap: collapsed ? 0 : 12,
        padding: collapsed ? '10px 0' : '9px 12px',
        borderRadius: 12,
        fontSize: 13.5,
        fontWeight: isActive ? 700 : 500,
        textDecoration: 'none',
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        background: isActive ? palette.activeBg : 'transparent',
        border: isActive ? palette.activeBorder : '1px solid transparent',
        boxShadow: isActive ? palette.activeShadow : 'none',
        backdropFilter: isActive ? 'blur(14px) saturate(180%)' : 'none',
        WebkitBackdropFilter: isActive ? 'blur(14px) saturate(180%)' : 'none',
        color: isActive ? palette.activeText : palette.textSecondary,
      })}
      onMouseEnter={(e) => {
        const isCurrent = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));
        if (!isCurrent) {
          e.currentTarget.style.background = palette.hoverBg;
        }
      }}
      onMouseLeave={(e) => {
        const isCurrent = location.pathname === to || (to !== '/' && location.pathname.startsWith(to));
        if (!isCurrent) {
          e.currentTarget.style.background = 'transparent';
        }
      }}
    >
      {({ isActive }) => (
        <>
          <Icon
            size={18}
            strokeWidth={isActive ? 2 : 1.75}
            style={{
              flexShrink: 0,
              color: isActive ? palette.activeText : palette.textMuted,
            }}
          />
          {!collapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>}
        </>
      )}
    </NavLink>
  );

  const renderContent = (collapsed, isMobile = false) => {
    const QuickIcon = config.quickAction.icon;

    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: '100%',
          background: 'transparent',
          color: palette.textPrimary,
        }}
      >
        {/* ── 1. Brand Logo Header ─────────────────────────────── */}
        <div
          style={{
            height: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: collapsed ? 'center' : 'space-between',
            padding: collapsed ? '0 10px' : '0 16px',
            flexShrink: 0,
          }}
        >
          <div
            onClick={() => {
              navigate(config.menuItems[0].to);
              onClose?.();
            }}
            style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', minWidth: 0 }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                flexShrink: 0,
                background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(61,80,22,0.28)',
              }}
            >
              <Sparkles size={15} color="#fff" strokeWidth={2.2} />
            </div>
            {!collapsed && (
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 15, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, color: palette.textPrimary }}>
                  HireGenius{' '}
                  <span
                    style={{
                      background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                    }}
                  >
                    AI
                  </span>
                </div>
                <div style={{ fontSize: 10, fontWeight: 600, color: palette.textMuted, letterSpacing: '0.04em', textTransform: 'uppercase', marginTop: 1 }}>
                  {config.portalLabel}
                </div>
              </div>
            )}
          </div>

          {isMobile && (
            <button
              onClick={onClose}
              aria-label="Close sidebar"
              id="sidebar-mobile-close-btn"
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                border: `1px solid ${palette.border}`,
                background: 'transparent',
                color: palette.textSecondary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>

        {/* ── 2. Notification Bell + Search Bar Row ────────────── */}
        {!collapsed && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '4px 16px 12px',
              flexShrink: 0,
            }}
          >
            <div style={{ flexShrink: 0 }}>
              <NotificationsDropdown align="left" />
            </div>
            <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
              <Search
                size={15}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: palette.textMuted,
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search"
                aria-label="Search menu"
                id="sidebar-search-input"
                style={{
                  width: '100%',
                  height: 36,
                  paddingLeft: 34,
                  paddingRight: 10,
                  borderRadius: 10,
                  border: '1px solid transparent',
                  background: palette.searchBg,
                  color: palette.textPrimary,
                  fontSize: 13,
                  outline: 'none',
                  transition: 'border-color 0.15s',
                }}
                onFocus={(e) => { e.currentTarget.style.borderColor = 'var(--secondary)'; }}
                onBlur={(e) => { e.currentTarget.style.borderColor = 'transparent'; }}
              />
            </div>
          </div>
        )}

        {/* ── 3. Quick Action Row (like "Scan QR Code") ────────── */}
        <div style={{ padding: collapsed ? '0 10px 8px' : '0 16px 10px', flexShrink: 0 }}>
          <button
            onClick={handleQuickAction}
            title={config.quickAction.label}
            id="sidebar-quick-action-btn"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: collapsed ? 'center' : 'flex-start',
              gap: 11,
              padding: collapsed ? '9px 0' : '8px 10px',
              borderRadius: 10,
              border: 'none',
              background: 'transparent',
              color: palette.textPrimary,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.15s ease',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = palette.hoverBg; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
          >
            <QuickIcon size={18} strokeWidth={1.85} style={{ flexShrink: 0, color: palette.textSecondary }} />
            {!collapsed && <span style={{ whiteSpace: 'nowrap' }}>{config.quickAction.label}</span>}
          </button>
        </div>

        {/* ── 4. Scrollable MENU + Bottom Utility Links ────────── */}
        <nav
          aria-label="Sidebar navigation"
          className="no-scrollbar"
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: collapsed ? '4px 10px' : '4px 16px',
            scrollbarWidth: 'none',
          }}
        >
          {!collapsed && (
            <p
              style={{
                fontSize: 11,
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.07em',
                color: palette.textMuted,
                padding: '6px 12px 6px',
              }}
            >
              Menu
            </p>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filteredMenuItems.map((item) => renderNavLink(item, collapsed))}
          </div>

          {/* Divider */}
          <div style={{ height: 1, background: palette.border, margin: '14px 4px' }} />

          {/* Bottom utility links (like Ask TAI & Profile) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {filteredBottomItems.map((item) => renderNavLink(item, collapsed))}
          </div>
        </nav>

        {/* ── 5. Score Card + Theme Toggle + User Profile Footer ─ */}
        <div
          style={{
            padding: collapsed ? '10px 10px 12px' : '10px 16px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            flexShrink: 0,
          }}
        >
          {/* Score / Readiness Card */}
          {!collapsed && (
            <div
              onClick={() => {
                navigate(config.scoreCard.to);
                onClose?.();
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  navigate(config.scoreCard.to);
                  onClose?.();
                }
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '10px 12px',
                borderRadius: 12,
                border: `1px solid ${palette.border}`,
                background: palette.cardBg,
                cursor: 'pointer',
                transition: 'border-color 0.15s ease',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--secondary)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.borderColor = palette.border; }}
            >
              <CircularScoreRing value={resolvedScore} max={config.scoreCard.max} isDark={isDark} />
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: '0.06em',
                    color: palette.textMuted,
                    textTransform: 'uppercase',
                  }}
                >
                  {config.scoreCard.title}
                </div>
                <div style={{ fontSize: 15, fontWeight: 800, color: palette.textPrimary, marginTop: 2 }}>
                  {resolvedScore}{' '}
                  <span style={{ fontSize: 12.5, fontWeight: 500, color: palette.textMuted }}>
                    / {config.scoreCard.max}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Light / Dark Segmented Pill Toggle */}
          {!collapsed ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                padding: 3,
                borderRadius: 10,
                border: `1px solid ${palette.border}`,
                background: palette.pillBg,
                gap: 3,
              }}
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                id="sidebar-theme-light"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '6px 8px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: !isDark ? 600 : 500,
                  background: !isDark ? palette.pillActiveBg : 'transparent',
                  color: !isDark ? palette.pillActiveText : palette.textMuted,
                  boxShadow: !isDark ? '0 1px 3px rgba(0,0,0,0.08)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <Sun size={14} />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                id="sidebar-theme-dark"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  padding: '6px 8px',
                  borderRadius: 7,
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: 12.5,
                  fontWeight: isDark ? 600 : 500,
                  background: isDark ? palette.pillActiveBg : 'transparent',
                  color: isDark ? palette.pillActiveText : palette.textMuted,
                  boxShadow: isDark ? '0 1px 3px rgba(0,0,0,0.25)' : 'none',
                  transition: 'all 0.15s ease',
                }}
              >
                <Moon size={14} />
                <span>Dark</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTheme(isDark ? 'light' : 'dark')}
              title={isDark ? 'Switch to Light mode' : 'Switch to Dark mode'}
              style={{
                width: 36,
                height: 36,
                margin: '0 auto',
                borderRadius: 9,
                border: `1px solid ${palette.border}`,
                background: palette.pillBg,
                color: palette.textSecondary,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              {isDark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          )}

          {/* User Profile Footer */}
          {collapsed ? (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 8,
                paddingTop: 4,
              }}
            >
              <div
                title={displayName}
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  background: palette.avatarBg,
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {avatarPhoto ? (
                  <img src={avatarPhoto} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                id="sidebar-logout-collapsed"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  color: palette.textMuted,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                paddingTop: 4,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  flexShrink: 0,
                  background: palette.avatarBg,
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {avatarPhoto ? (
                  <img src={avatarPhoto} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  initials
                )}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span
                    style={{
                      fontSize: 13.5,
                      fontWeight: 700,
                      color: palette.textPrimary,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {displayName}
                  </span>
                  <span
                    title="Verified account"
                    style={{
                      width: 15,
                      height: 15,
                      borderRadius: '50%',
                      background: '#16A34A',
                      color: '#fff',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Check size={10} strokeWidth={3} />
                  </span>
                </div>
                <p
                  style={{
                    fontSize: 12,
                    color: palette.textMuted,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    marginTop: 1,
                  }}
                >
                  {displayEmail}
                </p>
              </div>

              <button
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                id="sidebar-logout-btn"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  color: palette.textSecondary,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                  transition: 'background 0.15s, color 0.15s',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'rgba(239, 68, 68, 0.10)';
                  e.currentTarget.style.color = '#EF4444';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                  e.currentTarget.style.color = palette.textSecondary;
                }}
              >
                <LogOut size={17} />
              </button>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Mobile floating Apple-glass menu trigger (only on < md when drawer is closed) */}
      {!isOpen && onOpen && (
        <button
          type="button"
          onClick={onOpen}
          aria-label="Open navigation menu"
          id="sidebar-mobile-open-btn"
          className="md:hidden fixed z-40 flex items-center gap-2"
          style={{
            bottom: 'max(18px, env(safe-area-inset-bottom))',
            right: 18,
            padding: '11px 16px',
            borderRadius: 999,
            background: palette.bg,
            border: `1px solid ${palette.border}`,
            backdropFilter: 'blur(24px) saturate(185%)',
            WebkitBackdropFilter: 'blur(24px) saturate(185%)',
            boxShadow: '0 8px 28px rgba(0, 0, 0, 0.20), inset 0 1px 0 rgba(255, 255, 255, 0.45)',
            color: palette.textPrimary,
            fontSize: 13,
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)' }} />
          Menu
        </button>
      )}

      {/* Mobile backdrop */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 md:hidden"
            style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(3px)' }}
            onClick={onClose}
          />
        )}
      </AnimatePresence>

      {/* Desktop rail spacer so main content stays stable while sidebar slides out on hover */}
      <div className="hidden md:block flex-shrink-0" style={{ width: 68 }} aria-hidden="true" />

      {/* Desktop sidebar — collapsed rail by default, glides out on hover */}
      <motion.aside
        initial={false}
        animate={{ width: desktopCollapsed ? 68 : 260 }}
        transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="hidden md:flex flex-col fixed left-0 top-0 h-screen z-45"
        style={{
          borderRight: `1px solid ${palette.border}`,
          background: palette.bg,
          backdropFilter: 'blur(28px) saturate(190%)',
          WebkitBackdropFilter: 'blur(28px) saturate(190%)',
          boxShadow: desktopCollapsed
            ? 'inset -1px 0 0 rgba(255,255,255,0.18)'
            : '10px 0 36px rgba(0, 0, 0, 0.14), inset -1px 0 0 rgba(255,255,255,0.22)',
        }}
        aria-label={`${config.portalLabel} navigation`}
      >
        {renderContent(desktopCollapsed, false)}
      </motion.aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="fixed top-0 left-0 z-50 h-full w-[280px] max-w-[85vw] flex flex-col md:hidden"
            style={{
              borderRight: `1px solid ${palette.border}`,
              background: palette.bg,
              backdropFilter: 'blur(28px) saturate(190%)',
              WebkitBackdropFilter: 'blur(28px) saturate(190%)',
              boxShadow: '8px 0 32px rgba(0,0,0,0.18)',
            }}
          >
            {renderContent(false, true)}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
};

export default DashboardSidebar;
