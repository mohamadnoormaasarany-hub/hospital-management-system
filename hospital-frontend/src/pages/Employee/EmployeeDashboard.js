import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const EmployeeDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('appointments');
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [patients, setPatients] = useState([]); 
  const [insuranceCompanies, setInsuranceCompanies] = useState([]); 
  const [availableRooms, setAvailableRooms] = useState([]); 
  const [loading, setLoading] = useState(true);
  const employeeName = localStorage.getItem('full_name') || 'موظف الاستقبال';

  // حالة فورم تسكين مريض
  const [admissionData, setAdmissionData] = useState({ patient_name: '', room_id: '', bed_id: '' });
  const [allRooms, setAllRooms] = useState([]);

  const [newPatient, setNewPatient] = useState({
    first_name: '', father_name: '', last_name: '', email: '', phone: '', birth_date: '', gender: 'ذكر', password: '' 
  });

  const token = localStorage.getItem('token');
  const headers = { Authorization: 'Bearer ' + token };

  useEffect(() => {
    if (activeTab === 'appointments') {
      fetchPendingAppointments();
    } else if (activeTab === 'patient_insurance') {
      fetchPatientsAndInsurance();
    } else if (activeTab === 'admission') {
      fetchAdmissionData(); 
    }
  }, [activeTab]);

  const fetchPendingAppointments = async () => {
    setLoading(true);
    try {
      const res = await axios.get('http://127.0.0.1:8000/api/appointments/?status=pending', { headers });
      setPendingAppointments(res.data);
    } catch (err) { 
      console.error("خطأ في جلب المواعيد:", err); 
    } finally { 
      setLoading(false); 
    }
  };

  const fetchPatientsAndInsurance = async () => {
    setLoading(true);
    try {
      const [pRes, iRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/patients/', { headers }),
        axios.get('http://127.0.0.1:8000/api/insurance-companies/', { headers })
      ]);
      setPatients(Array.isArray(pRes.data) ? pRes.data : []);
      setInsuranceCompanies(Array.isArray(iRes.data) ? iRes.data : []);
    } catch (err) { 
      console.error("خطأ في جلب بيانات التأمين للموظف:", err); 
      alert("⚠️ فشل الاتصال بمخدم شركات التأمين، يرجى مراجعة الكونسول (F12).");
    } finally { 
      setLoading(false); 
    }
  };

  const fetchAdmissionData = async () => {
    setLoading(true);
    try {
      const [pRes, rRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/patients/', { headers }),
        axios.get('http://127.0.0.1:8000/api/rooms/', { headers })
      ]);
      setPatients(pRes.data);
      setAllRooms(rRes.data); 
      setAvailableRooms(rRes.data.filter(r => r.room_type === 'patient_room')); 
    } catch (err) { 
      console.error("خطأ في جلب بيانات التسكين:", err); 
    } finally { 
      setLoading(false); 
    }
  };

  // 🚀 تحصين الدالة وتطويرها لتفضح خطأ السيرفر فوراً بدلاً من الفشل الصامت
  const handleStatusChange = async (appointmentId, newStatus) => {
    try {
      const res = await axios.patch(`http://127.0.0.1:8000/api/appointments/${appointmentId}/`, 
        { status: newStatus }, { headers });
      
      console.log("🎯 استجابة السيرفر بعد التحديث الحركي:", res.data);
      alert(newStatus === 'confirmed' ? "تم تأكيد الموعد بنجاح وتحويله لطابور التمريض بالقسم ✅" : "تم رفض الموعد بنجاح ❌");
      fetchPendingAppointments(); 
    } catch (err) { 
      console.error("❌ تفاصيل خطأ تحديث الحالة بـ ARSN:", err.response?.data || err.message);
      
      // جدار حماية: قراءة رسالة الخطأ الصريحة القادمة من دالة validate بالسيرفر وعرضها بمربع منبثق
      const serverError = err.response?.data?.error || JSON.stringify(err.response?.data);
      alert(`⚠️ فشل تأكيد الموعد بالسيرفر! السبب:\n${serverError || "تحقق من تداخل أوقات العيادة"}`);
    }
  };

  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://127.0.0.1:8000/api/register/', { ...newPatient, role: 'patient' });
      alert(`تم تسجيل المريض ${newPatient.first_name} بنجاح! 🎉`);
      setNewPatient({ first_name: '', father_name: '', last_name: '', email: '', phone: '', birth_date: '', gender: 'ذكر', password: '' });
    } catch (err) { 
      alert("فشل التسجيل: تأكد من البيانات"); 
    }
  };

  const handleUpdatePatientInsurance = async (patientId, companyId) => {
    try {
      const targetInsuranceId = companyId ? parseInt(companyId) : null;
      await axios.patch(`http://127.0.0.1:8000/api/patients/${patientId}/`, 
        { insurance_company: targetInsuranceId }, 
        { headers }
      );
      alert("تم تحديث بيانات التأمين للمريض بنجاح! 🛡️");
      if (typeof fetchPatientsAndInsurance === 'function') {
        await fetchPatientsAndInsurance();
      }
    } catch (err) { 
      console.error("خطأ تحديث التأمين:", err.response?.data || err.message);
      alert("❌ فشل تحديث التأمين: تحقق من اتصال السيرفر أو الصلاحيات"); 
    }
  };  

  const handleAdmission = async (e) => {
    e.preventDefault();
    if (!admissionData.bed_id || !admissionData.patient_name) {
      alert("يرجى اختيار المريض والسرير المخصص له معاً");
      return;
    }
    try {
      await axios.patch(`http://127.0.0.1:8000/api/beds/${admissionData.bed_id}/`, {
        status: 'occupied',
        current_patient: admissionData.patient_name
      }, { headers });

      alert(`✅ تم تسكين المريض [${admissionData.patient_name}] على السرير بنجاح.`);
      setAdmissionData({ patient_name: '', room_id: '', bed_id: '' });
      fetchAdmissionData(); 
    } catch (err) {
      alert("❌ فشل في عملية التسكين، تأكد من اتصال السيرفر.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans text-right" dir="rtl">
      
      <header className="flex justify-between items-center bg-white p-6 rounded-[2rem] shadow-sm mb-10 border-r-8 border-emerald-500">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tighter">بوابة قسم الاستقبال</h1>
          <p className="text-slate-500 text-sm mt-1">إدارة الحجوزات، تسجيل المرضى، وتسكين الغرف</p>
        </div>
        <div className="text-left font-black text-emerald-600 text-lg">{employeeName}</div>
      </header>

      <div className="flex gap-4 mb-8 overflow-x-auto pb-2">
        <button onClick={() => setActiveTab('appointments')} className={`px-8 py-3 rounded-2xl font-black transition-all whitespace-nowrap ${activeTab === 'appointments' ? 'bg-emerald-500 text-white shadow-lg' : 'bg-white text-slate-400 hover:bg-slate-100'}`}>📅 المواعيد ({pendingAppointments.length})</button>
        <button onClick={() => setActiveTab('register')} className={`px-8 py-3 rounded-2xl font-black transition-all whitespace-nowrap ${activeTab === 'register' ? 'bg-emerald-500 text-white shadow-lg' : 'bg-white text-slate-400 hover:bg-slate-100'}`}>👤 تسجيل مريض</button>
        <button onClick={() => setActiveTab('admission')} className={`px-8 py-3 rounded-2xl font-black transition-all whitespace-nowrap ${activeTab === 'admission' ? 'bg-red-600 text-white shadow-lg' : 'bg-white text-slate-400 hover:bg-slate-100'}`}>🏥 تسكين وغرف المشفى</button>
        <button onClick={() => setActiveTab('patient_insurance')} className={`px-8 py-3 rounded-2xl font-black transition-all whitespace-nowrap ${activeTab === 'patient_insurance' ? 'bg-blue-600 text-white shadow-lg' : 'bg-white text-slate-400 hover:bg-slate-100'}`}>🛡️ تأمين المرضى</button>
        <button onClick={() => setActiveTab('facilities')} className={`px-8 py-3 rounded-2xl font-black transition-all whitespace-nowrap ${activeTab === 'facilities' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white text-slate-400 hover:bg-slate-100'}`}>🏢 إدارة المرافق</button>
      </div>

      {activeTab === 'appointments' && (
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 animate-in fade-in duration-500">
          <h2 className="text-xl font-bold mb-8 text-slate-700 flex items-center gap-2"><span className="w-2 h-8 bg-emerald-500 rounded-full"></span>طلبات الحجز الجديدة (Pending)</h2>
          {loading ? <p className="text-center py-10 text-slate-400 font-bold">جاري التحميل...</p> : pendingAppointments.length === 0 ? <p className="text-center py-10 text-slate-400 font-bold">لا توجد مواعيد ✅</p> : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {pendingAppointments.map((app) => (
                <div key={app.id} className="bg-slate-50 p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex justify-between items-start mb-4">
                    <div><p className="font-black text-slate-800 text-lg">{app.patient_name || `مريض رقم #${app.patient}`}</p><p className="text-xs text-slate-400">{app.appointment_date} | {app.appointment_time}</p></div>
                    <span className="bg-amber-100 text-amber-600 px-3 py-1 rounded-lg text-[10px] font-bold">قيد المراجعة</span>
                  </div>
                  <div className="bg-white p-3 rounded-xl mb-4 border border-slate-50"><p className="text-[10px] text-slate-400 font-bold mb-1">الطبيب المطلوب:</p><p className="text-sm font-black text-emerald-700">د. {app.doctor_name}</p></div>
                  <div className="grid grid-cols-2 gap-3">
                    <button onClick={() => handleStatusChange(app.id, 'confirmed')} className="bg-emerald-500 text-white py-3 rounded-2xl font-bold text-xs hover:bg-emerald-600 transition-all">تأكيد ✅</button>
                    <button onClick={() => handleStatusChange(app.id, 'cancelled')} className="bg-white border border-red-200 text-red-500 py-3 rounded-2xl font-bold text-xs hover:bg-red-50 transition-all">رفض ❌</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'admission' && (
        <div className="space-y-12 animate-in slide-in-from-bottom duration-500">
          <div className="max-w-2xl mx-auto bg-white p-10 rounded-[2.5rem] shadow-xl border border-slate-100">
            <h2 className="text-2xl font-black mb-8 text-slate-800 text-center flex items-center justify-center gap-3">
              <span className="text-3xl">📝</span> تخصيص سرير مبيت لمريض
            </h2>
            
            <form onSubmit={handleAdmission} className="space-y-6">
              <div>
                <label className="block text-sm font-black text-slate-500 mb-3 mr-2">1. اختر المريض من السجل:</label>
                <select 
                  className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-red-500 font-bold text-sm"
                  value={admissionData.patient_name}
                  onChange={(e) => setAdmissionData({...admissionData, patient_name: e.target.value})}
                  required
                >
                  <option value="">-- ابحث عن مريض غير مسكّن --</option>
                  {patients
                    .filter(p => !allRooms.some(r => r.beds && r.beds.some(b => b.current_patient === `${p.first_name} ${p.last_name}`)))
                    .map(p => (
                      <option key={p.id} value={`${p.first_name} ${p.last_name}`}>
                        {p.first_name} {p.last_name}
                      </option>
                    ))
                  }
                </select>
              </div>

              <div>
                <label className="block text-sm font-black text-slate-500 mb-3 mr-2">2. اختر غرفة الإقامة المطلوبة:</label>
                <select 
                  className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-slate-100 outline-none focus:border-red-500 font-bold text-sm"
                  value={admissionData.room_id}
                  onChange={(e) => setAdmissionData({...admissionData, room_id: e.target.value, bed_id: ''})}
                  required
                >
                  <option value="">-- اختر غرفة المستشفى --</option>
                  {availableRooms.map(r => (
                    <option key={r.id} value={r.id}>🚪 غرفة مبيت {r.room_number} - ({r.dep_name || r.department_name})</option>
                  ))}
                </select>
              </div>

              {admissionData.room_id && (
                <div className="animate-in slide-in-from-top duration-300">
                  <label className="block text-sm font-black text-indigo-600 mb-3 mr-2">3. اختر السرير الشاغر بداخل الغرفة:</label>
                  <select 
                    className="w-full p-4 bg-indigo-50/50 border-2 border-indigo-200 rounded-2xl outline-none focus:border-indigo-600 font-black text-indigo-900 text-sm"
                    value={admissionData.bed_id}
                    onChange={(e) => setAdmissionData({...admissionData, bed_id: e.target.value})}
                    required
                  >
                    <option value="">-- الأسرة المتاحة حالياً --</option>
                    {allRooms.find(r => r.id === parseInt(admissionData.room_id))?.beds?.filter(b => b.status === 'available').map(b => (
                      <option key={b.id} value={b.id}>🛏️ سرير كود ({b.bed_code})</option>
                    ))}
                  </select>
                  {allRooms.find(r => r.id === parseInt(admissionData.room_id))?.beds?.filter(b => b.status === 'available').length === 0 && (
                    <p className="text-red-500 text-xs mt-2 font-bold mr-2">⚠️ نعتذر، جميع أسرة هذه الغرفة ممتلئة بالمرضى حالياً.</p>
                  )}
                </div>
              )}

              <button type="submit" className="w-full bg-red-600 text-white py-5 rounded-[2rem] font-black text-xl shadow-xl shadow-red-100 hover:bg-red-700 transition-all mt-4">
                تأكيد تسكين المريض على السرير المختار ✅
              </button>
            </form>
          </div>

          {/* خريطة المراقبة اللحظية المحدثة والمفصولة لنوعين بصريين كاملين أمام اللجنة */}
          <div className="space-y-10 bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100">
            <div>
              <h3 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2 border-r-8 border-rose-500 pr-4">
                🎬 صالات العمليات الجراحية والجدولة اللحظية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-right">
                {allRooms.filter(r => r.room_type === 'operation').map(room => (
                  <div key={room.id} className={`p-6 rounded-[2rem] border-2 bg-white transition-all duration-300 shadow-sm ${
                    room.status === 'occupied' ? 'border-rose-300 bg-rose-50/20' : 'border-slate-100'
                  }`}>
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-xl font-black text-slate-800">صالة الجراحة #{room.room_number}</h4>
                      <span className="text-[10px] bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-bold">{room.dep_name || room.department_name}</span>
                    </div>
                    <div className="mt-4">
                      <span className={`px-4 py-1.5 rounded-xl text-xs font-black inline-block ${
                        room.status === 'occupied' ? 'bg-rose-600 text-white animate-pulse' : 'bg-emerald-600 text-white'
                      }`}>
                        {room.status === 'occupied' ? '🔴 محجوزة (داخل العملية حالياً)' : '🟢 صالة شاغرة مستعدة'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8 border-t border-slate-100">
              <h3 className="text-2xl font-black text-slate-800 mb-6 flex items-center gap-2 border-r-8 border-emerald-500 pr-4">
                🛏️ أجنحة وغرف إقامة وتسكين المرضى الداخليين
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 text-right">
                {allRooms.filter(r => r.room_type === 'patient_room').map(room => (
                  <div key={room.id} className="p-6 rounded-[2.5rem] bg-white border-2 border-slate-100 shadow-sm hover:shadow-md transition-all duration-300">
                    <div className="flex justify-between items-center mb-2">
                      <h4 className="text-2xl font-black text-slate-800">🚪 غرفة مبيت {room.room_number}</h4>
                      <span className="text-xs bg-slate-100 text-slate-600 px-3 py-1 rounded-full font-bold">{room.dep_name || room.department_name}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 font-bold mb-4 uppercase tracking-wider">لوحة الأسرة الداخلية:</p>
                    
                    <div className="grid grid-cols-2 gap-3 mt-2">
                      {room.beds && room.beds.map(bed => (
                        <div key={bed.id} className={`p-4 rounded-2xl border text-center transition-all duration-300
                          ${bed.status === 'occupied' ? 'bg-rose-50 border-rose-200 text-rose-700 shadow-sm' : 
                            bed.status === 'cleaning' ? 'bg-amber-50 border-amber-200 text-amber-700' : 
                            'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                          
                          <p className="font-black text-sm flex items-center justify-center gap-1">🛏️ سرير {bed.bed_code}</p>
                          <p className="text-[9px] font-bold mt-1">
                            {bed.status === 'occupied' ? '🔒 مشغول' : bed.status === 'cleaning' ? '🧹 تنظيف' : '🔓 متاح'}
                          </p>
                          
                          {bed.status === 'occupied' && (
                            <p className="text-[9px] font-black mt-2 text-slate-700 bg-white/80 py-1 px-2 rounded-lg truncate border border-rose-100">
                              {bed.current_patient}
                            </p>
                          )}
                        </div>
                      ))}
                      {(!room.beds || room.beds.length === 0) && (
                        <p className="text-[10px] text-slate-400 col-span-2 italic text-center py-4 bg-slate-50 rounded-2xl">لا توجد أسرة مضافة.</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {activeTab === 'patient_insurance' && (
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100 animate-in slide-in-from-bottom duration-500">
          <h2 className="text-2xl font-black mb-8 text-slate-800 flex items-center gap-2"><span className="w-2 h-8 bg-blue-600 rounded-full"></span>تحديث بيانات التأمين للمرضى</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
             {patients.map(p => (
               <div key={p.id} className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100">
                  <p className="font-black text-slate-800">{p.first_name} {p.last_name}</p>
                  <p className="text-xs text-slate-400 mb-4">{p.email}</p>
                  <div className="space-y-2">
                    <label className="text-xs font-black text-slate-400 mr-2">اختر شركة التأمين:</label>
                    <select 
                      className="w-full p-4 bg-slate-50 rounded-2xl outline-none border font-bold text-center cursor-pointer"
                      value={p.insurance_company || ""} 
                      onChange={(e) => handleUpdatePatientInsurance(p.id, e.target.value)}
                    >
                      <option value="">-- بدون تأمين (نقدي) --</option>
                      {Array.isArray(insuranceCompanies) && insuranceCompanies.map(ins => (
                        <option key={ins.id} value={ins.id}>
                          {ins.company_name} (تغطية {ins.coverage_percentage}%)
                        </option>
                      ))}
                    </select>
                  </div>
               </div>
             ))}
          </div>
        </div>
      )}

      {activeTab === 'facilities' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 animate-in slide-in-from-bottom duration-700">
           <div onClick={() => navigate('/admin/departments')} className="bg-white p-10 rounded-[3rem] shadow-sm border-r-8 border-indigo-500 cursor-pointer hover:shadow-lg transition-all group">
              <h3 className="text-2xl font-black text-slate-800 mb-2 group-hover:text-indigo-600 transition-colors">الأقسام الطبية</h3>
              <p className="text-sm text-slate-400 font-bold italic">إدارة وتوزيع التخصصات.</p>
           </div>
           
           <div onClick={() => navigate('/admin/add-insurance')} className="bg-white p-10 rounded-[3rem] shadow-sm border-r-8 border-emerald-500/10 cursor-pointer hover:shadow-lg transition-all group">
              <h3 className="text-2xl font-black text-slate-800 mb-2 group-hover:text-emerald-600 transition-colors">شركات التأمين</h3>
              <p className="text-sm text-slate-400 font-bold italic">إدارة عقود التغطية الطبية.</p>
           </div>
        </div>
      )}

      {activeTab === 'register' && (
        <div className="bg-white p-10 rounded-[2.5rem] shadow-xl border border-slate-100 animate-in fade-in duration-500">
          <h2 className="text-2xl font-black mb-8 text-slate-800 text-center">فتح ملف مريض جديد</h2>
          <form onSubmit={handleRegisterPatient} className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">الاسم الأول</label><input required type="text" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.first_name} onChange={e => setNewPatient({...newPatient, first_name: e.target.value})} placeholder="محمد" /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">اسم الأب</label><input required type="text" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.father_name} onChange={e => setNewPatient({...newPatient, father_name: e.target.value})} placeholder="سعيد" /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">الكنية</label><input required type="text" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.last_name} onChange={e => setNewPatient({...newPatient, last_name: e.target.value})} placeholder="الناصر" /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">البريد الإلكتروني</label><input required type="email" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.email} onChange={e => setNewPatient({...newPatient, email: e.target.value})} placeholder="example@mail.com" /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">كلمة المرور</label><input required type="password" className="w-full p-4 bg-slate-50 rounded-2xl border-2 border-emerald-50 outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.password} onChange={e => setNewPatient({...newPatient, password: e.target.value})} placeholder="********" /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">رقم الهاتف</label><input required type="tel" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.phone} onChange={e => setNewPatient({...newPatient, phone: e.target.value})} placeholder="09xxxxxxxx" /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">تاريخ الميلاد</label><input required type="date" className="w-full p-4 bg-slate-50 rounded-2xl outline-none focus:ring-2 focus:ring-emerald-500 font-bold" value={newPatient.birth_date} onChange={e => setNewPatient({...newPatient, birth_date: e.target.value})} /></div>
            <div className="space-y-1"><label className="text-xs font-bold text-slate-400 mr-2">الجنس</label><select className="w-full p-4 bg-slate-50 rounded-2xl outline-none font-bold cursor-pointer" value={newPatient.gender} onChange={e => setNewPatient({...newPatient, gender: e.target.value})}><option value="ذكر">ذكر</option><option value="أنثى">أنثى</option></select></div>
            <div className="md:col-span-3 mt-4"><button type="submit" className="w-full bg-emerald-600 text-white py-5 rounded-3xl font-black text-xl shadow-xl transition-all hover:bg-emerald-700">إضافة المريض للقاعدة ✅</button></div>
          </form>
        </div>
      )}
    </div>
  );
};

export default EmployeeDashboard;