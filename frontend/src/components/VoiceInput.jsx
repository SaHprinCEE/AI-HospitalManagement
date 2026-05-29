import React, { useState, useEffect, useRef } from 'react';

export default function VoiceInput({ language, onResult, onInterimResult, triggerListen, disabled }) {
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef(null);
  const silenceTimeoutRef = useRef(null);
  const latestTranscriptRef = useRef('');
  const hasCommittedRef = useRef(false);
  const manualStopRef = useRef(false);

  const clearSilenceTimer = () => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
  };

  const resetSilenceTimer = () => {
    clearSilenceTimer();
    // Increase silence timeout to 5 seconds to avoid premature auto-stop
    silenceTimeoutRef.current = setTimeout(() => {
      // Only auto-commit if not manually stopped
      if (!manualStopRef.current) {
        stopListeningAndCommit(true);
      }
    }, 5000);
  };

  const startListening = () => {
    if (disabled) return;

    // Reset manual stop flag for a fresh session
    manualStopRef.current = false;

    // Clear any previous active session cleanly
    stopListeningAndCommit(false);

    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      console.warn('Browser does not support Speech Recognition.');
      return;
    }

    // Map UI language codes to proper SpeechRecognition locale codes
    const localeMap = {
      'en-IN': 'en-US',
      'hi-IN': 'hi-IN',
      'bn-IN': 'bn-BD', // Bengali (Bangladesh) supported locale
      'ta-IN': 'ta-IN',
      'te-IN': 'te-IN',
    };
    const locale = localeMap[language] || language;

    const r = new SR();
    r.lang = locale;
    r.continuous = true;
    r.interimResults = true;
    recognitionRef.current = r;
    hasCommittedRef.current = false;
    latestTranscriptRef.current = '';

    r.onstart = () => {
      setListening(true);
      resetSilenceTimer();
    };

    r.onresult = (e) => {
      resetSilenceTimer();
      let finalTranscript = '';
      let interimTranscript = '';

      for (let i = 0; i < e.results.length; ++i) {
        if (e.results[i].isFinal) {
          const segment = e.results[i][0].transcript.trim();
          finalTranscript += segment + ' ';
          // Immediately commit final segment if not empty
          if (segment) {
            hasCommittedRef.current = true;
            onResult(segment);
          }
        } else {
          interimTranscript += e.results[i][0].transcript;
        }
      }

      const fullTranscript = (finalTranscript + interimTranscript).trim();
      latestTranscriptRef.current = fullTranscript;

      if (onInterimResult) {
        onInterimResult(fullTranscript);
      }
    };

    r.onerror = (event) => {
      console.error('Speech Recognition Error:', event.error);
      setListening(false);
      clearSilenceTimer();
    };

    r.onend = () => {
      setListening(false);
      clearSilenceTimer();
      // Auto-commit on normal session end if we have text and haven't committed yet
      if (!hasCommittedRef.current && latestTranscriptRef.current.trim()) {
        hasCommittedRef.current = true;
        onResult(latestTranscriptRef.current.trim());
      }
    };

    r.start();
  };

  const stopListeningAndCommit = (shouldCommit = true) => {
    clearSilenceTimer();

    if (recognitionRef.current) {
      // Temporarily nullify event handlers to prevent race conditions during manual stop
      recognitionRef.current.onend = null;
      recognitionRef.current.onerror = null;

      try {
        recognitionRef.current.stop();
      } catch (err) {
        console.warn('Error stopping recognition:', err);
      }
      recognitionRef.current = null;
    }

    setListening(false);

    if (shouldCommit && !hasCommittedRef.current && latestTranscriptRef.current.trim()) {
      hasCommittedRef.current = true;
      onResult(latestTranscriptRef.current.trim());
    }
  };

  const handleMicClick = () => {
    if (listening) {
      // Mark that this stop was triggered manually
      manualStopRef.current = true;
      stopListeningAndCommit(true);
    } else {
      startListening();
    }
  };

  useEffect(() => {
    if (triggerListen > 0 && !disabled) {
      startListening();
    }
  }, [triggerListen]);

  useEffect(() => {
    if (listening) {
      // If language changes while listening, restart recognition in the new language
      startListening();
    }
  }, [language]);

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      if (recognitionRef.current) {
        recognitionRef.current.onend = null;
        recognitionRef.current.onerror = null;
        try {
          recognitionRef.current.stop();
        } catch (_) {}
      }
    };
  }, []);

  return (
    <>
      <style>{`
        @keyframes voiceRipple {
          0% { transform: scale(0.95); opacity: 0.8; }
          50% { opacity: 0.3; }
          100% { transform: scale(1.4); opacity: 0; }
        }
        @keyframes voiceWaves {
          0% { height: 4px; }
          100% { height: 14px; }
        }
      `}</style>
      <button 
        type="button" 
        onClick={() => !disabled && handleMicClick()} 
        disabled={disabled}
        title={listening ? "Listening... Click to stop and send" : "Click to Speak"}
        style={{ 
          background: listening ? 'rgba(239, 68, 68, 0.2)' : 'var(--secondary-bg)', 
          color: listening ? '#ef4444' : '#818cf8', 
          padding: '0 20px', 
          border: listening ? '1.5px solid #ef4444' : 'none', 
          borderRadius: '12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          cursor: disabled ? 'not-allowed' : 'pointer',
          transition: 'all 0.3s',
          margin: 0,
          height: '42px',
          opacity: disabled ? 0.5 : 1,
          position: 'relative'
        }}
      >
        {listening && (
          <>
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              borderRadius: '12px',
              border: '2px solid rgba(239, 68, 68, 0.4)',
              pointerEvents: 'none',
              animation: 'voiceRipple 1.6s cubic-bezier(0.1, 0.8, 0.3, 1) infinite'
            }} />
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              borderRadius: '12px',
              border: '2px solid rgba(239, 68, 68, 0.4)',
              pointerEvents: 'none',
              animation: 'voiceRipple 1.6s cubic-bezier(0.1, 0.8, 0.3, 1) infinite',
              animationDelay: '0.8s'
            }} />
          </>
        )}
        
        {listening ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: '3px', height: '14px', zIndex: 1 }}>
              <span style={{ width: '3px', height: '6px', borderRadius: '1px', background: '#ef4444', animation: 'voiceWaves 0.6s ease-in-out infinite alternate', animationDelay: '0.1s' }} />
              <span style={{ width: '3px', height: '12px', borderRadius: '1px', background: '#ef4444', animation: 'voiceWaves 0.6s ease-in-out infinite alternate', animationDelay: '0.3s' }} />
              <span style={{ width: '3px', height: '6px', borderRadius: '1px', background: '#ef4444', animation: 'voiceWaves 0.6s ease-in-out infinite alternate', animationDelay: '0.5s' }} />
            </div>
            <span style={{ fontSize: '13px', fontWeight: 'bold', color: '#ef4444', zIndex: 1 }}>Listening...</span>
          </>
        ) : (
          <svg stroke="currentColor" fill="none" strokeWidth="2.5" viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round" style={{ width: '20px', height: '20px' }}>
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"></path>
            <line x1="12" y1="19" x2="12" y2="22"></line>
          </svg>
        )}
      </button>
    </>
  );
}