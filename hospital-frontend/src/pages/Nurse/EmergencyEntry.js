import React, { useState } from 'react';
import axios from 'axios';

const EmergencyEntry = () => {
  const [formData, setFormData] = useState({ visit: '', arrival_time: '', emergency_description: '', severity_level: 'medium' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/emergency/', formData, { headers: { Authorization: 'Token ' + token } });
      alert('تم تسجيل حالة الطوارئ وتنبيه القسم المختص');
    } catch (error) { alert('خطأ في التسجيل'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-lg text-right border-t-4 border-red-600">
        <h2 className="text-2xl font-bold text-red-700 mb-4">🚨 تسجيل حالة طوارئ</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الزيارة المرتبط" required onChange={e => setFormData({...formData, visit: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="datetime-local" required onChange={e => setFormData({...formData, arrival_time: e.target.value})} />
          <textarea className="w-full px-4 py-2 border rounded-lg text-right h-24" placeholder="وصف الحالة الطارئة..." required onChange={e => setFormData({...formData, emergency_description: e.target.value})}></textarea>
          <select className="w-full px-4 py-2 border-2 border-red-200 rounded-lg text-right font-bold text-red-600" onChange={e => setFormData({...formData, severity_level: e.target.value})}>
            <option value="low">منخفضة (Low)</option>
            <option value="medium">متوسطة (Medium)</option>
            <option value="critical">حرجة جداً (Critical)</option>
          </select>
          <button className="w-full bg-red-600 hover:bg-red-800 text-white font-bold py-3 rounded-lg shadow-lg" type="submit">إرسال تنبيه طوارئ</button>
        </form>
      </div>
    </div>
  );
};
export default EmergencyEntry;