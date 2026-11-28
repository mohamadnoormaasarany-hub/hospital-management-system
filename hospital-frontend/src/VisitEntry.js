import React, { useState } from 'react';
import axios from 'axios';

const VisitEntry = () => {
  const [formData, setFormData] = useState({ patient: '', ai_consultation: '', visit_type: '', room: '', responsible_employee: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/visits/', formData, {
        headers: { Authorization: 'Token ' + token }
      });
      alert('تم تسجيل الزيارة بنجاح');
    } catch (error) { alert('خطأ في التسجيل'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-lg text-right">
        <h2 className="text-2xl font-bold text-blue-800 mb-6">تسجيل زيارة مريض</h2>
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4">
          <input className="px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم المريض" required onChange={e => setFormData({...formData, patient: e.target.value})} />
          <input className="px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الاستشارة الذكية (اختياري)" onChange={e => setFormData({...formData, ai_consultation: e.target.value})} />
          <input className="px-4 py-2 border rounded-lg text-right" type="text" placeholder="نوع الزيارة (مثال: معاينة، طوارئ)" required onChange={e => setFormData({...formData, visit_type: e.target.value})} />
          <input className="px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الغرفة" required onChange={e => setFormData({...formData, room: e.target.value})} />
          <input className="px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الموظف المسؤول" required onChange={e => setFormData({...formData, responsible_employee: e.target.value})} />
          <button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 rounded-lg shadow-md transition mt-2" type="submit">تأكيد تسجيل الزيارة</button>
        </form>
      </div>
    </div>
  );
};
export default VisitEntry;