import React, { useState } from 'react';
import axios from 'axios';

const DoctorEntry = () => {
  const [doctorData, setDoctorData] = useState({ 
    user: 3, // رقم مستخدم ثابت مؤقتاً للتجربة (تأكد إنو هاد الرقم لمستخدم موجود بالداتا بيز)
    full_name: '', 
    specialty: '', 
    department: '' // هون رح نحط رقم الـ ID تبع القسم اللي انضاف بالواجهة الماضية
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/doctors/', doctorData, {
        headers: { 
            Authorization: 'Token ' + token,
            'Content-Type': 'application/json'
        }
      });
      alert('تمت إضافة الطبيب للكادر بنجاح!');
    } catch (error) {
      console.error("تفاصيل الخطأ:", error.response?.data);
      alert('فشل في الإضافة! تأكد من إدخال رقم قسم (ID) ورقم مستخدم (User) صحيحين.');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4 font-sans">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-full max-w-lg border border-gray-100">
        
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold text-blue-800 mb-2">إضافة طبيب جديد</h2>
          <p className="text-gray-500 text-sm">إدخال بيانات الكادر الطبي وربطه بالأقسام</p>
        </div>

        <form onSubmit={handleSubmit} className="w-full flex flex-col space-y-5">
          
          <div>
            <label className="block text-gray-700 text-sm font-bold mb-2 text-right">الاسم الكامل للطبيب</label>
            <input 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
              type="text" 
              placeholder="مثال: د. أحمد السالم" 
              required
              onChange={e => setDoctorData({...doctorData, full_name: e.target.value})} 
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2 text-right">التخصص الدقيق</label>
              <input 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
                type="text" 
                placeholder="مثال: جراحة قلبية"
                required
                onChange={e => setDoctorData({...doctorData, specialty: e.target.value})} 
              />
            </div>
            
            <div>
              <label className="block text-gray-700 text-sm font-bold mb-2 text-right">رقم القسم (ID)</label>
              <input 
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-right bg-gray-50 transition"
                type="number" 
                placeholder="رقم القسم بالداتا بيز (مثال: 1)"
                required
                onChange={e => setDoctorData({...doctorData, department: e.target.value})} 
              />
            </div>
          </div>

          <button 
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition duration-300 shadow-md text-lg mt-6"
            type="submit">
            حفظ بيانات الطبيب
          </button>
          
        </form>
      </div>
    </div>
  );
};

export default DoctorEntry;