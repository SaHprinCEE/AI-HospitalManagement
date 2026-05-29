import React, { useState } from 'react';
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
      const text = await res.text();
      let data;
      try { data = JSON.parse(text); } catch { data = { message: text }; }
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
}