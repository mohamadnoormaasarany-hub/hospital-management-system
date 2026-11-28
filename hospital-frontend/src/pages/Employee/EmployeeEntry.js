import React, { useState } from 'react';
import axios from 'axios';

const EmployeeEntry = () => {
  const [formData, setFormData] = useState({ user: '', full_name: '', job_role: 'reception', work_phone: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/employees/', formData, { headers: { Authorization: 'Token ' + token } });
      alert('تم إضافة الموظف بنجاح');
    } catch (error) { alert('فشل الإضافة'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md text-right border-l-4 border-blue-800">
        <h2 className="text-2xl font-bold text-blue-900 mb-6">تسجيل موظف إداري</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="رقم المستخدم (User ID)" required onChange={e => setFormData({...formData, user: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder="الاسم الكامل" required onChange={e => setFormData({...formData, full_name: e.target.value})} />
          <select className="w-full px-4 py-2 border rounded-lg text-right" onChange={e => setFormData({...formData, job_role: e.target.value})}>
            <option value="reception">استقبال</option>
            <option value="system_admin">مدير نظام</option>
            <option value="management">إدارة</option>
          </select>
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder="رقم هاتف العمل" onChange={e => setFormData({...formData, work_phone: e.target.value})} />
          <button className="w-full bg-blue-800 hover:bg-black text-white font-bold py-2 rounded-lg transition" type="submit">حفظ الموظف</button>
        </form>
      </div>
    </div>
  );
};
export default EmployeeEntry;