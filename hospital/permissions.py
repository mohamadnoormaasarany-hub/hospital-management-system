from rest_framework import permissions

class IsDoctor(permissions.BasePermission):
    """
    يسمح بالوصول فقط للمستخدمين الذين لديهم حساب طبيب
    """
    def has_permission(self, request, view):
        # يتأكد أن المستخدم مسجل دخول، وأنه يمتلك ارتباطاً بجدول الأطباء
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'doctor'))

class IsPatient(permissions.BasePermission):
    """
    يسمح بالوصول فقط للمستخدمين الذين لديهم حساب مريض
    """
    def has_permission(self, request, view):
        # يتأكد أن المستخدم مسجل دخول، وأنه يمتلك ارتباطاً بجدول المرضى
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'patient'))
    
    from rest_framework import permissions

# 1. صلاحية الطبيب
class IsDoctor(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'doctor'))

# 2. صلاحية المريض
class IsPatient(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'patient'))

# 3. صلاحية الموظف (الإداري)
class IsEmployee(permissions.BasePermission):
    def has_permission(self, request, view):
        # يتأكد أن المستخدم يمتلك ملفاً في جدول Employee
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'employee'))
    
class IsNurse(permissions.BasePermission):
     def has_permission(self, request, view):
        # يتأكد أن المستخدم يمتلك ارتباطاً بجدول الممرضين
        return bool(request.user and request.user.is_authenticated and hasattr(request.user, 'nurse'))
    
    