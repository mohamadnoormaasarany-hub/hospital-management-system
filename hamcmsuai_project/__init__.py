import pymysql

# 👇 هاد السطر هو "الخدعة" عشان تقنع جانغو إن الإصدار حديث
pymysql.version_info = (2, 2, 1, 'final', 0)

pymysql.install_as_MySQLdb()