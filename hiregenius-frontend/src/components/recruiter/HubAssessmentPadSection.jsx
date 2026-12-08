import { useState, useEffect, useCallback } from 'react';
import {
  Bot, Sparkles, CheckCircle2, Trash2, RefreshCw, Clock, Award,
  Cpu, Send, Play, FileCheck2, RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import assessmentsService from '../../services/assessmentsService';

const QUESTION_TYPES = ['MCQ', 'CODING', 'DESCRIPTIVE', 'APTITUDE'];

const HubAssessmentPadSection = ({ selectedJobId, selectedJob }) => {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);

  // ADK Generator Config
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [questionCount, setQuestionCount] = useState(10);
  const [selectedTypes, setSelectedTypes] = useState(['MCQ', 'CODING', 'DESCRIPTIVE']);

  // Active Question Pad & Testing state
  const [activeAssessmentId, setActiveAssessmentId] = useState(null);
  const [testAnswers, setTestAnswers] = useState({});
  const [testResult, setTestResult] = useState(null);

  const loadAssessments = useCallback(async () => {
    if (!selectedJobId) {
      setAssessments([]);
      return;
    }
    setLoading(true);
    try {
      const res = await assessmentsService.listForJob(selectedJobId);
      const list = res?.data?.assessments || [];
      setAssessments(list);
      if (list.length > 0) {
        setActiveAssessmentId((prev) =>
          prev && list.some((a) => a.id === prev) ? prev : list[0].id
        );
      } else {
        setActiveAssessmentId(null);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load AI assessments');
    } finally {
      setLoading(false);
    }
  }, [selectedJobId]);

  useEffect(() => {
    setTestAnswers({});
    setTestResult(null);
    loadAssessments();
  }, [loadAssessments]);

  const toggleType = (type) => {
    setSelectedTypes((prev) =>
      prev.includes(type)
        ? (prev.length > 1 ? prev.filter((t) => t !== type) : prev)
        : [...prev, type]
    );
  };

  const handleGenerate = async () => {
    if (!selectedJobId) {
      toast.error('Please select a job position first.');
      return;
    }
    setGenerating(true);
    try {
      const res = await assessmentsService.generateForJob(selectedJobId, {
        difficulty,
        question_count: Number(questionCount),
        question_types: selectedTypes,
      });
      const created = res?.data;
      if (created) {
        setAssessments((prev) => [created, ...prev]);
        setActiveAssessmentId(created.id);
        setTestAnswers({});
        setTestResult(null);
        toast.success('Question Pad generated via Google ADK Agent!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'ADK Agent generation failed');
    } finally {
      setGenerating(false);
    }
  };

  const handleTogglePublish = async (assess) => {
    const nextStatus = assess.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const res = await assessmentsService.updateStatus(assess.id, nextStatus);
      const updated = res?.data;
      setAssessments((prev) => prev.map((a) => (a.id === assess.id ? updated : a)));
      toast.success(`Assessment marked as ${nextStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDelete = async (id) => {
    try {
      await assessmentsService.deleteAssessment(id);
      setAssessments((prev) => prev.filter((a) => a.id !== id));
      if (activeAssessmentId === id) {
        setActiveAssessmentId(null);
      }
      toast.success('Assessment deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Delete failed');
    }
  };

  const activeAssessment = assessments.find((a) => a.id === activeAssessmentId) || null;
  const activeQuestions = Array.isArray(activeAssessment?.questions_json)
    ? activeAssessment.questions_json
    : [];

  const handleRunQuestionTest = () => {
    if (activeQuestions.length === 0) return;
    let earned = 0;
    let total = 0;
    let correctMcq = 0;
    let totalMcq = 0;

    activeQuestions.forEach((q, idx) => {
      const marks = Number(q.marks || 2);
      total += marks;
      const ans = (testAnswers[idx] || '').trim();
      if (Array.isArray(q.options) && q.options.length > 0) {
        totalMcq += 1;
        if (ans && q.correct_answer && ans.toLowerCase() === String(q.correct_answer).trim().toLowerCase()) {
          correctMcq += 1;
          earned += marks;
        }
      } else if (ans.length >= 10) {
        earned += marks;
      }
    });

    setTestResult({
      earned,
      total,
      correctMcq,
      totalMcq,
      percentage: total > 0 ? Math.round((earned / total) * 100) : 0,
    });
    toast.success('Question Pad test evaluated!');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ADK Generator Controls */}
      <div style={{ borderRadius: 20, background: 'var(--bg-elevated)', border: '1px solid var(--border)', overflow: 'hidden' }}>
        <div style={{ height: 3, background: 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)' }} />
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 38, height: 38, borderRadius: 11, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
                <Bot size={18} />
              </div>
              <div>
                <h2 style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>
                  AI Assessment Pad {selectedJob ? `· ${selectedJob.title}` : ''}
                </h2>
                <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                  Generate role-specific questions with Google ADK Agent & test them live in the Question Pad.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={generating || !selectedJobId}
              onClick={handleGenerate}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 11, fontSize: 13, fontWeight: 800,
                background: generating ? 'rgba(107,138,58,0.35)' : 'linear-gradient(135deg, #3D5016, #6B8A3A)',
                color: '#fff', border: 'none', cursor: generating ? 'not-allowed' : 'pointer',
                boxShadow: '0 4px 16px rgba(61,80,22,0.38)',
              }}
            >
              {generating ? <RefreshCw size={14} className="animate-spin" /> : <Sparkles size={14} />}
              {generating ? 'Generating Question Pad...' : 'Generate Assessment'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14 }}>
            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Difficulty</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {['EASY', 'MEDIUM', 'HARD'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    style={{
                      flex: 1, padding: '8px 0', borderRadius: 9, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                      background: difficulty === d ? 'rgba(107,138,58,0.18)' : 'var(--card-row-bg)',
                      color: difficulty === d ? 'var(--primary)' : 'var(--text-secondary)',
                      border: difficulty === d ? '1px solid rgba(107,138,58,0.38)' : '1px solid var(--border)',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Questions ({questionCount})</label>
              <input
                type="range"
                min={5}
                max={25}
                value={questionCount}
                onChange={(e) => setQuestionCount(e.target.value)}
                style={{ width: '100%', accentColor: '#6B8A3A', marginTop: 8 }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 11, fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 6 }}>Question Types</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {QUESTION_TYPES.map((qt) => {
                  const active = selectedTypes.includes(qt);
                  return (
                    <button
                      key={qt}
                      type="button"
                      onClick={() => toggleType(qt)}
                      style={{
                        padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 700, cursor: 'pointer',
                        background: active ? 'rgba(107,138,58,0.18)' : 'var(--card-row-bg)',
                        color: active ? 'var(--primary)' : 'var(--text-muted)',
                        border: active ? '1px solid rgba(107,138,58,0.38)' : '1px solid var(--border)',
                      }}
                    >
                      {qt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Assessment Selector Pills + Active Question Pad */}
      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
          <RefreshCw size={22} className="animate-spin" style={{ margin: '0 auto 10px', display: 'block' }} />
          Loading Question Pads...
        </div>
      ) : assessments.length === 0 ? (
        <div style={{ padding: 48, textAlign: 'center', borderRadius: 20, background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
          <FileCheck2 size={32} style={{ color: 'var(--primary)', margin: '0 auto 10px' }} />
          <p style={{ fontSize: 16, fontWeight: 800, color: 'var(--text-primary)' }}>No AI Assessments yet for this job</p>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>Click "Generate Assessment" above to create and test a Question Pad.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 280px) minmax(0, 1fr)', gap: 18, alignItems: 'start' }}>
          {/* Left Saved Pads List */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {assessments.map((a) => {
              const selected = a.id === activeAssessmentId;
              return (
                <div
                  key={a.id}
                  onClick={() => { setActiveAssessmentId(a.id); setTestAnswers({}); setTestResult(null); }}
                  style={{
                    padding: 14, borderRadius: 14, cursor: 'pointer',
                    background: selected ? 'rgba(107,138,58,0.14)' : 'var(--bg-elevated)',
                    border: selected ? '1px solid rgba(107,138,58,0.40)' : '1px solid var(--border)',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 10, fontWeight: 800, color: a.status === 'PUBLISHED' ? '#34d399' : '#f59e0b' }}>{a.status}</span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>{a.difficulty}</span>
                  </div>
                  <p style={{ fontSize: 13, fontWeight: 800, color: 'var(--text-primary)', marginBottom: 4 }}>{a.title}</p>
                  <div style={{ display: 'flex', gap: 10, fontSize: 11, color: 'var(--text-muted)' }}>
                    <span><Clock size={10} style={{ display: 'inline' }} /> {a.duration_minutes}m</span>
                    <span><Award size={10} style={{ display: 'inline' }} /> {a.total_marks} marks</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Interactive Question Pad & Testing Area */}
          {activeAssessment && (
            <div style={{ borderRadius: 20, background: 'var(--bg-elevated)', border: '1px solid var(--border)', overflow: 'hidden' }}>
              <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: 17, fontWeight: 900, color: 'var(--text-primary)' }}>{activeAssessment.title}</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    Interactive Question Pad · {activeQuestions.length} Questions · {activeAssessment.total_marks} Marks
                  </p>
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={handleRunQuestionTest}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, fontSize: 12, fontWeight: 800, background: 'linear-gradient(135deg, #3D5016, #6B8A3A)', color: '#fff', border: 'none', cursor: 'pointer' }}
                  >
                    <Play size={13} /> Run Question Test
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTestAnswers({}); setTestResult(null); }}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 12px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'var(--card-row-bg)', border: '1px solid var(--border)', color: 'var(--text-secondary)', cursor: 'pointer' }}
                  >
                    <RotateCcw size={13} /> Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePublish(activeAssessment)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 13px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.28)', color: 'var(--primary)', cursor: 'pointer' }}
                  >
                    {activeAssessment.status === 'PUBLISHED' ? <CheckCircle2 size={13} /> : <Send size={13} />}
                    {activeAssessment.status === 'PUBLISHED' ? 'Published' : 'Publish'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(activeAssessment.id)}
                    style={{ padding: '8px 10px', borderRadius: 10, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)', color: '#ef4444', cursor: 'pointer' }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
                {activeAssessment.agent_meta_json?.tools_used?.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Cpu size={12} /> ADK Tools:
                    </span>
                    {activeAssessment.agent_meta_json.tools_used.map((t) => (
                      <span key={t} style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: 'rgba(107,138,58,0.12)', color: 'var(--primary)' }}>
                        {t}
                      </span>
                    ))}
                  </div>
                )}

                {testResult && (
                  <div style={{ padding: 14, borderRadius: 14, background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.32)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <p style={{ fontSize: 13, fontWeight: 800, color: '#34d399' }}>
                        Test Score: {testResult.earned} / {testResult.total} ({testResult.percentage}%)
                      </p>
                      <p style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        MCQ Accuracy: {testResult.correctMcq}/{testResult.totalMcq} correct
                      </p>
                    </div>
                  </div>
                )}

                {activeQuestions.map((q, idx) => (
                  <div key={idx} style={{ padding: 16, borderRadius: 14, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--primary)' }}>Q{idx + 1}</span>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 7px', borderRadius: 6, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-secondary)' }}>{q.type}</span>
                        {q.skill_tag && <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text-muted)' }}>{q.skill_tag}</span>}
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)' }}>{q.marks} marks</span>
                    </div>
                    <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.5, marginBottom: 10 }}>{q.question}</p>

                    {Array.isArray(q.options) && q.options.length > 0 ? (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
                        {q.options.map((opt, oi) => {
                          const chosen = testAnswers[idx] === opt;
                          const isCorrect = testResult && q.correct_answer === opt;
                          return (
                            <button
                              key={oi}
                              type="button"
                              onClick={() => setTestAnswers((prev) => ({ ...prev, [idx]: opt }))}
                              style={{
                                textAlign: 'left',
                                fontSize: 12,
                                padding: '9px 12px',
                                borderRadius: 9,
                                cursor: 'pointer',
                                background: chosen ? 'rgba(107,138,58,0.18)' : 'var(--bg-elevated)',
                                border: isCorrect
                                  ? '1px solid #34d399'
                                  : chosen
                                  ? '1px solid var(--primary)'
                                  : '1px solid var(--border)',
                                color: 'var(--text-primary)',
                                fontWeight: chosen ? 700 : 500,
                              }}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={3}
                        value={testAnswers[idx] || ''}
                        onChange={(e) => setTestAnswers((prev) => ({ ...prev, [idx]: e.target.value }))}
                        placeholder="Type test answer or code snippet here to validate..."
                        style={{
                          width: '100%', padding: '9px 12px', borderRadius: 10, fontSize: 12,
                          background: 'var(--bg-elevated)', border: '1px solid var(--border)',
                          color: 'var(--text-primary)', outline: 'none', boxSizing: 'border-box',
                        }}
                      />
                    )}
                    {q.rubric && (
                      <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 8 }}>
                        <strong>Rubric:</strong> {q.rubric}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default HubAssessmentPadSection;
