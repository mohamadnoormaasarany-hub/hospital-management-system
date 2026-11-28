from django.apps import AppConfig


class HospitalConfig(AppConfig):
    name = 'hospital'
def resdy(self):
    import hospital.signals
