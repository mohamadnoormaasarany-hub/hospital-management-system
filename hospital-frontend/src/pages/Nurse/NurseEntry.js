import React, { useState } from 'react';
import axios from 'axios';

const NurseEntry = () => {
  const [formData, setFormData] = useState({ user: '', full_name: '', department: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/nurses/', formData, {
        headers: { Authorization: 'Token ' + token }
      });
      alert('تم تسجيل الممرض/ة بنجاح');
    } catch (error) { alert('فشل الإضافة'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md text-right border border-gray-100">
        <h2 className="text-2xl font-bold text-blue-800 mb-6">إضافة ممرض/ة</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم المستخدم (User ID)" required onChange={e => setFormData({...formData, user: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder="الاسم الكامل" required onChange={e => setFormData({...formData, full_name: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم القسم (Department ID)" required onChange={e => setFormData({...formData, department: e.target.value})} />
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition" type="submit">حفظ البيانات</button>
        </form>
      </div>
    </div>
  );
};
export default NurseEntry;