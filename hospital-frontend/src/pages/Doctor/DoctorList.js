import React, { useState, useEffect } from 'react';
import axios from 'axios';

const DoctorList = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDoctors = async () => {
      const token = localStorage.getItem('token');
      try {
        const response = await axios.get('http://127.0.0.1:8000/api/doctors/', {
          headers: { Authorization: 'Token ' + token }
        });
        setDoctors(response.data);
        setLoading(false);
      } catch (error) {
        console.error("خطأ في جلب بيانات الأطباء:", error);
        setLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  return (
    <div className="flex flex-col items-center min-h-screen bg-gray-50 p-6 font-sans">
      <div className="w-full max-w-6xl">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-3xl font-bold text-blue-900">الكادر الطبي (الأطباء)</h2>
          <span className="bg-blue-100 text-blue-800 px-4 py-2 rounded-full font-semibold shadow-sm">
            عدد الأطباء: {doctors.length}
          </span>
        </div>

        <div className="bg-white shadow-xl rounded-lg overflow-hidden border border-gray-100">
          <table className="w-full text-right border-collapse">
            <thead className="bg-blue-800 text-white">
              <tr>
                <th className="px-6 py-4 font-semibold text-lg border-b border-blue-700">الرقم</th>
                <th className="px-6 py-4 font-semibold text-lg border-b border-blue-700">اسم الطبيب</th>
                <th className="px-6 py-4 font-semibold text-lg border-b border-blue-700">التخصص</th>
                <th className="px-6 py-4 font-semibold text-lg border-b border-blue-700">رقم القسم</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" className="text-center py-8 text-gray-500 font-bold">جاري تحميل بيانات الأطباء... ⏳</td></tr>
              ) : doctors.length === 0 ? (
                <tr><td colSpan="4" className="text-center py-8 text-gray-500 font-bold">لا يوجد أطباء مسجلين حالياً.</td></tr>
              ) : (
                doctors.map((doctor, index) => (
                  <tr key={index} className="hover:bg-blue-50 transition duration-200 border-b border-gray-100">
                    <td className="px-6 py-4 text-gray-700 font-medium">{doctor.id}</td>
                    <td className="px-6 py-4 text-blue-800 font-bold">👨‍⚕️ {doctor.full_name || 'بدون اسم'}</td>
                    <td className="px-6 py-4 text-gray-600 font-semibold">{doctor.specialty}</td>
                    <td className="px-6 py-4 text-gray-600">
                      <span className="bg-indigo-100 text-indigo-800 px-3 py-1 rounded-full text-sm">
                        قسم رقم: {doctor.department}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DoctorList;