import React, { useState } from 'react';
import axios from 'axios';

const MedicalReportEntry = () => {
  const [type, setType] = useState('lab'); // lab or radiology
  const [formData, setFormData] = useState({ visit: '', test_name: '', result: '', status: 'pending' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    const url = type === 'lab' ? 'http://127.0.0.1:8000/api/lab-tests/' : 'http://127.0.0.1:8000/api/radiology/';
    try {
      await axios.post(url, formData, { headers: { Authorization: 'Token ' + token } });
      alert('تم حفظ التقرير الطبي بنجاح');
    } catch (error) { alert('خطأ في الحفظ'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-lg text-right">
        <div className="flex justify-between items-center mb-6">
           <select className="border p-2 rounded" onChange={(e) => setType(e.target.value)}>
             <option value="lab">مختبر</option>
             <option value="radiology">أشعة</option>
           </select>
           <h2 className="text-2xl font-bold text-blue-800">إدخال نتائج طبية</h2>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الزيارة (Visit ID)" required onChange={e => setFormData({...formData, visit: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder={type === 'lab' ? "اسم التحليل" : "نوع الصورة"} required onChange={e => setFormData({...formData, test_name: e.target.value})} />
          <textarea className="w-full px-4 py-2 border rounded-lg text-right h-24" placeholder="التقرير أو النتيجة..." required onChange={e => setFormData({...formData, result: e.target.value})}></textarea>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg" type="submit">حفظ النتيجة</button>
        </form>
      </div>
    </div>
  );
};
export default MedicalReportEntry;