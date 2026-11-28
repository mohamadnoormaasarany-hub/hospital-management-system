from django.db.models.signals import post_save
from django.dispatch import receiver
from .models import SystemUser, Patient

# هذا الديكوريتور يخبر النظام: "راقب الـ SystemUser، ونفذ الدالة بعد أن يتم حفظه"
@receiver(post_save, sender=SystemUser)
def create_patient_profile(sender, instance, created, **kwargs):
    # created: هو متغير منطقي (True/False) يخبرنا هل هذا المستخدم جديد أم أنه فقط يقوم بتعديل بياناته
    if created:
        # إذا كان المستخدم جديداً، قم بإنشاء ملف مريض واربطه به
        Patient.objects.create(user=instance)