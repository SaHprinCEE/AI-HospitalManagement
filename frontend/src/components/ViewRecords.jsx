import React, { useState, useEffect } from 'react';

export default function ViewRecords() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`http://localhost:8080/api/appointments/patient/my-records`, {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    .then(res => res.json())
    .then(data => {
      setRecords(data);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  if (loading) return <div style={{padding: '30px'}}>Loading records...</div>;

  return (
    <div className="glass-panel" style={{flex: 1, padding: '30px', overflowY: 'auto', borderRadius: '24px'}}>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)'}}>
        <h2>My Medical Records</h2>
        <span style={{background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold'}}>
          {records.length} Appointments
        </span>
      </div>

      {records.length === 0 ? (
        <div style={{textAlign: 'center', padding: '60px 20px', opacity: 0.6}}>
          <div style={{fontSize: '60px', marginBottom: '20px'}}>📁</div>
          <h3>No Records Found</h3>
          <p>You haven't booked any appointments yet.</p>
        </div>
      ) : (
        <div style={{display: 'flex', flexDirection: 'column', gap: '20px'}}>
          {records.map(record => (
            <div key={record.id} style={{
              background: 'var(--surface-bg)',
              border: '1px solid var(--border-color)',
              borderRadius: '16px',
              padding: '25px',
              display: 'flex',
              flexDirection: 'column',
              gap: '15px',
              boxShadow: '0 4px 6px rgba(0,0,0,0.05)',
              transition: 'transform 0.2s',
            }}>
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                  <div style={{width: '50px', height: '50px', borderRadius: '12px', background: '#bbf7d0', color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px'}}>
                    👨‍⚕️
                  </div>
                  <div>
                    <h3 style={{margin: '0 0 5px 0'}}>{record.doctorName}</h3>
                    <span style={{opacity: 0.7, fontSize: '14px', background: 'var(--bg-color)', padding: '4px 10px', borderRadius: '12px'}}>
                      {record.specialization}
                    </span>
                  </div>
                </div>
                
                <div style={{textAlign: 'right'}}>
                  <div style={{background: record.status === 'SCHEDULED' ? '#fef3c7' : record.status === 'COMPLETED' ? '#dcfce7' : '#fee2e2', 
                              color: record.status === 'SCHEDULED' ? '#92400e' : record.status === 'COMPLETED' ? '#166534' : '#991b1b',
                              padding: '6px 15px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', display: 'inline-block', marginBottom: '10px'}}>
                    {record.status}
                  </div>
                  <div style={{fontWeight: 'bold', fontSize: '16px'}}>
                    {new Date(record.appointmentDate).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </div>
                  <div style={{opacity: 0.7, fontSize: '14px'}}>{record.timeSlot}</div>
                </div>
              </div>

              <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '10px', paddingTop: '15px', borderTop: '1px dashed var(--border-color)'}}>
                <div>
                  <div style={{fontSize: '12px', opacity: 0.6, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '1px'}}>Reason for visit</div>
                  <div style={{fontWeight: '500'}}>{record.reason || 'N/A'}</div>
                </div>
                <div>
                  <div style={{fontSize: '12px', opacity: 0.6, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '1px'}}>Allergies</div>
                  <div style={{fontWeight: '500', color: record.allergies ? '#ef4444' : 'inherit'}}>{record.allergies || 'None reported'}</div>
                </div>
              </div>
              
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '15px', borderTop: '1px dashed var(--border-color)'}}>
                <div style={{fontSize: '14px', opacity: 0.7}}>Appointment ID: <strong style={{letterSpacing: '1px'}}>#APT-{record.id}</strong></div>
                <div style={{fontSize: '14px', opacity: 0.7}}>Consultation Fee: <strong style={{color: '#10b981'}}>₹{record.fee}</strong></div>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
