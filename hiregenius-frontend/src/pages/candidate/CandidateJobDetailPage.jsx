import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, MapPin, DollarSign, Clock, Briefcase, GraduationCap,
  CheckCircle2, XCircle, AlertTriangle, FileText, Download, RefreshCw,
  Building2, Calendar, ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import jobsService from '../../services/jobsService';
import candidatesService from '../../services/candidatesService';
import applicationsService from '../../services/applicationsService';
import { formatDeadlineLabel } from './CandidateJobsPage';

const SectionBox = ({ title, subtitle, icon: Icon, children }) => (
  <div style={{ padding: 20, borderRadius: 20, background: 'var(--bg-elevated)', border: '1px solid rgba(148,163,184,0.20)', boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
      {Icon && (
        <div style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
          <Icon size={16} />
        </div>
      )}
      <div>
        <h2 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</h2>
        {subtitle && <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

const CandidateJobDetailPage = () => {
  const { id } = useParams();
  const [job, setJob] = useState(null);
  const [profile, setProfile] = useState(null);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const [jobRes, profRes, appsRes] = await Promise.all([
          jobsService.getJobById(id),
          candidatesService.getMyProfile().catch(() => null),
          applicationsService.getMyApplications().catch(() => ({ data: { applications: [] } })),
        ]);
        if (cancelled) return;
        setJob(jobRes?.data || null);
        setProfile(profRes?.data || profRes || null);
        const apps = appsRes?.data?.applications || appsRes?.data || [];
        setAlreadyApplied(apps.some((a) => Number(a.job_id) === Number(id)));
      } catch (err) {
        if (!cancelled) {
          toast.error(err.response?.data?.message || 'Unable to load job details');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  const handleApply = async () => {
    if (!agreedTerms) {
      toast.error('Please agree to the terms and conditions first');
      return;
    }
    setApplying(true);
    try {
      await applicationsService.applyToJob(id);
      setAlreadyApplied(true);
      toast.success(`Successfully applied to ${job.title}!`);
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Application failed');
    } finally {
      setApplying(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 64, textAlign: 'center', color: 'var(--text-muted)' }}>
        <RefreshCw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block' }} />
        Loading job details...
      </div>
    );
  }

  if (!job) {
    return (
      <div style={{ padding: 64, textAlign: 'center' }}>
        <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>Job not found</p>
        <Link to="/candidate/jobs" style={{ color: '#38bdf8', fontSize: 13, fontWeight: 700 }}>← Back to Jobs</Link>
      </div>
    );
  }

  const elig = job.eligibility || {};
  const hasElig =
    (elig.qualifications?.length > 0) ||
    (elig.passing_years?.length > 0) ||
    (elig.min_marks?.length > 0) ||
    (elig.streams?.length > 0) ||
    elig.backlogs_allowed !== undefined ||
    elig.education_gap_allowed !== undefined ||
    elig.relocation_required !== undefined;

  const steps = Array.isArray(job.hiring_process) ? job.hiring_process : [];
  const more = job.more_details || {};
  const hasMore =
    more.service_agreement ||
    more.blocking_period ||
    more.deposit_required ||
    more.certificate_submission ||
    (more.custom_fields?.length > 0);

  const deadlineInfo = formatDeadlineLabel(job.application_deadline);
  const isOpen = job.status === 'OPEN';
  const resumeName = profile?.resume_original_name || profile?.resumeName || (profile?.resume_path ? 'Uploaded Resume' : null);

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: 'clamp(16px, 3vw, 28px)', paddingBottom: 48 }}>
      {/* Top Breadcrumb */}
      <Link to="/candidate/jobs" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 700, color: 'var(--primary)', textDecoration: 'none', marginBottom: 16 }}>
        <ArrowLeft size={15} /> {job.job_code || `JOB-${job.id}`} · Back to Jobs
      </Link>

      <div className="candidate-detail-grid" style={{ display: 'grid', gap: 22, alignItems: 'start' }}>
        {/* Left Main Content */}
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Hero Drive Card */}
          <div style={{ borderRadius: 22, background: 'var(--bg-elevated)', border: '1px solid rgba(148,163,184,0.20)', boxShadow: '0 8px 30px rgba(0,0,0,0.06)', overflow: 'hidden' }}>
            <div style={{ height: 4, background: 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)' }} />
            <div style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                    {job.job_code || `JOB-${job.id}`} {job.job_type ? `· ${job.job_type}` : ''}
                  </p>
                  <h1 style={{ fontSize: 'clamp(22px, 3vw, 28px)', fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 6 }}>
                    {job.title}
                  </h1>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Building2 size={14} style={{ color: '#38bdf8' }} /> {job.company}</span>
                    {job.location && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><MapPin size={14} style={{ color: '#34d399' }} /> {job.location}</span>}
                    {job.salary && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><DollarSign size={14} style={{ color: '#fbbf24' }} /> {job.salary}</span>}
                    {job.shift && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Clock size={14} style={{ color: '#a78bfa' }} /> {job.shift}</span>}
                    {job.openings_count && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Briefcase size={14} /> {job.openings_count}</span>}
                  </div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 800, padding: '5px 12px', borderRadius: 999, background: isOpen ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)', color: isOpen ? '#34d399' : '#ef4444', border: `1px solid ${isOpen ? 'rgba(52,211,153,0.30)' : 'rgba(239,68,68,0.30)'}` }}>
                  {isOpen ? '● OPEN' : 'CLOSED'}
                </span>
              </div>

              {deadlineInfo && (
                <p style={{ marginTop: 14, fontSize: 12, fontWeight: 700, color: deadlineInfo.expired ? '#ef4444' : '#f59e0b', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={13} /> {deadlineInfo.text}
                </p>
              )}
            </div>
          </div>

          {/* Are you eligible? */}
          {hasElig && (
            <SectionBox title="Are you eligible?" subtitle="Compare your profile with the drive requirements" icon={GraduationCap}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, padding: 14, borderRadius: 14, background: 'var(--card-row-bg)', border: '1px solid var(--border)', marginBottom: 14 }}>
                {elig.qualifications?.length > 0 && (
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Qualification</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {elig.qualifications.map((q) => (
                        <span key={q} style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>{q}</span>
                      ))}
                    </div>
                  </div>
                )}
                {elig.passing_years?.length > 0 && (
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Year of Passing</p>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {elig.passing_years.map((y) => (
                        <span key={y} style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>{y}</span>
                      ))}
                    </div>
                  </div>
                )}
                {elig.min_marks?.length > 0 && (
                  <div>
                    <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Minimum Marks</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                      {elig.min_marks.map((m, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-primary)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{m.label}</span>
                          <strong>{m.percentage}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {elig.streams?.length > 0 && (
                <div style={{ marginBottom: 14 }}>
                  <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Eligible Streams</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {elig.streams.map((st) => (
                      <span key={st} style={{ fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 8, background: 'var(--card-row-bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{st}</span>
                    ))}
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Employability Score</p>
                  <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 3 }}>
                    {elig.min_employability_score ? `Min ${elig.min_employability_score}%` : 'No minimum for this drive'}
                  </p>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Backlogs</p>
                  <p style={{ fontSize: 12, fontWeight: 700, color: elig.backlogs_allowed ? '#34d399' : '#ef4444', marginTop: 3, display: 'flex', alignItems: 'center', gap: 4 }}>
                    {elig.backlogs_allowed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                    {elig.backlogs_allowed ? 'Allowed' : 'Not allowed'}
                  </p>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Gap in Education</p>
                  <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 3 }}>
                    {elig.education_gap_allowed ? 'Allowed' : 'Not allowed'}
                  </p>
                </div>
                <div style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                  <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Relocation</p>
                  <p style={{ fontSize: 12, fontWeight: 700, color: elig.relocation_required ? '#f59e0b' : 'var(--text-primary)', marginTop: 3 }}>
                    {elig.relocation_required ? 'Required' : 'Not required'}
                  </p>
                </div>
              </div>
            </SectionBox>
          )}

          {/* Hiring Process */}
          {(steps.length > 0 || job.interview_date || job.interview_mode) && (
            <SectionBox title="Hiring Process" subtitle="What to expect after your application is accepted" icon={Calendar}>
              {steps.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 12 }}>
                  {steps.map((s, idx) => (
                    <div key={idx} style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                      <span style={{ display: 'inline-flex', width: 22, height: 22, borderRadius: '50%', background: 'rgba(56,189,248,0.16)', color: '#38bdf8', fontSize: 11, fontWeight: 800, alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
                        {s.step || idx + 1}
                      </span>
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{s.title}</p>
                      {s.description && <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4, lineHeight: 1.5 }}>{s.description}</p>}
                    </div>
                  ))}
                </div>
              )}
              {(job.interview_date || job.interview_mode) && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                  {job.interview_date && (
                    <div style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Interview Date</p>
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{job.interview_date}</p>
                    </div>
                  )}
                  {job.interview_mode && (
                    <div style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                      <p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Interview Mode</p>
                      <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{job.interview_mode}</p>
                    </div>
                  )}
                </div>
              )}
            </SectionBox>
          )}

          {/* Skills they want */}
          <SectionBox title="Skills they want" subtitle="Core skills listed for this role" icon={Briefcase}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
              {Array.isArray(job.skills) && job.skills.map((s) => (
                <span key={s} style={{ fontSize: 12, fontWeight: 700, padding: '5px 13px', borderRadius: 999, background: 'rgba(107,138,58,0.12)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.25)' }}>
                  {s}
                </span>
              ))}
            </div>
          </SectionBox>

          {/* More details */}
          {hasMore && (
            <SectionBox title="More details" subtitle="Terms and additional criteria" icon={ShieldCheck}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 12 }}>
                {more.service_agreement && <div><p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Service Agreement</p><p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{more.service_agreement}</p></div>}
                {more.blocking_period && <div><p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Blocking Period</p><p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{more.blocking_period}</p></div>}
                {more.deposit_required && <div><p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Deposit</p><p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{more.deposit_required}</p></div>}
                {more.certificate_submission && <div><p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>Certificate Submission</p><p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{more.certificate_submission}</p></div>}
                {(more.custom_fields || []).map((cf, i) => (
                  <div key={i}><p style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{cf.label}</p><p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{cf.value}</p></div>
                ))}
              </div>
            </SectionBox>
          )}

          {/* About Company, Important Note & Job Description */}
          <SectionBox title="About Company & Job Description" subtitle="Role context and detailed responsibilities" icon={FileText}>
            {job.important_note && (
              <div style={{ padding: 14, borderRadius: 14, background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.32)', marginBottom: 14 }}>
                <p style={{ fontSize: 12, fontWeight: 800, color: '#fbbf24', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                  <AlertTriangle size={14} /> Important note
                </p>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{job.important_note}</p>
              </div>
            )}

            {job.about_company && (
              <div style={{ marginBottom: 14 }}>
                <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>About {job.company}</p>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{job.about_company}</p>
              </div>
            )}

            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
              {job.description}
            </div>

            {job.description_pdf_name && (
              <a
                href={jobsService.getDescriptionPdfUrl(job.id)}
                target="_blank"
                rel="noopener noreferrer"
                style={{ marginTop: 14, padding: '12px 16px', borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', textDecoration: 'none', color: 'var(--text-primary)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <FileText size={18} style={{ color: '#34d399' }} />
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 700 }}>Job description</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{job.description_pdf_name}</p>
                  </div>
                </div>
                <Download size={16} style={{ color: '#38bdf8' }} />
              </a>
            )}
          </SectionBox>
        </div>

        {/* Right Sticky Apply Card */}
        <div className="candidate-apply-sidebar" style={{ borderRadius: 22, background: 'var(--bg-elevated)', border: '1px solid rgba(148,163,184,0.22)', boxShadow: '0 10px 32px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <div style={{ height: 4, background: 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)' }} />
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <h3 style={{ fontSize: 17, fontWeight: 900, color: 'var(--text-primary)' }}>Apply for this role</h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>Check your fit and submit your application.</p>
            </div>

            <div>
              <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Resume</p>
              {resumeName ? (
                <div style={{ padding: '11px 14px', borderRadius: 12, background: 'rgba(16,185,129,0.10)', border: '1px solid rgba(52,211,153,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                    <FileText size={15} style={{ color: '#34d399', flexShrink: 0 }} />
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{resumeName}</span>
                  </div>
                  <CheckCircle2 size={15} style={{ color: '#34d399', flexShrink: 0 }} />
                </div>
              ) : (
                <Link to="/candidate/profile" style={{ display: 'block', padding: '11px 14px', borderRadius: 12, background: 'rgba(245,158,11,0.10)', border: '1px solid rgba(245,158,11,0.28)', color: '#fbbf24', fontSize: 12, fontWeight: 700, textDecoration: 'none' }}>
                  Upload resume in Profile first →
                </Link>
              )}
            </div>

            {alreadyApplied ? (
              <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(16,185,129,0.14)', border: '1px solid rgba(52,211,153,0.32)', color: '#34d399', fontSize: 13, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                <CheckCircle2 size={16} /> Application Submitted
              </div>
            ) : (
              <>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  <input type="checkbox" checked={agreedTerms} onChange={(e) => setAgreedTerms(e.target.checked)} style={{ marginTop: 2 }} />
                  <span>I agree to the drive terms and conditions and confirm my profile details are accurate.</span>
                </label>

                <button
                  type="button"
                  disabled={!isOpen || !agreedTerms || applying}
                  onClick={handleApply}
                  style={{
                    width: '100%',
                    padding: '12px 18px',
                    borderRadius: 12,
                    fontSize: 14,
                    fontWeight: 800,
                    border: 'none',
                    cursor: (!isOpen || !agreedTerms || applying) ? 'not-allowed' : 'pointer',
                    background: (!isOpen || !agreedTerms || applying) ? 'rgba(148,163,184,0.22)' : 'linear-gradient(135deg, #3D5016, #6B8A3A)',
                    color: (!isOpen || !agreedTerms || applying) ? 'var(--text-muted)' : '#fff',
                    boxShadow: (!isOpen || !agreedTerms || applying) ? 'none' : '0 4px 16px rgba(61,80,22,0.40)',
                  }}
                >
                  {applying ? 'Applying...' : isOpen ? 'Apply Now' : 'Drive Closed'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      <style>{`
        .candidate-detail-grid {
          grid-template-columns: 1fr;
        }
        @media (min-width: 920px) {
          .candidate-detail-grid {
            grid-template-columns: minmax(0, 1fr) 330px;
          }
          .candidate-apply-sidebar {
            position: sticky;
            top: 20px;
          }
        }
      `}</style>
    </div>
  );
};

export default CandidateJobDetailPage;
