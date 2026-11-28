import React, { useState } from 'react';
import axios from 'axios';

const AIConsultationEntry = () => {
  const [formData, setFormData] = useState({
    age: '25',
    gender: 'ذكر', // 🟢 تم تعديله ليتوافق مع لغة الباك إند مباشرة
    symptoms: ''
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // 🟢 متغير جديد لحفظ نتيجة التشخيص الراجعة من Gemini

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null); // تصفير النتيجة السابقة عند بدء فحص جديد
    
    const token = localStorage.getItem('token');
    // جلب معرف المريض إذا كان مخزن، وإلا سيعتمد الباك إند على التوكن
    const patientId = localStorage.getItem('patient_id'); 

    const payload = {
      age: parseInt(formData.age),
      gender: formData.gender,
      symptoms: formData.symptoms,
      patient: patientId ? parseInt(patientId) : null // إرساله كـ رقم
    };

    try {
      // 🟢 تأكد من الرابط إذا كان ينتهي بـ consultation أو consultations حسب الـ urls عندك
      const response = await axios.post('http://127.0.0.1:8000/api/ai-consultations/', payload, {
        headers: { Authorization: 'Bearer ' + token }
      });

      // 🟢 حفظ النتيجة الراجعة بداخل الـ state لعرضها فوراً
      setResult(response.data); 
      setFormData({ ...formData, symptoms: '' }); // تفريغ مربع الأعراض فقط
    } catch (error) {
      console.error(error);
      alert('❌ خطأ في إرسال الاستشارة، تأكد من اتصال السيرفر');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 p-6 font-sans" dir="rtl">
      <div className="bg-white p-10 rounded-[2rem] shadow-2xl w-full max-w-2xl text-right border-b-8 border-indigo-600 transition-all hover:shadow-indigo-100 animate-in fade-in duration-500">
        
        <div className="mb-8 border-b pb-6">
          <h2 className="text-3xl font-black text-indigo-900 mb-2">الاستشارة الطبية الذكية 🤖</h2>
          <p className="text-slate-500 font-medium">نظام خبير لتحليل حالتك وتوجيهك للقسم الصحيح</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* حقل العمر */}
            <div>
              <label className="block text-slate-700 font-bold mb-2 mr-2">العمر</label>
              <input 
                className="w-full px-5 py-3 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 outline-none transition bg-slate-50 font-bold" 
                type="number" 
                placeholder="مثلاً: 25" 
                required 
                value={formData.age}
                onChange={e => setFormData({...formData, age: e.target.value})} 
              />
            </div>

            {/* حقل الجنس */}
            <div>
              <label className="block text-slate-700 font-bold mb-2 mr-2">الجنس</label>
              <select 
                className="w-full px-5 py-3 border-2 border-slate-100 rounded-2xl focus:border-indigo-500 outline-none transition bg-slate-50 font-bold cursor-pointer"
                value={formData.gender}
                onChange={e => setFormData({...formData, gender: e.target.value})}
              >
                {/* 🟢 تعديل القيم لتطابق صياغة الـ Prompt بالباك إند */}
                <option value="ذكر">ذكر</option>
                <option value="أنثى">أنثى</option>
              </select>
            </div>
          </div>

          {/* حقل الأعراض */}
          <div>
            <label className="block text-slate-700 font-bold mb-2 mr-2">صف الأعراض بالتفصيل</label>
            <textarea 
              className="w-full px-5 py-4 border-2 border-slate-100 rounded-3xl focus:border-indigo-500 outline-none transition bg-slate-50 h-44 text-right resize-none leading-relaxed font-semibold" 
              placeholder="مثال: أشعر بصداع شديد منذ الصباح مع دوار خفيف..." 
              required 
              value={formData.symptoms}
              onChange={e => setFormData({...formData, symptoms: e.target.value})}
            ></textarea>
          </div>

          <button 
            disabled={loading}
            className={`w-full font-black py-5 rounded-2xl shadow-xl transition-all text-xl ${
              loading 
                ? 'bg-slate-400 text-slate-200 cursor-not-allowed shadow-none' 
                : 'bg-indigo-600 hover:bg-indigo-800 text-white shadow-indigo-200'
            }`} 
            type="submit"
          >
            {loading ? '🧠 جاري تحليل الأعراض بواسطة الذكاء الاصطناعي... ⏳' : 'بدء التشخيص الذكي الآن'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          * ملاحظة: هذا التشخيص يتم بواسطة الذكاء الاصطناعي ويجب مراجعته من قبل الطبيب المختص.
        </p>
      </div>

      {/* 🟢 كروت عرض نتائج تحليل الـ AI اللحظية عند توفرها */}
      {result && (
        <div className="w-full max-w-2xl mt-8 space-y-6 animate-in slide-in-from-bottom duration-500 text-right">
          
          {/* كرت التشخيص المبدئي */}
          <div className="bg-white p-6 rounded-[2rem] border shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-indigo-500"></div>
            <h3 className="font-black text-indigo-900 mb-2 text-xs">📝 التشخيص المبدئي المتوقع:</h3>
            <p className="text-slate-800 font-bold text-sm leading-relaxed bg-slate-50 p-4 rounded-xl border-r-4 border-indigo-500">
              {result.diagnosis}
            </p>
          </div>

          {/* كرت توجيه القسم */}
          <div className="bg-white p-6 rounded-[2rem] border shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-emerald-500"></div>
            <h3 className="font-black text-emerald-900 mb-2 text-xs">🏢 العيادة أو القسم الطبي المقترح:</h3>
            <div className="flex justify-between items-center bg-emerald-50 text-emerald-800 p-4 rounded-xl font-black text-sm">
              <span className="flex items-center gap-2">🏢 {result.suggested_department}</span>
              <span className={`px-3 py-1 rounded-full text-[9px] ${
                result.urgency_level === 'عالية' ? 'bg-rose-100 text-rose-700 animate-pulse' : 'bg-emerald-100 text-emerald-700'
              }`}>
                درجة الخطورة: {result.urgency_level}
              </span>
            </div>
          </div>

          {/* كرت النصائح الطبية */}
          <div className="bg-white p-6 rounded-[2rem] border shadow-md relative overflow-hidden">
            <div className="absolute top-0 right-0 left-0 h-1.5 bg-amber-500"></div>
            <h3 className="font-black text-amber-900 mb-2 text-xs">💡 إرشادات ونصائح أولية سريعة:</h3>
            <p className="text-slate-700 font-semibold text-xs leading-relaxed bg-amber-50/40 p-4 rounded-xl border-r-4 border-amber-500 whitespace-pre-line">
              {result.ai_advice}
            </p>
          </div>

        </div>
      )}
    </div>
  );
};

export default AIConsultationEntry;