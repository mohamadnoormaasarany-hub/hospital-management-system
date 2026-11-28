import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';

const PatientHistoryView = () => {
  const { id } = useParams(); // رقم المريض من الرابط
  const [reports, setReports] = useState([]);

  useEffect(() => {
    const fetchReports = async () => {
      const res = await axios.get(`http://127.0.0.1:8000/api/medical-reports/?patient=${id}`, {
        headers: { Authorization: 'Bearer ' + localStorage.getItem('token') }
      });
      setReports(res.data);
    };
    fetchReports();
  }, [id]);

  return (
    <div className="p-10 bg-slate-50 min-h-screen text-right" dir="rtl">
      <h2 className="text-3xl font-black text-slate-800 mb-10">السجل الطبي التاريخي الموحد 🧬</h2>
      <div className="space-y-6">
        {reports.map(report => (
          <div key={report.id} className="bg-white p-8 rounded-[3rem] shadow-sm border-r-8 border-emerald-500">
            <div className="flex justify-between mb-4 font-bold text-slate-400 text-xs">
               <span>التاريخ: {report.date}</span>
               <span>رقم التقرير: #{report.id}</span>
            </div>
            <h4 className="font-black text-indigo-600 text-lg mb-2">التشخيص الطبي:</h4>
            <p className="bg-slate-50 p-4 rounded-2xl mb-4">{report.diagnosis}</p>
            <h4 className="font-black text-red-500 text-lg mb-2">الروشتة العلاجية:</h4>
            <p className="bg-red-50 p-4 rounded-2xl border-r-4 border-red-200">{report.prescription_note}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
export default PatientHistoryView;