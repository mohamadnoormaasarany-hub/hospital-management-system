import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [staffList, setStaffList] = useState([]); 
  const [patientList, setPatientList] = useState([]); 
  const [rooms, setRooms] = useState([]); 
  const [departments, setDepartments] = useState([]); 
  const [insuranceCompanies, setInsuranceCompanies] = useState([]); 
  const [roomFilter, setRoomFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  // حالات الإدارة والتعديل والتوظيف
  const [editingRoom, setEditingRoom] = useState(null); 
  const [newRoom, setNewRoom] = useState({ room_number: '', department: '', room_type: 'patient_room', status: 'available' });
  const [newInsurance, setNewInsurance] = useState({ company_name: '', coverage_percentage: '' });
  const [newBed, setNewBed] = useState({ room: '', bed_code: '' });
  const [bedDeptFilter, setBedDeptFilter] = useState('');
  const [newDepartment, setNewDepartment] = useState({ department_name: '' });
  const [editingDepartment, setEditingDepartment] = useState(null);
  const [editingStaff, setEditingStaff] = useState(null);
  const [editingInsurance, setEditingInsurance] = useState(null);
  const [editingPatient, setEditingPatient] = useState(null);
  
  // 🌟 حالات السجل الطبي الشامل الجديد للمريض بداخل لوحة الأدمن
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [selectedFullPatient, setSelectedFullPatient] = useState(null);
  const [fullPatientVitals, setFullPatientVitals] = useState(null);
  const [fullPatientReports, setFullPatientReports] = useState([]);
  const [fullPatientLabs, setFullPatientLabs] = useState([]);
  const [fullPatientRad, setFullPatientRad] = useState([]);
  const [fullPatientOps, setFullPatientOps] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);

  const [newStaff, setNewStaff] = useState({
    first_name: '', last_name: '', email: '', password: '', role: 'doctor', specialty: '', department: '', phone: ''
  });
  const [newPatient, setNewPatient] = useState({
    first_name: '',
    father_name: '',
    last_name: '',
    email: '',
    password: '123',
    date_of_birth: '', // 👈 حقل تاريخ الميلاد الجديد
    gender: '',        // 👈 حقل الجنس الجديد
    phone: ''          // 👈 حقل رقم الهاتف الجديد
});
  const adminName = localStorage.getItem('full_name') || 'مدير النظام';
  const token = localStorage.getItem('token');
  const headers = { Authorization: 'Bearer ' + token };

 // =========================================================
  // 🟢 1. دالة جلب البيانات الشاملة والمحصنة بالكامل ضد الكراش والتصفير
  // =========================================================
  const fetchData = async () => {
    setLoading(true);
    const config = { headers };

    try {
      // جلب البيانات بالتوازي من السيرفر
      const [uRes, dRes, nRes, pRes, rRes, depRes, iRes] = await Promise.all([
        axios.get('http://127.0.0.1:8000/api/users/', config),
        axios.get('http://127.0.0.1:8000/api/doctors/', config),
        axios.get('http://127.0.0.1:8000/api/nurses/', config), 
        axios.get('http://127.0.0.1:8000/api/patients/', config),
        axios.get('http://127.0.0.1:8000/api/rooms/', config),
        axios.get('http://127.0.0.1:8000/api/departments/', config),
        axios.get('http://127.0.0.1:8000/api/insurance-companies/', config)
      ]);

      // 🛡️ جدار حماية لضمان أن البيانات القادمة مصفوفات صالحة لتجنب كراش العدادات
      const currentDepartments = Array.isArray(depRes.data) ? depRes.data : [];
      setPatientList(Array.isArray(pRes.data) ? pRes.data : []);
      setRooms(Array.isArray(rRes.data) ? rRes.data : []);
      setDepartments(currentDepartments);
      setInsuranceCompanies(iRes.data || []);

      const usersData = Array.isArray(uRes.data) ? uRes.data : [];
      const doctorsData = Array.isArray(dRes.data) ? dRes.data : [];
      const nursesData = Array.isArray(nRes.data) ? nRes.data : [];

      // دمج وحساب بيانات الكادر المفرز
      const mergedStaff = usersData.filter(u => u && u.role !== 'patient').map(user => {
        let staffSpecialty = 'إدارة استقبال'; 
        
        // 🟢 قراءة معرّف القسم المخزن مركزياً في الحساب الأساسي مباشرة لمنع الاختفاء
        let departmentId = user.department?.id || user.department || user.department_id || ''; 

        if (user.role === 'doctor') {
          const doctorData = doctorsData.find(d => {
            if (!d) return false;
            const dUserId = d.user?.id || d.user || d.user_id;
            return String(dUserId) === String(user.id);
          });
          
          staffSpecialty = doctorData ? doctorData.specialty : 'طبيب عام';
          
          // 🟢 الإصلاح الجذري: سحب رقم القسم الفعلي من جدول الطبيب مباشرة ومنع التخمين النصي المسبب للاختفاء
          if (!departmentId && doctorData) {
            departmentId = doctorData.department?.id || doctorData.department || doctorData.department_id || '';
          }
        } 
        else if (user.role === 'nurse') {
          const nurseData = nursesData.find(n => {
            if (!n) return false;
            const nUserId = n.user?.id || n.user || n.user_id;
            return String(nUserId) === String(user.id);
          });
          
          if (nurseData) {
            departmentId = nurseData.department?.id || nurseData.department || nurseData.department_id || departmentId;
          }
          
          const deptData = departmentId ? currentDepartments.find(dep => String(dep.id) === String(departmentId)) : null;
          staffSpecialty = deptData ? `كادر تمريضي (${deptData.department_name || deptData.name})` : 'كادر تمريضي غير مفرز';
        } 
        else if (user.role === 'lab_tech') {
          staffSpecialty = 'أخصائي تحاليل مخبرية 🧪';
        }
        else if (user.role === 'radio_tech') {
          staffSpecialty = 'أخصائي تصوير شعاعي 🩻';
        } 
        else if (user.role === 'admin') {
          staffSpecialty = 'إدارة النظام';
        }

        const first = user.first_name || "";
        const father = user.father_name || "";
        const last = user.last_name || "";
        const formattedFullName = `${first} ${father} ${last}`.trim().replace(/\s+/g, ' ');

        return {
          ...user,
          displayName: formattedFullName || user.email,
          specialty: staffSpecialty,
          department: departmentId 
        };
      });

      setStaffList(mergedStaff);

    } catch (e) { 
      console.error("❌ خطأ في تحديث البيانات اللحظية المدمجة:", e); 
      alert("⚠️ عذراً، فشل جلب البيانات من المخدم!\nيرجى التأكد من أن سيرفر دجانغو (الترمينال الأسود) يعمل حالياً ولا يحتوي على أخطاء باك إند.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchData(); 
  }, []);

  // =========================================================
  // 🟢 2. دالة توظيف عضو جديد المزامنة لحظياً بالـ await
  // =========================================================
  // =========================================================
  // 🟢 2. دالة توظيف عضو جديد المزامنة لحظياً بالـ await (بعد التعديل)
  // =========================================================
  const handleRegisterStaff = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);

      // 1. تجهيز البيانات الأساسية المشتركة (بدون حقل القسم)
      const payload = {
        first_name: newStaff.first_name,
        father_name: newStaff.father_name,
        last_name: newStaff.last_name,
        email: newStaff.email,
        password: newStaff.password,
        role: newStaff.role,
      };

      // 2. إضافة حقل القسم فقط إذا كان الموظف طبيباً أو ممرضاً
      if (newStaff.role === 'doctor' || newStaff.role === 'nurse') {
        payload.department = newStaff.department ? parseInt(newStaff.department) : null;
      }

      // إضافة الاختصاص إن وجد (مثل حالة الأطباء)
      if (newStaff.specialty) {
        payload.specialty = newStaff.specialty;
      }

      // 3. إرسال البيانات إلى السيرفر
      await axios.post('http://127.0.0.1:8000/api/register/', payload, { headers });

      alert("تم توظيف العضو الجديد بنجاح ✅");

      // إجبار الريأكت على انتظار انتهاء جلب الداتا من قاعدة البيانات MySQL قبل تصفير الحقول
      if (typeof fetchData === 'function') {
          await fetchData(); 
      }

      // تصفير الحقول بعد الإضافة
      setNewStaff({
        first_name: '',
        father_name: '',
        last_name: '',
        email: '',
        password: '',
        role: 'doctor', // القيمة الافتراضية
        department: '',
        specialty: ''
      });

    } catch (error) {
      console.error("خطأ الإضافة وتأكيد الفرز:", error.response?.data || error.message);
      alert("❌ فشل توظيف العضو الجديد، تحقق من الاتصال أو عدم تكرار البريد الإلكتروني.");
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // 🟢 3. باقي دالات الإدارة وتحديث بيانات السجلات الطبية والغرف والتأمين والمرضى
  // =========================================================
  const viewFullPatientRecord = async (patient) => {
    setSelectedFullPatient(patient);
    setModalLoading(true);
    setShowPatientModal(true);
    const config = { headers };

    try {
      const [vitalsRes, reportsRes, labRes, radRes, opsRes] = await Promise.all([
        axios.get(`http://127.0.0.1:8000/api/vital-signs/`, config),
        axios.get(`http://127.0.0.1:8000/api/medical-reports/?patient=${patient.id}`, config),
        axios.get(`http://127.0.0.1:8000/api/lab-tests/`, config),
        axios.get(`http://127.0.0.1:8000/api/radiology/`, config),
        axios.get(`http://127.0.0.1:8000/api/operations/`, config)
      ]);

      setFullPatientVitals(vitalsRes.data.find(v => v.patient === patient.id || v.patient_id === patient.id) || null);
      setFullPatientReports(reportsRes.data);
      setFullPatientLabs(labRes.data.filter(l => l.patient_id === patient.id || l.visit_info?.patient === patient.id));
      setFullPatientRad(radRes.data.filter(r => r.patient_id === patient.id || r.visit_info?.patient === patient.id));
      setFullPatientOps(opsRes.data.filter(op => op.patient === patient.id));

    } catch (err) {
      console.error("❌ خطأ أثناء تجمع ملفات السجل الطبي الشامل:", err);
    } finally {
      setModalLoading(false);
    }
  };

  const handleAddRoom = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://127.0.0.1:8000/api/rooms/', { ...newRoom, department: parseInt(newRoom.department) }, { headers });
      alert("✅ تم إضافة الغرفة بنجاح!");
      setNewRoom({ room_number: '', department: '', room_type: 'patient_room', status: 'available' });
      setActiveTab('room_list');
      fetchData();
    } catch (error) { alert("❌ خطأ: رقم الغرفة مكرر أو البيانات غير مكتملة"); }
  };

  const handleAddPatient = async (e) => {
    e.preventDefault();
    try {
        await axios.post('http://127.0.0.1:8000/api/register/', {
            ...newPatient,
            role: 'patient'
        }, { headers });

        alert("✅ تم تسجيل المريض بنجاح بالاسم الثلاثي وبياناته الحيوية الشاملة!");
        setNewPatient({ 
            first_name: '', father_name: '', last_name: '', 
            email: '', password: '123', 
            date_of_birth: '', gender: '', phone: '' 
        });
        fetchData(); 
    } catch (err) {
        console.error("خطأ في إضافة المريض:", err);
        alert("❌ فشل إضافة المريض. تأكد أن الإيميل غير مكرر وصحيح.");
    }
  };

  const handleAddBed = async (e) => {
    e.preventDefault();
    const targetRoom = rooms.find(r => r.id === parseInt(newBed.room));
    
    if (targetRoom) {
      const currentBedCount = targetRoom.beds ? targetRoom.beds.length : 0;

      if (targetRoom.room_type === 'operation' && currentBedCount >= 1) {
        alert(`❌ عذراً! صالة العمليات رقم (${targetRoom.room_number}) ممتلئة بالكامل.\nالحد الأقصى المسموح به هو سرير واحد (1) فقط داخل غرف العمليات.`);
        return; 
      }
      if (targetRoom.room_type === 'patient_room' && currentBedCount >= 3) {
        alert(`❌ عذراً! الغرفة رقم (${targetRoom.room_number}) ممتلئة بالكامل.\nالحد الأقصى المسموح به هو 3 أسرة فقط لغرف إقامة المرضى.`);
        return; 
      }
    }

    try {
      await axios.post('http://127.0.0.1:8000/api/beds/', {
        room: parseInt(newBed.room),
        bed_code: newBed.bed_code,
        status: 'available'
      }, { headers });
      
      alert("✅ تم إضافة السرير بنجاح!");
      setNewBed({ room: '', bed_code: '' });
      setActiveTab('room_list'); 
      fetchData(); 
    } catch (error) { 
      alert("❌ فشل إضافة السرير، تحقق من اتصال السيرفر"); 
    }
  };

  const handleUpdateRoom = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`http://127.0.0.1:8000/api/rooms/${editingRoom.id}/`, editingRoom, { headers });
      alert("تم تحديث بيانات الغرفة بنجاح ✅");
      setEditingRoom(null);
      fetchData();
    } catch (error) { alert("❌ فشل تعديل الغرفة"); }
  };

  const handleDeleteRoom = async (id) => {
    if (window.confirm("🗑️ هل أنت متأكد من حذف هذه الغرفة نهائياً؟")) {
      try {
        await axios.delete(`http://127.0.0.1:8000/api/rooms/${id}/`, { headers });
        fetchData();
      } catch (error) { alert("❌ خطأ في الحذف"); }
    }
  };

  const handleQuickStatusUpdate = async (bedId, newStatus, roomId = null, roomType = null) => {
    try {
      const data = { status: newStatus };
      if (newStatus !== 'occupied') data.current_patient = "";
      
      await axios.patch(`http://127.0.0.1:8000/api/beds/${bedId}/`, data, { headers });
      
      if (roomId && roomType === 'operation' && newStatus === 'available') {
        await axios.patch(`http://127.0.0.1:8000/api/rooms/${roomId}/`, { status: 'available' }, { headers });
      }
      fetchData(); 
    } catch (error) { 
      alert("❌ خطأ في تحديث الحالة، تحقق من اتصال السيرفر"); 
    }
  };

  const handleAddInsurance = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://127.0.0.1:8000/api/insurance-companies/', newInsurance, { headers });
      alert("✅ تم إضافة شركة التأمين!");
      setNewInsurance({ company_name: '', coverage_percentage: '' });
      fetchData();
    } catch (error) { alert("❌ خطأ في إضافة الشركة"); }
  };

  const handleUpdateInsurance = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`http://127.0.0.1:8000/api/insurance-companies/${editingInsurance.id}/`, editingInsurance, { headers });
      alert("تم تحديث بيانات شركة التأمين بنجاح ✅");
      setEditingInsurance(null);
      fetchData();
    } catch (error) { alert("❌ فشل تعديل شركة التأمين"); }
  };

  const handleDeleteInsurance = async (id) => {
    if (window.confirm("🗑️ هل أنت متأكد من حذف شركة التأمين هذه؟")) {
      try {
        await axios.delete(`http://127.0.0.1:8000/api/insurance-companies/${id}/`, { headers });
        fetchData();
      } catch (error) { alert("❌ خطأ في حذف شركة التأمين"); }
    }
  };

  const handleDeleteUser = async (id) => {
    if (window.confirm("🗑️ هل تريد حذف هذا العضو من الكادر نهائياً؟")) {
      try {
        await axios.delete(`http://127.0.0.1:8000/api/users/${id}/`, { headers });
        alert("تم الحذف بنجاح ✅");
        fetchData();
      } catch (error) { alert("❌ خطأ في الحذف"); }
    }
  };

  const handleUpdateStaff = async (e) => {
    e.preventDefault();
    try {
      const targetDeptId = editingStaff.department ? parseInt(editingStaff.department) : null;

      await axios.patch(`http://127.0.0.1:8000/api/users/${editingStaff.id}/`, {
        first_name: editingStaff.first_name,
        father_name: editingStaff.father_name,
        last_name: editingStaff.last_name,
        email: editingStaff.email,
        role: editingStaff.role,
        department: targetDeptId 
      }, { headers });

      if (editingStaff.role === 'doctor') {
        const dRes = await axios.get('http://127.0.0.1:8000/api/doctors/', { headers });
        const docEntry = dRes.data.find(d => {
          const dUserId = d.user?.id || d.user || d.user_id;
          return String(dUserId) === String(editingStaff.id);
        });
        
        if (docEntry) {
          await axios.patch(`http://127.0.0.1:8000/api/doctors/${docEntry.id}/`, { specialty: editingStaff.specialty, department: targetDeptId }, { headers });
        } else {
          await axios.post(`http://127.0.0.1:8000/api/doctors/`, { user: editingStaff.id, specialty: editingStaff.specialty, department: targetDeptId }, { headers });
        }
      } 
      else if (editingStaff.role === 'nurse') {
        const nRes = await axios.get('http://127.0.0.1:8000/api/nurses/', { headers });
        const nurseEntry = nRes.data.find(n => {
          const nUserId = n.user?.id || n.user || n.user_id;
          return String(nUserId) === String(editingStaff.id);
        });
        
        if (nurseEntry) {
          await axios.patch(`http://127.0.0.1:8000/api/nurses/${nurseEntry.id}/`, { department: targetDeptId }, { headers });
        } else {
          await axios.post('http://127.0.0.1:8000/api/nurses/', { user: editingStaff.id, department: targetDeptId }, { headers });
        }
      }

      alert("تم تحديث بيانات و فرز العضو بنجاح ✅");
      setEditingStaff(null); 
      fetchData(); 
    } catch (error) {
      console.error("خطأ التعديل:", error.response?.data || error.message);
      alert("❌ فشل تعديل بيانات الكادر، تحقق من الاتصال أو تكرار البيانات.");
    }
  };

  const handleAddDepartment = async (e) => {
    e.preventDefault();
    try {
      await axios.post('http://127.0.0.1:8000/api/departments/', newDepartment, { headers });
      alert("✅ تم إضافة القسم الطبي بنجاح!");
      setNewDepartment({ department_name: '' });
      fetchData();
    } catch (error) { alert("❌ خطأ في إضافة القسم"); }
  };

  const handleUpdateDepartment = async (e) => {
    e.preventDefault();
    try {
      await axios.patch(`http://127.0.0.1:8000/api/departments/${editingDepartment.id}/`, editingDepartment, { headers });
      alert("تم تحديث القسم بنجاح ✅");
      setEditingDepartment(null);
      fetchData();
    } catch (error) { alert("❌ فشل تعديل القسم"); }
  };

  const handleDeleteDepartment = async (id) => {
    if (window.confirm("🗑️ هل أنت متأكد من حذف هذا القسم؟ قد يؤثر ذلك على الغرف والكادر التابع له!")) {
      try {
        await axios.delete(`http://127.0.0.1:8000/api/departments/${id}/`, { headers });
        fetchData();
      } catch (error) { alert("❌ خطأ في حذف القسم"); }
    }
  };

  const filterRoomsByBedStatus = (room) => {
    if (roomFilter === 'all') return true; 
    const hasBeds = room.beds && room.beds.length > 0;
    if (!hasBeds) return false;

    if (roomFilter === 'occupied') {
      if (room.room_type === 'patient_room') {
        return room.beds.some(b => b.status === 'occupied');
      } else {
        return room.status === 'occupied' || room.beds.some(b => b.status === 'occupied');
      }
    }
    if (roomFilter === 'available') {
      if (room.room_type === 'patient_room') {
        return room.beds.some(b => b.status === 'available');
      } else {
        return room.status !== 'occupied' && room.beds.some(b => b.status === 'available');
      }
    }
    return true;
  };

  const handleUpdatePatient = async (e) => {
    e.preventDefault();
    try {
        await axios.put(`http://127.0.0.1:8000/api/patients/${editingPatient.id}/`, editingPatient, { headers });
        alert("✅ تم تحديث بيانات المريض بنجاح!");
        setEditingPatient(null);
        fetchData();
    } catch (err) {
        console.error(err);
        alert(err.response?.data?.error || "❌ فشل التعديل، تأكد من صحة البيانات.");
    }
  };

  const handleDeletePatient = async (id) => {
    if (window.confirm("🗑️ هل أنت متأكد من حذف هذا المريض نهائياً؟")) {
      try {
          await axios.delete(`http://127.0.0.1:8000/api/patients/${id}/`, { headers });
          alert("🗑️ تم حذف حساب المريض وملفه الطبي بالكامل بنجاح!");
          fetchData();
      } catch (err) {
          console.error(err);
          alert("❌ فشل عملية الحذف.");
      }
    }
  };

  return (
    <div className="flex min-h-screen bg-[#F4F7FC] text-right font-sans selection:bg-[#7dd3fc]/30" dir="rtl">
      
      {/* 🌟 الشريط الجانبي (Sidebar) - هوية ARSN البصرية */}
      <aside className="w-80 bg-gradient-to-b from-slate-900 to-slate-800 text-white shadow-[10px_0_30px_rgba(0,0,0,0.05)] sticky top-0 h-screen flex flex-col transition-all z-40 border-l border-slate-700/50">
        <div className="p-10 border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm relative overflow-hidden">
          <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-l from-[#b497d6] to-[#7dd3fc]"></div>
          <div className="flex items-center gap-2 justify-center mb-3 relative z-10">
            <h1 className="text-5xl font-black tracking-tighter drop-shadow-lg">
             <span className="text-[#d8b4fe]">AR</span><span className="text-[#7dd3fc]">SN</span>
            </h1>
          </div>
          <p className="text-[10px] text-slate-400 text-center font-bold uppercase tracking-[0.3em] relative z-10">ARSN HOSPITAL</p>
          <div className="mt-4 inline-block w-full text-center">
             <span className="bg-slate-800/80 border border-slate-700 text-[#7dd3fc] px-4 py-1.5 rounded-full text-[10px] font-black tracking-widest uppercase">
               {adminName || 'Admin'}
             </span>
          </div>
        </div>
        
        <nav className="mt-8 px-5 flex-1 space-y-2 overflow-y-auto custom-scrollbar">
          {[
            { id: 'overview', label: 'الإحصائيات العامة', icon: '📊' },
            { id: 'add_staff_view', label: 'توظيف كادر جديد', icon: '👨‍💼' },
            { id: 'add_room_view', label: 'إضافة غرفة جديدة', icon: '🚪' },
            { id: 'room_list', label: 'توزيع الغرف والأسرة', icon: '🗺️' },
            { id: 'department_list', label: 'الأقسام الطبية', icon: '🏥' },
            { id: 'staff_list', label: 'سجل الكادر', icon: '👥' },
            { id: 'patient_management', label: 'إدارة المرضى', icon: '🚑' },
            { id: 'insurance_list', label: 'شركات التأمين', icon: '🛡️' },
          ].map(item => (
            <button 
              key={item.id} 
              onClick={() => setActiveTab(item.id)} 
              className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all duration-300 group ${
                activeTab === item.id 
                  ? 'bg-gradient-to-r from-[#b497d6]/20 to-[#7dd3fc]/20 border border-[#b497d6]/30 shadow-lg text-white translate-x-[-6px]' 
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
              }`}
            >
              <span className={`text-xl transition-transform duration-300 ${activeTab === item.id ? 'scale-110 drop-shadow-md' : 'group-hover:scale-110'}`}>{item.icon}</span>
              <span className={`font-black text-sm tracking-wide ${activeTab === item.id ? 'text-white' : ''}`}>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-6">
          <button onClick={() => { localStorage.clear(); navigate('/login'); }} className="w-full bg-rose-500/10 text-rose-400 p-4 rounded-2xl font-black border border-rose-500/20 hover:bg-rose-500 hover:text-white hover:shadow-[0_0_20px_rgba(244,63,94,0.3)] transition-all text-xs uppercase tracking-widest flex items-center justify-center gap-2">
            <span>تسجيل الخروج</span> <span>🚪</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8 md:p-12 overflow-y-auto relative z-10">
        
        {/* 🌟 1. نظرة عامة (Overview) */}
        {activeTab === 'overview' && (
          <div className="animate-in fade-in duration-700 slide-in-from-bottom-4">
            <div className="flex items-center gap-4 mb-10">
              <div className="w-2 h-10 bg-gradient-to-b from-[#b497d6] to-[#7dd3fc] rounded-full"></div>
              <h2 className="text-4xl font-black text-slate-800 tracking-tight">نظرة عامة على النظام</h2>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6">
              {[
                { label: 'الكادر الطبي', val: staffList.length, color: 'from-[#b497d6] to-purple-600', shadow: 'shadow-purple-200', tab: 'staff_list', icon: '👨‍⚕️' },
                { label: 'المرضى المسجلين', val: patientList.length, color: 'from-[#7dd3fc] to-blue-600', shadow: 'shadow-blue-200', tab: 'patient_management', icon: '🚑' },
                { label: 'غرف متاحة', val: rooms.filter(r => r.status === 'available').length, color: 'from-emerald-400 to-teal-500', shadow: 'shadow-teal-200', tab: 'room_list', icon: '🛏️' },
                { label: 'شركات التأمين', val: insuranceCompanies.length, color: 'from-amber-400 to-orange-500', shadow: 'shadow-orange-200', tab: 'insurance_list', icon: '🛡️' },
                { label: 'الأقسام المتاحة', val: departments.length, color: 'from-rose-400 to-red-500', shadow: 'shadow-rose-200', tab: 'department_list', icon: '🏥' },
              ].map((s, i) => (
                <div 
                  key={i} 
                  onClick={() => setActiveTab(s.tab)} 
                  className="bg-white rounded-[2rem] p-1 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer group"
                >
                  <div className="bg-slate-50/50 rounded-[1.8rem] p-6 h-full flex flex-col justify-between relative overflow-hidden">
                    <div className={`absolute -right-4 -top-4 w-24 h-24 bg-gradient-to-br ${s.color} opacity-10 rounded-full blur-2xl group-hover:opacity-20 transition-opacity`}></div>
                    <div className="flex justify-between items-start mb-4 relative z-10">
                      <p className="text-slate-500 font-black text-[11px] uppercase tracking-wider">{s.label}</p>
                      <span className="text-2xl opacity-80 group-hover:scale-110 transition-transform">{s.icon}</span>
                    </div>
                    <div className="flex justify-between items-baseline mt-auto relative z-10">
                      <h3 className={`text-4xl font-black bg-gradient-to-r ${s.color} bg-clip-text text-transparent`}>{s.val}</h3>
                      <div className={`w-8 h-8 rounded-full bg-gradient-to-r ${s.color} text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-md -translate-x-2 group-hover:translate-x-0`}>
                        <span className="text-sm font-bold">←</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 🌟 2. توظيف كادر جديد */}
        {activeTab === 'add_staff_view' && (
  <div className="max-w-4xl mx-auto animate-in zoom-in-95 duration-500">
    <div className="bg-white p-10 md:p-14 rounded-[3.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-[#b497d6]/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-40 h-40 bg-[#7dd3fc]/10 rounded-full blur-3xl"></div>
      
      <div className="text-center mb-10 relative z-10">
        <div className="w-20 h-20 bg-gradient-to-br from-[#b497d6] to-purple-600 rounded-[2rem] flex items-center justify-center text-4xl text-white mx-auto mb-6 shadow-xl shadow-purple-200 rotate-3 hover:rotate-0 transition-transform">➕</div>
        <h2 className="text-3xl font-black text-slate-800 tracking-tight">توظيف عضو جديد في الكادر</h2>
        <p className="text-slate-400 font-bold text-xs mt-2">يرجى ملء البيانات بدقة لإنشاء حساب وصلاحيات الموظف</p>
      </div>

      <form onSubmit={handleRegisterStaff} className="grid grid-cols-1 md:grid-cols-2 gap-6 text-right relative z-10">
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">الاسم الأول</label>
          <input required className="w-full p-4 bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none font-bold text-slate-700 transition-all" placeholder="الاسم الأول" value={newStaff.first_name} onChange={e => setNewStaff({...newStaff, first_name: e.target.value})} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">اسم الأب</label>
          <input required className="w-full p-4 bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none font-bold text-slate-700 transition-all" placeholder="اسم الأب" value={newStaff.father_name || ''} onChange={e => setNewStaff({...newStaff, father_name: e.target.value})} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">الكنية</label>
          <input required className="w-full p-4 bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none font-bold text-slate-700 transition-all" placeholder="الكنية" value={newStaff.last_name} onChange={e => setNewStaff({...newStaff, last_name: e.target.value})} />
        </div>
        <div className="space-y-1">
          <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">البريد الإلكتروني</label>
          <input required type="email" className="w-full p-4 bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none font-bold text-slate-700 text-left transition-all" placeholder="email@arsn.com" dir="ltr" value={newStaff.email} onChange={e => setNewStaff({...newStaff, email: e.target.value})} />
        </div>
        <div className="space-y-1 md:col-span-2">
          <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">كلمة المرور الافتراضية</label>
          <input required type="password" className="w-full p-4 bg-slate-50/80 border border-slate-200 focus:bg-white focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none font-bold text-slate-700 text-center transition-all tracking-widest" placeholder="••••••••" value={newStaff.password} onChange={e => setNewStaff({...newStaff, password: e.target.value})} />
        </div>
        
        {/* 🟢 تمت إضافة الـ div الحاوي المفقود هنا لضبط التصميم */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:col-span-2 bg-slate-50 p-6 rounded-[2rem] border border-slate-100 mt-2">
          <div className="space-y-1">
            <label className="text-[10px] font-black text-[#b497d6] mr-4 uppercase">الدور الوظيفي</label>
            <select
              className="w-full p-4 bg-white border border-slate-200 focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none transition-all font-bold cursor-pointer text-slate-700"
              value={newStaff.role}
              onChange={(e) => setNewStaff({ ...newStaff, role: e.target.value })}
            >
              <option value="">-- حدد المنصب --</option>
              <option value="doctor">طبيب طبي </option>
              <option value="nurse">ممرض / ممرضة </option>
              <option value="lab_tech">فني مختبر تحاليل </option>
              <option value="radio_tech">فني تصوير أشعة </option> 
              <option value="employee">موظف استقبال </option>
              <option value="admin">مدير نظام </option>
            </select>
          </div>

          {/* شرط إظهار القسم للطبيب والممرض فقط */}
          {(newStaff.role === 'doctor' || newStaff.role === 'nurse') && (
            <div className="space-y-1 animate-in fade-in duration-300">
              <label className="text-[10px] font-black text-[#7dd3fc] mr-4 uppercase">القسم الطبي للفرز</label>
              <select 
                required
                className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none transition-all font-bold cursor-pointer text-slate-700"
                value={newStaff.department}
                onChange={e => setNewStaff({...newStaff, department: e.target.value})}
              >
                <option value="">-- حدد القسم --</option>
                {departments && departments.map(dep => (
                  <option key={dep.id} value={dep.id}>{dep.department_name || dep.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* شرط إظهار التخصص الدقيق للطبيب فقط */}
          {newStaff.role === 'doctor' && (
            <div className="animate-in fade-in duration-500 md:col-span-2 space-y-1 mt-2">
              <label className="text-[10px] font-black text-indigo-500 mr-4 uppercase">التخصص الدقيق للطبيب</label>
              <select 
                required
                className="w-full p-4 bg-indigo-50/50 border border-indigo-200 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10 rounded-2xl outline-none transition-all font-bold text-center text-indigo-700 cursor-pointer"
                value={newStaff.specialty}
                onChange={e => setNewStaff({...newStaff, specialty: e.target.value})}
              >
                <option value="">-- اختر اختصاص الطبيب الدقيق --</option>
                <option value="طبيب تخدير">طبيب تخدير (Anesthesiologist)</option>
                <option value="جراحة عامة">جراحة عامة</option>
                <option value="طب الأطفال">طب الأطفال</option>
                <option value="العيادة الداخلية">العيادة الداخلية</option>
                <option value="القلبية">القلبية</option>
                <option value="عظمية">عظمية</option>
                <option value="نسائية وتوليد">نسائية وتوليد</option>
                <option value="عصبية">عصبية</option>
                <option value="عيون">عيون</option>
                <option value="أذن أنف حنجرة">أذن أنف حنجرة</option>
                <option value="طوارئ">طوارئ</option>
              </select>
            </div>
          )}  
        </div> {/* 🟢 نهاية الـ div الحاوي */}      

        <div className="md:col-span-2 mt-8">
          <button 
            type="submit" 
            disabled={loading} 
            className={`w-full py-5 rounded-2xl font-black text-sm tracking-widest transition-all duration-300 shadow-lg ${loading ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none' : 'bg-gradient-to-r from-[#b497d6] to-[#7dd3fc] text-white hover:opacity-90 hover:shadow-purple-200 active:scale-[0.99]'}`}
          >
            {loading ? 'جاري إنشاء السجل الوظيفي... ⏳' : ' تأكيد التوظيف'}
          </button>
        </div>
      </form>
    </div>
  </div>
)}

        {/* 🌟 3. خريطة توزيع الغرف */}
        {activeTab === 'room_list' && (
          <div className="animate-in fade-in duration-700 text-right" dir="rtl">
            <div className="flex flex-col md:flex-row justify-between items-center mb-10 bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-[#b497d6]/10 text-[#b497d6] rounded-2xl flex items-center justify-center text-2xl">🗺️</div>
                <div>
                  <h2 className="text-2xl font-black text-slate-800 tracking-tight">الغرف والأسرة </h2>
                  <p className="text-xs font-bold text-slate-400">نظام المراقبة والتحكم بالأسرة</p>
                </div>
              </div>
              <div className="flex bg-slate-50 p-1.5 rounded-[1.5rem] border border-slate-100 gap-1">
                {[
                  { id: 'all', label: 'الكل 🏢' },
                  { id: 'available', label: 'متاح 🟢' },
                  { id: 'occupied', label: 'مشغول 🔴' }
                ].map(f => (
                  <button key={f.id} onClick={() => setRoomFilter(f.id)} className={`px-6 py-2.5 rounded-2xl text-[11px] font-black transition-all ${roomFilter === f.id ? 'bg-white text-slate-800 shadow-sm border border-slate-200' : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'}`}>
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {/* صالات العمليات */}
            <div className="mb-12">
              <h3 className="text-xl font-black text-slate-700 mb-6 flex items-center gap-3">
                <span className="w-3 h-8 bg-[#b497d6] rounded-full"></span>
                صالات العمليات الجراحية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.filter(r => r.room_type === 'operation' && filterRoomsByBedStatus(r)).map(room => (
                  <div key={room.id} className="bg-white p-1 rounded-[2.5rem] shadow-sm hover:shadow-xl transition-all duration-300 group border border-slate-100">
                    <div className="bg-slate-50/50 p-6 rounded-[2.2rem] h-full relative">
                      <div className="absolute top-5 left-5 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setEditingRoom(room)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 hover:text-[#7dd3fc] transition-colors">⚙️</button>
                        <button onClick={() => handleDeleteRoom(room.id)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 hover:text-rose-500 transition-colors">🗑️</button>
                      </div>

                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <h3 className="text-2xl font-black text-slate-800 mb-1">صالة {room.room_number}</h3>
                          <span className="text-[10px] bg-[#b497d6]/10 text-[#b497d6] px-3 py-1 rounded-full font-black uppercase tracking-wider">{room.dep_name || room.department_name}</span>
                        </div>
                      </div>

                      <div className="mb-6">
                        {(!room.beds || room.beds.length === 0) ? (
                          <div className="bg-amber-50 border border-amber-100 p-3 rounded-2xl flex items-center gap-2">
                            <span className="text-amber-500">⚠️</span>
                            <span className="text-[10px] font-black text-amber-700">بانتظار إضافة طاولة جراحة</span>
                          </div>
                        ) : (
                          <div className={`p-3 rounded-2xl flex items-center gap-2 border ${room.status === 'occupied' ? 'bg-rose-50 border-rose-100' : 'bg-emerald-50 border-emerald-100'}`}>
                            <div className={`w-2 h-2 rounded-full ${room.status === 'occupied' ? 'bg-rose-500 animate-ping' : 'bg-emerald-500'}`}></div>
                            <span className={`text-[10px] font-black ${room.status === 'occupied' ? 'text-rose-700' : 'text-emerald-700'}`}>
                              {room.status === 'occupied' ? 'محجوزة (قيد جراحة)' : 'الصالة مستعدة'}
                            </span>
                          </div>
                        )}
                      </div>
                      
                      <div className="space-y-3">
                        {room.beds && room.beds.map(bed => {
                          const isBedOccupied = room.status === 'occupied' || bed.status === 'occupied';
                          return (
                          <div key={bed.id} className={`p-4 rounded-2xl border transition-all duration-300 ${isBedOccupied ? 'bg-white border-rose-100 shadow-sm' : 'bg-white border-slate-100'}`}>
                            <div className="flex justify-between items-center mb-2">
                              <p className="font-black text-sm text-slate-700">🛏️ طاولة {bed.bed_code}</p>
                              <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg ${isBedOccupied ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                {isBedOccupied ? 'مشغول' : 'متاح'}
                              </span>
                            </div>
                            
                            {isBedOccupied && (
                              <div className="bg-slate-50 p-2 rounded-xl mb-3 border border-slate-100">
                                <p className="text-[9px] text-slate-400 font-bold mb-0.5">المريض/الحالة:</p>
                                <p className="text-[11px] font-black text-slate-700 truncate">{bed.current_patient || 'قيد الجراحة'}</p>
                              </div>
                            )}

                            {isBedOccupied && (
                              <button onClick={() => handleQuickStatusUpdate(bed.id, 'available', room.id, room.room_type)} className="w-full bg-slate-800 text-white py-2 rounded-xl text-[10px] font-black hover:bg-slate-700 transition-colors">
                                إنهاء الجراحة وتحرير الصالة 🔓
                              </button>
                            )}
                          </div>
                        )})}
                      </div>
                    </div>
                  </div>
                ))}
                {rooms.filter(r => r.room_type === 'operation').length === 0 && (
                  <div className="col-span-full py-12 text-center bg-white rounded-[2.5rem] border border-dashed border-slate-200">
                    <p className="text-sm font-bold text-slate-400">لا توجد صالات عمليات مضافة حالياً.</p>
                  </div>
                )}
              </div>
            </div>

            {/* غرف المرضى */}
            <div>
              <h3 className="text-xl font-black text-slate-700 mb-6 flex items-center gap-3">
                <span className="w-3 h-8 bg-[#7dd3fc] rounded-full"></span>
                أجنحة وغرف المرضى
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {rooms.filter(r => r.room_type === 'patient_room' && filterRoomsByBedStatus(r)).map(room => (
                  <div key={room.id} className="bg-white p-1 rounded-[2.5rem] shadow-sm hover:shadow-xl transition-all duration-300 group border border-slate-100">
                    <div className="bg-slate-50/50 p-6 rounded-[2.2rem] h-full relative">
                      <div className="absolute top-5 left-5 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setEditingRoom(room)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 hover:text-[#b497d6] transition-colors">⚙️</button>
                        <button onClick={() => handleDeleteRoom(room.id)} className="w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-sm text-slate-400 hover:text-rose-500 transition-colors">🗑️</button>
                      </div>

                      <div className="flex justify-between items-start mb-6">
                        <div>
                          <h3 className="text-2xl font-black text-slate-800 mb-1">غرفة {room.room_number}</h3>
                          <span className="text-[10px] bg-[#7dd3fc]/10 text-blue-600 px-3 py-1 rounded-full font-black uppercase tracking-wider">{room.dep_name || room.department_name}</span>
                        </div>
                        <div className="text-3xl opacity-50">🚪</div>
                      </div>
                      
                      <div className="grid grid-cols-1 gap-3 mt-4">
                        {room.beds && room.beds.map(bed => (
                          <div key={bed.id} className={`p-4 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${bed.status === 'occupied' ? 'bg-white border-rose-100 shadow-sm' : 'bg-white border-slate-100'}`}>
                            
                            <div className="flex justify-between items-center mb-2">
                              <p className="font-black text-sm text-slate-700">🛏️ سرير {bed.bed_code}</p>
                              <span className={`text-[9px] font-black px-2.5 py-1 rounded-lg ${bed.status === 'occupied' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                                {bed.status === 'occupied' ? 'مشغول' : 'متاح'}
                              </span>
                            </div>
                              
                            {bed.status === 'occupied' && (
                              <div className="bg-slate-50 p-2.5 rounded-xl mb-3 border border-slate-100">
                                <p className="text-[9px] text-slate-400 font-bold mb-1">المريض المقيم:</p>
                                <p className="text-xs font-black text-slate-700 truncate">{bed.current_patient || 'غير مسجل'}</p>
                              </div>
                            )}

                            {bed.status === 'occupied' && (
                              <button onClick={() => handleQuickStatusUpdate(bed.id, 'available')} className="mt-auto w-full bg-slate-800 text-white py-2 rounded-xl text-[10px] font-black hover:bg-slate-700 transition-colors">
                                إنهاء الإقامة وإخلاء السرير 🔓
                              </button>
                            )}
                          </div>
                        ))}

                        {(!room.beds || room.beds.length === 0) && (
                          <p className="text-[10px] text-slate-400 italic text-center py-8 bg-white rounded-2xl border border-dashed border-slate-200">
                            لا توجد أسرة في هذه الغرفة.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 🌟 4. إضافة غرفة وسرير */}
        {activeTab === 'add_room_view' && (
          <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            
            {/* كرت إضافة غرفة */}
            <div className="bg-white p-1 rounded-[3.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 group hover:shadow-2xl transition-all">
              <div className="bg-slate-50/30 p-10 md:p-12 rounded-[3.3rem] h-full">
                <div className="w-20 h-20 bg-gradient-to-br from-[#b497d6] to-purple-500 rounded-[2rem] flex items-center justify-center text-4xl text-white mx-auto mb-6 shadow-lg shadow-purple-200">🚪</div>
                <h2 className="text-2xl font-black text-slate-800 text-center mb-8">إعداد غرفة طبية جديدة</h2>
                
                <form onSubmit={handleAddRoom} className="space-y-5 text-right">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">رقم الغرفة (أرقام فقط)</label>
                    <input 
                      required type="number" min="1" 
                      className="w-full p-4 bg-white border border-slate-200 focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl outline-none font-black text-xl text-center transition-all" 
                      placeholder="مثال: 101" 
                      value={newRoom.room_number} 
                      onChange={e => setNewRoom({...newRoom, room_number: parseInt(e.target.value) || ''})} 
                    />
                  </div>
                    
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">القسم الطبي</label>
                    <select required className="w-full p-4 bg-white border border-slate-200 focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/10 rounded-2xl font-black text-center cursor-pointer transition-all text-slate-700" value={newRoom.department} onChange={e => setNewRoom({...newRoom, department: e.target.value})}>
                      <option value="">-- اختر القسم الطبي --</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.department_name || d.name}</option>)}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-[#b497d6] mr-4 uppercase">تصنيف الغرفة</label>
                    <select required className="w-full p-4 bg-[#b497d6]/10 border border-[#b497d6]/30 focus:border-[#b497d6] focus:ring-4 focus:ring-[#b497d6]/20 rounded-2xl font-black text-center cursor-pointer transition-all text-purple-700" value={newRoom.room_type} onChange={e => setNewRoom({...newRoom, room_type: e.target.value})}>
                      <option value="patient_room">غرفة إقامة مرضى وأسِرّة 🛏️</option>
                      <option value="operation">صالة عمليات جراحية 🎬</option>
                    </select>
                  </div>

                  <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-xl mt-8">تأكيد وإنشاء الغرفة ✅</button>
                </form>
              </div>
            </div>

            {/* كرت إضافة سرير */}
            <div className="bg-white p-1 rounded-[3.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 group hover:shadow-2xl transition-all">
              <div className="bg-slate-50/30 p-10 md:p-12 rounded-[3.3rem] h-full">
                <div className="w-20 h-20 bg-gradient-to-br from-[#7dd3fc] to-blue-500 rounded-[2rem] flex items-center justify-center text-4xl text-white mx-auto mb-6 shadow-lg shadow-blue-200">🛏️</div>
                <h2 className="text-2xl font-black text-slate-800 text-center mb-8">إضافة سرير / طاولة جراحة</h2>
                
                <form onSubmit={handleAddBed} className="space-y-5 text-right">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">1. تحديد القسم</label>
                    <select required className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl font-black text-center cursor-pointer transition-all text-slate-700" value={bedDeptFilter} onChange={e => { setBedDeptFilter(e.target.value); setNewBed({...newBed, room: ''}); }}>
                      <option value="">-- حدد القسم أولاً --</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.department_name || d.name}</option>)}
                    </select>
                  </div>

                  {bedDeptFilter && (
                    <div className="animate-in slide-in-from-top-2 duration-300 space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">2. الغرفة المستهدفة</label>
                      <select required className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl font-black text-center cursor-pointer transition-all text-slate-700" value={newBed.room} onChange={e => setNewBed({...newBed, room: e.target.value})}>
                        <option value="">-- اختر الغرفة --</option>
                        {rooms.filter(r => r.department === parseInt(bedDeptFilter) && r.room_type === 'patient_room').length > 0 && (
                          <optgroup label="🛏️ غرف المرضى">
                            {rooms.filter(r => r.department === parseInt(bedDeptFilter) && r.room_type === 'patient_room').map(r => <option key={r.id} value={r.id}>غرفة {r.room_number}</option>)}
                          </optgroup>
                        )}
                        {rooms.filter(r => r.department === parseInt(bedDeptFilter) && r.room_type === 'operation').length > 0 && (
                          <optgroup label="🎬 صالات العمليات">
                            {rooms.filter(r => r.department === parseInt(bedDeptFilter) && r.room_type === 'operation').map(r => <option key={r.id} value={r.id}>صالة {r.room_number}</option>)}
                          </optgroup>
                        )}
                      </select>
                      {rooms.filter(r => r.department === parseInt(bedDeptFilter)).length === 0 && (
                        <p className="text-amber-500 text-[10px] font-bold text-center mt-2">⚠️ لا يوجد غرف في هذا القسم.</p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-4 uppercase">3. رمز / رقم السرير</label>
                    <input required className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-black text-xl text-center transition-all uppercase" placeholder="مثال: A-12" value={newBed.bed_code} onChange={e => setNewBed({...newBed, bed_code: e.target.value})} />
                  </div>

                  <button type="submit" className="w-full bg-gradient-to-r from-[#7dd3fc] to-blue-500 text-white py-5 rounded-2xl font-black text-sm hover:opacity-90 transition-all shadow-lg shadow-blue-200 mt-8">تثبيت السرير بالغرفة 🛏️</button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* 🌟 5. سجل الموظفين والأطباء */}
        {activeTab === 'staff_list' && (
          <div className="animate-in fade-in duration-700 bg-white rounded-[3rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] overflow-hidden border border-slate-100">
            <div className="p-8 md:p-10 bg-slate-50/50 border-b border-slate-100 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-[#b497d6] to-[#7dd3fc] rounded-2xl flex items-center justify-center text-white text-xl shadow-lg">👥</div>
                <h2 className="text-2xl font-black text-slate-800 tracking-tight">الدليل الشامل للكادر الطبي والإداري</h2>
              </div>
              <span className="bg-white px-4 py-2 rounded-full text-xs font-black text-slate-500 border shadow-sm">إجمالي الكادر: {staffList.length}</span>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-white text-slate-400 font-black text-[10px] uppercase tracking-wider">
                    <th className="p-6 border-b border-slate-100 whitespace-nowrap">الاسم الكامل</th>
                    <th className="p-6 border-b border-slate-100">المنصب الوظيفي</th>
                    <th className="p-6 border-b border-slate-100">القسم / التخصص</th>
                    <th className="p-6 border-b border-slate-100 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {staffList.map(s => (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition-colors group">
                      <td className="p-6">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg shadow-inner">
                            {s.role === 'doctor' ? '👨‍⚕️' : s.role === 'nurse' ? '🧑‍⚕️' : '👤'}
                          </div>
                          <span className="font-black text-slate-800 whitespace-nowrap">{s.displayName}</span>
                        </div>
                      </td>
                      <td className="p-6">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                          s.role === 'doctor' ? 'bg-[#b497d6]/10 text-purple-700 border border-[#b497d6]/20' : 
                          s.role === 'admin' ? 'bg-slate-900 text-white' : 
                          'bg-[#7dd3fc]/10 text-blue-700 border border-[#7dd3fc]/20'
                        }`}>
                          {s.role}
                        </span>
                      </td>
                      <td className="p-6">
                        <span className="font-bold text-slate-500 text-xs bg-slate-100 px-3 py-1.5 rounded-xl">{s.specialty || 'عام'}</span>
                      </td>
                      <td className="p-6 text-center">
                        <div className="flex items-center justify-center gap-2 opacity-50 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => setEditingStaff(s)} className="w-8 h-8 bg-white border shadow-sm rounded-lg flex items-center justify-center text-slate-400 hover:text-[#b497d6] hover:border-[#b497d6] transition-all">⚙️</button>
                          <button onClick={() => handleDeleteUser(s.id)} className="w-8 h-8 bg-white border shadow-sm rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-500 hover:border-rose-500 transition-all text-xs">🗑️</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 🌟 6. الأقسام الطبية */}
        {activeTab === 'department_list' && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700" dir="rtl">
            
            {/* إضافة قسم */}
            <div className="xl:col-span-1 bg-white p-10 rounded-[3.5rem] shadow-xl border border-slate-50 h-fit text-right relative overflow-hidden">
              <div className="absolute top-0 right-0 w-full h-2 bg-gradient-to-r from-rose-400 to-red-500"></div>
              <h2 className="text-2xl font-black mb-2 text-slate-800">إضافة قسم طبي 🏥</h2>
              <p className="text-xs font-bold text-slate-400 mb-8">تعريف هيكلية الأقسام في المشفى</p>
              
              <form onSubmit={handleAddDepartment} className="space-y-6">
                <input 
                  required type="text" 
                  className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-400 focus:ring-4 focus:ring-rose-400/10 rounded-2xl outline-none font-bold transition-all text-center text-sm" 
                  placeholder="اسم القسم (مثال: العناية المشددة)" 
                  value={newDepartment.department_name} 
                  onChange={e => setNewDepartment({ department_name: e.target.value })} 
                />
                <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-slate-800 transition-all duration-300 text-sm">
                  اعتماد القسم 
                </button>
              </form>
            </div>

            {/* عرض الأقسام */}
            <div className="xl:col-span-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {departments.map(dep => {
                  const depName = dep.department_name || dep.name || "";
                  const depStaff = staffList.filter(s => {
                    const staffDepId = s.department_id || (s.department && s.department.id) || s.department;
                    if (staffDepId && String(staffDepId) === String(dep.id)) return true;
                    const normalizedDep = depName.toLowerCase();
                    const normalizedSpecialty = (s.specialty || "").toLowerCase();
                    if (normalizedDep.includes('أطفال') || normalizedDep.includes('pediat')) return normalizedSpecialty.includes('أطفال') || normalizedSpecialty.includes('pediat');
                    if (normalizedDep.includes('جراحة') || normalizedDep.includes('surger')) return normalizedSpecialty.includes('جراحة') || normalizedSpecialty.includes('surger');
                    if (normalizedDep.includes('تخدير') || normalizedDep.includes('anesthes')) return normalizedSpecialty.includes('تخدير') || normalizedSpecialty.includes('anesthes');
                    if (normalizedDep.includes('قلب') || normalizedDep.includes('cardio')) return normalizedSpecialty.includes('قلب') || normalizedSpecialty.includes('cardio');
                    if (normalizedDep.includes('داخلية') || normalizedDep.includes('interna')) return normalizedSpecialty.includes('داخلية') || normalizedSpecialty.includes('interna');
                    return false;
                  });

                  return (
                    <div key={dep.id} className="bg-white p-1 rounded-[2.5rem] shadow-sm hover:shadow-xl transition-all duration-300 group border border-slate-100">
                      <div className="bg-slate-50/50 p-8 rounded-[2.3rem] h-full flex flex-col relative">
                        
                        <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                          <button onClick={() => setEditingDepartment({ id: dep.id, department_name: depName })} className="w-8 h-8 bg-white shadow-sm rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors">⚙️</button>
                          <button onClick={() => handleDeleteDepartment(dep.id)} className="w-8 h-8 bg-white shadow-sm rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors text-xs">🗑️</button>
                        </div>
                        
                        <div className="flex justify-between items-start mb-6">
                          <div>
                            <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-1">{depName}</h3>
                          </div>
                          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-2xl shadow-sm border border-slate-100 text-rose-500">🏢</div>
                        </div>

                        <div className="mt-auto border-t border-slate-200 pt-5">
                          {/* 🟢 تكبير عنوان الكادر المفرز */}
                          <p className="text-xs font-black text-slate-400 mb-4 uppercase tracking-wider">الكادر المفرز في القسم ({depStaff.length})</p>
                          
                          {/* 🟢 زيادة المسافة بين الأسماء لتتناسب مع الحجم الجديد */}
                          <div className="flex flex-wrap gap-2.5">
                            {depStaff.length > 0 ? (
                              depStaff.map(staff => (
                                /* 🟢 تكبير الخط لـ text-sm وتكبير الحواف وإضافة ظل */
                                <span key={staff.id} className={`px-4 py-2 rounded-xl text-sm font-black flex items-center gap-1 border shadow-sm ${
                                  staff.role === 'doctor' ? 'bg-white border-[#b497d6]/40 text-[#b497d6]' : 'bg-white border-[#7dd3fc]/40 text-[#7dd3fc]'
                                }`}>
                                  {staff.role === 'doctor' ? 'د. ' : ''}{staff.full_name || staff.displayName || `${staff.first_name} ${staff.last_name}`}
                                </span>
                              ))
                            ) : (
                              <span className="text-sm bg-slate-100 px-4 py-2 rounded-xl text-slate-400 font-bold border border-slate-200">لا يوجد كادر مفرز</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {/* 🌟 7. إدارة المرضى */}
        {activeTab === 'patient_management' && (
          <div className="max-w-6xl mx-auto space-y-12 animate-in fade-in duration-700">
            
            {/* تسجيل مريض */}
            <div className="bg-white p-1 rounded-[3.5rem] shadow-[0_10px_40px_rgba(0,0,0,0.04)] border border-slate-100 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-40 h-40 bg-[#7dd3fc]/10 rounded-full blur-3xl"></div>
              <div className="bg-slate-50/30 p-10 md:p-14 rounded-[3.3rem] relative z-10">
                <div className="text-center mb-10">
                  <div className="w-16 h-16 bg-gradient-to-br from-[#7dd3fc] to-blue-500 rounded-2xl flex items-center justify-center text-3xl text-white mx-auto mb-4 shadow-lg shadow-blue-200">🚑</div>
                  <h2 className="text-3xl font-black text-slate-800 mb-2 tracking-tight">فتح سجل طبي جديد لمريض</h2>
                  <p className="text-slate-400 text-xs font-bold">إدخال البيانات الشخصية لإنشاء السجل الرقمي الموحد</p>
                </div>
                
                <form onSubmit={handleAddPatient} className="space-y-6 text-right">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الاسم</label>
                      <input required type="text" className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-center transition-all" placeholder="الاسم الأول" value={newPatient.first_name} onChange={e => setNewPatient({...newPatient, first_name: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الأب</label>
                      <input required type="text" className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-center transition-all" placeholder="اسم الأب" value={newPatient.father_name} onChange={e => setNewPatient({...newPatient, father_name: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الكنية</label>
                      <input required type="text" className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-center transition-all" placeholder="الكنية / العائلة" value={newPatient.last_name} onChange={e => setNewPatient({...newPatient, last_name: e.target.value})} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">البريد الإلكتروني (Email)</label>
                      <input required type="email" className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-left transition-all" dir="ltr" placeholder="patient@example.com" value={newPatient.email} onChange={e => setNewPatient({...newPatient, email: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">كلمة المرور الافتراضية</label>
                      <input required type="text" className="w-full p-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none font-bold text-center text-slate-500 tracking-widest" value={newPatient.password} onChange={e => setNewPatient({...newPatient, password: e.target.value})} />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">تاريخ الميلاد</label>
                      <input required type="date" max={new Date().toISOString().split('T')[0]} className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-center text-slate-600 cursor-pointer transition-all" value={newPatient.date_of_birth} onChange={e => setNewPatient({...newPatient, date_of_birth: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الجنس</label>
                      <select required className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-center text-slate-700 cursor-pointer transition-all" value={newPatient.gender} onChange={e => setNewPatient({...newPatient, gender: e.target.value})}>
                        <option value="">-- اختر --</option>
                        <option value="ذكر">ذكر</option>
                        <option value="أنثى">أنثى</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">رقم الهاتف (اختياري)</label>
                      <input type="text" className="w-full p-4 bg-white border border-slate-200 focus:border-[#7dd3fc] focus:ring-4 focus:ring-[#7dd3fc]/10 rounded-2xl outline-none font-bold text-center transition-all" placeholder="09xxxxxxxx" value={newPatient.phone} onChange={e => setNewPatient({...newPatient, phone: e.target.value})} />
                    </div>
                  </div>

                  <button type="submit" className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-sm hover:bg-slate-800 transition-all shadow-xl mt-4">تأكيد وتسجيل المريض النهائي 🚀</button>
                </form>
              </div>
            </div>

            {/* سجل المرضى */}
            <div>
              <div className="flex items-center gap-3 mb-8 text-right">
                <span className="w-2 h-8 bg-[#7dd3fc] rounded-full"></span>
                <h2 className="text-3xl font-black text-slate-800">قاعدة بيانات المرضى ({patientList.length})</h2>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 text-right" dir="rtl">
                {patientList.map(p => (
                  <div key={p.id} onClick={() => viewFullPatientRecord(p)} className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 relative group cursor-pointer hover:shadow-2xl hover:-translate-y-1 transition-all flex flex-col justify-between min-h-[280px]">
                    <div className={`absolute top-0 right-0 w-2 h-full rounded-r-[3rem] transition-all group-hover:w-4 ${p.gender === 'ذكر' ? 'bg-[#38bdf8]' : 'bg-[#b497d6]'}`}></div>
                    
                    <div className="pr-4">
                      <h3 className="text-xl font-black text-slate-800 mb-1">{p.first_name} {p.father_name || ''} {p.last_name}</h3>
                      <p className="text-[10px] text-slate-400 font-bold mb-4 uppercase tracking-wider">{p.email}</p>
                      
                      <div className="space-y-2 mb-6">
                        {p.phone && <p className="text-[11px] text-slate-600 font-bold bg-slate-50 p-2 rounded-xl border inline-block">📞 {p.phone}</p>}
                        <p className="text-[11px] text-slate-600 font-bold bg-slate-50 p-2 rounded-xl border inline-block mr-2">🧬 {p.gender}</p>
                      </div>
                    </div>

                    <div className="mt-auto space-y-3 pr-4">
                      <div className="flex gap-2">
                        <button onClick={(e) => { e.stopPropagation(); setEditingPatient(p); }} className="flex-1 bg-white border border-slate-200 hover:border-slate-300 text-slate-600 py-2.5 rounded-xl text-[10px] font-black transition shadow-sm text-center">تعديل ✏️</button>
                        <button onClick={(e) => { e.stopPropagation(); if(window.confirm(`هل أنت متأكد من حذف حساب المريض ${p.first_name} نهائياً؟`)) handleDeletePatient(p.id); }} className="flex-1 bg-white border border-rose-200 hover:border-rose-300 text-rose-500 py-2.5 rounded-xl text-[10px] font-black transition shadow-sm text-center">حذف 🗑️</button>
                      </div>
                      <div className="bg-slate-900 text-white p-3 rounded-xl text-center text-[11px] font-black group-hover:bg-[#7dd3fc] transition-colors shadow-md">
                        فتح السجل الطبي الشامل 📂
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 🌟 8. شركات التأمين */}
        {activeTab === 'insurance_list' && (
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
             <div className="xl:col-span-1 bg-white p-10 rounded-[3.5rem] shadow-xl border border-slate-50 h-fit relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-amber-400 to-orange-500"></div>
                <h2 className="text-2xl font-black mb-2 text-slate-800">🛡️ اعتماد شركة تأمين</h2>
                <p className="text-xs font-bold text-slate-400 mb-8">إضافة جهة تأمين جديدة للمشفى</p>
                <form onSubmit={handleAddInsurance} className="space-y-5">
                   <div className="space-y-1">
                     <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">اسم الشركة</label>
                     <input required type="text" className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-400 focus:ring-4 focus:ring-amber-400/10 rounded-2xl outline-none font-bold transition-all text-center" placeholder="مثال: نقابة المهندسين" value={newInsurance.company_name} onChange={e => setNewInsurance({...newInsurance, company_name: e.target.value})} />
                   </div>
                   <div className="space-y-1">
                     <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">نسبة التغطية المئوية %</label>
                     <input required type="number" min="1" max="100" className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-400 focus:ring-4 focus:ring-amber-400/10 rounded-2xl outline-none font-black text-xl text-center transition-all text-amber-600" placeholder="100" value={newInsurance.coverage_percentage} onChange={e => setNewInsurance({...newInsurance, coverage_percentage: e.target.value})} />
                   </div>
                   <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black shadow-lg hover:bg-slate-800 transition-all mt-4 text-sm">اعتماد وحفظ الشركة ✅</button>
                </form>
             </div>
             
             <div className="xl:col-span-2">
                <div className="flex items-center gap-3 mb-8">
                  <span className="w-2 h-8 bg-amber-400 rounded-full"></span>
                  <h2 className="text-2xl font-black text-slate-800">قائمة شركات التأمين المعتمدة</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                   {insuranceCompanies.map(c => (
                     <div key={c.id} className="bg-white p-1 rounded-[2.5rem] shadow-sm hover:shadow-xl transition-all duration-300 group border border-slate-100">
                       <div className="bg-slate-50/50 p-8 rounded-[2.3rem] flex justify-between items-center relative h-full">
                          
                          <div className="absolute top-4 left-4 flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                            <button type="button" onClick={() => setEditingInsurance(c)} className="w-8 h-8 bg-white shadow-sm rounded-full flex items-center justify-center text-slate-400 hover:text-amber-500 transition-colors">⚙️</button>
                            <button type="button" onClick={() => handleDeleteInsurance(c.id)} className="w-8 h-8 bg-white shadow-sm rounded-full flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors text-xs">🗑️</button>
                          </div>

                          <div>
                            <p className="font-black text-slate-800 text-xl tracking-tight mb-2">{c.company_name}</p>
                            <span className="text-[10px] bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full font-black uppercase border border-amber-200">تغطية طبية: {c.coverage_percentage}%</span>
                          </div>
                          <div className="w-16 h-16 bg-white border border-slate-100 rounded-2xl flex items-center justify-center text-3xl shadow-sm text-amber-400">🛡️</div>
                       </div>
                     </div>
                   ))}
                </div>
             </div>
          </div>
        )}

        {/* 🌟 المودالات (Modals) المنسقة */}
        
        {/* مودال تعديل الغرفة */}
        {editingRoom && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
            <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-300">
              <h3 className="text-2xl font-black mb-8 text-slate-800 text-center">تعديل الغرفة #{editingRoom.room_number}</h3>
              <form onSubmit={handleUpdateRoom} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">رقم الغرفة</label>
                  <input required type="number" min="1" className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#b497d6] rounded-2xl outline-none font-black text-center text-xl transition-all" value={editingRoom.room_number} onChange={(e) => setEditingRoom({...editingRoom, room_number: parseInt(e.target.value) || ''})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">القسم التابع له</label>
                  <select className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#b497d6] rounded-2xl font-black text-center outline-none transition-all cursor-pointer" value={editingRoom.department} onChange={(e) => setEditingRoom({...editingRoom, department: e.target.value})}>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.department_name || d.name}</option>)}
                  </select>
                </div>
                <div className="flex gap-4 mt-8">
                  <button type="submit" className="flex-1 bg-[#b497d6] text-white py-4 rounded-2xl font-black shadow-md hover:opacity-90 transition-opacity">حفظ</button>
                  <button type="button" onClick={() => setEditingRoom(null)} className="flex-1 bg-slate-100 text-slate-500 py-4 rounded-2xl font-black hover:bg-slate-200 transition-colors">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* مودال تعديل القسم */}
        {editingDepartment && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
            <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-300">
              <h3 className="text-2xl font-black mb-8 text-slate-800 text-center">تعديل اسم القسم</h3>
              <form onSubmit={handleUpdateDepartment} className="space-y-5">
                <input required className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-rose-400 rounded-2xl outline-none font-black text-center text-lg transition-all" value={editingDepartment.department_name} onChange={(e) => setEditingDepartment({...editingDepartment, department_name: e.target.value})} />
                <div className="flex gap-4 mt-8">
                  <button type="submit" className="flex-1 bg-rose-500 text-white py-4 rounded-2xl font-black shadow-md hover:bg-rose-600 transition-colors">حفظ</button>
                  <button type="button" onClick={() => setEditingDepartment(null)} className="flex-1 bg-slate-100 text-slate-500 py-4 rounded-2xl font-black hover:bg-slate-200 transition-colors">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* مودال تعديل الكادر */}
        {editingStaff && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
            <div className="bg-white p-10 md:p-12 rounded-[3.5rem] shadow-2xl max-w-xl w-full animate-in zoom-in-95 duration-300 text-right" dir="rtl">
              <h3 className="text-2xl font-black mb-8 text-slate-800 text-center">تحديث بيانات الموظف</h3>
              <form onSubmit={handleUpdateStaff} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الاسم الأول</label>
                    <input required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold focus:border-[#b497d6]" value={editingStaff.first_name || ''} onChange={(e) => setEditingStaff({...editingStaff, first_name: e.target.value})} />
                  </div>
                  <div>
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الكنية</label>
                    <input required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold focus:border-[#b497d6]" value={editingStaff.last_name || ''} onChange={(e) => setEditingStaff({...editingStaff, last_name: e.target.value})} />
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">اسم الأب</label>
                  <input required className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold focus:border-[#b497d6]" value={editingStaff.father_name || ''} onChange={(e) => setEditingStaff({...editingStaff, father_name: e.target.value})} />
                </div>
                <div>
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">البريد الإلكتروني</label>
                  <input required type="email" dir="ltr" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold text-left focus:border-[#b497d6]" value={editingStaff.email || ''} onChange={(e) => setEditingStaff({...editingStaff, email: e.target.value})} />
                </div>
                
                 <div>
                  <label className="text-[10px] font-black text-[#b497d6] mr-2 uppercase">المنصب</label>
                  <select className="w-full p-3 bg-white border border-[#b497d6]/30 rounded-xl font-bold cursor-pointer outline-none focus:border-[#b497d6]" value={newStaff.role} onChange={e => setNewStaff({...newStaff, role: e.target.value})}>
                    <option value="doctor">طبيب</option>
                    <option value="nurse">ممرض / ممرضة</option>
                    <option value="lab_tech">فني مختبر</option>   
                    <option value="employee">موظف استقبال</option>
                    <option value="admin">مدير نظام</option>
                  </select>
                </div>
                
                {(editingStaff.role === 'doctor' || editingStaff.role === 'nurse') && (
                  <div>
                    <label className="text-[10px] font-black text-[#7dd3fc] mr-2 uppercase">القسم المفرز إليه</label>
                    <select required className="w-full p-3 bg-[#7dd3fc]/10 border border-[#7dd3fc]/30 rounded-xl outline-none font-bold text-blue-700 cursor-pointer" value={editingStaff.department || ''} onChange={e => { const selectedDeptName = e.target.options[e.target.selectedIndex].text; setEditingStaff({...editingStaff, specialty: selectedDeptName, department: e.target.value}); }}>
                      <option value="">-- اختر القسم --</option>
                      {departments.map(d => <option key={d.id} value={d.id}>{d.department_name || d.name}</option>)}
                    </select>
                  </div>
                )}

                <div className="flex gap-4 mt-8 pt-4 border-t border-slate-100">
                  <button type="submit" className="flex-1 bg-slate-900 text-white py-3.5 rounded-xl font-black shadow-md hover:bg-slate-800 transition-colors">حفظ التغييرات</button>
                  <button type="button" onClick={() => setEditingStaff(null)} className="flex-1 bg-slate-100 text-slate-500 py-3.5 rounded-xl font-black hover:bg-slate-200 transition-colors">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* مودال تعديل التأمين */}
        {editingInsurance && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
            <div className="bg-white p-12 rounded-[3.5rem] shadow-2xl max-w-md w-full animate-in zoom-in-95 duration-300">
              <h3 className="text-2xl font-black mb-8 text-slate-800 text-center">تحديث شركة التأمين</h3>
              <form onSubmit={handleUpdateInsurance} className="space-y-5">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">اسم الشركة</label>
                  <input required className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-400 rounded-2xl outline-none font-black text-center transition-all" value={editingInsurance.company_name} onChange={(e) => setEditingInsurance({...editingInsurance, company_name: e.target.value})} />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">نسبة التغطية %</label>
                  <input required type="number" min="1" max="100" className="w-full p-4 bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-400 rounded-2xl outline-none font-black text-center text-xl text-amber-600 transition-all" value={editingInsurance.coverage_percentage} onChange={(e) => setEditingInsurance({...editingInsurance, coverage_percentage: e.target.value})} />
                </div>
                <div className="flex gap-4 mt-8">
                  <button type="submit" className="flex-1 bg-amber-500 text-white py-4 rounded-2xl font-black shadow-md hover:bg-amber-600 transition-colors">حفظ</button>
                  <button type="button" onClick={() => setEditingInsurance(null)} className="flex-1 bg-slate-100 text-slate-500 py-4 rounded-2xl font-black hover:bg-slate-200 transition-colors">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* مودال تعديل بيانات المريض */}
        {editingPatient && (
          <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4 animate-in fade-in duration-200" dir="rtl">
            <div className="bg-white p-8 md:p-12 rounded-[3.5rem] shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-300 custom-scrollbar">
              <h3 className="text-2xl font-black mb-8 text-slate-800 text-center">تحديث بيانات المريض الأساسية</h3>
              <form onSubmit={handleUpdatePatient} className="space-y-5 text-right">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الاسم الأول</label>
                    <input required type="text" className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-center outline-none transition-all" value={editingPatient.first_name || ''} onChange={e => setEditingPatient({...editingPatient, first_name: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">اسم الأب</label>
                    <input required type="text" className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-center outline-none transition-all" value={editingPatient.father_name || ''} onChange={e => setEditingPatient({...editingPatient, father_name: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الكنية</label>
                    <input required type="text" className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-center outline-none transition-all" value={editingPatient.last_name || ''} onChange={e => setEditingPatient({...editingPatient, last_name: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">البريد الإلكتروني</label>
                  <input required type="email" dir="ltr" className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-left outline-none transition-all" value={editingPatient.email || ''} onChange={e => setEditingPatient({...editingPatient, email: e.target.value})} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">تاريخ الميلاد</label>
                    <input required type="date" max={new Date().toISOString().split('T')[0]} className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-center text-slate-600 outline-none cursor-pointer transition-all" value={editingPatient.date_of_birth || ''} onChange={e => setEditingPatient({...editingPatient, date_of_birth: e.target.value})} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">الجنس</label>
                    <select required className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-center text-slate-700 outline-none cursor-pointer transition-all" value={editingPatient.gender || ''} onChange={e => setEditingPatient({...editingPatient, gender: e.target.value})}>
                      <option value="ذكر">ذكر</option>
                      <option value="أنثى">أنثى</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 mr-2 uppercase">رقم الهاتف</label>
                  <input type="text" className="w-full p-3.5 bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#7dd3fc] rounded-xl font-bold text-center outline-none transition-all" value={editingPatient.phone || ''} onChange={e => setEditingPatient({...editingPatient, phone: e.target.value})} />
                </div>
                <div className="flex gap-4 mt-8 pt-4 border-t border-slate-100">
                  <button type="submit" className="flex-1 bg-slate-900 text-white py-4 rounded-2xl font-black shadow-md hover:bg-slate-800 transition-colors">حفظ التعديلات</button>
                  <button type="button" onClick={() => setEditingPatient(null)} className="flex-1 bg-slate-100 text-slate-500 py-4 rounded-2xl font-black hover:bg-slate-200 transition-colors">إلغاء</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 🌟 المودال الملوكي: السجل الطبي الشامل للمريض (Full Medical Record) */}
        {/* 🌟 المودال الملوكي: السجل الطبي الشامل للمريض (Full Medical Record) */}
        </main>
      
      {/* ستايلات الـ Scrollbar المخفية والمخصصة */}
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}} />
        {showPatientModal && selectedFullPatient && (
          // 🟢 تم إضافة !z-[9999] و style لإجبار النافذة على تغطية كامل الشاشة فوق الشريط الجانبي
          <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-md flex justify-center items-center p-4 sm:p-8 !z-[9999] animate-in fade-in duration-300" dir="rtl" style={{ margin: 0, left: 0, right: 0, top: 0, bottom: 0 }}>
            <div className="bg-[#f8fafc] w-full max-w-7xl h-[95vh] rounded-[3rem] shadow-[0_0_50px_rgba(0,0,0,0.3)] flex flex-col relative text-right overflow-hidden border border-slate-700/20">
              
              {/* ترويسة ثابتة للملف */}
              <div className="bg-white px-8 py-6 border-b border-slate-200 flex justify-between items-center z-10 shadow-sm shrink-0">
                <div>
                  <h2 className="text-2xl font-black text-slate-800 flex items-center gap-3">
                    <span className="w-10 h-10 bg-gradient-to-br from-[#b497d6] to-[#7dd3fc] rounded-xl flex items-center justify-center text-white text-lg shadow-md">📂</span>
                    السجل الطبي الرقمي الموحد (EMR)
                  </h2>
                </div>
                <button type="button" onClick={() => setShowPatientModal(false)} className="w-10 h-10 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 rounded-full flex items-center justify-center font-black text-slate-400 transition-colors">✕</button>
              </div>

              {/* بطاقة تعريف المريض العلوية */}
              <div className="bg-white px-8 py-5 border-b border-slate-100 shrink-0">
                <div className="flex flex-wrap gap-4 items-center">
                  <span className="text-xl font-black text-slate-800 border-l border-slate-200 pl-4 py-1">
                    {selectedFullPatient.first_name} {selectedFullPatient.last_name}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 flex items-center gap-1">📧 {selectedFullPatient.email}</span>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 flex items-center gap-1">📞 {selectedFullPatient.phone || 'غير مدرج'}</span>
                  <span className="text-[11px] font-bold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100 flex items-center gap-1">🧬 {selectedFullPatient.gender || 'غير محدد'}</span>
                </div>
              </div>

              {/* المحتوى القابل للتمرير */}
              <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                {modalLoading ? (
                  <div className="flex flex-col items-center justify-center h-full text-[#7dd3fc]">
                    <div className="w-16 h-16 border-4 border-[#b497d6] border-t-[#7dd3fc] rounded-full animate-spin mb-6 shadow-lg"></div>
                    <p className="font-black text-xl text-slate-600 animate-pulse">جاري جلب السجلات وتشفير البيانات...</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    
                    {/* العمود الأيمن (ثلث المساحة) */}
                    <div className="lg:col-span-4 space-y-6">
                      
                      {/* العلامات الحيوية */}
                      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-1.5 h-full bg-emerald-400"></div>
                        <h3 className="font-black text-slate-800 mb-5 text-sm flex items-center gap-2">🌡️ آخر قراءة حيوية (Vitals)</h3>
                        {fullPatientVitals ? (
                          <div className="space-y-4">
                            <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border border-slate-100">
                              <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">فصيلة الدم</span>
                              <span className="text-rose-500 font-black text-xl drop-shadow-sm">{fullPatientVitals.blood_group}</span>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                              <div className="bg-white p-3 rounded-2xl text-center border border-slate-100 shadow-sm"><p className="text-[10px] text-slate-400 font-bold mb-1">حرارة</p><p className="font-black text-emerald-600 text-lg">{fullPatientVitals.temperature}°</p></div>
                              <div className="bg-white p-3 rounded-2xl text-center border border-slate-100 shadow-sm"><p className="text-[10px] text-slate-400 font-bold mb-1">أكسجين</p><p className="font-black text-emerald-600 text-lg">{fullPatientVitals.oxygen_level}%</p></div>
                              <div className="bg-white p-3 rounded-2xl text-center border border-slate-100 shadow-sm"><p className="text-[10px] text-slate-400 font-bold mb-1">نبض</p><p className="font-black text-[#b497d6] text-lg">{fullPatientVitals.heart_rate}</p></div>
                              <div className="bg-white p-3 rounded-2xl text-center border border-slate-100 shadow-sm"><p className="text-[10px] text-slate-400 font-bold mb-1">ضغط</p><p className="font-black text-[#7dd3fc] text-lg">{fullPatientVitals.blood_pressure}</p></div>
                            </div>
                          </div>
                        ) : <p className="text-xs font-bold text-slate-400 italic bg-slate-50 p-6 rounded-2xl text-center border border-dashed">لا توجد قياسات حيوية.</p>}
                      </div>

                      {/* التحاليل المخبرية */}
                      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-1.5 h-full bg-[#7dd3fc]"></div>
                        <h3 className="font-black text-slate-800 mb-5 text-sm flex items-center gap-2">🧪 سجل المختبر</h3>
                        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                          {fullPatientLabs.length === 0 ? <p className="text-xs font-bold text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center border border-dashed">لا توجد تحاليل.</p> : 
                            fullPatientLabs.map(t => (
                              <div key={t.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                <p className="font-black text-slate-700 text-[11px] mb-2">{t.test_name}</p>
                                {t.status === 'ready' ? (
                                  <div className="bg-white border border-[#7dd3fc]/30 p-2.5 rounded-xl">
                                    <p className="text-[9px] text-slate-400 font-bold mb-0.5">النتيجة:</p>
                                    <p className="text-[#38bdf8] font-black text-[11px]">{t.result}</p>
                                  </div>
                                ) : (
                                  <span className="bg-amber-100 text-amber-700 text-[9px] font-black px-3 py-1 rounded-full animate-pulse inline-block">⏳ قيد المعالجة</span>
                                )}
                              </div>
                          ))}
                        </div>
                      </div>

                      {/* الأشعة */}
                      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-1.5 h-full bg-[#b497d6]"></div>
                        <h3 className="font-black text-slate-800 mb-5 text-sm flex items-center gap-2">🩻 قسم الأشعة</h3>
                        <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
                          {fullPatientRad.length === 0 ? <p className="text-xs font-bold text-slate-400 italic bg-slate-50 p-4 rounded-xl text-center border border-dashed">لا توجد صور أشعة.</p> : 
                            fullPatientRad.map(r => (
                              <div key={r.id} className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                                <p className="font-black text-slate-700 text-[11px] mb-2">{r.image_type}</p>
                                {r.report !== 'قيد الانتظار وتجهيز الصورة' ? (
                                  <div className="space-y-2">
                                    <p className="bg-white border border-[#b497d6]/30 p-2.5 rounded-xl text-[10px] font-bold text-slate-600 leading-relaxed">📄 {r.report}</p>
                                    {r.image_url && (
                                      <div className="border border-slate-200 rounded-xl overflow-hidden bg-slate-900 p-1 cursor-pointer hover:border-[#b497d6] transition-colors group" onClick={() => window.open(r.image_url, '_blank')}>
                                        <div className="absolute inset-0 bg-black/50 hidden group-hover:flex items-center justify-center z-10 text-white text-[10px] font-black">تكبير 🔍</div>
                                        <img src={r.image_url} alt="Rad" className="max-h-24 w-full object-contain opacity-80 group-hover:opacity-100 transition-opacity" />
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="bg-amber-100 text-amber-700 text-[9px] font-black px-3 py-1 rounded-full animate-pulse inline-block">⏳ قيد التصوير</span>
                                )}
                              </div>
                            ))}
                        </div>
                      </div>

                    </div>

                    {/* العمود الأيسر (ثلثي المساحة) */}
                    <div className="lg:col-span-8 space-y-6">
                      
                      {/* السجل الجراحي */}
                      <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-500 text-xl">🏥</div>
                          <h3 className="font-black text-slate-800 text-lg">سجل العمليات الجراحية والتدخل الحرجي</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {fullPatientOps.length === 0 ? <p className="col-span-full text-xs font-bold text-slate-400 italic bg-slate-50 p-6 rounded-2xl text-center border border-dashed">لا توجد عمليات جراحية مجدولة.</p> : 
                            fullPatientOps.map(op => (
                              <div key={op.id} className="bg-slate-900 text-white p-5 rounded-[2rem] relative overflow-hidden group shadow-lg">
                                <div className={`absolute top-0 right-0 w-1.5 h-full ${op.status === 'scheduled' ? 'bg-amber-400' : 'bg-emerald-400'}`}></div>
                                <div className="absolute -right-4 -bottom-4 opacity-5 text-6xl">🔪</div>
                                
                                <div className="flex justify-between items-start mb-4 relative z-10">
                                  <p className="font-black text-sm leading-tight max-w-[70%]">{op.operation_name}</p>
                                  <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black border ${op.status === 'scheduled' ? 'bg-amber-400/10 text-amber-400 border-amber-400/20' : 'bg-emerald-400/10 text-emerald-400 border-emerald-400/20'}`}>
                                    {op.status === 'scheduled' ? 'مجدولة ⏳' : 'مكتملة ✅'}
                                  </span>
                                </div>
                                
                                <div className="space-y-1.5 relative z-10">
                                  <p className="text-[10px] text-slate-400 flex items-center gap-1.5">📅 <span className="font-mono">{op.operation_date.replace('T', ' ')}</span></p>
                                  <p className="text-[10px] text-slate-400 flex items-center gap-1.5">🚪 <span className="font-bold text-slate-200">صالة {op.room_number || op.room}</span></p>
                                  <p className="text-[10px] text-slate-400 flex items-center gap-1.5">👨‍⚕️ <span className="font-bold text-slate-200">التخدير: {op.anesthesiologist_name || op.anesthesiologist || 'كادر العيادة'}</span></p>
                                </div>

                                {op.report && (
                                  <div className="mt-4 bg-slate-800/80 p-3 rounded-xl border border-slate-700 relative z-10">
                                    <p className="text-[9px] text-[#b497d6] font-black mb-1">📝 تقرير العمل الجراحي:</p>
                                    <p className="text-[10px] text-slate-300 leading-relaxed line-clamp-3">{op.report}</p>
                                  </div>
                                )}
                              </div>
                          ))}
                        </div>
                      </div>

                      {/* التاريخ الطبي للعيادات */}
                      <div className="bg-white p-8 rounded-[3rem] border border-slate-100 shadow-sm flex-1">
                        <div className="flex items-center gap-3 mb-6">
                          <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-500 text-xl">📄</div>
                          <h3 className="font-black text-slate-800 text-lg">التاريخ الطبي ومراجعات العيادات الخارجية</h3>
                        </div>

                        <div className="space-y-4">
                          {fullPatientReports.length === 0 ? <p className="text-xs font-bold text-slate-400 italic bg-slate-50 p-8 rounded-3xl text-center border border-dashed">لا توجد مراجعات أو تقارير طبية مسجلة.</p> : 
                            fullPatientReports.map(report => (
                              <div key={report.id} className="bg-slate-50/80 p-6 rounded-[2.5rem] border border-slate-100 hover:shadow-md transition-shadow">
                                <div className="flex justify-between items-center mb-4 border-b border-slate-200/60 pb-3">
                                  <span className="text-[10px] font-black text-slate-500 bg-white px-3 py-1.5 rounded-full border shadow-sm">📅 المراجعة: {report.date || 'سابقة'}</span>
                                  <span className="text-[10px] font-black text-[#b497d6] tracking-wider uppercase">رقم السجل: #{report.id}</span>
                                </div>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="bg-white p-5 rounded-2xl border-r-4 border-[#b497d6] shadow-sm">
                                    <p className="text-[10px] font-black text-[#b497d6] mb-2 flex items-center gap-1.5">📋 التشخيص الطبي (Diagnosis)</p>
                                    <p className="text-xs font-bold text-slate-700 leading-relaxed whitespace-pre-line">{report.diagnosis}</p>
                                  </div>

                                  <div className="bg-white p-5 rounded-2xl border-r-4 border-[#7dd3fc] shadow-sm">
                                    <p className="text-[10px] font-black text-[#38bdf8] mb-2 flex items-center gap-1.5">💊 الوصفة والخطة (Prescription)</p>
                                    <p className="text-xs font-bold text-slate-700 leading-relaxed whitespace-pre-line">{report.prescription_note || 'لم تُدون خطة علاجية.'}</p>
                                  </div>
                                </div>
                              </div>
                          ))}
                        </div>
                      </div>

                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      
      
      
    </div>
  );
};
  export default AdminDashboard;
