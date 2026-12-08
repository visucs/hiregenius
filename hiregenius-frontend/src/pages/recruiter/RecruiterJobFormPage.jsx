import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Briefcase, ArrowLeft, Plus, Trash2, CheckCircle2, AlertCircle,
  GraduationCap, GitBranch, FileText, ShieldCheck, Layers, X,
  RefreshCw, Upload, ChevronDown, MapPin, DollarSign, Clock, Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { selectUser } from '../../features/auth/authSlice';
import jobsService from '../../services/jobsService';

const IS = {
  width: '100%',
  minHeight: 44,
  padding: '10px 14px',
  borderRadius: 12,
  fontSize: 13,
  background: 'rgba(15, 23, 42, 0.04)',
  border: '1px solid rgba(148, 163, 184, 0.25)',
  color: 'var(--text-primary)',
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
};

const ThemedSelect = ({ value, onChange, options }) => {
  const [open, setOpen] = useState(false);

  return (
    <div style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        style={{
          ...IS,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <span>{value}</span>
        <ChevronDown size={15} style={{ color: 'var(--text-muted)', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
      </button>
      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 60,
            borderRadius: 12,
            background: 'var(--bg-elevated)',
            border: '1px solid var(--border)',
            boxShadow: '0 14px 34px rgba(0,0,0,0.32)',
            overflow: 'hidden',
          }}
        >
          {options.map((opt) => {
            const optVal = typeof opt === 'string' ? opt : opt.value;
            const optLabel = typeof opt === 'string' ? opt : opt.label;
            const selected = value === optVal;
            return (
              <button
                key={optVal}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onChange(optVal);
                  setOpen(false);
                }}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  textAlign: 'left',
                  fontSize: 13,
                  fontWeight: selected ? 700 : 500,
                  background: selected ? 'rgba(107,138,58,0.18)' : 'transparent',
                  color: selected ? 'var(--primary)' : 'var(--text-primary)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <span>{optLabel}</span>
                {selected && <CheckCircle2 size={13} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const TogglePill = ({ label, checked, onChange }) => (
  <button
    type="button"
    onClick={() => onChange(!checked)}
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      gap: 10,
      padding: '9px 14px',
      borderRadius: 12,
      fontSize: 13,
      fontWeight: 600,
      cursor: 'pointer',
      background: checked ? 'rgba(107,138,58,0.14)' : 'var(--card-row-bg)',
      color: checked ? 'var(--primary)' : 'var(--text-secondary)',
      border: checked ? '1px solid rgba(107,138,58,0.35)' : '1px solid var(--border)',
      transition: 'all 0.15s ease',
    }}
  >
    <span
      style={{
        width: 32,
        height: 18,
        borderRadius: 999,
        background: checked ? 'var(--primary)' : 'var(--border)',
        position: 'relative',
        transition: 'background 0.15s ease',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 2,
          left: checked ? 16 : 2,
          width: 14,
          height: 14,
          borderRadius: '50%',
          background: '#fff',
          transition: 'left 0.15s ease',
        }}
      />
    </span>
    {label}
  </button>
);

const Field = ({ label, error, children }) => (
  <div>
    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: 7 }}>
      {label}
    </label>
    {children}
    {error && (
      <p style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#ef4444', marginTop: 6, fontWeight: 600 }}>
        <AlertCircle size={11} />{error}
      </p>
    )}
  </div>
);

const STEP_ACCENTS = {
  1: { color: '#10b981', bg: 'rgba(16, 185, 129, 0.12)', border: 'rgba(16, 185, 129, 0.30)', grad: 'linear-gradient(90deg, #059669, #34d399)' },
  2: { color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.30)', grad: 'linear-gradient(90deg, #0284c7, #38bdf8)' },
  3: { color: '#a78bfa', bg: 'rgba(167, 139, 250, 0.12)', border: 'rgba(167, 139, 250, 0.30)', grad: 'linear-gradient(90deg, #7c3aed, #a78bfa)' },
  4: { color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.12)', border: 'rgba(245, 158, 11, 0.30)', grad: 'linear-gradient(90deg, #d97706, #fbbf24)' },
  5: { color: '#2dd4bf', bg: 'rgba(45, 212, 191, 0.12)', border: 'rgba(45, 212, 191, 0.30)', grad: 'linear-gradient(90deg, #0d9488, #2dd4bf)' },
};

const SectionCard = ({ id, stepNum, title, subtitle, icon: Icon, children }) => {
  const accent = STEP_ACCENTS[stepNum] || STEP_ACCENTS[1];
  return (
    <motion.div
      id={id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      style={{
        scrollMarginTop: 24,
        borderRadius: 22,
        background: 'var(--bg-elevated)',
        border: '1px solid rgba(148, 163, 184, 0.20)',
        boxShadow: '0 8px 30px rgba(0,0,0,0.07)',
        overflow: 'hidden',
      }}
    >
      <div style={{ height: 3.5, background: accent.grad }} />
      <div style={{ padding: '20px 24px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottom: '1px solid rgba(148, 163, 184, 0.16)' }}>
          <div style={{ width: 40, height: 40, borderRadius: 12, background: accent.bg, border: `1px solid ${accent.border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: accent.color, flexShrink: 0 }}>
            {Icon && <Icon size={18} />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 10, fontWeight: 800, padding: '2px 9px', borderRadius: 999, background: accent.bg, color: accent.color, border: `1px solid ${accent.border}` }}>
                STEP {stepNum}
              </span>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>{title}</h2>
            </div>
            {subtitle && <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtitle}</p>}
          </div>
        </div>
        {children}
      </div>
    </motion.div>
  );
};

const DynamicTagInput = ({ value = [], onChange, placeholder, suggestions = [] }) => {
  const [input, setInput] = useState('');
  const add = (item) => {
    const trimmed = (item ?? input).trim();
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    if (item === undefined) setInput('');
  };

  return (
    <div>
      {value.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 9 }}>
          {value.map((tag) => (
            <span key={tag} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, padding: '5px 11px', borderRadius: 999, background: 'rgba(107,138,58,0.14)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.25)' }}>
              {tag}
              <button type="button" onClick={() => onChange(value.filter((v) => v !== tag))} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: 0, display: 'flex' }}>
                <X size={11} />
              </button>
            </span>
          ))}
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              add();
            }
          }}
          placeholder={placeholder}
          style={{ ...IS, flex: 1 }}
        />
        <button type="button" onClick={() => add()} style={{ padding: '0 18px', borderRadius: 12, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.14)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.25)', cursor: 'pointer' }}>
          Add
        </button>
      </div>
      {suggestions.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
          {suggestions.filter((s) => !value.includes(s)).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              style={{ fontSize: 11, padding: '4px 10px', borderRadius: 999, background: 'var(--card-row-bg)', border: '1px dashed var(--border)', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const emptyFormState = (defaultCompany = '') => ({
  title: '',
  job_code: '',
  company: defaultCompany,
  location: '',
  salary: '',
  experience: '',
  job_type: 'Full-time',
  work_mode: 'Work from Office',
  shift: 'Day',
  openings_count: '',
  application_deadline: '',
  skills: [],
  interview_date: '',
  interview_mode: 'Online',
  important_note: '',
  about_company: '',
  description: '',
  eligibility: {
    qualifications: [],
    passing_years: [],
    min_marks: [],
    min_employability_score: '',
    backlogs_allowed: false,
    education_gap_allowed: true,
    relocation_required: false,
    streams: [],
    gender_preference: 'Any',
  },
  hiring_process: [
    { step: 1, title: 'Profile Shortlisting', description: '' },
  ],
  more_details: {
    service_agreement: 'No service agreement',
    blocking_period: '',
    deposit_required: 'Not required',
    certificate_submission: 'Not required',
    custom_fields: [],
  },
});

const RecruiterJobFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const loggedInUser = useSelector(selectUser);

  const [form, setForm] = useState(() => emptyFormState(loggedInUser?.company || ''));
  const [errors, setErrors] = useState({});
  const [loadingJob, setLoadingJob] = useState(isEdit);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pdfFile, setPdfFile] = useState(null);
  const [existingPdfName, setExistingPdfName] = useState('');
  const [removeExistingPdf, setRemoveExistingPdf] = useState(false);
  const [activeSection, setActiveSection] = useState('section-step-1');

  useEffect(() => {
    const sectionIds = [
      'section-step-1',
      'section-step-2',
      'section-step-3',
      'section-step-4',
      'section-step-5',
    ];

    const handleScroll = () => {
      let current = sectionIds[0];
      for (const secId of sectionIds) {
        const el = document.getElementById(secId);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= 240) {
          current = secId;
        }
      }
      setActiveSection(current);
    };

    // Capture phase catches scroll events from any scrollable container (window, main, or shell div)
    document.addEventListener('scroll', handleScroll, true);
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      document.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!isEdit) {
      setForm(emptyFormState(loggedInUser?.company || ''));
      setLoadingJob(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingJob(true);
      try {
        const res = await jobsService.getJobById(id);
        const job = res?.data;
        if (!job || cancelled) return;
        setErrors({});
        setPdfFile(null);
        setRemoveExistingPdf(false);
        setExistingPdfName(job.description_pdf_name || '');
        const elig = job.eligibility || {};
        const more = job.more_details || {};
        setForm({
          title: job.title || '',
          job_code: job.job_code || '',
          company: job.company || '',
          location: job.location || '',
          salary: job.salary || '',
          experience: job.experience || '',
          job_type: job.job_type || 'Full-time',
          work_mode: job.work_mode || 'Work from Office',
          shift: job.shift || 'Day',
          openings_count: job.openings_count || '',
          application_deadline: job.application_deadline
            ? new Date(job.application_deadline).toISOString().slice(0, 16)
            : '',
          skills: Array.isArray(job.skills) ? job.skills : [],
          interview_date: job.interview_date || '',
          interview_mode: job.interview_mode || 'Online',
          important_note: job.important_note || '',
          about_company: job.about_company || '',
          description: job.description || '',
          eligibility: {
            qualifications: elig.qualifications || [],
            passing_years: elig.passing_years || [],
            min_marks: elig.min_marks || [],
            min_employability_score: elig.min_employability_score ?? '',
            backlogs_allowed: elig.backlogs_allowed ?? false,
            education_gap_allowed: elig.education_gap_allowed ?? true,
            relocation_required: elig.relocation_required ?? false,
            streams: elig.streams || [],
            gender_preference: elig.gender_preference || 'Any',
          },
          hiring_process: Array.isArray(job.hiring_process) && job.hiring_process.length > 0
            ? job.hiring_process
            : [{ step: 1, title: 'Profile Shortlisting', description: '' }],
          more_details: {
            service_agreement: more.service_agreement || 'No service agreement',
            blocking_period: more.blocking_period || '',
            deposit_required: more.deposit_required || 'Not required',
            certificate_submission: more.certificate_submission || 'Not required',
            custom_fields: more.custom_fields || [],
          },
        });
      } catch (err) {
        toast.error(err.response?.data?.message || 'Failed to load job details');
        navigate('/recruiter/jobs');
      } finally {
        if (!cancelled) setLoadingJob(false);
      }
    })();

    return () => { cancelled = true; };
  }, [id, isEdit, loggedInUser?.company, navigate]);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));
  const setElig = (key, val) => setForm((prev) => ({ ...prev, eligibility: { ...prev.eligibility, [key]: val } }));
  const setMore = (key, val) => setForm((prev) => ({ ...prev, more_details: { ...prev.more_details, [key]: val } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title || form.title.trim().length < 3) nextErrors.title = 'Title must be at least 3 characters';
    if (!form.company || form.company.trim().length < 2) nextErrors.company = 'Company is required';
    if (!form.location || form.location.trim().length < 2) nextErrors.location = 'Location is required';
    if (!form.skills || form.skills.length < 1) nextErrors.skills = 'At least one skill is required';
    if (!form.description || form.description.trim().length < 10) nextErrors.description = 'Description must be at least 10 characters';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      toast.error('Please fill in all required fields');
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    const cleanedSteps = (form.hiring_process || [])
      .filter((s) => s.title && s.title.trim())
      .map((s, idx) => ({
        step: idx + 1,
        title: s.title.trim(),
        description: s.description?.trim() || null,
      }));

    const cleanedMarks = (form.eligibility.min_marks || []).filter((m) => m.label?.trim() && m.percentage?.trim());
    const cleanedCustom = (form.more_details.custom_fields || []).filter((c) => c.label?.trim() && c.value?.trim());

    const payload = {
      title: form.title.trim(),
      job_code: form.job_code.trim() || null,
      company: form.company.trim(),
      location: form.location.trim(),
      salary: form.salary.trim() || null,
      experience: form.experience.trim() || null,
      job_type: form.job_type.trim() || null,
      work_mode: form.work_mode.trim() || null,
      shift: form.shift.trim() || null,
      openings_count: form.openings_count.trim() || null,
      application_deadline: form.application_deadline ? new Date(form.application_deadline).toISOString() : null,
      skills: form.skills,
      interview_date: form.interview_date.trim() || null,
      interview_mode: form.interview_mode.trim() || null,
      important_note: form.important_note.trim() || null,
      about_company: form.about_company.trim() || null,
      description: form.description.trim(),
      eligibility: {
        ...form.eligibility,
        min_marks: cleanedMarks,
        min_employability_score:
          form.eligibility.min_employability_score === '' || form.eligibility.min_employability_score === null
            ? null
            : Number(form.eligibility.min_employability_score),
      },
      hiring_process: cleanedSteps.length > 0 ? cleanedSteps : null,
      more_details: {
        ...form.more_details,
        custom_fields: cleanedCustom,
      },
    };

    try {
      let savedJobId = id;
      if (isEdit) {
        const res = await jobsService.updateJob(id, payload);
        savedJobId = res?.data?.id || id;
        if (removeExistingPdf && !pdfFile) {
          await jobsService.deleteDescriptionPdf(savedJobId);
        }
        if (pdfFile) {
          await jobsService.uploadDescriptionPdf(savedJobId, pdfFile);
        }
        toast.success(`Job "${res?.data?.title || payload.title}" updated successfully!`);
      } else {
        const res = await jobsService.createJob({ ...payload, status: 'OPEN' });
        savedJobId = res?.data?.id;
        if (pdfFile && savedJobId) {
          await jobsService.uploadDescriptionPdf(savedJobId, pdfFile);
        }
        toast.success(`Job "${res?.data?.title || payload.title}" published successfully!`);
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Failed to save job');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loadingJob) {
    return (
      <div style={{ padding: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--text-muted)' }}>
        <RefreshCw size={18} className="animate-spin" /> Loading job details...
      </div>
    );
  }

  const checklist = [
    { id: 'section-step-1', stepNum: 1, label: 'Role Overview & Skills', done: form.title.trim().length >= 3 && form.company.trim().length >= 2 && form.location.trim().length >= 2 && form.skills.length > 0 },
    { id: 'section-step-2', stepNum: 2, label: 'Eligibility Criteria', done: form.eligibility.qualifications.length > 0 || form.eligibility.streams.length > 0 },
    { id: 'section-step-3', stepNum: 3, label: 'Hiring Process Rounds', done: form.hiring_process.some((s) => s.title?.trim()) },
    { id: 'section-step-4', stepNum: 4, label: 'Terms & Policies', done: Boolean(form.more_details.service_agreement || form.more_details.blocking_period) },
    { id: 'section-step-5', stepNum: 5, label: 'Job Description & PDF', done: form.description.trim().length >= 10 },
  ];

    const scrollToSection = (sectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div style={{ minHeight: '100%', paddingBottom: 48 }}>
      {/* Hero Header Band */}
      <div style={{ position: 'relative', overflow: 'hidden', background: 'linear-gradient(135deg, #0f172a 0%, #132a24 50%, #1e1b4b 100%)', padding: 'clamp(22px, 3vw, 34px) clamp(16px, 4vw, 36px)' }}>
        <div style={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(56,189,248,0.12) 1.5px, transparent 1.5px)', backgroundSize: '24px 24px', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: -80, right: '10%', width: 320, height: 320, borderRadius: '50%', background: 'radial-gradient(circle, rgba(16,185,129,0.18) 0%, transparent 65%)', pointerEvents: 'none' }} />
        <div style={{ maxWidth: 1220, margin: '0 auto', position: 'relative', zIndex: 1 }}>
          <Link to="/recruiter/jobs" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: '#38bdf8', textDecoration: 'none', marginBottom: 12 }}>
            <ArrowLeft size={14} /> Back to My Jobs
          </Link>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#34d399', background: 'rgba(16,185,129,0.15)', padding: '4px 12px', borderRadius: 999, border: '1px solid rgba(52,211,153,0.30)', marginBottom: 10 }}>
                <Sparkles size={11} /> Dynamic Drive Builder
              </span>
              <h1 style={{ fontSize: 'clamp(22px, 3.5vw, 30px)', fontWeight: 900, color: '#f8fafc', letterSpacing: '-0.03em' }}>
                {isEdit ? 'Edit Job Posting' : 'Create Dynamic Job Posting'}
              </h1>
              <p style={{ fontSize: 13, color: 'rgba(203,213,225,0.82)', marginTop: 4 }}>
                Configure role metadata, eligibility rules, selection rounds, policies, and JD PDF.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <form onSubmit={handleSubmit} className="job-form-grid" style={{ maxWidth: 1240, margin: '0 auto', padding: 'clamp(16px, 3vw, 28px)', display: 'grid', gap: 24, alignItems: 'start' }}>
        {/* Left Main Form Column */}
        <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 1. Basic & Drive Details */}
          <SectionCard id="section-step-1" stepNum={1} title="Role Overview & Skills" subtitle="Core job metadata, compensation, shift, and required skills" icon={Briefcase}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
              <Field label="Job Title / Role *" error={errors.title}>
                <input value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="e.g. Full Stack Engineer, Data Analyst" style={IS} />
              </Field>
              <Field label="Job / Drive Code">
                <input value={form.job_code} onChange={(e) => setField('job_code', e.target.value)} placeholder="e.g. JOB-ID-2704" style={IS} />
              </Field>
              <Field label="Company Name *" error={errors.company}>
                <input value={form.company} onChange={(e) => setField('company', e.target.value)} placeholder="e.g. Acme Tech" style={IS} />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
              <Field label="Location *" error={errors.location}>
                <input value={form.location} onChange={(e) => setField('location', e.target.value)} placeholder="e.g. Bengaluru / Remote" style={IS} />
              </Field>
              <Field label="Compensation / CTC">
                <input value={form.salary} onChange={(e) => setField('salary', e.target.value)} placeholder="e.g. Up to 8 LPA / 30k/mo" style={IS} />
              </Field>
              <Field label="Experience Required">
                <input value={form.experience} onChange={(e) => setField('experience', e.target.value)} placeholder="e.g. Fresher / 2-4 years" style={IS} />
              </Field>
              <Field label="Openings">
                <input value={form.openings_count} onChange={(e) => setField('openings_count', e.target.value)} placeholder="e.g. 5 to 6 openings" style={IS} />
              </Field>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
              <Field label="Job Type">
                <ThemedSelect
                  value={form.job_type}
                  onChange={(val) => setField('job_type', val)}
                  options={['Full-time', 'Internship', 'Internship + PPO', 'Contract', 'Part-time']}
                />
              </Field>
              <Field label="Work Mode">
                <ThemedSelect
                  value={form.work_mode}
                  onChange={(val) => setField('work_mode', val)}
                  options={['Work from Office', 'Remote', 'Hybrid']}
                />
              </Field>
              <Field label="Shift">
                <input value={form.shift} onChange={(e) => setField('shift', e.target.value)} placeholder="e.g. Morning / Day / Flexible" style={IS} />
              </Field>
              <Field label="Application Deadline">
                <input type="datetime-local" value={form.application_deadline} onChange={(e) => setField('application_deadline', e.target.value)} style={IS} />
              </Field>
            </div>

            <Field label="Required Skills *" error={errors.skills}>
              <DynamicTagInput
                value={form.skills}
                onChange={(val) => setField('skills', val)}
                placeholder="Add skill and press Enter (e.g. Java, Python, SQL, React)"
              />
            </Field>
          </SectionCard>

          {/* 2. Eligibility Criteria */}
          <SectionCard id="section-step-2" stepNum={2} title="Eligibility Criteria" subtitle="Qualifications, passing years, minimum marks, streams, and drive rules" icon={GraduationCap}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14 }}>
              <Field label="Qualifications">
                <DynamicTagInput
                  value={form.eligibility.qualifications}
                  onChange={(val) => setElig('qualifications', val)}
                  placeholder="e.g. BE/B.Tech"
                  suggestions={['BE/B.Tech', 'ME/M.Tech', 'MCA', 'BCA', 'B.Sc']}
                />
              </Field>
              <Field label="Year of Passing">
                <DynamicTagInput
                  value={form.eligibility.passing_years}
                  onChange={(val) => setElig('passing_years', val)}
                  placeholder="e.g. 2026"
                  suggestions={['2024', '2025', '2026', '2027']}
                />
              </Field>
            </div>

            <Field label="Minimum Marks Requirements">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(form.eligibility.min_marks || []).map((m, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      value={m.label}
                      onChange={(e) => {
                        const next = [...form.eligibility.min_marks];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setElig('min_marks', next);
                      }}
                      placeholder="Level (e.g. SSLC / 10th, PUC / Diploma, UG, PG)"
                      style={{ ...IS, flex: 2 }}
                    />
                    <input
                      value={m.percentage}
                      onChange={(e) => {
                        const next = [...form.eligibility.min_marks];
                        next[idx] = { ...next[idx], percentage: e.target.value };
                        setElig('min_marks', next);
                      }}
                      placeholder="e.g. 70%"
                      style={{ ...IS, flex: 1 }}
                    />
                    <button
                      type="button"
                      onClick={() => setElig('min_marks', form.eligibility.min_marks.filter((_, i) => i !== idx))}
                      style={{ width: 42, height: 42, borderRadius: 11, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setElig('min_marks', [...form.eligibility.min_marks, { label: '', percentage: '' }])}
                  style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.1)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)', cursor: 'pointer' }}
                >
                  <Plus size={13} /> Add Marks Criterion
                </button>
              </div>
            </Field>

            <Field label="Eligible Streams / Branches">
              <DynamicTagInput
                value={form.eligibility.streams}
                onChange={(val) => setElig('streams', val)}
                placeholder="e.g. Computer Science Engineering"
                suggestions={['Computer Science Engineering', 'AI - ML', 'Information Technology', 'Electronics and Communication', 'Any Stream']}
              />
            </Field>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <Field label="Min Employability Score">
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={form.eligibility.min_employability_score}
                  onChange={(e) => setElig('min_employability_score', e.target.value)}
                  placeholder="Leave blank if no minimum"
                  style={IS}
                />
              </Field>
              <Field label="Gender Preference">
                <ThemedSelect
                  value={form.eligibility.gender_preference}
                  onChange={(val) => setElig('gender_preference', val)}
                  options={[
                    { value: 'Any', label: 'Any / Male and female' },
                    { value: 'Male and female', label: 'Male and female' },
                    { value: 'Female only', label: 'Female only' },
                  ]}
                />
              </Field>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <TogglePill label="Backlogs Allowed" checked={Boolean(form.eligibility.backlogs_allowed)} onChange={(val) => setElig('backlogs_allowed', val)} />
              <TogglePill label="Education Gap Allowed" checked={Boolean(form.eligibility.education_gap_allowed)} onChange={(val) => setElig('education_gap_allowed', val)} />
              <TogglePill label="Relocation Required" checked={Boolean(form.eligibility.relocation_required)} onChange={(val) => setElig('relocation_required', val)} />
            </div>
          </SectionCard>

          {/* 3. Hiring Process */}
          <SectionCard id="section-step-3" stepNum={3} title="Hiring Process & Schedule" subtitle="Step-by-step selection rounds and interview mode" icon={GitBranch}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
              <Field label="Interview / Drive Date">
                <input value={form.interview_date} onChange={(e) => setField('interview_date', e.target.value)} placeholder="e.g. 09 Dec 2026" style={IS} />
              </Field>
              <Field label="Interview Mode">
                <ThemedSelect
                  value={form.interview_mode}
                  onChange={(val) => setField('interview_mode', val)}
                  options={[
                    { value: 'Online', label: 'Online' },
                    { value: 'Offline', label: 'Offline (In-Person)' },
                    { value: 'Hybrid', label: 'Hybrid' },
                  ]}
                />
              </Field>
            </div>

            <Field label="Hiring Rounds">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(form.hiring_process || []).map((step, idx) => (
                  <div key={idx} style={{ padding: 14, borderRadius: 14, background: 'var(--card-row-bg)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>Step {idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setField('hiring_process', form.hiring_process.filter((_, i) => i !== idx))}
                        style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
                      <input
                        value={step.title}
                        onChange={(e) => {
                          const next = [...form.hiring_process];
                          next[idx] = { ...next[idx], title: e.target.value };
                          setField('hiring_process', next);
                        }}
                        placeholder="Round Title (e.g. Round 1: Written Test)"
                        style={IS}
                      />
                      <input
                        value={step.description || ''}
                        onChange={(e) => {
                          const next = [...form.hiring_process];
                          next[idx] = { ...next[idx], description: e.target.value };
                          setField('hiring_process', next);
                        }}
                        placeholder="Details (Aptitude & Coding, venue, date)"
                        style={IS}
                      />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setField('hiring_process', [...form.hiring_process, { step: form.hiring_process.length + 1, title: '', description: '' }])}
                  style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.1)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)', cursor: 'pointer' }}
                >
                  <Plus size={13} /> Add Hiring Round
                </button>
              </div>
            </Field>
          </SectionCard>

          {/* 4. More Details & Policies */}
          <SectionCard id="section-step-4" stepNum={4} title="Terms, Policies & Custom Attributes" subtitle="Service agreement, blocking period, deposit, and any extra dynamic fields" icon={ShieldCheck}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
              <Field label="Service Agreement / Bond">
                <input value={form.more_details.service_agreement} onChange={(e) => setMore('service_agreement', e.target.value)} placeholder="e.g. No service agreement" style={IS} />
              </Field>
              <Field label="Blocking Period">
                <input value={form.more_details.blocking_period} onChange={(e) => setMore('blocking_period', e.target.value)} placeholder="e.g. 6 months" style={IS} />
              </Field>
              <Field label="Deposit">
                <input value={form.more_details.deposit_required} onChange={(e) => setMore('deposit_required', e.target.value)} placeholder="e.g. Not required" style={IS} />
              </Field>
              <Field label="Certificate Submission">
                <input value={form.more_details.certificate_submission} onChange={(e) => setMore('certificate_submission', e.target.value)} placeholder="e.g. Not required" style={IS} />
              </Field>
            </div>

            <Field label="Custom Dynamic Attributes">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {(form.more_details.custom_fields || []).map((cf, idx) => (
                  <div key={idx} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <input
                      value={cf.label}
                      onChange={(e) => {
                        const next = [...form.more_details.custom_fields];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setMore('custom_fields', next);
                      }}
                      placeholder="Field Name (e.g. Stipend / PPO)"
                      style={{ ...IS, flex: 1 }}
                    />
                    <input
                      value={cf.value}
                      onChange={(e) => {
                        const next = [...form.more_details.custom_fields];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setMore('custom_fields', next);
                      }}
                      placeholder="Value (e.g. Rs 30,000/month)"
                      style={{ ...IS, flex: 2 }}
                    />
                    <button
                      type="button"
                      onClick={() => setMore('custom_fields', form.more_details.custom_fields.filter((_, i) => i !== idx))}
                      style={{ width: 42, height: 42, borderRadius: 11, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setMore('custom_fields', [...form.more_details.custom_fields, { label: '', value: '' }])}
                  style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.1)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)', cursor: 'pointer' }}
                >
                  <Plus size={13} /> Add Custom Field
                </button>
              </div>
            </Field>
          </SectionCard>

          {/* 5. Description & Notes */}
          <SectionCard id="section-step-5" stepNum={5} title="Description, Company Context & PDF" subtitle="Detailed expectations, highlighted candidate instructions, and optional JD PDF" icon={FileText}>
            <Field label="Important Note (Highlighted Callout)">
              <textarea
                value={form.important_note}
                onChange={(e) => setField('important_note', e.target.value)}
                rows={3}
                placeholder="e.g. Attendance policy, in-person interview instructions, or relocation notice..."
                style={{ ...IS, resize: 'vertical', lineHeight: 1.5 }}
              />
            </Field>
            <Field label="About Company / Drive Context">
              <textarea
                value={form.about_company}
                onChange={(e) => setField('about_company', e.target.value)}
                rows={3}
                placeholder="Brief company overview, culture, or drive context..."
                style={{ ...IS, resize: 'vertical', lineHeight: 1.5 }}
              />
            </Field>
            <Field label="Job Description & Responsibilities *" error={errors.description}>
              <textarea
                value={form.description}
                onChange={(e) => setField('description', e.target.value)}
                rows={6}
                placeholder="Detailed responsibilities, work expectations, and requirements..."
                style={{ ...IS, resize: 'vertical', lineHeight: 1.6 }}
              />
            </Field>

            <Field label="Job Description PDF (Optional)">
              <div style={{ padding: 16, borderRadius: 14, background: 'var(--card-row-bg)', border: '1px dashed var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <div style={{ width: 40, height: 40, borderRadius: 11, background: 'rgba(107,138,58,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)', flexShrink: 0 }}>
                    <FileText size={18} />
                  </div>
                  <div style={{ minWidth: 0 }}>
                    <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {pdfFile ? pdfFile.name : (existingPdfName && !removeExistingPdf ? existingPdfName : 'Attach a detailed Job Description PDF (max 10 MB)')}
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {pdfFile ? `${(pdfFile.size / 1024).toFixed(1)} KB · Ready to upload` : 'PDF format (.pdf)'}
                    </p>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {(pdfFile || (existingPdfName && !removeExistingPdf)) && (
                    <button
                      type="button"
                      onClick={() => { setPdfFile(null); setRemoveExistingPdf(true); }}
                      style={{ padding: '8px 13px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', cursor: 'pointer' }}
                    >
                      Remove
                    </button>
                  )}
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 15px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.14)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.25)', cursor: 'pointer' }}>
                    <Upload size={13} /> {pdfFile || existingPdfName ? 'Replace PDF' : 'Choose PDF'}
                    <input
                      type="file"
                      accept="application/pdf,.pdf"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setPdfFile(file);
                          setRemoveExistingPdf(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </Field>
          </SectionCard>
        </div>

        {/* Right Sticky Live Summary & Actions Sidebar */}
        <div className="job-form-sidebar" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ borderRadius: 22, background: 'var(--bg-elevated)', border: '1px solid rgba(148, 163, 184, 0.22)', boxShadow: '0 10px 32px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
            <div style={{ height: 4, background: 'linear-gradient(90deg, #10b981, #38bdf8, #a78bfa)' }} />
            <div style={{ padding: 20 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#38bdf8' }}>
                  Live Preview
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, padding: '3px 9px', borderRadius: 999, background: 'rgba(16,185,129,0.14)', color: '#34d399', border: '1px solid rgba(52,211,153,0.28)' }}>
                  {checklist.filter((c) => c.done).length}/{checklist.length} Ready
                </span>
              </div>
              <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 4 }}>
                {form.job_code || 'DRIVE-CODE'}
              </p>
              <h3 style={{ fontSize: 19, fontWeight: 900, color: 'var(--text-primary)', letterSpacing: '-0.02em', marginBottom: 4 }}>
                {form.title || 'Job Title'}
              </h3>
              <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 12 }}>
                {form.company || 'Company Name'}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 11, color: 'var(--text-secondary)', marginBottom: 14 }}>
                {form.location && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={11} style={{ color: '#38bdf8' }} /> {form.location}</span>}
                {form.salary && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><DollarSign size={11} style={{ color: '#34d399' }} /> {form.salary}</span>}
                {form.job_type && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Clock size={11} style={{ color: '#a78bfa' }} /> {form.job_type}</span>}
              </div>
              {form.skills.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 16 }}>
                  {form.skills.slice(0, 6).map((s) => (
                    <span key={s} style={{ fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: 'rgba(56,189,248,0.12)', color: '#38bdf8', border: '1px solid rgba(56,189,248,0.24)' }}>
                      {s}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ paddingTop: 14, borderTop: '1px solid rgba(148, 163, 184, 0.16)', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 18 }}>
                <p style={{ fontSize: 11, fontWeight: 800, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>Section Navigator & Checklist</p>
                {checklist.map((item) => {
                  const isActive = activeSection === item.id;
                  const accent = STEP_ACCENTS[item.stepNum] || STEP_ACCENTS[1];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => scrollToSection(item.id)}
                      style={{
                        width: '100%',
                        padding: '8px 11px',
                        borderRadius: 10,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        fontSize: 12,
                        cursor: 'pointer',
                        textAlign: 'left',
                        transition: 'all 0.15s ease',
                        background: isActive ? accent.bg : 'transparent',
                        border: isActive ? `1px solid ${accent.border}` : '1px solid transparent',
                        color: isActive ? accent.color : (item.done ? 'var(--text-primary)' : 'var(--text-muted)'),
                        fontWeight: isActive ? 700 : (item.done ? 600 : 400),
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CheckCircle2 size={14} style={{ color: item.done ? '#34d399' : (isActive ? accent.color : 'rgba(148,163,184,0.35)'), flexShrink: 0 }} />
                        <span>{item.label}</span>
                      </span>
                      {isActive && (
                        <span style={{ width: 6, height: 6, borderRadius: '50%', background: accent.color, flexShrink: 0 }} />
                      )}
                    </button>
                  );
                })}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  style={{ width: '100%', padding: '12px 18px', borderRadius: 12, fontSize: 14, fontWeight: 800, background: isSubmitting ? 'rgba(16,185,129,0.35)' : 'linear-gradient(135deg, #059669, #0284c7)', color: '#fff', border: 'none', cursor: isSubmitting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 6px 22px rgba(2,132,199,0.32)' }}
                >
                  <CheckCircle2 size={15} />
                  {isSubmitting ? (isEdit ? 'Updating...' : 'Publishing...') : (isEdit ? 'Save Changes' : 'Publish Job')}
                </button>
                <Link
                  to="/recruiter/jobs"
                  style={{ width: '100%', padding: '11px 18px', borderRadius: 12, fontSize: 13, fontWeight: 700, background: 'var(--card-row-bg)', border: '1px solid rgba(148, 163, 184, 0.22)', color: 'var(--text-secondary)', textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box' }}
                >
                  Cancel
                </Link>
              </div>
            </div>
          </div>
        </div>
      </form>
      <style>{`
        .job-form-grid {
          grid-template-columns: 1fr;
        }
        @media (min-width: 920px) {
          .job-form-grid {
            grid-template-columns: minmax(0, 1fr) 330px;
          }
          .job-form-sidebar {
            position: sticky;
            top: 20px;
            max-height: calc(100vh - 40px);
            overflow-y: auto;
          }
        }
      `}</style>
    </div>
  );
};

export default RecruiterJobFormPage;
