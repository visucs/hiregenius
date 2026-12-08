import { useState, useRef, useEffect } from 'react';
import {
  Video, VideoOff, Mic, MicOff, PhoneCall, PhoneOff,
  Copy, Check, ExternalLink, Link2, Sparkles, Send,
} from 'lucide-react';
import toast from 'react-hot-toast';
import aiInterviewsService from '../../services/aiInterviewsService';

const HubVideoInterviewBanner = ({ selectedJob, interviews = [], onSynced }) => {
  const storageKey = `hg_meet_url_job_${selectedJob?.id || 'default'}`;

  const [meetUrl, setMeetUrl] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [inCall, setInCall] = useState(false);
  const [camOn, setCamOn] = useState(true);
  const [micOn, setMicOn] = useState(true);
  const [copied, setCopied] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem(storageKey) || '';
    setMeetUrl(saved);
  }, [storageKey]);

  const handleMeetUrlChange = (val) => {
    setMeetUrl(val);
    localStorage.setItem(storageKey, val);
  };

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopStream();
  }, []);

  const handleStartCall = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      setInCall(true);
      setCamOn(true);
      setMicOn(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
      toast.success('In-app Video Call preview started!');
    } catch (err) {
      toast.error('Camera/Microphone permission needed: ' + (err.message || 'Blocked'));
    }
  };

  const handleEndCall = () => {
    stopStream();
    setInCall(false);
    toast.success('Video Call ended');
  };

  const toggleCam = () => {
    if (!streamRef.current) return;
    streamRef.current.getVideoTracks().forEach((t) => { t.enabled = !camOn; });
    setCamOn((v) => !v);
  };

  const toggleMic = () => {
    if (!streamRef.current) return;
    streamRef.current.getAudioTracks().forEach((t) => { t.enabled = !micOn; });
    setMicOn((v) => !v);
  };

  const isValidMeetUrl = /^https?:\/\/(meet\.google\.com|.*)/i.test(meetUrl.trim());

  const copyMeetLink = () => {
    if (!meetUrl.trim()) {
      toast.error('Please enter or create a Google Meet URL first');
      return;
    }
    navigator.clipboard?.writeText(meetUrl.trim());
    setCopied(true);
    toast.success('Google Meet link copied for candidate!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateGoogleMeet = () => {
    window.open('https://meet.google.com/new', '_blank', 'noopener,noreferrer');
    toast.success('Opened Google Meet — paste the generated link here!');
  };

  const handleJoinGoogleMeet = () => {
    if (!isValidMeetUrl) {
      toast.error('Enter a valid Google Meet URL (e.g. https://meet.google.com/abc-defg-hij)');
      return;
    }
    window.open(meetUrl.trim(), '_blank', 'noopener,noreferrer');
  };

  const handleSyncToInterviews = async () => {
    if (!isValidMeetUrl || !meetUrl.trim()) {
      toast.error('Enter a valid Google Meet URL first');
      return;
    }
    if (!interviews.length) {
      toast.error('No interviews found for this job to sync');
      return;
    }
    setSyncing(true);
    try {
      await Promise.all(
        interviews.map((iv) => aiInterviewsService.updateMeetingLink(iv.id, meetUrl.trim()))
      );
      toast.success(`Google Meet link synced to ${interviews.length} interview(s)! Candidates notified.`);
      if (onSynced) onSynced();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to sync Meet link');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div style={{ borderRadius: 20, background: 'var(--bg-elevated)', border: '1px solid var(--border)', overflow: 'hidden', marginBottom: 22 }}>
      <div style={{ height: 3, background: 'linear-gradient(90deg, #3D5016, #6B8A3A, #a3e635)' }} />
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* Header Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 11, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--primary)' }}>
              <Video size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: 15, fontWeight: 800, color: 'var(--text-primary)' }}>
                Google Meet & Live Video Interview Studio
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                Attach a recruiter Google Meet URL for {selectedJob?.title || 'this job'} or test camera/mic in-app.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleCreateGoogleMeet}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.28)', color: 'var(--primary)', cursor: 'pointer' }}
            >
              <Sparkles size={13} /> New Google Meet
            </button>

            {!inCall ? (
              <button
                type="button"
                onClick={handleStartCall}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 15px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: 'var(--card-row-bg)', border: '1px solid var(--border)', color: 'var(--text-primary)', cursor: 'pointer' }}
              >
                <PhoneCall size={13} /> Test Cam / Mic
              </button>
            ) : (
              <button
                type="button"
                onClick={handleEndCall}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 7, padding: '8px 15px', borderRadius: 10, fontSize: 12, fontWeight: 800, background: '#ef4444', color: '#fff', border: 'none', cursor: 'pointer' }}
              >
                <PhoneOff size={13} /> Stop Preview
              </button>
            )}
          </div>
        </div>

        {/* Google Meet URL Input Bar */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', padding: 12, borderRadius: 14, background: 'var(--card-row-bg)', border: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: '1 1 280px', minWidth: 0 }}>
            <Link2 size={15} style={{ color: 'var(--primary)', flexShrink: 0 }} />
            <input
              type="url"
              value={meetUrl}
              onChange={(e) => handleMeetUrlChange(e.target.value)}
              placeholder="Paste Google Meet URL (e.g. https://meet.google.com/abc-defg-hij)"
              style={{
                width: '100%',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-primary)',
                fontSize: 13,
                fontWeight: 600,
                outline: 'none',
              }}
            />
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={copyMeetLink}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '8px 13px', borderRadius: 9, fontSize: 12, fontWeight: 700, background: 'var(--bg-elevated)', border: '1px solid var(--border)', color: 'var(--text-primary)', cursor: 'pointer' }}
            >
              {copied ? <Check size={13} style={{ color: '#34d399' }} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy Link'}
            </button>

            <button
              type="button"
              disabled={syncing || !interviews.length}
              onClick={handleSyncToInterviews}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 9, fontSize: 12, fontWeight: 700, background: 'rgba(107,138,58,0.14)', border: '1px solid rgba(107,138,58,0.28)', color: 'var(--primary)', cursor: (syncing || !interviews.length) ? 'not-allowed' : 'pointer' }}
            >
              <Send size={13} /> {syncing ? 'Syncing...' : 'Sync to Candidates'}
            </button>

            <button
              type="button"
              onClick={handleJoinGoogleMeet}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 9, fontSize: 12, fontWeight: 800, background: 'linear-gradient(135deg, #3D5016, #6B8A3A)', color: '#fff', border: 'none', cursor: 'pointer', boxShadow: '0 4px 14px rgba(61,80,22,0.35)' }}
            >
              <ExternalLink size={13} /> Join Google Meet
            </button>
          </div>
        </div>

        {/* Optional In-App Camera/Mic Preview */}
        {inCall && (
          <div style={{ borderRadius: 16, background: '#090d05', border: '1px solid rgba(107,138,58,0.35)', padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: '#111', maxHeight: 300, aspectRatio: '16/9', margin: '0 auto', width: '100%', maxWidth: 520 }}>
              <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
              {!camOn && (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#11180b', color: '#94a3b8', fontSize: 13, fontWeight: 700 }}>
                  Camera Paused
                </div>
              )}
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10 }}>
              <button
                type="button"
                onClick={toggleCam}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: camOn ? 'rgba(107,138,58,0.2)' : 'rgba(239,68,68,0.2)', color: camOn ? '#a3e635' : '#f87171', border: '1px solid var(--border)', cursor: 'pointer' }}
              >
                {camOn ? <Video size={14} /> : <VideoOff size={14} />} {camOn ? 'Cam On' : 'Cam Off'}
              </button>
              <button
                type="button"
                onClick={toggleMic}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, fontSize: 12, fontWeight: 700, background: micOn ? 'rgba(107,138,58,0.2)' : 'rgba(239,68,68,0.2)', color: micOn ? '#a3e635' : '#f87171', border: '1px solid var(--border)', cursor: 'pointer' }}
              >
                {micOn ? <Mic size={14} /> : <MicOff size={14} />} {micOn ? 'Mic On' : 'Mic Off'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HubVideoInterviewBanner;
