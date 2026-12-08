import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Edit2, Users, MapPin, DollarSign, Clock, Briefcase,
  GraduationCap, AlertTriangle, CheckCircle2, XCircle, Calendar, Building2, FileText, Download,
} from 'lucide-react';
import jobsService from '../../services/jobsService';

const SectionCard = ({ title, subtitle, icon: Icon, children }) => (
  <div style={{ padding: 16, borderRadius: 16, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
      {Icon && (
        <div style={{ width: 30, height: 30, borderRadius: 9, background: 'rgba(107,138,58,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
          <Icon size={15} />
        </div>
      )}
      <div>
        <p style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)' }}>{title}</p>
        {subtitle && <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{subtitle}</p>}
      </div>
    </div>
    {children}
  </div>
);

const JobDetailModal = ({ viewingJob, onClose, onEdit, StatusBadge }) => {
  if (!viewingJob) return null;

  const elig = viewingJob.eligibility || {};
  const hasElig =
    (elig.qualifications?.length > 0) ||
    (elig.passing_years?.length > 0) ||
    (elig.min_marks?.length > 0) ||
    (elig.streams?.length > 0) ||
    elig.backlogs_allowed !== undefined ||
    elig.education_gap_allowed !== undefined ||
    elig.relocation_required !== undefined;

  const steps = Array.isArray(viewingJob.hiring_process) ? viewingJob.hiring_process : [];
  const more = viewingJob.more_details || {};
  const hasMore =
    more.service_agreement ||
    more.blocking_period ||
    more.deposit_required ||
    more.certificate_submission ||
    (more.custom_fields?.length > 0);

  return (
    <AnimatePresence>
      <>
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 20 }}
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(10px, 3vw, 20px)', pointerEvents: 'none' }}
        >
          <div style={{ width: '100%', maxWidth: 760, maxHeight: '90vh', overflowY: 'auto', borderRadius: 24, background: 'var(--bg-elevated)', border: '1px solid var(--border)', boxShadow: '0 32px 96px rgba(0,0,0,0.32)', pointerEvents: 'auto' }}>
            <div style={{ height: 3, background: 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)', borderRadius: '24px 24px 0 0' }} />

            {/* Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--primary)' }}>
                    {viewingJob.job_code || `JOB #${viewingJob.id}`}
                  </span>
                  {StatusBadge && <StatusBadge status={viewingJob.status} />}
                  {viewingJob.job_type && (
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'var(--card-row-bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>
                      {viewingJob.job_type}
                    </span>
                  )}
                </div>
                <h2 style={{ fontSize: 21, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 4 }}>
                  {viewingJob.title}
                </h2>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Building2 size={12} /> {viewingJob.company}</span>
                  {viewingJob.location && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {viewingJob.location}</span>}
                  {viewingJob.salary && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><DollarSign size={12} /> {viewingJob.salary}</span>}
                  {viewingJob.shift && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> {viewingJob.shift}</span>}
                  {viewingJob.openings_count && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Briefcase size={12} /> {viewingJob.openings_count}</span>}
                </div>
                {viewingJob.application_deadline && (
                  <p style={{ marginTop: 8, fontSize: 12, fontWeight: 700, color: '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Calendar size={12} /> Deadline: {new Date(viewingJob.application_deadline).toLocaleString()}
                  </p>
                )}
              </div>
              <button onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--card-row-bg)', border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <X size={16} />
              </button>
            </div>

            <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Eligibility Section */}
              {hasElig && (
                <SectionCard title="Eligibility Criteria" subtitle="Qualification, passing year, marks & drive rules" icon={GraduationCap}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 12 }}>
                    {elig.qualifications?.length > 0 && (
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 5 }}>Qualification</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {elig.qualifications.map((q) => (
                            <span key={q} style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>{q}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {elig.passing_years?.length > 0 && (
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 5 }}>Year of Passing</p>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                          {elig.passing_years.map((y) => (
                            <span key={y} style={{ fontSize: 11, fontWeight: 700, padding: '3px 9px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}>{y}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {elig.min_marks?.length > 0 && (
                      <div>
                        <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 5 }}>Minimum Marks</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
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
                    <div style={{ marginBottom: 12 }}>
                      <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 5 }}>Eligible Streams</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                        {elig.streams.map((st) => (
                          <span key={st} style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 8, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{st}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 8 }}>
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 10, fontWeight: 700 }}>BACKLOGS</span>
                      <span style={{ fontWeight: 700, color: elig.backlogs_allowed ? '#34d399' : '#ef4444', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        {elig.backlogs_allowed ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
                        {elig.backlogs_allowed ? 'Allowed' : 'Not allowed'}
                      </span>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 10, fontWeight: 700 }}>EDUCATION GAP</span>
                      <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{elig.education_gap_allowed ? 'Allowed' : 'Not allowed'}</span>
                    </div>
                    <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 12 }}>
                      <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 10, fontWeight: 700 }}>RELOCATION</span>
                      <span style={{ fontWeight: 700, color: elig.relocation_required ? '#f59e0b' : 'var(--text-primary)' }}>{elig.relocation_required ? 'Required' : 'Not required'}</span>
                    </div>
                    {elig.gender_preference && (
                      <div style={{ padding: '8px 10px', borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)', fontSize: 12 }}>
                        <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: 10, fontWeight: 700 }}>GENDER PREFERENCE</span>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{elig.gender_preference}</span>
                      </div>
                    )}
                  </div>
                </SectionCard>
              )}

              {/* Hiring Process */}
              {(steps.length > 0 || viewingJob.interview_date || viewingJob.interview_mode) && (
                <SectionCard title="Hiring Process" subtitle="Rounds & interview schedule" icon={Calendar}>
                  {steps.length > 0 && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10, marginBottom: 10 }}>
                      {steps.map((s, idx) => (
                        <div key={idx} style={{ padding: 10, borderRadius: 10, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
                          <span style={{ fontSize: 10, fontWeight: 800, color: 'var(--primary)' }}>STEP {s.step || idx + 1}</span>
                          <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginTop: 2 }}>{s.title}</p>
                          {s.description && <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{s.description}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                  {(viewingJob.interview_date || viewingJob.interview_mode) && (
                    <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text-secondary)' }}>
                      {viewingJob.interview_date && <span><strong>Interview Date:</strong> {viewingJob.interview_date}</span>}
                      {viewingJob.interview_mode && <span><strong>Mode:</strong> {viewingJob.interview_mode}</span>}
                    </div>
                  )}
                </SectionCard>
              )}

              {/* Skills */}
              <div>
                <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8 }}>Skills They Want</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {Array.isArray(viewingJob.skills) && viewingJob.skills.map((s) => (
                    <span key={s} style={{ fontSize: 12, fontWeight: 600, padding: '4px 12px', borderRadius: 999, background: 'rgba(107,138,58,0.12)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)' }}>
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              {/* More Details */}
              {hasMore && (
                <SectionCard title="More Details" subtitle="Terms, agreements & additional attributes">
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
                    {more.service_agreement && <div><span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>SERVICE AGREEMENT</span><p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{more.service_agreement}</p></div>}
                    {more.blocking_period && <div><span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>BLOCKING PERIOD</span><p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{more.blocking_period}</p></div>}
                    {more.deposit_required && <div><span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>DEPOSIT</span><p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{more.deposit_required}</p></div>}
                    {more.certificate_submission && <div><span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>CERTIFICATE SUBMISSION</span><p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{more.certificate_submission}</p></div>}
                    {(more.custom_fields || []).map((cf, i) => (
                      <div key={i}><span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{cf.label}</span><p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>{cf.value}</p></div>
                    ))}
                  </div>
                </SectionCard>
              )}

              {/* Important Note */}
              {viewingJob.important_note && (
                <div style={{ padding: 14, borderRadius: 14, background: 'rgba(245,158,11,0.10)', border: '1px solid rgba(245,158,11,0.30)' }}>
                  <p style={{ fontSize: 12, fontWeight: 800, color: '#d97706', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                    <AlertTriangle size={14} /> Important Note
                  </p>
                  <p style={{ fontSize: 12, color: 'var(--text-primary)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{viewingJob.important_note}</p>
                </div>
              )}

              {/* About Company */}
              {viewingJob.about_company && (
                <div>
                  <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>About Company</p>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, background: 'var(--card-row-bg)', padding: 14, borderRadius: 12, border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}>
                    {viewingJob.about_company}
                  </div>
                </div>
              )}

              {/* Description */}
              <div>
                <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Job Description</p>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, background: 'var(--card-row-bg)', padding: 14, borderRadius: 12, border: '1px solid var(--border)', whiteSpace: 'pre-wrap' }}>
                  {viewingJob.description}
                </div>
              </div>

              {/* Attached Job Description PDF */}
              {viewingJob.description_pdf_name && (
                <a
                  href={jobsService.getDescriptionPdfUrl(viewingJob.id)}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ padding: '12px 16px', borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', textDecoration: 'none', color: 'var(--text-primary)' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <FileText size={18} style={{ color: 'var(--primary)' }} />
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 700 }}>Job Description PDF</p>
                      <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>{viewingJob.description_pdf_name}</p>
                    </div>
                  </div>
                  <Download size={16} style={{ color: 'var(--primary)' }} />
                </a>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: '14px 24px', background: 'var(--card-row-bg)', borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap' }}>
              <button onClick={onClose} style={{ padding: '10px 18px', borderRadius: 11, fontSize: 13, fontWeight: 700, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)', cursor: 'pointer' }}>
                Close
              </button>
              <Link to={`/recruiter/candidates?jobId=${viewingJob.id}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 11, fontSize: 13, fontWeight: 700, background: 'rgba(96,165,250,0.12)', color: '#60a5fa', border: '1px solid rgba(96,165,250,0.25)', textDecoration: 'none' }}>
                <Users size={13} /> View Applicants
              </Link>
              <button
                onClick={() => {
                  const j = viewingJob;
                  onClose();
                  onEdit(j);
                }}
                style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '10px 18px', borderRadius: 11, fontSize: 13, fontWeight: 700, background: 'rgba(107,138,58,0.12)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.25)', cursor: 'pointer' }}
              >
                <Edit2 size={13} /> Edit Job
              </button>
            </div>
          </div>
        </motion.div>
      </>
    </AnimatePresence>
  );
};

export default JobDetailModal;
