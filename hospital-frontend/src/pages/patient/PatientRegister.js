import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const PatientRegister = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    // بيانات الحساب
    first_name: '',
    father_name: '',
    last_name: '',
    email: '',
    password: '',
    role: 'patient',
    // البيانات الطبية الإضافية
    birth_date: '',
    gender: '',
    phone: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // إرسال كل البيانات لمرة واحدة إلى الباك إند
      await axios.post('http://127.0.0.1:8000/api/register/', formData);
      alert('تم إنشاء حسابك الطبي بنجاح! يمكنك الآن تسجيل الدخول ✅');
      navigate('/login');
    } catch (error) {
      console.error(error.response?.data);
      alert('خطأ في التسجيل، تأكد من أن الإيميل غير مكرر وجميع الحقول مكتملة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 font-sans text-right" dir="rtl">
      <div className="bg-white p-10 rounded-[3rem] shadow-2xl w-full max-w-lg border border-slate-100">
        <h2 className="text-3xl font-black text-center text-blue-900 mb-6">فتح سجل طبي جديد</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* الأسماء الثلاثية */}
          <div className="grid grid-cols-3 gap-2">
            <input className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
              placeholder="الاسم" required onChange={e => setFormData({...formData, first_name: e.target.value})} />
            <input className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
              placeholder="الأب" required onChange={e => setFormData({...formData, father_name: e.target.value})} />
            <input className="p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
              placeholder="الكنية" required onChange={e => setFormData({...formData, last_name: e.target.value})} />
          </div>

          {/* البريد والباسورد */}
          <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
            type="email" placeholder="البريد الإلكتروني" required onChange={e => setFormData({...formData, email: e.target.value})} />
          <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
            type="password" placeholder="كلمة المرور" required onChange={e => setFormData({...formData, password: e.target.value})} />

          {/* التاريخ والجنس (دمج البيانات الطبية) */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">تاريخ الميلاد</label>
              <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
                type="date" required onChange={e => setFormData({...formData, birth_date: e.target.value})} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 mb-1">الجنس</label>
              <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
                required onChange={e => setFormData({...formData, gender: e.target.value})}>
                <option value="">اختر...</option>
                <option value="ذكر">ذكر</option>
                <option value="أنثى">أنثى</option>
              </select>
            </div>
          </div>

          {/* رقم الهاتف */}
          <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
            type="tel" placeholder="رقم الهاتف (اختياري)" onChange={e => setFormData({...formData, phone: e.target.value})} />

          <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white font-black py-4 rounded-2xl text-lg transition-all shadow-lg">
            {loading ? 'جاري إنشاء السجل...' : 'تأكيد التسجيل النهائي 🚀'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default PatientRegister;