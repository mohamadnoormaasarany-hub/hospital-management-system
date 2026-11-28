from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views 

router = DefaultRouter()
router.register(r'users', views.SystemUserViewSet)
router.register(r'departments', views.DepartmentViewSet)
router.register(r'insurance-companies', views.InsuranceCompanyViewSet)
router.register(r'employees', views.EmployeeViewSet)
router.register(r'patients', views.PatientViewSet)
router.register(r'doctors', views.DoctorViewSet)
router.register(r'nurses', views.NurseViewSet)
router.register(r'ai-consultations', views.AIConsultationViewSet)
router.register(r'rooms', views.RoomViewSet)
router.register(r'visits', views.VisitViewSet)
router.register(r'lab-tests', views.LabTestViewSet)
router.register(r'radiology', views.RadiologyViewSet)
router.register(r'medicines', views.MedicineViewSet)
router.register(r'prescriptions', views.PrescriptionViewSet)
router.register(r'surgeries', views.SurgeryViewSet)
router.register(r'medical-reports', views.MedicalReportViewSet)
router.register(r'appointments', views.AppointmentViewSet, basename='appointment')
router.register(r'operations',views.OperationViewSet)
router.register(r'beds', views.BedViewSet)
router.register(r'vital-signs', views.VitalSignViewSet, basename='vital-sign')

urlpatterns = [
    # مسارات الـ Authentication الأساسية
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.custom_login_view, name='login'),
    
    # 🟢 مسارات الممرضين (تمت إضافة current-claim و unclaim)
    path('nurse/current-claim/', views.get_current_nurse_claim, name='nurse-current-claim'),
    path('nurse/queue/', views.get_nurse_department_queue, name='nurse-queue'),
    path('nurse/claim/<int:appointment_id>/', views.claim_patient_vitals, name='nurse-claim'),
    path('nurse/unclaim/<int:appointment_id>/', views.unclaim_patient_vitals, name='nurse-unclaim'),
    path('nurse/submit-vitals/<int:appointment_id>/', views.submit_vitals_by_nurse, name='nurse-submit-vitals'),
    
    # تضمين روابط الـ Router التلقائية
    path('', include(router.urls)),
]