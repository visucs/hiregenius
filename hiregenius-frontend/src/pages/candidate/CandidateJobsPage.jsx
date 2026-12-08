import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase, Search, MapPin, DollarSign, GraduationCap, Calendar,
  Clock, ArrowRight, RefreshCw, CheckCircle2, Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jobsService from '../../services/jobsService';
import applicationsService from '../../services/applicationsService';

export function formatDeadlineLabel(deadline) {
  if (!deadline) return null;
  const target = new Date(deadline).getTime();
  if (Number.isNaN(target)) return null;
  const diff = target - Date.now();
  if (diff <= 0) {
    const days = Math.max(1, Math.floor(Math.abs(diff) / (1000 * 60 * 60 * 24)));
    return { text: `Expired ${days}d ago`, expired: true };
  }
  const totalHours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(totalHours / 24);
  const hours = totalHours % 24;
  if (days > 0) return { text: `Ends in ${days}d ${hours}h`, expired: false };
  const mins = Math.floor((diff / (1000 * 60)) % 60);
  return { text: `Ends in ${String(hours).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`, expired: false };
}

const CandidateJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        jobsService.getPublicJobs({ limit: 50 }),
        applicationsService.getMyApplications().catch(() => ({ data: { applications: [] } })),
      ]);
      const list = jobsRes?.data?.jobs || [];
      const apps = appsRes?.data?.applications || appsRes?.data || [];
      setJobs(list);
      setAppliedJobIds(new Set(apps.map((a) => Number(a.job_id))));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load job drives');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const isApplied = appliedJobIds.has(Number(job.id));
      if (activeTab === 'APPLIED' && !isApplied) return false;
      if (activeTab === 'OPEN' && job.status !== 'OPEN') return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const skillsText = Array.isArray(job.skills) ? job.skills.join(' ').toLowerCase() : '';
      return (
        (job.title || '').toLowerCase().includes(q) ||
        (job.company || '').toLowerCase().includes(q) ||
        (job.location || '').toLowerCase().includes(q) ||
        (job.job_code || '').toLowerCase().includes(q) ||
        skillsText.includes(q)
      );
    });
  }, [jobs, appliedJobIds, activeTab, searchQuery]);

  const tabs = [
    { id: 'ALL', label: `All Drives (${jobs.length})` },
    { id: 'OPEN', label: `Open (${jobs.filter((j) => j.status === 'OPEN').length})` },
    { id: 'APPLIED', label: `Applied Drives (${appliedJobIds.size})` },
  ];

  return (
    <div style={{ minHeight: '100%', paddingBottom: 48 }}>
      {/* Hero Band */}
      <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(150deg, #18280a 0%, #0c1505 55%, #0f1e06 100%)', padding: 'clamp(22px, 3vw, 32px) clamp(16px, 4vw, 36px)' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(107,138,58,0.12) 1.5px, transparent 1.5px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1240, margin: '0 auto', position: 'relative', zIndex: 1, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#a3e635', background: 'rgba(107,138,58,0.16)', padding: '4px 12px', borderRadius: 999, border: '1px solid rgba(107,138,58,0.32)', marginBottom: 10 }}>
              <Sparkles size={11} /> Live Job Drives
            </span>
            <h1 style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 900, color: '#f8fafc', letterSpacing: '-0.03em' }}>
              Explore Jobs
            </h1>
            <p style={{ fontSize: 13, color: 'rgba(203,213,225,0.82)', marginTop: 4 }}>
              Browse open roles, check eligibility criteria, and apply directly with your resume.
            </p>
          </div>
          <button
            onClick={loadData}
            disabled={loading}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '10px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.18)', color: '#f8fafc', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div style={{ maxWidth: 1240, margin: '0 auto', padding: '20px clamp(16px, 4vw, 36px) 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {tabs.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 11,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: 'pointer',
                    background: active ? 'rgba(107,138,58,0.16)' : 'var(--bg-elevated)',
                    color: active ? 'var(--primary)' : 'var(--text-muted)',
                    border: active ? '1px solid rgba(107,138,58,0.35)' : '1px solid var(--border)',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div style={{ position: 'relative', minWidth: 'min(100%, 300px)', flex: '0 1 340px' }}>
            <Search size={15} style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search drives by role, company, or skills..."
              style={{
                width: '100%',
                height: 42,
                paddingLeft: 38,
                paddingRight: 14,
                borderRadius: 12,
                fontSize: 13,
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border)',
                color: 'var(--text-primary)',
                outline: 'none',
                boxSizing: 'border-box',
              }}
            />
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div style={{ padding: 64, textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
            <RefreshCw size={20} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block' }} />
            Loading available drives...
          </div>
        ) : filteredJobs.length === 0 ? (
          <div style={{ padding: 56, textAlign: 'center', borderRadius: 20, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <Briefcase size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 10px' }} />
            <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>No matching job drives found</p>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>Try adjusting your search or filter tab.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: 18 }}>
            {filteredJobs.map((job, idx) => {
              const elig = job.eligibility || {};
              const quals = Array.isArray(elig.qualifications) && elig.qualifications.length > 0 ? elig.qualifications.join(', ') : (job.experience || 'Open to all');
              const years = Array.isArray(elig.passing_years) && elig.passing_years.length > 0 ? elig.passing_years.join(', ') : (job.work_mode || 'Flexible');
              const deadlineInfo = formatDeadlineLabel(job.application_deadline);
              const isApplied = appliedJobIds.has(Number(job.id));
              const isOpen = job.status === 'OPEN';

              return (
                <motion.div
                  key={job.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.04, 0.25) }}
                  style={{
                    borderRadius: 20,
                    background: 'var(--bg-elevated)',
                    border: '1px solid rgba(148,163,184,0.20)',
                    boxShadow: '0 6px 24px rgba(0,0,0,0.06)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                  }}
                >
                  <div style={{ height: 3, background: isOpen ? 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)' : 'linear-gradient(90deg, #ef4444, #f97316)' }} />
                  <div style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', flex: 1, gap: 14 }}>
                    {/* Card Top */}
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                      <div style={{ minWidth: 0 }}>
                        <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '0.04em', marginBottom: 4 }}>
                          {job.job_code || `JOB-${job.id}`}
                        </p>
                        <h3 style={{ fontSize: 17, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {job.title}
                        </h3>
                        <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', marginTop: 2 }}>
                          {job.company}
                        </p>
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: '4px 10px',
                          borderRadius: 999,
                          flexShrink: 0,
                          background: isOpen ? 'rgba(16,185,129,0.14)' : 'rgba(239,68,68,0.14)',
                          color: isOpen ? '#34d399' : '#ef4444',
                          border: `1px solid ${isOpen ? 'rgba(52,211,153,0.30)' : 'rgba(239,68,68,0.30)'}`,
                        }}
                      >
                        {isOpen ? '● OPEN' : 'CLOSED'}
                      </span>
                    </div>

                    {/* 2x2 Info Grid matching screenshot */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, padding: '12px', borderRadius: 14, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={10} /> Location
                        </p>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                          {job.location || 'Remote'}
                        </p>
                      </div>
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <DollarSign size={10} /> Salary
                        </p>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>
                          {job.salary || 'As per standards'}
                        </p>
                      </div>
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <GraduationCap size={10} /> Qualification
                        </p>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {quals}
                        </p>
                      </div>
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Calendar size={10} /> {elig.passing_years?.length ? 'Passing Year' : 'Work Mode'}
                        </p>
                        <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {years}
                        </p>
                      </div>
                    </div>

                    {/* Footer: Deadline / Applied + Know more -> */}
                    <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 4 }}>
                      <div style={{ fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5, color: deadlineInfo ? (deadlineInfo.expired ? '#ef4444' : '#f59e0b') : 'var(--text-muted)' }}>
                        {isApplied ? (
                          <span style={{ color: '#34d399', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <CheckCircle2 size={13} /> Applied
                          </span>
                        ) : deadlineInfo ? (
                          <><Clock size={13} /> {deadlineInfo.text}</>
                        ) : (
                          <><Calendar size={13} /> {new Date(job.created_at || Date.now()).toLocaleDateString()}</>
                        )}
                      </div>

                      <Link
                        to={`/candidate/jobs/${job.id}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '8px 16px',
                          borderRadius: 11,
                          fontSize: 12,
                          fontWeight: 800,
                          textDecoration: 'none',
                          background: 'linear-gradient(135deg, #3D5016, #6B8A3A)',
                          color: '#fff',
                          border: '1px solid rgba(163,230,53,0.28)',
                          boxShadow: '0 4px 16px rgba(61,80,22,0.40)',
                          transition: 'all 0.16s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, #4a631b, #7ea144)';
                          e.currentTarget.style.transform = 'translateY(-1px)';
                          e.currentTarget.style.boxShadow = '0 6px 20px rgba(107,138,58,0.50)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.background = 'linear-gradient(135deg, #3D5016, #6B8A3A)';
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = '0 4px 16px rgba(61,80,22,0.40)';
                        }}
                      >
                        Know more <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CandidateJobsPage;
