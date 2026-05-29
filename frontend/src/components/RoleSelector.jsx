import React from 'react';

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
            className={`role-btn ${selectedRole === r.key ? 'active' : ''}`}>
            <span style={{fontSize:'24px'}}>{r.icon}</span>
            {r.label}
          </button>
        ))}
      </div>
    </div>
  );
}