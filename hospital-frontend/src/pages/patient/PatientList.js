import React, { useState, useEffect } from 'react';
import axios from 'axios';

const PatientList = () => {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPatients = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await axios.get('http://127.0.0.1:8000/api/patients/', {
          headers: { 
            // استخدام Bearer للتوافق مع JWT
            Authorization: `Bearer ${token}` 
          }
        });
        setPatients(response.data);
      } catch (error) {
        console.error("خطأ في جلب بيانات المرضى:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPatients();
  }, []);

  return (
    <div className="p-8 bg-slate-50 min-h-screen text-right font-sans" dir="rtl">
      {/* رأس الصفحة */}
      <div className="flex justify-between items-center mb-10">
        <div>
          <h2 className="text-3xl font-black text-blue-900 border-r-8 border-blue-600 pr-4">إدارة سجلات المرضى</h2>
          <p className="text-slate-500 font-bold mt-1 mr-4">عرض وتدقيق الملفات الطبية للمرضى المسجلين</p>
        </div>
        <div className="bg-white px-8 py-3 rounded-3xl shadow-sm border border-blue-50">
          <span className="text-slate-400 font-bold ml-2">إجمالي المرضى:</span>
          <span className="text-2xl font-black text-blue-600">{patients.length}</span>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-20 font-bold text-slate-400 animate-pulse text-xl">جاري تحميل البيانات...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {patients.map((patient) => (
            <div key={patient.id} className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-50 hover:scale-[1.03] transition-transform duration-300 relative overflow-hidden">
              
              {/* شريط زينة جانبي ملون حسب الجنس */}
              <div className={`absolute top-0 right-0 w-3 h-full ${patient.gender === 'ذكر' ? 'bg-blue-500' : 'bg-pink-500'}`}></div>

              {/* الهوية الشخصية */}
              <div className="flex flex-col items-center mb-6">
                <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center text-4xl shadow-inner mb-4">👤</div>
                <h3 className="text-xl font-black text-blue-900 text-center">
                  {patient.first_name} {patient.father_name} {patient.last_name}
                </h3>
                <p className="text-slate-400 font-bold text-sm mt-1">{patient.email}</p>
              </div>

              {/* البيانات الطبية الكاملة (الجديد) */}
              <div className="space-y-4">
                {/* تاريخ الميلاد */}
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-slate-400 text-xs font-black">تاريخ الميلاد</span>
                  <span className="text-blue-900 font-black text-sm">{patient.birth_date || 'غير مسجل'}</span>
                </div>

                {/* الجنس */}
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-slate-400 text-xs font-black">الجنس</span>
                  <span className={`px-4 py-1 rounded-xl text-[10px] font-black shadow-sm ${
                    patient.gender === 'ذكر' ? 'bg-blue-100 text-blue-600' : 'bg-pink-100 text-pink-600'
                  }`}>
                    {patient.gender || '—'}
                  </span>
                </div>

                {/* رقم الهاتف */}
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <span className="text-slate-400 text-xs font-black">رقم الهاتف</span>
                  <span className="text-blue-600 font-black text-sm">{patient.phone || '—'}</span>
                </div>
              </div>

              <button className="w-full mt-6 py-3 bg-blue-50 text-blue-600 font-black rounded-2xl hover:bg-blue-600 hover:text-white transition-all text-xs border border-blue-100">
                فتح السجل الطبي الكامل
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default PatientList;