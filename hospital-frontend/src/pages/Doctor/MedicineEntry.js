import React, { useState } from 'react';
import axios from 'axios';

const MedicineEntry = () => {
  const [formData, setFormData] = useState({ medicine_name: '', price: '', stock_quantity: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    try {
      await axios.post('http://127.0.0.1:8000/api/medicines/', formData, {
        headers: { Authorization: 'Token ' + token }
      });
      alert('تمت إضافة الدواء للمخزن');
    } catch (error) { alert('خطأ في الإضافة'); }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-gray-100 p-4">
      <div className="bg-white p-8 rounded-xl shadow-xl w-full max-w-md text-right border-l-4 border-green-500">
        <h2 className="text-2xl font-bold text-green-800 mb-6">إدارة مخزون الصيدلية</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="text" placeholder="اسم الدواء العلمي" required onChange={e => setFormData({...formData, medicine_name: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" step="0.01" placeholder="السعر" required onChange={e => setFormData({...formData, price: e.target.value})} />
          <input className="w-full px-4 py-2 border rounded-lg text-right" type="number" placeholder="الكمية المتوفرة" required onChange={e => setFormData({...formData, stock_quantity: e.target.value})} />
          <button className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded-lg" type="submit">إضافة الدواء</button>
        </form>
      </div>
    </div>
  );
};
export default MedicineEntry;