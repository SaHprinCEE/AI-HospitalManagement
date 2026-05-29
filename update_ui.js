const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = "d:\\AI HospitalManagement\\frontend\\src";

const indexCss = `@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');

:root {
  --bg-color: #f0f4f8;
  --text-color: #1e293b;
  --surface-bg: rgba(255, 255, 255, 0.7);
  --border-color: rgba(255, 255, 255, 0.4);
  --primary-color: #3b82f6;
  --primary-hover: #2563eb;
  --secondary-bg: #e2e8f0;
  --shadow: 0 8px 32px 0 rgba(31, 38, 135, 0.07);
  --glass-border: 1px solid rgba(255, 255, 255, 0.3);
  --input-bg: rgba(255, 255, 255, 0.9);
  --input-border: #cbd5e1;
}

[data-theme="dark"] {
  --bg-color: #0f172a;
  --text-color: #f8fafc;
  --surface-bg: rgba(30, 41, 59, 0.6);
  --border-color: rgba(255, 255, 255, 0.1);
  --primary-color: #60a5fa;
  --primary-hover: #3b82f6;
  --secondary-bg: #334155;
  --shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.4);
  --glass-border: 1px solid rgba(255, 255, 255, 0.05);
  --input-bg: #1e293b;
  --input-border: #475569;
}

body {
  margin: 0;
  font-family: 'Inter', sans-serif;
  background-color: var(--bg-color);
  color: var(--text-color);
  transition: background-color 0.4s ease, color 0.4s ease;
  min-height: 100vh;
  /* Abstract medical/tech background blob */
  background-image: 
    radial-gradient(at 0% 0%, hsla(253,16%,7%,0) 0, transparent 50%), 
    radial-gradient(at 50% 0%, hsla(225,39%,30%,0.05) 0, transparent 50%), 
    radial-gradient(at 100% 0%, hsla(339,49%,30%,0.05) 0, transparent 50%);
}

.glass-panel {
  background: var(--surface-bg);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: var(--glass-border);
  box-shadow: var(--shadow);
  border-radius: 24px;
}

button {
  cursor: pointer;
  font-family: inherit;
}
`;

const appCss = `.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 40px 20px;
  position: relative;
}

.form-container {
  max-width: 450px;
  margin: 60px auto;
  padding: 40px;
  animation: fadeIn 0.5s ease-out;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(20px); }
  to { opacity: 1; transform: translateY(0); }
}

h2, h3 {
  margin-top: 0;
  background: linear-gradient(135deg, var(--primary-color), #8b5cf6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  font-weight: 700;
}

.role-selector {
  display: flex;
  gap: 12px;
  margin-bottom: 25px;
  justify-content: space-between;
}

.role-btn {
  flex: 1;
  padding: 12px 10px;
  border: 2px solid transparent;
  border-radius: 14px;
  background: var(--secondary-bg);
  color: var(--text-color);
  font-size: 15px;
  font-weight: 600;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
}

.role-btn:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 15px rgba(0,0,0,0.1);
}

.role-btn.active {
  background: linear-gradient(135deg, var(--primary-color), #2563eb);
  color: #fff;
  box-shadow: 0 6px 20px rgba(59, 130, 246, 0.4);
}

input, select {
  width: 100%;
  padding: 15px 18px;
  margin-bottom: 20px;
  border: 1px solid var(--input-border);
  background: var(--input-bg);
  color: var(--text-color);
  border-radius: 12px;
  font-size: 15px;
  transition: border-color 0.3s, box-shadow 0.3s;
  box-sizing: border-box;
}

input:focus, select:focus {
  outline: none;
  border-color: var(--primary-color);
  box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.15);
}

.submit-btn {
  width: 100%;
  padding: 16px;
  background: linear-gradient(135deg, var(--primary-color), #2563eb);
  color: white;
  border: none;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.5px;
  transition: transform 0.2s, box-shadow 0.2s;
  box-shadow: 0 6px 20px rgba(37, 99, 235, 0.3);
}

.submit-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(37, 99, 235, 0.45);
}

.submit-btn:active {
  transform: translateY(0);
}

/* Theme Toggle Button */
.theme-toggle {
  position: absolute;
  top: 20px;
  right: 20px;
  background: var(--surface-bg);
  border: var(--glass-border);
  color: var(--text-color);
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  box-shadow: var(--shadow);
  transition: all 0.3s;
  z-index: 1000;
}

.theme-toggle:hover {
  transform: scale(1.1) rotate(15deg);
}

/* Chat Window Styles */
.chat-window {
  height: 500px;
  overflow-y: auto;
  padding: 25px;
  margin-bottom: 25px;
  display: flex;
  flex-direction: column;
}

.chat-message {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
  animation: fadeIn 0.3s;
}

.chat-message.user {
  align-items: flex-end;
}

.chat-message.assistant {
  align-items: flex-start;
}

.chat-bubble {
  padding: 14px 20px;
  border-radius: 20px;
  max-width: 80%;
  line-height: 1.6;
  font-size: 15px;
  box-shadow: 0 4px 15px rgba(0,0,0,0.05);
}

.user .chat-bubble {
  background: linear-gradient(135deg, var(--primary-color), #8b5cf6);
  color: white;
  border-bottom-right-radius: 4px;
}

.assistant .chat-bubble {
  background: var(--secondary-bg);
  color: var(--text-color);
  border-bottom-left-radius: 4px;
}

a {
  color: var(--primary-color);
  text-decoration: none;
  font-weight: 500;
}
a:hover { text-decoration: underline; }
`;

const appJsx = `import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import Chat from './pages/Chat';
import './App.css';

function ThemeToggle() {
  const [isDark, setIsDark] = useState(false);
  
  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
      setIsDark(true);
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  }, []);

  const toggle = () => {
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    }
    setIsDark(!isDark);
  };

  return (
    <button className="theme-toggle" onClick={toggle}>
      {isDark ? '☀️' : '🌙'}
    </button>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="app-wrapper">
        <ThemeToggle />
        <Routes>
          <Route path="/" element={<Navigate to="/login" />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/patient/dashboard" element={<PatientDashboard />} />
          <Route path="/patient/chat" element={<Chat />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}
export default App;`;

const loginJsx = `import React, { useState } from 'react';
import RoleSelector from '../components/RoleSelector';
import { useNavigate, Link } from 'react-router-dom';

export default function Login() {
  const [role, setRole] = useState(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!role) return setError("Please select a role first");
    try {
      const res = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, role })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('name', data.name);
      
      navigate('/patient/dashboard');
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="container">
      <div className="form-container glass-panel">
        <div style={{textAlign:'center', marginBottom:'30px'}}>
          <h2 style={{fontSize: '28px', marginBottom: '10px'}}>Welcome Back</h2>
          <p style={{color:'var(--text-color)', opacity:0.7, margin:0}}>Secure access to CityHospital Portal</p>
        </div>
        <RoleSelector selectedRole={role} onSelect={setRole} />
        {error && <p style={{color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding:'10px', borderRadius:'8px'}}>{error}</p>}

        <form onSubmit={handleLogin}>
          <input placeholder='Email Address' type="email" required onChange={e => setEmail(e.target.value)} />
          <input placeholder='Password' type='password' required onChange={e => setPassword(e.target.value)} />
          <button className="submit-btn" type='submit'>Sign In securely</button>
        </form>
        <p style={{marginTop: '25px', textAlign: 'center'}}>New to CityHospital? <Link to="/register">Create an account</Link></p>
      </div>
    </div>
  );
}`;

const registerJsx = `import React, { useState } from 'react';
import RoleSelector from '../components/RoleSelector';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const [role, setRole] = useState(null);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '', dateOfBirth: '', bloodGroup: '', specialization: '', experienceYears: '', consultationFee: '', adminKey: '' });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch('http://localhost:8080/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, role })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Registration failed');
      navigate('/login');
    } catch (err) { setError(err.message); }
  };

  return (
    <div className="container">
      <div className="form-container glass-panel" style={{maxWidth:'550px'}}>
        <div style={{textAlign:'center', marginBottom:'30px'}}>
          <h2 style={{fontSize: '28px'}}>Create Account</h2>
          <p style={{color:'var(--text-color)', opacity:0.7}}>Join the CityHospital Network</p>
        </div>
        
        <RoleSelector selectedRole={role} onSelect={setRole} />
        {error && <p style={{color: '#ef4444', background: 'rgba(239, 68, 68, 0.1)', padding:'10px', borderRadius:'8px'}}>{error}</p>}

        {role && (
          <form onSubmit={handleRegister} style={{animation: 'fadeIn 0.4s'}}>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:'15px'}}>
              <input style={{gridColumn:'1/-1'}} placeholder='Full Name' required onChange={e => setFormData({...formData, name: e.target.value})} />
              <input placeholder='Email' type="email" required onChange={e => setFormData({...formData, email: e.target.value})} />
              <input placeholder='Password' type='password' required onChange={e => setFormData({...formData, password: e.target.value})} />
              <input style={{gridColumn:'1/-1'}} placeholder='Phone Number' required onChange={e => setFormData({...formData, phone: e.target.value})} />
              
              {role === 'PATIENT' && <>
                <input placeholder='Date of Birth' type='date' required onChange={e => setFormData({...formData, dateOfBirth: e.target.value})} />
                <select required onChange={e => setFormData({...formData, bloodGroup: e.target.value})}>
                  <option value="">Select Blood Group</option>
                  <option value="A+">A+</option><option value="B+">B+</option>
                  <option value="O+">O+</option><option value="AB+">AB+</option>
                  <option value="A-">A-</option><option value="B-">B-</option>
                  <option value="O-">O-</option><option value="AB-">AB-</option>
                </select>
              </>}

              {role === 'DOCTOR' && <>
                <input style={{gridColumn:'1/-1'}} placeholder='Specialization' required onChange={e => setFormData({...formData, specialization: e.target.value})} />
                <input placeholder='Experience (years)' type='number' required onChange={e => setFormData({...formData, experienceYears: e.target.value})} />
                <input placeholder='Consultation Fee' type='number' required onChange={e => setFormData({...formData, consultationFee: e.target.value})} />
              </>}

              {role === 'ADMIN' && <>
                <input style={{gridColumn:'1/-1'}} placeholder='Admin Secret Key' type='password' required onChange={e => setFormData({...formData, adminKey: e.target.value})} />
              </>}
            </div>
            
            <button className="submit-btn" type='submit' style={{marginTop:'20px'}}>Create {role} Account</button>
          </form>
        )}
        <p style={{marginTop: '25px', textAlign: 'center'}}>Already have an account? <Link to="/login">Login here</Link></p>
      </div>
    </div>
  );
}`;

const patientDashJsx = `import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const name = localStorage.getItem('name');

  return (
    <div className="container">
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'40px'}}>
        <h2>Dashboard</h2>
        <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
          <span style={{fontWeight:'600'}}>👋 {name}</span>
          <button style={{padding:'8px 16px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--surface-bg)', color:'var(--text-color)'}} onClick={() => { localStorage.clear(); navigate('/login'); }}>Logout</button>
        </div>
      </div>
      
      <div style={{display: 'grid', gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px'}}>
        <div className="glass-panel" style={{padding: '30px', textAlign:'center'}}>
          <div style={{fontSize:'48px', marginBottom:'15px'}}>🤖</div>
          <h3>AI Assistant</h3>
          <p style={{opacity:0.8, marginBottom:'25px'}}>Experience our next-generation multilingual AI. Ask about your reports, book appointments, or get medical guidance.</p>
          <button className="submit-btn" onClick={() => navigate('/patient/chat')}>Start Consultation</button>
        </div>
        
        <div className="glass-panel" style={{padding: '30px', textAlign:'center', opacity:0.6}}>
          <div style={{fontSize:'48px', marginBottom:'15px'}}>📅</div>
          <h3>Appointments</h3>
          <p style={{opacity:0.8, marginBottom:'25px'}}>View your upcoming scheduled visits and complete medical history.</p>
          <button className="submit-btn" style={{background:'var(--secondary-bg)', color:'var(--text-color)', boxShadow:'none'}}>Coming Soon</button>
        </div>
      </div>
    </div>
  );
}`;

const chatJsx = `import React, { useState } from 'react';
import VoiceInput from '../components/VoiceInput';
import { useNavigate } from 'react-router-dom';

export default function Chat() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [language, setLanguage] = useState('en-IN');
  const [muted, setMuted] = useState(false);
  const navigate = useNavigate();

  const speakText = (text, langCode) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = langCode;
    window.speechSynthesis.speak(u);
  };

  const sendMessage = async (textToSend) => {
    if (!textToSend.trim()) return;
    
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
          if (res.status === 401) { navigate('/login'); return; }
          throw new Error(data.message || 'Error communicating with AI');
      }
      setMessages(prev => [...prev, { role: 'assistant', text: data.reply }]);
      if (!muted) speakText(data.reply, language);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: "Error: " + err.message }]);
    }
  };

  return (
    <div className="container" style={{maxWidth: '800px'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
        <h2 style={{margin:0}}>CityHospital AI</h2>
        <button onClick={() => navigate('/patient/dashboard')} style={{padding:'8px 16px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--surface-bg)', color:'var(--text-color)'}}>Back to Dashboard</button>
      </div>

      <div className="glass-panel" style={{padding:'20px', marginBottom:'20px', display:'flex', gap:'15px'}}>
        <select value={language} onChange={e => setLanguage(e.target.value)} style={{margin:0, flex:1, padding:'12px'}}>
          <option value="en-IN">English</option>
          <option value="hi-IN">हिंदी (Hindi)</option>
          <option value="bn-IN">বাংলা (Bengali)</option>
          <option value="ta-IN">தமிழ் (Tamil)</option>
          <option value="te-IN">తెలుగు (Telugu)</option>
        </select>
        <button onClick={() => setMuted(!muted)} style={{padding:'12px 20px', borderRadius:'12px', border:'none', background:'var(--secondary-bg)', color:'var(--text-color)', fontWeight:'600'}}>
          {muted ? '🔇 Muted' : '🔊 Sound On'}
        </button>
      </div>

      <div className="glass-panel chat-window">
        {messages.length === 0 && (
          <div style={{textAlign:'center', margin:'auto', opacity:0.6}}>
            <div style={{fontSize:'60px', marginBottom:'20px'}}>✨</div>
            <h3>How can I help you today?</h3>
            <p>I can assist in your preferred language.</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={\`chat-message \${m.role}\`}>
            <div className="chat-bubble">{m.text}</div>
          </div>
        ))}
      </div>

      <div className="glass-panel" style={{display: 'flex', gap: '10px', padding:'15px'}}>
        <input 
          value={input} 
          onChange={e => setInput(e.target.value)} 
          onKeyPress={e => e.key === 'Enter' && sendMessage(input)}
          style={{flex: 1, margin:0}} 
          placeholder="Type your message here..." 
        />
        <VoiceInput language={language} onResult={sendMessage} />
        <button onClick={() => sendMessage(input)} className="submit-btn" style={{width: '100px', margin:0}}>Send</button>
      </div>
    </div>
  );
}`;

const roleSelectorJsx = `import React from 'react';

export default function RoleSelector({ selectedRole, onSelect }) {
  const roles = [
    { key: 'PATIENT', label: 'Patient', icon: '🧑‍🤝‍🧑' },
    { key: 'DOCTOR',  label: 'Doctor',  icon: '👨‍⚕️' },
    { key: 'ADMIN',   label: 'Admin',   icon: '🏥' },
  ];
  return (
    <div style={{marginBottom:'30px'}}>
      <p style={{marginBottom: '15px', fontWeight: '600', color:'var(--text-color)'}}>Select your role to continue:</p>
      <div className='role-selector'>
        {roles.map(r => (
          <button 
            key={r.key}
            type="button"
            onClick={() => onSelect(r.key)}
            className={\`role-btn \${selectedRole === r.key ? 'active' : ''}\`}>
            <span style={{fontSize:'24px'}}>{r.icon}</span>
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}`;

const voiceInputJsx = `import React, { useState } from 'react';

export default function VoiceInput({ language, onResult }) {
  const [listening, setListening] = useState(false);
  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Browser does not support Speech Recognition.'); return; }
    const r = new SR();
    r.lang = language;
    r.continuous = false;
    r.interimResults = false;
    r.onstart  = () => setListening(true);
    r.onend    = () => setListening(false);
    r.onerror  = () => setListening(false);
    r.onresult = (e) => {
      onResult(e.results[0][0].transcript);
      setListening(false);
    };
    r.start();
  };
  return (
    <button type="button" onClick={startListening} style={{ 
      background: listening ? '#ef4444' : 'var(--secondary-bg)', 
      color: listening ? 'white' : 'var(--text-color)', 
      padding: '0 20px', 
      border: 'none', 
      borderRadius: '12px',
      fontSize: '20px',
      transition: 'all 0.3s'
    }}>
      {listening ? '🔴' : '🎤'}
    </button>
  );
}`;

fs.writeFileSync(path.join(FRONTEND_DIR, "index.css"), indexCss);
fs.writeFileSync(path.join(FRONTEND_DIR, "App.css"), appCss);
fs.writeFileSync(path.join(FRONTEND_DIR, "App.jsx"), appJsx);
fs.writeFileSync(path.join(FRONTEND_DIR, "pages/Login.jsx"), loginJsx);
fs.writeFileSync(path.join(FRONTEND_DIR, "pages/Register.jsx"), registerJsx);
fs.writeFileSync(path.join(FRONTEND_DIR, "pages/PatientDashboard.jsx"), patientDashJsx);
fs.writeFileSync(path.join(FRONTEND_DIR, "pages/Chat.jsx"), chatJsx);
fs.writeFileSync(path.join(FRONTEND_DIR, "components/RoleSelector.jsx"), roleSelectorJsx);
fs.writeFileSync(path.join(FRONTEND_DIR, "components/VoiceInput.jsx"), voiceInputJsx);

console.log("UI updated to Premium Design");
