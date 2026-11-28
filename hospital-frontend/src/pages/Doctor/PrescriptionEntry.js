import React, { useState } from 'react';
import axios from 'axios';

const PrescriptionEntry = () => {
  const [formData, setFormData] = useState({ visit: '', medicine: '', dosage: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/prescriptions/', formData, { headers: { Authorization: 'Token ' + token } });
      alert('تمت إضافة الوصفة الطبية');
    } catch (error) { alert('خطأ في الإضافة'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md text-right border-l-4 border-green-600">
        <h2 className="text-2xl font-bold text-green-800 mb-6">كتابة وصفة طبية (روشتة)</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الزيارة" required onChange={e => setFormData({...formData, visit: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم الدواء (Medicine ID)" required onChange={e => setFormData({...formData, medicine: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder="الجرعة (مثلاً: 3 مرات يومياً)" required onChange={e => setFormData({...formData, dosage: e.target.value})} />
          <button className="w-full bg-green-700 hover:bg-green-900 text-white font-bold py-2 rounded-lg" type="submit">حفظ الوصفة</button>
        </form>
      </div>
    </div>
  );
};
export default PrescriptionEntry;