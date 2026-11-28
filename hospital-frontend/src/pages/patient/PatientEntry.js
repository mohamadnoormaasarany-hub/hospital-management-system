import React, { useState } from 'react';
import axios from 'axios';

const PatientEntry = () => {
  const [patientData, setPatientData] = useState({ 
    user: 2, // ⚠️ ملاحظة مهمة جداً تحت بخصوص هاد الرقم
    full_name: '', 
    birth_date: '', 
    gender: '', 
    phone: '' 
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    try {
      await axios.post('http://127.0.0.1:8000/api/patients/', patientData, {
        headers: { 
            Authorization: 'Bearer ' + token, // 👈 هون التعديل السحري (Bearer)
            'Content-Type': 'application/json'
        }
      });
      alert('تمت إضافة المريض بنجاح! 🎉 شيك على قاعدة البيانات');
      
      // تفريغ الحقول بعد النجاح (حركة احترافية للـ UX)
      setPatientData({ user: 2, full_name: '', birth_date: '', gender: '', phone: '' });
      
    } catch (error) {
      console.error("تفاصيل الخطأ من ديانغو:", error.response?.data);
      alert('فشل في إضافة البيانات! افتح الـ Console (F12) لتعرف السبب');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-lg border border-gray-100">
        
        {/* عنوان الواجهة */}
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-blue-800 mb-2">إضافة مريض جديد</h2>
          <p className="text-gray-500 text-sm">الرجاء إدخال بيانات المريض بدقة في السجلات</p>
        </div>

        {/* فورم إدخال البيانات */}
        <form onSubmit={handleSubmit} className="w-full flex flex-col space-y-5">
          
          {/* حقل الاسم الكامل */}
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2 text-right">الاسم الكامل</label>
            <input 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
              type="text" 
              value={patientData.full_name}
              placeholder="أدخل اسم المريض الثلاثي" 
              required
              onChange={e => setPatientData({...patientData, full_name: e.target.value})} 
            />
          </div>

          {/* حقلين جنب بعض: تاريخ الميلاد والجنس */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2 text-right">تاريخ الميلاد</label>
              <input 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
                type="date" 
                value={patientData.birth_date}
                required
                onChange={e => setPatientData({...patientData, birth_date: e.target.value})} 
              />
            </div>
            
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2 text-right">الجنس</label>
              <select 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
                value={patientData.gender}
                required
                onChange={e => setPatientData({...patientData, gender: e.target.value})} 
              >
                <option value="">اختر الجنس...</option>
                <option value="ذكر">ذكر</option>
                <option value="أنثى">أنثى</option>
              </select>
            </div>
          </div>

          {/* حقل رقم الهاتف */}
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2 text-right">رقم الهاتف</label>
            <input 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
              type="tel" 
              value={patientData.phone}
              placeholder="09XX XXX XXX" 
              required
              onChange={e => setPatientData({...patientData, phone: e.target.value})} 
            />
          </div>
          
          {/* زر الحفظ */}
          <button 
            className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition duration-300 shadow-md text-lg mt-6"
            type="submit">
            حفظ بيانات المريض
          </button>
          
        </form>
      </div>
    </div>
  );
};

export default PatientEntry;
