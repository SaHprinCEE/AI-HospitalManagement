import React, { useState, useEffect, useRef } from 'react';
import VoiceInput from '../components/VoiceInput';
import { useNavigate } from 'react-router-dom';

/* ─────────────── Doctor Profile Modal ─────────────── */
function DoctorProfileModal({ doc, onClose, onSelect }) {
  if (!doc) return null;
  return (
    <div style={{
      position: 'fixed', inset: 0,
      background: 'rgba(0,0,0,0.70)',
      backdropFilter: 'blur(10px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 99999, padding: '20px'
    }}>
      <div style={{
        width: '100%', maxWidth: '400px',
        background: 'var(--surface-bg)',
        border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: '20px',
        padding: '28px',
        boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
        color: 'var(--text-color)'
      }}>
        {/* Avatar */}
        <div style={{ textAlign: 'center', marginBottom: '20px' }}>
          <div style={{
            width: '80px', height: '80px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '36px', marginBottom: '12px'
          }}>👨‍⚕️</div>
          <h2 style={{ margin: '0 0 4px', fontSize: '20px' }}>{doc.name}</h2>
          <span style={{
            background: 'rgba(99,102,241,0.15)', color: '#818cf8',
            padding: '4px 14px', borderRadius: '20px', fontSize: '13px', fontWeight: '600'
          }}>{doc.specialization}</span>
        </div>

        {/* Stats Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '20px' }}>
          {[
            { label: 'Experience', value: `${doc.experience} Years`, icon: '🏅' },
            { label: 'Consultation Fee', value: `₹${doc.fee}`, icon: '💵' },
            { label: 'Age', value: `${doc.age} Years`, icon: '🎂' },
            { label: 'Available Days', value: doc.availableDays, icon: '📅' },
          ].map(({ label, value, icon }) => (
            <div key={label} style={{
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: '12px', padding: '14px', textAlign: 'center'
            }}>
              <div style={{ fontSize: '22px', marginBottom: '6px' }}>{icon}</div>
              <div style={{ fontSize: '11px', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: '4px' }}>{label}</div>
              <div style={{ fontWeight: '700', fontSize: '14px' }}>{value}</div>
            </div>
          ))}
        </div>

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '12px', borderRadius: '10px',
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'transparent', color: 'var(--text-color)',
            fontWeight: '600', cursor: 'pointer', fontSize: '14px'
          }}>Close</button>
          <button onClick={() => { onSelect(doc); onClose(); }} style={{
            flex: 2, padding: '12px', borderRadius: '10px',
            border: 'none', background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
            color: '#fff', fontWeight: '700', cursor: 'pointer', fontSize: '14px'
          }}>📅 Book Appointment</button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Department Grid Widget ─────────────── */
function DepartmentWidget({ departments, onSelect, disabled, language }) {
  const [hovered, setHovered] = useState(null);
  
  const translateDept = (dept, lang) => {
    if (lang === 'hi-IN') {
      if (dept.includes('Cardiology')) return 'हृदय रोग (Cardiology)';
      if (dept.includes('Orthopedics')) return 'अस्थि रोग (Orthopedics)';
      if (dept.includes('Neurology')) return 'तंत्रिका रोग (Neurology)';
      if (dept.includes('Dermatology')) return 'त्वचा रोग (Dermatology)';
      if (dept.includes('Pediatrics')) return 'बाल रोग (Pediatrics)';
      if (dept.includes('General Medicine')) return 'सामान्य चिकित्सा (General Medicine)';
    } else if (lang === 'bn-IN') {
      if (dept.includes('Cardiology')) return 'হৃদরোগ (Cardiology)';
      if (dept.includes('Orthopedics')) return 'অস্থিরোগ (Orthopedics)';
      if (dept.includes('Neurology')) return 'স্নায়ুরোগ (Neurology)';
      if (dept.includes('Dermatology')) return 'চর্মরোগ (Dermatology)';
      if (dept.includes('Pediatrics')) return 'শিশুবিজ্ঞান (Pediatrics)';
      if (dept.includes('General Medicine')) return 'সাধারণ চিকিৎসা (General Medicine)';
    } else if (lang === 'ta-IN') {
      if (dept.includes('Cardiology')) return 'இதயவியல் (Cardiology)';
      if (dept.includes('Orthopedics')) return 'எலும்பியல் (Orthopedics)';
      if (dept.includes('Neurology')) return 'நரம்பியல் (Neurology)';
      if (dept.includes('Dermatology')) return 'தோல் மருத்துவம் (Dermatology)';
      if (dept.includes('Pediatrics')) return 'குழந்தை மருத்துவம் (Pediatrics)';
      if (dept.includes('General Medicine')) return 'பொது மருத்துவம் (General Medicine)';
    } else if (lang === 'te-IN') {
      if (dept.includes('Cardiology')) return 'కార్డియాలజీ (Cardiology)';
      if (dept.includes('Orthopedics')) return 'ఆర్థోపెడిక్స్ (Orthopedics)';
      if (dept.includes('Neurology')) return 'న్యూరాలజీ (Neurology)';
      if (dept.includes('Dermatology')) return 'డెర్మటాలజీ (Dermatology)';
      if (dept.includes('Pediatrics')) return 'పిడియాట్రిక్స్ (Pediatrics)';
      if (dept.includes('General Medicine')) return 'జనరల్ మెడిసిన్ (General Medicine)';
    }
    return dept;
  };

  const getDeptIcon = (dept) => {
    const d = dept.toLowerCase();
    if (d.includes('cardio')) return '❤️';
    if (d.includes('pediat')) return '👶';
    if (d.includes('derma')) return '🧴';
    if (d.includes('neuro')) return '🧠';
    if (d.includes('ortho')) return '🦴';
    if (d.includes('surger')) return '🩺';
    if (d.includes('uro')) return '💧';
    if (d.includes('oncol')) return '🎗️';
    if (d.includes('endo')) return '🧬';
    if (d.includes('psych')) return '💬';
    if (d.includes('ophthal')) return '👁️';
    if (d.includes('ent')) return '👂';
    if (d.includes('nephro')) return '🧼';
    if (d.includes('general')) return '🩺';
    return '🏥';
  };

  return (
    <div style={{ 
      marginTop: '14px', 
      display: 'grid', 
      gridTemplateColumns: 'repeat(auto-fill, minmax(130px, 1fr))', 
      gap: '10px',
      maxHeight: '220px',
      overflowY: 'auto',
      padding: '4px',
      borderRadius: '8px'
    }}>
      {departments.map((d, idx) => (
        <button
          key={d}
          onClick={() => !disabled && onSelect(d)}
          disabled={disabled}
          onMouseEnter={() => !disabled && setHovered(idx)}
          onMouseLeave={() => setHovered(null)}
          style={{
            background: hovered === idx ? 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(59,130,246,0.25))' : 'rgba(255, 255, 255, 0.05)',
            border: hovered === idx ? '1.5px solid rgba(99, 102, 241, 0.8)' : '1.5px solid rgba(255, 255, 255, 0.1)',
            borderRadius: '12px',
            padding: '12px 10px',
            color: 'var(--text-color)',
            fontSize: '13px',
            fontWeight: '600',
            cursor: disabled ? 'not-allowed' : 'pointer',
            opacity: disabled ? 0.6 : 1,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px',
            transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            transform: hovered === idx ? 'translateY(-2px)' : 'none',
            boxShadow: hovered === idx ? '0 8px 20px rgba(99, 102, 241, 0.25)' : 'none'
          }}
        >
          <span style={{ fontSize: '20px' }}>{getDeptIcon(d)}</span>
          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', width: '100%' }}>{translateDept(d, language)}</span>
        </button>
      ))}
    </div>
  );
}

/* ─────────────── Doctor Card List Widget ─────────────── */
function DoctorListWidget({ doctors, onViewProfile, onSelect, disabled, language }) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const t = (key) => {
    if (language === 'hi-IN') {
      if (key === 'Experience:') return 'अनुभव:';
      if (key === 'Years') return 'वर्ष';
      if (key === 'Fee') return 'शुल्क';
      if (key === 'Profile') return 'प्रोफ़ाइल';
      if (key === 'Select & Book') return 'चुनें और बुक करें';
    }
    if (language === 'bn-IN') {
      if (key === 'Experience:') return 'অভিজ্ঞতা:';
      if (key === 'Years') return 'বছর';
      if (key === 'Fee') return 'ফি';
      if (key === 'Profile') return 'প্রোফাইল';
      if (key === 'Select & Book') return 'বেছে নিন এবং বুক করুন';
    }
    if (language === 'ta-IN') {
      if (key === 'Experience:') return 'அனுபவம்:';
      if (key === 'Years') return 'ஆண்டுகள்';
      if (key === 'Fee') return 'கட்டணம்';
      if (key === 'Profile') return 'சுயவிவரம்';
      if (key === 'Select & Book') return 'தேர்வு செய்து முன்பதிவு செய்';
    }
    if (language === 'te-IN') {
      if (key === 'Experience:') return 'అనుభవం:';
      if (key === 'Years') return 'సంవత్సరాలు';
      if (key === 'Fee') return 'ఫీజు';
      if (key === 'Profile') return 'ప్రొఫైల్';
      if (key === 'Select & Book') return 'ఎంచుకోండి మరియు బుక్ చేయండి';
    }
    return key;
  };

  return (
    <div style={{ 
      marginTop: '14px', 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '12px',
      maxHeight: '300px',
      overflowY: 'auto',
      padding: '4px'
    }}>
      {doctors.map((d, idx) => (
        <div
          key={d.doctorId}
          onMouseEnter={() => !disabled && setHoveredIdx(idx)}
          onMouseLeave={() => setHoveredIdx(null)}
          style={{
            background: hoveredIdx === idx ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.03)',
            border: hoveredIdx === idx ? '1px solid rgba(99, 102, 241, 0.6)' : '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            transition: 'all 0.2s ease',
            transform: hoveredIdx === idx ? 'translateY(-2px)' : 'none',
            boxShadow: hoveredIdx === idx ? '0 10px 25px rgba(0, 0, 0, 0.2)' : 'none',
            opacity: disabled ? 0.7 : 1
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '40px', height: '40px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '18px'
            }}>👨‍⚕️</div>
            <div style={{ flex: 1, textAlign: 'left' }}>
              <h4 style={{ margin: '0 0 2px', fontSize: '14px', fontWeight: '700', color: 'var(--text-color)' }}>{d.name}</h4>
              <span style={{ fontSize: '11px', opacity: 0.6 }}>{t('Experience:')} {d.experience} {t('Years')}</span>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '14px', fontWeight: '800', color: '#818cf8' }}>₹{d.fee}</span>
              <span style={{ display: 'block', fontSize: '9px', opacity: 0.5 }}>{t('Fee')}</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
            <button
              onClick={() => !disabled && onViewProfile(d)}
              disabled={disabled}
              style={{
                flex: 1,
                background: 'transparent',
                border: '1px solid rgba(99, 102, 241, 0.4)',
                borderRadius: '8px',
                color: '#818cf8',
                fontWeight: '600',
                fontSize: '12px',
                padding: '8px 0',
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.2s'
              }}
              onMouseEnter={e => !disabled && (e.currentTarget.style.backgroundColor = 'rgba(99,102,241,0.08)')}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
            >
              🔍 {t('Profile')}
            </button>
            <button
              onClick={() => !disabled && onSelect(d)}
              disabled={disabled}
              style={{
                flex: 2,
                background: 'linear-gradient(135deg, #6366f1, #3b82f6)',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontWeight: '700',
                fontSize: '12px',
                padding: '8px 0',
                cursor: disabled ? 'not-allowed' : 'pointer',
                transition: 'opacity 0.2s'
              }}
              onMouseEnter={e => !disabled && (e.currentTarget.style.opacity = '0.9')}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
              📅 {t('Select & Book')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────── Date & Time Picker Widget ─────────────── */
function DateTimeWidget({ doctorName, onConfirm, disabled, language }) {
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const slots = ['09:00 AM', '10:30 AM', '12:00 PM', '02:00 PM', '03:30 PM', '05:00 PM'];
  const minDate = new Date(); minDate.setDate(minDate.getDate() + 1);
  const minStr = minDate.toISOString().split('T')[0];

  const t = (key) => {
    if (language === 'hi-IN') {
      if (key === 'Schedule with Dr.') return 'डॉ. के साथ शेड्यूल करें';
      if (key === 'Choose Date') return 'तारीख चुनें';
      if (key === 'Time Slot') return 'समय स्लॉट';
      if (key === 'Confirm Date & Time →') return 'दिनांक और समय की पुष्टि करें →';
    }
    if (language === 'bn-IN') {
      if (key === 'Schedule with Dr.') return 'ডাঃ এর সাথে শিডিউল করুন';
      if (key === 'Choose Date') return 'তারিখ বেছে নিন';
      if (key === 'Time Slot') return 'সময় স্লট';
      if (key === 'Confirm Date & Time →') return 'তারিখ ও সময় নিশ্চিত করুন →';
    }
    if (language === 'ta-IN') {
      if (key === 'Schedule with Dr.') return 'டாக்டர் உடன் திட்டமிடுங்கள்';
      if (key === 'Choose Date') return 'தேதியைத் தேர்ந்தெடுக்கவும்';
      if (key === 'Time Slot') return 'நேர இடைவெளி';
      if (key === 'Confirm Date & Time →') return 'தேதி மற்றும் நேரத்தை உறுதிப்படுத்தவும் →';
    }
    if (language === 'te-IN') {
      if (key === 'Schedule with Dr.') return 'డాక్టర్‌తో షెడ్యూల్ చేయండి';
      if (key === 'Choose Date') return 'తేదీని ఎంచుకోండి';
      if (key === 'Time Slot') return 'సమయం స్లాట్';
      if (key === 'Confirm Date & Time →') return 'తేదీ మరియు సమయాన్ని నిర్ధారించండి →';
    }
    return key;
  };

  return (
    <div style={{
      marginTop: '14px',
      background: 'rgba(255,255,255,0.03)',
      border: '1px solid rgba(255,255,255,0.08)',
      borderRadius: '14px', padding: '16px',
      opacity: disabled ? 0.7 : 1
    }}>
      <h4 style={{ margin: '0 0 14px', color: '#818cf8', fontSize: '15px' }}>
        📅 {t('Schedule with Dr.')} {doctorName}
      </h4>

      <label style={{ display: 'block', fontSize: '12px', opacity: 0.7, marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.8px' }}>{t('Choose Date')}</label>
      <input type="date" min={minStr} value={date} onChange={e => !disabled && setDate(e.target.value)} disabled={disabled}
        style={{
          width: '100%', padding: '10px 14px', borderRadius: '8px',
          border: '1.5px solid rgba(99,102,241,0.4)',
          background: 'var(--surface-bg)', color: 'var(--text-color)',
          fontSize: '14px', marginBottom: '14px', boxSizing: 'border-box',
          cursor: disabled ? 'not-allowed' : 'text'
        }} />

      <label style={{ display: 'block', fontSize: '12px', opacity: 0.7, marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.8px' }}>{t('Time Slot')}</label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginBottom: '16px' }}>
        {slots.map(s => (
          <button key={s} onClick={() => !disabled && setSlot(s)} disabled={disabled} style={{
            padding: '8px 4px', borderRadius: '8px', fontSize: '12px', fontWeight: '600', cursor: disabled ? 'not-allowed' : 'pointer',
            border: slot === s ? '2px solid #6366f1' : '1.5px solid rgba(255,255,255,0.10)',
            background: slot === s ? 'rgba(99,102,241,0.20)' : 'transparent',
            color: slot === s ? '#818cf8' : 'var(--text-color)',
            transition: 'all 0.15s'
          }}>{s}</button>
        ))}
      </div>

      <button
        onClick={() => {
          if (disabled) return;
          if (!date || !slot) { alert('Please select both a date and a time slot.'); return; }
          onConfirm(`Selected Date: ${date}, Time: ${slot}`);
        }}
        disabled={disabled}
        style={{
          width: '100%', padding: '12px', borderRadius: '10px', border: 'none',
          background: disabled ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg, #6366f1, #3b82f6)',
          color: disabled ? 'rgba(255,255,255,0.3)' : '#fff', fontWeight: '700', fontSize: '14px', cursor: disabled ? 'not-allowed' : 'pointer'
        }}
      >{t('Confirm Date & Time →')}</button>
    </div>
  );
}

/* ─────────────── Confirm Booking Widget ─────────────── */
function ConfirmBookingWidget({ data, onConfirm, onCancel, disabled, language }) {
  const t = (key) => {
    if (language === 'hi-IN') {
      if (key === 'Confirm Your Booking') return 'अपनी बुकिंग की पुष्टि करें';
      if (key === 'Doctor') return 'डॉक्टर';
      if (key === 'Fee') return 'शुल्क';
      if (key === 'Date') return 'दिनांक';
      if (key === 'Time') return 'समय';
      if (key === 'Cancel') return 'रद्द करें';
      if (key === 'Confirm Booking') return 'बुकिंग की पुष्टि करें';
    }
    if (language === 'bn-IN') {
      if (key === 'Confirm Your Booking') return 'আপনার বুকিং নিশ্চিত করুন';
      if (key === 'Doctor') return 'ডাক্তার';
      if (key === 'Fee') return 'ফি';
      if (key === 'Date') return 'তারিখ';
      if (key === 'Time') return 'সময়';
      if (key === 'Cancel') return 'বাতিল করুন';
      if (key === 'Confirm Booking') return 'বুকিং নিশ্চিত করুন';
    }
    if (language === 'ta-IN') {
      if (key === 'Confirm Your Booking') return 'உங்கள் முன்பதிவை உறுதிப்படுத்தவும்';
      if (key === 'Doctor') return 'மருத்துவர்';
      if (key === 'Fee') return 'கட்டணம்';
      if (key === 'Date') return 'தேதி';
      if (key === 'Time') return 'நேரம்';
      if (key === 'Cancel') return 'ரத்து செய்';
      if (key === 'Confirm Booking') return 'முன்பதிவை உறுதிப்படுத்து';
    }
    if (language === 'te-IN') {
      if (key === 'Confirm Your Booking') return 'మీ బుకింగ్‌ను నిర్ధారించండి';
      if (key === 'Doctor') return 'డాక్టర్';
      if (key === 'Fee') return 'ఫీజు';
      if (key === 'Date') return 'తేదీ';
      if (key === 'Time') return 'సమయం';
      if (key === 'Cancel') return 'రద్దు చేయండి';
      if (key === 'Confirm Booking') return 'బుకింగ్ నిర్ధారించండి';
    }
    return key;
  };

  return (
    <div style={{
      marginTop: '14px',
      background: 'rgba(16,185,129,0.06)',
      border: '1.5px solid rgba(16,185,129,0.25)',
      borderRadius: '14px', padding: '18px',
      opacity: disabled ? 0.7 : 1
    }}>
      <h4 style={{ margin: '0 0 14px', color: '#10b981', fontSize: '15px' }}>📋 {t('Confirm Your Booking')}</h4>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '18px', fontSize: '14px' }}>
        {[
          [`👨‍⚕️ ${t('Doctor')}`, `${data.doctorName} (${data.specialization})`],
          [`💵 ${t('Fee')}`, `₹${data.fee}`],
          [`📅 ${t('Date')}`, data.date],
          [`🕒 ${t('Time')}`, data.timeSlot],
        ].map(([label, value]) => (
          <div key={label} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: '6px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            <span style={{ opacity: 0.7 }}>{label}</span>
            <span style={{ fontWeight: '700' }}>{value}</span>
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: '10px' }}>
        <button onClick={() => !disabled && onCancel()} disabled={disabled} style={{
          flex: 1, padding: '11px', borderRadius: '10px',
          border: '1px solid rgba(255,255,255,0.12)', background: 'transparent',
          color: 'var(--text-color)', fontWeight: '600', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '14px'
        }}>{t('Cancel')}</button>
        <button onClick={() => !disabled && onConfirm()} disabled={disabled} style={{
          flex: 2, padding: '11px', borderRadius: '10px', border: 'none',
          background: disabled ? 'rgba(255,255,255,0.1)' : 'linear-gradient(135deg, #10b981, #059669)',
          color: disabled ? 'rgba(255,255,255,0.3)' : '#fff', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '14px'
        }}>✅ {t('Confirm Booking')}</button>
      </div>
    </div>
  );
}

/* ─────────────── Chat Bubble Renderer ─────────────── */
function ChatBubble({ msg, sendMessage, setProfileDoc, loading, language }) {
  const isUser = msg.role === 'user';
  return (
    <div style={{
      display: 'flex', flexDirection: 'column',
      alignItems: isUser ? 'flex-end' : 'flex-start',
      marginBottom: '16px'
    }}>
      <div style={{
        maxWidth: '88%',
        background: isUser ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : 'var(--surface-bg)',
        color: 'var(--text-color)',
        padding: '13px 16px', borderRadius: isUser ? '18px 18px 4px 18px' : '18px 18px 18px 4px',
        boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
        fontSize: '14px', lineHeight: '1.6', whiteSpace: 'pre-wrap',
        border: isUser ? 'none' : '1px solid rgba(255,255,255,0.08)'
      }}>
        {msg.text}

        {/* DEPARTMENT DROPDOWN */}
        {msg.widgetType === 'department_select' && msg.widgetData && (
          <DepartmentWidget
            departments={msg.widgetData}
            onSelect={dept => sendMessage(dept, false)}
            disabled={loading}
            language={language}
          />
        )}

        {/* DOCTOR SELECT DROPDOWN */}
        {msg.widgetType === 'doctor_select' && msg.widgetData && (
          <DoctorListWidget
            doctors={msg.widgetData}
            onViewProfile={doc => setProfileDoc(doc)}
            onSelect={doc => sendMessage(`Selected Doctor ID: ${doc.doctorId}`, false)}
            disabled={loading}
            language={language}
          />
        )}

        {/* DATE & TIME PICKER */}
        {msg.widgetType === 'datetime_select' && msg.widgetData && (
          <DateTimeWidget
            doctorName={msg.widgetData.name}
            onConfirm={str => sendMessage(str, false)}
            disabled={loading}
            language={language}
          />
        )}

        {/* CONFIRM BOOKING PANEL */}
        {msg.widgetType === 'confirm_booking' && msg.widgetData && (
          <ConfirmBookingWidget
            data={msg.widgetData}
            onConfirm={() => sendMessage('YES', false)}
            onCancel={() => sendMessage('NO', false)}
            disabled={loading}
            language={language}
          />
        )}
      </div>
    </div>
  );
}

/* ─────────────── Main Chat Component ─────────────── */
export default function Chat({ isEmbedded = false, onBookingSuccess }) {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [muted, setMuted] = useState(false);
  const [profileDoc, setProfileDoc] = useState(null);
  const [triggerListen, setTriggerListen] = useState(0);
  const chatEndRef = useRef(null);
  const utteranceRef = useRef(null);
  const ignoreSpeechEndRef = useRef(false);
  const navigate = useNavigate();

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const detectLanguage = (text) => {
    if (/[\u0900-\u097F]/.test(text)) return 'hi-IN';
    if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
    if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
    if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
    return 'en-IN';
  };

  const speakText = (text, langCode, onEnd) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    
    ignoreSpeechEndRef.current = false; // Reset the ignore flag when starting a new utterance
    
    // Map to appropriate speech synthesis locale
    const synthesisMap = {
      'en-IN': 'en-US',
      'hi-IN': 'hi-IN',
      'bn-IN': 'bn-BD',
      'ta-IN': 'ta-IN',
      'te-IN': 'te-IN'
    };
    const synthLang = synthesisMap[langCode] || langCode;
    
    const u = new SpeechSynthesisUtterance(text);
    u.lang = synthLang;
    // Choose a voice that matches the language, fallback to default
    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find(v => v.lang.startsWith(synthLang));
    if (matched) u.voice = matched;
    if (onEnd) {
      u.onend = () => {
        if (!ignoreSpeechEndRef.current) {
          onEnd();
        }
      };
      u.onerror = () => {
        if (!ignoreSpeechEndRef.current) {
          onEnd();
        }
      };
    }
    utteranceRef.current = u;
    window.speechSynthesis.speak(u);
  };

  const sendMessage = async (textToSend, isVoice = false) => {
    if (!textToSend.trim() || loading) return;
    setLoading(true);
    setMessages(prev => [...prev, { role: 'user', text: textToSend }]);
    setInput('');

    try {
      const res = await fetch('http://localhost:8080/api/chat/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify({ message: textToSend, language })
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 401) { navigate('/login'); setLoading(false); return; }
        throw new Error(data.message || 'Error');
      }

      // Parse widget JSON if present
      let parsedWidget = null;
      let textToShow = data.reply;
      try {
        if (data.reply && data.reply.trim().startsWith('{')) {
          const parsed = JSON.parse(data.reply);
          if (parsed.type === 'widget') {
            parsedWidget = parsed;
            textToShow = parsed.text;
          }
        }
      } catch (_) { /* plain text */ }

      setMessages(prev => [...prev, {
        role: 'assistant',
        text: textToShow,
        widgetType: parsedWidget?.widgetType ?? null,
        widgetData: parsedWidget?.data ?? null,
      }]);

      // Auto-switch to records tab after booking confirmed
      if (textToShow.includes('Booked Successfully') || textToShow.includes('🎉')) {
        if (onBookingSuccess) setTimeout(onBookingSuccess, 2000);
      }

      const detectedLang = detectLanguage(textToShow);
      if (isVoice && !muted) {
        speakText(textToShow, detectedLang, () => {
          setTriggerListen(prev => prev + 1);
        });
      }
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: '⚠️ ' + err.message }]);
    } finally {
      setLoading(false);
    }
  };

  const resetSession = async () => {
    try {
      await fetch('http://localhost:8080/api/chat/reset-session', {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
      });
    } catch (_) {}
    setMessages([]);
  };

  return (
    <div
      className={isEmbedded ? '' : 'container'}
      style={{ maxWidth: isEmbedded ? '100%' : '800px', display: 'flex', flexDirection: 'column', height: isEmbedded ? '100%' : 'auto' }}
    >
      {/* Header (standalone only) */}
      {!isEmbedded && (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <h2 style={{ margin: 0, background: 'linear-gradient(135deg,#818cf8,#3b82f6)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            🏥 CityHospital AI Assistant
          </h2>
          <button onClick={() => navigate('/patient/dashboard')} style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)', cursor: 'pointer' }}>
            ← Dashboard
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="glass-panel" style={{ padding: '10px 14px', marginBottom: '12px', display: 'flex', gap: '10px', alignItems: 'center', borderRadius: '12px', flexShrink: 0, opacity: loading ? 0.75 : 1 }}>
        <select value={language} onChange={e => setLanguage(e.target.value)} disabled={loading} style={{ flex: 1, margin: 0, padding: '9px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)', fontSize: '14px', cursor: loading ? 'not-allowed' : 'default' }}>
          <option value="en-IN">🌐 English</option>
          <option value="hi-IN">🇮🇳 हिंदी</option>
          <option value="bn-IN">🇧🇩 বাংলা</option>
          <option value="ta-IN">🇮🇳 தமிழ்</option>
          <option value="te-IN">🇮🇳 తెలుగు</option>
        </select>
        <button onClick={() => setMuted(m => !m)} disabled={loading} style={{ padding: '9px 14px', borderRadius: '8px', border: 'none', background: 'var(--secondary-bg)', color: 'var(--text-color)', fontWeight: '600', cursor: loading ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap' }}>
          {muted ? '🔇 Muted' : '🔊 Sound'}
        </button>
        <button onClick={resetSession} disabled={loading} title="Start a new booking" style={{ padding: '9px 14px', borderRadius: '8px', border: '1.5px solid rgba(99,102,241,0.5)', background: 'transparent', color: '#818cf8', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', fontSize: '13px', opacity: loading ? 0.5 : 1 }}>
          ↺ New
        </button>
      </div>

      {/* Messages */}
      <div className="glass-panel chat-window" style={{ flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', minHeight: isEmbedded ? 0 : '400px', borderRadius: '16px' }}>
        {messages.length === 0 && (
          <div style={{ margin: 'auto', textAlign: 'center', opacity: 0.55 }}>
            <div style={{ fontSize: '56px', marginBottom: '12px' }}>🤖</div>
            <h3 style={{ margin: '0 0 6px' }}>CityHospital Smart Assistant</h3>
            <p style={{ margin: 0, fontSize: '14px' }}>Say "I want to book an appointment" to get started!</p>
          </div>
        )}
        {messages.map((m, i) => (
          <ChatBubble key={i} msg={m} sendMessage={sendMessage} setProfileDoc={setProfileDoc} loading={loading} language={language} />
        ))}
        {loading && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginBottom: '16px' }}>
            <div style={{
              maxWidth: '88%',
              background: 'var(--surface-bg)',
              color: 'var(--text-color)',
              padding: '13px 16px', 
              borderRadius: '18px 18px 18px 4px',
              boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
              fontSize: '14px',
              border: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}>
              <span className="typing-dots">
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
                <span className="typing-dot"></span>
              </span>
              <span style={{ fontStyle: 'italic', opacity: 0.8, fontSize: '13px' }}>AI is thinking...</span>
            </div>
          </div>
        )}
        <div ref={chatEndRef} />
      </div>

      {/* Input bar */}
      <div className="glass-panel" style={{ display: 'flex', gap: '10px', padding: '12px 14px', marginTop: '12px', flexShrink: 0, borderRadius: '14px', alignItems: 'center', opacity: loading ? 0.85 : 1 }}>
        <input
          value={input}
          disabled={loading}
          onChange={e => setInput(e.target.value)}
          onKeyPress={e => e.key === 'Enter' && sendMessage(input)}
          placeholder={loading ? "AI is processing your request..." : "Type a message or ask to book an appointment…"}
          style={{ flex: 1, margin: 0, fontSize: '14px', cursor: loading ? 'not-allowed' : 'text' }}
        />
        <button 
          type="button" 
          disabled={loading}
          onClick={() => {
            ignoreSpeechEndRef.current = true;
            if (utteranceRef.current) {
              utteranceRef.current.onend = null;
              utteranceRef.current.onerror = null;
            }
            if (window.speechSynthesis) {
              window.speechSynthesis.cancel();
            }
          }}
          title="Stop chatbot speaking"
          style={{ 
            background: 'var(--secondary-bg)', 
            color: '#ef4444', 
            padding: '0 15px', 
            border: 'none', 
            borderRadius: '12px',
            fontSize: '18px',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'all 0.3s',
            margin: 0,
            height: '42px',
            whiteSpace: 'nowrap',
            opacity: loading ? 0.5 : 1
          }}
        >
          ✕ Stop
        </button>
        <VoiceInput 
          language={language} 
          onResult={text => !loading && sendMessage(text, true)} 
          onInterimResult={text => setInput(text)}
          triggerListen={triggerListen} 
          disabled={loading} 
        />
        <button 
          onClick={() => sendMessage(input)} 
          disabled={loading || !input.trim()} 
          className="submit-btn" 
          style={{ 
            width: '90px', 
            margin: 0, 
            opacity: (loading || !input.trim()) ? 0.5 : 1, 
            cursor: (loading || !input.trim()) ? 'not-allowed' : 'pointer',
            background: loading ? 'var(--secondary-bg)' : 'linear-gradient(135deg, var(--primary-color), #2563eb)'
          }}
        >
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>

      {/* Profile Modal */}
      {profileDoc && (
        <DoctorProfileModal
          doc={profileDoc}
          onClose={() => setProfileDoc(null)}
          onSelect={doc => {
            sendMessage(`Selected Doctor ID: ${doc.doctorId}`, false);
            setProfileDoc(null);
          }}
        />
      )}
    </div>
  );
}