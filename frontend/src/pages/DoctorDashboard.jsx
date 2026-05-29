import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function DoctorDashboard() {
  const navigate = useNavigate();
  const name = localStorage.getItem('name');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('appointments');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [selectedApt, setSelectedApt] = useState(null);
  const [prescriptionData, setPrescriptionData] = useState({ diagnosis: '', notes: '', prescriptions: [{ medicineName: '', dosage: '', duration: '' }] });
  const [doctorPrescriptions, setDoctorPrescriptions] = useState([]);
  const [selectedHistoryPatient, setSelectedHistoryPatient] = useState(null);
  const [doctorProfile, setDoctorProfile] = useState(null);

  const menuItems = [
    { id: 'appointments', label: '📅 My Appointments' },
    { id: 'records', label: '📁 Patient Records' },
    { id: 'prescriptions', label: '💊 Prescriptions' },
    { id: 'profile', label: '👤 My Profile' }
  ];

  const fetchAppointments = () => {
    fetch('http://localhost:8080/api/appointments/doctor/my-appointments', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    .then(res => res.json())
    .then(data => {
      if(Array.isArray(data)) setAppointments(data);
      setLoading(false);
    })
    .catch(err => { console.error(err); setLoading(false); });
  };

  const fetchPrescriptions = () => {
    fetch('http://localhost:8080/api/medical/doctor/records', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    .then(res => res.json())
    .then(data => {
      if(Array.isArray(data)) setDoctorPrescriptions(data);
    })
    .catch(err => console.error(err));
  };

  const fetchProfile = () => {
    fetch('http://localhost:8080/api/medical/doctor/profile', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    .then(res => res.json())
    .then(data => {
      if(!data.error) setDoctorProfile(data);
    })
    .catch(err => console.error(err));
  };

  useEffect(() => {
    fetchAppointments();
    fetchPrescriptions();
    fetchProfile();
  }, []);

  const [showSuccess, setShowSuccess] = useState(false);

  const handlePrescriptionSubmit = (e) => {
    e.preventDefault();
    fetch('http://localhost:8080/api/medical/prescribe', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + localStorage.getItem('token')
      },
      body: JSON.stringify({
        appointmentId: selectedApt.id,
        diagnosis: prescriptionData.diagnosis,
        notes: prescriptionData.notes,
        prescriptions: prescriptionData.prescriptions
      })
    })
    .then(async res => {
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || "Server Error");
      return data;
    })
    .then(data => {
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setSelectedApt(null);
        setPrescriptionData({ diagnosis: '', notes: '', prescriptions: [{ medicineName: '', dosage: '', duration: '' }] });
        fetchAppointments();
        fetchPrescriptions();
      }, 2000);
    })
    .catch(err => {
      console.error(err);
      alert("Failed to save prescription: " + err.message);
    });
  };

  const addMedicationRow = () => {
    setPrescriptionData(prev => ({
      ...prev,
      prescriptions: [...prev.prescriptions, { medicineName: '', dosage: '', duration: '' }]
    }));
  };

  const updateMedication = (index, field, value) => {
    const updated = [...prescriptionData.prescriptions];
    updated[index][field] = value;
    setPrescriptionData({...prescriptionData, prescriptions: updated});
  };

  const renderPrescriptionModal = () => {
    if (!selectedApt) return null;
    return (
      <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'20px'}}>
        <div className="glass-panel" style={{width:'100%', maxWidth:'600px', background:'var(--surface-bg)', padding:'30px', borderRadius:'24px', maxHeight:'90vh', overflowY:'auto'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px'}}>
            <h2>Write Prescription</h2>
            <button onClick={() => setSelectedApt(null)} style={{background:'transparent', border:'none', fontSize:'24px', cursor:'pointer', color:'var(--text-color)'}}>×</button>
          </div>
          
          <div style={{background:'var(--bg-color)', padding:'15px', borderRadius:'12px', marginBottom:'20px'}}>
            <strong>Patient:</strong> {selectedApt.patientName} (Age: {selectedApt.patientAge})<br/>
            <strong>Reason:</strong> {selectedApt.reason}
          </div>

          {showSuccess ? (
            <div style={{display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'40px 0'}}>
              <div style={{width:'80px', height:'80px', borderRadius:'40px', background:'#10b981', color:'white', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'40px', marginBottom:'20px'}}>
                ✓
              </div>
              <h2 style={{color:'#10b981', margin:0}}>Prescription Sent Successfully</h2>
              <p style={{opacity:0.7, marginTop:'10px'}}>The patient can now view it in their dashboard.</p>
            </div>
          ) : (
            <form onSubmit={handlePrescriptionSubmit} style={{display:'flex', flexDirection:'column', gap:'15px'}}>
              <div>
                <label>Diagnosis</label>
                <input required type="text" value={prescriptionData.diagnosis} onChange={e => setPrescriptionData({...prescriptionData, diagnosis: e.target.value})} style={{width:'100%', padding:'10px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--bg-color)', color:'var(--text-color)', marginTop:'5px'}} placeholder="E.g., Viral Fever" />
              </div>
              
              <div>
                <label>Doctor's Notes (Optional)</label>
                <textarea value={prescriptionData.notes} onChange={e => setPrescriptionData({...prescriptionData, notes: e.target.value})} style={{width:'100%', padding:'10px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--bg-color)', color:'var(--text-color)', marginTop:'5px', minHeight:'80px'}} placeholder="Rest for 3 days, drink plenty of fluids..." />
              </div>

              <div style={{borderTop:'1px solid var(--border-color)', paddingTop:'15px', marginTop:'10px'}}>
                <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'15px'}}>
                  <h3 style={{margin:0}}>Medications</h3>
                  <button type="button" onClick={addMedicationRow} style={{padding:'5px 10px', borderRadius:'6px', border:'none', background:'#10b981', color:'white', cursor:'pointer', fontSize:'12px'}}>+ Add Drug</button>
                </div>
                
                {prescriptionData.prescriptions.map((med, index) => (
                  <div key={index} style={{display:'flex', gap:'10px', marginBottom:'10px'}}>
                    <input required type="text" placeholder="Medicine Name" value={med.medicineName} onChange={e => updateMedication(index, 'medicineName', e.target.value)} style={{flex:2, padding:'8px', borderRadius:'6px', border:'1px solid var(--border-color)', background:'var(--bg-color)', color:'var(--text-color)'}} />
                    <input required type="text" placeholder="Dosage (e.g. 1-0-1)" value={med.dosage} onChange={e => updateMedication(index, 'dosage', e.target.value)} style={{flex:1, padding:'8px', borderRadius:'6px', border:'1px solid var(--border-color)', background:'var(--bg-color)', color:'var(--text-color)'}} />
                    <input required type="text" placeholder="Duration" value={med.duration} onChange={e => updateMedication(index, 'duration', e.target.value)} style={{flex:1, padding:'8px', borderRadius:'6px', border:'1px solid var(--border-color)', background:'var(--bg-color)', color:'var(--text-color)'}} />
                  </div>
                ))}
              </div>

              <button type="submit" style={{padding:'12px', borderRadius:'8px', border:'none', background:'var(--primary-color)', color:'white', fontSize:'16px', fontWeight:'bold', cursor:'pointer', marginTop:'10px'}}>Submit Prescription</button>
            </form>
          )}
        </div>
      </div>
    );
  };

  const renderHistoryModal = () => {
    if (!selectedHistoryPatient) return null;
    
    const history = appointments.filter(a => a.patientPhone === selectedHistoryPatient.patientPhone);
    history.sort((a, b) => new Date(b.appointmentDate) - new Date(a.appointmentDate));

    return (
      <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000, padding:'20px', backdropFilter: 'blur(5px)'}}>
        <div className="glass-panel" style={{width:'100%', maxWidth:'600px', background:'var(--surface-bg)', padding:'30px', borderRadius:'24px', maxHeight:'90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 10px 30px rgba(0,0,0,0.3)'}}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px', flexShrink: 0}}>
            <div>
              <h2 style={{margin: '0 0 5px 0'}}>{selectedHistoryPatient.patientName}'s History</h2>
              <p style={{margin: 0, opacity: 0.7, fontSize: '14px'}}>{history.length} Consultation{history.length !== 1 ? 's' : ''}</p>
            </div>
            <button onClick={() => setSelectedHistoryPatient(null)} style={{background:'transparent', border:'none', fontSize:'30px', cursor:'pointer', color:'var(--text-color)', alignSelf: 'flex-start', marginTop: '-10px'}}>×</button>
          </div>
          
          <div style={{overflowY:'auto', paddingRight: '10px', display: 'flex', flexDirection: 'column', gap: '15px'}}>
            {history.length === 0 ? (
              <p style={{textAlign: 'center', opacity: 0.6}}>No past records found.</p>
            ) : (
              history.map(record => (
                <div key={record.id} style={{background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '20px', transition: 'transform 0.2s'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '15px', alignItems: 'center'}}>
                    <div style={{fontWeight: 'bold', fontSize: '18px', color: 'var(--primary-color)'}}>{new Date(record.appointmentDate).toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' })}</div>
                    <div style={{background: record.status === 'COMPLETED' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(245, 158, 11, 0.1)', color: record.status === 'COMPLETED' ? '#10b981' : '#f59e0b', padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold'}}>
                      {record.status}
                    </div>
                  </div>
                  <div style={{display: 'flex', gap: '10px', marginBottom: '10px'}}>
                    <div style={{opacity: 0.7, width: '70px'}}>Time:</div>
                    <strong>{record.timeSlot}</strong>
                  </div>
                  <div style={{display: 'flex', gap: '10px', marginBottom: record.allergies ? '10px' : '0'}}>
                    <div style={{opacity: 0.7, width: '70px'}}>Reason:</div>
                    <strong style={{flex: 1}}>{record.reason}</strong>
                  </div>
                  {record.allergies && (
                    <div style={{display: 'flex', gap: '10px', background: 'rgba(239, 68, 68, 0.05)', padding: '10px', borderRadius: '8px', marginTop: '10px'}}>
                      <div style={{color: '#ef4444', width: '70px'}}>Allergies:</div>
                      <strong style={{color: '#ef4444', flex: 1}}>{record.allergies}</strong>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderAppointments = () => (
    <div className="glass-panel" style={{padding: '30px', borderRadius: '24px', flex: 1, overflowY: 'auto'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)'}}>
        <h2>My Upcoming Appointments</h2>
        <span style={{background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold'}}>
          {appointments.filter(a => a.status !== 'COMPLETED').length} Scheduled
        </span>
      </div>

      {loading ? (
        <p>Loading your schedule...</p>
      ) : appointments.length === 0 ? (
        <div style={{textAlign: 'center', padding: '60px 20px', opacity: 0.6}}>
          <div style={{fontSize: '60px', marginBottom: '20px'}}>🏖️</div>
          <h3>No Appointments</h3>
          <p>You have no scheduled consultations.</p>
        </div>
      ) : (
        <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
          {appointments.filter(a => a.status !== 'COMPLETED').map(apt => (
            <div key={apt.id} style={{background: 'var(--surface-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '25px'}}>
              <div style={{display: 'flex', justifyContent: 'space-between'}}>
                <div>
                  <h3 style={{margin: '0 0 5px 0'}}>{apt.patientName || 'Unknown Patient'} <span style={{fontSize:'14px', opacity:0.7, fontWeight:'normal'}}>(Age: {apt.patientAge || 'N/A'}, {apt.bloodGroup || 'N/A'})</span></h3>
                  <p style={{margin: '0 0 10px 0', opacity: 0.8}}>📞 {apt.patientPhone || 'N/A'}</p>
                  <div style={{background: 'var(--bg-color)', padding: '10px 15px', borderRadius: '8px', fontSize: '14px'}}>
                    <strong>Reason:</strong> {apt.reason}<br/>
                    {apt.allergies && <span style={{color: '#ef4444'}}><strong>Allergies:</strong> {apt.allergies}</span>}
                  </div>
                </div>
                <div style={{textAlign: 'right', display:'flex', flexDirection:'column', alignItems:'flex-end'}}>
                  <div style={{background: '#fef3c7', color: '#92400e', padding: '6px 15px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', display: 'inline-block', marginBottom: '10px'}}>
                    {apt.status}
                  </div>
                  <div style={{fontWeight: 'bold', fontSize: '18px'}}>{new Date(apt.appointmentDate).toLocaleDateString()}</div>
                  <div style={{opacity: 0.8}}>{apt.timeSlot}</div>
                  <button onClick={() => setSelectedApt(apt)} style={{marginTop:'15px', padding:'8px 16px', borderRadius:'8px', border:'none', background:'var(--primary-color)', color:'white', cursor:'pointer', fontWeight:'bold'}}>Consult / Prescribe</button>
                </div>
              </div>
            </div>
          ))}
          {appointments.filter(a => a.status !== 'COMPLETED').length === 0 && <p style={{textAlign:'center', opacity:0.6}}>All appointments have been completed.</p>}
        </div>
      )}
    </div>
  );

  const renderPatientRecords = () => {
    const uniquePatients = [];
    const patientIds = new Set();
    
    appointments.forEach(apt => {
      if (!patientIds.has(apt.patientPhone)) {
        patientIds.add(apt.patientPhone);
        uniquePatients.push(apt);
      }
    });

    return (
      <div className="glass-panel" style={{padding: '30px', borderRadius: '24px', flex: 1, overflowY: 'auto'}}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)'}}>
          <h2>Patient Directory & Records</h2>
          <span style={{background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold'}}>
            {uniquePatients.length} Patients
          </span>
        </div>

        {loading ? (
          <p>Loading patient records...</p>
        ) : uniquePatients.length === 0 ? (
          <div style={{textAlign: 'center', padding: '60px 20px', opacity: 0.6}}>
            <div style={{fontSize: '60px', marginBottom: '20px'}}>📁</div>
            <h3>No Records Found</h3>
            <p>You have not seen any patients yet.</p>
          </div>
        ) : (
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px'}}>
            {uniquePatients.map(apt => (
              <div key={apt.id} style={{background: 'var(--surface-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '20px'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '15px'}}>
                  <div style={{width: '50px', height: '50px', borderRadius: '25px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px', fontWeight: 'bold'}}>
                    {(apt.patientName || 'U')[0].toUpperCase()}
                  </div>
                  <div>
                    <h3 style={{margin: '0 0 5px 0'}}>{apt.patientName || 'Unknown Patient'}</h3>
                    <p style={{margin: 0, opacity: 0.7, fontSize: '14px'}}>Age: {apt.patientAge || 'N/A'} • {apt.bloodGroup || 'N/A'}</p>
                  </div>
                </div>
                
                <div style={{background: 'var(--bg-color)', padding: '15px', borderRadius: '12px', fontSize: '14px'}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
                    <span style={{opacity: 0.7}}>Phone:</span>
                    <strong>{apt.patientPhone || 'N/A'}</strong>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '8px'}}>
                    <span style={{opacity: 0.7}}>Latest Visit:</span>
                    <strong>{new Date(apt.appointmentDate).toLocaleDateString()}</strong>
                  </div>
                  <div style={{display: 'flex', justifyContent: 'space-between'}}>
                    <span style={{opacity: 0.7}}>Primary Reason:</span>
                    <strong style={{maxWidth: '120px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}} title={apt.reason}>{apt.reason}</strong>
                  </div>
                </div>
                
                <div style={{display: 'flex', gap: '10px', marginTop: '15px'}}>
                  <button onClick={() => setSelectedHistoryPatient(apt)} style={{flex: 1, padding: '8px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-color)', cursor: 'pointer', transition: 'all 0.2s'}}>View History</button>
                  <button onClick={() => setSelectedApt(apt)} style={{flex: 1, padding: '8px', borderRadius: '8px', border: 'none', background: '#3b82f6', color: 'white', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 10px rgba(59, 130, 246, 0.3)'}}>Write Prescription</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderPrescriptions = () => (
    <div className="glass-panel" style={{padding: '30px', borderRadius: '24px', flex: 1, overflowY: 'auto'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)'}}>
        <h2>My Written Prescriptions</h2>
        <span style={{background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold'}}>
          {doctorPrescriptions.length} Records
        </span>
      </div>

      {doctorPrescriptions.length === 0 ? (
        <div style={{textAlign: 'center', padding: '60px 20px', opacity: 0.6}}>
          <div style={{fontSize: '60px', marginBottom: '20px'}}>📝</div>
          <h3>No Prescriptions Found</h3>
          <p>You haven't written any prescriptions yet.</p>
        </div>
      ) : (
        <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
          {doctorPrescriptions.map(record => (
            <div key={record.id} style={{background: 'var(--surface-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '25px'}}>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: '15px'}}>
                <div>
                  <h3 style={{margin: '0 0 5px 0'}}>Patient: {record.patientName || 'Unknown Patient'}</h3>
                  <p style={{margin: 0, opacity: 0.7, fontSize: '14px'}}>Date: {new Date(record.visitDate).toLocaleDateString()}</p>
                </div>
                <div style={{background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '6px 15px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', height: 'fit-content'}}>
                  Record #{record.id}
                </div>
              </div>
              
              <div style={{background: 'var(--bg-color)', padding: '15px', borderRadius: '12px', marginBottom: '15px'}}>
                <strong style={{color: '#3b82f6'}}>Diagnosis:</strong> {record.diagnosis}<br/>
                {record.notes && <><strong style={{color: '#8b5cf6', display: 'inline-block', marginTop: '10px'}}>Notes:</strong> {record.notes}</>}
              </div>

              {record.prescriptions && record.prescriptions.length > 0 && (
                <div>
                  <strong style={{display: 'block', marginBottom: '10px'}}>Medications:</strong>
                  <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '10px'}}>
                    {record.prescriptions.map((med, idx) => (
                      <div key={idx} style={{background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px', fontSize: '14px'}}>
                        <div style={{fontWeight: 'bold', marginBottom: '5px'}}>💊 {med.medicineName}</div>
                        <div style={{display: 'flex', justifyContent: 'space-between', opacity: 0.8}}>
                          <span>Dosage: {med.dosage}</span>
                          <span>{med.duration}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderProfile = () => {
    if (!doctorProfile) return <div style={{padding: '30px', color: 'var(--text-color)'}}>Loading profile...</div>;

    return (
      <div className="glass-panel" style={{padding: '40px', borderRadius: '24px', flex: 1, overflowY: 'auto'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: '30px', marginBottom: '40px', paddingBottom: '30px', borderBottom: '1px solid var(--border-color)'}}>
          <div style={{width: '120px', height: '120px', borderRadius: '60px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '50px', fontWeight: 'bold', boxShadow: '0 10px 25px rgba(59, 130, 246, 0.4)'}}>
            {doctorProfile.name.charAt(0)}
          </div>
          <div>
            <h1 style={{margin: '0 0 10px 0', fontSize: '32px', color: 'var(--text-color)'}}>{doctorProfile.name}</h1>
            <div style={{display: 'flex', gap: '15px'}}>
              <span style={{background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '6px 16px', borderRadius: '20px', fontWeight: 'bold'}}>{doctorProfile.specialization}</span>
              <span style={{background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '6px 16px', borderRadius: '20px', fontWeight: 'bold'}}>{doctorProfile.experience} Years Exp.</span>
            </div>
          </div>
        </div>

        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px'}}>
          <div style={{background: 'var(--surface-bg)', padding: '25px', borderRadius: '16px', border: '1px solid var(--border-color)'}}>
            <h3 style={{marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-color)'}}><span>📞</span> Contact Information</h3>
            <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
              <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={{opacity: 0.7, color: 'var(--text-color)'}}>Email:</span> <strong style={{color: 'var(--text-color)'}}>{doctorProfile.email}</strong></div>
              <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={{opacity: 0.7, color: 'var(--text-color)'}}>Phone:</span> <strong style={{color: 'var(--text-color)'}}>{doctorProfile.phone || 'N/A'}</strong></div>
            </div>
          </div>

          <div style={{background: 'var(--surface-bg)', padding: '25px', borderRadius: '16px', border: '1px solid var(--border-color)'}}>
            <h3 style={{marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--text-color)'}}><span>🏥</span> Practice Details</h3>
            <div style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
              <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={{opacity: 0.7, color: 'var(--text-color)'}}>Consultation Fee:</span> <strong style={{color: '#10b981'}}>₹{doctorProfile.fee}</strong></div>
              <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={{opacity: 0.7, color: 'var(--text-color)'}}>Available Days:</span> <strong style={{color: 'var(--text-color)'}}>{doctorProfile.availableDays || 'Mon-Sat'}</strong></div>
              <div style={{display: 'flex', justifyContent: 'space-between'}}><span style={{opacity: 0.7, color: 'var(--text-color)'}}>Total Patients:</span> <strong style={{color: 'var(--text-color)'}}>{doctorPrescriptions.length} Records</strong></div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (loading) return <div style={{padding: '50px', textAlign: 'center', color: 'var(--text-color)'}}>Loading Dashboard...</div>;

  return (
    <div className="container" style={{maxWidth: '1400px', height: '100vh', display: 'flex', flexDirection: 'column'}}>
      {renderPrescriptionModal()}
      {renderHistoryModal()}
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px', flexShrink: 0}}>
        <h2>Doctor Dashboard</h2>
        <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
          <span style={{fontWeight:'600'}}>👋 {name?.startsWith('Dr.') ? name : `Dr. ${name || ''}`}</span>
          <button style={{padding:'8px 16px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--surface-bg)', color:'var(--text-color)', cursor:'pointer', fontWeight:'bold', transition:'0.2s'}} onClick={() => setShowLogoutConfirm(true)}>Logout</button>
        </div>
      </div>
      
      <div className="dashboard-container">
        {/* Left Menu Area */}
        <div className="glass-panel dashboard-sidebar">
          <h3 style={{marginBottom: '15px', paddingLeft: '10px', opacity: 0.8}}>Doctor Menu</h3>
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
        
        {/* Right Content Area */}
        <div className="dashboard-content">
          {activeTab === 'appointments' && renderAppointments()}
          {activeTab === 'records' && renderPatientRecords()}
          {activeTab === 'prescriptions' && renderPrescriptions()}
          {activeTab === 'profile' && renderProfile()}
          {activeTab !== 'appointments' && activeTab !== 'records' && activeTab !== 'prescriptions' && activeTab !== 'profile' && (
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
