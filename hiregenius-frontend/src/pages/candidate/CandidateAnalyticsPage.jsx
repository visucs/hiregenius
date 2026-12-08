import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart3,
  FileText,
  MessageSquare,
  Target,
  TrendingUp,
  RefreshCw,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
} from 'recharts';
import applicationsService from '../../services/applicationsService';
import interviewsService from '../../services/interviewsService';
import atsService from '../../services/atsService';

const STAGE_META = [
  { key: 'APPLIED', label: 'Applied', color: '#60a5fa' },
  { key: 'SCREENING', label: 'Screening', color: '#34d399' },
  { key: 'SHORTLISTED', label: 'Shortlisted', color: '#a3e635' },
  { key: 'INTERVIEW', label: 'Interview', color: '#f59e0b' },
  { key: 'HIRED', label: 'Hired', color: '#10b981' },
  { key: 'REJECTED', label: 'Rejected', color: '#ef4444' },
];

const cardStyle = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 18,
  padding: 'clamp(16px, 2.5vw, 22px)',
};

const CandidateAnalyticsPage = () => {
  const [loading, setLoading] = useState(true);
  const [applications, setApplications] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [scans, setScans] = useState([]);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [appsRes, intRes, scansRes] = await Promise.allSettled([
        applicationsService.getMyApplications(),
        interviewsService.getCandidateInterviews(),
        atsService.getMyScans({ page: 1, limit: 20 }),
      ]);

      if (appsRes.status === 'fulfilled') {
        const list = appsRes.value?.data?.applications || appsRes.value?.data || [];
        setApplications(Array.isArray(list) ? list : []);
      }
      if (intRes.status === 'fulfilled') {
        const list = intRes.value?.data?.interviews || intRes.value?.data || [];
        setInterviews(Array.isArray(list) ? list : []);
      }
      if (scansRes.status === 'fulfilled') {
        const list = scansRes.value?.data?.scans || [];
        setScans(Array.isArray(list) ? list : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const latestAtsScore = useMemo(() => {
    if (scans.length === 0) return 0;
    const raw = Number(scans[0].overall_score ?? scans[0].result?.overallScore ?? 0);
    return Number.isNaN(raw) ? 0 : Math.round(raw);
  }, [scans]);

  const avgAtsScore = useMemo(() => {
    if (scans.length === 0) return 0;
    const sum = scans.reduce((acc, s) => acc + Number(s.overall_score ?? s.result?.overallScore ?? 0), 0);
    return Math.round(sum / scans.length);
  }, [scans]);

  const atsTrendData = useMemo(() => {
    return [...scans]
      .reverse()
      .map((s, idx) => ({
        name: s.created_at
          ? new Date(s.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
          : `Scan ${idx + 1}`,
        score: Math.round(Number(s.overall_score ?? s.result?.overallScore ?? 0)),
      }));
  }, [scans]);

  const stageCounts = useMemo(() => {
    const counts = {};
    STAGE_META.forEach((s) => {
      counts[s.key] = 0;
    });
    applications.forEach((app) => {
      const st = String(app.status || 'APPLIED').toUpperCase();
      counts[st] = (counts[st] || 0) + 1;
    });
    return STAGE_META.map((s) => ({
      stage: s.label,
      count: counts[s.key] || 0,
      color: s.color,
    }));
  }, [applications]);

  const kpis = [
    {
      label: 'Total Applications',
      value: applications.length,
      icon: FileText,
      color: '#3D5016',
      sub: 'Submitted roles',
    },
    {
      label: 'Scheduled Interviews',
      value: interviews.length,
      icon: MessageSquare,
      color: '#6B8A3A',
      sub: 'Upcoming & completed',
    },
    {
      label: 'Latest ATS Score',
      value: `${latestAtsScore}/100`,
      icon: Target,
      color: '#16A34A',
      sub: `Avg: ${avgAtsScore}/100`,
    },
    {
      label: 'Resume Scans',
      value: scans.length,
      icon: TrendingUp,
      color: '#B07B28',
      sub: 'Total ATS checks',
    },
  ];

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(16px, 3vw, 28px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 13,
              background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              flexShrink: 0,
            }}
          >
            <BarChart3 size={20} />
          </div>
          <div>
            <h1 style={{ fontSize: 'clamp(18px, 2.5vw, 24px)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Candidate Analytics
            </h1>
            <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
              Track your ATS resume performance, application pipeline, and interview progress
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadAnalytics}
          disabled={loading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '9px 14px',
            borderRadius: 10,
            border: '1px solid var(--border)',
            background: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
            fontSize: 13,
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: 14 }}>
        {kpis.map(({ label, value, icon: Icon, color, sub }, idx) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: idx * 0.05 }}
            style={cardStyle}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>{label}</span>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  background: `${color}18`,
                  color,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={16} />
              </div>
            </div>
            <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.1 }}>{value}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-muted)', marginTop: 5 }}>{sub}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 18 }}>
        {/* ATS Score Trend */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>ATS Score Trend</h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Score progression across your resume scans</p>
            </div>
            <Link
              to="/candidate/resume-score"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
            >
              New Scan <ArrowRight size={13} />
            </Link>
          </div>

          {atsTrendData.length === 0 ? (
            <div style={{ height: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No ATS scans yet. Run a Resume Score check to see your trend.
            </div>
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <AreaChart data={atsTrendData}>
                  <defs>
                    <linearGradient id="atsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6B8A3A" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#6B8A3A" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip />
                  <Area type="monotone" dataKey="score" stroke="#3D5016" strokeWidth={2.5} fill="url(#atsGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Application Pipeline */}
        <div style={cardStyle}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Application Pipeline</h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Status breakdown across your applications</p>
            </div>
            <Link
              to="/candidate/applications"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--primary)', textDecoration: 'none' }}
            >
              View All <ArrowRight size={13} />
            </Link>
          </div>

          {applications.length === 0 ? (
            <div style={{ height: 220, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
              No applications submitted yet.
            </div>
          ) : (
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={stageCounts}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="stage" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} />
                  <Tooltip />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                    {stageCounts.map((entry) => (
                      <Cell key={entry.stage} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Quick Summary Footer */}
      <div style={{ ...cardStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CheckCircle2 size={18} style={{ color: '#16A34A' }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
            Keep your resume updated in Resume Builder to improve your ATS match score.
          </span>
        </div>
        <Link
          to="/candidate/resume-builder"
          style={{
            padding: '8px 14px',
            borderRadius: 10,
            background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
            color: '#fff',
            fontSize: 12.5,
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Open Resume Builder
        </Link>
      </div>
    </div>
  );
};

export default CandidateAnalyticsPage;
