import React, { useState, useEffect } from 'react';

export default function PatientLabReports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchLabReports();
  }, []);

  const fetchLabReports = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:8080/api/medical/patient/lab-reports', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!res.ok) throw new Error('Failed to fetch lab reports');
      const data = await res.json();
      setReports(data);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', opacity: 0.6 }}>
        <div style={{ fontSize: '30px', marginBottom: '10px' }}>⏳</div>
        Loading your lab reports...
      </div>
    );
  }

  if (error) {
    return <div style={{ padding: '20px', color: '#ef4444', textAlign: 'center' }}>Error loading lab reports: {error}</div>;
  }

  return (
    <div style={{ padding: '30px', maxWidth: '900px', margin: '0 auto', width: '100%' }}>
      <h2 style={{ margin: '0 0 25px 0', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '10px' }}>
        🔬 My Lab Reports & Diagnostics
      </h2>

      {reports.length === 0 ? (
        <div className="glass-panel" style={{ padding: '45px', textAlign: 'center', borderRadius: '24px' }}>
          <div style={{ fontSize: '60px', marginBottom: '20px' }}>🧪</div>
          <h3 style={{ margin: '0 0 10px' }}>No Lab Reports Available</h3>
          <p style={{ opacity: 0.7, margin: 0, fontSize: '15px', lineHeight: '1.6' }}>You don't have any uploaded lab reports yet. Once the administrator uploads your reports, they will show up here.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          {reports.map((report) => (
            <div key={report.id} className="glass-panel" style={{ padding: '25px', borderRadius: '20px', display: 'flex', flexDirection: 'column', gap: '15px', borderLeft: '5px solid #3b82f6' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0', color: 'var(--text-color)', fontSize: '20px' }}>{report.testName}</h3>
                  <span style={{ fontSize: '13px', opacity: 0.6 }}>📅 Tested on: {report.testDate}</span>
                </div>
                <div style={{ 
                  padding: '6px 16px', 
                  borderRadius: '30px', 
                  fontSize: '14px', 
                  fontWeight: '700', 
                  backgroundColor: report.result?.toLowerCase().includes('high') || report.result?.toLowerCase().includes('abnormal') ? 'rgba(239, 68, 68, 0.15)' : 'rgba(16, 185, 129, 0.15)',
                  color: report.result?.toLowerCase().includes('high') || report.result?.toLowerCase().includes('abnormal') ? '#ef4444' : '#10b981',
                  border: report.result?.toLowerCase().includes('high') || report.result?.toLowerCase().includes('abnormal') ? '1px solid rgba(239, 68, 68, 0.3)' : '1px solid rgba(16, 185, 129, 0.3)'
                }}>
                  Result: {report.result || 'N/A'}
                </div>
              </div>

              {report.comments && (
                <div style={{ background: 'var(--surface-bg)', padding: '15px', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                  <span style={{ fontWeight: '700', display: 'block', fontSize: '14px', marginBottom: '5px', opacity: 0.8 }}>📋 Notes / Remarks:</span>
                  <p style={{ margin: 0, opacity: 0.9, fontSize: '15px', lineHeight: '1.5' }}>{report.comments}</p>
                </div>
              )}

              {report.documentData && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '15px', background: 'rgba(59, 130, 246, 0.05)', padding: '12px 18px', borderRadius: '12px', border: '1px dashed rgba(59, 130, 246, 0.3)' }}>
                  <div style={{ fontSize: '28px' }}>📄</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: '600', fontSize: '14px', color: 'var(--text-color)' }}>{report.documentName}</div>
                    <div style={{ fontSize: '12px', opacity: 0.6 }}>Attachment File</div>
                  </div>
                  <button 
                    onClick={() => {
                      const token = localStorage.getItem('token');
                      window.open(`http://localhost:8080/api/auth/lab-reports/download/${report.id}?token=${token}`, '_blank');
                    }}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '8px',
                      background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                      color: 'white',
                      border: 'none',
                      cursor: 'pointer',
                      fontWeight: '700',
                      fontSize: '13px'
                    }}
                  >
                    Download File
                  </button>
                </div>
              )}

              <div style={{ fontSize: '12px', opacity: 0.5, textAlign: 'right' }}>
                Verified by {report.uploadedBy || 'CityHospital Labs'}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
