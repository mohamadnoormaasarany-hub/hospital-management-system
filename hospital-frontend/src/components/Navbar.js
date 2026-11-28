import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  
  const role = localStorage.getItem('role');
  const token = localStorage.getItem('token');
  const fullName = localStorage.getItem('full_name');

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  if (!token || location.pathname === '/login' || location.pathname === '/register') {
    return null; 
  }

  return (
    <nav className="bg-slate-900 text-white shadow-xl border-b border-slate-800 px-6 py-4 font-sans" dir="rtl">
      <div className="container mx-auto flex justify-between items-center">
        
        <div className="flex items-center gap-10">
          {/* Logo */}
         <Link to="/" className="flex items-center text-3xl font-black tracking-tighter border-l-2 border-slate-700 pl-6 ml-2 select-none">
            <div dir="ltr" className="flex items-baseline">
              {/* AR باللون اللافندر الباستيل الناعم */}
              <span className="text-[#d8b4fe]">AR</span>
              {/* SN باللون الأزرق السماوي الفاتح */}
              <span className="text-[#7dd3fc]">SN</span>
              {/* كلمة HOSPITAL متناسقة معهم */}
              <span className="text-white text-lg font-light ml-2 tracking-widest">HOSPITAL</span>
            </div>
          </Link>
          
          <div className="hidden md:flex items-center gap-8 text-sm font-bold">
            
            {/* روابط المدير (Admin) */}
            {role === 'admin' && (
              <Link to="/admin/dashboard" className="hover:text-indigo-400 transition">لوحة التحكم</Link>
            )}

            {/* روابط الطبيب (Doctor) */}
            {role === 'doctor' && (
              <Link to="/doctor-dashboard" className="hover:text-indigo-400 transition">عيادتي</Link>
            )}

            {/* روابط الممرض (Nurse) */}
            {role === 'nurse' && (
              <Link to="/nurse-dashboard" className="hover:text-indigo-400 transition">الفرز الطبي (Triage)</Link>
            )}

            {/* روابط الموظف (Employee) */}
            {role === 'employee' && (
              <Link to="/employee-dashboard" className="hover:text-indigo-400 transition">مكتب الاستقبال</Link>
            )}

            {/* روابط المريض (Patient) - التحديث هنا */}
            {role === 'patient' && (
              <>
                <Link to="/patient/dashboard" className={`transition ${location.pathname === '/patient/dashboard' ? 'text-indigo-400' : 'hover:text-indigo-400'}`}>
                  مواعيدي
                </Link>
                <Link to="/ai-consultation" className="bg-indigo-600 px-4 py-2 rounded-xl hover:bg-indigo-700 transition flex items-center gap-2">
                  <span>🤖</span> التشخيص الذكي
                </Link>
              </>
            )}
          </div>
        </div>

        {/* معلومات المستخدم وزر الخروج */}
        <div className="flex items-center gap-6">
          <div className="flex flex-col text-right ml-4 border-r border-slate-700 pr-4">
            <span className="text-[10px] text-gray-500 uppercase font-black leading-none mb-1">
              {role === 'doctor' ? 'دكتور مختص' : 
               role === 'nurse' ? 'طاقم التمريض' : 
               role === 'employee' ? 'إداري الاستقبال' : 
               role === 'admin' ? 'مدير النظام' : 'مريض'}
            </span>
            <span className="text-indigo-400 font-black text-sm">
              {fullName || 'مستخدم النظام'}
            </span>
          </div>
          
          <button 
            onClick={handleLogout}
            className="bg-red-500/10 hover:bg-red-600 text-red-500 hover:text-white px-5 py-2.5 rounded-xl text-xs font-black transition-all border border-red-500/20"
          >
           تسجيل الخروج
          </button>
        </div>

      </div>
    </nav>
  );
};

export default Navbar;