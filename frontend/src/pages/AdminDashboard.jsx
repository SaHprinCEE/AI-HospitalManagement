import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const name = localStorage.getItem('name');
  const token = localStorage.getItem('token');
  
  const [activeTab, setActiveTab] = useState('appointments');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [view, setView] = useState(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [doctorToDelete, setDoctorToDelete] = useState(null);
  const [filterSpec, setFilterSpec] = useState("All Specializations");

  // Add doctor states
  const [showAddDoctorModal, setShowAddDoctorModal] = useState(false);
  const [newDoctor, setNewDoctor] = useState({ name: '', email: '', password: '', phone: '', specialization: 'General Medicine', experience: '', fee: '' });
  const [addLoading, setAddLoading] = useState(false);
  const [addError, setAddError] = useState('');

  // Lab Upload states
  const [labUpload, setLabUpload] = useState({ email: '', phone: '', testName: '', testDate: new Date().toISOString().split('T')[0], result: '', comments: '', documentData: '', documentName: '', documentType: '' });
  const [labHistory, setLabHistory] = useState([]);
  const [showLabHistory, setShowLabHistory] = useState(false);
  const [labReportToDelete, setLabReportToDelete] = useState(null);

  const specializations = ["All Specializations", "General Medicine", "Cardiology", "Pediatrics", "Dermatology", "Neurology", "Orthopedics", "General Surgery", "Urology", "Oncology", "Endocrinology", "Psychiatry", "Ophthalmology", "ENT (Otolaryngology)", "Nephrology"];

  const fetchData = async (endpoint, viewName) => {
    setLoading(true);
    setView(viewName);
    setFilterSpec("All Specializations"); // Reset filter when opening
    try {
      const res = await fetch(`http://localhost:8080/api/admin/${endpoint}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const result = await res.json();
      setData(result);
    } catch (err) {
      console.error(err);
      setData({ error: "Failed to fetch data" });
    }
    setLoading(false);
  };

  const deleteDoctor = async () => {
    if(!doctorToDelete) return;
    try {
      await fetch(`http://localhost:8080/api/admin/doctors/${doctorToDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setDoctorToDelete(null);
      fetchData('doctors', 'doctors'); // refresh list
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddDoctor = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError('');
    try {
      const res = await fetch(`http://localhost:8080/api/admin/doctors`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newDoctor)
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to add doctor');
      setShowAddDoctorModal(false);
      setNewDoctor({ name: '', email: '', password: '', phone: '', specialization: 'General Medicine', experience: '', fee: '' });
      fetchData('doctors', 'doctors'); // refresh
    } catch (err) {
      setAddError(err.message);
    }
    setAddLoading(false);
  };

  const handleUploadLabReport = async (e) => {
    e.preventDefault();
    setAddLoading(true);
    setAddError('');
    setData(null);
    try {
      const res = await fetch(`http://localhost:8080/api/admin/lab-reports`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(labUpload)
      });
      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || 'Failed to upload lab report');
      setData({ message: resData.message });
      setLabUpload({ email: '', phone: '', testName: '', testDate: new Date().toISOString().split('T')[0], result: '', comments: '', documentData: '', documentName: '', documentType: '' });
      if (showLabHistory) fetchLabHistory();
    } catch (err) {
      setAddError(err.message);
    }
    setAddLoading(false);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLabUpload(prev => ({
          ...prev,
          documentData: reader.result,
          documentName: file.name,
          documentType: file.type
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const fetchLabHistory = async () => {
    try {
      const res = await fetch('http://localhost:8080/api/admin/lab-reports', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to fetch lab history');
      const resultData = await res.json();
      resultData.sort((a, b) => {
        if (!a.testDate) return 1;
        if (!b.testDate) return -1;
        return new Date(b.testDate) - new Date(a.testDate);
      });
      setLabHistory(resultData);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteLabReportConfirmed = async () => {
    if (!labReportToDelete) return;
    try {
      const res = await fetch(`http://localhost:8080/api/admin/lab-reports/${labReportToDelete.id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!res.ok) throw new Error('Failed to delete lab report');
      setLabReportToDelete(null);
      fetchLabHistory(); // refresh
    } catch (err) {
      alert(err.message);
    }
  };

  return (
    <div className="container" style={{position: 'relative'}}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'40px'}}>
        <h2>Admin Dashboard</h2>
        <div style={{display:'flex', alignItems:'center', gap:'15px'}}>
          <span style={{fontWeight:'600'}}>👋 {name} (Admin)</span>
          <button style={{padding:'8px 16px', borderRadius:'8px', border:'1px solid var(--border-color)', background:'var(--surface-bg)', color:'var(--text-color)', cursor:'pointer', fontWeight:'bold', transition:'0.2s'}} onClick={() => setShowLogoutConfirm(true)}>Logout</button>
        </div>
      </div>
      
      <div style={{display: 'grid', gridTemplateColumns:'repeat(auto-fit, minmax(300px, 1fr))', gap: '30px'}}>
        <div className="glass-panel" style={{padding: '30px', textAlign:'center'}}>
          <div style={{fontSize:'48px', marginBottom:'15px'}}>👨‍⚕️</div>
          <h3>Manage Doctors</h3>
          <p style={{opacity:0.8, marginBottom:'25px'}}>View, add, or remove doctors from the CityHospital network.</p>
          <button className="submit-btn" style={{background:'linear-gradient(135deg, #10b981, #059669)'}} onClick={() => fetchData('doctors', 'doctors')}>View Doctors</button>
        </div>
        
        <div className="glass-panel" style={{padding: '30px', textAlign:'center'}}>
          <div style={{fontSize:'48px', marginBottom:'15px'}}>🧑‍🤝‍🧑</div>
          <h3>Manage Patients</h3>
          <p style={{opacity:0.8, marginBottom:'25px'}}>Access patient directory, view demographics and system usage.</p>
          <button className="submit-btn" style={{background:'linear-gradient(135deg, #f59e0b, #d97706)'}} onClick={() => fetchData('patients', 'patients')}>View Patients</button>
        </div>

        <div className="glass-panel" style={{padding: '30px', textAlign:'center'}}>
          <div style={{fontSize:'48px', marginBottom:'15px'}}>📊</div>
          <h3>System Analytics</h3>
          <p style={{opacity:0.8, marginBottom:'25px'}}>Monitor appointments, revenue, and AI chatbot usage statistics.</p>
          <button className="submit-btn" style={{background:'linear-gradient(135deg, #8b5cf6, #6d28d9)'}} onClick={() => fetchData('analytics', 'analytics')}>View Analytics</button>
        </div>

        <div className="glass-panel" style={{padding: '30px', textAlign:'center'}}>
          <div style={{fontSize:'48px', marginBottom:'15px'}}>🔬</div>
          <h3>Lab Reports</h3>
          <p style={{opacity:0.8, marginBottom:'25px'}}>Upload, issue, and manage laboratory diagnostic records for patients.</p>
          <button className="submit-btn" style={{background:'linear-gradient(135deg, #3b82f6, #2563eb)'}} onClick={() => { setView('lab-reports'); setData(null); setAddError(''); }}>Upload Lab Report</button>
        </div>
      </div>

      {/* Main Data Modal */}
      {view && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.5)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1000}}>
          <div className="glass-panel admin-modal-content">
            <div style={{display:'flex', justifyContent:'space-between', marginBottom:'40px', position: 'relative', alignItems: 'center'}}>
              <h3 style={{textTransform:'capitalize', textAlign: 'center', width: '100%', fontSize: '28px', margin: 0}}>{view} Data</h3>
              <button onClick={() => setView(null)} style={{position: 'absolute', right: '0', background:'transparent', border:'none', fontSize:'28px', cursor:'pointer', color:'var(--text-color)'}}>✖</button>
            </div>
            
            {loading ? <p style={{textAlign: 'center'}}>Loading data...</p> : 
             
             view === 'lab-reports' ? (
                <div style={{ width: '100%' }}>
                  {/* Tab Navigation Header */}
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginBottom: '25px', borderBottom: '1px solid var(--border-color)', paddingBottom: '15px' }}>
                    <button 
                      onClick={() => { setShowLabHistory(false); setAddError(''); }}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '30px',
                        border: 'none',
                        background: !showLabHistory ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : 'transparent',
                        color: !showLabHistory ? 'white' : 'var(--text-color)',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '15px',
                        transition: '0.2s'
                      }}
                    >
                      ➕ Upload Lab Report
                    </button>
                    <button 
                      onClick={() => { setShowLabHistory(true); fetchLabHistory(); setAddError(''); }}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '30px',
                        border: 'none',
                        background: showLabHistory ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : 'transparent',
                        color: showLabHistory ? 'white' : 'var(--text-color)',
                        cursor: 'pointer',
                        fontWeight: '700',
                        fontSize: '15px',
                        transition: '0.2s'
                      }}
                    >
                      📜 Lab Report History
                    </button>
                  </div>

                  {addError && <p style={{color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '10px 15px', borderRadius: '8px', marginBottom: '15px', fontSize: '14px', textAlign: 'center'}}>{addError}</p>}
                  {data && data.message && <p style={{color: '#10b981', backgroundColor: 'rgba(16, 185, 129, 0.1)', padding: '10px 15px', borderRadius: '8px', marginBottom: '20px', fontSize: '15px', fontWeight: '600', textAlign: 'center'}}>{data.message}</p>}

                  {!showLabHistory ? (
                    /* Upload Report Form */
                    <form onSubmit={handleUploadLabReport} style={{ display: 'flex', flexDirection: 'column', gap: '15px', animation: 'fadeIn 0.3s' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <input type="email" placeholder="Patient Email Address" required value={labUpload.email} onChange={e => setLabUpload({...labUpload, email: e.target.value})} style={{ margin: 0 }} />
                        <input type="tel" placeholder="Patient Phone Number" required value={labUpload.phone} onChange={e => setLabUpload({...labUpload, phone: e.target.value})} style={{ margin: 0 }} />
                      </div>
                      
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                        <input type="text" placeholder="Lab Test Name (e.g. CBC, Lipid Profile)" required value={labUpload.testName} onChange={e => setLabUpload({...labUpload, testName: e.target.value})} style={{ margin: 0 }} />
                        <input type="date" placeholder="Test Date" required value={labUpload.testDate} onChange={e => setLabUpload({...labUpload, testDate: e.target.value})} style={{ margin: 0 }} />
                      </div>

                      <input type="text" placeholder="Result Value (e.g. 14.2 g/dL, Normal)" required value={labUpload.result} onChange={e => setLabUpload({...labUpload, result: e.target.value})} />
                      <textarea placeholder="Clinical Remarks / Comments" value={labUpload.comments} onChange={e => setLabUpload({...labUpload, comments: e.target.value})} style={{ width: '100%', padding: '15px', borderRadius: '12px', border: '1px solid var(--input-border)', background: 'var(--input-bg)', color: 'var(--text-color)', boxSizing: 'border-box', minHeight: '80px', fontFamily: 'inherit' }} />
                      
                      {/* Document Attachment Field */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', background: 'rgba(255,255,255,0.03)', padding: '15px', borderRadius: '12px', border: '1px dashed var(--border-color)' }}>
                        <label style={{ fontWeight: '600', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                          📎 Attach Report Document (PDF, Word, Images)
                        </label>
                        <input type="file" accept=".pdf,.doc,.docx,image/*" onChange={handleFileChange} style={{ margin: 0, padding: '8px' }} />
                        {labUpload.documentName && (
                          <span style={{ fontSize: '13px', color: '#10b981', fontWeight: '600' }}>✓ Selected: {labUpload.documentName}</span>
                        )}
                      </div>

                      <button type="submit" disabled={addLoading} className="submit-btn" style={{ marginTop: '10px', background: 'linear-gradient(135deg, #3b82f6, #2563eb)' }}>
                        {addLoading ? 'Uploading Report...' : 'Publish Lab Report'}
                      </button>
                    </form>
                  ) : (
                    /* History View Tab */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', maxHeight: '50vh', overflowY: 'auto', paddingRight: '10px' }}>
                      {labHistory.length === 0 ? (
                        <p style={{ textAlign: 'center', opacity: 0.6, padding: '20px' }}>No laboratory records found.</p>
                      ) : (
                        labHistory.map((report) => (
                          <div key={report.id} style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '18px', borderRadius: '15px', background: 'var(--surface-bg)', border: '1px solid var(--border-color)', position: 'relative' }}>
                            <button 
                              onClick={() => setLabReportToDelete(report)} 
                              style={{
                                position: 'absolute',
                                top: '15px',
                                right: '15px',
                                background: '#ef4444',
                                color: 'white',
                                border: 'none',
                                borderRadius: '50%',
                                width: '32px',
                                height: '32px',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
                                zIndex: 10,
                                transition: 'transform 0.2s, background 0.2s'
                              }}
                              onMouseEnter={(e) => {e.currentTarget.style.transform='scale(1.1)'; e.currentTarget.style.background='#dc2626'}} 
                              onMouseLeave={(e) => {e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.background='#ef4444'}}
                            >
                              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                            </button>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                              <h4 style={{ margin: 0, fontSize: '16px', color: 'var(--text-color)' }}>{report.testName}</h4>
                              <span style={{ fontSize: '12px', opacity: 0.6 }}>📅 {report.testDate}</span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', fontSize: '13px', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '8px' }}>
                              <div><strong>Patient Name:</strong> {report.patientName || 'N/A'}</div>
                              <div><strong>Result Value:</strong> {report.result}</div>
                              <div><strong>Patient Email:</strong> {report.patientEmail || 'N/A'}</div>
                              <div><strong>Patient Phone:</strong> {report.patientPhone || 'N/A'}</div>
                            </div>

                            {report.comments && (
                              <p style={{ margin: 0, fontSize: '13px', opacity: 0.8, lineHeight: '1.4' }}><strong>Remarks:</strong> {report.comments}</p>
                            )}

                            {report.documentData && (
                              <div style={{ display: "flex", alignItems: "center", gap: "10px", background: "rgba(59, 130, 246, 0.05)", padding: "8px 12px", borderRadius: "8px", border: "1px dashed rgba(59, 130, 246, 0.2)", width: "fit-content" }}>
                                <span style={{ fontSize: "18px" }}>📄</span>
                                <span style={{ fontSize: "12px", fontWeight: "500" }}>{report.documentName}</span>
                                <button 
                                  onClick={() => {
                                    const token = localStorage.getItem("token");
                                    window.open(`http://localhost:8080/api/auth/lab-reports/download/${report.id}?token=${token}`, "_blank");
                                  }}
                                  style={{
                                    padding: '4px 8px',
                                    borderRadius: '5px',
                                    background: '#3b82f6',
                                    color: 'white',
                                    border: 'none',
                                    cursor: 'pointer',
                                    fontSize: '11px',
                                    fontWeight: '700'
                                  }}
                                >
                                  Download File
                                </button>
                              </div>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </div>
             ) : 
             
             data && data.error ? <p style={{color:'red', textAlign: 'center'}}>{data.error}</p> :
             
             view === 'analytics' && data ? (
                <div className="responsive-grid-2col">
                  <div style={{padding:'20px', background:'var(--surface-bg)', borderRadius:'12px'}}>
                    <h4>Total Doctors</h4><h2 style={{color:'#10b981'}}>{data.totalDoctors}</h2>
                  </div>
                  <div style={{padding:'20px', background:'var(--surface-bg)', borderRadius:'12px'}}>
                    <h4>Total Patients</h4><h2 style={{color:'#f59e0b'}}>{data.totalPatients}</h2>
                  </div>
                  <div style={{padding:'20px', background:'var(--surface-bg)', borderRadius:'12px'}}>
                    <h4>System Status</h4><h2 style={{color:'#8b5cf6'}}>{data.systemStatus}</h2>
                  </div>
                </div>
             ) : 
             
             view === 'doctors' && data ? (
                <>
                  <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'30px'}}>
                    <div style={{display:'flex', gap:'15px', alignItems:'center'}}>
                      <h4 style={{margin:0}}>Doctor Listings</h4>
                      <select value={filterSpec} onChange={(e) => setFilterSpec(e.target.value)} style={{margin:0, padding:'8px 12px', fontSize:'14px', borderRadius:'8px', width:'auto'}}>
                        {specializations.map(spec => (
                          <option key={spec} value={spec}>{spec}</option>
                        ))}
                      </select>
                    </div>
                    <button className="submit-btn" style={{width:'auto', padding:'10px 20px', borderRadius:'10px', background: 'linear-gradient(135deg, #10b981, #059669)'}} onClick={() => setShowAddDoctorModal(true)}>Add New Doctor</button>
                  </div>
                  
                  <div className="responsive-grid-3col" style={{maxHeight:'55vh', overflowY:'auto', paddingRight:'10px'}}>
                    {data.filter(item => filterSpec === "All Specializations" || item.specialization === filterSpec).map(item => (
                      <div key={item.id} style={{padding:'20px', background:'var(--surface-bg)', borderRadius:'40px', border:'1px solid var(--border-color)', position:'relative', aspectRatio: '1 / 1', width: '100%', maxWidth: '280px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
                        <button onClick={() => setDoctorToDelete(item)} style={{position:'absolute', top:'20px', right:'20px', background:'#ef4444', color:'white', border:'none', borderRadius:'50%', width:'40px', height:'40px', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)', transition: 'transform 0.2s, background 0.2s', zIndex: 10}} onMouseEnter={(e) => {e.currentTarget.style.transform='scale(1.1)'; e.currentTarget.style.background='#dc2626'}} onMouseLeave={(e) => {e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.background='#ef4444'}}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                        <div style={{fontSize:'50px', marginBottom:'10px'}}>👨‍⚕️</div>
                        <h4 style={{marginBottom:'5px', fontSize: '18px'}}>{item.name}</h4>
                        <p style={{fontSize:'14px', opacity:0.8, color:'var(--primary-color)', marginBottom: '15px'}}>{item.specialization}</p>
                        <button className="submit-btn" style={{padding:'8px 20px', fontSize:'14px', borderRadius: '40px', width: 'auto'}} onClick={() => setSelectedDoctor(item)}>View Profile</button>
                      </div>
                    ))}
                    {data.filter(item => filterSpec === "All Specializations" || item.specialization === filterSpec).length === 0 && <p style={{gridColumn:'1/-1', textAlign:'center', marginTop: '40px'}}>No doctors found in this specialization.</p>}
                  </div>
                </>
             ) :

             view === 'patients' && data ? (
                <table style={{width:'100%', borderCollapse:'collapse', textAlign:'left'}}>
                  <thead>
                    <tr style={{borderBottom:'1px solid var(--border-color)'}}>
                      <th style={{padding:'10px'}}>ID</th>
                      <th style={{padding:'10px'}}>Name</th>
                      <th style={{padding:'10px'}}>Email</th>
                      <th style={{padding:'10px'}}>Phone</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map(item => (
                      <tr key={item.id} style={{borderBottom:'1px solid var(--border-color)', opacity:0.9}}>
                        <td style={{padding:'10px'}}>{item.id}</td>
                        <td style={{padding:'10px'}}>{item.name}</td>
                        <td style={{padding:'10px'}}>{item.email}</td>
                        <td style={{padding:'10px'}}>{item.phone}</td>
                      </tr>
                    ))}
                    {data.length === 0 && <tr><td colSpan="4" style={{padding:'20px', textAlign:'center'}}>No patients found.</td></tr>}
                  </tbody>
                </table>
             ) : null}
          </div>
        </div>
      )}

      {/* Doctor Profile Modal */}
      {selectedDoctor && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1100}}>
          <div className="glass-panel" style={{width: '400px', background:'var(--bg-color)', position:'relative'}}>
            <button onClick={() => setSelectedDoctor(null)} style={{position:'absolute', top:'15px', right:'15px', background:'transparent', border:'none', fontSize:'20px', cursor:'pointer', color:'var(--text-color)'}}>✖</button>
            <div style={{textAlign:'center', marginBottom:'20px'}}>
              <div style={{fontSize:'60px', marginBottom:'10px'}}>👨‍⚕️</div>
              <h3>{selectedDoctor.name}</h3>
              <p style={{color:'var(--primary-color)'}}>{selectedDoctor.specialization}</p>
            </div>
            <div style={{background:'var(--surface-bg)', padding:'15px', borderRadius:'8px', marginBottom:'10px'}}>
              <p><strong>Email:</strong> {selectedDoctor.email}</p>
            </div>
            <div style={{background:'var(--surface-bg)', padding:'15px', borderRadius:'8px', marginBottom:'10px'}}>
              <p><strong>Phone Number:</strong> {selectedDoctor.phone}</p>
            </div>
            <div style={{background:'var(--surface-bg)', padding:'15px', borderRadius:'8px', marginBottom:'10px'}}>
              <p><strong>Experience:</strong> {selectedDoctor.experience} Years</p>
            </div>
            <div style={{background:'var(--surface-bg)', padding:'15px', borderRadius:'8px'}}>
              <p><strong>Consultation Fee:</strong> ₹{selectedDoctor.fee}</p>
            </div>
          </div>
        </div>
      )}

      {/* Delete Doctor Confirmation Modal */}
      {doctorToDelete && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1200}}>
          <div className="glass-panel" style={{width: '400px', background:'var(--bg-color)', textAlign:'center'}}>
            <div style={{fontSize:'40px', marginBottom:'15px'}}>⚠️</div>
            <h3>Delete Doctor Record?</h3>
            <p style={{marginTop:'10px', opacity:0.8}}>Do you really want to delete the record for <strong>{doctorToDelete.name}</strong>? This action cannot be undone.</p>
            
            <div style={{display:'flex', gap:'15px', marginTop:'25px'}}>
              <button className="submit-btn" style={{background:'var(--surface-bg)', color:'var(--text-color)', border:'1px solid var(--border-color)'}} onClick={() => setDoctorToDelete(null)}>No, Cancel</button>
              <button className="submit-btn" style={{background:'#ef4444'}} onClick={deleteDoctor}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Lab Report Confirmation Modal */}
      {labReportToDelete && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1400}}>
          <div className="glass-panel" style={{width: '400px', background:'var(--bg-color)', textAlign:'center', padding: '30px', borderRadius: '24px', border: '1px solid var(--border-color)'}}>
            <div style={{fontSize:'40px', marginBottom:'15px'}}>⚠️</div>
            <h3>Delete Lab Report?</h3>
            <p style={{marginTop:'10px', opacity:0.8, fontSize: '14px', lineHeight: '1.5'}}>Are you sure you want to delete the lab report for <strong>{labReportToDelete.testName}</strong> permanently? This action cannot be undone.</p>
            
            <div style={{display:'flex', gap:'15px', marginTop:'25px'}}>
              <button className="submit-btn" style={{background:'var(--surface-bg)', color:'var(--text-color)', border:'1px solid var(--border-color)', flex: 1}} onClick={() => setLabReportToDelete(null)}>No, Cancel</button>
              <button className="submit-btn" style={{background:'#ef4444', flex: 1}} onClick={handleDeleteLabReportConfirmed}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Doctor Modal */}
      {showAddDoctorModal && (
        <div style={{position:'fixed', top:0, left:0, right:0, bottom:0, background:'rgba(0,0,0,0.6)', backdropFilter:'blur(5px)', display:'flex', alignItems:'center', justifyContent:'center', zIndex:1300}}>
          <div className="glass-panel" style={{width: '500px', background:'var(--bg-color)', position:'relative', padding: '35px', borderRadius: '24px', border: '1px solid var(--border-color)'}}>
            <button onClick={() => setShowAddDoctorModal(false)} style={{position:'absolute', top:'15px', right:'15px', background:'transparent', border:'none', fontSize:'24px', cursor:'pointer', color:'var(--text-color)'}}>✖</button>
            <h3 style={{fontSize: '24px', marginBottom: '20px', textAlign: 'center'}}>Add New Doctor</h3>
            {addError && <p style={{color: '#ef4444', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '10px 15px', borderRadius: '8px', marginBottom: '15px', fontSize: '14px', textAlign: 'center'}}>{addError}</p>}
            
            <form onSubmit={handleAddDoctor} style={{display: 'flex', flexDirection: 'column', gap: '15px'}}>
              <input type="text" placeholder="Full Name" required value={newDoctor.name} onChange={e => setNewDoctor({...newDoctor, name: e.target.value})} style={{padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}} />
              <input type="email" placeholder="Email Address" required value={newDoctor.email} onChange={e => setNewDoctor({...newDoctor, email: e.target.value})} style={{padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}} />
              <input type="password" placeholder="Password" required value={newDoctor.password} onChange={e => setNewDoctor({...newDoctor, password: e.target.value})} style={{padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}} />
              <input type="tel" placeholder="Phone Number" required value={newDoctor.phone} onChange={e => setNewDoctor({...newDoctor, phone: e.target.value})} style={{padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}} />
              
              <select required value={newDoctor.specialization} onChange={e => setNewDoctor({...newDoctor, specialization: e.target.value})} style={{padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}}>
                {specializations.filter(s => s !== "All Specializations").map(spec => (
                  <option key={spec} value={spec}>{spec}</option>
                ))}
              </select>
              
              <div style={{display: 'flex', gap: '15px'}}>
                <input type="number" placeholder="Experience (Years)" required value={newDoctor.experience} onChange={e => setNewDoctor({...newDoctor, experience: e.target.value})} style={{flex: 1, padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}} />
                <input type="number" placeholder="Consultation Fee (₹)" required value={newDoctor.fee} onChange={e => setNewDoctor({...newDoctor, fee: e.target.value})} style={{flex: 1, padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'var(--surface-bg)', color: 'var(--text-color)'}} />
              </div>
              
              <button type="submit" disabled={addLoading} className="submit-btn" style={{marginTop: '10px', background: 'linear-gradient(135deg, #10b981, #059669)'}}>{addLoading ? 'Adding Doctor...' : 'Add Doctor Profile'}</button>
            </form>
          </div>
        </div>
      )}

      {/* Logout Confirmation Modal */}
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
