import React, { useState, useEffect } from 'react';

export default function PatientBills() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchBills();
  }, []);

  const fetchBills = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:8080/api/appointments/patient/my-records', {
        headers: { 'Authorization': 'Bearer ' + token }
      });
      if (!res.ok) throw new Error('Failed to fetch billing data');
      const data = await res.json();
      setAppointments(data);
      setLoading(false);
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  // Group by doctor
  const doctorCosts = {};
  let totalDoctorCost = 0;
  
  appointments.forEach(apt => {
    // Include completed, confirmed, scheduled appointments in the bill
    if (apt.status !== 'CANCELLED') {
        const fee = apt.fee || 500;
        const docName = apt.doctorName ? `Dr. ${apt.doctorName}` : 'Unknown Doctor';
        if (!doctorCosts[docName]) {
            doctorCosts[docName] = 0;
        }
        doctorCosts[docName] += fee;
        totalDoctorCost += fee;
    }
  });

  // Calculate a simulated Lab Reports cost based on appointments
  const labReportsCost = appointments.filter(a => a.status !== 'CANCELLED').length * 450; 
  const totalCost = totalDoctorCost + labReportsCost;

  if (loading) {
      return (
          <div style={{ padding: '40px', textAlign: 'center', opacity: 0.6 }}>
              <div style={{ fontSize: '30px', marginBottom: '10px' }}>⏳</div>
              Generating Billing Summary...
          </div>
      );
  }

  if (error) {
      return <div style={{ padding: '20px', color: '#ef4444', textAlign: 'center' }}>Error loading bills: {error}</div>;
  }

  return (
    <div style={{ padding: '30px', maxWidth: '900px', margin: '0 auto', width: '100%' }}>
        <h2 style={{ margin: '0 0 25px 0', color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '10px' }}>
            💳 My Billing & Expenditures
        </h2>
        
        {/* Total Expenditure Card */}
        <div className="glass-panel" style={{ 
            padding: '30px', 
            borderRadius: '20px', 
            marginBottom: '30px', 
            background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(129,140,248,0.15))',
            border: '1px solid rgba(59,130,246,0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
        }}>
            <div>
                <h3 style={{ margin: '0 0 8px', fontSize: '18px', opacity: 0.8 }}>Total Amount Spent</h3>
                <div style={{ fontSize: '48px', fontWeight: '800', color: '#3b82f6', letterSpacing: '-1px' }}>
                    ₹{totalCost.toLocaleString()}
                </div>
            </div>
            <div style={{ fontSize: '70px', opacity: 0.8 }}>🧾</div>
        </div>

        <div style={{ display: 'grid', gap: '25px', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
            {/* Doctors Breakdown */}
            <div className="glass-panel" style={{ padding: '25px', borderRadius: '20px' }}>
                <h3 style={{ marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '20px' }}>
                    👨‍⚕️ Doctor Consultations
                </h3>
                
                {Object.keys(doctorCosts).length === 0 ? (
                    <div style={{ padding: '30px 0', textAlign: 'center', opacity: 0.5 }}>
                        <div style={{ fontSize: '40px', marginBottom: '10px' }}>🩺</div>
                        <p style={{ margin: 0 }}>No consultation bills yet.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        {Object.entries(doctorCosts).map(([doc, cost]) => (
                            <div key={doc} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px dashed var(--border-color)' }}>
                                <span style={{ fontWeight: '500', fontSize: '16px' }}>{doc}</span>
                                <span style={{ fontWeight: '700', color: '#10b981', fontSize: '16px' }}>₹{cost.toLocaleString()}</span>
                            </div>
                        ))}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '15px', borderTop: '2px solid var(--border-color)' }}>
                            <span style={{ fontWeight: '800', fontSize: '18px' }}>Subtotal</span>
                            <span style={{ fontWeight: '800', fontSize: '22px', color: 'var(--text-color)' }}>₹{totalDoctorCost.toLocaleString()}</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Lab Reports Breakdown */}
            <div className="glass-panel" style={{ padding: '25px', borderRadius: '20px' }}>
                <h3 style={{ marginTop: 0, marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '20px' }}>
                    🔬 Diagnostics & Lab
                </h3>
                
                {labReportsCost === 0 ? (
                    <div style={{ padding: '30px 0', textAlign: 'center', opacity: 0.5 }}>
                        <div style={{ fontSize: '40px', marginBottom: '10px' }}>🧪</div>
                        <p style={{ margin: 0 }}>No lab reports billed yet.</p>
                    </div>
                ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '12px', borderBottom: '1px dashed var(--border-color)' }}>
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                                <span style={{ fontWeight: '500', fontSize: '16px' }}>Standard Blood Tests & Scans</span>
                                <span style={{ fontSize: '12px', opacity: 0.6 }}>Aggregated tests</span>
                            </div>
                            <span style={{ fontWeight: '700', color: '#10b981', fontSize: '16px' }}>₹{labReportsCost.toLocaleString()}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', paddingTop: '15px', borderTop: '2px solid var(--border-color)' }}>
                            <span style={{ fontWeight: '800', fontSize: '18px' }}>Subtotal</span>
                            <span style={{ fontWeight: '800', fontSize: '22px', color: 'var(--text-color)' }}>₹{labReportsCost.toLocaleString()}</span>
                        </div>
                    </div>
                )}
            </div>
        </div>
    </div>
  );
}
