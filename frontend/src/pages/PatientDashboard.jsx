import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Chat from './Chat';
import AppointmentWizard from '../components/AppointmentWizard';
import ViewRecords from '../components/ViewRecords';
import PatientPrescriptions from '../components/PatientPrescriptions';
import PatientBills from '../components/PatientBills';
import PatientLabReports from '../components/PatientLabReports';

export default function PatientDashboard() {
  const navigate = useNavigate();
  const [name, setName] = useState(localStorage.getItem('name') || '');
  const [activeTab, setActiveTab] = useState('chat');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      navigate('/login');
      return;
    }
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.role !== 'PATIENT') {
        navigate('/login');
      }
    } catch (e) {
      navigate('/login');
    }
  }, [navigate]);

  const menuItems = [
    { id: 'chat', label: '🤖 AI Chatbot' },
    { id: 'appointments', label: '📅 Book Appointments' },
    { id: 'records', label: '📁 View Records' },
    { id: 'prescriptions', label: '💊 Prescriptions' },
    { id: 'lab', label: '🔬 Lab Reports' },
    { id: 'bills', label: '💳 Bills' }
  ];

  return (
    <div className="container" style={{maxWidth: '1400px', height: '100vh', display: 'flex', flexDirection: 'column'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px', flexShrink: 0}}>
        <h2>Patient Portal</h2>
        <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
          <span style={{fontWeight:'600'}}>👋 {name}</span>
          <button style={{padding:'8px 16px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--surface-bg)', color:'var(--text-color)', cursor:'pointer'}} onClick={() => setShowLogoutConfirm(true)}>Logout</button>
        </div>
      </div>
      


      <div className="dashboard-container">
        {/* Left Menu Area */}
        <div className="glass-panel dashboard-sidebar">
          <h3 style={{marginBottom: '15px', paddingLeft: '10px', opacity: 0.8}}>Main Menu</h3>
          {menuItems.map(item => (
            <button 
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                padding: '15px 20px',
                textAlign: 'left',
                border: 'none',
                borderRadius: '12px',
                background: activeTab === item.id ? 'var(--primary-color)' : 'transparent',
                color: activeTab === item.id ? 'white' : 'var(--text-color)',
                fontSize: '16px',
                fontWeight: activeTab === item.id ? 'bold' : 'normal',
                cursor: 'pointer',
                transition: 'all 0.2s',
                boxShadow: activeTab === item.id ? '0 4px 10px rgba(59, 130, 246, 0.3)' : 'none'
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
        
        {/* Right Content Area (Chatbot / Wizard / Records) */}
        <div className="dashboard-content" style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%' }}>
          <div style={{ display: activeTab === 'chat' ? 'flex' : 'none', flex: 1, flexDirection: 'column', height: '100%' }}>
            <Chat isEmbedded={true} onBookingSuccess={() => setActiveTab('records')} />
          </div>
          {activeTab === 'appointments' && <AppointmentWizard />}
          {activeTab === 'records' && <ViewRecords />}
          {activeTab === 'prescriptions' && <PatientPrescriptions />}
          {activeTab === 'bills' && <PatientBills />}
          {activeTab === 'lab' && <PatientLabReports />}
          {activeTab !== 'chat' && activeTab !== 'appointments' && activeTab !== 'records' && activeTab !== 'prescriptions' && activeTab !== 'bills' && activeTab !== 'lab' && (
            <div className="glass-panel" style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRadius: '24px'}}>
               <div style={{fontSize: '60px', marginBottom: '20px'}}>🚧</div>
               <h2>Feature Coming Soon</h2>
               <p style={{opacity: 0.7}}>The {menuItems.find(m => m.id === activeTab)?.label.substring(3)} module is currently under development.</p>
            </div>
          )}
        </div>
      </div>

      {showLogoutConfirm && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:9999, backdropFilter:'blur(5px)'}}>
          <div style={{background:'var(--bg-color)', padding:'30px', borderRadius:'20px', width:'350px', textAlign:'center', boxShadow:'0 10px 25px rgba(0,0,0,0.2)', border:'1px solid var(--border-color)'}}>
            <div style={{fontSize:'40px', marginBottom:'15px'}}>👋</div>
            <h2 style={{margin:'0 0 10px 0', color:'var(--text-color)'}}>Ready to leave?</h2>
            <p style={{color:'var(--text-color)', opacity:0.7, marginBottom:'25px'}}>Are you sure you want to logout of your account?</p>
            <div style={{display:'flex', gap:'15px'}}>
              <button onClick={() => setShowLogoutConfirm(false)} style={{flex:1, padding:'12px', borderRadius:'10px', border:'1px solid var(--border-color)', background:'var(--surface-bg)', color:'var(--text-color)', cursor:'pointer', fontWeight:'bold'}}>Cancel</button>
              <button onClick={() => { localStorage.clear(); navigate('/login'); }} style={{flex:1, padding:'12px', borderRadius:'10px', border:'none', background:'#ef4444', color:'white', cursor:'pointer', fontWeight:'bold', boxShadow:'0 4px 10px rgba(239, 68, 68, 0.3)'}}>Yes, Logout</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}