import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const UserRegistration = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    first_name: '',
    father_name: '',
    last_name: '',
    email: '',
    password: '',
    role: 'doctor', // الدور الافتراضي عند الفتح
    specialty: ''   // حقل الاختصاص المهم جداً
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = localStorage.getItem('token');
    const headers = { Authorization: 'Bearer ' + token };

    try {
      // 1. المرحلة الأولى: إنشاء الحساب الأساسي (SystemUser)
      const userRes = await axios.post('http://127.0.0.1:8000/api/register/', {
        first_name: formData.first_name,
        father_name: formData.father_name,
        last_name: formData.last_name,
        email: formData.email,
        password: formData.password,
        role: formData.role
      }, { headers });

      // 2. المرحلة الثانية: إذا كان العضو "طبيب"، نقوم بإنشاء سجل له في جدول الأطباء فوراً
      if (formData.role === 'doctor' && userRes.data) {
        // نستخدم الـ ID الذي رجع من العملية الأولى لربط الجداول
        const userId = userRes.data.id || userRes.data.user_id;
        
        await axios.post('http://127.0.0.1:8000/api/doctors/', {
          user: userId,
          specialty: formData.specialty
        }, { headers });
      }

      alert('تم إضافة العضو وتثبيت اختصاصه بنجاح ✅');
      navigate('/admin/dashboard'); // العودة للوحة التحكم بعد النجاح

    } catch (error) {
      console.error("Error details:", error.response?.data);
      alert('حدث خطأ! تأكد أن الإيميل غير مكرر وأن جميع الحقول ممتلئة.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-8 font-sans text-right" dir="rtl">
      <div className="bg-white p-12 rounded-[3.5rem] shadow-[0_20px_50px_rgba(0,0,0,0.05)] w-full max-w-3xl border border-slate-100">
        
        <header className="mb-10 text-center">
          <div className="inline-block p-4 bg-indigo-50 rounded-3xl mb-4">
             <span className="text-4xl">🧑‍⚕️</span>
          </div>
          <h2 className="text-3xl font-black text-slate-800">توظيف كادر طبي/إداري</h2>
          <p className="text-slate-400 font-bold mt-2">قم بملء بيانات العضو الجديد بدقة لدمجه في النظام</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* قسم الاسم الثلاثي */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 mr-2 uppercase">الاسم الأول</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-all"
                placeholder="أحمد" required onChange={e => setFormData({...formData, first_name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 mr-2 uppercase">اسم الأب</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-all"
                placeholder="محمد" required onChange={e => setFormData({...formData, father_name: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 mr-2 uppercase">الكنية</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-all"
                placeholder="الإبراهيم" required onChange={e => setFormData({...formData, last_name: e.target.value})} />
            </div>
          </div>

          {/* قسم الحساب */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 mr-2 uppercase">البريد الإلكتروني المهني</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-all"
                type="email" placeholder="doctor@hikma.com" required onChange={e => setFormData({...formData, email: e.target.value})} />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 mr-2 uppercase">كلمة المرور المؤقتة</label>
              <input className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl outline-none focus:border-indigo-500 font-bold transition-all"
                type="password" placeholder="••••••••" required onChange={e => setFormData({...formData, password: e.target.value})} />
            </div>
          </div>

          {/* قسم المنصب والاختصاص */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-slate-50">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 mr-2 uppercase">المنصب الوظيفي</label>
              <select className="w-full p-4 bg-white border-2 border-slate-100 rounded-2xl font-black outline-none focus:border-indigo-500 appearance-none cursor-pointer"
                value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})}>
                <option value="doctor">طبيب مختص</option>
                <option value="nurse">ممرض/ممرضة</option>
                <option value="employee">إداري / استقبال</option>
              </select>
            </div>

            {/* يظهر هذا الحقل فقط إذا كان المختار "طبيب" */}
            {formData.role === 'doctor' && (
              <div className="space-y-2 animate-in fade-in slide-in-from-right-4 duration-300">
                <label className="text-xs font-black text-indigo-500 mr-2 uppercase">الاختصاص الطبي</label>
                <input className="w-full p-4 bg-indigo-50 border-2 border-indigo-200 rounded-2xl font-bold outline-none focus:border-indigo-600 placeholder:text-indigo-300"
                  placeholder="مثلاً: جراحة قلبية، أطفال..." required onChange={e => setFormData({...formData, specialty: e.target.value})} />
              </div>
            )}
          </div>

          {/* أزرار التحكم */}
          <div className="flex gap-4 pt-8">
            <button type="submit" disabled={loading} className="flex-[2] bg-indigo-600 hover:bg-indigo-800 text-white font-black py-5 rounded-[2rem] transition-all text-xl shadow-xl shadow-indigo-100 disabled:bg-slate-300">
              {loading ? 'جاري معالجة البيانات...' : 'تأكيد إضافة العضو ✅'}
            </button>
            <button type="button" onClick={() => navigate('/admin/dashboard')} className="flex-1 bg-slate-100 text-slate-500 font-bold py-5 rounded-[2rem] hover:bg-slate-200 transition-all">
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UserRegistration;