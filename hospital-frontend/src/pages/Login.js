import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const Login = () => {
  const [role, setRole] = useState('patient'); 
  const [credentials, setCredentials] = useState({ email: '', password: '' });
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      // 1. إرسال طلب تسجيل الدخول الموحد للسيرفر
      const response = await axios.post('http://127.0.0.1:8000/api/login/', {
        email: credentials.email,
        password: credentials.password,
        role: role 
      });

      console.log("استجابة تسجيل الدخول الناجحة:", response.data);

      // 2. تصفير الـ localStorage القديم وتخزين البيانات الجديدة النظيفة
      localStorage.clear();
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('role', response.data.role); 
      localStorage.setItem('full_name', response.data.full_name || `${response.data.first_name} ${response.data.last_name}`);
      
      // تخزين المعرفات الطبية بناءً على نوع الحساب المرتجع
      if (response.data.role === 'patient') {
        localStorage.setItem('patient_id', response.data.profile_id);
      } else if (response.data.role === 'doctor') {
        localStorage.setItem('doctor_id', response.data.profile_id);
      } else if (response.data.role === 'lab_tech' || response.data.role === 'radio_tech') {
        // 🟢 تخزين معرّف الفني الصريح للربط وحفظ الفحوصات بـ MySQL
        localStorage.setItem('tech_profile_id', response.data.profile_id);
      }

      // 3. 🟢 التوجيه الديناميكي الحصين للمسارات الصحيحة بالريأكت
      const userRole = response.data.role;
      
      if (userRole === 'admin') {
        navigate('/admin/dashboard');
      } else if (userRole === 'doctor') {
        navigate('/doctor-dashboard'); // أو حسب مسار الدكتور المعتمد عندك
      } else if (userRole === 'nurse') {
        navigate('/nurse-dashboard');
      } else if (userRole === 'employee') {
        navigate('/employee-dashboard');
      } else if (userRole === 'lab_tech' || userRole === 'radio_tech') {
        // 🟢 توجيه فني المختبر والأشعة تلقائياً لواجهتهم المشتركة والمطورة
        navigate('/technician/dashboard');
      } else {
        navigate('/patient/dashboard');
      }

    } catch (error) {
      console.error("خطأ تسجيل الدخول:", error);
      if (error.response && error.response.data && error.response.data.error) {
        alert(error.response.data.error);
      } else {
        alert('حدث خطأ في الاتصال بالسيرفر أو البيانات غير صحيحة، تأكد من مطابقة المنصب المختار');
      }
    }
  };
return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 font-sans text-right" dir="rtl">
      
      {/* 🌟 تأثير خلفية هندسي بسيط ومريح للعين */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -right-[10%] w-[50%] h-[50%] bg-violet-100/40 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-[20%] -left-[10%] w-[50%] h-[50%] bg-sky-100/40 rounded-full blur-3xl"></div>
      </div>

      {/* 🌟 بطاقة تسجيل الدخول الاحترافية (Minimalist & Clean) */}
      <div className="relative z-10 w-full max-w-[420px] bg-white p-10 md:p-12 rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 transition-all hover:shadow-[0_8px_40px_rgb(0,0,0,0.08)]">
        
        {/* 💜💙 شعار ARSN المزخرف (حسب الصورة المرفقة) */}
        <div className="text-center mb-10 select-none">
          <h1 className="text-5xl font-black tracking-tighter drop-shadow-lg">
              <span className="text-[#d8b4fe]">AR</span><span className="text-[#7dd3fc]">SN</span>
            </h1>
          {/* 💡 ملاحظة لك: إذا حبيت الشكل المفرغ (الخيار الثالث بالصورة)، فيك تستبدل الحروف فوق بـ 𝔸ℝ و 𝕊ℕ */}

          <div className="flex items-center justify-center gap-3 mt-3">
            <span className="w-10 h-px bg-slate-100"></span>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">ARSN HOSPITAL</p>
            <span className="w-10 h-px bg-slate-100"></span>
          </div>
        </div>

        {/* 🌟 استمارة الدخول */}
        <form onSubmit={handleLogin} className="flex flex-col space-y-5">
          
          {/* اختيار الصلاحية */}
          <div className="space-y-2 relative group">
            <label className="text-[11px] font-black text-slate-500 pr-1">تسجيل الدخول بصلاحية:</label>
            <div className="relative">
              <select
                className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:border-[#8b5cf6] focus:ring-4 focus:ring-[#8b5cf6]/10 focus:bg-white outline-none transition-all font-bold text-sm text-slate-700 cursor-pointer appearance-none"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                <option value="patient">مريض</option>
                <option value="doctor">طبيب مختص</option>
                <option value="nurse">ممرض / ممرضة</option>
                <option value="lab_tech">فني مختبر تحاليل</option>
                <option value="radio_tech">فني تصوير أشعة</option>
                <option value="employee">موظف إداري / استقبال</option>
                <option value="admin">مدير النظام (Admin)</option>
              </select>
              {/* سهم القائمة المنسدلة */}
              <div className="absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400 text-xs font-bold">▼</div>
            </div>
          </div>

          {/* البريد الإلكتروني */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-slate-500 pr-1">البريد الإلكتروني</label>
            <input 
              className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:outline-none focus:border-[#38bdf8] focus:ring-4 focus:ring-[#38bdf8]/10 focus:bg-white transition-all text-left font-bold text-sm text-slate-700 placeholder-slate-300"
              type="email" 
              dir="ltr"
              placeholder="admin@gmail.com" 
              required
              onChange={e => setCredentials({...credentials, email: e.target.value})} 
            />
          </div>
          
          {/* كلمة المرور */}
          <div className="space-y-2">
            <label className="text-[11px] font-black text-slate-500 pr-1">كلمة المرور</label>
            <input 
              className="w-full px-5 py-4 bg-slate-50/50 border border-slate-200 rounded-2xl focus:outline-none focus:border-[#8b5cf6] focus:ring-4 focus:ring-[#8b5cf6]/10 focus:bg-white transition-all text-center font-black text-xl text-slate-700 placeholder-slate-300 tracking-[0.3em]"
              type="password" 
              placeholder="••••••••" 
              required
              onChange={e => setCredentials({...credentials, password: e.target.value})} 
            />
          </div>

          {/* زر الدخول (نمط الشركات التقنية) */}
          <button 
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl transition-all shadow-md hover:shadow-lg mt-4 active:scale-[0.98] flex justify-center items-center gap-2" 
            type="submit"
          >
            <span>تسجيل الدخول</span>
            <span className="text-lg">←</span>
          </button>
        </form>

        {/* 🌟 رابط تسجيل حساب جديد */}
        <div className="mt-8 pt-6 border-t border-slate-100 text-center flex flex-col items-center gap-2">
          <span className="text-slate-400 text-xs font-bold">لست مسجلاً في المشفى؟</span>
          <button 
            type="button"
            onClick={() => navigate('/register')} 
            className="text-[#8b5cf6] hover:text-[#38bdf8] font-black text-xs transition-colors underline underline-offset-4"
          >
            أنشئ حساباً جديداً كمريض
          </button>
        </div>

      </div>
    </div>
  );
  
};

export default Login;