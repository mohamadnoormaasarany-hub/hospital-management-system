import React, { useState } from 'react';
import axios from 'axios';

const InsuranceCompanyEntry = () => {
  const [formData, setFormData] = useState({ company_name: '', coverage_percentage: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/insurance-companies/', formData, {
        headers: { Authorization: 'Token ' + token }
      });
      alert('تمت إضافة الشركة بنجاح');
    } catch (error) { alert('فشل الإضافة'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md border border-gray-100 text-right">
        <h2 className="text-2xl font-bold text-blue-800 mb-6">إضافة شركة تأمين</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-gray-700 font-bold mb-2">اسم الشركة</label>
            <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder="مثال: الضمان الصحي" required onChange={e => setFormData({...formData, company_name: e.target.value})} />
          </div>
          <div>
            <label className="block text-gray-700 font-bold mb-2">نسبة التغطية (%)</label>
            <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="مثال: 80" required onChange={e => setFormData({...formData, coverage_percentage: e.target.value})} />
          </div>
          <button className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition" type="submit">حفظ الشركة</button>
        </form>
      </div>
    </div>
  );
};
export default InsuranceCompanyEntry;