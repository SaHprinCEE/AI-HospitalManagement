import React, { useState } from 'react';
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
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { data = { message: text }; }
      if (!res.ok) throw new Error(data.message || 'Login failed');
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.role);
      localStorage.setItem('name', data.name);
      localStorage.setItem('userId', data.userId);
      
      if (data.role === 'ADMIN') {
        navigate('/admin/dashboard');
      } else if (data.role === 'DOCTOR') {
        navigate('/doctor/dashboard');
      } else {
        navigate('/patient/dashboard');
      }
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
}