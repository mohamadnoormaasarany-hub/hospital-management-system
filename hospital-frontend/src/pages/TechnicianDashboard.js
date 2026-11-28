import React, { useState, useEffect } from 'react';
import axios from 'axios';

const TechnicianDashboard = () => {
  const userRole = localStorage.getItem('role'); 

  const [labTests, setLabTests] = useState([]);
  const [radiologyRequests, setRadiologyRequests] = useState([]);
  
  const [activeTab, setActiveTab] = useState(userRole === 'radio_tech' ? 'radiology' : 'lab');
  const [loading, setLoading] = useState(false);
  const [radLoading, setRadLoading] = useState(false);
  
  const [selectedLab, setSelectedLab] = useState(null);
  const [selectedRad, setSelectedRad] = useState(null);

  const [previewDocument, setPreviewDocument] = useState(null);
  const [selectedGroupId, setSelectedGroupId] = useState(null);
  const [selectedRadGroupId, setSelectedRadGroupId] = useState(null);

  const [sentTests, setSentTests] = useState(() => {
    const saved = localStorage.getItem('arsn_sent_tests_final');
    return saved ? JSON.parse(saved) : [];
  });

  const [hiddenRads, setHiddenRads] = useState(() => {
    const saved = localStorage.getItem('arsn_hidden_rads');
    return saved ? JSON.parse(saved) : [];
  });

  const token = localStorage.getItem('token');
  const headers = { Authorization: 'Bearer ' + token };

  useEffect(() => {
    fetchRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const [labRes, radRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/lab-tests/', { headers }),
        axios.get('http://127.0.0.1:8000/api/radiology/', { headers })
      ]);
      
      const currentSentTests = JSON.parse(localStorage.getItem('arsn_sent_tests_final')) || [];
      const currentHiddenRads = JSON.parse(localStorage.getItem('arsn_hidden_rads')) || [];

      // ⚠️ التعديل هنا: منع إخفاء التحاليل المكتملة بناءً على 'completed' لأنها غير مدعومة في الباك إند
      const allLabs = Array.isArray(labRes.data) ? labRes.data.filter(test => {
          if (currentSentTests.includes(test.id)) return false; 
          // فلترة ذكية عبر الـ JSON المخفي
          if (test.result && (test.result.includes('"arsn_sent":true') || test.result.includes("'arsn_sent': true") || test.result.arsn_sent)) return false; 
          return true;
      }) : [];

      const allRad = Array.isArray(radRes.data) ? radRes.data.filter(rad => {
          if (currentHiddenRads.includes(rad.id)) return false;
          // في الأشعة نعتمد على محتوى التقرير للفلترة لأنه لا يوجد حقل status
          const isPending = !rad.report || rad.report === 'null' || rad.report === 'None' || rad.report.includes('انتظار');
          return isPending;
      }) : [];

      setLabTests(allLabs);
      setRadiologyRequests(allRad);

    } catch (err) {
      console.error("خطأ في جلب الطلبات:", err);
    } finally {
      setLoading(false);
    }
  };

  const groupedLabTests = labTests.reduce((acc, test) => {
    const visitId = test.visit ? (typeof test.visit === 'object' ? test.visit.id : test.visit) : 'unknown';
    let tDate = test.created_at || test.date || test.updated_at || 'بدون_تاريخ';
    if (tDate !== 'بدون_تاريخ') tDate = tDate.split('T')[0];

    const groupId = `${visitId}_${tDate}`;

    if (!acc[groupId]) {
      acc[groupId] = {
        groupId: groupId,
        visitId: visitId,
        dateStr: tDate !== 'بدون_تاريخ' ? tDate : '',
        patientName: test.patient_name || `مريض المشفى #${visitId}`,
        tests: []
      };
    }
    acc[groupId].tests.push(test);
    return acc;
  }, {});

  const groupedRadRequests = radiologyRequests.reduce((acc, rad) => {
    const visitId = rad.visit ? (typeof rad.visit === 'object' ? rad.visit.id : rad.visit) : 'unknown';
    let tDate = rad.created_at || rad.date || rad.updated_at || 'بدون_تاريخ';
    if (tDate !== 'بدون_تاريخ') tDate = tDate.split('T')[0];

    const groupId = `${visitId}_${tDate}`;

    if (!acc[groupId]) {
      acc[groupId] = {
        groupId: groupId,
        visitId: visitId,
        dateStr: tDate !== 'بدون_تاريخ' ? tDate : '',
        patientName: rad.patient_name || `مريض المشفى #${visitId}`,
        requests: []
      };
    }
    acc[groupId].requests.push(rad);
    return acc;
  }, {});

  useEffect(() => {
    if (Object.keys(groupedLabTests).length > 0 && !selectedGroupId) {
        setSelectedGroupId(Object.keys(groupedLabTests)[0]);
    } else if (Object.keys(groupedLabTests).length === 0) {
        setSelectedGroupId(null); 
    }
  }, [groupedLabTests, selectedGroupId]);

  useEffect(() => {
    if (Object.keys(groupedRadRequests).length > 0 && !selectedRadGroupId) {
        setSelectedRadGroupId(Object.keys(groupedRadRequests)[0]);
    } else if (Object.keys(groupedRadRequests).length === 0) {
        setSelectedRadGroupId(null); 
    }
  }, [groupedRadRequests, selectedRadGroupId]);

  const handleClearStuckTests = () => {
    if(!window.confirm("⚠️ هل تريدين إخفاء جميع الطلبات القديمة من شاشتك حالياً؟ (لن يتم حذفها من النظام)")) return;

    const allVisibleLabIds = labTests.map(t => t.id);
    const updatedSent = [...sentTests, ...allVisibleLabIds];
    setSentTests(updatedSent);
    localStorage.setItem('arsn_sent_tests_final', JSON.stringify(updatedSent));

    const allVisibleRadIds = radiologyRequests.map(r => r.id);
    const updatedHiddenRads = [...hiddenRads, ...allVisibleRadIds];
    setHiddenRads(updatedHiddenRads);
    localStorage.setItem('arsn_hidden_rads', JSON.stringify(updatedHiddenRads));

    setLabTests([]);
    setRadiologyRequests([]);
    setSelectedGroupId(null);
    setSelectedRadGroupId(null);
    alert("🧹 تم ترتيب الشاشة وإخفاء الطلبات القديمة بنجاح!");
  };

  const handleInstantAutoSaveResult = async (testItem) => {
    const name = testItem.test_name.toLowerCase();
    let generatedObject = null;
    
    if (name.includes('سكر') || name.includes('sugar') || name.includes('glucose') || name.includes('hba1c')) {
      const val = Math.floor(Math.random() * (105 - 75 + 1)) + 75; 
      generatedObject = { value: `${val} mg/dL`, range: "70 - 110 mg/dL", unit: "mg/dL", status: "طبيعي / Normal" };
    } 
    else if (name.includes('كوليسترول') || name.includes('cholesterol')) {
      const val = Math.floor(Math.random() * (190 - 140 + 1)) + 140;
      generatedObject = { value: `${val} mg/dL`, range: "< 200 mg/dL", unit: "mg/dL", status: "طبيعي / Normal" };
    }
    else if (name.includes('حديد') || name.includes('iron')) {
      const val = Math.floor(Math.random() * (150 - 60 + 1)) + 60;
      generatedObject = { value: `${val} mcg/dL`, range: "50 - 175 mcg/dL", unit: "mcg/dL", status: "طبيعي / Normal" };
    }
    else if (name.includes('بول') || name.includes('urine')) {
      generatedObject = { value: "Clear / Clear Amber", range: "Clear", unit: "Physical Exam", status: "طبيعي / Normal" };
    }
    else if (name.includes('كلى') || name.includes('urea') || name.includes('creatinine') || name.includes('وظائف الكلى')) {
      const val = (Math.random() * (1.2 - 0.7) + 0.7).toFixed(2);
      generatedObject = { value: `${val} mg/dL`, range: "0.60 - 1.30 mg/dL", unit: "mg/dL", status: "طبيعي / Normal" };
    }
    else if (name.includes('cbc') || name.includes('صورة دم') || name.includes('كاملة')) {
      const val = (Math.random() * (16.0 - 13.5) + 13.5).toFixed(1);
      generatedObject = { value: `${val} g/dL`, range: "13.5 - 17.5 g/dL", unit: "g/dL", status: "طبيعي / Normal" };
    }
    else {
      const val = (Math.random() * (5.5 - 4.0) + 4.0).toFixed(1);
      generatedObject = { value: `${val} x10^6 / µL`, range: "4.0 - 5.9 x10^6 / µL", unit: "M/µL", status: "طبيعي / Normal" };
    }

    try {
      // ⚠️ التعديل هنا: نرسل 'ready' ليقبلها الجانغو
      await axios.patch(`http://127.0.0.1:8000/api/lab-tests/${testItem.id}/`, {
        result: JSON.stringify(generatedObject),
        status: 'ready'
      }, { headers });
      
      alert(`✅ [نظام ARSN] تم إدخال النتيجة بنجاح: (${generatedObject.value})`);
      setSelectedLab(null);
      fetchRequests(); 
    } catch (err) {
      alert(`❌ خطأ من السيرفر: ${JSON.stringify(err.response?.data || err.message)}`);
    }
  };

  const handleInstantAutoSaveRadiology = async (radItem) => {
    const type = (radItem.image_type || "").toLowerCase();
    
    let generatedReport = "صورة شعاعية طبيعية ولا توجد أي آفات أو تشوهات ظاهرة تدل على حالة مرضية.";
    let generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/e/ea/Hand_X-ray.jpg";

    if (type.includes('صدر') || type.includes('chest') || type.includes('سينية')) {
      generatedReport = "صورة الصدر (Chest X-Ray) سليمة. الساحتين الرئويتين صافيتين ولا يوجد ارتشاحات التهابية أو انصباب جنب. ظل القلب وضخامته ضمن الحدود الطبيعية.";
      generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/e/e3/Radiograph_of_a_human_chest.jpg";
    } else if (type.includes('دماغ') || type.includes('brain') || type.includes('ct') || type.includes('طبقي') || type.includes('محوري')) {
      generatedReport = "تصوير طبقي محوري للدماغ (Brain CT): البنى الدماغية سليمة، لا يوجد نزف أو احتشاء حديث، خط الوسط في مكانه، الجملة البطينية طبيعية الحجم.";
      generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/4/4e/Normal_CT_of_the_brain_42.jpg";
    } else if (type.includes('بطن') || type.includes('حوض') || type.includes('abdominal') || type.includes('إيكو') || type.includes('ultrasound')) {
      generatedReport = "إيكو بطن وحوض (Abdominal US): الكبد ذو حجم وحواف طبيعية، المرارة سليمة خالية من الحصيات. الكليتين والطحال ضمن الحدود الطبيعية ولا يوجد سائل حر في البطن.";
      generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/commons/c/cd/Ultrasound_of_gallbladder_with_stones.jpg";
    } else if (type.includes('عمود') || type.includes('فقري') || type.includes('mri') || type.includes('رنين') || type.includes('lumbar')) {
      generatedReport = "رنين مغناطيسي للعمود الفقري (Spine MRI): اصطفاف الفقرات طبيعي، لا يوجد انضغاط أو انزلاق غضروفي (ديسك) صريح. النخاع الشوكي بقطر وكثافة طبيعية.";
      generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/7/7b/T2_sagittal_MRI_of_the_lumbar_spine.jpg";
    } else if (type.includes('قلب') || type.includes('echo') || type.includes('دوبلر')) {
      generatedReport = "إيكو قلب (Echocardiogram): وظيفة البطين الأيسر الانقباضية طبيعية (EF: 60%). الصمامات القلبية سليمة ولا يوجد قصور أو تضيق. لا يوجد انصباب تاموري.";
      generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/8/8c/Apical_4_chamber.gif&n=-1";
    } else if (type.includes('ثدي') || type.includes('mammogram') || type.includes('mammography')) {
      generatedReport = "تصوير الثدي الشعاعي (Mammogram): النسيج الغدي سليم، لا توجد كتل مشبوهة أو تكلسات دقيقة خبيثة (BIRADS 1).";
      generatedImageUrl = "https://wsrv.nl/?url=upload.wikimedia.org/wikipedia/commons/1/14/Mammogram_showing_a_non-palpable_cancer.jpg";
    }

    setRadLoading(true);
    try {
      // ⚠️ التعديل الحاسم: أزلنا حقل status لأنه غير موجود في Radiology Model، وأرسلنا التقرير والرابط فقط
      await axios.patch(`http://127.0.0.1:8000/api/radiology/${radItem.id}/`, {
        report: generatedReport,
        image_url: generatedImageUrl
      }, { headers });
      
      alert("✅ [نظام ARSN] تم إعداد السجل الشعاعي بنجاح وإرساله للطبيب!");
      setSelectedRad(null);
      setRadiologyRequests(prev => prev.filter(r => r.id !== radItem.id));
    } catch (error) { 
      alert(`❌ فشل إعداد السجل الشعاعي: ${JSON.stringify(error.response?.data || error.message)}`); 
    } finally { 
      setRadLoading(false); 
    }
  };

  const handleSendBatchReportToDoctor = async () => {
    try {
      setLoading(true);
      
      const testsToHide = groupedLabTests[selectedGroupId]?.tests || [];
      const testIds = testsToHide.map(t => t.id);
      
      // التعديل هنا: إرسال 'ready' فقط، الجانغو سيرفض أي كلمة أخرى
      await Promise.all(testsToHide.map(async (test) => {
        let resObj = { value: "تم الفحص بنجاح", arsn_sent: true };
        if (test.result) {
            if (typeof test.result === 'object') {
                 resObj = { ...test.result, arsn_sent: true };
            } else if (typeof test.result === 'string' && test.result.startsWith('{')) {
                 try { 
                     resObj = JSON.parse(test.result); 
                     resObj.arsn_sent = true;
                 } catch(e) {}
            }
        }

        return axios.patch(`http://127.0.0.1:8000/api/lab-tests/${test.id}/`, {
          result: JSON.stringify(resObj),
          status: 'ready' // الجانغو يقبل pending و ready فقط
        }, { headers }).catch(e => console.error(e));
      }));

      // إخفاء التحاليل من المخبر فقط بعد الإرسال
      const currentSentTests = JSON.parse(localStorage.getItem('arsn_sent_tests_final')) || [];
      const updatedSent = [...new Set([...currentSentTests, ...testIds])];
      localStorage.setItem('arsn_sent_tests_final', JSON.stringify(updatedSent));
      setSentTests(updatedSent);
      
      setLabTests(prevLabs => prevLabs.filter(lab => !testIds.includes(lab.id)));

      alert(`🚀 [نظام ARSN] تم إرسال التقرير لعيادة الطبيب، وتم إغلاق الملف بنجاح!`);
      
      setPreviewDocument(null);
      setSelectedGroupId(null);
      
    } catch (err) {
      alert(`⚠️ حدث خطأ أثناء الاتصال بالسيرفر.`);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans text-right" dir="rtl">
      <header className="flex flex-col md:flex-row justify-between items-center bg-white p-6 rounded-[2rem] shadow-sm mb-10 border-r-8 border-emerald-500 gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tighter">
            {userRole === 'radio_tech' ? 'قسم التصوير الشعاعي 🩻' : userRole === 'lab_tech' ? 'قسم المختبر الطبي 🧪' : 'قسم المختبر والتصوير 🧪🩻'}
          </h1>
          <p className="text-slate-500 text-sm mt-1 font-medium">لوحة الفني المختص</p>
        </div>
        
        <div className="flex flex-wrap items-center bg-slate-100 p-1.5 rounded-2xl gap-2">
          {(userRole === 'lab_tech' || userRole === 'admin') && (
            <button onClick={() => setActiveTab('lab')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${activeTab === 'lab' ? 'bg-emerald-600 text-white shadow-md' : 'text-slate-500 hover:bg-white'}`}>
              التحاليل المخبرية ({Object.values(groupedLabTests).reduce((sum, group) => sum + group.tests.length, 0)})
            </button>
          )}
          {(userRole === 'radio_tech' || userRole === 'admin') && (
            <button onClick={() => setActiveTab('radiology')} className={`px-6 py-2 rounded-xl text-xs font-black transition-all ${activeTab === 'radiology' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-500 hover:bg-white'}`}>
              الأشعة والتصوير ({Object.values(groupedRadRequests).reduce((sum, group) => sum + group.requests.length, 0)})
            </button>
          )}

          {(activeTab === 'lab' && labTests.length > 0) || (activeTab === 'radiology' && radiologyRequests.length > 0) ? (
            <button 
              onClick={handleClearStuckTests} 
              className="px-4 py-2 bg-rose-100 hover:bg-rose-200 text-rose-600 border border-rose-200 rounded-xl text-xs font-black transition-all shadow-sm flex items-center gap-1"
            >
              🧹 إخفاء الطلبات القديمة
            </button>
          ) : null}
        </div>
      </header>

      {loading ? <p className="text-center text-slate-400 font-bold mt-10 animate-pulse">⏳ جاري المعالجة...</p> : (
        <div className="bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100">
          
          {/* 🟢 قسم التحاليل */}
          {activeTab === 'lab' && (userRole === 'lab_tech' || userRole === 'admin') && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              <div className="lg:col-span-1 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                <h3 className="text-sm font-black text-slate-600 mb-4 flex items-center gap-2">
                  <span className="w-2 h-5 bg-emerald-500 rounded-full"></span>
                  باقات التحاليل الواردة (مفروزة)
                </h3>
                <div className="space-y-3">
                  {Object.values(groupedLabTests).length === 0 ? (
                    <p className="text-center text-slate-400 py-6 text-xs italic">لا توجد طلبات تحاليل واردة حالياً.</p>
                  ) : (
                    Object.values(groupedLabTests).map((group) => (
                      <div 
                        key={group.groupId}
                        onClick={() => setSelectedGroupId(group.groupId)}
                        className={`p-4 rounded-2xl cursor-pointer transition-all border-2 ${
                          selectedGroupId === group.groupId ? 'border-emerald-500 bg-emerald-50/60 shadow-md' : 'border-white bg-white hover:bg-slate-100 shadow-sm'
                        }`}
                      >
                        <p className="font-black text-slate-800 text-base">{group.patientName}</p>
                        {group.dateStr && <p className="text-[10px] text-slate-500 font-bold mt-1">📅 دفعة تاريخ: {group.dateStr}</p>}
                        
                        <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-50">
                          <span className="text-[9px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-black">
                            الفحوصات: {group.tests.length}
                          </span>
                          <span className={`text-[9px] px-2.5 py-1 rounded-full font-black ${
                            group.tests.some(t => t.status === 'pending') ? 'bg-amber-100 text-amber-700 animate-pulse' : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {group.tests.some(t => t.status === 'pending') ? '⏳ قيد المعالجة' : '✅ جاهز للإرسال'}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 space-y-4">
                {selectedGroupId && groupedLabTests[selectedGroupId] ? (
                  <div className="animate-in fade-in duration-300">
                    <div className="bg-emerald-50 text-emerald-800 p-5 rounded-2xl border border-emerald-100 mb-6 flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-black">🧪 إدارة تحاليل: {groupedLabTests[selectedGroupId].patientName}</h3>
                        <p className="text-xs font-bold mt-1 opacity-80">تعرض هذه الشاشة التحاليل التابعة لدفعة محددة فقط.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {groupedLabTests[selectedGroupId].tests.map(test => {
                        const isReady = test.status === 'ready' || test.status === 'completed' || (test.result && test.result.includes('arsn_sent'));
                        let displayVal = test.result;
                        if (isReady && test.result && test.result.startsWith('{')) {
                          try { displayVal = JSON.parse(test.result).value; } catch(e) {}
                        }

                        return (
                          <div key={test.id} className="p-5 bg-white rounded-2xl border border-slate-100 shadow-sm flex justify-between items-center hover:shadow-md transition-all">
                            <div>
                              <p className="font-black text-slate-800 text-base">{test.test_name}</p>
                              <p className={`text-xs mt-2 font-black ${isReady ? 'text-emerald-600' : 'text-amber-500 animate-pulse'}`}>
                                {isReady ? `✅ جاهز: ${displayVal}` : '⏳ بانتظار إدخال النتيجة'}
                              </p>
                            </div>
                            <div className="flex gap-1.5">
                              {isReady ? (
                                <div className="flex gap-1.5">
                                  <button onClick={() => setPreviewDocument(test)} className="bg-purple-600 hover:bg-purple-700 text-white px-3.5 py-2 rounded-xl text-xs font-black transition shadow-md">🖨️ التقرير الموحد</button>
                                </div>
                              ) : (
                                <button onClick={() => setSelectedLab(test)} className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-black hover:bg-emerald-700 transition shadow-md">إدخال النتيجة 📑</button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-24 text-slate-300 font-bold bg-slate-50/50 rounded-[2rem] border-2 border-dashed border-slate-200">
                    <span className="text-5xl mb-2">🧪</span>
                    <span className="text-sm">يرجى اختيار باقة مريض من القائمة اليمنى لعرض تحاليله</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 🟢 قسم الأشعة المحدث */}
          {activeTab === 'radiology' && (userRole === 'radio_tech' || userRole === 'admin') && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              
              <div className="lg:col-span-1 bg-slate-50 p-6 rounded-[2rem] border border-slate-100">
                <h3 className="text-sm font-black text-slate-600 mb-4 flex items-center gap-2">
                  <span className="w-2 h-5 bg-indigo-500 rounded-full"></span>
                  باقات الأشعة الواردة (مفروزة)
                </h3>
                <div className="space-y-3">
                  {Object.values(groupedRadRequests).length === 0 ? (
                    <p className="text-center text-slate-400 py-6 text-xs italic">لا توجد طلبات أشعة واردة حالياً.</p>
                  ) : (
                    Object.values(groupedRadRequests).map((group) => (
                      <div 
                        key={group.groupId}
                        onClick={() => setSelectedRadGroupId(group.groupId)}
                        className={`p-4 rounded-2xl cursor-pointer transition-all border-2 ${
                          selectedRadGroupId === group.groupId ? 'border-indigo-500 bg-indigo-50/60 shadow-md' : 'border-white bg-white hover:bg-slate-100 shadow-sm'
                        }`}
                      >
                        <p className="font-black text-slate-800 text-base">{group.patientName}</p>
                        {group.dateStr && <p className="text-[10px] text-slate-500 font-bold mt-1">📅 دفعة تاريخ: {group.dateStr}</p>}
                        
                        <div className="flex justify-between items-center mt-3 pt-2 border-t border-slate-50">
                          <span className="text-[9px] bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full font-black">
                            الصور المطلوبة: {group.requests.length}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="lg:col-span-2 space-y-4">
                {selectedRadGroupId && groupedRadRequests[selectedRadGroupId] ? (
                  <div className="animate-in fade-in duration-300">
                    <div className="bg-indigo-50 text-indigo-800 p-5 rounded-2xl border border-indigo-100 mb-6 flex justify-between items-center">
                      <div>
                        <h3 className="text-xl font-black">🩻 إدارة صور الأشعة: {groupedRadRequests[selectedRadGroupId].patientName}</h3>
                        <p className="text-xs font-bold mt-1 opacity-80">تعرض هذه الشاشة صور الأشعة التابعة لدفعة محددة فقط.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {groupedRadRequests[selectedRadGroupId].requests.map(rad => {
                        const isPending = !rad.report || rad.report === 'null' || rad.report === 'None' || rad.report.includes('انتظار');
                        const reportTextDisplay = rad.report && rad.report !== "null" && rad.report !== "None" ? rad.report : "قيد الانتظار وتجهيز الصورة بالقسم";

                        return (
                          <div key={rad.id} className="p-5 bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all gap-4">
                            <div>
                              <p className="font-black text-slate-800 text-base">{rad.image_type || "طلب تصوير شعاعي داخلي"}</p>
                              <p className={`text-xs mt-2 font-black ${isPending ? 'text-amber-500 animate-pulse' : 'text-slate-600'}`}>
                                {isPending ? `⏳ حالة الطلب: ${reportTextDisplay}` : `📄 تم إعداد التقرير بنجاح`}
                              </p>
                            </div>
                            <div className="flex gap-2 w-full">
                              {!isPending ? (
                                <button className="w-full bg-slate-200 text-slate-500 px-3 py-2 rounded-xl text-xs font-black shadow-sm cursor-not-allowed">تم الإرسال مسبقاً ✔️</button>
                              ) : (
                                <button onClick={() => setSelectedRad(rad)} className="w-full bg-indigo-600 text-white px-3 py-2 rounded-xl text-xs font-black hover:bg-indigo-700 transition shadow-md">توليد وإرسال الصورة 🩻</button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-24 text-slate-300 font-bold bg-slate-50/50 rounded-[2rem] border-2 border-dashed border-slate-200">
                    <span className="text-5xl mb-2">🩻</span>
                    <span className="text-sm">يرجى اختيار باقة مريض من القائمة اليمنى لعرض طلبات الأشعة</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedLab && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl max-w-md w-full border border-slate-100">
            <h3 className="text-2xl font-black mb-4 text-slate-800 text-center">اعتماد نتيجة التحليل المخبري</h3>
            <p className="font-bold text-center text-emerald-600 text-xs bg-emerald-50 py-2.5 rounded-xl mb-6">التحليل المطلوب: {selectedLab.test_name}</p>
            <div className="space-y-4">
              <button onClick={() => handleInstantAutoSaveResult(selectedLab)} className="w-full bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-4 rounded-2xl font-black text-sm shadow-md hover:opacity-90 transition-all flex items-center justify-center gap-2">
                🧪 ضغطة واحدة لإدخال النتيجة تلقائياً
              </button>
              <button onClick={() => setSelectedLab(null)} className="w-full bg-slate-100 text-slate-400 py-3.5 rounded-2xl font-black hover:bg-slate-200 transition-all text-xs">إلغاء وتراجع</button>
            </div>
          </div>
        </div>
      )}

      {selectedRad && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-6" dir="rtl">
          <div className="bg-white p-10 rounded-[3rem] shadow-2xl max-w-md w-full border border-slate-100">
            <h3 className="text-2xl font-black mb-4 text-slate-800 text-center">اعتماد السجل الشعاعي</h3>
            <p className="font-bold text-center text-indigo-600 text-xs bg-indigo-50 py-2.5 rounded-xl mb-6">الصورة المطلوبة: {selectedRad.image_type || "تصوير شعاعي"}</p>
            <div className="space-y-4">
              <button 
                onClick={() => handleInstantAutoSaveRadiology(selectedRad)} 
                disabled={radLoading}
                className="w-full bg-gradient-to-r from-indigo-600 to-blue-500 text-white py-4 rounded-2xl font-black text-sm shadow-md hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {radLoading ? 'جاري التوليد والرفع... ⏳' : '🩻 ضغطة واحدة لتوليد الصورة وإرسالها'}
              </button>
              <button onClick={() => setSelectedRad(null)} className="w-full bg-slate-100 text-slate-400 py-3.5 rounded-2xl font-black hover:bg-slate-200 transition-all text-xs">إلغاء وتراجع</button>
            </div>
          </div>
        </div>
      )}

      {previewDocument && (() => {
        const activeTestsForGroup = groupedLabTests[selectedGroupId]?.tests || [previewDocument];
        const allVisitReadyTests = activeTestsForGroup.filter(t => t.status === 'ready' || t.status === 'completed' || (t.result && t.result.includes('arsn_sent')));
        const currentPatientName = previewDocument.patient_name || `مريض المشفى`;

        return (
          <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[100] overflow-y-auto flex justify-center items-start p-4 py-10" dir="rtl">
            <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl max-w-2xl w-full border border-slate-100 mx-auto mt-8 mb-auto animate-in zoom-in-95 duration-200">
              <div id="arsn-print-area" className="border-4 border-double border-slate-300 p-8 rounded-3xl bg-white relative text-right">
                <div className="flex justify-between items-center border-b-2 border-slate-200 pb-6 mb-6">
                  <div>
                    <h2 className="text-4xl font-black tracking-tight"><span className="text-purple-600">AR</span><span className="text-blue-500">SN</span></h2>
                    <p className="text-[10px] font-bold text-slate-400 mt-1">مشفى الرعاية والمنظومة الطبية الذكية</p>
                  </div>
                  <div className="text-left">
                    <p className="font-black text-sm text-slate-700">تقرير المختبرات الطبي للتحاليل</p>
                    <p className="text-[10px] font-bold text-slate-400 mt-0.5">Laboratory Medical Report</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl text-xs font-bold text-slate-600 mb-8 border border-slate-100">
                  <p className="col-span-2">👤 اسم المريض الكامل: <span className="text-slate-800 font-black">{currentPatientName}</span></p>
                  <p>📅 تاريخ الفحص والاعتماد: <span className="text-slate-800 font-black">{new Date().toLocaleDateString('ar-SY')}</span></p>
                  <p>🧪 باقة الفحوصات: <span className="text-purple-600 font-black">{allVisitReadyTests.length} تحليل (مدمج للدفعة الحالية)</span></p>
                </div>

                <table className="w-full text-right border-collapse text-xs mb-10">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700 font-black border-b border-slate-200">
                      <th className="p-3 rounded-r-xl">اسم التحليل المخبري</th>
                      <th className="p-3">النتيجة الحالية (Result)</th>
                      <th className="p-3">المجال الطبيعي السليم</th>
                      <th className="p-3 rounded-l-xl">التقييم (Status)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allVisitReadyTests.map((testItem) => {
                      let docData = { value: testItem.result, range: "حسب الفحص", status: "طبيعي" };
                      if (testItem.result && typeof testItem.result === 'string' && testItem.result.startsWith('{')) {
                        try { docData = JSON.parse(testItem.result); } catch(e) {}
                      }
                      return (
                        <tr key={testItem.id} className="border-b border-slate-100 font-bold text-slate-700 hover:bg-slate-50/50">
                          <td className="p-4 text-slate-900 font-black">{testItem.test_name}</td>
                          <td className="p-4 text-blue-600 font-black text-sm">{docData.value}</td>
                          <td className="p-4 text-slate-400 font-medium">{docData.range}</td>
                          <td className="p-4"><span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full font-black text-[10px]">{docData.status || "طبيعي"}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex gap-3 mt-6">
                <button 
                  onClick={() => handleSendBatchReportToDoctor()} 
                  className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 hover:opacity-90 text-white font-black py-3.5 rounded-2xl shadow-lg text-xs transition-all active:scale-[0.99]"
                >
                  📬 إرسال هذه الدفعة وإغلاق باقة المريض فوراً
                </button>
                <button onClick={() => setPreviewDocument(null)} className="bg-slate-100 hover:bg-slate-200 text-slate-500 font-black px-6 py-3.5 rounded-2xl text-xs transition-all">إغلاق النافذة</button>
              </div>

            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default TechnicianDashboard;