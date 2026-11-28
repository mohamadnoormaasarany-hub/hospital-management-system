import React, { useState } from 'react';
import axios from 'axios';

const DepartmentEntry = () => {
  const [departmentName, setDepartmentName] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    
    // داخل دالة handleSubmit في ملف DepartmentEntry.js
try {
  await axios.post('http://127.0.0.1:8000/api/departments/', 
    { department_name: departmentName }, // 🟢 التعديل هنا: نستخدم department_name بدل name
    {
      headers: { 
        Authorization: `Bearer ${token}`, 
        'Content-Type': 'application/json'
      }
    }
  );
  alert('✅ تمت إضافة القسم بنجاح!');
  setDepartmentName('');
} catch (error) {
  // 💡 نصيحة: إذا فشل الطلب، هذا السطر سيطبع لك السبب الحقيقي من دجانغو في الكونسول
  console.log("Error Details:", error.response.data); 
  alert('❌ فشل في إضافة القسم');
}
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 text-right" dir="rtl">
      <div className="bg-white p-10 rounded-[3rem] shadow-xl w-full max-w-lg border border-slate-100">
        
        <div className="mb-10 text-center">
          <div className="text-5xl mb-4">🏢</div>
          <h2 className="text-3xl font-black text-slate-800 mb-2">توسعة المنشأة</h2>
          <p className="text-slate-400 font-bold text-sm uppercase tracking-widest">إضافة قسم طبي جديد للنظام</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-slate-500 font-black mb-3 mr-2 text-sm">اسم القسم الطبي</label>
            <input 
              className="w-full px-6 py-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none font-bold text-slate-700 transition-all shadow-inner"
              type="text" 
              value={departmentName}
              placeholder="مثال: قسم العصبية، الجراحة العامة..." 
              required
              onChange={e => setDepartmentName(e.target.value)} 
            />
          </div>

          <button 
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-black py-5 rounded-[2rem] shadow-lg shadow-indigo-100 transition-all text-xl mt-4"
            type="submit">
            اعتماد القسم في النظام ✅
          </button>
        </form>
      </div>
    </div>
  );
};

export default DepartmentEntry;