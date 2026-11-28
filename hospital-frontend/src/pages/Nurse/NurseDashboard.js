import React, { useState, useEffect } from 'react';
import axios from 'axios';

const NurseDashboard = () => {
  const [patientsInWaiting, setPatientsInWaiting] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [isFormUnlocked, setIsFormUnlocked] = useState(false); 
  const [loading, setLoading] = useState(true);
  const [vitals, setVitals] = useState({
    temperature: '',
    blood_pressure: '',
    heart_rate: '',
    weight: '',
    oxygen_level: '',
    blood_group: '' 
  });

  const ACTIVE_CLAIM_KEY = 'nurse_active_claim';
  const ACTIVE_VITALS_KEY = 'nurse_active_vitals'; 

  const saveActiveClaim = (appointment) => {
    localStorage.setItem(ACTIVE_CLAIM_KEY, JSON.stringify(appointment));
  };

  const clearActiveClaim = () => {
    localStorage.removeItem(ACTIVE_CLAIM_KEY);
    localStorage.removeItem(ACTIVE_VITALS_KEY); 
  };

  const getActiveClaim = () => {
    const raw = localStorage.getItem(ACTIVE_CLAIM_KEY);
    return raw ? JSON.parse(raw) : null;
  };

  const nurseName = localStorage.getItem('full_name') || 'الممرض المناوب';
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  // دالة لتحويل الوقت من نظام 24 إلى 12 ساعة
  const formatTime12Hour = (timeString) => {
    if (!timeString) return '';
    const [hourStr, minuteStr] = timeString.split(':');
    let hour = parseInt(hourStr, 10);
    const ampm = hour >= 12 ? 'م' : 'ص';
    hour = hour % 12;
    hour = hour ? hour : 12; 
    return `${hour}:${minuteStr} ${ampm}`;
  };

  // 1. عند تحميل الصفحة: مزامنة الحالة مع الـ LocalStorage والباك إند
  useEffect(() => {
    const initializeDashboard = async () => {
      let activeClaim = getActiveClaim();
      
      if (!activeClaim && token) {
        activeClaim = await fetchActiveClaimFromBackend();
      }

      if (activeClaim) {
        setSelectedPatient(activeClaim);
        setIsFormUnlocked(true);
        
        const savedVitals = localStorage.getItem(ACTIVE_VITALS_KEY);
        if (savedVitals) {
          setVitals(JSON.parse(savedVitals));
        }
      }
      fetchConfirmedAppointments();
    };

    initializeDashboard();
  }, []);

  // 2. تحديث مسودة البيانات محلياً عند الكتابة لضمان عدم ضياع النص
  useEffect(() => {
    if (isFormUnlocked && selectedPatient) {
      localStorage.setItem(ACTIVE_VITALS_KEY, JSON.stringify(vitals));
    }
  }, [vitals, isFormUnlocked, selectedPatient]);

  const fetchActiveClaimFromBackend = async () => {
    try {
      const res = await axios.get('http://127.0.0.1:8000/api/nurse/current-claim/', { headers });
      if (res.data && res.data.id) {
        saveActiveClaim(res.data); 
        return res.data;
      }
    } catch (err) {
      console.log("لا يوجد مريض مسحوب مسجل في الباك إند حالياً لهذا الممرض.");
    }
    return null;
  };

  const fetchConfirmedAppointments = async () => {
    try {
      setLoading(true);
      const res = await axios.get('http://127.0.0.1:8000/api/nurse/queue/', { headers });
      setPatientsInWaiting(res.data);
    } catch (err) {
      console.error("Error fetching department queue:", err);
      if (err.response?.data?.error) {
        alert(err.response.data.error);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleClaimPatient = async (appointment) => {
    try {
      const res = await axios.post(`http://127.0.0.1:8000/api/nurse/claim/${appointment.id}/`, {}, { headers });
      alert(res.data.message); 
      setIsFormUnlocked(true); 
      saveActiveClaim(appointment); 
    } catch (err) {
      alert(err.response?.data?.error || "عذراً، هذا المريض تم سحبه مسبقاً من قبل زميل آخر بالقسم! ⚠️");
      fetchConfirmedAppointments(); 
    }
  };

  const handleVitalChange = (field, value, min, max, maxLength) => {
    if (value === '') {
      setVitals(prev => ({ ...prev, [field]: '' }));
      return;
    }
    if (value.length > maxLength) return;
    const numValue = parseFloat(value);
    if (!isNaN(numValue)) {
      if (numValue <= max) {
        setVitals(prev => ({ ...prev, [field]: value }));
      } else {
        setVitals(prev => ({ ...prev, [field]: max.toString() }));
      }
    }
  };

  const handleSaveVitals = async (e) => {
    e.preventDefault();
    try {
        const res = await axios.post(`http://127.0.0.1:8000/api/nurse/submit-vitals/${selectedPatient.id}/`, vitals, { headers });
        alert(res.data.message || "تم حفظ البيانات بنجاح وإرسال المريض للعيادة التخصصية ✅");
        resetForm();
    } catch (err) {
        alert(err.response?.data?.error || "حدث خطأ أثناء حفظ العلامات الحيوية، يرجى التحقق من المدخلات.");
    }
  };

  const handleCancelClaim = async () => {
    // التأكد من أن الممرض يريد فعلاً إلغاء السحب
    const confirmCancel = window.confirm("هل أنت متأكد أنك تريد إلغاء سحب هذا المريض وإعادته لطابور الانتظار؟");
    if (!confirmCancel) return;

    try {
      // إرسال طلب للباك إند لتحرير المريض
      await axios.post(`http://127.0.0.1:8000/api/nurse/unclaim/${selectedPatient.id}/`, {}, { headers });
      
      // مسح البيانات محلياً وإعادة الواجهة لحالتها الطبيعية
      clearActiveClaim();
      setSelectedPatient(null);
      setIsFormUnlocked(false);
      setVitals({ temperature: '', blood_pressure: '', heart_rate: '', weight: '', oxygen_level: '', blood_group: '' });
      
      // تحديث الطابور لظهور المريض فيه من جديد
      fetchConfirmedAppointments();
      alert("تم إلغاء السحب بنجاح. المريض عاد لطابور القسم.");
    } catch (err) {
      alert("حدث خطأ أثناء محاولة إلغاء السحب. يرجى المحاولة مرة أخرى.");
    }
  };

  const resetForm = () => {
      clearActiveClaim(); 
      setSelectedPatient(null);
      setIsFormUnlocked(false); 
      setVitals({ temperature: '', blood_pressure: '', heart_rate: '', weight: '', oxygen_level: '', blood_group: '' });
      fetchConfirmedAppointments();
  };
  
  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans text-right" dir="rtl">
      
      <header className="flex justify-between items-center bg-white p-6 rounded-[2rem] shadow-sm mb-10 border-r-8 border-blue-500">
        <div>
          <h1 className="text-3xl font-black text-slate-800">قسم التمريض - الفحص الأولي للقسم</h1>
        </div>
        <div className="text-left font-black text-blue-600 bg-blue-50 px-4 py-2 rounded-2xl">👨‍⚕️ {nurseName}</div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* قائمة الانتظار الذكية */}
        <div className="lg:col-span-1 bg-white p-6 rounded-[2.5rem] shadow-lg border border-slate-100">
          <h2 className="text-lg font-bold mb-6 text-slate-700 flex items-center gap-2">
            <span className="w-2 h-6 bg-blue-500 rounded-full"></span>
            مرضى بانتظار الفحص بقسمك
          </h2>
          
          <div className="space-y-4">
            
            {/* 📌 كرت المريض الحالي التثبيتي المسترجع */}
            {selectedPatient && isFormUnlocked && (
              <div 
                onClick={() => setSelectedPatient(selectedPatient)}
                className="p-5 rounded-3xl cursor-pointer transition-all border-2 border-emerald-500 bg-emerald-50/70 shadow-md ring-4 ring-emerald-100">
                <div className="flex justify-between items-center mb-1">
                  <span className="bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-sm">📌 حالتك النشطة الحالية</span>
                </div>
                <p className="font-black text-slate-800">{selectedPatient.patient_name || `مريض رقم #${selectedPatient.patient}`}</p>
                <p className="text-[10px] text-emerald-600 font-bold mt-1"> 🩺 الطبيب الموجه: د. {selectedPatient.doctor_name || selectedPatient.doctor}</p>
                <p className="text-[9px] text-slate-400">📅 متابعة الفحص الفوري</p>
              </div>
            )}

            {selectedPatient && isFormUnlocked && patientsInWaiting.length > 0 && <hr className="border-slate-100 my-2" />}

            {loading ? <p className="text-center text-slate-400 py-4 italic">جاري جلب طابور القسم...</p> : 
             (patientsInWaiting.length === 0 && (!selectedPatient || !isFormUnlocked)) ? <p className="text-center text-slate-400 py-6 text-xs italic">لا يوجد مرضى بانتظار الفحص في قسمك حالياً.</p> :
             patientsInWaiting
               .filter(app => !isFormUnlocked || app.id !== selectedPatient?.id) 
               .map(app => (
               <div key={app.id} 
                 onClick={() => {
                   setSelectedPatient(app);
                   setIsFormUnlocked(false); 
                 }}
                 className={`p-5 rounded-3xl cursor-pointer transition-all border-2 ${selectedPatient?.id === app.id ? 'border-blue-500 bg-blue-50/60 shadow-md' : 'border-slate-50 bg-slate-50 hover:bg-slate-100'}`}>
                 
                 <p className="font-black text-slate-800">{app.patient_name || `مريض رقم #${app.patient}`}</p>
                 <p className="text-[10px] text-blue-500 font-bold mt-1"> 🩺 الطبيب الموجه: د. {app.doctor_name || app.doctor}</p>
                 {/* تطبيق دالة الوقت هنا */}
                 <p className="text-[9px] text-slate-400">📅 الموعد: {app.appointment_date} | {formatTime12Hour(app.appointment_time)}</p>
               </div>
             ))}
          </div>
        </div>

        {/* نموذج القياسات */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] shadow-lg border border-slate-100">
          {selectedPatient ? (
            <div>
              {!isFormUnlocked ? (
                <div className="flex flex-col items-center justify-center py-16 space-y-6 animate-in fade-in zoom-in-95">
                  <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center text-3xl shadow-inner">📋</div>
                  <div className="text-center space-y-2">
                    <h3 className="text-xl font-black text-slate-800">تأكيد حجز واستلام المريض: {selectedPatient.patient_name || `رقم #${selectedPatient.patient}`}</h3>
                    <p className="text-slate-400 text-xs">عند بدء الفحص، سيتم قفل المريض باسمك فوراً وسيختفي من لوحات زملائك بالقسم منعاً للتضارب.</p>
                  </div>
                  <button 
                    type="button"
                    onClick={() => handleClaimPatient(selectedPatient)}
                    className="bg-blue-600 text-white font-black px-8 py-4 rounded-2xl text-base hover:bg-blue-700 shadow-lg hover:shadow-blue-500/20 transition-all flex items-center gap-2"
                  >
                    🩺 ابدأ سحب المريض وقفل الحالة باسمي
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSaveVitals} className="animate-in fade-in duration-300">
                  <div className="flex justify-between items-center mb-8 border-b pb-4">
                    <h2 className="text-xl font-black text-emerald-600">تسجيل علامات المريض: {selectedPatient.patient_name || `رقم #${selectedPatient.patient}`}</h2>
                    <span className="bg-emerald-100 text-emerald-700 text-[10px] font-black px-3 py-1 rounded-full border border-emerald-200 shadow-sm">⏳ قيد الفحص باسمك</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500">زمرة الدم</label>
                      <select required className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold text-slate-700 border border-transparent focus:border-blue-500 transition-all"
                              value={vitals.blood_group} onChange={e => setVitals({...vitals, blood_group: e.target.value})}>
                        <option value="">-- اختر الزمرة --</option>
                        <option value="A+">A+</option><option value="A-">A-</option>
                        <option value="B+">B+</option><option value="B-">B-</option>
                        <option value="O+">O+</option><option value="O-">O-</option>
                        <option value="AB+">AB+</option><option value="AB-">AB-</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500">الحرارة (30-45°C)</label>
                      <input required type="number" step="0.1"
                             className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 outline-none font-bold" 
                             value={vitals.temperature} 
                             onChange={e => handleVitalChange('temperature', e.target.value, 30, 45, 4)} />
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500">ضغط الدم (نصي)</label>
                      <input required type="text" className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 outline-none font-bold" 
                             value={vitals.blood_pressure} onChange={e => setVitals({...vitals, blood_pressure: e.target.value})} placeholder="120/80" />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500">النبض (30-250 BPM)</label>
                      <input required type="number"
                             className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 outline-none font-bold" 
                             value={vitals.heart_rate} 
                             onChange={e => handleVitalChange('heart_rate', e.target.value, 30, 250, 3)} />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500">الأكسجين (0-100%)</label>
                      <input required type="number"
                             className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 outline-none font-bold" 
                             value={vitals.oxygen_level} 
                             onChange={e => handleVitalChange('oxygen_level', e.target.value, 0, 100, 3)} />
                    </div>

                    <div className="space-y-2">
                      <label className="text-xs font-black text-slate-500">الوزن (1-500 KG)</label>
                      <input required type="number"
                             className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-transparent focus:border-blue-500 outline-none font-bold" 
                             value={vitals.weight} 
                             onChange={e => handleVitalChange('weight', e.target.value, 1, 500, 3)} />
                    </div>
                  </div>

                  {/* إضافة زر إلغاء السحب بجانب زر التثبيت */}
                  <div className="flex gap-4 mt-10">
                    <button type="submit" className="w-full bg-emerald-600 text-white py-5 rounded-[1.5rem] font-black text-xl hover:bg-emerald-700 shadow-xl hover:shadow-emerald-500/20 transition-all">
                      تثبيت القياسات وإرسال المريض للعيادة التخصصية 
                    </button>
                    
                    <button type="button" onClick={handleCancelClaim} className="w-1/3 bg-red-50 text-red-600 border border-red-200 py-5 rounded-[1.5rem] font-black text-lg hover:bg-red-100 transition-all">
                      ❌ إلغاء السحب
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-32 text-slate-300 font-bold space-y-2">
              <span className="text-5xl">🩺</span>
              <span>يرجى اختيار مريض من طابور القسم المفرز للبدء</span>
            </div>
          )}
        </div>

      </div>
    </div>
  );
};

export default NurseDashboard;