const fs = require('fs');
const path = require('path');

const FRONTEND_DIR = "d:\\AI HospitalManagement\\frontend\\src";

const files = {
    "App.jsx": `import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Register from './pages/Register';
import PatientDashboard from './pages/PatientDashboard';
import Chat from './pages/Chat';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/patient/dashboard" element={<PatientDashboard />} />
        <Route path="/patient/chat" element={<Chat />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;`,

    "main.jsx": `import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)`,

    "index.css": `body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background-color: #f4f7f6;
  color: #333;
}
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}
button {
  cursor: pointer;
}
`,

    "App.css": `
.role-selector {
  display: flex;
  gap: 15px;
  margin-bottom: 20px;
}
.role-btn {
  padding: 10px 20px;
  border: 2px solid #ccc;
  border-radius: 8px;
  background: white;
  font-size: 16px;
  transition: all 0.3s;
}
.role-btn.active {
  border-color: #4CAF50;
  background: #e8f5e9;
  color: #2E7D32;
}
.form-container {
  background: white;
  padding: 30px;
  border-radius: 10px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  max-width: 400px;
  margin: 40px auto;
}
.form-container input, .form-container select {
  width: 100%;
  padding: 10px;
  margin-bottom: 15px;
  border: 1px solid #ddd;
  border-radius: 5px;
  box-sizing: border-box;
}
.submit-btn {
  width: 100%;
  padding: 12px;
  background: #4CAF50;
  color: white;
  border: none;
  border-radius: 5px;
  font-size: 16px;
}
.submit-btn:hover {
  background: #45a049;
}
`,

    "components/RoleSelector.jsx": `import React from 'react';

export default function RoleSelector({ selectedRole, onSelect }) {
  const roles = [
    { key: 'PATIENT', label: 'Patient', icon: '🧑‍🤝‍🧑' },
    { key: 'DOCTOR',  label: 'Doctor',  icon: '👨‍⚕️' },
    { key: 'ADMIN',   label: 'Admin',   icon: '🏥' },
  ];
  return (
    <div>
      <p style={{marginBottom: '10px', fontWeight: 'bold'}}>Select your role:</p>
      <div className='role-selector'>
        {roles.map(r => (
          <button 
            key={r.key}
            type="button"
            onClick={() => onSelect(r.key)}
            className={\`role-btn \${selectedRole === r.key ? 'active' : ''}\`}>
            {r.icon} {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}`,

    "pages/Register.jsx": `import React, { useState } from 'react';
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
      alert('Registered successfully!');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="form-container">
      <h2>Create Account</h2>
      <RoleSelector selectedRole={role} onSelect={setRole} />
      {error && <p style={{color: 'red'}}>{error}</p>}

      {role && (
        <form onSubmit={handleRegister}>
          <input placeholder='Full Name' required onChange={e => setFormData({...formData, name: e.target.value})} />
          <input placeholder='Email' type="email" required onChange={e => setFormData({...formData, email: e.target.value})} />
          <input placeholder='Password' type='password' required onChange={e => setFormData({...formData, password: e.target.value})} />
          <input placeholder='Phone' required onChange={e => setFormData({...formData, phone: e.target.value})} />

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
            <input placeholder='Specialization' required onChange={e => setFormData({...formData, specialization: e.target.value})} />
            <input placeholder='Experience (years)' type='number' required onChange={e => setFormData({...formData, experienceYears: e.target.value})} />
            <input placeholder='Consultation Fee' type='number' required onChange={e => setFormData({...formData, consultationFee: e.target.value})} />
          </>}

          {role === 'ADMIN' && <>
            <input placeholder='Admin Secret Key' type='password' required onChange={e => setFormData({...formData, adminKey: e.target.value})} />
          </>}

          <button className="submit-btn" type='submit'>Register as {role}</button>
        </form>
      )}
      <p style={{marginTop: '15px', textAlign: 'center'}}>Already have an account? <Link to="/login">Login here</Link></p>
    </div>
  );
}`,

    "pages/Login.jsx": `import React, { useState } from 'react';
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
    if (!role) {
        setError("Please select a role first");
        return;
    }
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
      
      if (role === 'PATIENT') navigate('/patient/dashboard');
      if (role === 'DOCTOR') navigate('/doctor/dashboard');
      if (role === 'ADMIN') navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="form-container">
      <h2>Welcome Back</h2>
      <RoleSelector selectedRole={role} onSelect={setRole} />
      {error && <p style={{color: 'red'}}>{error}</p>}

      <form onSubmit={handleLogin}>
        <input placeholder='Email' type="email" required onChange={e => setEmail(e.target.value)} />
        <input placeholder='Password' type='password' required onChange={e => setPassword(e.target.value)} />
        <button className="submit-btn" type='submit'>Login</button>
      </form>
      <p style={{marginTop: '15px', textAlign: 'center'}}>New here? <Link to="/register">Create an account</Link></p>
    </div>
  );
}`,

    "pages/PatientDashboard.jsx": `import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const name = localStorage.getItem('name');

  return (
    <div className="container">
      <h2>Welcome, {name}</h2>
      <div style={{display: 'flex', gap: '20px', marginTop: '30px'}}>
        <div style={{background: '#fff', padding: '20px', borderRadius: '8px', boxShadow: '0 2px 4px rgba(0,0,0,0.1)', flex: 1}}>
          <h3>AI Assistant</h3>
          <p>Talk to our multilingual AI for appointments and queries.</p>
          <button className="submit-btn" onClick={() => navigate('/patient/chat')}>Open Chatbot</button>
        </div>
      </div>
      <button style={{marginTop: '40px'}} onClick={() => {
          localStorage.clear();
          navigate('/login');
      }}>Logout</button>
    </div>
  );
}`,

    "components/VoiceInput.jsx": `import React, { useState } from 'react';

export default function VoiceInput({ language, onResult }) {
  const [listening, setListening] = useState(false);
  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Your browser does not support Speech Recognition. Please use Chrome.'); return; }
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
    <button type="button" onClick={startListening} style={{ background: listening ? '#f44336' : '#4CAF50', color: 'white', padding: '10px 15px', border: 'none', borderRadius: '5px' }}>
      {listening ? '🔴 Listening...' : '🎤 Speak'}
    </button>
  );
}`,

    "pages/Chat.jsx": `import React, { useState } from 'react';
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
          if (res.status === 401) {
              alert("Session expired");
              navigate('/login');
              return;
          }
          throw new Error(data.message || 'Error communicating with AI');
      }
      
      setMessages(prev => [...prev, { role: 'assistant', text: data.reply }]);
      if (!muted) speakText(data.reply, language);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'assistant', text: "Error: " + err.message }]);
    }
  };

  return (
    <div className="container" style={{maxWidth: '600px'}}>
      <h2>AI Assistant</h2>
      <div style={{display: 'flex', gap: '10px', marginBottom: '20px'}}>
        <select value={language} onChange={e => setLanguage(e.target.value)} style={{padding: '8px'}}>
          <option value="en-IN">English</option>
          <option value="hi-IN">हिंदी (Hindi)</option>
          <option value="bn-IN">বাংলা (Bengali)</option>
          <option value="ta-IN">தமிழ் (Tamil)</option>
          <option value="te-IN">తెలుగు (Telugu)</option>
        </select>
        <button onClick={() => setMuted(!muted)} style={{padding: '8px'}}>
          {muted ? '🔇 Unmute' : '🔊 Mute'}
        </button>
      </div>

      <div style={{height: '400px', overflowY: 'auto', background: 'white', padding: '20px', borderRadius: '8px', border: '1px solid #ddd', marginBottom: '20px'}}>
        {messages.length === 0 && <p style={{color: '#888', textAlign: 'center'}}>Say hi to CityHospital AI Assistant!</p>}
        {messages.map((m, i) => (
          <div key={i} style={{textAlign: m.role === 'user' ? 'right' : 'left', marginBottom: '15px'}}>
            <span style={{display: 'inline-block', padding: '10px 15px', borderRadius: '15px', background: m.role === 'user' ? '#4CAF50' : '#e0e0e0', color: m.role === 'user' ? 'white' : 'black', maxWidth: '80%'}}>
              {m.text}
            </span>
          </div>
        ))}
      </div>

      <div style={{display: 'flex', gap: '10px'}}>
        <input 
          value={input} 
          onChange={e => setInput(e.target.value)} 
          onKeyPress={e => e.key === 'Enter' && sendMessage(input)}
          style={{flex: 1, padding: '10px', borderRadius: '5px', border: '1px solid #ddd'}} 
          placeholder="Type your message..." 
        />
        <VoiceInput language={language} onResult={(txt) => sendMessage(txt)} />
        <button onClick={() => sendMessage(input)} className="submit-btn" style={{width: 'auto', padding: '10px 20px'}}>Send</button>
      </div>
      
      <button style={{marginTop: '20px'}} onClick={() => navigate('/patient/dashboard')}>Back to Dashboard</button>
    </div>
  );
}`
};

function writeFiles(dir, files) {
    for (const [name, content] of Object.entries(files)) {
        const filepath = path.join(dir, name);
        fs.mkdirSync(path.dirname(filepath), { recursive: true });
        fs.writeFileSync(filepath, content);
    }
}

writeFiles(FRONTEND_DIR, files);
console.log("React frontend files generated successfully.");
