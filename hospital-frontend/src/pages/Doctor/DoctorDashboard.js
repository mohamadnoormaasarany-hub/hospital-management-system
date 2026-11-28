import React, { useState, useEffect } from 'react';
import axios from 'axios';

const DoctorDashboard = () => {
  const [appointments, setAppointments] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [vitals, setVitals] = useState(null); 
  const [history, setHistory] = useState([]); 
  const [diagnosis, setDiagnosis] = useState('');
  const [prescription, setPrescription] = useState(''); 
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  
  const [selectedHistory, setSelectedHistory] = useState(null);
  
  const [patientLabTests, setPatientLabTests] = useState([]);
  const [patientRadiology, setPatientRadiology] = useState([]);

  const [showOpModal, setShowOpModal] = useState(false);
  const [allRooms, setAllRooms] = useState([]);
  const [anesthesiologists, setAnesthesiologists] = useState([]);
  const [patientOperations, setPatientOperations] = useState([]);
  const [newOp, setNewOp] = useState({
    operation_name: '',
    operation_date: '',
    room: '',
    anesthesiologist: '',
    anesthesia_type: 'عام'
  });
  // 🟢 أضف هذا السطر تحت سطر حالة showUnifiedReportModal مباشرة في الأعلى
const [currentReportVisitId, setCurrentReportVisitId] = useState(null);

  // 🟢 1. تعريف حالات التحكم بالقوائم المنسدلة الجديدة للتحاليل والأشعة
  const [selectedRadioScan, setSelectedRadioScan] = useState('');
  const [currentVisitId, setCurrentVisitId] = useState(null); // لربط التحاليل بالزيارة الحالية
  // 🟢 الحالات الجديدة لدعم إدخال تحاليل وأشعة متعددة بطلب واحد
  const [showLabModal, setShowLabModal] = useState(false);
  const [showRadioModal, setShowRadioModal] = useState(false);

  const [currentLabInput, setCurrentLabInput] = useState(''); // النص الحالي المكتوب للتحليل
  const [selectedLabList, setSelectedLabList] = useState([]);  // مصفوفة التحاليل المضافة للطلب

  const [currentRadioInput, setCurrentRadioInput] = useState(''); // النص الحالي المكتوب للأشعة
  const [selectedRadioList, setSelectedRadioList] = useState([]);  // مصفوفة الأشعة المضافة للطلب
  
  // 🟢 حالة جديدة كلياً لفتح ومعاينة وثيقة المختبر الموحدة داخل عيادة الطبيب إلكترونياً
  const [showUnifiedReportModal, setShowLabReportModal] = useState(false);
// 🟢 أضف هذا السطر تحت سطر حالة showUnifiedReportModal مباشرة في الأعلى
  const [selectedRadioReport, setSelectedRadioReport] = useState(null);
  // 📋 2. مصفوفات البيانات الطبية الواقعية الجاهزة للمناقشة
  const realisticLabTests = [
      { id: 'CBC', name: 'صورة دم كاملة (CBC)' },
      { id: 'FBS', name: 'سكر الدم الصائم (FBS)' },
      { id: 'HbA1c', name: 'السكر التراكمي (HbA1c)' },
      { id: 'Kidney', name: 'وظائف الكلى (Urea / Creatinine)' },
      { id: 'Liver', name: 'وظائف الكبد (ALT / AST)' },
      { id: 'Lipids', name: 'شحوم وكوليسترول كامل (Lipid Profile)' },
      { id: 'TSH', name: 'هرمون الغدة الدرقية (TSH)' },
      { id: 'CRP', name: 'مؤشر الالتهابات العام (CRP)' },
      { id: 'Urine', name: 'تحليل بول مجهري شامل (Urinalysis)' },
  ];

  const realisticRadioScans = [
      { id: 'Chest_XRay', name: 'أشعة سينية للصدر (Chest X-Ray)' },
      { id: 'Abdominal_US', name: 'إيكو بطن وحوض (Abdominal Ultrasound)' },
      { id: 'Brain_CT', name: 'تصوير طبقي محوري للدماغ (Brain CT Scan)' },
      { id: 'Lumbar_MRI', name: 'رنين مغناطيسي للعمود الفقري (Lumbar MRI)' },
      { id: 'Echo', name: 'إيكو قلب ملون ودوبلر (Echocardiography)' },
      { id: 'Mammogram', name: 'تصوير الثدي الشعاعي (Mammography)' },
  ];

  const token = localStorage.getItem('token');
  const doctorId = localStorage.getItem('doctor_id'); 
  const headers = { Authorization: 'Bearer ' + token };

  useEffect(() => {
    fetchReadyAppointments();
  }, [doctorId]);

  const fetchReadyAppointments = () => {
    if (doctorId) {
      axios.get(`http://127.0.0.1:8000/api/appointments/?doctor=${doctorId}&status=ready`, { headers })
        .then(res => setAppointments(res.data))
        .catch(err => console.error("Error fetching doctor appointments", err));
    }
  };

  const refreshPatientTests = async (patientId, visitId = currentVisitId) => {
    try {
      const [labRes, radRes, visitsRes, opsRes, roomsRes] = await Promise.all([
        axios.get(`http://127.0.0.1:8000/api/lab-tests/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/radiology/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/visits/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/operations/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/rooms/`, { headers }) 
      ]);

      setAllRooms(roomsRes.data);

      // ⚠️ التعديل الجوهري 1: جلب الزيارة المرتبطة بالموعد الحالي فقط لتصفير الشاشة
      const activeVisitIds = visitsRes.data
        .filter(v => v.appointment === selectedPatient?.appointmentId)
        .map(v => v.id);

      if (visitId && !activeVisitIds.includes(visitId)) {
        activeVisitIds.push(visitId);
      }

      // ⚠️ التعديل الجوهري 2: عرض الفحوصات المرتبطة بهذه الزيارة حصراً
      setPatientLabTests(labRes.data.filter(item => activeVisitIds.includes(item.visit)));
      setPatientRadiology(radRes.data.filter(item => activeVisitIds.includes(item.visit)));

      // إبقاء العمليات الجراحية المجدولة تظهر للمريض
      setPatientOperations(opsRes.data.filter(op => op.patient === patientId && op.status === 'scheduled'));
    } catch (err) {
      console.error("خطأ أثناء تحديث الفحوصات اللحظية:", err);
    }
  };
  const viewPatientRecord = async (appointment) => {
    setVitals(null);
    setHistory([]);
    setDiagnosis('');
    setPrescription('');
    setPatientLabTests([]);
    setPatientRadiology([]);
    setPatientOperations([]);
    setCurrentVisitId(null);
    
    const patientObj = {
      appointmentId: appointment.id,
      id: appointment.patient,
      name: appointment.patient_name || "مريض",
      email: appointment.patient_email || "لا يوجد بريد",
      gender: appointment.patient_gender,
      age: calculateAge(appointment.patient_birth_date),
      reason: appointment.reason || "لا توجد ملاحظات من المريض"
    };
    
    setSelectedPatient(patientObj);
    setLoading(true);

    try {
      const [vitalsRes, historyRes, labRes, radRes, visitsRes, opsRes, roomsRes, doctorsRes] = await Promise.all([
        axios.get(`http://127.0.0.1:8000/api/vital-signs/?appointment=${appointment.id}`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/medical-reports/?patient=${patientObj.id}`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/lab-tests/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/radiology/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/visits/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/operations/`, { headers }),
        axios.get(`http://127.0.0.1:8000/api/rooms/`, { headers }), 
        axios.get('http://127.0.0.1:8000/api/doctors/', { headers }) 
      ]);
      
      setVitals(vitalsRes.data[0] || null); 
      setHistory(historyRes.data);
      setAllRooms(roomsRes.data);
      
      setAnesthesiologists(doctorsRes.data.filter(d => 
        d.specialty?.includes('تخدير') || d.specialty?.includes('Anesthesia') || d.specialty?.includes('مخدر')
      ));
      
      const exactVisit = visitsRes.data.find(v => v.appointment === appointment.id) || visitsRes.data.filter(v => v.patient === patientObj.id).reverse()[0];
      if (exactVisit) {
          setCurrentVisitId(exactVisit.id);
      }

      const patientVisitIds = visitsRes.data.filter(v => v.patient === patientObj.id).map(v => v.id);

      setPatientLabTests(labRes.data.filter(item => 
        item.patient_id === patientObj.id || 
        item.visit_info?.patient === patientObj.id ||
        patientVisitIds.includes(item.visit)
      ));
      
      setPatientRadiology(radRes.data.filter(item => 
        item.patient_id === patientObj.id || 
        item.visit_info?.patient === patientObj.id ||
        patientVisitIds.includes(item.visit)
      ));

      setPatientOperations(opsRes.data.filter(op => op.patient === patientObj.id));
      
      setShowModal(true); 
    } catch (err) {
      alert("خطأ في جلب السجل الطبي الشامل.. يرجى المحاولة مرة أخرى");
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmLab = async (e) => {
    e.preventDefault();
    if (selectedLabList.length === 0) return alert("يرجى إضافة تحليل واحد على الأقل إلى القائمة قبل الإرسال!");
    
    try {
        setLoading(true);
        let activeVisitId = currentVisitId;

        // 🟢 الأتمتة الذكية: إذا لم يكن هناك زيارة للمريض، قم بإنشائها فوراً في الخلفية
        if (!activeVisitId) {
            const newVisitRes = await axios.post('http://127.0.0.1:8000/api/visits/', {
                patient: selectedPatient.id,
                appointment: selectedPatient.appointmentId
            }, { headers });
            
            activeVisitId = newVisitRes.data.id;
            setCurrentVisitId(activeVisitId); // حفظها للطلبات القادمة
        }

        // 🟢 إرسال التحاليل وربطها برقم الزيارة (القديم أو المولد للتو)
        await Promise.all(selectedLabList.map(testName => {
            return axios.post('http://127.0.0.1:8000/api/lab-tests/', {
                visit: activeVisitId,
                test_name: testName, 
                status: 'pending'
            }, { headers });
        }));

        alert(`✅ تم إرسال (${selectedLabList.length}) طلبات تحاليل بنجاح إلى قسم المختبر!`);
        setShowLabModal(false);
        setSelectedLabList([]); 
        setCurrentLabInput('');
        refreshPatientTests(selectedPatient.id);
    } catch (err) {
        console.error("Backend Error:", err.response?.data);
        let errorMsg = "❌ فشل إرسال التحاليل (خطأ 400).";
        if (err.response && err.response.data) {
            errorMsg += "\n\nالسبب من السيرفر: " + JSON.stringify(err.response.data);
        }
        alert(errorMsg);
    } finally {
        setLoading(false);
    }
  };

  const handleConfirmRadio = async (e) => {
    e.preventDefault();
    if (selectedRadioList.length === 0) return alert("يرجى إضافة صورة أشعة واحدة على الأقل إلى القائمة!");

    try {
        setLoading(true);
        let activeVisitId = currentVisitId;

        // 🟢 الأتمتة الذكية: إنشاء زيارة تلقائياً للأشعة إذا لم تكن موجودة
        if (!activeVisitId) {
            const newVisitRes = await axios.post('http://127.0.0.1:8000/api/visits/', {
                patient: selectedPatient.id,
                appointment: selectedPatient.appointmentId
            }, { headers });
            
            activeVisitId = newVisitRes.data.id;
            setCurrentVisitId(activeVisitId);
        }

        // 🟢 إرسال طلبات الأشعة
        await Promise.all(selectedRadioList.map(scanName => {
            return axios.post('http://127.0.0.1:8000/api/radiology/', {
                visit: activeVisitId,
                image_type: scanName, 
                report: 'قيد الانتظار وتجهيز الصورة' 
            }, { headers });
        }));

        alert(`✅ تم إرسال (${selectedRadioList.length}) طلبات تصوير شعاعي بنجاح إلى قسم الأشعة!`);
        setShowRadioModal(false);
        setSelectedRadioList([]); 
        setCurrentRadioInput('');
        
        if (typeof refreshPatientTests === 'function') {
            refreshPatientTests(selectedPatient.id);
        }
    } catch (err) {
        console.error("Backend Error:", err.response?.data);
        let errorMsg = "❌ فشل إرسال الأشعة (خطأ 400).";
        if (err.response && err.response.data) {
            errorMsg += "\n\nالسبب من السيرفر: " + JSON.stringify(err.response.data);
        }
        alert(errorMsg);
    } finally {
        setLoading(false);
    }
  };
  const getCurrentDateTime = () => {
    const now = new Date();
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    return now.toISOString().slice(0, 16);
  };

  const handleRequestOperation = () => {
    setNewOp({ operation_name: '', operation_date: '', room: '', anesthesiologist: '', anesthesia_type: 'عام' });
    setShowOpModal(true);
  };

  const handleSaveOperation = async (e) => {
    e.preventDefault();

    const validNameRegex = /^[\u0600-\u06FF\s]+$/; 
    if (!validNameRegex.test(newOp.operation_name) || /(.)\1{2,}/.test(newOp.operation_name) || newOp.operation_name.trim().length < 4) {
      alert("❌ عذراً، يرجى إدخال اسم عملية جراحية طبي وصحيح (باللغة العربية فقط وبدون تكرار عشوائي للأحرف).");
      return; 
    }

    const medicalKeywords = [
      'استئصال', 'تنظير', 'عملية', 'زراعة', 'تبديل', 'ترقيع', 'خياطة', 
      'تثبيت', 'سحب', 'قسطرة', 'ولادة', 'تصحيح', 'توسيع', 'تطعيم', 
      'بتر', 'تفتيت', 'علاج', 'ترميم', 'شفط', 'تركيب', 'قيصرية', 'ديسك', 'تجميل',
      'خزعة', 'بضع', 'فغر', 'رأب', 'قص', 'إصلاح', 'استخراج', 'غسيل', 'دعامة', 
      'صمام', 'منظار', 'حقن', 'تفريغ', 'ربط', 'استرداد', 'رفع', 'تقويم', 
      'تصوير', 'قلب', 'مخ', 'عصب', 'معدة', 'قولون', 'مرارة', 'زائدة', 
      'كبد', 'كلية', 'عظم', 'مفصل', 'رحم', 'مبيض', 'بروستات', 'ورم', 
      'غدة', 'لوزتين', 'عين', 'ساد', 'ليزر', 'ليزك', 'انحراف', 'جراحة', 'جراحي', 'شبكية'
    ];
    
    const isRealOperation = medicalKeywords.some(keyword => newOp.operation_name.includes(keyword));
    if (!isRealOperation) {
      alert("❌ عذراً، هذا الاسم لا يبدو كعملية جراحية حقيقية!\nيجب أن يحتوي الوصف على مصطلح طبي (مثل: استئصال، تنظير، زراعة، قسطرة، عملية... إلخ).");
      return; 
    }

    const selectedDate = new Date(newOp.operation_date);
    if (selectedDate < new Date()) {
      alert("❌ عذراً، لا يمكن جدولة عملية جراحية في تاريخ أو وقت مضى!");
      return;
    }

    try {
      await axios.post('http://127.0.0.1:8000/api/operations/', {
        patient: selectedPatient.id,
        doctor: doctorId,
        operation_name: newOp.operation_name,
        operation_date: newOp.operation_date,
        room: newOp.room ? parseInt(newOp.room) : null,
        anesthesiologist: newOp.anesthesiologist ? parseInt(newOp.anesthesiologist) : null,
        anesthesia_type: newOp.anesthesia_type,
        status: 'scheduled'
      }, { headers });

      alert(`🏥 تم جدولة عملية (${newOp.operation_name}) وحجز الغرفة وتكليف طاقم التخدير بنجاح!`);
      setShowOpModal(false);
      refreshPatientTests(selectedPatient.id);
    } catch (err) {
      alert("❌ فشل جدولة العمل الجراحي، يرجى التأكد من ملء جميع الاختيارات وصيغة التاريخ.");
    }
  };

  const saveDiagnosis = async (e) => {
    e.preventDefault();
    if (loading) return; 
    setLoading(true);

    try {
      await axios.post('http://127.0.0.1:8000/api/medical-reports/', {
        patient: selectedPatient.id,
        appointment: selectedPatient.appointmentId,
        diagnosis: diagnosis,
        prescription_note: prescription
      }, { headers });
      
      await axios.patch(`http://127.0.0.1:8000/api/appointments/${selectedPatient.appointmentId}/`, { status: 'completed' }, { headers });
      
      alert('✅ تم اعتماد السجل الطبي للمريض، وحفظ الوصفة العلاجية، وإنهاء الجلسة بنجاح!');
      setShowModal(false); 
      fetchReadyAppointments(); 
    } catch (error) { 
      alert("فشل اعتماد السجل الطبي بسبب تعارض في البيانات.");
    } finally { setLoading(false); } 
  };

  const calculateAge = (birthDate) => {
    if (!birthDate) return "غير محدد";
    const today = new Date();
    const birth = new Date(birthDate);
    let age = today.getFullYear() - birth.getFullYear();
    return age + " سنة";
  };

  const handleCancelSentLab = async (testId) => {
    if (!window.confirm("⚠️ هل أنت متأكد من إلغاء وسحب هذا الطلب المخبري نهائياً؟")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/lab-tests/${testId}/`, { headers });
      alert("🗑️ تم سحب وإلغاء طلب التحليل بنجاح.");
      if (typeof refreshPatientTests === 'function' && selectedPatient?.id) {
        refreshPatientTests(selectedPatient.id);
      }
    } catch (error) {
      alert("❌ فشل إلغاء طلب التحليل.");
    }
  };

  const handleCancelSentRadio = async (radId) => {
    if (!window.confirm("⚠️ هل أنت متأكد من إلغاء وسحب طلب الأشعة هذا؟")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/radiology/${radId}/`, { headers });
      alert("🗑️ تم سحب وإلغاء طلب الأشعة بنجاح.");
      if (typeof refreshPatientTests === 'function' && selectedPatient?.id) {
        refreshPatientTests(selectedPatient.id);
      }
    } catch (error) {
      alert("❌ فشل إلغاء طلب الأشعة.");
    }
  };

  const handleCancelSentOperation = async (opId) => {
    if (!window.confirm("⚠️ هل أنت متأكد من إلغاء وسحب طلب العمل الجراحي هذا؟ سيتم تحرير الصالة تلقائياً.")) return;
    try {
      await axios.delete(`http://127.0.0.1:8000/api/operations/${opId}/`, { headers });
      alert("🗑️ تم إلغاء وسحب طلب العملية الجراحية بنجاح، وتحرير صالة العمليات فوراً!");
      if (typeof refreshPatientTests === 'function' && selectedPatient?.id) {
        refreshPatientTests(selectedPatient.id);
      }
      if (typeof fetchReadyAppointments === 'function') {
        fetchReadyAppointments();
      }
    } catch (error) {
      alert("❌ فشل إلغاء طلب العملية.");
    }
  };
  // 🟢 اصق هذا التجميع فوق سطر الـ return ( للملف مباشرة
  // 🟢 هندسة وتجميع باقات التحاليل الجاهزة. 
  // سنقوم بتجميع التحاليل الـ 'ready' (الجديدة التي لم يُعاينها الطبيب بعد) في مجموعة،
  // والتحاليل الـ 'completed' (القديمة التي تمت معاينتها) في مجموعات منفصلة.
  // 🟢 هندسة وتجميع التحاليل بذكاء لفصل "الجديد" (ready) عن "القديم/المؤرشف" (completed)
  // 🧠 التعديل الجذري: تجميع التحاليل للطبيب بناءً على الزيارة + الحالة + تاريخ الطلب لكي تظهر الدفعات بـزر منفصل!
  const readyLabTestsGrouped = patientLabTests
    .filter(t => t.status === 'ready' || t.status === 'completed')
    .reduce((acc, test) => {
      const vId = test.visit || 'unknown';
      let tDate = 'بدون_تاريخ';
      if (test.created_at) tDate = test.created_at.split('T')[0];
      else if (test.date) tDate = test.date.split('T')[0];
      else if (test.updated_at) tDate = test.updated_at.split('T')[0];

      // دمج حالة التحليل مع رقم الزيارة مع تاريخ الطلب لخلق عزل كامل للدفعات
      const groupId = test.status === 'ready' ? `new_${vId}_${tDate}` : `old_${vId}_${tDate}`;
      
      if (!acc[groupId]) acc[groupId] = {
          visitId: vId,
          dateStr: tDate !== 'بدون_تاريخ' ? tDate : '',
          status: test.status,
          tests: []
      };
      acc[groupId].tests.push(test);
      return acc;
    }, {});
  return (
    <div className="min-h-screen bg-slate-50 p-8 font-sans text-right" dir="rtl">
      <header className="flex justify-between items-center bg-white p-6 rounded-[2rem] shadow-sm mb-10 border-r-8 border-indigo-600">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tighter">بوابة الطبيب المختص</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-left font-black text-indigo-600">
             {localStorage.getItem('full_name')}
          </div>
          <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-2xl">👨‍⚕️</div>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 bg-white p-8 rounded-[2.5rem] shadow-xl border border-slate-100">
          <h2 className="text-xl font-bold mb-6 text-slate-700 flex items-center gap-3">
            <span className="w-2 h-8 bg-indigo-500 rounded-full animate-pulse"></span>
            قائمة الانتظار (جاهز للفحص)
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {appointments.map(app => (
              <div key={app.id} className="flex justify-between items-center p-6 bg-indigo-50/30 rounded-3xl border-2 border-transparent hover:border-indigo-400 transition-all group">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm">👤</div>
                  <div>
                    <p className="font-black text-slate-800">{app.patient_name}</p>
                    <p className="text-[10px] text-emerald-600 font-black">جاهز للتشخيص </p>
                  </div>
                </div>
                <button onClick={() => viewPatientRecord(app)} className="bg-indigo-600 text-white px-6 py-3 rounded-2xl font-black hover:bg-indigo-700 transition shadow-lg shadow-indigo-100">بدء الفحص 🩺</button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-gradient-to-br from-indigo-600 to-indigo-800 p-8 rounded-[2rem] text-white shadow-xl">
            <p className="opacity-80 font-bold text-sm uppercase">انتظار العيادة</p>
            <h3 className="text-5xl font-black mt-2">{appointments.length}</h3>
          </div>
        </div>
      </div>

      {showModal && selectedPatient && (
        <div className="fixed inset-0 bg-slate-900/90 backdrop-blur-sm flex justify-center items-center p-4 z-50">
          <div className="bg-white w-full max-w-6xl max-h-[90vh] overflow-y-auto rounded-[3rem] shadow-2xl p-10 relative">
            <button onClick={() => setShowModal(false)} className="absolute left-8 top-8 text-slate-300 hover:text-red-500 transition text-4xl">✕</button>
            
            <div className="mb-10 flex flex-col md:flex-row justify-between items-start gap-6 border-b pb-8 border-slate-100">
                <div className="flex-1">
                    <h2 className="text-4xl font-black text-slate-800 mb-2">{selectedPatient.name}</h2>
                    <div className="flex gap-2">
                        <span className="bg-indigo-100 text-indigo-700 px-3 py-1 rounded-xl text-xs font-black">العمر: {selectedPatient.age}</span>
                        <span className="bg-slate-100 text-slate-600 px-3 py-1 rounded-xl text-xs font-black">الجنس: {selectedPatient.gender}</span>
                    </div>
                </div>
                <div className="bg-amber-50 p-6 rounded-3xl border-r-4 border-amber-400 w-full md:max-w-xs">
                    <p className="text-[10px] font-black text-amber-600 mb-1 uppercase">ملاحظات المريض الأولية:</p>
                    <p className="text-sm text-amber-950 font-medium italic">"{selectedPatient.reason}"</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              <div className="space-y-6">
                <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100">
                  <h3 className="font-black text-emerald-900 mb-4 text-sm flex items-center gap-2">🌡️ العلامات الحيوية (الممرض)</h3>
                  {vitals ? (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center bg-white p-4 rounded-2xl">
                        <span className="text-xs font-bold text-slate-400 uppercase">فصيلة الدم</span>
                        <span className="text-red-600 font-black text-xl">{vitals.blood_group}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                         <div className="bg-white p-3 rounded-xl text-center"><p className="text-[10px] text-slate-400 font-bold">حرارة</p><p className="font-black text-emerald-600 text-lg">{vitals.temperature}°</p></div>
                         <div className="bg-white p-3 rounded-xl text-center"><p className="text-[10px] text-slate-400 font-bold">أكسجين</p><p className="font-black text-emerald-600 text-lg">{vitals.oxygen_level}%</p></div>
                         <div className="bg-white p-3 rounded-xl text-center col-span-1 border-t-2 border-slate-50"><p className="text-[10px] text-slate-400 font-bold">النبض</p><p className="font-black text-indigo-600">{vitals.heart_rate} BPM</p></div>
                         <div className="bg-white p-3 rounded-xl text-center col-span-1 border-t-2 border-slate-50"><p className="text-[10px] text-slate-400 font-bold">الضغط</p><p className="font-black text-indigo-600">{vitals.blood_pressure}</p></div>
                      </div>
                    </div>
                  ) : <div className="p-10 text-center text-emerald-600 italic">لا توجد قياسات..</div>}
                </div>

                <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 space-y-4">
                  <div className="flex justify-between items-center border-b pb-2 border-blue-200/50">
                    <h3 className="font-black text-blue-900 text-sm">🧪 الفحوصات الطبية المطلوبة للحالة</h3>
                    <button type="button" onClick={() => refreshPatientTests(selectedPatient.id)} className="bg-blue-600 text-white px-3 py-1 rounded-xl text-[10px] font-black hover:bg-blue-700 transition shadow-sm">تحديث النتائج 🔄</button>
                  </div>
                 
                  {/* 🟢 1. توليد أزرار باقات حركية منفصلة تلقائياً لكل زيارة مخبرية جاهزة (صورتين أو أكثر) */}
                  {/* 🟢 1. توليد أزرار باقات حركية منفصلة تلقائياً لكل زيارة مخبرية جاهزة (صورتين أو أكثر) */}
                  {/* 🟢 1. توليد أزرار باقات حركية منفصلة تلقائياً للباقات الجاهزة (الجديدة) والمؤرشفة (القديمة) */}
                  {/* 🟢 1. توليد أزرار باقات حركية منفصلة تلقائياً للباقات الجاهزة (الجديدة) والمؤرشفة (القديمة) */}
                  {/* 🟢 توليد أزرار باقات حركية منفصلة تلقائياً للباقات الجاهزة (الجديدة) والمؤرشفة (القديمة) */}
                  {Object.entries(readyLabTestsGrouped).map(([groupId, groupData], index) => (
                    <button 
                      key={groupId}
                      type="button" 
                      onClick={() => {
                        setCurrentReportVisitId(groupId); 
                        setShowLabReportModal(true);
                      }} 
                      className={`w-full text-white py-3.5 rounded-2xl font-black text-xs hover:opacity-90 transition-all shadow-md flex items-center justify-center gap-2 mb-2 border animate-in slide-in-from-top duration-300 ${
                          groupData.status === 'ready' 
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500 border-emerald-400 shadow-emerald-200 animate-pulse'
                            : 'bg-gradient-to-r from-purple-600 to-indigo-600 border-purple-400 shadow-indigo-100'
                      }`}
                    >
                      {groupData.status === 'ready' 
                        ? ` معاينة الدفعة الجديدة من التحاليل ${groupData.dateStr ? `(${groupData.dateStr})` : ''}` 
                        : ` معاينة وثيقة المختبر المؤرشفة ${groupData.dateStr ? `(${groupData.dateStr})` : ''}`
                      }
                    </button>
                  ))}
                  {/* 🟢 2. تنظيف القائمة: حجب كروت التحاليل الجاهزة (لأنها صارت جوات الوثيقة)، والإبقاء فقط على الـ Pending للمتابعة أو السحب */}
                  <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-400">التحاليل قيد المعالجة بالمختبر حالياً:</p>
                    {patientLabTests.filter(t => t.status !== 'ready' && t.status !== 'completed').length === 0 ? (
                      <p className="text-xs text-slate-400 italic">لا توجد تحاليل معلقة بالمختبر حالياً.</p>
                    ) : (
                      patientLabTests.filter(t => t.status !== 'ready' && t.status !== 'completed').map(t => (
                        <div key={t.id} className="bg-white p-4 rounded-2xl text-xs border space-y-2 shadow-sm animate-in fade-in">
                          <div className="flex justify-between items-center gap-4">
                            <p className="font-black text-slate-700">{t.test_name}</p>
                            
                            <button 
                              type="button" 
                              onClick={() => handleCancelSentLab(t.id)} 
                              className="text-rose-400 hover:text-rose-600 bg-rose-50 hover:bg-rose-100 w-6 h-6 rounded-lg font-black text-xs transition-all flex items-center justify-center shadow-inner"
                              title="إلغاء وسحب طلب التحليل"
                            >
                              ✕
                            </button>
                          </div>
                          <p className="text-amber-600 font-black animate-pulse">⏳ قيد التحليل بالمختبر</p>
                        </div>
                      ))
                    )}
                  </div>

                  {/* 🩻 قسم الأشعة والتقرير البصري المطور والمنعزل عن فخ الـ URL المباشر */}
                  <div className="space-y-2 border-t pt-3">
                    <p className="text-[10px] font-black text-slate-400">صور الأشعة والتقرير البصري:</p>
                    {patientRadiology.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">لم يتم طلب أشعة للمريض حالياً.</p>
                    ) : (
                      patientRadiology.map(r => {
                        const isPending = !r.image_url || r.report === 'null' || r.report === 'None' || r.report === 'قيد الانتظار وتجهيز الصورة';

                        return (
                          <div key={r.id} className="bg-white p-4 rounded-2xl text-xs border space-y-3 shadow-sm animate-in fade-in">
                            <div className="flex justify-between items-center gap-4">
                              <p className="font-black text-slate-700">📸 نوع الفحص: {r.image_type}</p>
                              {isPending && (
                                <button 
                                  type="button" 
                                  onClick={() => handleCancelSentRadio(r.id)} 
                                  className="text-rose-400 hover:text-rose-600 bg-rose-50 hover:bg-rose-100 w-6 h-6 rounded-lg font-black text-xs transition-all flex items-center justify-center shadow-inner"
                                  title="إلغاء وسحب طلب الأشعة"
                                >
                                  ✕
                                </button>
                              )}
                            </div>

                            {isPending ? (
                              <p className="text-amber-600 font-black animate-pulse">⏳ قيد التصوير وإعداد التقرير بالأشعة...</p>
                            ) : (
                              // 🟢 التعديل الملوكي: تحويل العرض إلى زر يفتح وثيقة الأشعة الرسمية متل التحاليل تماماً
                              <button 
                                type="button" 
                                onClick={() => setSelectedRadioReport(r)} 
                                className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 text-white py-3 rounded-xl font-black text-xs hover:opacity-90 transition-all shadow-md flex items-center justify-center gap-2 border border-indigo-400"
                              >
                                👁️ معاينة وثيقة الأشعة والتقرير الطبي
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                  <div className="space-y-2 border-t pt-3">
                    <p className="text-[10px] font-black text-indigo-600">🏥 السجل الجراحي والعمليات:</p>
                    {patientOperations.length === 0 ? (
                      <p className="text-xs text-slate-400 italic">لا توجد عمليات جراحية مجدولة حالياً.</p>
                    ) : (
                      patientOperations.map(op => {
                        const isCancelable = op.status === 'scheduled' || !op.status;

                        return (
                          <div key={op.id} className="bg-slate-900 text-slate-100 p-4 rounded-2xl text-xs space-y-2 shadow-md border-r-4 border-rose-500 animate-fade-in">
                            <div className="flex justify-between items-center border-b border-slate-800 pb-2 gap-4">
                              <p className="font-black text-white">🔪 العمل الجراحي: {op.operation_name}</p>
                              {isCancelable && (
                                <button 
                                  type="button" 
                                  onClick={() => handleCancelSentOperation(op.id)} 
                                  className="text-rose-400 hover:text-white bg-rose-500/10 hover:bg-rose-600 w-6 h-6 rounded-lg font-black text-xs transition-all flex items-center justify-center shadow-inner"
                                  title="إلغاء وسحب طلب العملية"
                                >
                                  ✕
                                </button>
                              )}
                            </div>

                            <p className="text-[10px] text-slate-400">📅 الموعد: {op.operation_date.replace('T', ' ')}</p>
                            <p className="text-[10px] text-slate-400">🚪 الغرفة: {op.room_number} | 👨‍⚕️ المخدر: د. {op.anesthesiologist_name}</p>
                            <p className="text-[11px] bg-slate-800 p-2 rounded-xl text-slate-300 border border-slate-700 whitespace-pre-line leading-relaxed">
                              📝 تقرير السجل الجراحي: {op.report}
                            </p>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100">
                  <h3 className="font-black text-slate-700 mb-4 text-sm">🕰️ التاريخ الطبي للمريض</h3>
                  <div className="space-y-3 max-h-[150px] overflow-y-auto">
                      {history.map(h => (
                          <div key={h.id} onClick={() => setSelectedHistory(h)} className="bg-white p-3 rounded-xl text-[11px] shadow-sm border-r-4 border-indigo-300 hover:bg-indigo-50 hover:scale-[1.02] transition-all cursor-pointer">
                              <span className="font-black text-indigo-600 block mb-1">📅 {h.date || 'زيارة سابقة'}</span>
                              <p style={{margin: 0}} className="text-slate-600 line-clamp-2 font-medium">{h.diagnosis}</p>
                          </div>
                      ))}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6">
                <form onSubmit={saveDiagnosis}>
                  <div className="space-y-1 mb-4">
                    <label className="text-xs font-black text-slate-400 mr-4">التشخيص الطبي للحالة</label>
                    <textarea value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} className="w-full p-6 bg-slate-50 rounded-[2rem] outline-none border-2 border-transparent focus:border-indigo-500 transition-all h-40 font-medium" placeholder="اكتب التشخيص التفصيلي هنا..." required />
                  </div>
                  
                  <div className="space-y-1 mb-6">
                    <label className="text-xs font-black text-slate-400 mr-4">الوصفة الطبية (Prescription)</label>
                    <textarea value={prescription} onChange={(e) => setPrescription(e.target.value)} className="w-full p-6 bg-indigo-50/50 rounded-[2rem] outline-none border-2 border-indigo-100 focus:border-indigo-500 transition-all h-32 font-medium" placeholder="الأدوية والجرعات المقترحة..." />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button 
                      type="button"
                      onClick={() => setShowLabModal(true)} 
                      className="flex-1 bg-white border-2 border-emerald-500 text-emerald-600 py-4 rounded-3xl font-black shadow-sm flex items-center justify-center gap-2 hover:bg-emerald-50 transition-all text-xs"
                    >
                      طلب تحليل 
                    </button>

                    <button 
                      type="button"
                      onClick={() => setShowRadioModal(true)} 
                      className="flex-1 bg-white border-2 border-indigo-500 text-indigo-600 py-4 rounded-3xl font-black shadow-sm flex items-center justify-center gap-2 hover:bg-indigo-50 transition-all text-xs"
                    >
                      طلب أشعة 
                    </button>
                    
                    <button type="button" onClick={handleRequestOperation} className="bg-white border-2 border-rose-500 text-rose-600 py-3 rounded-2xl font-black hover:bg-rose-50 transition shadow-sm text-xs">طلب عملية </button>
                    
                    <button type="submit" disabled={loading} className={`col-span-3 py-5 rounded-[2rem] font-black text-xl transition-all mt-2 shadow-2xl ${loading ? 'bg-slate-400 text-slate-100 cursor-not-allowed shadow-none' : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-indigo-100'}`}>
                      {loading ? 'جاري اعتماد السجل الطبي وإغلاق الجلسة... ⏳' : 'اعتماد السجل الطبي وإنهاء الجلسة '}
                    </button>
                  </div>
                </form>
              </div>
            </div>

            {selectedHistory && (
              <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex justify-center items-center p-4 z-50">
                <div className="bg-white w-full max-w-md p-8 rounded-[2.5rem] shadow-2xl border border-slate-100 relative text-right" dir="rtl">
                  <button type="button" onClick={() => setSelectedHistory(null)} className="absolute left-6 top-6 text-slate-300 hover:text-rose-500 transition-all text-2xl">✕</button>
                  <h4 className="text-lg font-black text-indigo-600 mb-2 flex items-center gap-2">🕰️ تفاصيل المراجعة السابقة</h4>
                  <p className="text-[11px] font-bold text-slate-400 mb-6">تاريخ الجلسة: {selectedHistory.date || 'غير محدد'}</p>
                  <div className="space-y-4">
                    <div className="bg-slate-50 p-4 rounded-2xl border-r-4 border-purple-500 shadow-sm">
                      <p className="text-[10px] font-black text-purple-700 mb-1.5 uppercase">التشخيص الطبي السابق:</p>
                      <p className="text-xs font-medium text-slate-800 leading-relaxed whitespace-pre-line">{selectedHistory.diagnosis}</p>
                    </div>
                    <div className="bg-indigo-50/40 p-4 rounded-2xl border-r-4 border-indigo-500 shadow-sm">
                      <p className="text-[10px] font-black text-indigo-700 mb-1.5 uppercase">الخطة العلاجية والأدوية الموصوفة:</p>
                      <p className="text-xs font-medium text-slate-800 leading-relaxed whitespace-pre-line">{selectedHistory.prescription_note || '🚨 لم يتم تدوين أدوية في هذه الجلسة.'}</p>
                    </div>
                  </div>
                  <button type="button" onClick={() => setSelectedHistory(null)} className="w-full bg-slate-900 text-white py-3 rounded-xl font-bold mt-6 text-xs hover:bg-slate-800 transition shadow-md">العودة للتشخيص الحالي 🩺</button>
                </div>
              </div>
            )}

            {showOpModal && (
              <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex justify-center items-center p-4 z-[60] animate-fade-in">
                <div className="bg-white w-full max-w-md p-8 rounded-[2.5rem] shadow-2xl border border-slate-100 relative text-right" dir="rtl">
                  <button type="button" onClick={() => setShowOpModal(false)} className="absolute left-6 top-6 text-slate-300 hover:text-rose-500 transition-all text-xl">✕</button>
                  <h4 className="text-lg font-black text-rose-600 mb-6 flex items-center gap-2">🏥 جدولة عمل جراحي جديد</h4>
                  
                  <form onSubmit={handleSaveOperation} className="space-y-4">
                    <div>
                      <label className="text-[11px] font-black text-slate-400 mr-2">اسم العملية الجراحية:</label>
                      <input 
                        required 
                        list="medical-operations-list"
                        type="text" 
                        className="w-full p-3.5 bg-slate-50 rounded-2xl outline-none border font-bold text-xs" 
                        placeholder="اختر أو اكتب اسم العملية (بالعربي فقط)" 
                        value={newOp.operation_name} 
                        onChange={e => {
                          let val = e.target.value.replace(/[^\u0600-\u06FF\s]/g, '');
                          val = val.replace(/(.)\1{2,}/g, '$1$1');
                          setNewOp({...newOp, operation_name: val});
                        }} 
                      />
                      <datalist id="medical-operations-list">
                        <option value="استئصال الزائدة الدودية" />
                        <option value="استئصال المرارة بالمنظار" />
                        <option value="استئصال اللوزتين والناميات" />
                        <option value="عملية ولادة قيصرية" />
                        <option value="عملية قسطرة قلبية وتركيب دعامات" />
                        <option value="تنظير هضمي سفلي (قولون)" />
                        <option value="تنظير هضمي علوي (معدة)" />
                        <option value="عملية فتق إربي مع تركيب شبكة" />
                        <option value="تثبيت كسور عظمية بصفائح وبراغي" />
                        <option value="تبديل مفصل ركبة كامل" />
                        <option value="استئصال ورم ليفي من الرحم" />
                        <option value="تفتيت حصى الكلى بالليزر" />
                        <option value="عملية سحب سائل نخاعي" />
                        <option value="عملية تصحيح انحراف الوتيرة" />
                        <option value="تصحيح البصر بالليزك (LASIK)" />
                        <option value="عملية سحب الماء الأبيض (الساد)" />
                        <option value="استئصال الغدة الدرقية" />
                        <option value="زراعة الكلى" />
                        <option value="زراعة الكبد" />
                        <option value="عملية توسيع الشرايين" />
                        <option value="عملية ديسك (استئصال غضروف)" />
                        <option value="خزعة من الثدي" />
                        <option value="جراحة استئصال الرحم الكلي" />
                        <option value="عملية تجميل الأنف" />
                        <option value="عملية استخراج حصى المرارة" />
                      </datalist>
                    </div>

                    <div>
                      <label className="text-[11px] font-black text-slate-400 mr-2">تاريخ ووقت العملية:</label>
                      <input 
                        required 
                        type="datetime-local" 
                        min={getCurrentDateTime()} 
                        className="w-full p-3.5 bg-slate-50 rounded-2xl outline-none border font-bold text-xs text-center cursor-pointer" 
                        value={newOp.operation_date} 
                        onChange={e => setNewOp({...newOp, operation_date: e.target.value})} 
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-black text-slate-400 mr-2">اختر صالة العمليات الجراحية المتاحة:</label>
                      <select 
                        required 
                        className="w-full p-3.5 bg-slate-50 rounded-2xl font-black text-xs cursor-pointer border text-center text-rose-600" 
                        value={newOp.room} 
                        onChange={e => setNewOp({...newOp, room: e.target.value})}
                      >
                        <option value="">-- اختر صالة العمليات المتاحة --</option>
                        {allRooms
                          .filter(r => r.room_type === 'operation' && r.status === 'available')
                          .map(r => (
                            <option key={r.id} value={r.id}>🎬 صالة عمليات - رقم {r.room_number} (🟢 مستعدة)</option>
                          ))
                        }
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-black text-slate-400 mr-2">اختر طبيب التخدير المسؤول:</label>
                      <select required className="w-full p-3.5 bg-slate-50 rounded-2xl font-black text-xs cursor-pointer border text-center" value={newOp.anesthesiologist} onChange={e => setNewOp({...newOp, anesthesiologist: e.target.value})}>
                        <option value="">-- اختر طبيب التخدير --</option>
                        {anesthesiologists.map(d => (
                          <option key={d.id} value={d.id}>👨‍⚕️ د. {d.full_name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] font-black text-slate-400 mr-2">نوع التخدير المقترح:</label>
                      <select required className="w-full p-3.5 bg-slate-50 rounded-2xl font-black text-xs cursor-pointer border text-center" value={newOp.anesthesia_type} onChange={e => setNewOp({...newOp, anesthesia_type: e.target.value})}>
                        <option value="عام">عام (General)</option>
                        <option value="موضعي">موضعي (Local)</option>
                        <option value="نصفي">نصفي (Spinal)</option>
                      </select>
                    </div>
                    <div className="flex gap-2 pt-4">
                      <button type="submit" className="flex-1 bg-rose-600 text-white py-3.5 rounded-2xl font-black shadow-md hover:bg-rose-700 transition-all text-xs">تأكيد الجدولة وحجز الطاقم 🚀</button>
                      <button type="button" onClick={() => setShowOpModal(false)} className="flex-1 bg-slate-100 text-slate-400 py-3.5 rounded-2xl font-black hover:bg-rose-200 transition-all text-xs">إلغاء</button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {showLabModal && (
              <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[150] flex items-center justify-center p-6" dir="rtl">
                <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl max-w-lg w-full border border-slate-50">
                  <div className="w-16 h-16 bg-emerald-500 text-white flex items-center justify-center rounded-2xl text-3xl mx-auto mb-4 shadow-lg shadow-emerald-100">🌿</div>
                  <h3 className="text-2xl font-black text-slate-800 text-center mb-1">طلب تحاليل مخبرية متعددة</h3>
                  <p className="text-slate-400 text-xs text-center font-bold mb-6">اكتب أو اختر التحاليل، وأضفها للقائمة لإرسالها معاً</p>
                  
                  <div className="flex gap-2 mb-4">
                    <div className="flex-1 text-right">
                      <input 
                        list="doctors-lab-datalist" 
                        type="text" 
                        className="w-full p-4 bg-slate-50 border rounded-2xl font-bold text-right outline-none focus:border-emerald-500 text-xs shadow-inner" 
                        placeholder="اكتب اسم التحليل أو اختره..." 
                        value={currentLabInput} 
                        onChange={e => setCurrentLabInput(e.target.value)} 
                      />
                      <datalist id="doctors-lab-datalist">
                        {realisticLabTests.map(t => <option key={t.id} value={t.name} />)}
                      </datalist>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => {
                        if(!currentLabInput.trim()) return;
                        if(selectedLabList.includes(currentLabInput.trim())) return alert("هذا التحليل مضاف مسبقاً للقائمة!");
                        setSelectedLabList([...selectedLabList, currentLabInput.trim()]);
                        setCurrentLabInput(''); 
                      }} 
                      className="bg-emerald-500 hover:bg-emerald-600 text-white px-5 rounded-2xl font-black text-xs"
                    >
                      إضافة ➕
                    </button>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl min-h-[80px] max-h-[150px] overflow-y-auto border border-dashed flex flex-wrap gap-2 items-center justify-start mb-6">
                    {selectedLabList.length === 0 ? (
                      <p className="text-xs text-slate-400 italic mx-auto">لم يتم إضافة أي تحليل للطلب بعد...</p>
                    ) : (
                      selectedLabList.map((test, index) => (
                        <span key={index} className="bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 border border-emerald-200 animate-in fade-in">
                          {test}
                          <button type="button" onClick={() => setSelectedLabList(selectedLabList.filter(item => item !== test))} className="text-rose-500 font-bold text-sm mr-1">✕</button>
                        </span>
                      ))
                    )}
                  </div>

                  <div className="flex gap-4">
                    <button type="button" onClick={handleConfirmLab} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-4 rounded-2xl font-black shadow-xl transition-all text-xs">
                      إرسال كافة التحاليل ({selectedLabList.length}) 🚀
                    </button>
                    <button type="button" onClick={() => { setShowLabModal(false); setSelectedLabList([]); setCurrentLabInput(''); }} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-400 py-4 rounded-2xl font-black transition-all text-xs">إلغاء الأمر</button>
                  </div>
                </div>
              </div>
            )}

            {showRadioModal && (
              <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-md z-[150] flex items-center justify-center p-6" dir="rtl">
                <div className="bg-white p-10 rounded-[3.5rem] shadow-2xl max-w-lg w-full border border-slate-50">
                  <div className="w-16 h-16 bg-indigo-600 text-white flex items-center justify-center rounded-2xl text-3xl mx-auto mb-4 shadow-lg shadow-indigo-100">💀</div>
                  <h3 className="text-2xl font-black text-slate-800 text-center mb-1">طلب صور أشعة متعددة</h3>
                  <p className="text-slate-400 text-xs text-center font-bold mb-6">اكتب أو اختر صور الأشعة، وأضفها للقائمة لإرسالها معاً</p>
                  
                  <div className="flex gap-2 mb-4">
                    <div className="flex-1 text-right">
                      <input list="doctors-radio-datalist" type="text" className="w-full p-4 bg-slate-50 border rounded-2xl font-bold text-right outline-none focus:border-indigo-500 text-xs shadow-inner" placeholder="اكتب نوع التصوير أو اختره..." value={currentRadioInput} onChange={e => setCurrentRadioInput(e.target.value)} />
                      <datalist id="doctors-radio-datalist">
                        {realisticRadioScans.map(s => <option key={s.id} value={s.name} />)}
                      </datalist>
                    </div>
                    <button 
                      type="button" 
                      onClick={() => {
                        if(!currentRadioInput.trim()) return;
                        if(selectedRadioList.includes(currentRadioInput.trim())) return alert("هذه الصورة مضافة مسبقاً للقائمة!");
                        setSelectedRadioList([...selectedRadioList, currentRadioInput.trim()]);
                        setCurrentRadioInput(''); 
                      }} 
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 rounded-2xl font-black text-xs transition-all"
                    >
                      إضافة ➕
                    </button>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-2xl min-h-[80px] max-h-[150px] overflow-y-auto border border-dashed flex flex-wrap gap-2 items-center justify-start mb-6">
                    {selectedRadioList.length === 0 ? (
                      <p className="text-xs text-slate-400 italic mx-auto">لم يتم إضافة أي طلب تصوير بعد...</p>
                    ) : (
                      selectedRadioList.map((scan, index) => (
                        <span key={index} className="bg-indigo-50 text-indigo-700 px-3 py-1.5 rounded-xl text-xs font-black flex items-center gap-2 border border-indigo-200 animate-in fade-in">
                          {scan}
                          <button type="button" onClick={() => setSelectedRadioList(selectedRadioList.filter(item => item !== scan))} className="text-rose-500 font-bold text-sm mr-1">✕</button>
                        </span>
                      ))
                    )}
                  </div>

                  <div className="flex gap-4">
                    <button type="button" onClick={handleConfirmRadio} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-2xl font-black shadow-xl transition-all text-xs">
                      إرسال كافة الفحوصات ({selectedRadioList.length}) 🚀
                    </button>
                    <button type="button" onClick={() => { setShowRadioModal(false); setSelectedRadioList([]); setCurrentRadioInput(''); }} className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-400 py-4 rounded-2xl font-black transition-all text-xs">إلغاء الأمر</button>
                  </div>
                </div>
              </div>
            )}

            {/* 🖨️ التعديل الملوكي المحصن: تم تحويل الـ flex لـ items-start وضبط الـ m-auto لضمان عدم لقط أو قطش الترويسة نهائياً من الأعلى */}
            {/* 🟢 تحديث شرط وجدول المودال ليفصل بين الباقات والزيارات بذكاء */}
{/* 🖨️ التعديل الملوكي المحصن: تم تحويل الـ flex لـ items-start وضبط الـ m-auto لضمان عدم لقط أو قطش الترويسة نهائياً من الأعلى */}
            {/* 🖨️ التعديل الملوكي: المودال الذكي لعرض الباقة المفصولة بدقة */}
            {showUnifiedReportModal && currentReportVisitId && (() => {
              // فصل المعرف المركب لاستخراج التاريخ والحالة ورقم الزيارة
              const idParts = String(currentReportVisitId).split('_');
              let targetStatus = 'ready';
              let targetVisitId = currentReportVisitId;
              let targetDate = 'بدون_تاريخ';

              if (idParts.length >= 3) {
                  targetStatus = idParts[0] === 'new' ? 'ready' : 'completed';
                  targetVisitId = parseInt(idParts[1]);
                  targetDate = idParts.slice(2).join('_'); // بحال كان في _ إضافية بالتاريخ
              } else if (idParts.length === 2) {
                  targetStatus = idParts[0] === 'new' ? 'ready' : 'completed';
                  targetVisitId = parseInt(idParts[1]);
              }
              
              // 🟢 فلترة التحاليل للطبيب وعزلها بناءً على تاريخ الطلب ورقم الزيارة
              const allVisitReadyTests = patientLabTests.filter(t => {
                  let tDate = 'بدون_تاريخ';
                  if (t.created_at) tDate = t.created_at.split('T')[0];
                  else if (t.date) tDate = t.date.split('T')[0];
                  else if (t.updated_at) tDate = t.updated_at.split('T')[0];

                  const isMatchVisit = t.visit === targetVisitId || String(t.visit) === String(targetVisitId);
                  const isMatchStatus = t.status === targetStatus;
                  const isMatchDate = targetDate === 'بدون_تاريخ' ? true : tDate === targetDate;

                  return isMatchVisit && isMatchStatus && isMatchDate;
              });

              return (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[200] overflow-y-auto flex justify-center items-start p-4 md:p-8" dir="rtl">
                  <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl max-w-2xl w-full border border-slate-100 m-auto md:my-8 animate-in zoom-in-95 duration-200">
                    <div className="border-4 border-double border-slate-300 p-8 rounded-3xl bg-white text-right">
                      <div className="flex justify-between items-center border-b-2 border-slate-200 pb-6 mb-6">
                        <div>
                          <h2 className="text-4xl font-black tracking-tight"><span className="text-purple-600">AR</span><span className="text-blue-500">SN</span></h2>
                          <p className="text-[10px] font-bold text-slate-400 mt-1">مشفى الرعاية والمنظومة الطبية الذكية</p>
                        </div>
                        <div className="text-left">
                          <p className="font-black text-sm text-slate-700">تقرير المختبرات الموحد للتحاليل</p>
                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">Unified Laboratory Medical Report</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl text-xs font-bold text-slate-600 mb-8 border border-slate-100">
                        <p>👤 اسم المريض الكامل: <span className="text-slate-800 font-black">{selectedPatient.name}</span></p>
                        <p>📅 تاريخ الدفعة: <span className="text-slate-800 font-black">{targetDate !== 'بدون_تاريخ' ? targetDate : new Date().toLocaleDateString('ar-SY')}</span></p>
                        <p className="col-span-2">
                            🧪 باقة الفحوصات: <span className="text-purple-600 font-black">{allVisitReadyTests.length} تحاليل {targetStatus === 'completed' ? '(مؤرشفة)' : '(دفعة حديثة)'}</span>
                        </p>
                      </div>
                      <table className="w-full text-right border-collapse text-xs mb-10">
                        <thead>
                          <tr className="bg-slate-100 text-slate-700 font-black border-b border-slate-200">
                            <th className="p-3 rounded-r-xl">اسم التحليل المخبري</th>
                            <th className="p-3">النتيجة المخبرية (Result)</th>
                            <th className="p-3">المجال الطبيعي السليم</th>
                            <th className="p-3 rounded-l-xl">التقييم (Status)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {allVisitReadyTests.map((testItem) => {
                            let docData = { value: testItem.result, range: "حسب الفحص", status: "طبيعي" };
                            if (testItem.result && testItem.result.startsWith('{')) {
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
                      <div className="flex justify-between items-center mt-12 pt-6 border-t border-dashed border-slate-200">
                        <div className="text-slate-400 text-[9px] font-medium">تم فك التشفير والتوليد الرقمي الموحد تلقائياً عبر مركز ملف المريض ARSN</div>
                        <div className="text-center ml-4">
                          <p className="text-xs font-black text-slate-700">توقيع رئيس المختبرات</p>
                          <div className="w-20 h-20 border-2 border-dashed border-purple-300 rounded-full flex items-center justify-center text-[10px] font-black text-purple-400 rotate-12 mx-auto my-2 shadow-inner bg-purple-50/30">ARSN LABS</div>
                        </div>
                      </div>
                    </div>
                    <button type="button" onClick={() => setShowLabReportModal(false)} className="w-full mt-4 bg-slate-900 text-white font-black py-3 rounded-xl text-xs hover:bg-slate-800 transition-all">إغلاق نافذة المعاينة الوثائقية ✕</button>
                  </div>
                </div>
              );
            })()}
            {/* 🖨️ وثيقة الأشعة والتصوير الطبي الرقمي الموحد لـ ARSN (توليد ذكي ومحمي من القطش) */}
            {selectedRadioReport && (() => {
              return (
                <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-md z-[250] overflow-y-auto flex justify-center items-start p-4 md:p-8" dir="rtl">
                  <div className="bg-white p-8 rounded-[2.5rem] shadow-2xl max-w-2xl w-full border border-slate-100 m-auto md:my-8 animate-in zoom-in-95 duration-200">
                    
                    <div id="arsn-radiology-print-area" className="border-4 border-double border-slate-300 p-8 rounded-3xl bg-white relative text-right">
                      <div className="flex justify-between items-center border-b-2 border-slate-200 pb-6 mb-6">
                        <div>
                          <h2 className="text-4xl font-black tracking-tight"><span className="text-indigo-600">AR</span><span className="text-blue-500">SN</span></h2>
                          <p className="text-[10px] font-bold text-slate-400 mt-1">مشفى الرعاية والمنظومة الطبية الذكية</p>
                        </div>
                        <div className="text-left">
                          <p className="font-black text-sm text-slate-700">تقرير الأشعة والتصوير الطبي</p>
                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">Radiology & Medical Imaging Report</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl text-xs font-bold text-slate-600 mb-6 border border-slate-100">
                        <p className="col-span-2">👤 اسم المريض الكامل: <span className="text-slate-800 font-black">{selectedPatient.name}</span></p>
                        <p>📅 تاريخ التصوير والاعتماد: <span className="text-slate-800 font-black">{new Date().toLocaleDateString('ar-SY')}</span></p>
                        <p>🩻 نوع الفحص الشعاعي: <span className="text-indigo-600 font-black">{selectedRadioReport.image_type}</span></p>
                      </div>

                      {/* عرض التقرير الطبي الشعاعي المولد تلقائياً بتنسيق احترافي */}
                      <div className="mb-6 bg-slate-50/50 p-5 rounded-2xl border border-slate-100">
                        <h5 className="font-black text-slate-700 text-xs mb-2 block border-b pb-1.5">📝 التقرير الطبي التشخيصي (Radiology Findings):</h5>
                        <p className="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-line">
                          {selectedRadioReport.report}
                        </p>
                      </div>

                      {/* معمل الملاحظة البصرية الرقمية وعرض الصورة الشعاعية المدمجة في الوثيقة */}
                      {/* معمل الملاحظة البصرية الرقمية وعرض الصورة الشعاعية المدمجة في الوثيقة */}
                     {/* معمل الملاحظة البصرية الرقمية وعرض الصورة الشعاعية المدمجة في الوثيقة */}
                     {/* معمل الملاحظة البصرية الرقمية وعرض الصورة الشعاعية المدمجة في الوثيقة */}
                      {selectedRadioReport.image_url && (
  <div className="border rounded-2xl overflow-hidden bg-slate-950 p-2.5 shadow-inner mt-6">
    <p className="text-[9px] text-slate-400 mb-2 font-bold text-center">المعاينة البصرية الرقمية المباشرة 🩻</p>

    <div className="relative w-full h-72 bg-slate-900 rounded-xl overflow-hidden border border-slate-800 flex items-center justify-center">
      <img
        src={(() => {
          const type = (selectedRadioReport.image_type || "").toLowerCase();
          // الرابط الأساسي لمستودعكم الخاص
          const baseUrl = "https://raw.githubusercontent.com/turkmanirama781-oss/ARSN-MEDICAL-IMAGES/main";

          // 🟢 تحديد الصورة بناءً على النوع (مطابقة لملفاتكم)
          if (type.includes("صدر") || type.includes("chest") || type.includes("x-ray") || type.includes("xray") || type.includes("سينية")) {
            return `${baseUrl}/chest.jpeg`;
          }
          if (type.includes("دماغ") || type.includes("brain") || type.includes("ct") || type.includes("طبقي") || type.includes("محوري")) {
            return `${baseUrl}/brain.jpeg`;
          }
          if (type.includes("عمود") || type.includes("فقري") || type.includes("mri") || type.includes("رنين") || type.includes("spine") || type.includes("lumbar")) {
            return `${baseUrl}/spine.jpg`;
          }
          if (type.includes("بطن") || type.includes("حوض") || type.includes("abdominal") || type.includes("ultrasound")) {
            return `${baseUrl}/abdomen.jpeg`;
          }
          if (type.includes("قلب") || type.includes("echo") || type.includes("دوبلر") || type.includes("doppler")) {
            return `${baseUrl}/echo.jpeg`;
          }
          if (type.includes("ثدي") || type.includes("mammogram") || type.includes("mamo") || type.includes("ماموغرام")) {
            return `${baseUrl}/mammogram.jpeg`;
          }

          return null; // سيتم التعامل مع الحالة الافتراضية في onError
        })()}
        alt={selectedRadioReport.image_type || "Medical Scan"}
        className="w-full h-full object-contain hover:scale-[1.02] transition-transform duration-300"
        loading="lazy"
        onError={(e) => {
          e.target.onerror = null;
          const engMatch = (selectedRadioReport.image_type || "").match(/\(([^)]+)\)/);
          const safeName = engMatch ? engMatch[1] : (selectedRadioReport.image_type || "Medical Scan");

          const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">
            <rect width="1200" height="600" fill="#0f172a"/>
            <text x="50%" y="45%" dominant-baseline="middle" text-anchor="middle" font-family="Inter, sans-serif" font-size="48" font-weight="700" fill="#4ade80">${safeName}</text>
            <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" font-family="Inter, sans-serif" font-size="20" fill="#94a3b8">ARSN PACS Secure System</text>
            <text x="50%" y="70%" dominant-baseline="middle" text-anchor="middle" font-family="Inter, sans-serif" font-size="16" fill="#334155">Local Storage - No External API</text>
          </svg>`;

          e.target.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
        }}
      />
    </div>
  </div>
)}
                      <div className="flex justify-between items-center mt-10 pt-6 border-t border-dashed border-slate-200">
                        <div className="text-slate-400 text-[9px] font-medium">تمت أتمتة ومعالجة هذا السجل الشعاعي وتوثيقه إلكترونياً عبر نظام مركز ملف المريض ARSN</div>
                        <div className="text-center ml-4">
                          <p className="text-xs font-black text-slate-700">ختم رئيس قسم الأشعة</p>
                          <div className="w-16 h-16 border-2 border-dashed border-indigo-300 rounded-full flex items-center justify-center text-[8px] font-black text-indigo-400 rotate-12 mx-auto my-2 shadow-inner bg-indigo-50/30">ARSN RAD</div>
                        </div>
                      </div>
                    </div>

                    <button 
                      type="button" 
                      onClick={() => setSelectedRadioReport(null)} 
                      className="w-full mt-4 bg-slate-900 text-white font-black py-3.5 rounded-2xl text-xs hover:bg-slate-800 transition-all shadow-md active:scale-[0.99]"
                    >
                      إغلاق نافذة التقرير الشعاعي ✕
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;