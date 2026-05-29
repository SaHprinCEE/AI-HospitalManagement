import React, { useState, useEffect } from 'react';

export default function AppointmentWizard() {
  const [step, setStep] = useState(1);
  const [doctors, setDoctors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selections
  const [selectedDept, setSelectedDept] = useState('');
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookedSlots, setBookedSlots] = useState([]);
  
  // Form details
  const [formData, setFormData] = useState({
    patientName: '',
    patientAge: '',
    patientPhone: '',
    bloodGroup: '',
    reason: '',
    allergies: ''
  });
  
  const [appointmentId, setAppointmentId] = useState(null);

  // Generate next 7 days
  const next7Days = Array.from({length: 7}, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return d;
  });

  const morningSlots = ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "11:30 AM"];
  const afternoonSlots = ["12:00 PM", "12:30 PM", "01:00 PM", "01:30 PM", "02:00 PM", "02:30 PM", "03:00 PM", "03:30 PM"];

  useEffect(() => {
    fetch('http://localhost:8080/api/appointments/doctors', {
      headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
    })
    .then(res => res.json())
    .then(data => {
      setDoctors(data);
      // Group by department
      const depts = {};
      data.forEach(d => {
        depts[d.specialization] = (depts[d.specialization] || 0) + 1;
      });
      setDepartments(Object.entries(depts).map(([name, count]) => ({name, count})));
      setLoading(false);
    })
    .catch(err => console.error(err));
  }, []);

  useEffect(() => {
    if (selectedDoctor && selectedDate) {
      const dateStr = selectedDate.toISOString().split('T')[0];
      fetch(`http://localhost:8080/api/appointments/booked-slots?doctorId=${selectedDoctor.id}&date=${dateStr}`, {
        headers: { 'Authorization': 'Bearer ' + localStorage.getItem('token') }
      })
      .then(res => res.json())
      .then(data => setBookedSlots(data))
      .catch(err => console.error(err));
    }
  }, [selectedDoctor, selectedDate]);

  const handleNext = () => setStep(s => s + 1);
  const handleBack = () => setStep(s => s - 1);

  const submitAppointment = async () => {
    const payload = {
      doctorId: selectedDoctor.id,
      patientId: localStorage.getItem('userId'), // assuming it's stored, otherwise backend handles it or we pass it
      timeSlot: selectedSlot,
      appointmentDate: selectedDate.toISOString().split('T')[0],
      ...formData
    };

    try {
      const res = await fetch('http://localhost:8080/api/appointments/book', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token') 
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok) {
        setAppointmentId(data.appointmentId);
        setStep(5); // Success
      } else {
        alert(data.error || 'Failed to book appointment');
      }
    } catch (err) {
      alert('Error booking appointment');
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div className="glass-panel" style={{flex: 1, padding: '30px', overflowY: 'auto', borderRadius: '24px'}}>
      
      {/* Progress Header */}
      {step < 5 && (
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px', paddingBottom: '20px', borderBottom: '1px solid var(--border-color)'}}>
          <div style={{display: 'flex', gap: '15px', flex: 1, justifyContent: 'center'}}>
            {['Department', 'Doctor', 'Date & Slot', 'Confirm'].map((lbl, i) => (
              <div key={lbl} style={{display: 'flex', alignItems: 'center', gap: '10px', opacity: step >= i + 1 ? 1 : 0.4}}>
                <div style={{width: '30px', height: '30px', borderRadius: '50%', background: step > i + 1 ? '#10b981' : step === i + 1 ? 'var(--primary-color)' : 'var(--surface-bg)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold'}}>
                  {step > i + 1 ? '✓' : i + 1}
                </div>
                <span style={{fontWeight: step === i + 1 ? 'bold' : 'normal'}}>{lbl}</span>
                {i < 3 && <div style={{width: '40px', height: '2px', background: 'var(--border-color)', margin: '0 10px'}}></div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 1: Department */}
      {step === 1 && (
        <div>
          <h2>Select department</h2>
          <p style={{opacity: 0.8, marginBottom: '20px'}}>Choose the medical department you need help with</p>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '20px'}}>
            {departments.map(d => (
              <div 
                key={d.name} 
                onClick={() => {
                  setSelectedDept(d.name);
                  setSelectedDoctor(null);
                  setSelectedDate('');
                  setSelectedSlot('');
                }}
                style={{
                  padding: '20px', 
                  borderRadius: '16px', 
                  border: `2px solid ${selectedDept === d.name ? '#10b981' : 'var(--border-color)'}`,
                  background: selectedDept === d.name ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface-bg)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{fontSize: '30px', marginBottom: '10px'}}>🏥</div>
                <h3 style={{margin: '0 0 5px 0'}}>{d.name}</h3>
                <p style={{margin: 0, opacity: 0.7, fontSize: '14px'}}>{d.count} doctors available</p>
              </div>
            ))}
          </div>
          <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: '30px'}}>
            <button className="submit-btn" disabled={!selectedDept} onClick={handleNext} style={{opacity: !selectedDept ? 0.5 : 1, width: '120px'}}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 2: Doctor */}
      {step === 2 && (
        <div>
          <h2>Choose your doctor</h2>
          <p style={{opacity: 0.8, marginBottom: '20px'}}>Doctors in {selectedDept}</p>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '20px'}}>
            {doctors.filter(d => d.specialization === selectedDept).map(d => (
              <div 
                key={d.id} 
                onClick={() => {
                  setSelectedDoctor(d);
                  setSelectedDate('');
                  setSelectedSlot('');
                }}
                style={{
                  padding: '20px', 
                  borderRadius: '16px', 
                  border: `2px solid ${selectedDoctor?.id === d.id ? '#10b981' : 'var(--border-color)'}`,
                  background: selectedDoctor?.id === d.id ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface-bg)',
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                <div style={{display: 'flex', alignItems: 'center', gap: '15px'}}>
                  <div style={{width: '50px', height: '50px', borderRadius: '50%', background: '#bbf7d0', color: '#166534', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '20px'}}>
                    {d.name.split(' ').map(n => n[0]).join('').replace('D', '')}
                  </div>
                  <div>
                    <h3 style={{margin: '0 0 5px 0'}}>{d.name}</h3>
                    <p style={{margin: 0, opacity: 0.7, fontSize: '14px'}}>{d.specialization} • {d.experience} yrs exp</p>
                  </div>
                </div>
                <div style={{display: 'flex', gap: '10px', marginTop: '15px'}}>
                  <span style={{background: 'var(--bg-color)', padding: '4px 10px', borderRadius: '20px', fontSize: '12px'}}>⭐ {d.rating.toFixed(1)}</span>
                  <span style={{background: '#dcfce7', color: '#166534', padding: '4px 10px', borderRadius: '20px', fontSize: '12px'}}>₹{d.fee}</span>
                  <span style={{background: 'var(--bg-color)', padding: '4px 10px', borderRadius: '20px', fontSize: '12px'}}>{d.availableDays}</span>
                </div>
              </div>
            ))}
          </div>
          <div style={{display: 'flex', justifyContent: 'space-between', marginTop: '30px'}}>
            <button className="submit-btn" onClick={handleBack} style={{background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-color)', width: '120px'}}>← Back</button>
            <button className="submit-btn" disabled={!selectedDoctor} onClick={handleNext} style={{opacity: !selectedDoctor ? 0.5 : 1, width: '120px'}}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 3: Date & Slot */}
      {step === 3 && (
        <div>
          <h2>Pick date & time</h2>
          <p style={{opacity: 0.8, marginBottom: '20px'}}>Select an available slot for your appointment with {selectedDoctor?.name}</p>
          
          <div style={{display: 'flex', gap: '15px', overflowX: 'auto', paddingBottom: '10px', marginBottom: '20px'}}>
            {next7Days.map(date => {
              const isSelected = selectedDate && date.toDateString() === selectedDate.toDateString();
              const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
              const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
              return (
                <div 
                  key={date}
                  onClick={() => {setSelectedDate(date); setSelectedSlot('');}}
                  style={{
                    minWidth: '80px',
                    padding: '15px 10px',
                    borderRadius: '16px',
                    border: `1px solid ${isSelected ? '#10b981' : 'var(--border-color)'}`,
                    background: isSelected ? 'rgba(16, 185, 129, 0.1)' : 'var(--surface-bg)',
                    textAlign: 'center',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  <div style={{fontSize: '14px', opacity: 0.8}}>{dayNames[date.getDay()]}</div>
                  <div style={{fontWeight: 'bold', fontSize: '18px'}}>{date.getDate()} {months[date.getMonth()]}</div>
                </div>
              );
            })}
          </div>

          {selectedDate && (
            <>
              <h4 style={{marginBottom: '10px'}}>Morning slots</h4>
              <div style={{display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px'}}>
                {morningSlots.map(slot => {
                  const isBooked = bookedSlots.includes(slot);
                  const isSelected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      disabled={isBooked}
                      onClick={() => setSelectedSlot(slot)}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '20px',
                        border: `1px solid ${isSelected ? '#10b981' : 'var(--border-color)'}`,
                        background: isSelected ? '#10b981' : isBooked ? 'var(--bg-color)' : 'var(--surface-bg)',
                        color: isSelected ? 'white' : isBooked ? 'gray' : 'var(--text-color)',
                        textDecoration: isBooked ? 'line-through' : 'none',
                        cursor: isBooked ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>

              <h4 style={{marginBottom: '10px'}}>Afternoon slots</h4>
              <div style={{display: 'flex', flexWrap: 'wrap', gap: '10px'}}>
                {afternoonSlots.map(slot => {
                  const isBooked = bookedSlots.includes(slot);
                  const isSelected = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      disabled={isBooked}
                      onClick={() => setSelectedSlot(slot)}
                      style={{
                        padding: '10px 20px',
                        borderRadius: '20px',
                        border: `1px solid ${isSelected ? '#10b981' : 'var(--border-color)'}`,
                        background: isSelected ? '#10b981' : isBooked ? 'var(--bg-color)' : 'var(--surface-bg)',
                        color: isSelected ? 'white' : isBooked ? 'gray' : 'var(--text-color)',
                        textDecoration: isBooked ? 'line-through' : 'none',
                        cursor: isBooked ? 'not-allowed' : 'pointer'
                      }}
                    >
                      {slot}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          <div style={{display: 'flex', justifyContent: 'space-between', marginTop: '40px'}}>
            <button className="submit-btn" onClick={handleBack} style={{background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-color)', width: '120px'}}>← Back</button>
            <button className="submit-btn" disabled={!selectedDate || !selectedSlot} onClick={handleNext} style={{opacity: !selectedDate || !selectedSlot ? 0.5 : 1, width: '120px'}}>Next →</button>
          </div>
        </div>
      )}

      {/* Step 4: Confirm */}
      {step === 4 && (
        <div>
          <h2>Confirm appointment</h2>
          <p style={{opacity: 0.8, marginBottom: '20px'}}>Review details and fill in your information</p>
          
          <div style={{background: 'var(--surface-bg)', padding: '20px', borderRadius: '16px', marginBottom: '30px'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', paddingBottom: '10px', borderBottom: '1px solid var(--border-color)'}}>
              <span style={{opacity: 0.8}}>Department</span>
              <strong>{selectedDept}</strong>
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-color)'}}>
              <span style={{opacity: 0.8}}>Doctor</span>
              <strong>{selectedDoctor?.name}</strong>
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-color)'}}>
              <span style={{opacity: 0.8}}>Date</span>
              <strong>{selectedDate?.toDateString()}</strong>
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border-color)'}}>
              <span style={{opacity: 0.8}}>Time slot</span>
              <strong>{selectedSlot}</strong>
            </div>
            <div style={{display: 'flex', justifyContent: 'space-between', paddingTop: '10px'}}>
              <span style={{opacity: 0.8}}>Consultation fee</span>
              <strong style={{color: '#10b981'}}>₹{selectedDoctor?.fee}</strong>
            </div>
          </div>

          <div className="responsive-grid-2col">
            <div>
              <label style={{display:'block', marginBottom:'5px', fontSize:'14px'}}>Full name *</label>
              <input type="text" placeholder="Your full name" value={formData.patientName} onChange={e => setFormData({...formData, patientName: e.target.value})} style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-color)'}} />
            </div>
            <div>
              <label style={{display:'block', marginBottom:'5px', fontSize:'14px'}}>Age *</label>
              <input type="number" placeholder="Your age" value={formData.patientAge} onChange={e => setFormData({...formData, patientAge: e.target.value})} style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-color)'}} />
            </div>
            <div>
              <label style={{display:'block', marginBottom:'5px', fontSize:'14px'}}>Phone number *</label>
              <input type="text" placeholder="+91 XXXXX XXXXX" value={formData.patientPhone} onChange={e => setFormData({...formData, patientPhone: e.target.value})} style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-color)'}} />
            </div>
            <div>
              <label style={{display:'block', marginBottom:'5px', fontSize:'14px'}}>Blood group *</label>
              <select value={formData.bloodGroup} onChange={e => setFormData({...formData, bloodGroup: e.target.value})} style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-color)'}}>
                <option value="">Select</option>
                <option value="A+">A+</option><option value="A-">A-</option>
                <option value="B+">B+</option><option value="B-">B-</option>
                <option value="O+">O+</option><option value="O-">O-</option>
                <option value="AB+">AB+</option><option value="AB-">AB-</option>
              </select>
            </div>
          </div>

          <div style={{marginBottom: '20px'}}>
            <label style={{display:'block', marginBottom:'5px', fontSize:'14px'}}>Reason for visit / symptoms *</label>
            <textarea placeholder="Describe your symptoms briefly..." rows="3" value={formData.reason} onChange={e => setFormData({...formData, reason: e.target.value})} style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-color)'}}></textarea>
          </div>
          
          <div style={{marginBottom: '20px'}}>
            <label style={{display:'block', marginBottom:'5px', fontSize:'14px'}}>Any known allergies or medical conditions?</label>
            <input type="text" placeholder="e.g. Penicillin allergy, Diabetes (optional)" value={formData.allergies} onChange={e => setFormData({...formData, allergies: e.target.value})} style={{width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-color)', color: 'var(--text-color)'}} />
          </div>

          <div style={{background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', color: '#10b981', padding: '15px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '10px'}}>
            <span>ℹ️</span> Please arrive 10 minutes before your slot. Carry a valid ID and any previous medical reports.
          </div>

          <div style={{display: 'flex', justifyContent: 'flex-end', marginTop: '30px', gap: '15px'}}>
            <button className="submit-btn" onClick={handleBack} style={{background: 'transparent', border: '1px solid var(--border-color)', color: 'var(--text-color)', width: '120px'}}>← Back</button>
            <button 
              className="submit-btn" 
              onClick={submitAppointment} 
              disabled={!formData.patientName || !formData.patientAge || !formData.patientPhone || !formData.bloodGroup || !formData.reason}
              style={{opacity: (!formData.patientName || !formData.patientAge || !formData.patientPhone || !formData.bloodGroup || !formData.reason) ? 0.5 : 1, width: '200px'}}
            >
              📅 Confirm booking
            </button>
          </div>
        </div>
      )}

      {/* Step 5: Success */}
      {step === 5 && (
        <div style={{textAlign: 'center', padding: '40px 20px'}}>
          <div style={{fontSize: '80px', marginBottom: '20px', color: '#10b981'}}>✅</div>
          <h2>Booking Confirmed!</h2>
          <p style={{opacity: 0.8, marginBottom: '30px'}}>Your appointment has been successfully scheduled.</p>
          
          <div style={{display: 'inline-block', background: 'var(--surface-bg)', padding: '20px 40px', borderRadius: '16px', border: '1px dashed var(--border-color)', marginBottom: '40px'}}>
            <p style={{margin: 0, opacity: 0.7, fontSize: '14px'}}>Appointment ID</p>
            <h3 style={{margin: '5px 0 0 0', letterSpacing: '2px'}}>#APT-{appointmentId}</h3>
          </div>
          
          <br/>
          <button className="submit-btn" onClick={() => window.location.reload()}>Book Another Appointment</button>
        </div>
      )}

    </div>
  );
}
