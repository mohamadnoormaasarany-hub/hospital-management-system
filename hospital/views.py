from rest_framework import viewsets, generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from django.contrib.auth import authenticate
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from .models import VitalSign
from .serializers import VitalSignSerializer
from rest_framework import viewsets
from rest_framework.permissions import AllowAny
from .models import Bed
from .serializers import BedSerializer
from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
import google.generativeai as genai
import json
from rest_framework import viewsets, status
from rest_framework.response import Response
from .models import AIConsultation
from .serializers import AIConsultationSerializer
from .models import Patient, AIConsultation # تأكد من استيراد موديل المريض فوق
from rest_framework import viewsets
from .models import Operation,Room,Doctor
from .serializers import OperationSerializer,RoomSerializer
from rest_framework.permissions import AllowAny # أو الإذن المستعمل عندك
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from .models import Appointment  # تأكد من استيراد موديل المواعيد/الحجوزات لديك
# تأكد من استيراد السيريالايزر المسؤول عن عرض بيانات الموعد (نفس المستخدم في دالة طابور القسم)
from .serializers import AppointmentSerializer 

# 1. استيراد الموديلات
from .models import (SystemUser, Department, InsuranceCompany, Employee,
                     Patient, Doctor, Nurse, AIConsultation, Room, Visit,
                     LabTest, Radiology, Medicine, Prescription, Surgery,
                     VitalSign, MedicalReport, Appointment,LabTechnician,RadiologyTechnician)

# 2. استيراد السيريلايزرز
from .serializers import (SystemUserSerializer, DepartmentSerializer, InsuranceCompanySerializer,
                          EmployeeSerializer, PatientSerializer, DoctorSerializer, NurseSerializer,
                          AIConsultationSerializer, RoomSerializer, VisitSerializer,
                          LabTestSerializer, RadiologySerializer,
                          MedicineSerializer, PrescriptionSerializer, SurgerySerializer,
                          RegisterSerializer, VitalSignSerializer, MedicalReportSerializer, AppointmentSerializer)

# 3. استيراد الصلاحيات المخصصة
from .permissions import (IsDoctor, IsPatient, IsEmployee, IsNurse)

# =========================================================
# ViewSets (العمليات الأساسية لجميع الجداول)
# =========================================================

class SystemUserViewSet(viewsets.ModelViewSet):
    queryset = SystemUser.objects.all()
    serializer_class = SystemUserSerializer
    authentication_classes = [JWTAuthentication]
    permission_classes = [AllowAny]

class DepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [AllowAny]

# hospital/views.py
from rest_framework.permissions import AllowAny

class InsuranceCompanyViewSet(viewsets.ModelViewSet):
    queryset = InsuranceCompany.objects.all()
    serializer_class = InsuranceCompanySerializer

    # 🟢 الحل السحري: السماح بالوصول بدون توكن للتجريب
    permission_classes = [AllowAny]
    authentication_classes = []

class EmployeeViewSet(viewsets.ModelViewSet):
    queryset = Employee.objects.all()
    serializer_class = EmployeeSerializer

class PatientViewSet(viewsets.ModelViewSet):
    queryset = Patient.objects.all()
    serializer_class = PatientSerializer
    permission_classes = [AllowAny]

    # 🟢 تحديث بيانات المريض في جدول الـ Patient والـ SystemUser معاً (شامل التأمين)
    def update(self, request, *args, **kwargs):
        patient = self.get_object()
        user = patient.user  # جلب حساب المستخدم المرتبط بهذا المريض

        # 1. تحديث حقول حساب المستخدم الرئيسي إذا تم إرسالها
        if 'first_name' in request.data:
            user.first_name = request.data.get('first_name')
        if 'father_name' in request.data:
            user.father_name = request.data.get('father_name')
        if 'last_name' in request.data:
            user.last_name = request.data.get('last_name')
        
        # التأكد من عدم تكرار الإيميل عند تعديله
        if 'email' in request.data:
            new_email = request.data.get('email')
            if new_email != user.email and SystemUser.objects.filter(email=new_email).exists():
                return Response({"error": "هذا البريد الإلكتروني مستخدم مسبقاً بملف آخر! ⚠️"}, status=status.HTTP_400_BAD_REQUEST)
            user.email = new_email
        
        user.save()

        # 2. تحديث حقول جدول المريض الفرعي ومزامنة الاسم الكامل
        patient.full_name = f"{user.first_name} {user.last_name}".strip()
        if 'date_of_birth' in request.data:
            patient.birth_date = request.data.get('date_of_birth')
        if 'gender' in request.data:
            patient.gender = request.data.get('gender')
        if 'phone' in request.data:
            patient.phone = request.data.get('phone')
        
        # 🟢 الإصلاح الجذري والآمن: التقاط معرف شركة التأمين وحفظه بـ قاعدة البيانات
        if 'insurance_company' in request.data:
            ins_id = request.data.get('insurance_company')
            # إذا تم اختيار شركة نأخذ الـ ID الخاص بها، وإذا أرسل فارغاً يتم حفظه كـ None (نقدي) لضمان مرونة السيستم
            patient.insurance_company_id = int(ins_id) if ins_id and str(ins_id).isdigit() else None
        
        patient.save()

        serializer = self.get_serializer(patient)
        return Response(serializer.data, status=status.HTTP_200_OK)

    # 🔴 حذف المريض وحسابه بالكامل من الجدولين معاً لمنع تراكم الحسابات المعلقة
    def destroy(self, request, *args, **kwargs):
        patient = self.get_object()
        user = patient.user
        patient.delete()  # حذف كرت المريض
        if user:
            user.delete() # حذف حساب الدخول المشترك
        return Response({"message": "تم حذف المريض وحسابه بنجاح"}, status=status.HTTP_200_OK)
class DoctorViewSet(viewsets.ModelViewSet):
    queryset = Doctor.objects.all()
    serializer_class = DoctorSerializer
    # السطرين اللي تحت هنن القفل والمفتاح
    permission_classes = [AllowAny]
    authentication_classes = []
class NurseViewSet(viewsets.ModelViewSet):
    queryset = Nurse.objects.all()
    serializer_class = NurseSerializer

# --- ViewSets العلامات الحيوية والتقارير (مع الفلترة) ---


class VitalSignViewSet(viewsets.ModelViewSet):
    queryset = VitalSign.objects.all()
    serializer_class = VitalSignSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    # hospital/views.py في كلاس VitalSignViewSet

    def get_queryset(self):
        queryset = VitalSign.objects.all()
        
        # جلب المعرفات من الرابط
        patient_id = self.request.query_params.get('patient')
        appointment_id = self.request.query_params.get('appointment')

        if patient_id:
            # 🟢 البحث عن العلامات الحيوية المرتبطة بمواعيد هذا المريض
            queryset = queryset.filter(appointment__patient_id=patient_id)
            
        if appointment_id:
            queryset = queryset.filter(appointment_id=appointment_id)
            
        return queryset.order_by('-recorded_at')
# hospital/views.py

class MedicalReportViewSet(viewsets.ModelViewSet):
    queryset = MedicalReport.objects.all()
    serializer_class = MedicalReportSerializer

    # 🟢 أضف هذين السطرين لحل مشكلة الـ 401 فوراً
    permission_classes = [AllowAny]
    authentication_classes = [] 

    def get_queryset(self):
        patient_id = self.request.query_params.get('patient')
        if patient_id:
            # فلترة التقارير حسب المريض وترتيبها من الأحدث
            return MedicalReport.objects.filter(patient_id=patient_id).order_by('-date')
        return super().get_queryset()
# --- ViewSets الخدمات الطبية الأخرى ---

# ⚠️ تأكد من وضع مفتاحك الحقيقي هنا المستخرج من Google AI Studio
import os
from pathlib import Path

env_path = Path(__file__).resolve().parent.parent / ".env"
if env_path.exists():
    for line in env_path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))

genai.configure(api_key=os.getenv("GEMINI_API_KEY"))

class AIConsultationViewSet(viewsets.ModelViewSet):
    queryset = AIConsultation.objects.all()
    serializer_class = AIConsultationSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        patient_id = request.data.get('patient')
        age = request.data.get('age', 25)
        gender = request.data.get('gender', 'ذكر')
        symptoms = request.data.get('symptoms')

        if not symptoms:
            return Response({"error": "يرجى وصف الأعراض أولاً"}, status=status.HTTP_400_BAD_REQUEST)

        # 🟢 تم ضبط محاذاة هذه الأسطر لتصبح داخل الدالة تماماً
        patient_instance = None
        if patient_id:
            patient_instance = Patient.objects.filter(id=patient_id).first()

        if not patient_instance and request.user.is_authenticated:
            # البحث بجدول المرضى عن المريض المرتبط بحساب المستخدم الحالي الموثق بالتوكن
            patient_instance = Patient.objects.filter(user=request.user).first()

        # 🧠 تطوير الـ Prompt ليكون دقيقاً تخصصياً ولا ينحاز للطوارئ إلا للضرورة القصوى
        prompt = f"""
        أنت طبيب خبير وموجه ذكي في مشفى الحكمة الرقمي.
        بناءً على الأعراض التالية: (العمر: {age}، الجنس: {gender})، الأعراض: {symptoms}

        قم بتحليل الحالة بدقة وأعطني استجابة بصيغة JSON فقط باللغة العربية، تحتوي على الحقول التالية تماماً:
        {{
            "diagnosis": "التشخيص المبدئي المتوقع للحالة بأسلوب طبي مطمئن",
            "department": "اختر القسم الأدق للحالة من هذه الخيارات حصراً: (العيادة القلبية، الجراحة العامة، عيادة الأطفال، العيادة الداخلية، قسم الطوارئ)",
            "specialty_key": "اكتب كلمة واحدة مفتاحية بالإنجليزية لتخصص الطبيب المناسب من هذه الكلمات حصراً: (cardiology, surgery, pediatrics, internal, emergency)",
            "urgency": "عالية أو متوسطة أو طبيعية",
            "advice": "نصيحة أولية سريعة للمريض لحين مراجعة الطبيب"
        }}

        تنبيه: لا تختر 'قسم الطوارئ' إلا إذا كانت الأعراض تشير لجلطة، ضيق تنفس حاد، أو نزيف تخصصي خطير. عدا ذلك، وجه المريض للعيادة التخصصية المناسبة.
        """
# 🟢 سطر الطباعة السحري للتأكد من دمج العمر والجنس

        try:
            # 🟢 التعديل الصحيح باستخدام الموديل النشط حالياً
            model = genai.GenerativeModel("gemini-3.8-flash")
            
            # 🟢 الميزة الجوهرية: إجبار الموديل على إرجاع JSON نظيف وقابل للقراءة مباشرة
            ai_response = model.generate_content(
                prompt,
                generation_config={"response_mime_type": "application/json"}
            )
            
            # تحويل النص المستلم مباشرة إلى كائن بايثون
            result_json = json.loads(ai_response.text.strip())

            # الحفظ الآمن بداخل الجداول
            consultation = AIConsultation.objects.create(
                patient=patient_instance,
                age=age,
                gender=gender,
                symptoms=symptoms,
                diagnosis=result_json.get('diagnosis', 'جاري التقييم الطبي'),
                suggested_department=result_json.get('department', 'الجراحة العامة'), 
                urgency_level=result_json.get('urgency', 'طبيعية'),
                ai_advice=result_json.get('advice', 'يرجى مراجعة الطبيب المختص')
            )

            return Response(AIConsultationSerializer(consultation).data, status=status.HTTP_201_CREATED)

        except json.JSONDecodeError:
            return Response({"error": "فشل نظام الذكاء في تنسيق ملف الـ JSON، أعد المحاولة"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        except Exception as e:
            # 🟢 طباعة الخطأ الصريح في تيرمينال دجانغو الأسود لتعرفه فوراً
            print("❌ خطأ بايثون داخلي:", str(e))
            return Response({"error": f"خطأ في السيرفر: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
class RoomViewSet(viewsets.ModelViewSet):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [AllowAny]

    # 🟢 ميزة الفلترة الذكية لتمكين الريأكت من فصل غرف العمليات عن غرف المرضى عبر الـ URL params
    def get_queryset(self):
        queryset = Room.objects.all()
        room_type = self.request.query_params.get('room_type')
        status = self.request.query_params.get('status')
        
        if room_type:
            queryset = queryset.filter(room_type=room_type)
        if status:
            queryset = queryset.filter(status=status)
            
        return queryset
# =========================================================
# 🟢 تحديث كلاس BedViewSet داخل ملف views.py لفرض حد الـ 3 أسرة
# =========================================================
class BedViewSet(viewsets.ModelViewSet):
    queryset = Bed.objects.all()
    serializer_class = BedSerializer
    permission_classes = [IsAuthenticated]

    def create(self, request, *args, **kwargs):
        room_id = request.data.get('room')
        
        # 🧠 حساب عدد الأسرة المسجلة حالياً لهذه الغرفة في MySQL
        current_beds_count = Bed.objects.filter(room_id=room_id).count()
        
        # إذا وصل العدد لـ 3 أو أكثر، نرفض الطلب ونرسل رسالة خطأ صريحة
        if current_beds_count >= 3:
            return Response(
                {"error": "عذراً، هذه الغرفة ممتلئة بالكامل! لا يمكن إضافة أكثر من 3 أسرة في الغرفة الواحدة."}, 
                status=status.HTTP_400_BAD_REQUEST
            )
            
        return super().create(request, *args, **kwargs)

class VisitViewSet(viewsets.ModelViewSet):
    queryset = Visit.objects.all()
    serializer_class = VisitSerializer


# =========================================================
# 🟢 تحديث كلاسات الفحوصات لتدعم فلترة الطبيب بحسب الزيارة
# =========================================================

class LabTestViewSet(viewsets.ModelViewSet):
    queryset = LabTest.objects.all()
    serializer_class = LabTestSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    # 🧪 دالة الفلترة لكي يرى الطبيب تحاليل هذه الزيارة حصراً
    def get_queryset(self):
        queryset = LabTest.objects.all()
        visit_id = self.request.query_params.get('visit')
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset


class RadiologyViewSet(viewsets.ModelViewSet):
    queryset = Radiology.objects.all()
    serializer_class = RadiologySerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    # 🩻 دالة الفلترة لكي يرى الطبيب أشعة هذه الزيارة حصراً
    def get_queryset(self):
        queryset = Radiology.objects.all()
        visit_id = self.request.query_params.get('visit')
        if visit_id:
            queryset = queryset.filter(visit_id=visit_id)
        return queryset
    
class MedicineViewSet(viewsets.ModelViewSet):
    queryset = Medicine.objects.all()
    serializer_class = MedicineSerializer

class OperationViewSet(viewsets.ModelViewSet):
    queryset = Operation.objects.all()
    serializer_class = OperationSerializer
    permission_classes = [AllowAny]
    
    # حركية اختيارية: تمكنك من فلترة العمليات بحسب طبيب التخدير إذا رغبت مستقبلاً
    def get_queryset(self):
        queryset = Operation.objects.all()
        anesthesiologist_id = self.request.query_params.get('anesthesiologist')
        if anesthesiologist_id:
            queryset = queryset.filter(anesthesiologist_id=anesthesiologist_id)
        return queryset
    
class PrescriptionViewSet(viewsets.ModelViewSet):
    queryset = Prescription.objects.all()
    serializer_class = PrescriptionSerializer

class SurgeryViewSet(viewsets.ModelViewSet):
    queryset = Surgery.objects.all()
    serializer_class = SurgerySerializer

# --- كلاس المواعيد (خارج الدوال وبإزاحة صحيحة) ---

# في ملف views.py

from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
# تأكد من استيراد الموديلز الخاصة بك فوق في الملف

class AppointmentViewSet(viewsets.ModelViewSet):
    queryset = Appointment.objects.all()
    serializer_class = AppointmentSerializer
    
    # AllowAny تسمح بالوصول، و authentication_classes الفارغة تمنع السيرفر من طلب التوكن
    permission_classes = [AllowAny]
    authentication_classes = [] 

    def create(self, request, *args, **kwargs):
        """
        🟢 دالة مخصصة للتحقق من عدم وجود حجز مسبق بنفس الوقت والتاريخ والطبيب
        """
        doctor_id = request.data.get('doctor')
        appointment_date = request.data.get('appointment_date')
        appointment_time = request.data.get('appointment_time')

        # 🔍 البحث عن موعد متطابق (نفس الطبيب، نفس اليوم، نفس الساعة) ولا يكون "ملغياً"
        existing_appointment = Appointment.objects.filter(
            doctor_id=doctor_id,
            appointment_date=appointment_date,
            appointment_time=appointment_time
        ).exclude(status='cancelled').exists() # استثنينا الملغى لأن مكانه يعتبر فارغاً

        if existing_appointment:
            # 🛑 إرجاع رسالة خطأ صريحة للفرونت إند
            return Response(
                {"error": "عذراً، هذا الموعد محجوز مسبقاً، يرجى اختيار وقت آخر."}, 
                status=status.HTTP_400_BAD_REQUEST
            )

        # ✅ إذا لم يكن هناك تضارب، أكمل عملية الحجز الطبيعية
        return super().create(request, *args, **kwargs)

    def get_queryset(self):
        queryset = Appointment.objects.all()
        
        patient_id = self.request.query_params.get('patient')
        doctor_id = self.request.query_params.get('doctor')
        status_param = self.request.query_params.get('status')

        if patient_id:
            queryset = queryset.filter(patient_id=patient_id)
            
        if doctor_id:
            queryset = queryset.filter(doctor_id=doctor_id)
            
        if status_param:
            queryset = queryset.filter(status=status_param)
            
        return queryset.order_by('-appointment_date', '-appointment_time')
# =========================================================
# Authentication Views (التسجيل والدخول)
# =========================================================

# في ملف hospital/views.py

# في ملف views.py
# =========================================================
# 🟢 كود التعديل النهائي لـ RegisterView داخل ملف views.py
# =========================================================
class RegisterView(generics.CreateAPIView):
    queryset = SystemUser.objects.all()
    permission_classes = (AllowAny,) 
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        
        # 🟢 لقط قيمة القسم المبعوثة من الريأكت وتحويلها لرقم صريح
        department_val = request.data.get('department')
        target_dept_id = int(department_val) if department_val else None
        
        # تجميع الاسم الكامل تلقائياً ليتوافق مع جداول الكادر بـ MySQL
        full_name_str = f"{user.first_name} {user.last_name}".strip()
        
        # 🟢 الفصل الديناميكي المركزي الحقيقي داخل السيرفر (التسكين بالـ IDs الصريحة)
        if user.role == 'patient':
            Patient.objects.create(
                user=user,
                full_name=full_name_str,
                birth_date=request.data.get('birth_date'),
                gender=request.data.get('gender'),
                phone=request.data.get('phone')
            )
            
        elif user.role == 'doctor':
            Doctor.objects.create(
                user=user,
                full_name=full_name_str,
                specialty=request.data.get('specialty'),
                department_id=target_dept_id  # 🟢 حفظ رقم القسم بجدول الطبيب مباشرة
            )
            
        elif user.role == 'nurse':
            Nurse.objects.create(
                user=user,
                full_name=full_name_str,
                department_id=target_dept_id  # 🟢 حفظ رقم القسم بجدول الممرض مباشرة
            )
            
        elif user.role == 'employee':
            Employee.objects.create(
                user=user,
                full_name=full_name_str,
                job_role='reception',
                department_id=target_dept_id
            )
            
        elif user.role == 'lab_tech':
            LabTechnician.objects.create(
                user=user,
                full_name=full_name_str
            )

        elif user.role == 'radio_tech':
            RadiologyTechnician.objects.create(
                user=user,
                full_name=full_name_str
            )

        return Response({
            'message': 'تم تسجيل العضو وتسكينه في جدوله بنجاح وفرزه بالقسم المخصص ملوكي!',
            'id': user.id,
            'email': user.email,
            'role': user.role
        }, status=status.HTTP_201_CREATED)
    # ضيف هاد الكود في ملف views.py إذا كان مفقوداً
@api_view(['POST'])
@permission_classes([AllowAny])
def custom_login_view(request):
    email = request.data.get('email')
    password = request.data.get('password')
    selected_role = request.data.get('role')

    user = authenticate(username=email, password=password)

    if user is not None:
        if user.role != selected_role:
            return Response({'error': f'هذا الحساب مسجل كـ {user.role} وليس كـ {selected_role}.'}, status=status.HTTP_403_FORBIDDEN)

        patient_id = None
        doctor_id = None
        profile_id = None # متغير مركزي جديد
        
        # 🟢 فرز ذكي لجلب رقم الـ Profile الصريح من جدول كل منصب بالـ MySQL
        if user.role == 'patient':
            patient_rec = Patient.objects.filter(user=user).first()
            profile_id = patient_rec.id if patient_rec else None
            patient_id = profile_id
        
        elif user.role == 'doctor':
            doctor_rec = Doctor.objects.filter(user=user).first()
            profile_id = doctor_rec.id if doctor_rec else None
            doctor_id = profile_id

        elif user.role == 'nurse':
            rec = Nurse.objects.filter(user=user).first()
            profile_id = rec.id if rec else None

        elif user.role == 'employee':
            rec = Employee.objects.filter(user=user).first()
            profile_id = rec.id if rec else None

        # 🧪 لقط معرفات فني المختبر والأشعة لربط فحوصات المريض باسمائهم
        elif user.role == 'lab_tech':
            rec = LabTechnician.objects.filter(user=user).first()
            profile_id = rec.id if rec else None

        elif user.role == 'radio_tech':
            rec = RadiologyTechnician.objects.filter(user=user).first()
            profile_id = rec.id if rec else None

        refresh = RefreshToken.for_user(user)
        return Response({
            'token': str(refresh.access_token),
            'role': user.role,
            'user_id': user.id,
            'patient_id': patient_id,
            'doctor_id': doctor_id, 
            'profile_id': profile_id, # 👈 الحقل الجديد لتغذية لوحات الفنيين والتحاليل بالريأكت
            'full_name': f"{user.first_name} {user.last_name}".strip()
        })
    else:
        return Response({'error': 'بيانات الدخول غير صحيحة'}, status=status.HTTP_401_UNAUTHORIZED)
from django.db.models import Q  # 👈 تأكد من وجود هذا الاستيراد في أعلى الملف

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_nurse_department_queue(request):
    """
    1. جلب قائمة المرضى الخاصين بقسم الممرض الحالي فقط والذين تم تأكيد موعدهم من الاستقبال
    """
    try:
        # جلب كرت الممرض المرتبط بحساب المستخدم الموثق بالتوكن
        nurse = request.user.nurse
        
        # 🟢 الإصلاح الجذري: لقط المعرّف الرقمي الصريح للقسم (ID) بدلاً من الكائن الكامل
        if not nurse or not nurse.department_id:
            return Response({"error": "هذا الممرض غير مفرز على أي قسم طبي حالياً! ⚠️"}, status=status.HTTP_400_BAD_REQUEST)
        
        nurse_department_id = nurse.department_id
        
        # 🟢 الفلترة الذكية والمزدوجة: جلب المواعيد المؤكدة التي يتبع أطباؤها أو الموعد نفسه لقسم الممرض
        appointments = Appointment.objects.filter(
            Q(status='confirmed') & 
            (Q(doctor__department_id=nurse_department_id) | Q(department_id=nurse_department_id))
        ).order_by('appointment_date', 'appointment_time')
        # 💡 سطر كاشف الرادار - حطه مؤقتاً ليفضح البيانات بالتيرمينال
        print("📊 المواعيد المؤكدة بالـ DB حالياً:", list(Appointment.objects.filter(status='confirmed').values('id', 'doctor__full_name', 'doctor__department_id')))
        # 💡 سطر تشخيصي سحري يطبع لك في تيرمينال دجانغو الأسود كم حالة لقط السيستم بلحظتها
        print(f"🔍 [نظام ARSN] طابور القسم رقم #{nurse_department_id} - الحالات المكتشفة: {appointments.count()}")
        
        serializer = AppointmentSerializer(appointments, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
        
    except Exception as e:
        return Response({"error": f"فشل جلب طابور القسم: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response
from rest_framework import status
from django.db.models import Q

# ... (دوال تسجيل الدخول والطابور اتركها كما هي) ...

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_current_nurse_claim(request):
    """
    دالة مخصصة للتحقق مما إذا كان الممرض الحالي يمتلك مريضاً مسحوباً مسبقاً 
    وقيد الفحص (تم توحيد اسم الحالة لتصبح under_vitals)
    """
    try:
        nurse = request.user.nurse  
    except AttributeError:
        return Response({"error": "المستخدم الحالي ليس ممرضاً مسجلاً في النظام."}, status=status.HTTP_403_FORBIDDEN)

    # 🟢 الإصلاح: البحث عن الحالة الصحيحة 'under_vitals' واستخدام الحقل 'assigned_nurse'
    current_appointment = Appointment.objects.filter(
        assigned_nurse=nurse, 
        status='under_vitals'  
    ).first()

    if current_appointment:
        serializer = AppointmentSerializer(current_appointment)
        return Response(serializer.data, status=status.HTTP_200_OK)
    
    return Response({"message": "لا يوجد مريض مسحوب حالياً لهذا الممرض."}, status=status.HTTP_204_NO_CONTENT)
    

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def claim_patient_vitals(request, appointment_id):
    """
    2. سحب المريض وتغيير حالته لـ 'under_vitals'
    """
    try:
        appointment = Appointment.objects.get(id=appointment_id)
        nurse = request.user.nurse
        
        if appointment.status != 'confirmed':
            return Response({"error": "عذراً، هذا المريض تم سحبه أو فحصه مسبقاً من قبل زميل آخر بالقسم! ⚠️"}, status=status.HTTP_400_BAD_REQUEST)
        
        appointment.status = 'under_vitals'
        appointment.assigned_nurse = nurse
        appointment.save()
        
        return Response({"message": "⏳ تم سحب المريض بنجاح وقفل الحالة باسمك، واختفى من باقي اللوحات بالقسم."}, status=status.HTTP_200_OK)
    except Appointment.DoesNotExist:
        return Response({"error": "الموعد غير موجود"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


# 🟢 الدالة الجديييييييييدة: لإلغاء السحب وإعادة المريض للطابور
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def unclaim_patient_vitals(request, appointment_id):
    """
    إلغاء سحب المريض وإعادته للطابور في حال أراد الممرض التراجع
    """
    try:
        appointment = Appointment.objects.get(id=appointment_id)
        
        # إعادة المريض لحالة 'confirmed' ليظهر في طابور القسم مرة أخرى
        appointment.status = 'confirmed'
        appointment.assigned_nurse = None # فك الارتباط بالممرض الحالي
        appointment.save()
        
        return Response({"message": "تم إلغاء السحب وإعادة المريض للطابور بنجاح."}, status=status.HTTP_200_OK)
    except Appointment.DoesNotExist:
        return Response({"error": "الموعد غير موجود"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_vitals_by_nurse(request, appointment_id):
    """
    3. إدخال وتثبيت العلامات الحيوية
    """
    try:
        appointment = Appointment.objects.get(id=appointment_id)
        
        VitalSign.objects.create(
            appointment=appointment,
            temperature=float(request.data.get('temperature', 36.5)),
            heart_rate=int(request.data.get('heart_rate', 75)),
            blood_pressure=request.data.get('blood_pressure', '12/8'),
            weight=float(request.data.get('weight')) if request.data.get('weight') else None,
            oxygen_level=int(request.data.get('oxygen_level')) if request.data.get('oxygen_level') else None,
            blood_group=request.data.get('blood_group'),
            nurse_notes=request.data.get('nurse_notes', '')
        )
        
        appointment.status = 'ready'
        appointment.save()
        
        return Response({"message": "✅ تم حفظ العلامات الحيوية بنجاح، وتحويل المريض فوراً لعيادة الطبيب المختص!"}, status=status.HTTP_201_CREATED)
        
    except Appointment.DoesNotExist:
        return Response({"error": "الموعد غير موجود"}, status=status.HTTP_404_NOT_FOUND)
    except Exception as e:
        return Response({"error": f"فشل حفظ العلامات: {str(e)}"}, status=status.HTTP_400_BAD_REQUEST)