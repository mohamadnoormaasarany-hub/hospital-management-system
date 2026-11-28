from rest_framework import serializers
from rest_framework.validators import UniqueTogetherValidator
from rest_framework.validators import UniqueValidator  # 👈 ضف هذا السطر مع المستوردات فوق
from .models import (SystemUser, Department, InsuranceCompany, Employee,
                     Patient, Doctor, Nurse, AIConsultation, Room, Visit,
                     LabTest, Radiology, Medicine, Prescription, Surgery,MedicalReport,VitalSign,Appointment,Bed,Operation)
class SystemUserSerializer(serializers.ModelSerializer):
    # ننشئ حقل مخصص يجمع الاسم الثلاثي برمجياً
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = SystemUser
        fields = ['id', 'email', 'first_name', 'father_name', 'last_name', 'full_name', 'role']

    def get_full_name(self, obj):
        # نجمع الأسماء الثلاثة مع التأكد من وجود قيم
        first = obj.first_name or ""
        father = obj.father_name or ""
        last = obj.last_name or ""
        name = f"{first} {father} {last}".strip()
        # إذا كان الاسم فارغاً تماماً، نرجع الإيميل كحل أخير
        return name if name else obj.email
class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = '__all__'

class InsuranceCompanySerializer(serializers.ModelSerializer):
    class Meta:
        model = InsuranceCompany
        fields = '__all__'

class EmployeeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Employee
        fields = '__all__'

# في ملف serializers.py
# hospital/serializers.py

class PatientSerializer(serializers.ModelSerializer):
    # جلب البيانات من جدول المستخدم المرتبط
    email = serializers.ReadOnlyField(source='user.email')
    first_name = serializers.ReadOnlyField(source='user.first_name')
    father_name = serializers.ReadOnlyField(source='user.father_name')
    last_name = serializers.ReadOnlyField(source='user.last_name')
    
    # 🟢 التصحيح: تغيير .name إلى .company_name ليطابق الـ Model
    insurance_name = serializers.ReadOnlyField(source='insurance_company.company_name')
    coverage_percentage = serializers.ReadOnlyField(source='insurance_company.coverage_percentage')

    class Meta:
        model = Patient
        fields = [
            'id', 'user', 'first_name', 'father_name', 'last_name', 
            'email', 'birth_date', 'gender', 'phone',
            'insurance_company', 'insurance_name', 'coverage_percentage'
        ]

    def validate(self, data):
        print("Data received from React:", data)
        return data
class DoctorSerializer(serializers.ModelSerializer):
    # نستخدم SerializerMethodField لجلب الاسم عند العرض (GET)
    full_name = serializers.SerializerMethodField()

    class Meta:
        model = Doctor
        # 🟢 الإصلاح المركزي: إضافة 'department' هنا ليقوم دجانغو بإرسال القسم للريأكت فوراً
        fields = ['id', 'user', 'full_name', 'specialty', 'department'] 
        
    def get_full_name(self, obj):
        if obj.user:
            first = obj.user.first_name or ""
            father = obj.user.father_name or ""
            last = obj.user.last_name or ""
            name = f"{first} {father} {last}".strip()
            return name if name else obj.user.email
        return "طبيب غير مسمى"
class NurseSerializer(serializers.ModelSerializer):
    class Meta:
        model = Nurse
        fields = '__all__'

# hospital/serializers.py
class AIConsultationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIConsultation
        fields = ['id', 'patient', 'age', 'gender', 'symptoms', 'diagnosis', 'suggested_department', 'urgency_level', 'ai_advice', 'created_at']

# hospital/serializers.py
# hospital/serializers.py

class BedSerializer(serializers.ModelSerializer):
    class Meta:
        model = Bed
        fields = ['id', 'room', 'bed_code', 'status', 'current_patient']
        
        # 🟢 أضف هذا القيد ليرسل السيرفر رسالة تنبيه عربية أنيقة للفرونت إند عند التكرار
        validators = [
            UniqueTogetherValidator(
                queryset=Bed.objects.all(),
                fields=['room', 'bed_code'],
                message="هذا السرير مضاف مسبقاً في هذه الغرفة!"
            )
        ]

class RoomSerializer(serializers.ModelSerializer):
    dep_name = serializers.CharField(source='department.department_name', read_only=True)
    
    # 🟢 الحفاظ على الإضافة الجوهرية لعرض الأسرة بداخل كرت الغرفة في خريطة المشفى اللحظية
    beds = BedSerializer(many=True, read_only=True) 
    
    # ➕ الحقول الجديدة لعرض المسمى العربي لنوع الغرفة وحالتها تلقائياً بالريأكت
    room_type_display = serializers.CharField(source='get_room_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Room
        # 🟢 تضمين كافة الحقول القديمة بالإضافة للحقول البنائية الجديدة
        fields = [
            'id', 'room_number', 'department', 'dep_name', 
            'room_type', 'room_type_display', 'status', 'status_display', 'beds'
        ]

    
class VisitSerializer(serializers.ModelSerializer):
    class Meta:
        model = Visit
        fields = '__all__'


class LabTestSerializer(serializers.ModelSerializer):
    # 🟢 تحويل الحقل إلى دالة ذكية لتتبع العلاقات بداخل قاعدة البيانات بمرونة
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = LabTest
        fields = [
            'id', 'visit', 'test_name', 'result', 
            'status', 'assigned_technician', 'patient_name'
        ]

    def get_patient_name(self, obj):
        try:
            patient = None
            
            # الاحتمال الأول: إذا كانت الزيارة تملك علاقة ممررة للمريض مباشرة
            if hasattr(obj, 'visit') and obj.visit and hasattr(obj.visit, 'patient'):
                patient = obj.visit.patient
            
            # الاحتمال الثاني: إذا كانت الزيارة مرتبطة بموعد (appointment) والموعد مفرز لمريض
            elif hasattr(obj, 'visit') and obj.visit and hasattr(obj.visit, 'appointment') and obj.visit.appointment:
                patient = obj.visit.appointment.patient
                
            # الاحتمال الثالث: إذا كان جدول التحليل نفسه مربوط بحقل appointment مباشرة
            elif hasattr(obj, 'appointment') and obj.appointment:
                patient = obj.appointment.patient

            # بمجرد التقاط كرت المريض، نتوجه لجدول الـ User لجلب مسمياته الطبية
            if patient and hasattr(patient, 'user') and patient.user:
                user = patient.user
                
                # 1. إذا كان عندك بروبرتي أو حقل اسمه full_name استخدمه فوراً
                if hasattr(user, 'full_name') and user.full_name:
                    return user.full_name
                
                # 2. إذا لم يوجد، اجمع الاسم الأول واسم العائلة (مثل دالة دكتور نور)
                first = getattr(user, 'first_name', '')
                last = getattr(user, 'last_name', '')
                full = f"{first} {last}".strip()
                
                return full if full else "مريض بدون اسم"
                
        except Exception as e:
            print(f"⚠️ [نظام ARSN] فشل تتبع اسم المريض مخبرياً: {str(e)}")
            
        # نظام خط دفاع الأمان (Fallback): يعود لرقم الزيارة في حال فشل لقط الاسم تماماً
        visit_id = getattr(obj, 'visit_id', None) or getattr(obj, 'id', 'unknown')
        return f"مريض الزيارة رقم #{visit_id}"
from rest_framework import serializers
# (تأكدي من أن الـ Models مستوردة بشكل صحيح في أعلى الملف)

class RadiologySerializer(serializers.ModelSerializer):
    # 🟢 1. إضافة حقل مخصص لاسم المريض (للقراءة فقط) ليتم إرساله للـ React
    patient_name = serializers.SerializerMethodField()

    class Meta:
        model = Radiology
        fields = '__all__'

    # 🟢 2. الدالة التي تقوم بحساب وجلب اسم المريض من الزيارة المرتبطة
    def get_patient_name(self, obj):
        try:
            # الوصول لجدول المريض من خلال جدول الزيارة
            patient = obj.visit.patient
            
            # محاولة جلب الاسم بأكثر من طريقة شائعة (حسب هيكلية موديلك)
            if hasattr(patient, 'user') and patient.user:
                # إذا كان الاسم موجوداً في جدول SystemUser
                name = f"{patient.user.first_name} {patient.user.last_name}".strip()
                return name if name else str(patient)
            elif hasattr(patient, 'full_name') and patient.full_name:
                # إذا كان الاسم موجوداً مباشرة في جدول المريض كـ full_name
                return patient.full_name
            else:
                # الاعتماد على الدالة النصية الافتراضية __str__
                return str(patient)
        except Exception:
            # في حال وجود خطأ أو بيانات ناقصة، نرسل هذا النص كبديل آمن
            return f"مريض زيارة رقم #{obj.visit.id if obj.visit else 'غير معروف'}"

class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = '__all__'

class PrescriptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Prescription
        fields = '__all__'

class SurgerySerializer(serializers.ModelSerializer):
    class Meta:
        model = Surgery
        fields = '__all__'
        from rest_framework import serializers
from .models import SystemUser

class RegisterSerializer(serializers.ModelSerializer):
    # 🟢 إضافة فاحص التكرار الذكي هنا لحماية السيرفر من كراش الـ 500
    email = serializers.EmailField(
        validators=[
            UniqueValidator(
                queryset=SystemUser.objects.all(),
                message="هذا البريد الإلكتروني مسجل مسبقاً في النظام! ⚠️"
            )
        ]
    )

    class Meta:
        model = SystemUser
        # الحقول المتوقعة في الريآكت مضافاً إليها حقل father_name الخاص بكم
        fields = ('id', 'email', 'password', 'first_name', 'father_name', 'last_name', 'role')
        extra_kwargs = {'password': {'write_only': True}}

    def validate_role(self, value):
        # السماح بالأدوار الجديدة الصريحة ليمر الفالياديشن بسلام
        valid_roles = ['admin', 'doctor', 'nurse', 'employee', 'patient', 'lab_tech', 'radio_tech']
        if value not in valid_roles:
            raise serializers.ValidationError("دور المستخدم الوظيفي غير صالح.")
        return value

    def create(self, validated_data):
        # استخدام create_user لضمان تشفير الباسورد وحفظ كل الحقول
        user = SystemUser.objects.create_user(**validated_data)
        return user
    
from rest_framework import serializers
from django.contrib.auth.hashers import make_password
from .models import SystemUser


class VitalSignSerializer(serializers.ModelSerializer):
   class Meta:
        model = VitalSign
        fields = '__all__' # تصحيح: لازم شرطتين قبل وبعد كلمة all

# hospital/serializers.py
# hospital/serializers.py

# في ملف serializers.py ابحث عن MedicalReportSerializer وعدله
class PatientSerializer(serializers.ModelSerializer):
    # جلب البيانات من جدول المستخدم المرتبط
    email = serializers.ReadOnlyField(source='user.email')
    first_name = serializers.ReadOnlyField(source='user.first_name')
    father_name = serializers.ReadOnlyField(source='user.father_name')
    last_name = serializers.ReadOnlyField(source='user.last_name')
    
    # 🟢 التصحيح: تغيير .name إلى .company_name ليطابق الـ Model
    insurance_name = serializers.ReadOnlyField(source='insurance_company.company_name')
    coverage_percentage = serializers.ReadOnlyField(source='insurance_company.coverage_percentage')

    class Meta:
        model = Patient
        fields = [
            'id', 'user', 'first_name', 'father_name', 'last_name', 
            'email', 'birth_date', 'gender', 'phone',
            'insurance_company', 'insurance_name', 'coverage_percentage'
        ]

    def validate(self, data):
        print("Data received from React:", data)
        return data
from datetime import datetime, timedelta
from rest_framework import serializers

# في ملف serializers.py
# hospital/serializers.py

    # ... الكود ...

# تأكد أن هذا الكلاس موجود بملف serializers.py
class MedicalReportSerializer(serializers.ModelSerializer):
    insurance_name = serializers.ReadOnlyField(source='patient.insurance_company.company_name')
    coverage_percentage = serializers.ReadOnlyField(source='patient.insurance_company.coverage_percentage')
    
    temperature = serializers.ReadOnlyField(source='appointment.vitals.temperature')
    blood_pressure = serializers.ReadOnlyField(source='appointment.vitals.blood_pressure')
    oxygen_level = serializers.ReadOnlyField(source='appointment.vitals.oxygen_level')
    blood_group = serializers.ReadOnlyField(source='appointment.vitals.blood_group')

    class Meta:
        model = MedicalReport
        fields = '__all__'

# hospital/serializers.py

class AppointmentSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.user.full_name')
    patient_gender = serializers.ReadOnlyField(source='patient.gender')
    patient_birth_date = serializers.ReadOnlyField(source='patient.birth_date')
    patient_email = serializers.ReadOnlyField(source='patient.user.email')
    # 🟢 تعديل لجلب اسم الدكتور بدقة من خلال ميثود
    doctor_name = serializers.SerializerMethodField()

    class Meta:
        model = Appointment
        fields = [
            'id', 'patient', 'doctor', 'appointment_date', 'appointment_time', 
            'reason', 'status', 'patient_name', 'patient_gender', 
            'patient_birth_date', 'patient_email', 'doctor_name'
        ]

    def get_doctor_name(self, obj):
        if obj.doctor and obj.doctor.user:
            user = obj.doctor.user
            return f"{user.first_name} {user.last_name}"
        return "طبيب غير محدد"

    def validate(self, data):
        instance = getattr(self, 'instance', None)
        doctor = data.get('doctor', getattr(instance, 'doctor', None))
        date = data.get('appointment_date', getattr(instance, 'appointment_date', None))
        time = data.get('appointment_time', getattr(instance, 'appointment_time', None))

        if doctor and date and time:
            from datetime import datetime, timedelta
            requested_datetime = datetime.combine(date, time)
            start_range = (requested_datetime - timedelta(minutes=59)).time()
            end_range = (requested_datetime + timedelta(minutes=59)).time()

            overlap_query = Appointment.objects.filter(
                doctor=doctor,
                appointment_date=date,
                appointment_time__gte=start_range,
                appointment_time__lte=end_range
            )

            if instance:
                overlap_query = overlap_query.exclude(pk=instance.pk)

            if overlap_query.exists():
                raise serializers.ValidationError("هذا الطبيب لديه حجز آخر في هذا الوقت.")

        return data
    from rest_framework import serializers
from .models import Operation

# 🟢 تصحيح السيريلايزر باستخدام الشرطات الثنائية المحصنة __all__
class OperationSerializer(serializers.ModelSerializer):
    patient_name = serializers.ReadOnlyField(source='patient.user.full_name', default="مريض")
    doctor_name = serializers.ReadOnlyField(source='doctor.full_name', default="الطبيب الجراح")
    
    room_number = serializers.ReadOnlyField(source='room.room_number', default="غير محدد")
    anesthesiologist_name = serializers.ReadOnlyField(source='anesthesiologist.full_name', default="طبيب التخدير المناوب")

    class Meta:
        model = Operation
        fields = '__all__' # 👈 🟢 التعديل هنا: شرطتين من اليمين وشرطتين من اليسار