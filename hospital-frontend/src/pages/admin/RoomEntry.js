import React, { useState, useEffect } from 'react';
import axios from 'axios';

const RoomEntry = () => {
  const [departments, setDepartments] = useState([]);
  // 🟢 التعديل: توحيد الأسماء لتطابق الباك إند تماماً
  const [formData, setFormData] = useState({ 
    room_number: '', 
    department: '', 
    is_occupied: false 
  });

  const token = localStorage.getItem('token');
  const headers = { Authorization: 'Bearer ' + token };

  useEffect(() => {
    axios.get('http://127.0.0.1:8000/api/departments/', { headers })
      .then(res => setDepartments(res.data))
      .catch(err => console.error("خطأ في جلب الأقسام"));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // 1️⃣ تحضير البيانات بدقة
   const dataToSend = {
    room_number: formData.room_number,
    department: parseInt(formData.department),
    status: 'available', // 🟢 الحالة الافتراضية عند الإضافة هي "متاحة"
};
    try {
      // 2️⃣ إرسال الطلب
      await axios.post('http://127.0.0.1:8000/api/rooms/', dataToSend, {
        headers: { 
          ...headers,
          'Content-Type': 'application/json'
        }
      });
      
      alert('✅ تم إضافة الغرفة بنجاح!');
      
      // 3️⃣ تفريغ الحقول (تأكد من مطابقة أسماء الـ State هنا)
      setFormData({ room_number: '', department: '', is_occupied: false });
      
    } catch (err) {
      console.error("تفاصيل الخطأ:", err.response?.data);
      // عرض رسالة خطأ ذكية إذا كان الرقم مكرر
      if (err.response?.data?.room_number) {
        alert('❌ خطأ: رقم الغرفة هذا موجود مسبقاً في النظام.');
      } else {
        alert('❌ فشل في إضافة الغرفة، تأكد من تعبئة البيانات صح.');
      }
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen text-right" dir="rtl">
      <div className="max-w-md mx-auto bg-white p-10 rounded-[3rem] shadow-xl border border-slate-100">
        
        <div className="text-center mb-8">
          <span className="text-5xl">🚪</span>
          <h2 className="text-2xl font-black text-slate-800 mt-4">إضافة غرفة جديدة</h2>
          <p className="text-slate-400 text-xs font-bold uppercase mt-1">توسيع سعة المشفى الاستيعابية</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* حقل رقم الغرفة */}
          <div>
            <label className="block text-slate-500 font-black mb-2 mr-2 text-xs">رقم الغرفة</label>
            <input 
              className="w-full p-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold outline-none shadow-inner" 
              type="text"
              placeholder="مثال: 101" 
              required
              value={formData.room_number} 
              // 🟢 تصحيح: المسمى هنا يجب أن يطابق State
              onChange={e => setFormData({...formData, room_number: e.target.value})} 
            />
          </div>
          
          {/* قائمة الأقسام */}
          <div>
            <label className="block text-slate-500 font-black mb-2 mr-2 text-xs">القسم الطبي التابع له</label>
            <select 
              required
              className="w-full p-4 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 font-bold outline-none shadow-inner appearance-none cursor-pointer"
              value={formData.department}
              onChange={(e) => setFormData({...formData, department: e.target.value})}
            >
              <option value="">-- اختر القسم --</option>
              {departments.map((dep) => (
                <option key={dep.id} value={dep.id}>
                  {dep.department_name} 
                </option>
              ))}
            </select>
          </div>

          {/* حالة الإشغال */}
          <div className="p-2">
            <label className="flex items-center gap-4 cursor-pointer group">
              <input 
                type="checkbox" 
                className="w-6 h-6 rounded-lg border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                checked={formData.is_occupied} 
                onChange={e => setFormData({...formData, is_occupied: e.target.checked})} 
              />
              <span className="text-sm font-black text-slate-600 group-hover:text-indigo-600 transition-colors">
                تحديد الغرفة كـ "مشغولة" فوراً؟
              </span>
            </label>
          </div>

          <button 
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-5 rounded-[2rem] font-black shadow-lg shadow-indigo-100 transition-all text-lg mt-4"
            type="submit"
          >
            حفظ الغرفة في النظام ✅
          </button>
        </form>
      </div>
    </div>
  );
};

export default RoomEntry;