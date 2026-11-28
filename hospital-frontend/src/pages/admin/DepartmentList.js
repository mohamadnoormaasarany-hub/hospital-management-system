import React, { useState, useEffect } from 'react';
import axios from 'axios';

const DepartmentList = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDepartments = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await axios.get('http://127.0.0.1:8000/api/departments/', {
          headers: { Authorization: 'Bearer ' + token }
        });
        setDepartments(response.data);
        setLoading(false);
      } catch (error) {
        console.error("خطأ في جلب الأقسام:", error);
        setLoading(false);
      }
    };
    fetchDepartments();
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 p-10 text-right" dir="rtl">
      <div className="max-w-7xl mx-auto">
        <header className="flex justify-between items-end mb-12 border-r-8 border-indigo-600 pr-6">
          <div>
            <h2 className="text-4xl font-black text-slate-800 tracking-tight">أقسام مشفى الحكمة</h2>
            <p className="text-slate-400 font-bold mt-2 uppercase tracking-tighter">هيكلية التخصصات الطبية المعتمدة</p>
          </div>
        </header>

        {loading ? (
          <div className="text-center py-20">
             <div className="animate-spin text-4xl mb-4">⌛</div>
             <p className="text-slate-400 font-black">جاري تحديث سجل الأقسام...</p>
          </div>
        ) : departments.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-[3rem] shadow-sm border border-slate-100">
             <p className="text-slate-400 font-black text-xl">لم يتم إضافة أي أقسام طبية بعد.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
            

{departments.map((dept, index) => (
  <div key={index} className="bg-white rounded-[3rem] p-10 shadow-sm border border-slate-50 group relative overflow-hidden">
    <div className="relative z-10 flex flex-col items-center">
      <div className="w-20 h-20 bg-indigo-50 text-indigo-600 rounded-[1.5rem] flex items-center justify-center text-4xl mb-6">
        🏥
      </div>
      
      {/* 🟢 التعديل هنا: نستخدم department_name بدل name */}
      <h3 className="text-2xl font-black text-slate-800 text-center mb-3 group-hover:text-indigo-600 transition-colors">
        {dept.department_name}
      </h3>

      <div className="flex items-center gap-2 bg-slate-50 px-4 py-2 rounded-full">
        <span className="text-[10px] text-slate-400 font-black">رقم القسم:</span>
        <span className="text-sm font-black text-indigo-600">{dept.id}</span>
      </div>
    </div>
  </div>
))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DepartmentList;