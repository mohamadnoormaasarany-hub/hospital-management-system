import React, { useState, useEffect } from 'react';
import axios from 'axios';

const RoomList = () => {
  const [rooms, setRooms] = useState([]);
  const [filter, setFilter] = useState('all'); 
  const token = localStorage.getItem('token');
  const headers = { Authorization: `Bearer ${token}` };

  const fetchRooms = () => {
    axios.get('http://127.0.0.1:8000/api/rooms/', { headers })
      .then(res => setRooms(res.data))
      .catch(err => console.error("خطأ في الجلب"));
  };

  useEffect(() => { fetchRooms(); }, []);

  // دالة التحديث السريع للحالة (مثلاً من تنظيف إلى متاح)
  const quickUpdate = async (id, newStatus) => {
    try {
      await axios.patch(`http://127.0.0.1:8000/api/rooms/${id}/`, { status: newStatus }, { headers });
      fetchRooms();
    } catch (err) { alert("فشل تحديث الحالة"); }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen text-right" dir="rtl">
      {/* 🔴 نظام التنبيهات الذكي */}
      {rooms.some(r => r.occupancy_rate >= 90) && (
        <div className="bg-red-600 text-white p-4 rounded-2xl mb-8 flex justify-between items-center animate-pulse shadow-xl shadow-red-100">
          <span className="font-black">⚠️ تنبيه إداري: بعض الأقسام وصلت للسعة القصوى (90%)! يرجى مراجعة غرف التنظيف.</span>
          <span className="text-2xl">🚨</span>
        </div>
      )}

      {/* أزرار الفلترة */}
      <div className="flex gap-4 mb-10">
        {['all', 'available', 'occupied', 'cleaning'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-8 py-3 rounded-2xl font-black transition-all ${filter === f ? 'bg-indigo-600 text-white shadow-xl' : 'bg-white text-slate-400 border border-slate-100'}`}>
            {f === 'all' ? 'عرض الكل' : f === 'available' ? 'المتاحة ✅' : f === 'occupied' ? 'المشغولة ❌' : 'قيد التنظيف 🧹'}
          </button>
        ))}
      </div>

      {/* شبكة الكروت التفاعلية */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
        {rooms.filter(r => filter === 'all' ? true : r.status === filter).map(room => (
          <div key={room.id} className={`p-8 rounded-[3rem] shadow-sm border-t-[15px] bg-white transition-all hover:scale-105 hover:shadow-2xl relative
            ${room.status === 'available' ? 'border-emerald-500' : room.status === 'occupied' ? 'border-red-500' : 'border-amber-400'}`}>
            
            <div className="flex justify-between mb-6">
               <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase 
                 ${room.status === 'available' ? 'bg-emerald-100 text-emerald-600' : room.status === 'occupied' ? 'bg-red-100 text-red-600' : 'bg-amber-100 text-amber-600'}`}>
                 {room.status === 'available' ? 'جاهزة' : room.status === 'occupied' ? 'محجوزة' : 'قيد التنظيف'}
               </span>
               <span className="text-3xl">🚪</span>
            </div>

            <h3 className="text-2xl font-black text-slate-800">غرفة {room.room_number}</h3>
            <p className="text-slate-400 font-bold text-xs mt-1">{room.dep_name}</p>

            {/* إظهار اسم المريض فوراً إذا كانت مشغولة */}
            {room.status === 'occupied' && (
              <div className="mt-6 p-4 bg-red-50 rounded-2xl border border-red-100">
                <p className="text-[10px] text-red-400 font-black mb-1">المريض المقيم:</p>
                <p className="text-red-700 font-black text-sm">{room.current_patient || "غير مسجل"}</p>
              </div>
            )}

            {/* أزرار التحكم السريع */}
            <div className="mt-8 flex gap-2">
              {room.status === 'available' && (
                <button className="flex-1 bg-emerald-500 text-white py-3 rounded-2xl font-black text-[10px]">تسكين سريع 👤</button>
              )}
              {room.status === 'occupied' && (
                <button onClick={() => quickUpdate(room.id, 'cleaning')} className="flex-1 bg-slate-100 text-slate-500 py-3 rounded-2xl font-black text-[10px]">تفريغ الغرفة 🧹</button>
              )}
              {room.status === 'cleaning' && (
                <button onClick={() => quickUpdate(room.id, 'available')} className="flex-1 bg-amber-400 text-white py-3 rounded-2xl font-black text-[10px]">تفعيل الآن ✅</button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RoomList;