import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  FileText,
  Palette,
  Download,
  Save,
  Plus,
  Trash2,
  EyeOff,
  Eye,
  X,
} from 'lucide-react';
import { selectUser } from '../../features/auth/authSlice';
import profilesService from '../../services/profilesService';

const ACCENT_PRESETS = [
  { name: 'Olive', value: '#3D5016' },
  { name: 'Navy', value: '#1E3A8A' },
  { name: 'Slate', value: '#334155' },
  { name: 'Emerald', value: '#065F46' },
  { name: 'Burgundy', value: '#7F1D1D' },
];

const TEMPLATES = [
  { id: 'classic',   label: 'Classic',    desc: 'Centered traditional' },
  { id: 'modern',    label: 'Modern',     desc: 'Left accent & pills' },
  { id: 'minimal',   label: 'Minimal',    desc: 'Clean whitespace' },
  { id: 'executive', label: 'Executive',  desc: 'Full header banner' },
  { id: 'twocolumn', label: 'Two-Column', desc: 'Sidebar + main' },
  { id: 'compact',   label: 'Compact',    desc: 'Dense single-page' },
];

const FONT_FAMILIES = [
  { id: 'sans',  label: 'Inter (Sans)',     css: 'Inter, system-ui, -apple-system, sans-serif' },
  { id: 'serif', label: 'Georgia (Serif)',  css: 'Georgia, Cambria, "Times New Roman", serif' },
  { id: 'mono',  label: 'Mono (Technical)', css: '"JetBrains Mono", ui-monospace, monospace' },
];

const DEFAULT_DESIGN = {
  template: 'classic',
  accent: '#3D5016',
  fontFamily: 'sans',
  nameSize: 22,
  titleSize: 13,
  headingSize: 12,
  bodySize: 11,
  metaSize: 10,
  lineHeight: 1.45,
};

const inputStyle = {
  width: '100%',
  minHeight: 38,
  padding: '8px 12px',
  borderRadius: 10,
  fontSize: 13,
  background: 'var(--card-row-bg)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.06em',
  color: 'var(--text-muted)',
  marginBottom: 5,
};

const sectionCardStyle = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 16,
  padding: 16,
};

const ChipEditor = ({ label, items = [], onChange, placeholder }) => {
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);

  const add = () => {
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) {
      setDraft('');
      return;
    }
    const next = [...items];
    parts.forEach((val) => {
      if (!next.some((x) => x.toLowerCase() === val.toLowerCase())) {
        next.push(val);
      }
    });
    onChange(next);
    setDraft('');
  };

  return (
    <div>
      <label style={labelStyle}>{label} ({items.length})</label>
      <div
        onClick={() => inputRef.current?.focus()}
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: 8,
          minHeight: 44,
          borderRadius: 10,
          background: 'var(--card-row-bg)',
          border: '1px solid var(--border)',
          cursor: 'text',
        }}
      >
        {items.map((item) => (
          <span
            key={item}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '4px 10px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 600,
              background: 'var(--step-active-bg)',
              color: 'var(--primary)',
            }}
          >
            {item}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange(items.filter((x) => x !== item));
              }}
              aria-label={`Remove ${item}`}
              style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'var(--text-muted)', display: 'flex' }}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            }
          }}
          onBlur={() => {
            if (draft.trim()) add();
          }}
          placeholder={placeholder}
          style={{
            flex: 1,
            minWidth: 130,
            minHeight: 30,
            border: 'none',
            background: 'transparent',
            color: 'var(--text-primary)',
            fontSize: 13,
            outline: 'none',
            padding: '2px 4px',
          }}
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            add();
          }}
          style={{
            padding: '4px 10px',
            borderRadius: 7,
            border: 'none',
            background: 'var(--step-active-bg)',
            color: 'var(--primary)',
            fontSize: 11.5,
            fontWeight: 700,
            cursor: 'pointer',
            flexShrink: 0,
          }}
        >
          + Add
        </button>
      </div>
    </div>
  );
};

const ResumeBuilderPage = () => {
  const user = useSelector(selectUser);
  const [editorTab, setEditorTab] = useState('content');
  const [saving, setSaving] = useState(false);

  const [design, setDesign] = useState(DEFAULT_DESIGN);

  const [resume, setResume] = useState({
    name: user?.name || '',
    title: '',
    email: user?.email || '',
    phone: '',
    address: '',
    linkedin: '',
    github: '',
    portfolio: '',
    hideGithub: false,
    hidePortfolio: false,
    summary: '',
    education: [],
    skills: [],
    projects: [],
    certificates: [],
    experience: [],
    languages: [],
    hobbies: [],
  });

  useEffect(() => {
    let cancelled = false;
    profilesService
      .getMyProfile()
      .then((res) => {
        if (cancelled || !res?.data) return;
        const d = res.data;
        if (d.resume_design) {
          setDesign((prev) => ({
            ...prev,
            ...d.resume_design,
          }));
        }
        setResume((prev) => ({
          ...prev,
          name: d.name || prev.name || user?.name || '',
          title: d.resume_title ?? prev.title,
          email: d.email || prev.email || user?.email || '',
          phone: d.phone || prev.phone,
          address: d.location || prev.address,
          linkedin: d.linkedin || prev.linkedin,
          github: d.github || prev.github,
          portfolio: d.portfolio || prev.portfolio,
          hideGithub: Boolean(d.resume_design?.hideGithub),
          hidePortfolio: Boolean(d.resume_design?.hidePortfolio),
          summary: d.summary || prev.summary,
          skills: Array.isArray(d.skills) ? d.skills : prev.skills,
          languages: Array.isArray(d.languages) ? d.languages : prev.languages,
          hobbies: Array.isArray(d.hobbies) ? d.hobbies : prev.hobbies,
          education: Array.isArray(d.education) ? d.education : prev.education,
          projects: Array.isArray(d.projects) ? d.projects : prev.projects,
          experience: Array.isArray(d.experience) ? d.experience : prev.experience,
          certificates: Array.isArray(d.certificates) ? d.certificates : prev.certificates,
        }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSaveToProfile = async () => {
    setSaving(true);
    try {
      await profilesService.updateMyProfile({
        name: resume.name,
        resume_title: resume.title,
        phone: resume.phone,
        location: resume.address,
        linkedin: resume.linkedin,
        github: resume.github,
        portfolio: resume.portfolio,
        summary: resume.summary,
        skills: resume.skills,
        languages: resume.languages,
        hobbies: resume.hobbies,
        education: resume.education,
        projects: resume.projects,
        experience: resume.experience,
        certificates: resume.certificates,
        resume_design: {
          ...design,
          hideGithub: resume.hideGithub,
          hidePortfolio: resume.hidePortfolio,
        },
      });
      toast.success('Resume & profile synced to backend!');
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const addProject = () =>
    setResume((p) => ({
      ...p,
      projects: [...p.projects, { id: Date.now().toString(), title: '', tech: '', link: '', description: '' }],
    }));

  const addCert = () =>
    setResume((p) => ({
      ...p,
      certificates: [...p.certificates, { id: Date.now().toString(), name: '', issuer: '', date: '', description: '' }],
    }));

  const addExp = () =>
    setResume((p) => ({
      ...p,
      experience: [...p.experience, { id: Date.now().toString(), role: '', company: '', duration: '', summary: '' }],
    }));

  return (
    <div style={{ maxWidth: 1360, margin: '0 auto', padding: 'clamp(14px, 2.5vw, 24px)' }}>
      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #resume-print-sheet, #resume-print-sheet * { visibility: visible !important; }
          #resume-print-sheet {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            box-shadow: none !important;
            border: none !important;
            margin: 0 !important;
            padding: 24px !important;
          }
        }
      `}</style>

      {/* Header bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div>
          <h1 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Resume Builder</h1>
          <p style={{ fontSize: 12.5, color: 'var(--text-muted)', marginTop: 2 }}>
            Synced with your profile. Edit content or design and export as PDF.
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={handleSaveToProfile}
            disabled={saving}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 15px',
              borderRadius: 10,
              border: '1px solid var(--border)',
              background: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
              fontSize: 13,
              fontWeight: 600,
              cursor: saving ? 'not-allowed' : 'pointer',
            }}
          >
            <Save size={15} /> {saving ? 'Saving...' : 'Save to Profile'}
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
              color: '#fff',
              fontSize: 13,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <Download size={15} /> Download PDF
          </button>
        </div>
      </div>

      {/* Two-column Editor + Live Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 20, alignItems: 'start' }}>
        {/* Left: Content / Design Editor */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { id: 'content', label: 'Content', icon: FileText },
              { id: 'design', label: 'Design', icon: Palette },
            ].map(({ id, label, icon: Icon }) => {
              const active = editorTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setEditorTab(id)}
                  style={{
                    flex: 1,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 7,
                    padding: '9px 14px',
                    borderRadius: 10,
                    border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                    background: active ? 'var(--step-active-bg)' : 'var(--bg-elevated)',
                    color: active ? 'var(--primary)' : 'var(--text-secondary)',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Icon size={15} /> {label}
                </button>
              );
            })}
          </div>

          {editorTab === 'content' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Basic Info */}
              <div style={sectionCardStyle}>
                <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 12px' }}>Basic Info</h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: 10 }}>
                  <div>
                    <label style={labelStyle}>Name</label>
                    <input style={inputStyle} value={resume.name} onChange={(e) => setResume({ ...resume, name: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Role / Portfolio Title</label>
                    <input style={inputStyle} placeholder="e.g. Full Stack Developer" value={resume.title} onChange={(e) => setResume({ ...resume, title: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Email</label>
                    <input style={inputStyle} value={resume.email} onChange={(e) => setResume({ ...resume, email: e.target.value })} />
                  </div>
                  <div>
                    <label style={labelStyle}>Phone No.</label>
                    <input style={inputStyle} value={resume.phone} onChange={(e) => setResume({ ...resume, phone: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>Address / Location</label>
                    <input style={inputStyle} value={resume.address} onChange={(e) => setResume({ ...resume, address: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={labelStyle}>LinkedIn</label>
                    <input style={inputStyle} value={resume.linkedin} onChange={(e) => setResume({ ...resume, linkedin: e.target.value })} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={labelStyle}>GitHub</label>
                      <button
                        type="button"
                        onClick={() => setResume({ ...resume, hideGithub: !resume.hideGithub })}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 3, marginBottom: 4 }}
                      >
                        {resume.hideGithub ? <EyeOff size={12} /> : <Eye size={12} />} {resume.hideGithub ? 'Hidden' : 'Visible'}
                      </button>
                    </div>
                    <input style={inputStyle} value={resume.github} onChange={(e) => setResume({ ...resume, github: e.target.value })} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label style={labelStyle}>Portfolio</label>
                      <button
                        type="button"
                        onClick={() => setResume({ ...resume, hidePortfolio: !resume.hidePortfolio })}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 3, marginBottom: 4 }}
                      >
                        {resume.hidePortfolio ? <EyeOff size={12} /> : <Eye size={12} />} {resume.hidePortfolio ? 'Hidden' : 'Visible'}
                      </button>
                    </div>
                    <input style={inputStyle} value={resume.portfolio} onChange={(e) => setResume({ ...resume, portfolio: e.target.value })} />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <label style={labelStyle}>Summary</label>
                      <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{resume.summary.length} / 350</span>
                    </div>
                    <textarea
                      rows={3}
                      maxLength={350}
                      style={{ ...inputStyle, resize: 'vertical' }}
                      value={resume.summary}
                      onChange={(e) => setResume({ ...resume, summary: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Skills, Languages, Hobbies */}
              <div style={{ ...sectionCardStyle, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <ChipEditor label="Skills" items={resume.skills} onChange={(skills) => setResume({ ...resume, skills })} placeholder="Add skill + Enter" />
                <ChipEditor label="Languages" items={resume.languages} onChange={(languages) => setResume({ ...resume, languages })} placeholder="Add language + Enter" />
                <ChipEditor label="Hobbies" items={resume.hobbies} onChange={(hobbies) => setResume({ ...resume, hobbies })} placeholder="Add hobby + Enter" />
              </div>

              {/* Projects */}
              <div style={sectionCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Projects ({resume.projects.length})</h3>
                  <button type="button" onClick={addProject} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--primary)', background: 'var(--step-active-bg)', border: 'none', borderRadius: 8, padding: '5px 10px', cursor: 'pointer' }}>
                    <Plus size={13} /> Add Project
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {resume.projects.length === 0 ? (
                    <button
                      type="button"
                      onClick={addProject}
                      style={{
                        padding: '16px 12px',
                        borderRadius: 12,
                        border: '1px dashed var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-muted)',
                        fontSize: 12.5,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      No projects yet — click here to add a project
                    </button>
                  ) : (
                    resume.projects.map((proj, idx) => (
                      <div key={proj.id || idx} style={{ padding: 10, borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>Project {idx + 1}</span>
                          <button type="button" onClick={() => setResume((p) => ({ ...p, projects: p.projects.filter((_, i) => i !== idx) }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <input
                          style={inputStyle}
                          placeholder="Project Name"
                          value={proj.title || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.projects];
                              next[idx] = { ...next[idx], title: val };
                              return { ...p, projects: next };
                            });
                          }}
                        />
                        <textarea
                          rows={2}
                          style={{ ...inputStyle, resize: 'vertical' }}
                          placeholder="Project description"
                          value={proj.description || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.projects];
                              next[idx] = { ...next[idx], description: val };
                              return { ...p, projects: next };
                            });
                          }}
                        />
                        <input
                          style={inputStyle}
                          placeholder="Project Link"
                          value={proj.link || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.projects];
                              next[idx] = { ...next[idx], link: val };
                              return { ...p, projects: next };
                            });
                          }}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Certifications & Experience */}
              <div style={sectionCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Certifications ({resume.certificates.length})</h3>
                  <button type="button" onClick={addCert} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--primary)', background: 'var(--step-active-bg)', border: 'none', borderRadius: 8, padding: '5px 10px', cursor: 'pointer' }}>
                    <Plus size={13} /> Add Certification
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {resume.certificates.length === 0 ? (
                    <button
                      type="button"
                      onClick={addCert}
                      style={{
                        padding: '14px 12px',
                        borderRadius: 12,
                        border: '1px dashed var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-muted)',
                        fontSize: 12.5,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      No certifications yet — click here to add one
                    </button>
                  ) : (
                    resume.certificates.map((c, idx) => (
                      <div key={c.id || idx} style={{ padding: 10, borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>Certification {idx + 1}</span>
                          <button type="button" onClick={() => setResume((p) => ({ ...p, certificates: p.certificates.filter((_, i) => i !== idx) }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <input
                          style={inputStyle}
                          placeholder="Certification Name"
                          value={c.name || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.certificates];
                              next[idx] = { ...next[idx], name: val };
                              return { ...p, certificates: next };
                            });
                          }}
                        />
                        <input
                          style={inputStyle}
                          placeholder="Issuing Organization"
                          value={c.issuer || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.certificates];
                              next[idx] = { ...next[idx], issuer: val };
                              return { ...p, certificates: next };
                            });
                          }}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div style={sectionCardStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <h3 style={{ fontSize: 14, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Experience / Internship ({resume.experience.length})</h3>
                  <button type="button" onClick={addExp} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: 'var(--primary)', background: 'var(--step-active-bg)', border: 'none', borderRadius: 8, padding: '5px 10px', cursor: 'pointer' }}>
                    <Plus size={13} /> Add Experience
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {resume.experience.length === 0 ? (
                    <button
                      type="button"
                      onClick={addExp}
                      style={{
                        padding: '14px 12px',
                        borderRadius: 12,
                        border: '1px dashed var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-muted)',
                        fontSize: 12.5,
                        cursor: 'pointer',
                        textAlign: 'center',
                      }}
                    >
                      No experience yet — click here to add experience
                    </button>
                  ) : (
                    resume.experience.map((exp, idx) => (
                      <div key={exp.id || idx} style={{ padding: 10, borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)' }}>Experience {idx + 1}</span>
                          <button type="button" onClick={() => setResume((p) => ({ ...p, experience: p.experience.filter((_, i) => i !== idx) }))} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                        <input
                          style={inputStyle}
                          placeholder="Role / Title"
                          value={exp.role || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.experience];
                              next[idx] = { ...next[idx], role: val };
                              return { ...p, experience: next };
                            });
                          }}
                        />
                        <input
                          style={inputStyle}
                          placeholder="Company"
                          value={exp.company || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setResume((p) => {
                              const next = [...p.experience];
                              next[idx] = { ...next[idx], company: val };
                              return { ...p, experience: next };
                            });
                          }}
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Design Tab — 6 Templates + Section-wise Font Size Customization */
            <div style={{ ...sectionCardStyle, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <label style={labelStyle}>Resume Template (6 Styles)</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 115px), 1fr))', gap: 8 }}>
                  {TEMPLATES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setDesign({ ...design, template: t.id })}
                      style={{
                        padding: '10px 8px',
                        borderRadius: 10,
                        border: `1.5px solid ${design.template === t.id ? 'var(--primary)' : 'var(--border)'}`,
                        background: design.template === t.id ? 'var(--step-active-bg)' : 'var(--bg-surface)',
                        color: design.template === t.id ? 'var(--primary)' : 'var(--text-secondary)',
                        textAlign: 'left',
                        cursor: 'pointer',
                      }}
                    >
                      <div style={{ fontSize: 12.5, fontWeight: 700 }}>{t.label}</div>
                      <div style={{ fontSize: 10, opacity: 0.75, marginTop: 2 }}>{t.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Font Family</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {FONT_FAMILIES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setDesign({ ...design, fontFamily: f.id })}
                      style={{
                        padding: '8px 6px',
                        borderRadius: 9,
                        border: `1.5px solid ${design.fontFamily === f.id ? 'var(--primary)' : 'var(--border)'}`,
                        background: design.fontFamily === f.id ? 'var(--step-active-bg)' : 'var(--bg-surface)',
                        color: design.fontFamily === f.id ? 'var(--primary)' : 'var(--text-secondary)',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={labelStyle}>Accent Color</label>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {ACCENT_PRESETS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setDesign({ ...design, accent: c.value })}
                      title={c.name}
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: '50%',
                        background: c.value,
                        border: design.accent === c.value ? '3px solid var(--text-primary)' : '2px solid transparent',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>

              {/* Section-wise Font Size Controls */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, paddingTop: 6, borderTop: '1px solid var(--border)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-primary)' }}>
                    Section-wise Font Sizes
                  </span>
                  <button
                    type="button"
                    onClick={() => setDesign({ ...DEFAULT_DESIGN, template: design.template, accent: design.accent })}
                    style={{ background: 'none', border: 'none', fontSize: 11, fontWeight: 700, color: 'var(--primary)', cursor: 'pointer' }}
                  >
                    Reset Sizes
                  </button>
                </div>

                {[
                  { key: 'nameSize',    label: 'Header Name',      min: 18, max: 28, step: 1,   unit: 'px' },
                  { key: 'titleSize',   label: 'Role / Subtitle',  min: 11, max: 17, step: 0.5, unit: 'px' },
                  { key: 'headingSize', label: 'Section Headings', min: 10, max: 16, step: 0.5, unit: 'px' },
                  { key: 'bodySize',    label: 'Body Content',     min: 9.5,max: 14, step: 0.5, unit: 'px' },
                  { key: 'metaSize',    label: 'Dates & Metadata', min: 8.5,max: 13, step: 0.5, unit: 'px' },
                  { key: 'lineHeight',  label: 'Line Spacing',     min: 1.2,max: 1.75,step: 0.05,unit: '' },
                ].map((ctrl) => (
                  <div key={ctrl.key}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 3 }}>
                      <span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{ctrl.label}</span>
                      <span style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        {design[ctrl.key]}{ctrl.unit}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={ctrl.min}
                      max={ctrl.max}
                      step={ctrl.step}
                      value={design[ctrl.key]}
                      onChange={(e) => setDesign({ ...design, [ctrl.key]: Number(e.target.value) })}
                      style={{ width: '100%' }}
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Live Printable A4 Resume Preview (supports all 6 templates + section-wise font sizes) */}
        {(() => {
          const activeFont = FONT_FAMILIES.find((f) => f.id === design.fontFamily)?.css || FONT_FAMILIES[0].css;
          const isExecutive = design.template === 'executive';
          const isTwoCol = design.template === 'twocolumn';
          const isModern = design.template === 'modern';
          const isMinimal = design.template === 'minimal';
          const isCompact = design.template === 'compact';
          const sectionGap = isCompact ? 8 : 13;

          const sectionHeadingStyle = {
            fontSize: design.headingSize,
            fontWeight: 800,
            textTransform: 'uppercase',
            letterSpacing: isMinimal ? '0.12em' : '0.06em',
            color: design.accent,
            margin: '0 0 5px',
            borderBottom: isModern || isCompact ? `1px solid ${design.accent}33` : 'none',
            paddingBottom: isModern || isCompact ? 2 : 0,
          };

          const contactLine = (
            <div
              style={{
                fontSize: design.metaSize,
                color: isExecutive ? 'rgba(255,255,255,0.88)' : '#4B5563',
                marginTop: 6,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                justifyContent: design.template === 'classic' ? 'center' : 'flex-start',
              }}
            >
              {resume.email && <span>{resume.email}</span>}
              {resume.phone && <span>· {resume.phone}</span>}
              {resume.address && <span>· {resume.address}</span>}
              {resume.linkedin && <span>· LinkedIn</span>}
              {!resume.hideGithub && resume.github && <span>· GitHub</span>}
              {!resume.hidePortfolio && resume.portfolio && <span>· Portfolio</span>}
            </div>
          );

          const mainSections = (
            <>
              {resume.summary && (
                <div style={{ marginBottom: sectionGap }}>
                  <h4 style={sectionHeadingStyle}>Summary</h4>
                  <p style={{ margin: 0, color: '#374151', fontSize: design.bodySize }}>{resume.summary}</p>
                </div>
              )}

              {!isTwoCol && resume.skills.length > 0 && (
                <div style={{ marginBottom: sectionGap }}>
                  <h4 style={sectionHeadingStyle}>Skills</h4>
                  {isModern ? (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                      {resume.skills.map((sk) => (
                        <span
                          key={sk}
                          style={{
                            padding: '2px 8px',
                            borderRadius: 999,
                            background: `${design.accent}14`,
                            color: design.accent,
                            fontSize: design.metaSize,
                            fontWeight: 600,
                          }}
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p style={{ margin: 0, color: '#374151', fontSize: design.bodySize }}>{resume.skills.join(' · ')}</p>
                  )}
                </div>
              )}

              {resume.experience.length > 0 && (
                <div style={{ marginBottom: sectionGap }}>
                  <h4 style={sectionHeadingStyle}>Experience</h4>
                  {resume.experience.map((exp, i) => (
                    <div key={exp.id || i} style={{ marginBottom: isCompact ? 4 : 7 }}>
                      <div style={{ fontWeight: 700, fontSize: design.bodySize }}>
                        {exp.role} {exp.company ? `— ${exp.company}` : ''}
                      </div>
                      {exp.duration && <div style={{ fontSize: design.metaSize, color: '#6B7280' }}>{exp.duration}</div>}
                      {exp.summary && <p style={{ margin: '2px 0 0', color: '#374151', fontSize: design.bodySize }}>{exp.summary}</p>}
                    </div>
                  ))}
                </div>
              )}

              {resume.projects.length > 0 && (
                <div style={{ marginBottom: sectionGap }}>
                  <h4 style={sectionHeadingStyle}>Projects</h4>
                  {resume.projects.map((p, i) => (
                    <div key={p.id || i} style={{ marginBottom: isCompact ? 4 : 7 }}>
                      <div style={{ fontWeight: 700, fontSize: design.bodySize }}>{p.title || `Project ${i + 1}`}</div>
                      {p.description && <p style={{ margin: '2px 0 0', color: '#374151', fontSize: design.bodySize }}>{p.description}</p>}
                    </div>
                  ))}
                </div>
              )}

              {resume.education.length > 0 && (
                <div style={{ marginBottom: sectionGap }}>
                  <h4 style={sectionHeadingStyle}>Education</h4>
                  {resume.education.map((ed, i) => (
                    <div key={ed.id || i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 4, fontSize: design.bodySize }}>
                      <span><strong>{ed.degree}</strong> {ed.school ? `— ${ed.school}` : ''}</span>
                      <span style={{ color: '#6B7280', fontSize: design.metaSize, whiteSpace: 'nowrap' }}>
                        {ed.year} {ed.grade ? `(${ed.grade})` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {resume.certificates.length > 0 && (
                <div style={{ marginBottom: sectionGap }}>
                  <h4 style={sectionHeadingStyle}>Certifications</h4>
                  {resume.certificates.map((c, i) => (
                    <div key={c.id || i} style={{ marginBottom: 4, fontSize: design.bodySize }}>
                      <strong>{c.name}</strong> {c.issuer ? `— ${c.issuer}` : ''}
                    </div>
                  ))}
                </div>
              )}

              {!isTwoCol && (resume.languages.length > 0 || resume.hobbies.length > 0) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: design.metaSize, color: '#374151', marginTop: 6 }}>
                  {resume.languages.length > 0 && <div><strong>Languages:</strong> {resume.languages.join(', ')}</div>}
                  {resume.hobbies.length > 0 && <div><strong>Hobbies:</strong> {resume.hobbies.join(', ')}</div>}
                </div>
              )}
            </>
          );

          return (
            <div
              id="resume-print-sheet"
              className="lg:sticky lg:top-5"
              style={{
                background: '#FFFFFF',
                color: '#111827',
                borderRadius: 14,
                border: '1px solid var(--border)',
                borderLeft: isModern ? `6px solid ${design.accent}` : '1px solid var(--border)',
                boxShadow: '0 8px 30px rgba(0,0,0,0.08)',
                padding: isExecutive ? 0 : isCompact ? '18px 22px' : 'clamp(16px, 3vw, 28px) clamp(14px, 3vw, 32px)',
                fontSize: design.bodySize,
                lineHeight: design.lineHeight,
                fontFamily: activeFont,
                overflow: 'hidden',
              }}
            >
              {/* Header */}
              <div
                style={{
                  background: isExecutive ? design.accent : 'transparent',
                  color: isExecutive ? '#FFFFFF' : '#111827',
                  borderBottom: isExecutive || isMinimal ? 'none' : `2px solid ${design.accent}`,
                  padding: isExecutive ? '22px 28px' : '0 0 10px 0',
                  marginBottom: isExecutive ? 0 : sectionGap,
                  textAlign: design.template === 'classic' ? 'center' : 'left',
                }}
              >
                <h2 style={{ fontSize: design.nameSize, fontWeight: 800, color: isExecutive ? '#FFFFFF' : design.accent, margin: 0, lineHeight: 1.15 }}>
                  {resume.name || 'Your Name'}
                </h2>
                {resume.title && (
                  <div style={{ fontSize: design.titleSize, fontWeight: 600, color: isExecutive ? 'rgba(255,255,255,0.92)' : '#4B5563', marginTop: 3 }}>
                    {resume.title}
                  </div>
                )}
                {contactLine}
              </div>

              {isTwoCol ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 34%) 1fr', gap: 18 }}>
                  <div style={{ background: `${design.accent}0D`, borderRadius: 10, padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {resume.skills.length > 0 && (
                      <div>
                        <h4 style={sectionHeadingStyle}>Skills</h4>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: design.metaSize, color: '#374151' }}>
                          {resume.skills.map((sk) => (
                            <span key={sk}>• {sk}</span>
                          ))}
                        </div>
                      </div>
                    )}
                    {resume.languages.length > 0 && (
                      <div>
                        <h4 style={sectionHeadingStyle}>Languages</h4>
                        <div style={{ fontSize: design.metaSize, color: '#374151' }}>{resume.languages.join(', ')}</div>
                      </div>
                    )}
                    {resume.hobbies.length > 0 && (
                      <div>
                        <h4 style={sectionHeadingStyle}>Hobbies</h4>
                        <div style={{ fontSize: design.metaSize, color: '#374151' }}>{resume.hobbies.join(', ')}</div>
                      </div>
                    )}
                  </div>
                  <div>{mainSections}</div>
                </div>
              ) : (
                <div style={{ padding: isExecutive ? '18px 28px 24px' : 0 }}>{mainSections}</div>
              )}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default ResumeBuilderPage;
