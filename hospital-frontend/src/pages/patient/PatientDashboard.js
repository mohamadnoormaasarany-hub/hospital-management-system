import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
const PatientDashboard = () => {
    const navigate = useNavigate();
    const [doctors, setDoctors] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [medicalReports, setMedicalReports] = useState([]); 
    const [patientInfo, setPatientInfo] = useState(null); // 🟢 حالة جديدة لتخزين بيانات المريض وتأمينه
    const [formData, setFormData] = useState({
        doctor: '',
        appointment_date: '',
        appointment_time: '',
        reason: ''
    });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ type: '', text: '' });

    // 🧠 حالات نظام الاستشارة الطبية الذكية الجديدة (AI States)
    const [symptoms, setSymptoms] = useState('');
    const [aiLoading, setAiLoading] = useState(false);
    const [aiResult, setAiResult] = useState(null);

    const patientName = localStorage.getItem('full_name') || 'عزيزي المريض';
    const token = localStorage.getItem('token');
    const patientId = localStorage.getItem('patient_id');
    const headers = { Authorization: `Bearer ${token}` };

    useEffect(() => {
        fetchDoctors();
        fetchMyAppointments();
        fetchMyFullMedicalHistory();
        fetchPatientProfile(); // 🟢 جلب بيانات البروفايل لمعرفة شركة التأمين
    }, []);
// 🟢 ميزة التحديد التلقائي والفوري للطبيب المناسب بمجرد صدور نتيجة الذكاء الاصطناعي
    useEffect(() => {
        if (aiResult && aiResult.suggested_department && doctors.length > 0) {
            const dept = aiResult.suggested_department;
            
            // البحث داخل قائمة الأطباء عن أول طبيب يطابق تخصص العيادة المرجعة من الـ AI
            const matchedDoctor = doctors.find(doc => {
                const spec = doc.specialty || '';
                return (spec.includes('قلب') && dept.includes('قلبية')) ||
                       (spec.includes('جراح') && dept.includes('جراحة')) ||
                       (spec.includes('أطفال') && dept.includes('أطفال')) ||
                       (spec.includes('داخلية') && dept.includes('داخلية')) ||
                       dept.includes('طوارئ');
            });
            
            // إذا وجدنا الطبيب المناسب، نقوم بتثبيته فوراً بداخل الـ formData الخاصة بحجز الموعد
            if (matchedDoctor) {
                setFormData(prev => ({ ...prev, doctor: matchedDoctor.id }));
            }
        }
    }, [aiResult, doctors]);
    const fetchPatientProfile = async () => {
        if (!patientId) return;
        try {
            // جلب بيانات المريض من جدول المرضى مباشرة
            const res = await axios.get(`http://127.0.0.1:8000/api/patients/${patientId}/`, { headers });
            setPatientInfo(res.data);
        } catch (err) { console.error("Error fetching profile:", err); }
    };

    const fetchDoctors = async () => {
        try {
            const res = await axios.get('http://127.0.0.1:8000/api/doctors/');
            if (Array.isArray(res.data)) setDoctors(res.data);
        } catch (err) { console.error("فشل جلب الأطباء:", err); }
    };

    const fetchMyAppointments = async () => {
        if (!patientId) return;
        try {
            const res = await axios.get(`http://127.0.0.1:8000/api/appointments/?patient=${patientId}`, { headers });
            setAppointments(Array.isArray(res.data) ? res.data : []);
        } catch (err) { console.error(err); }
    };

    const fetchMyFullMedicalHistory = async () => {
        if (!patientId) return;
        try {
            const res = await axios.get(`http://127.0.0.1:8000/api/medical-reports/?patient=${patientId}`, { headers });
            setMedicalReports(Array.isArray(res.data) ? res.data : []);
        } catch (err) { console.error("Error fetching history:", err); }
    };

    const handleBooking = async (e) => {
        e.preventDefault();

        // 🛡️ جدار حماية مبسط (تاريخ فقط): يمنع الحجز بتاريخ قديم بالماضي نهائياً
        if (formData.appointment_date) {
            const now = new Date();
            const y = now.getFullYear();
            const m = String(now.getMonth() + 1).padStart(2, '0');
            const d = String(now.getDate()).padStart(2, '0');
            const todayDateStr = `${y}-${m}-${d}`; 

            if (formData.appointment_date < todayDateStr) {
                alert("⚠️ خطأ في الحجز: لا يمكن حجز موعد بتاريخ قديم من الماضي!");
                return; // 🛑 فرامل
            }
        }

        setLoading(true); 
        setMessage({ type: '', text: '' });
        try {
            const response = await axios.post('http://127.0.0.1:8000/api/appointments/', 
                { ...formData, patient: patientId, status: 'pending' }, { headers }
            );
            if (response.status === 201 || response.status === 200) {
                setMessage({ type: 'success', text: '✅ تم الحجز بنجاح!' });
                setFormData({ doctor: '', appointment_date: '', appointment_time: '', reason: '' });
                fetchMyAppointments();
            }
        } catch (err) {
            // 🟢 التعديل السحري هنا: قراءة رسالة الخطأ القادمة من الباك إند
            const serverErrorMessage = err.response?.data?.error || "حدث خطأ غير متوقع في الحجز، يرجى المحاولة لاحقاً.";
            
            // عرض الرسالة باللون الأحمر في الواجهة
            setMessage({ type: 'error', text: serverErrorMessage });
        } finally { 
            setLoading(false); 
        }
    };
    // 🟢 التعديل داخل ملف PatientDashboard.js السطر 93 تقريباً
    const handleAiDiagnostic = async (e) => {
        e.preventDefault();
        if (!symptoms) return;
        setAiLoading(true);
        setAiResult(null);

        try {
            const res = await axios.post('http://127.0.0.1:8000/api/ai-consultations/', {
                patient: patientId, // 👈 🟢 أضف هذا السطر هنا لتمرير معرف المريض الصريح
                age: patientInfo?.age || 25,
                gender: patientInfo?.gender || 'ذكر',
                symptoms: symptoms
            }, { headers });

            setAiResult(res.data);
            setSymptoms('');
       // 🟢 استبدل كتل الـ catch القديمة عندك بهذا الكود الكاشف للأخطاء
        } catch (err) {
            console.error(err);
            // جلب رسالة الخطأ الصريحة المرسلة من سيرفر دجانغو
            const serverErrorMessage = err.response?.data?.error || err.message;
            alert("❌ خطأ من السيرفر الداخلي: " + serverErrorMessage);
        } finally { setAiLoading(false); }
    };

    const handleCancelAppointment = async (appointmentId) => {
        if (!window.confirm("هل أنت متأكد من رغبتك في إلغاء هذا الموعد؟")) return;
        try {
            await axios.delete(`http://127.0.0.1:8000/api/appointments/${appointmentId}/`, { headers });
            alert("تم إلغاء الموعد بنجاح ✅");
            fetchMyAppointments(); 
        } catch (err) { alert("حدث خطأ أثناء الإلغاء"); }
    };

    const formatTime12h = (timeStr) => {
        if (!timeStr) return "";
        let [hours, minutes] = timeStr.split(':');
        hours = parseInt(hours);
        const ampm = hours >= 12 ? 'م' : 'ص';
        hours = hours % 12 || 12;
        return `${hours}:${minutes} ${ampm}`;
    };
// 🟢 حساب تاريخ الغد بصيغة (YYYY-MM-DD) لمنع حجز اليوم أو الماضي
const tomorrowDate = new Date();
tomorrowDate.setDate(tomorrowDate.getDate() + 1);
const minSelectableDate = new Date().toISOString().split('T')[0];
// 🟢 دالة ذكية تحسب الوقت الأدنى المسموح به بناءً على التاريخ المختار
// 🟢 دالة ذكية ومصلحة لقراءة التوقيت المحلي لبلدك بالملّي
const getMinTime = () => {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  
  // التعديل هنا: الترتيب صار يوم/شهر/سنة
  const todayStr = `${day}/${month}/${year}`; 
  return todayStr;

  
  // إذا المريض اختار تاريخ اليوم، نحدد الوقت الأدنى بالساعة والدقيقة الحالية
  if (formData.appointment_date === todayStr) {
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`; // صيغة 24 ساعة المعتمدة بالمتصفحات
  }
  return ""; // إذا الموعد بالأيام المستقبلية نترك الوقت مفتوح بالكامل
};
    return (
        <div style={styles.container} dir="rtl">
            <header style={styles.header}>
                <div style={styles.headerContent}>
                    <div style={styles.avatar}>👤</div>
                    <div>
                        <h1 style={styles.welcomeText}>لوحة التحكم: {patientName}</h1>
                        <p style={styles.subText}>نظام الحكمة الذكي | ملفك الطبي الرقمي آمن 🔒</p>
                    </div>
                </div>
                
                {/* 🟢 تحديث الهيدر لعرض شركة التأمين بوضوح */}
                <div style={styles.headerStats}>
                    <div style={styles.statBox}>
                        <span>المواعيد:</span>
                        <strong>{appointments.length}</strong>
                    </div>
                    <div style={{...styles.statBox, borderRight: '1px solid rgba(255,255,255,0.2)', paddingRight: '20px'}}>
                        <span>شركة التأمين:</span>
                        <strong style={{color: '#60a5fa'}}>{patientInfo?.insurance_name || 'نقدي / لا يوجد'}</strong>
                    </div>
                </div>
            </header>

            <div style={styles.mainGrid}>
                {/* 🟢 بطاقة التأمين الرقمية الجديدة (تظهر للمريض فوراً) */}
                <section style={{...styles.card, background: 'linear-gradient(135deg, #2563eb, #1e40af)', color: 'white', gridColumn: '1 / -1'}}>
                    <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                        <div>
                            <p style={{fontSize: '12px', opacity: 0.8, fontWeight: 'bold', marginBottom: '5px'}}>بطاقة التأمين الرقمية</p>
                            <h3 style={{fontSize: '24px', fontWeight: '900', margin: 0}}>{patientInfo?.insurance_name || 'غير مشترك بنظام تأميني'}</h3>
                            <p style={{fontSize: '14px', marginTop: '10px'}}>نسبة التغطية الطبية: <span style={{fontSize: '20px', fontWeight: 'bold'}}>{patientInfo?.coverage_percentage ? patientInfo.coverage_percentage + '%' : '0%'}</span></p>
                        </div>
                        <div style={{fontSize: '60px', opacity: 0.2}}>🛡️</div>
                    </div>
                   
                </section>

                <section style={styles.card}>
                    <div style={styles.cardHeader}>
                        <span style={styles.iconCircle}>➕</span>
                        <h3 style={styles.cardTitle}>حجز موعد جديد</h3>
                    </div>
                    <form onSubmit={handleBooking} style={styles.form}>
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>الطبيب المختص</label>
                            <select required value={formData.doctor} onChange={(e) => setFormData({...formData, doctor: e.target.value})} style={styles.select}>
                                <option value="">-- اختر الطبيب --</option>
                                {doctors.map(doc => (
                                    <option key={doc.id} value={doc.id}>د. {doc.full_name} ({doc.specialty})</option>
                                ))}
                            </select>
                        </div>
                        <div style={styles.row}>
    {/* 📅 1. حقل التاريخ - مقفول على اليوم والمستقبل تلقائياً */}
    <div style={{ flex: 1 }}>
        <label style={styles.label}>التاريخ</label>
        
       <input
  type="date"
  required
  lang="en-GB" /* هي بتحول النص لـ dd/mm/yyyy بالإنكليزي */
  dir="ltr"    /* هي بتخلي اتجاه التاريخ من اليسار لليمين */
  style={styles.input}
  min={(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  })()}
  value={formData.appointment_date}
  onChange={(e) => setFormData({...formData, appointment_date: e.target.value})}
/>
    </div>

    {/* ⏰ 2. حقل الوقت - مرن وسلس ومفتوح بالكامل أثناء التدوير بدون أي كراشات */}
    <div style={{ flex: 1 }}>
        <label style={styles.label}>الوقت</label>
        <input 
            type="time" 
            required 
            style={styles.input} 
            value={formData.appointment_time} 
            onChange={(e) => setFormData({...formData, appointment_time: e.target.value})} 
        />
    </div>
</div>
                        
                        <div style={styles.inputGroup}>
                            <label style={styles.label}>ماذا تشعر؟ (الأعراض)</label>
                            <textarea style={styles.textarea} value={formData.reason} onChange={(e) => setFormData({...formData, reason: e.target.value})} placeholder="صف حالتك باختصار..."></textarea>
                        </div>
                        <button type="submit" disabled={loading} style={styles.submitBtn}>{loading ? 'جاري المعالجة...' : 'تأكيد طلب الحجز'}</button>
                        {message.text && <div style={{ ...styles.alert, backgroundColor: message.type === 'success' ? '#e8f5e9' : '#ffebee', color: message.type === 'success' ? '#2e7d32' : '#c62828' }}>{message.text}</div>}
                    </form>
                </section>

                {/* 🧠 🟢 الكرت المدمج الجديد بعد التعديل: التوجيه للاستشارة الطبية الذكية */}
{/* 🧠 🟢 الكرت المدمج الجديد: التوجيه لصفحة الاستشارة الطبية الذكية المنفصلة */}
<section style={styles.card}>
    <div style={styles.cardHeader}>
        <span style={{...styles.iconCircle, color: '#4f46e5', backgroundColor: '#e0e7ff'}}>🤖</span>
        <h3 style={styles.cardTitle}>الاستشارة الطبية الذكية</h3>
    </div>
    
    <div style={{...styles.form, textAlign: 'center', padding: '10px 0'}}>
        
        
        <button 
            type="button" 
            onClick={() => navigate('/ai-consultation')} // 👈 3. اكتب هنا مسار صفحة الذكاء الاصطناعي كما هو معرّف بملف App.js
            style={{
                ...styles.submitBtn, 
                backgroundColor: '#4f46e5',
                width: 'auto',
                padding: '12px 30px',
                borderRadius: '15px',
                fontSize: '13px',
                fontWeight: '900',
                cursor: 'pointer',
                boxShadow: '0 4px 6px -1px rgba(79, 70, 229, 0.2)'
            }}
        >
            الانتقال لصفحة التشخيص الذكي المطورة ←
        </button>
    </div>
</section>
                <section style={styles.card}>
                    <div style={styles.cardHeader}>
                        <span style={styles.iconCircle}>🔔</span>
                        <h3 style={styles.cardTitle}>مواعيدي المعلقة</h3>
                    </div>
                    <div style={styles.appointmentList}>
                        {appointments.filter(a => a.status !== 'completed').length === 0 ? (
                            <p style={styles.emptyState}>لا توجد مواعيد قادمة.</p>
                        ) : (
                            appointments.filter(a => a.status !== 'completed').map(app => (
                                <div key={app.id} style={styles.appointmentItem}>
                                    <div>
                                        <div style={styles.docName}>د. {app.doctor_name}</div>
                                        <div style={styles.appDate}>{app.appointment_date} | {formatTime12h(app.appointment_time)}</div>
                                    </div>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                                        <div style={{ ...styles.statusBadge, 
                                            backgroundColor: app.status === 'pending' ? '#fff9c4' : app.status === 'confirmed' ? '#c8e6c9' : app.status === 'ready' ? '#bbdefb' : '#ffcdd2',
                                            color: app.status === 'pending' ? '#856404' : app.status === 'confirmed' ? '#2e7d32' : app.status === 'ready' ? '#0d47a1' : '#c62828'
                                        }}>
                                            {app.status === 'pending' ? 'بانتظار الموظف' : app.status === 'confirmed' ? 'مؤكد - بانتظار الممرض' : app.status === 'ready' ? 'جاهز للفحص الطبي' : 'تم الرفض'}
                                        </div>
                                        {app.status !== 'cancelled' && <button onClick={() => handleCancelAppointment(app.id)} style={styles.cancelBtn}>إلغاء ❌</button>}
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>

                <section style={{ ...styles.card, gridColumn: '1 / -1', marginTop: '20px' }}>
                    <div style={styles.cardHeader}>
                        <span style={styles.iconCircle}>🧬</span>
                        <h3 style={styles.cardTitle}>الأرشيف الطبي (نتائج الزيارات السابقة)</h3>
                    </div>
                    <div style={styles.reportGrid}>
                        {medicalReports.length === 0 ? (
                            <div style={styles.noReports}>
                                <p>لا يوجد تقارير طبية مؤرشفة حتى الآن.</p>
                                <small>تظهر التقارير هنا فور اعتمادها من قبل طبيبك.</small>
                            </div>
                        ) : (
                            medicalReports.map(report => (
                                <div key={report.id} style={styles.fullReportCard}>
                                    <div style={styles.reportHeader}>
                                        <div style={styles.reportInfo}>
                                            <span style={styles.reportBadge}>زيارة مكتملة ✅</span>
                                            <span style={styles.reportDate}>التاريخ: {report.date}</span>
                                        </div>
                                        <div style={styles.hospitalBrand}>ARSN HOSPITAL</div>
                                    </div>

                                    <div style={styles.reportMain}>
                                        <div style={styles.vitalsSummary}>
                                            <h4 style={styles.sectionHeading}>🌡️ القياسات الحيوية والتأمين:</h4>
                                            <div style={styles.vitalsGrid}>
                                                <div style={styles.vitalsItem}><span>الزمرة:</span> <strong>{report.blood_group || 'A+'}</strong></div>
                                                <div style={styles.vitalsItem}><span>الحرارة:</span> <strong>{report.temperature || '--'}°</strong></div>
                                                <div style={styles.vitalsItem}><span>الضغط:</span> <strong>{report.blood_pressure || '--'}</strong></div>
                                                <div style={styles.vitalsItem}><span>الأكسجين:</span> <strong>{report.oxygen_level || '--'}%</strong></div>
                                                
                                                <div style={{...styles.vitalsItem, backgroundColor: '#eef2ff', gridColumn: 'span 2'}}>
                                                    <span>شركة التأمين:</span> <strong>{report.insurance_name || 'نقدي (لا يوجد)'}</strong>
                                                </div>
                                                <div style={{...styles.vitalsItem, backgroundColor: '#eef2ff', gridColumn: 'span 2'}}>
                                                    <span>نسبة التغطية:</span> <strong>{report.coverage_percentage ? report.coverage_percentage + '%' : '--'}</strong>
                                                </div>
                                            </div>
                                        </div>

                                        <div style={styles.divider}></div>

                                        <div style={styles.doctorContent}>
                                            <div style={styles.diagnosisBox}>
                                                <h4 style={styles.sectionHeading}>🩺 تشخيص الطبيب:</h4>
                                                <p style={styles.diagnosisText}>{report.diagnosis}</p>
                                            </div>
                                            <div style={styles.prescriptionBox}>
                                                <h4 style={styles.sectionHeading}>💊 الروشتة الطبية:</h4>
                                                <p style={styles.prescriptionText}>{report.prescription_note}</p>
                                            </div>
                                        </div>
                                    </div>
                                    <div style={styles.reportFooter}>صدر هذا التقرير إلكترونياً عن مشفى الحكمة الذكي</div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
};

const styles = {
    container: { padding: '30px', backgroundColor: '#f4f7fa', minHeight: '100vh', fontFamily: "'Tajawal', sans-serif" },
    header: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#1e293b', padding: '25px 40px', borderRadius: '30px', color: 'white', marginBottom: '30px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' },
    headerContent: { display: 'flex', alignItems: 'center', gap: '20px' },
    avatar: { width: '60px', height: '60px', backgroundColor: '#334155', borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '30px' },
    welcomeText: { fontSize: '22px', fontWeight: 'bold', margin: 0 },
    subText: { fontSize: '13px', opacity: 0.7, margin: '5px 0 0 0' },
    headerStats: { display: 'flex', alignItems: 'center', gap: '30px', backgroundColor: 'rgba(255,255,255,0.1)', padding: '10px 20px', borderRadius: '15px' },
    statBox: { fontSize: '14px', display: 'flex', flexDirection: 'column' },
    mainGrid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '25px' },
    card: { backgroundColor: 'white', borderRadius: '25px', padding: '30px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)', border: '1px solid #e2e8f0' },
    cardHeader: { display: 'flex', alignItems: 'center', gap: '15px', marginBottom: '25px' },
    iconCircle: { background: '#f1f5f9', width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '12px', fontSize: '18px' },
    cardTitle: { fontSize: '18px', fontWeight: '800', margin: 0, color: '#1e293b' },
    form: { display: 'flex', flexDirection: 'column', gap: '18px' },
    label: { fontSize: '13px', fontWeight: 'bold', color: '#64748b', display: 'block', marginBottom: '5px' },
    select: { width: '100%', padding: '12px', borderRadius: '12px', border: '2px solid #f1f5f9', outline: 'none', backgroundColor: '#f8fafc' },
    input: { width: '100%', padding: '12px', borderRadius: '12px', border: '2px solid #f1f5f9', backgroundColor: '#f8fafc' },
    textarea: { width: '100%', padding: '12px', borderRadius: '12px', border: '2px solid #f1f5f9', minHeight: '100px', backgroundColor: '#f8fafc' },
    row: { display: 'flex', gap: '15px' },
    submitBtn: { backgroundColor: '#2563eb', color: 'white', border: 'none', padding: '15px', borderRadius: '15px', fontWeight: 'bold', cursor: 'pointer', fontSize: '16px', transition: 'all 0.3s shadow' },
    appointmentList: { display: 'flex', flexDirection: 'column', gap: '12px' },
    appointmentItem: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px', backgroundColor: '#f8fafc', borderRadius: '20px', border: '1px solid #e2e8f0' },
    docName: { fontWeight: '800', color: '#334155' },
    appDate: { fontSize: '12px', color: '#64748b', marginTop: '4px' },
    statusBadge: { padding: '5px 12px', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' },
    cancelBtn: { color: '#ef4444', background: 'none', border: 'none', fontSize: '11px', fontWeight: 'bold', cursor: 'pointer', padding: 0 },
    reportGrid: { display: 'flex', flexDirection: 'column', gap: '25px' },
    fullReportCard: { backgroundColor: '#ffffff', borderRadius: '30px', border: '1px solid #e2e8f0', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.04)' },
    reportHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '20px 30px', backgroundColor: '#f8fafc', borderBottom: '2px dashed #e2e8f0' },
    reportBadge: { backgroundColor: '#dcfce7', color: '#166534', padding: '5px 15px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold' },
    reportDate: { fontSize: '12px', color: '#64748b', fontWeight: 'bold' },
    hospitalBrand: { fontSize: '12px', fontWeight: '900', color: '#2563eb', letterSpacing: '1px' },
    reportMain: { padding: '30px' },
    sectionHeading: { fontSize: '14px', fontWeight: '800', color: '#1e293b', marginBottom: '15px', display: 'flex', alignItems: 'center', gap: '8px' },
    vitalsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '15px' },
    vitalsItem: { backgroundColor: '#f1f5f9', padding: '12px', borderRadius: '15px', textAlign: 'center', fontSize: '12px' },
    doctorContent: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' },
    diagnosisBox: { backgroundColor: '#fdf2f2', padding: '20px', borderRadius: '20px', borderRight: '5px solid #ef4444' },
    prescriptionBox: { backgroundColor: '#eff6ff', padding: '20px', borderRadius: '20px', borderRight: '5px solid #3b82f6' },
    diagnosisText: { fontSize: '14px', color: '#451a1a', lineHeight: '1.7' },
    prescriptionText: { fontSize: '14px', color: '#172554', lineHeight: '1.7', fontWeight: 'bold' },
    divider: { height: '2px', backgroundColor: '#f1f5f9', margin: '25px 0' },
    reportFooter: { textAlign: 'center', padding: '15px', fontSize: '11px', color: '#94a3b8', backgroundColor: '#f8fafc' },
    noReports: { textAlign: 'center', padding: '50px', color: '#94a3b8' }
};

export default PatientDashboard;