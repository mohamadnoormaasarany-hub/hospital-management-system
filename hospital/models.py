from django.db import models
from django.contrib.auth.models import AbstractBaseUser, BaseUserManager, PermissionsMixin

# =========================================================
# 1. إدارة المستخدمين (SystemUserManager)
# =========================================================
class SystemUserManager(BaseUserManager):
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError('يجب إدخال البريد الإلكتروني')
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', 'admin')
        return self.create_user(email, password, **extra_fields)

# الخيارات الأساسية مضافاً إليها الرتب الجديدة للفنيين صراحة
ROLE_CHOICES = [
    ('patient', 'Patient'),
    ('doctor', 'Doctor'),
    ('nurse', 'Nurse'),
    ('employee', 'Employee'),
    ('admin', 'Admin'),
    ('lab_tech', 'Lab Technician'),       # 🟢 فني مختبر
    ('radio_tech', 'Radiology Technician'), # 🟢 فني أشعة
]

class SystemUser(AbstractBaseUser, PermissionsMixin):
    first_name = models.CharField(max_length=50, null=True, blank=True)
    father_name = models.CharField(max_length=50, null=True, blank=True)
    last_name = models.CharField(max_length=50, null=True, blank=True)

    @property
    def full_name(self):
        return f"{self.first_name} {self.father_name} {self.last_name}".strip()

    email = models.EmailField(unique=True, max_length=100)
    role = models.CharField(max_length=20, choices=ROLE_CHOICES)
    created_at = models.DateTimeField(auto_now_add=True)
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = SystemUserManager()

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = []

    def __str__(self):
        return self.email


# =========================================================
# 2. الأقسام الطبية وشركات التأمين
# =========================================================
class Department(models.Model):
    department_name = models.CharField(max_length=100)

    def __str__(self): 
        return self.department_name

class InsuranceCompany(models.Model):
    company_name = models.CharField(max_length=100)
    coverage_percentage = models.IntegerField()

    def __str__(self):
        return self.company_name


# =========================================================
# 3. الكادر الوظيفي الأساسي والفنيين (الترتيب الهرمي الصحيح)
# =========================================================
class Employee(models.Model):
    JOB_ROLE_CHOICES = [
        ('reception', 'Reception'),
        ('system_admin', 'System Admin'),
        ('management', 'Management'),
    ]
    user = models.OneToOneField(SystemUser, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=100)
    job_role = models.CharField(max_length=20, choices=JOB_ROLE_CHOICES)
    work_phone = models.CharField(max_length=20, null=True, blank=True)

    def __str__(self):
        return self.full_name

class Patient(models.Model):
    user = models.OneToOneField(SystemUser, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=100, null=True, blank=True)
    birth_date = models.DateField(null=True, blank=True)
    gender = models.CharField(max_length=10, null=True, blank=True)
    phone = models.CharField(max_length=20, null=True, blank=True)
    insurance_company = models.ForeignKey(InsuranceCompany, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.full_name or "مريض بدون اسم"

class Doctor(models.Model):
    user = models.OneToOneField(SystemUser, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=100, null=True, blank=True)
    specialty = models.CharField(max_length=100, null=True, blank=True)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.full_name or "طبيب بدون اسم"

class Nurse(models.Model):
    user = models.OneToOneField(SystemUser, on_delete=models.CASCADE)
    full_name = models.CharField(max_length=100, null=True, blank=True)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.full_name or "ممرض بدون اسم"

# 🟢 إضافة الفنيين هنا (قبل الفحوصات) ليتعرف عليهم دجانغو فوراً أثناء الـ Migration
class LabTechnician(models.Model):
    user = models.OneToOneField(SystemUser, on_delete=models.CASCADE, related_name='lab_profile')
    full_name = models.CharField(max_length=100, null=True, blank=True)
    work_phone = models.CharField(max_length=20, null=True, blank=True)

    def __str__(self):
        return f"فني مختبر: {self.full_name or self.user.email}"

class RadiologyTechnician(models.Model):
    user = models.OneToOneField(SystemUser, on_delete=models.CASCADE, related_name='radiology_profile')
    full_name = models.CharField(max_length=100, null=True, blank=True)
    work_phone = models.CharField(max_length=20, null=True, blank=True)

    def __str__(self):
        return f"فني أشعة: {self.full_name or self.user.email}"


# =========================================================
# 4. المنشآت والاستشارات الطبية
# =========================================================
class AIConsultation(models.Model):
    patient = models.ForeignKey('Patient', on_delete=models.CASCADE, null=True, blank=True) 
    age = models.IntegerField(null=True, blank=True)
    gender = models.CharField(max_length=20, null=True, blank=True)
    symptoms = models.TextField()
    diagnosis = models.TextField(null=True, blank=True)
    suggested_department = models.CharField(max_length=100, null=True, blank=True)
    urgency_level = models.CharField(max_length=50, null=True, blank=True)
    ai_advice = models.TextField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"استشارة ذكية - مريض رقم {self.id}"

# ========================================================
# 1️⃣ كلاس الغرف بعد تطويره (مع الحفاظ على حقل القسم department كاملاً كما هو عندك)
# ========================================================
from django.db import models

class Room(models.Model):
    # 🟢 خيارات صريحة لتمييز غرف العمليات عن الأجنحة العادية
    ROOM_TYPES = [
        ('operation', 'غرفة عمليات جراحية'),
        ('patient_room', 'غرفة إقامة مرضى'),
    ]
    
    ROOM_STATUS = [
        ('available', 'متاحة'),
        ('occupied', 'محجوزة حالياً'),
    ]
    
    room_number = models.CharField(max_length=20, unique=True)
    department = models.ForeignKey('Department', on_delete=models.CASCADE, related_name='rooms')
    
    # الحقول الحركية لتأمين الفصل الذكي والحجز اللحظي عبر الواجهات
    room_type = models.CharField(max_length=20, choices=ROOM_TYPES, default='patient_room')
    status = models.CharField(max_length=20, choices=ROOM_STATUS, default='available')

    def __str__(self):
        return f"غرفة {self.room_number} - ({self.get_room_type_display()})"


class Bed(models.Model):
    STATUS_CHOICES = [('available', 'متاح'), ('occupied', 'مشغول'), ('cleaning', 'تحت التنظيف')]
    room = models.ForeignKey(Room, on_delete=models.CASCADE, related_name='beds')
    bed_code = models.CharField(max_length=10)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='available')
    current_patient = models.CharField(max_length=100, null=True, blank=True)

    class Meta:
        unique_together = ('room', 'bed_code')

    def __str__(self):
        return f"سرير {self.bed_code} - غرفة {self.room.room_number}"

class Visit(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    ai_consultation = models.ForeignKey(AIConsultation, on_delete=models.SET_NULL, null=True, blank=True)
    visit_datetime = models.DateTimeField(auto_now_add=True)
    visit_type = models.CharField(max_length=50, null=True, blank=True)
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True)
    responsible_employee = models.ForeignKey(Employee, on_delete=models.SET_NULL, null=True, blank=True)


# =========================================================
# 5. الفحوصات الطبية والمختبرية (تعتمد على الفنيين أعلاها)
# =========================================================

class LabTest(models.Model):
    STATUS_CHOICES = [('pending', 'Pending'), ('ready', 'Ready')]
    visit = models.ForeignKey(Visit, on_delete=models.CASCADE)
    test_name = models.CharField(max_length=100)
    result = models.TextField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', null=True, blank=True)
    # 🧪 الربط الصحيح والمباشر بفني بروفايل المختبر
    assigned_technician = models.ForeignKey(LabTechnician, on_delete=models.SET_NULL, null=True, blank=True, related_name='lab_tests')

    def __str__(self):
        return f"تحليل {self.test_name} - زيارة رقم {self.visit.id}"

class Radiology(models.Model):
    visit = models.ForeignKey(Visit, on_delete=models.CASCADE)
    image_type = models.CharField(max_length=100, null=True, blank=True)
    report = models.TextField(null=True, blank=True)
    image_url = models.CharField(max_length=255, null=True, blank=True)
    # 🩻 الربط الصحيح والمباشر بفني بروفايل الأشعة
    assigned_technician = models.ForeignKey(RadiologyTechnician, on_delete=models.SET_NULL, null=True, blank=True, related_name='radiology_requests')

    def __str__(self):
        return f"أشعة {self.image_type} - زيارة رقم {self.visit.id}"


# =========================================================
# 6. الأدوية، التقارير والمواعيد النهائية
# =========================================================
class Medicine(models.Model):
    medicine_name = models.CharField(max_length=100)
    price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    stock_quantity = models.IntegerField(default=0)

    def __str__(self):
        return self.medicine_name

class Prescription(models.Model):
    visit = models.ForeignKey(Visit, on_delete=models.CASCADE)
    medicine = models.ForeignKey(Medicine, on_delete=models.CASCADE)
    dosage = models.CharField(max_length=100, null=True, blank=True)

class Surgery(models.Model):
    visit = models.ForeignKey(Visit, on_delete=models.CASCADE)
    surgeon_doctor = models.ForeignKey(Doctor, on_delete=models.SET_NULL, null=True, blank=True)
    surgery_datetime = models.DateTimeField(null=True, blank=True)
    surgery_description = models.TextField(null=True, blank=True) 

class Appointment(models.Model):
    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('confirmed', 'Confirmed'),                # 🟢 مؤكد من الاستقبال وبانتظار ممرض القسم
        ('under_vitals', 'Under Vitals Collection'), # 🟢 الحالة الجديدة: قيد فحص العلامات الحيوية حالياً
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
        ('ready', 'Ready for Exam'),                 # 🟢 ممرض القسم انتهى وجاهز للدخول عند الدكتور
    ]
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE)
    department = models.ForeignKey(Department, on_delete=models.SET_NULL, null=True, blank=True)
    appointment_date = models.DateField()
    appointment_time = models.TimeField()
    reason = models.TextField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    created_at = models.DateTimeField(auto_now_add=True)
    
    # 🟢 الحقل الجديد: لتسجيل قفل المريض باسم الممرض الذي سحب الحالة بالقسم
    assigned_nurse = models.ForeignKey('Nurse', on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_appointments')

    def __str__(self):
        return f"موعد {self.patient.full_name} مع د. {self.doctor.full_name} في {self.appointment_date}"

class MedicalReport(models.Model):
    patient = models.ForeignKey(Patient, on_delete=models.CASCADE)
    appointment = models.OneToOneField(Appointment, on_delete=models.CASCADE, null=True, blank=True)
    diagnosis = models.TextField()
    prescription_note = models.TextField()
    date = models.DateField(auto_now_add=True)

    def __str__(self): 
        return f"تقرير {self.patient} بتاريخ {self.date}"

class VitalSign(models.Model):
    appointment = models.OneToOneField(Appointment, on_delete=models.CASCADE, related_name='vitals', null=True)
    temperature = models.FloatField()
    heart_rate = models.IntegerField()
    blood_pressure = models.CharField(max_length=20)
    weight = models.FloatField(null=True, blank=True)
    oxygen_level = models.IntegerField(null=True, blank=True)
    blood_group = models.CharField(max_length=5, null=True, blank=True)
    nurse_notes = models.TextField(null=True, blank=True)
    recorded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"علامات الموعد #{self.appointment.id} - مريض: {self.appointment.patient}"
    from django.db import models

# ========================================================
# 2️⃣ كلاس العمليات المترابط ديناميكياً (الجراح والمخدر كلاهما أطباء)
# ========================================================
class Operation(models.Model):
    STATUS_CHOICES = [
        ('scheduled', 'مجدولة وبانتظار التجهيز'),
        ('in_progress', 'داخل غرفة العمليات حالياً'),
        ('completed', 'مكتملة بنجاح'),
        ('cancelled', 'ملغاة'),
    ]
    
    patient = models.ForeignKey('Patient', on_delete=models.CASCADE, related_name='operations')
    
    # 🟢 الطبيب الجراح الرئيسي (تم تخصيص related_name لمنع التعارض)
    doctor = models.ForeignKey('Doctor', on_delete=models.CASCADE, related_name='surgical_operations')
    
    operation_name = models.CharField(max_length=255) 
    operation_date = models.DateTimeField() 
    
    # 🟢 ربط صريح بجدول الغرف الفرعي بدلاً من النص
    room = models.ForeignKey(Room, on_delete=models.SET_NULL, null=True, blank=True, related_name='operations')
    
    # 🟢 طبيب التخدير الموكل (يشير لكلاس Doctor أيضاً وبـ related_name مستقل تماماً!)
    anesthesiologist = models.ForeignKey('Doctor', on_delete=models.SET_NULL, null=True, blank=True, related_name='anesthesia_operations')
    
    anesthesia_type = models.CharField(max_length=100, blank=True, null=True)
    report = models.TextField(default='بانتظار إجراء العمل الجراحي وتدوين التقرير من قبل الجراح.')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    created_at = models.DateTimeField(auto_now_add=True)

    def _str_(self):
        return f"عملية {self.operation_name} - للمريض {self.patient}"

    # 🧠 ذكاء الأتمتة: بمجرد حفظ العملية بوضع الجدولة يتم قفل الغرفة بـ MySQL، وعند الانتهاء تفتح تلقائياً!
    def save(self, *args, **kwargs):
        super().save(*args, **kwargs)
        if self.room:
            if self.status in ['scheduled', 'in_progress']:
                self.room.status = 'occupied'
            else:
                self.room.status = 'available'
            self.room.save()