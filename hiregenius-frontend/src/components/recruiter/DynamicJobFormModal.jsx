import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase, X, Plus, Trash2, CheckCircle2, AlertCircle,
  GraduationCap, GitBranch, FileText, ShieldCheck, Layers,
} from 'lucide-react';

const IS = {
  width: '100%',
  minHeight: 42,
  padding: '9px 13px',
  borderRadius: 11,
  fontSize: 13,
  background: 'var(--card-row-bg)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};

const Field = ({ label, error, children }) => (
  <div>
    <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: 6 }}>
      {label}
    </label>
    {children}
    {error && (
      <p style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#ef4444', marginTop: 5, fontWeight: 600 }}>
        <AlertCircle size={11} />{error}
      </p>
    )}
  </div>
);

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
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          {value.map((tag) => (
            <span key={tag} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '4px 10px', borderRadius: 999, background: 'rgba(107,138,58,0.12)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)' }}>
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
        <button type="button" onClick={() => add()} style={{ padding: '0 14px', borderRadius: 11, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.12)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)', cursor: 'pointer' }}>
          Add
        </button>
      </div>
      {suggestions.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 7 }}>
          {suggestions.filter((s) => !value.includes(s)).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              style={{ fontSize: 11, padding: '3px 9px', borderRadius: 999, background: 'var(--card-row-bg)', border: '1px dashed var(--border)', color: 'var(--text-muted)', cursor: 'pointer' }}
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

const TABS = [
  { id: 'basic', label: 'Basic & Skills', icon: Briefcase },
  { id: 'eligibility', label: 'Eligibility', icon: GraduationCap },
  { id: 'hiring', label: 'Hiring Process', icon: GitBranch },
  { id: 'details', label: 'More & Policies', icon: ShieldCheck },
  { id: 'description', label: 'Description & Notes', icon: FileText },
];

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

const DynamicJobFormModal = ({ isOpen, onClose, editingJob, defaultCompany = '', onSubmit, isSubmitting }) => {
  const [activeTab, setActiveTab] = useState('basic');
  const [form, setForm] = useState(() => emptyFormState(defaultCompany));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab('basic');
    setErrors({});
    if (editingJob) {
      const elig = editingJob.eligibility || {};
      const more = editingJob.more_details || {};
      setForm({
        title: editingJob.title || '',
        job_code: editingJob.job_code || '',
        company: editingJob.company || '',
        location: editingJob.location || '',
        salary: editingJob.salary || '',
        experience: editingJob.experience || '',
        job_type: editingJob.job_type || 'Full-time',
        work_mode: editingJob.work_mode || 'Work from Office',
        shift: editingJob.shift || 'Day',
        openings_count: editingJob.openings_count || '',
        application_deadline: editingJob.application_deadline
          ? new Date(editingJob.application_deadline).toISOString().slice(0, 16)
          : '',
        skills: Array.isArray(editingJob.skills) ? editingJob.skills : [],
        interview_date: editingJob.interview_date || '',
        interview_mode: editingJob.interview_mode || 'Online',
        important_note: editingJob.important_note || '',
        about_company: editingJob.about_company || '',
        description: editingJob.description || '',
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
        hiring_process: Array.isArray(editingJob.hiring_process) && editingJob.hiring_process.length > 0
          ? editingJob.hiring_process
          : [{ step: 1, title: 'Profile Shortlisting', description: '' }],
        more_details: {
          service_agreement: more.service_agreement || 'No service agreement',
          blocking_period: more.blocking_period || '',
          deposit_required: more.deposit_required || 'Not required',
          certificate_submission: more.certificate_submission || 'Not required',
          custom_fields: more.custom_fields || [],
        },
      });
    } else {
      setForm(emptyFormState(defaultCompany));
    }
  }, [isOpen, editingJob, defaultCompany]);

  if (!isOpen) return null;

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));
  const setElig = (key, val) => setForm((prev) => ({ ...prev, eligibility: { ...prev.eligibility, [key]: val } }));
  const setMore = (key, val) => setForm((prev) => ({ ...prev, more_details: { ...prev.more_details, [key]: val } }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const nextErrors = {};
    if (!form.title || form.title.trim().length < 3) nextErrors.title = 'Title must be at least 3 characters';
    if (!form.company || form.company.trim().length < 2) nextErrors.company = 'Company is required';
    if (!form.location || form.location.trim().length < 2) nextErrors.location = 'Location is required';
    if (!form.skills || form.skills.length < 1) nextErrors.skills = 'At least one skill is required';
    if (!form.description || form.description.trim().length < 10) nextErrors.description = 'Description must be at least 10 characters';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.title || nextErrors.company || nextErrors.location || nextErrors.skills) {
        setActiveTab('basic');
      } else if (nextErrors.description) {
        setActiveTab('description');
      }
      return;
    }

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

    onSubmit(payload);
  };

  return (
    <AnimatePresence>
      <>
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(8px)' }}
          onClick={onClose}
        />
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 24, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 280, damping: 28 }}
          style={{ position: 'fixed', inset: 0, zIndex: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(10px, 3vw, 20px)', pointerEvents: 'none' }}
        >
          <div style={{ width: '100%', maxWidth: 780, maxHeight: '92vh', display: 'flex', flexDirection: 'column', borderRadius: 24, background: 'var(--bg-elevated)', border: '1px solid var(--border)', boxShadow: '0 32px 96px rgba(0,0,0,0.32)', pointerEvents: 'auto', overflow: 'hidden' }}>
            <div style={{ height: 3, background: 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)' }} />

            {/* Modal Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 22px 12px', borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 38, height: 38, borderRadius: 11, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Layers size={17} style={{ color: 'var(--primary)' }} />
                </div>
                <div>
                  <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>
                    {editingJob ? 'Edit Dynamic Job Posting' : 'Create Dynamic Job Posting'}
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                    Configure role details, eligibility criteria, hiring rounds, and policies
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--card-row-bg)', border: '1px solid var(--border)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                <X size={16} />
              </button>
            </div>

            {/* Section Tabs */}
            <div style={{ display: 'flex', gap: 6, padding: '10px 22px', borderBottom: '1px solid var(--border)', overflowX: 'auto', background: 'var(--card-row-bg)' }}>
              {TABS.map((t) => {
                const Icon = t.icon;
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    style={{
                      display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 13px', borderRadius: 10, fontSize: 12, fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap',
                      background: active ? 'rgba(107,138,58,0.16)' : 'transparent',
                      color: active ? 'var(--primary)' : 'var(--text-muted)',
                      border: active ? '1px solid rgba(107,138,58,0.32)' : '1px solid transparent',
                    }}
                  >
                    <Icon size={13} /> {t.label}
                  </button>
                );
              })}
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
              <div style={{ padding: '18px 22px', overflowY: 'auto', flex: 1, display: 'flex', flexDirection: 'column', gap: 15 }}>
                {activeTab === 'basic' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                      <Field label="Job Title / Role *" error={errors.title}>
                        <input value={form.title} onChange={(e) => setField('title', e.target.value)} placeholder="e.g. QA Intern, Full Stack Engineer" style={IS} />
                      </Field>
                      <Field label="Job / Drive Code">
                        <input value={form.job_code} onChange={(e) => setField('job_code', e.target.value)} placeholder="e.g. JOB-ID-2704" style={IS} />
                      </Field>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                      <Field label="Company Name *" error={errors.company}>
                        <input value={form.company} onChange={(e) => setField('company', e.target.value)} placeholder="e.g. Acme Tech" style={IS} />
                      </Field>
                      <Field label="Location *" error={errors.location}>
                        <input value={form.location} onChange={(e) => setField('location', e.target.value)} placeholder="e.g. Bengaluru" style={IS} />
                      </Field>
                      <Field label="Compensation / CTC">
                        <input value={form.salary} onChange={(e) => setField('salary', e.target.value)} placeholder="e.g. Up to 3.6 LPA / 30k/mo" style={IS} />
                      </Field>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                      <Field label="Job Type">
                        <select value={form.job_type} onChange={(e) => setField('job_type', e.target.value)} style={IS}>
                          <option value="Full-time">Full-time</option>
                          <option value="Internship">Internship</option>
                          <option value="Internship + PPO">Internship + PPO</option>
                          <option value="Contract">Contract</option>
                          <option value="Part-time">Part-time</option>
                        </select>
                      </Field>
                      <Field label="Work Mode">
                        <select value={form.work_mode} onChange={(e) => setField('work_mode', e.target.value)} style={IS}>
                          <option value="Work from Office">Work from Office</option>
                          <option value="Remote">Remote</option>
                          <option value="Hybrid">Hybrid</option>
                        </select>
                      </Field>
                      <Field label="Shift">
                        <input value={form.shift} onChange={(e) => setField('shift', e.target.value)} placeholder="e.g. Morning / Day" style={IS} />
                      </Field>
                      <Field label="Openings">
                        <input value={form.openings_count} onChange={(e) => setField('openings_count', e.target.value)} placeholder="e.g. 5 to 6 openings" style={IS} />
                      </Field>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <Field label="Experience Required">
                        <input value={form.experience} onChange={(e) => setField('experience', e.target.value)} placeholder="e.g. Fresher / 0-1 years" style={IS} />
                      </Field>
                      <Field label="Application Deadline">
                        <input type="datetime-local" value={form.application_deadline} onChange={(e) => setField('application_deadline', e.target.value)} style={IS} />
                      </Field>
                    </div>

                    <Field label="Required Skills *" error={errors.skills}>
                      <DynamicTagInput
                        value={form.skills}
                        onChange={(val) => setField('skills', val)}
                        placeholder="Add skill and press Enter (e.g. Java, Python, Selenium)"
                      />
                    </Field>
                  </>
                )}

                {activeTab === 'eligibility' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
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
                              placeholder="Level (e.g. SSLC, PUC/Diploma, UG, PG)"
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
                              style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => setElig('min_marks', [...form.eligibility.min_marks, { label: '', percentage: '' }])}
                          style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.1)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)', cursor: 'pointer' }}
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

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
                      <Field label="Min Employability Score">
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={form.eligibility.min_employability_score}
                          onChange={(e) => setElig('min_employability_score', e.target.value)}
                          placeholder="Leave blank if none"
                          style={IS}
                        />
                      </Field>
                      <Field label="Gender Preference">
                        <select value={form.eligibility.gender_preference} onChange={(e) => setElig('gender_preference', e.target.value)} style={IS}>
                          <option value="Any">Any / Male and female</option>
                          <option value="Male and female">Male and female</option>
                          <option value="Female only">Female only</option>
                        </select>
                      </Field>
                    </div>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, padding: '12px 14px', borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input type="checkbox" checked={Boolean(form.eligibility.backlogs_allowed)} onChange={(e) => setElig('backlogs_allowed', e.target.checked)} />
                        Backlogs Allowed
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input type="checkbox" checked={Boolean(form.eligibility.education_gap_allowed)} onChange={(e) => setElig('education_gap_allowed', e.target.checked)} />
                        Education Gap Allowed
                      </label>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', cursor: 'pointer' }}>
                        <input type="checkbox" checked={Boolean(form.eligibility.relocation_required)} onChange={(e) => setElig('relocation_required', e.target.checked)} />
                        Relocation Required
                      </label>
                    </div>
                  </>
                )}

                {activeTab === 'hiring' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                      <Field label="Interview / Drive Date">
                        <input value={form.interview_date} onChange={(e) => setField('interview_date', e.target.value)} placeholder="e.g. 09 Dec 2026" style={IS} />
                      </Field>
                      <Field label="Interview Mode">
                        <select value={form.interview_mode} onChange={(e) => setField('interview_mode', e.target.value)} style={IS}>
                          <option value="Online">Online</option>
                          <option value="Offline">Offline (In-Person)</option>
                          <option value="Hybrid">Hybrid</option>
                        </select>
                      </Field>
                    </div>

                    <Field label="Hiring Process Rounds / Steps">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {(form.hiring_process || []).map((step, idx) => (
                          <div key={idx} style={{ padding: 12, borderRadius: 12, background: 'var(--card-row-bg)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                              <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)', textTransform: 'uppercase' }}>Step {idx + 1}</span>
                              <button
                                type="button"
                                onClick={() => setField('hiring_process', form.hiring_process.filter((_, i) => i !== idx))}
                                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: 12, display: 'flex', alignItems: 'center', gap: 4 }}
                              >
                                <Trash2 size={13} /> Remove
                              </button>
                            </div>
                            <input
                              value={step.title}
                              onChange={(e) => {
                                const next = [...form.hiring_process];
                                next[idx] = { ...next[idx], title: e.target.value };
                                setField('hiring_process', next);
                              }}
                              placeholder="Round Title (e.g. Round 1: Written Test - Aptitude & Coding)"
                              style={IS}
                            />
                            <input
                              value={step.description || ''}
                              onChange={(e) => {
                                const next = [...form.hiring_process];
                                next[idx] = { ...next[idx], description: e.target.value };
                                setField('hiring_process', next);
                              }}
                              placeholder="Optional details (mode, venue, schedule)"
                              style={IS}
                            />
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
                  </>
                )}

                {activeTab === 'details' && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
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
                              style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() => setMore('custom_fields', [...form.more_details.custom_fields, { label: '', value: '' }])}
                          style={{ alignSelf: 'flex-start', display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.1)', color: 'var(--primary)', border: '1px solid rgba(107,138,58,0.22)', cursor: 'pointer' }}
                        >
                          <Plus size={13} /> Add Custom Field
                        </button>
                      </div>
                    </Field>
                  </>
                )}

                {activeTab === 'description' && (
                  <>
                    <Field label="Important Note (Highlighted Notice)">
                      <textarea
                        value={form.important_note}
                        onChange={(e) => setField('important_note', e.target.value)}
                        rows={3}
                        placeholder="e.g. All rounds after profile shortlisting are in-person. Apply only if you can attend..."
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
                        rows={5}
                        placeholder="Detailed responsibilities, work expectations, and requirements..."
                        style={{ ...IS, resize: 'vertical', lineHeight: 1.6 }}
                      />
                    </Field>
                  </>
                )}
              </div>

              {/* Footer */}
              <div style={{ display: 'flex', gap: 10, padding: '14px 22px', borderTop: '1px solid var(--border)', background: 'var(--card-row-bg)' }}>
                <button type="button" onClick={onClose} style={{ flex: '1 1 120px', minHeight: 42, borderRadius: 11, fontSize: 13, fontWeight: 700, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                  Cancel
                </button>
                <button type="submit" disabled={isSubmitting} style={{ flex: '2 1 200px', minHeight: 42, borderRadius: 11, fontSize: 13, fontWeight: 800, background: isSubmitting ? 'rgba(107,138,58,0.35)' : 'linear-gradient(135deg, #3D5016, #6B8A3A)', color: '#fff', border: 'none', cursor: isSubmitting ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}>
                  <CheckCircle2 size={14} />
                  {isSubmitting ? (editingJob ? 'Updating...' : 'Posting...') : (editingJob ? 'Save Changes' : 'Publish Job')}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </>
    </AnimatePresence>
  );
};

export default DynamicJobFormModal;
