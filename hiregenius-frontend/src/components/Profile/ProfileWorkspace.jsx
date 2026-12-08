import { useState, useEffect, useMemo } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Link2,
  Code2,
  Globe,
  FileText,
  Upload,
  Trash2,
  Plus,
  CheckCircle2,
  GraduationCap,
  FolderGit2,
  Briefcase,
  Award,
  Sparkles,
  Save,
  X,
  ExternalLink,
  Star,
} from 'lucide-react';
import { selectUser, updateUser } from '../../features/auth/authSlice';
import atsService from '../../services/atsService';
import profilesService from '../../services/profilesService';
import candidatesService from '../../services/candidatesService';

const TABS = [
  { id: 'personal',     label: 'Personal Info', icon: User },
  { id: 'education',    label: 'Education',     icon: GraduationCap },
  { id: 'projects',     label: 'Projects',      icon: FolderGit2 },
  { id: 'experience',   label: 'Experience',    icon: Briefcase },
  { id: 'certificates', label: 'Certificates',  icon: Award },
];

const getInitials = (name) => {
  if (!name || typeof name !== 'string') return 'U';
  const p = name.trim().split(/\s+/).filter(Boolean);
  return p.length >= 2 ? (p[0][0] + p[p.length - 1][0]).toUpperCase() : (p[0]?.slice(0, 2).toUpperCase() || 'U');
};

const buildStorageKey = (user, role) => {
  const identity = user?.id || user?._id || user?.email || 'guest';
  return `hg_profile_${String(role || 'USER').toLowerCase()}_${identity}`;
};

const DEFAULT_PROFILE = {
  phone: '',
  location: '',
  linkedin: '',
  github: '',
  portfolio: '',
  summary: '',
  skills: [],
  languages: [],
  resumes: [],
  education: [],
  projects: [],
  experience: [],
  certificates: [],
};

const cardStyle = {
  background: 'var(--bg-elevated)',
  border: '1px solid var(--border)',
  borderRadius: 18,
  padding: 'clamp(16px, 2.5vw, 24px)',
};

const inputStyle = {
  width: '100%',
  minHeight: 42,
  padding: '10px 14px',
  borderRadius: 12,
  fontSize: 13,
  fontWeight: 500,
  background: 'var(--card-row-bg)',
  border: '1px solid var(--border)',
  color: 'var(--text-primary)',
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
  transition: 'border-color 0.15s ease',
};

const labelStyle = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  textTransform: 'uppercase',
  letterSpacing: '0.07em',
  color: 'var(--text-muted)',
  marginBottom: 6,
};

/* ─── Tag Chips Input (Skills / Languages) ───────────────────── */
const TagInput = ({ label, tags = [], placeholder, onChange }) => {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const val = draft.trim();
    if (!val) return;
    if (!tags.some((t) => t.toLowerCase() === val.toLowerCase())) {
      onChange([...tags, val]);
    }
    setDraft('');
  };

  return (
    <div>
      <label style={labelStyle}>{label}</label>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: '8px 10px',
          minHeight: 44,
          borderRadius: 12,
          background: 'var(--card-row-bg)',
          border: '1px solid var(--border)',
        }}
      >
        {tags.map((tag) => (
          <span
            key={tag}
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
              border: '1px solid var(--border)',
            }}
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(tags.filter((t) => t !== tag))}
              aria-label={`Remove ${tag}`}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: 'var(--text-muted)',
                display: 'flex',
              }}
            >
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          style={{
            flex: 1,
            minWidth: 140,
            border: 'none',
            background: 'transparent',
            color: 'var(--text-primary)',
            fontSize: 13,
            outline: 'none',
            padding: '2px 4px',
          }}
        />
      </div>
    </div>
  );
};

/* ─── Generic Dynamic List Section (Education / Projects / Experience / Certificates) ── */
const DynamicEntriesTab = ({
  title,
  emptyText,
  items = [],
  fields,
  onAdd,
  onRemove,
  icon: Icon,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({});

  const handleSubmit = (e) => {
    e.preventDefault();
    const requiredMissing = fields.some((f) => f.required && !String(form[f.key] || '').trim());
    if (requiredMissing) {
      toast.error('Please fill in all required fields.');
      return;
    }
    onAdd({ id: Date.now().toString(), ...form });
    setForm({});
    setShowForm(false);
    toast.success(`${title} entry added.`);
  };

  return (
    <div style={cardStyle}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              background: 'var(--step-active-bg)',
              color: 'var(--primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon size={17} />
          </div>
          <div>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{title}</h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{items.length} saved</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '8px 14px',
            borderRadius: 10,
            border: 'none',
            cursor: 'pointer',
            fontSize: 12.5,
            fontWeight: 700,
            background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
            color: '#fff',
          }}
        >
          <Plus size={14} /> Add {title}
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.form
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            onSubmit={handleSubmit}
            style={{
              overflow: 'hidden',
              marginBottom: 16,
              padding: 16,
              borderRadius: 14,
              background: 'var(--bg-surface)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 210px), 1fr))', gap: 12 }}>
              {fields.map((f) => (
                <div key={f.key} style={f.full ? { gridColumn: '1 / -1' } : undefined}>
                  <label style={labelStyle}>
                    {f.label} {f.required && '*'}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      rows={3}
                      value={form[f.key] || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      style={{ ...inputStyle, resize: 'vertical' }}
                    />
                  ) : (
                    <input
                      type={f.type || 'text'}
                      value={form[f.key] || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                      placeholder={f.placeholder}
                      style={inputStyle}
                    />
                  )}
                </div>
              ))}
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 10,
                  border: '1px solid var(--border)',
                  background: 'transparent',
                  color: 'var(--text-secondary)',
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                style={{
                  padding: '8px 16px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                  color: '#fff',
                  fontSize: 12.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Save Entry
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {items.length === 0 ? (
        <div
          style={{
            padding: '28px 16px',
            textAlign: 'center',
            borderRadius: 14,
            border: '1px dashed var(--border)',
            color: 'var(--text-muted)',
            fontSize: 13,
          }}
        >
          {emptyText}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {items.map((item) => (
            <div
              key={item.id}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 12,
                padding: '14px 16px',
                borderRadius: 14,
                background: 'var(--card-row-bg)',
                border: '1px solid var(--border)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {item[fields[0].key]}
                </div>
                {fields[1] && item[fields[1].key] && (
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--secondary)', marginTop: 2 }}>
                    {item[fields[1].key]}
                  </div>
                )}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
                  {fields.slice(2).map((f) =>
                    item[f.key] ? (
                      <span key={f.key}>
                        {f.type === 'url' ? (
                          <a
                            href={item[f.key]}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: 3, textDecoration: 'none', fontWeight: 600 }}
                          >
                            {f.label} <ExternalLink size={11} />
                          </a>
                        ) : (
                          item[f.key]
                        )}
                      </span>
                    ) : null
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label="Remove entry"
                style={{
                  padding: 6,
                  borderRadius: 8,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/**
 * ProfileWorkspace — clean, dynamic, role-aware Profile section with
 * essential Personal Info, Resumes, Links/Bio/Skills, and dynamic Education/Projects/Experience/Certificates tabs.
 */
const ProfileWorkspace = ({ role = 'CANDIDATE', extraFooter }) => {
  const user = useSelector(selectUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const normalizedRole = String(role || user?.role || 'CANDIDATE').toUpperCase();
  const visibleTabs = useMemo(() => {
    if (normalizedRole === 'ADMIN') return TABS.filter((t) => t.id === 'personal');
    if (normalizedRole === 'RECRUITER') return TABS.filter((t) => t.id !== 'projects');
    return TABS;
  }, [normalizedRole]);
  const storageKey = useMemo(() => buildStorageKey(user, normalizedRole), [user, normalizedRole]);

  const [activeTab, setActiveTab] = useState('personal');
  const [atsScore, setAtsScore] = useState(0);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [profile, setProfile] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) } : DEFAULT_PROFILE;
    } catch {
      return DEFAULT_PROFILE;
    }
  });
  const [nameInput, setNameInput] = useState(
    user?.fullName || user?.displayName || user?.name || ''
  );

  useEffect(() => {
    setNameInput(user?.fullName || user?.displayName || user?.name || '');
  }, [user]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setProfile(saved ? { ...DEFAULT_PROFILE, ...JSON.parse(saved) } : DEFAULT_PROFILE);
    } catch {
      setProfile(DEFAULT_PROFILE);
    }
  }, [storageKey]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    profilesService
      .getMyProfile()
      .then((res) => {
        if (cancelled || !res?.data) return;
        const d = res.data;
        if (d.name) setNameInput(d.name);
        setProfile((prev) => {
          const merged = {
            ...prev,
            phone: d.phone ?? prev.phone,
            location: d.location ?? prev.location,
            linkedin: d.linkedin ?? prev.linkedin,
            github: d.github ?? prev.github,
            portfolio: d.portfolio ?? prev.portfolio,
            summary: d.summary ?? prev.summary,
            skills: Array.isArray(d.skills) ? d.skills : prev.skills,
            languages: Array.isArray(d.languages) ? d.languages : prev.languages,
            education: Array.isArray(d.education) ? d.education : prev.education,
            projects: Array.isArray(d.projects) ? d.projects : prev.projects,
            experience: Array.isArray(d.experience) ? d.experience : prev.experience,
            certificates: Array.isArray(d.certificates) ? d.certificates : prev.certificates,
            resumes: Array.isArray(d.resumes) && d.resumes.length > 0 ? d.resumes : prev.resumes,
          };
          try {
            localStorage.setItem(storageKey, JSON.stringify(merged));
          } catch {
            // ignore storage errors
          }
          return merged;
        });
      })
      .catch(() => {});

    if (normalizedRole === 'CANDIDATE') {
      atsService
        .getMyScans({ page: 1, limit: 1 })
        .then((res) => {
          if (cancelled) return;
          const latest = res?.data?.scans?.[0];
          if (latest) {
            const val = Number(latest.overall_score ?? latest.result?.overallScore ?? 0);
            if (!Number.isNaN(val)) setAtsScore(Math.round(val));
          }
        })
        .catch(() => {});
    }

    return () => {
      cancelled = true;
    };
  }, [normalizedRole, user, storageKey]);

  const syncProfileBackend = async (nextProfile, nextName) => {
    try {
      await profilesService.updateMyProfile({
        ...(nextName ? { name: nextName } : {}),
        phone: nextProfile.phone,
        location: nextProfile.location,
        linkedin: nextProfile.linkedin,
        github: nextProfile.github,
        portfolio: nextProfile.portfolio,
        summary: nextProfile.summary,
        skills: nextProfile.skills,
        languages: nextProfile.languages,
        education: nextProfile.education,
        projects: nextProfile.projects,
        experience: nextProfile.experience,
        certificates: nextProfile.certificates,
        resumes: nextProfile.resumes,
      });
      return true;
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to sync profile with server.');
      return false;
    }
  };

  const persistProfile = async (next) => {
    setProfile(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
    await syncProfileBackend(next);
  };

  const handleSavePersonal = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      try {
        localStorage.setItem(storageKey, JSON.stringify(profile));
      } catch {
        // ignore storage quota errors
      }
      const trimmedName = nameInput.trim();
      if (trimmedName && trimmedName !== user?.name) {
        dispatch(updateUser({ name: trimmedName }));
      }
      const ok = await syncProfileBackend(profile, trimmedName || undefined);
      if (ok) {
        toast.success('Profile updated!');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lowerName = file.name.toLowerCase();
    const isAllowedType =
      file.type === 'application/pdf' ||
      file.type === 'application/x-pdf' ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.type === 'application/msword' ||
      lowerName.endsWith('.pdf') ||
      lowerName.endsWith('.docx') ||
      lowerName.endsWith('.doc');

    if (!isAllowedType) {
      toast.error('Please upload a PDF or DOCX file.');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Resume must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }
    if (profile.resumes.length >= 4) {
      toast.error('Maximum 4 resumes allowed. Remove one before uploading.');
      e.target.value = '';
      return;
    }

    setUploadingResume(true);
    try {
      if (normalizedRole === 'CANDIDATE') {
        const formData = new FormData();
        formData.append('resume', file);
        await candidatesService.uploadResume(formData);
      }

      const newResume = {
        id: Date.now().toString(),
        name: file.name,
        sizeKB: Math.max(1, Math.round(file.size / 1024)),
        isDefault: profile.resumes.length === 0,
        uploadedAt: new Date().toLocaleDateString(),
      };
      await persistProfile({ ...profile, resumes: [...profile.resumes, newResume] });
      toast.success('Resume uploaded & synced for ATS scoring!');
    } catch (err) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to upload resume.');
    } finally {
      setUploadingResume(false);
      e.target.value = '';
    }
  };

  const setDefaultResume = (id) => {
    persistProfile({
      ...profile,
      resumes: profile.resumes.map((r) => ({ ...r, isDefault: r.id === id })),
    });
  };

  const removeResume = (id) => {
    const remaining = profile.resumes.filter((r) => r.id !== id);
    if (remaining.length > 0 && !remaining.some((r) => r.isDefault)) {
      remaining[0].isDefault = true;
    }
    persistProfile({ ...profile, resumes: remaining });
  };

  const completionPercent = useMemo(() => {
    const checks = [
      Boolean(nameInput.trim()),
      Boolean(user?.email),
      Boolean(profile.phone.trim()),
      Boolean(profile.location.trim()),
      Boolean(profile.linkedin.trim()),
      Boolean(profile.summary.trim()),
      profile.skills.length > 0,
      profile.resumes.length > 0 || profile.experience.length > 0 || profile.education.length > 0,
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [nameInput, user?.email, profile]);

  const displayName = nameInput || user?.email?.split('@')[0] || normalizedRole;
  const displayEmail = user?.email || '';
  const avatarPhoto = user?.photoURL || user?.avatarUrl || user?.picture || null;
  const initials = getInitials(displayName);
  const memberId = `HG-${String(user?.id || user?._id || '25503').slice(-5).toUpperCase()}`;

  return (
    <div style={{ maxWidth: 1020, margin: '0 auto', padding: 'clamp(16px, 3vw, 28px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── 1. Profile Header Card ────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        style={{
          ...cardStyle,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 18,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: 18,
              flexShrink: 0,
              background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#fff',
              fontSize: 22,
              fontWeight: 800,
              overflow: 'hidden',
              boxShadow: '0 4px 16px rgba(61,80,22,0.28)',
            }}
          >
            {avatarPhoto ? (
              <img src={avatarPhoto} alt={displayName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              initials
            )}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <h1 style={{ fontSize: 'clamp(18px, 2.5vw, 22px)', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                {displayName}
              </h1>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '3px 9px',
                  borderRadius: 999,
                  background: 'rgba(22,163,74,0.12)',
                  color: '#16A34A',
                  border: '1px solid rgba(22,163,74,0.25)',
                }}
              >
                <CheckCircle2 size={12} /> Verified
              </span>
            </div>
            {displayEmail && (
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 3 }}>{displayEmail}</p>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  padding: '2px 9px',
                  borderRadius: 999,
                  background: 'var(--step-active-bg)',
                  color: 'var(--primary)',
                }}
              >
                {normalizedRole}
              </span>
              <span style={{ fontSize: 11.5, color: 'var(--text-muted)', fontWeight: 600 }}>
                ID: {memberId}
              </span>
            </div>
          </div>
        </div>

        {/* Dynamic Quick Stats */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ padding: '10px 14px', borderRadius: 12, background: 'var(--bg-surface)', border: '1px solid var(--border)', minWidth: 110 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)' }}>{completionPercent}%</div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>Profile Complete</div>
          </div>
          {normalizedRole === 'CANDIDATE' && (
            <div
              onClick={() => navigate('/candidate/resume-score')}
              style={{
                padding: '10px 14px',
                borderRadius: 12,
                background: 'var(--bg-surface)',
                border: '1px solid var(--border)',
                minWidth: 110,
                cursor: 'pointer',
              }}
            >
              <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--secondary)' }}>{atsScore}/100</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>ATS Score</div>
            </div>
          )}
        </div>
      </motion.div>

      {/* ── 2. Navigation Tabs ─────────────────────────────────── */}
      {visibleTabs.length > 1 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
          {visibleTabs.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '9px 15px',
                  borderRadius: 11,
                  border: `1px solid ${active ? 'var(--primary)' : 'var(--border)'}`,
                  background: active ? 'var(--step-active-bg)' : 'var(--bg-elevated)',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.15s ease',
                }}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* ── 3. Tab Content ─────────────────────────────────────── */}
      {activeTab === 'personal' && (
        <form onSubmit={handleSavePersonal} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Resumes Card (Candidate only) */}
          {normalizedRole === 'CANDIDATE' && (
          <div style={cardStyle}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
              <div>
                <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
                  Resumes ({profile.resumes.length}/4)
                </h3>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>PDF only, up to 1 MB</p>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                {normalizedRole === 'CANDIDATE' && (
                  <>
                    <button
                      type="button"
                      onClick={() => navigate('/candidate/resume-builder')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <FileText size={14} style={{ color: 'var(--primary)' }} /> Generate Resume
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/candidate/resume-score')}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: '1px solid var(--border)',
                        background: 'var(--bg-surface)',
                        color: 'var(--text-primary)',
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <Sparkles size={14} style={{ color: 'var(--primary)' }} /> Check ATS Score
                    </button>
                  </>
                )}
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '8px 14px',
                    borderRadius: 10,
                    background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                    color: '#fff',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  <Upload size={14} /> {uploadingResume ? 'Uploading...' : 'Upload Resume'}
                  <input type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" disabled={uploadingResume} onChange={handleResumeUpload} style={{ display: 'none' }} />
                </label>
              </div>
            </div>

            {profile.resumes.length === 0 ? (
              <div style={{ padding: '18px 14px', borderRadius: 12, border: '1px dashed var(--border)', textAlign: 'center', fontSize: 12.5, color: 'var(--text-muted)' }}>
                No resumes uploaded yet. Upload a PDF to keep your profile ready.
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 10 }}>
                {profile.resumes.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: 'var(--card-row-bg)',
                      border: `1px solid ${r.isDefault ? 'var(--primary)' : 'var(--border)'}`,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                      <FileText size={18} style={{ color: 'var(--primary)', flexShrink: 0 }} />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {r.name}
                        </div>
                        <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {r.sizeKB} KB · {r.isDefault ? 'Default' : r.uploadedAt}
                        </div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      {!r.isDefault && (
                        <button
                          type="button"
                          onClick={() => setDefaultResume(r.id)}
                          title="Set as default"
                          style={{ padding: 5, borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                        >
                          <Star size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeResume(r.id)}
                        title="Remove resume"
                        style={{ padding: 5, borderRadius: 7, border: 'none', background: 'transparent', color: 'var(--text-muted)', cursor: 'pointer' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* About You */}
          <div style={cardStyle}>
            <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px' }}>
              About You
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 14 }}>
              <div>
                <label style={labelStyle}>Full Name *</label>
                <div style={{ position: 'relative' }}>
                  <User size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your full name"
                    style={{ ...inputStyle, paddingLeft: 36 }}
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Email *</label>
                <div style={{ position: 'relative' }}>
                  <Mail size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="email"
                    value={displayEmail}
                    readOnly
                    style={{ ...inputStyle, paddingLeft: 36, opacity: 0.75, cursor: 'not-allowed' }}
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Mobile</label>
                <div style={{ position: 'relative' }}>
                  <Phone size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    placeholder="+91 98765 43210"
                    style={{ ...inputStyle, paddingLeft: 36 }}
                  />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Location</label>
                <div style={{ position: 'relative' }}>
                  <MapPin size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                  <input
                    type="text"
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    placeholder="City, Country"
                    style={{ ...inputStyle, paddingLeft: 36 }}
                  />
                </div>
              </div>
              {normalizedRole !== 'ADMIN' && (
                <>
                  <div>
                    <label style={labelStyle}>LinkedIn</label>
                    <div style={{ position: 'relative' }}>
                      <Link2 size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="url"
                        value={profile.linkedin}
                        onChange={(e) => setProfile({ ...profile, linkedin: e.target.value })}
                        placeholder="https://linkedin.com/in/..."
                        style={{ ...inputStyle, paddingLeft: 36 }}
                      />
                    </div>
                  </div>
                  {normalizedRole === 'CANDIDATE' && (
                    <div>
                      <label style={labelStyle}>GitHub</label>
                      <div style={{ position: 'relative' }}>
                        <Code2 size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                        <input
                          type="url"
                          value={profile.github}
                          onChange={(e) => setProfile({ ...profile, github: e.target.value })}
                          placeholder="https://github.com/..."
                          style={{ ...inputStyle, paddingLeft: 36 }}
                        />
                      </div>
                    </div>
                  )}
                  <div>
                    <label style={labelStyle}>Portfolio</label>
                    <div style={{ position: 'relative' }}>
                      <Globe size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
                      <input
                        type="url"
                        value={profile.portfolio}
                        onChange={(e) => setProfile({ ...profile, portfolio: e.target.value })}
                        placeholder="https://yourportfolio.dev"
                        style={{ ...inputStyle, paddingLeft: 36 }}
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Summary, Skills & Languages (hidden for Admin) */}
          {normalizedRole !== 'ADMIN' && (
            <div style={cardStyle}>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 14px' }}>
                Summary &amp; Skills
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label style={labelStyle}>Bio / Summary</label>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{profile.summary.length} / 350</span>
                  </div>
                  <textarea
                    rows={3}
                    maxLength={350}
                    value={profile.summary}
                    onChange={(e) => setProfile({ ...profile, summary: e.target.value })}
                    placeholder="Write a concise summary about your background and goals..."
                    style={{ ...inputStyle, resize: 'vertical' }}
                  />
                </div>
                <TagInput
                  label="Skills (Press Enter to add)"
                  tags={profile.skills}
                  placeholder="e.g. React, Python, SQL"
                  onChange={(skills) => setProfile({ ...profile, skills })}
                />
                <TagInput
                  label="Languages (Press Enter to add)"
                  tags={profile.languages}
                  placeholder="e.g. English, Hindi"
                  onChange={(languages) => setProfile({ ...profile, languages })}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '10px 20px',
                borderRadius: 12,
                border: 'none',
                cursor: saving ? 'not-allowed' : 'pointer',
                opacity: saving ? 0.7 : 1,
                fontSize: 13.5,
                fontWeight: 700,
                background: 'linear-gradient(135deg, var(--gradient-start), var(--gradient-end))',
                color: '#fff',
                boxShadow: '0 4px 14px rgba(61,80,22,0.28)',
              }}
            >
              <Save size={15} /> {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'education' && (
        <DynamicEntriesTab
          title="Education"
          icon={GraduationCap}
          emptyText="No education added yet. Click 'Add Education' to include your degree or institution."
          items={profile.education}
          fields={[
            { key: 'degree', label: 'Degree / Program', placeholder: 'B.Tech in Computer Science', required: true },
            { key: 'school', label: 'Institution', placeholder: 'University / College name', required: true },
            { key: 'year', label: 'Duration / Year', placeholder: '2021 - 2025' },
            { key: 'grade', label: 'CGPA / Percentage', placeholder: '8.5 CGPA' },
          ]}
          onAdd={(entry) => persistProfile({ ...profile, education: [entry, ...profile.education] })}
          onRemove={(id) => persistProfile({ ...profile, education: profile.education.filter((x) => x.id !== id) })}
        />
      )}

      {activeTab === 'projects' && normalizedRole !== 'RECRUITER' && (
        <DynamicEntriesTab
          title="Projects"
          icon={FolderGit2}
          emptyText="No projects added yet. Showcase your key projects here."
          items={profile.projects}
          fields={[
            { key: 'title', label: 'Project Title', placeholder: 'HireGenius AI Platform', required: true },
            { key: 'tech', label: 'Tech Stack', placeholder: 'React, Node.js, PostgreSQL' },
            { key: 'link', label: 'Project Link', type: 'url', placeholder: 'https://github.com/...' },
            { key: 'description', label: 'Description', type: 'textarea', placeholder: 'What did you build and achieve?', full: true },
          ]}
          onAdd={(entry) => persistProfile({ ...profile, projects: [entry, ...profile.projects] })}
          onRemove={(id) => persistProfile({ ...profile, projects: profile.projects.filter((x) => x.id !== id) })}
        />
      )}

      {activeTab === 'experience' && (
        <DynamicEntriesTab
          title="Experience"
          icon={Briefcase}
          emptyText="No experience added yet. Add internships, full-time roles, or freelance work."
          items={profile.experience}
          fields={[
            { key: 'role', label: 'Role / Title', placeholder: 'Software Engineer', required: true },
            { key: 'company', label: 'Company', placeholder: 'Organization name', required: true },
            { key: 'duration', label: 'Duration', placeholder: 'Jan 2024 - Present' },
            { key: 'summary', label: 'Highlights', type: 'textarea', placeholder: 'Key responsibilities and impact...', full: true },
          ]}
          onAdd={(entry) => persistProfile({ ...profile, experience: [entry, ...profile.experience] })}
          onRemove={(id) => persistProfile({ ...profile, experience: profile.experience.filter((x) => x.id !== id) })}
        />
      )}

      {activeTab === 'certificates' && (
        <DynamicEntriesTab
          title="Certificates"
          icon={Award}
          emptyText="No certificates added yet. Add certifications or courses you have completed."
          items={profile.certificates}
          fields={[
            { key: 'name', label: 'Certificate Name', placeholder: 'AWS Certified Developer', required: true },
            { key: 'issuer', label: 'Issuing Organization', placeholder: 'Amazon Web Services', required: true },
            { key: 'date', label: 'Issued Date', placeholder: 'May 2025' },
            { key: 'url', label: 'Credential URL', type: 'url', placeholder: 'https://...' },
          ]}
          onAdd={(entry) => persistProfile({ ...profile, certificates: [entry, ...profile.certificates] })}
          onRemove={(id) => persistProfile({ ...profile, certificates: profile.certificates.filter((x) => x.id !== id) })}
        />
      )}

      {extraFooter}
    </div>
  );
};

export default ProfileWorkspace;
