from django.contrib import admin
from .models import (SystemUser, Department, InsuranceCompany, Employee,
                     Patient, Doctor, Nurse, AIConsultation, Room, Visit,
                     LabTest, Radiology, Medicine, Prescription, Surgery,Appointment)

admin.site.register(SystemUser)
admin.site.register(Department)
admin.site.register(InsuranceCompany)
admin.site.register(Employee)
admin.site.register(Patient)
admin.site.register(Doctor)
admin.site.register(Nurse)
admin.site.register(AIConsultation)
admin.site.register(Room)
admin.site.register(Visit)
admin.site.register(LabTest)
admin.site.register(Radiology)
admin.site.register(Medicine)
admin.site.register(Prescription)
admin.site.register(Surgery)
admin.site.register(Appointment)