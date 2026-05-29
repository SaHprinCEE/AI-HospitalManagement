import React, { useState, useEffect } from 'react';

export default function PatientPrescriptions() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('http://localhost:8080/api/medical/patient/records', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setRecords(data);
        setLoading(false);
      })
      .catch(err => { console.error(err); setLoading(false); });
  }, []);

  return (
    <div className="glass-panel" style={{ padding: '30px', borderRadius: '24px', flex: 1, overflowY: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)' }}>
        <h2>My Medical Records & Prescriptions</h2>
        <span style={{ background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '8px 16px', borderRadius: '20px', fontWeight: 'bold' }}>
          {records.length} Records
        </span>
      </div>

      {loading ? (
        <p>Loading prescriptions...</p>
      ) : records.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 20px', opacity: 0.6 }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>📝</div>
          <h3>No Prescriptions Found</h3>
          <p>You do not have any digital prescriptions yet.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
          {records.map(record => (
            <div key={record.id} style={{ background: 'var(--surface-bg)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '25px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px', borderBottom: '1px solid var(--border-color)', paddingBottom: '15px' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ padding: '6px 12px', borderRadius: '8px' }}>
                      <strong style={{ color: 'black', fontSize: '15px' }}>
                        {record.doctorName || 'Unknown Doctor'}
                      </strong>
                    </div>
                    <strong style={{ fontSize: '14px', color: 'black' }}>
                      {record.specialization}
                    </strong>
                  </h3>
                  <div style={{ color: 'var(--text-color)', opacity: 0.8, fontSize: '14px', marginTop: '10px' }}>
                    <strong>Diagnosis:</strong> {record.diagnosis}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 'bold', fontSize: '18px' }}>{new Date(record.visitDate).toLocaleDateString()}</div>
                  <div style={{ opacity: 0.6, fontSize: '14px' }}>Visit Date</div>
                </div>
              </div>

              {record.notes && (
                <div style={{ background: 'var(--bg-color)', padding: '15px', borderRadius: '12px', fontSize: '14px', marginBottom: '20px', fontStyle: 'italic', borderLeft: '4px solid #3b82f6' }}>
                  "{record.notes}"
                </div>
              )}

              <h4 style={{ marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                💊 Prescribed Medications
              </h4>

              {record.prescriptions && record.prescriptions.length > 0 ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '15px' }}>
                  {record.prescriptions.map((med, idx) => (
                    <div key={idx} style={{ background: 'var(--bg-color)', border: '1px solid var(--border-color)', borderRadius: '12px', padding: '15px' }}>
                      <h4 style={{ margin: '0 0 10px 0', color: 'var(--primary-color)' }}>{med.medicineName}</h4>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                        <span style={{ opacity: 0.7 }}>Dosage:</span>
                        <strong>{med.dosage}</strong>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginTop: '5px' }}>
                        <span style={{ opacity: 0.7 }}>Duration:</span>
                        <strong>{med.duration}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ opacity: 0.6, fontSize: '14px' }}>No medications prescribed during this visit.</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
