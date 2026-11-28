import React, { useState } from 'react';
import axios from 'axios';

const SurgeryEntry = () => {
  const [formData, setFormData] = useState({ visit: '', surgeon_doctor: '', surgery_datetime: '', surgery_description: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/surgeries/', formData, { headers: { Authorization: 'Token ' + token } });
      alert('تمت جدولة العملية بنجاح');
    } catch (error) { alert('فشل الجدولة'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-lg text-right border-t-4 border-purple-600">
        <h2 className="text-2xl font-bold text-purple-800 mb-6">جدولة عملية جراحية</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الزيارة" required onChange={e => setFormData({...formData, visit: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الطبيب الجراح" required onChange={e => setFormData({...formData, surgeon_doctor: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="datetime-local" required onChange={e => setFormData({...formData, surgery_datetime: e.target.value})} />
          <textarea className="w-full px-4 py-2 border rounded-lg text-right h-24" placeholder="وصف العملية وتجهيزاتها..." required onChange={e => setFormData({...formData, surgery_description: e.target.value})}></textarea>
          <button className="w-full bg-purple-600 hover:bg-purple-800 text-white font-bold py-3 rounded-lg shadow-md transition" type="submit">تأكيد الجدولة</button>
        </form>
      </div>
    </div>
  );
};
export default SurgeryEntry;