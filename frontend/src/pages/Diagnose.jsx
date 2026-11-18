import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Dropdown from '../components/Dropdown';
import { 
  ArrowLeft, 
  Activity, 
  AlertCircle, 
  CheckCircle2, 
  Droplet, 
  FlaskConical, 
  HeartPulse, 
  Sparkles, 
  Zap, 
  FileText,
  Info
} from 'lucide-react';

const FEATURE_NAMES_VI = {
  sc: 'Creatinine huyết thanh',
  hemo: 'Huyết sắc tố Hemoglobin',
  al: 'Đạm Albumin nước tiểu',
  bp: 'Huyết áp tâm trương',
  bgr: 'Đường huyết ngẫu nhiên',
  bu: 'Nồng độ Urê trong máu',
  sod: 'Điện giải Natri',
  pot: 'Điện giải Kali',
  pcv: 'Thể tích khối hồng cầu',
  wc: 'Số lượng bạch cầu',
  rc: 'Số lượng hồng cầu máu',
  sg: 'Tỷ trọng nước tiểu',
  su: 'Đường trong nước tiểu',
  rbc: 'Hồng cầu trong nước tiểu',
  pc: 'Tế bào mủ trong nước tiểu',
  pcc: 'Cụm tế bào mủ',
  ba: 'Vi khuẩn đường tiết niệu',
  htn: 'Tiền sử tăng huyết áp',
  dm: 'Tiền sử bệnh tiểu đường',
  cad: 'Bệnh mạch vành tim',
  appet: 'Cảm giác chán ăn',
  pe: 'Triệu chứng phù nề chân',
  ane: 'Biểu hiện thiếu máu',
  age: 'Độ tuổi bệnh nhân'
};

const SAMPLE_PRESETS = {
  ckd: {
    label: 'Mẫu Ca Bệnh CKD Điển Hình',
    desc: 'Creatinine cao (3.8), Huyết sắc tố thấp (9.6), Albumin nước tiểu mức 3',
    data: {
      age: 58, bp: 90, sg: 1.010, al: 3, su: 2, rbc: 'abnormal', pc: 'abnormal', pcc: 'present',
      ba: 'notpresent', bgr: 180, bu: 85, sc: 3.8, sod: 132, pot: 5.4, hemo: 9.6, pcv: 28,
      wc: 9800, rc: 3.2, htn: 'yes', dm: 'yes', cad: 'no', appet: 'poor', pe: 'yes', ane: 'yes'
    }
  },
  healthy: {
    label: 'Mẫu Người Khỏe Mạnh',
    desc: 'Các chỉ số đều trong ngưỡng an toàn, không có bệnh nền',
    data: {
      age: 35, bp: 70, sg: 1.025, al: 0, su: 0, rbc: 'normal', pc: 'normal', pcc: 'notpresent',
      ba: 'notpresent', bgr: 95, bu: 24, sc: 0.8, sod: 140, pot: 4.2, hemo: 15.6, pcv: 46,
      wc: 6400, rc: 5.2, htn: 'no', dm: 'no', cad: 'no', appet: 'good', pe: 'no', ane: 'no'
    }
  },
  borderline: {
    label: 'Mẫu Nghi Ngờ Chớm Bệnh',
    desc: 'Tiểu đường, Albumin xuất hiện vệt nhẹ, Creatinine chớm tăng',
    data: {
      age: 52, bp: 80, sg: 1.015, al: 1, su: 1, rbc: 'normal', pc: 'normal', pcc: 'notpresent',
      ba: 'notpresent', bgr: 140, bu: 42, sc: 1.5, sod: 137, pot: 4.6, hemo: 12.2, pcv: 36,
      wc: 7800, rc: 4.1, htn: 'yes', dm: 'yes', cad: 'no', appet: 'good', pe: 'no', ane: 'no'
    }
  }
};

export default function Diagnose() {
  const { patientId } = useParams();
  const navigate = useNavigate();

  const [patient, setPatient] = useState(null);
  const [loadingPatient, setLoadingPatient] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [activeTab, setActiveTab] = useState('blood'); // 'blood' | 'urine' | 'history'

  const [features, setFeatures] = useState({
    age: 50, bp: 80, sg: 1.020, al: 0, su: 0, rbc: 'normal', pc: 'normal', pcc: 'notpresent',
    ba: 'notpresent', bgr: 110, bu: 36, sc: 1.0, sod: 138, pot: 4.4, hemo: 14.0, pcv: 42,
    wc: 7200, rc: 4.8, htn: 'no', dm: 'no', cad: 'no', appet: 'good', pe: 'no', ane: 'no'
  });

  useEffect(() => {
    const loadPatient = async () => {
      try {
        const res = await fetch(`/api/patients/${patientId}`);
        if (res.ok) {
          const data = await res.json();
          setPatient(data);
          if (data.age) {
            setFeatures(prev => ({ ...prev, age: data.age }));
          }
          if (data.histories && data.histories.length > 0) {
            const h = data.histories[0];
            setResult({
              prediction: h.prediction,
              confidence_percentage: h.confidence,
              shap_importance: h.shapImportance ? JSON.parse(h.shapImportance) : {}
            });
          }
        }
      } catch (err) {
        console.warn("Could not load patient:", err);
      } finally {
        setLoadingPatient(false);
      }
    };
    loadPatient();
  }, [patientId]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setFeatures(prev => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : parseFloat(value)) : value
    }));
  };

  const applyPreset = (key) => {
    const preset = SAMPLE_PRESETS[key];
    if (preset) {
      setFeatures(prev => ({
        ...prev,
        ...preset.data,
        age: patient?.age || preset.data.age
      }));
    }
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch(`/api/patients/${patientId}/diagnose`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(features)
      });

      if (res.ok) {
        const data = await res.json();
        setResult(data);
        window.scrollTo({ top: 350, behavior: 'smooth' });
      } else {
        alert("Lỗi khi kết nối tới mô hình AI!");
      }
    } catch (err) {
      console.error(err);
      alert("Lỗi mạng khi gửi dữ liệu chẩn đoán");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner Bệnh Nhân */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate('/')}
            className="w-9 h-9 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-black flex items-center justify-center transition cursor-pointer"
            title="Quay lại danh sách"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Hồ Sơ Lâm Sàng:</span>
              <span className="px-2 py-0.5 rounded bg-black text-white text-[10px] font-mono font-bold">
                #{patientId?.padStart(4, '0')}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-black mt-0.5 tracking-tight">
              {loadingPatient ? "Đang tải hồ sơ..." : (patient ? patient.name : `Bệnh nhân #${patientId}`)}
            </h1>
          </div>
        </div>

        {patient && (
          <div className="flex items-center gap-4 text-xs font-semibold bg-neutral-50 px-4 py-2 rounded-lg border border-neutral-200">
            <div>Tuổi: <strong className="text-black">{patient.age} tuổi</strong></div>
            <div className="text-neutral-300">•</div>
            <div>Giới tính: <strong className="text-black">{patient.gender}</strong></div>
            <div className="text-neutral-300">•</div>
            <div>Số ĐT: <strong className="text-black">{patient.phone || 'Chưa cập nhật'}</strong></div>
          </div>
        )}
      </div>

      {/* Dải Nút Điền Nhanh Dữ Liệu Mẫu */}
      <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <span className="text-[11px] font-bold text-black uppercase tracking-wider flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-black" />
              <span>Nạp Nhanh Bộ Chỉ Số Xét Nghiệm Mẫu:</span>
            </span>
            <p className="text-[11px] text-neutral-500 mt-0.5">Chọn tình huống lâm sàng để tự động điền 24 chỉ số y tế và kiểm tra phản hồi từ mô hình AI.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset('ckd')}
              className="text-xs font-bold bg-black hover:bg-neutral-800 text-white px-3 py-1.5 rounded-lg transition shadow-xs cursor-pointer"
            >
              🚨 Ca Bệnh CKD Điển Hình
            </button>
            <button
              type="button"
              onClick={() => applyPreset('healthy')}
              className="text-xs font-bold bg-neutral-100 hover:bg-neutral-200 text-black border border-neutral-300 px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              🌿 Ca Khỏe Mạnh Bình Thường
            </button>
            <button
              type="button"
              onClick={() => applyPreset('borderline')}
              className="text-xs font-bold bg-neutral-100 hover:bg-neutral-200 text-black border border-neutral-300 px-3 py-1.5 rounded-lg transition cursor-pointer"
            >
              ⚠️ Ca Nghi Ngờ Chớm Bệnh
            </button>
          </div>
        </div>
      </div>

      {/* Grid 2 Cột: Form 24 Chỉ Số & Kết Quả Chẩn Đoán AI */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* CỘT TRÁI: FORM 24 CHỈ SỐ */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl border border-neutral-200 shadow-xs">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-sm font-extrabold text-black uppercase tracking-wider">Thông Số Xét Nghiệm Lâm Sàng</h2>
              <p className="text-[11px] text-neutral-500">24 đặc trưng y tế được nạp vào mô hình Random Forest</p>
            </div>
            
            {/* Tabs Điều Hướng Form */}
            <div className="flex rounded-lg bg-neutral-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveTab('blood')}
                className={`px-3 py-1.5 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'blood' 
                    ? 'bg-black text-white shadow-xs' 
                    : 'text-neutral-500 hover:text-black'
                }`}
              >
                <Droplet className="w-3.5 h-3.5" />
                <span>Sinh Hóa Máu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('urine')}
                className={`px-3 py-1.5 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'urine' 
                    ? 'bg-black text-white shadow-xs' 
                    : 'text-neutral-500 hover:text-black'
                }`}
              >
                <FlaskConical className="w-3.5 h-3.5" />
                <span>Nước Tiểu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3 py-1.5 rounded-md transition cursor-pointer flex items-center gap-1.5 ${
                  activeTab === 'history' 
                    ? 'bg-black text-white shadow-xs' 
                    : 'text-neutral-500 hover:text-black'
                }`}
              >
                <HeartPulse className="w-3.5 h-3.5" />
                <span>Tiền Sử Bệnh</span>
              </button>
            </div>
          </div>

          <form onSubmit={handlePredict} className="space-y-5">
            {/* TAB 1: SINH HÓA MÁU */}
            {activeTab === 'blood' && (
              <div className="space-y-4">
                <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-700 flex items-center gap-2">
                  <Info className="w-4 h-4 text-black shrink-0" />
                  <span><strong>Creatinine</strong> và <strong>Hemoglobin</strong> là 2 chỉ số mang trọng số cao nhất trong quyết định của AI.</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Creatinine huyết thanh (sc) *
                    </label>
                    <input
                      type="number" step="0.1" name="sc" value={features.sc} onChange={handleChange} required
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 1.2"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 0.6 - 1.2 mg/dL</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Huyết sắc tố Hemoglobin (hemo) *
                    </label>
                    <input
                      type="number" step="0.1" name="hemo" value={features.hemo} onChange={handleChange} required
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 14.5"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 13.0 - 17.5 g/dL</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Đường huyết ngẫu nhiên (bgr)
                    </label>
                    <input
                      type="number" name="bgr" value={features.bgr} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 110"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 70 - 120 mg/dL</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Nồng độ Urê trong máu (bu)
                    </label>
                    <input
                      type="number" step="0.1" name="bu" value={features.bu} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 25"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 15 - 45 mg/dL</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Điện giải Natri (sod)
                    </label>
                    <input
                      type="number" step="0.1" name="sod" value={features.sod} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 140"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 135 - 145 mEq/L</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Điện giải Kali (pot)
                    </label>
                    <input
                      type="number" step="0.1" name="pot" value={features.pot} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 4.2"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 3.5 - 5.0 mEq/L</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Thể tích khối hồng cầu (pcv)
                    </label>
                    <input
                      type="number" name="pcv" value={features.pcv} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 42"
                    />
                    <span className="text-[10px] text-neutral-400">Tỷ lệ bình thường: 38 - 50%</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Số lượng bạch cầu (wc)
                    </label>
                    <input
                      type="number" name="wc" value={features.wc} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 7200"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 4.000 - 11.000 /cumm</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Số lượng hồng cầu máu (rc)
                    </label>
                    <input
                      type="number" step="0.1" name="rc" value={features.rc} onChange={handleChange}
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 4.8"
                    />
                    <span className="text-[10px] text-neutral-400">Bình thường: 4.2 - 5.9 triệu/cmm</span>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: NƯỚC TIỂU */}
            {activeTab === 'urine' && (
              <div className="space-y-4">
                <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-700 flex items-center gap-2">
                  <Info className="w-4 h-4 text-black shrink-0" />
                  <span><strong>Đạm Albumin nước tiểu</strong> &gt; 0 là dấu hiệu sớm báo động màng lọc cầu thận bị tổn thương.</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Đạm Albumin nước tiểu (al) *
                    </label>
                    <Dropdown
                      value={features.al}
                      onChange={(val) => setFeatures(prev => ({ ...prev, al: parseInt(val) }))}
                      options={[
                        { value: 0, label: '0 (Âm tính - Hoàn toàn bình thường)' },
                        { value: 1, label: 'Mức 1 (Xuất hiện vệt nhẹ +)' },
                        { value: 2, label: 'Mức 2 (Dương tính ++)' },
                        { value: 3, label: 'Mức 3 (Dương tính cao +++)' },
                        { value: 4, label: 'Mức 4 (Tổn thương nặng ++++)' },
                        { value: 5, label: 'Mức 5 (Rất nghiêm trọng)' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Đường trong nước tiểu (su)
                    </label>
                    <Dropdown
                      value={features.su}
                      onChange={(val) => setFeatures(prev => ({ ...prev, su: parseInt(val) }))}
                      options={[
                        { value: 0, label: '0 (Không phát hiện - Bình thường)' },
                        { value: 1, label: 'Mức 1 (Dương tính nhẹ)' },
                        { value: 2, label: 'Mức 2 (Dương tính vừa)' },
                        { value: 3, label: 'Mức 3 (Dương tính cao)' },
                        { value: 4, label: 'Mức 4 (Nghiêm trọng)' },
                        { value: 5, label: 'Mức 5 (Rất cao)' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Tỷ trọng nước tiểu (sg)
                    </label>
                    <Dropdown
                      value={features.sg}
                      onChange={(val) => setFeatures(prev => ({ ...prev, sg: parseFloat(val) }))}
                      options={[
                        { value: 1.005, label: '1.005 (Nước tiểu rất loãng)' },
                        { value: 1.010, label: '1.010 (Loãng nhẹ)' },
                        { value: 1.015, label: '1.015 (Mức bình thường)' },
                        { value: 1.020, label: '1.020 (Mức lý tưởng)' },
                        { value: 1.025, label: '1.025 (Cô đặc tốt)' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Hồng cầu nước tiểu (rbc)
                    </label>
                    <Dropdown
                      value={features.rbc}
                      onChange={(val) => setFeatures(prev => ({ ...prev, rbc: val }))}
                      options={[
                        { value: 'normal', label: 'Bình thường (Không có hồng cầu)' },
                        { value: 'abnormal', label: 'Bất thường (Xuất hiện hồng cầu)' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Tế bào mủ nước tiểu (pc)
                    </label>
                    <Dropdown
                      value={features.pc}
                      onChange={(val) => setFeatures(prev => ({ ...prev, pc: val }))}
                      options={[
                        { value: 'normal', label: 'Bình thường (Không phát hiện mủ)' },
                        { value: 'abnormal', label: 'Bất thường (Có dấu hiệu viêm mủ)' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Cụm tế bào mủ (pcc)
                    </label>
                    <Dropdown
                      value={features.pcc}
                      onChange={(val) => setFeatures(prev => ({ ...prev, pcc: val }))}
                      options={[
                        { value: 'notpresent', label: 'Không có (Âm tính)' },
                        { value: 'present', label: 'Có xuất hiện cụm tế bào mủ' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Vi khuẩn đường tiết niệu (ba)
                    </label>
                    <Dropdown
                      value={features.ba}
                      onChange={(val) => setFeatures(prev => ({ ...prev, ba: val }))}
                      options={[
                        { value: 'notpresent', label: 'Không có (Không nhiễm khuẩn)' },
                        { value: 'present', label: 'Có vi khuẩn xuất hiện' }
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: TIỀN SỬ */}
            {activeTab === 'history' && (
              <div className="space-y-4">
                <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 text-xs text-neutral-700 flex items-center gap-2">
                  <Info className="w-4 h-4 text-black shrink-0" />
                  <span>Tiểu đường và Tăng huyết áp là 2 nguyên nhân phổ biến nhất dẫn đến biến chứng suy thận mạn.</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Huyết áp tâm trương (bp) *
                    </label>
                    <input
                      type="number" name="bp" value={features.bp} onChange={handleChange} required
                      className="w-full text-xs font-semibold border border-neutral-300 rounded-lg p-2 focus:border-black focus:outline-none"
                      placeholder="Ví dụ: 80"
                    />
                    <span className="text-[10px] text-neutral-400">Ngưỡng bình thường: 70 - 90 mmHg</span>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Tiền sử tăng huyết áp (htn)
                    </label>
                    <Dropdown
                      value={features.htn}
                      onChange={(val) => setFeatures(prev => ({ ...prev, htn: val }))}
                      options={[
                        { value: 'no', label: 'Không có tiền sử cao huyết áp' },
                        { value: 'yes', label: 'Có tiền sử bệnh cao huyết áp' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Tiền sử bệnh tiểu đường (dm)
                    </label>
                    <Dropdown
                      value={features.dm}
                      onChange={(val) => setFeatures(prev => ({ ...prev, dm: val }))}
                      options={[
                        { value: 'no', label: 'Không mắc bệnh tiểu đường' },
                        { value: 'yes', label: 'Có tiền sử bệnh đái tháo đường' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Bệnh lý mạch vành tim (cad)
                    </label>
                    <Dropdown
                      value={features.cad}
                      onChange={(val) => setFeatures(prev => ({ ...prev, cad: val }))}
                      options={[
                        { value: 'no', label: 'Không mắc bệnh tim mạch' },
                        { value: 'yes', label: 'Có tiền sử bệnh mạch vành tim' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Cảm giác ăn uống (appet)
                    </label>
                    <Dropdown
                      value={features.appet}
                      onChange={(val) => setFeatures(prev => ({ ...prev, appet: val }))}
                      options={[
                        { value: 'good', label: 'Ăn uống ngon miệng, bình thường' },
                        { value: 'poor', label: 'Ăn uống kém, chán ăn, buồn nôn' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Triệu chứng phù nề chân (pe)
                    </label>
                    <Dropdown
                      value={features.pe}
                      onChange={(val) => setFeatures(prev => ({ ...prev, pe: val }))}
                      options={[
                        { value: 'no', label: 'Không bị phù nề' },
                        { value: 'yes', label: 'Có sưng phù mắt cá / bàn chân' }
                      ]}
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                      Biểu hiện thiếu máu (ane)
                    </label>
                    <Dropdown
                      value={features.ane}
                      onChange={(val) => setFeatures(prev => ({ ...prev, ane: val }))}
                      options={[
                        { value: 'no', label: 'Không có biểu hiện thiếu máu' },
                        { value: 'yes', label: 'Có biểu hiện mệt mỏi, da xanh xao' }
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Submit Action */}
            <div className="pt-3 border-t border-neutral-200 flex items-center justify-between">
              <span className="text-[11px] text-neutral-400 italic">
                *Tất cả 24 chỉ số sẽ được nạp trực tiếp vào mô hình Random Forest.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="bg-black hover:bg-neutral-800 text-white font-extrabold text-xs px-6 py-2.5 rounded-lg shadow-sm transition flex items-center gap-2 cursor-pointer uppercase tracking-wider disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Activity className="w-4 h-4 animate-spin" />
                    <span>ĐANG PHÂN TÍCH...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4" />
                    <span>THỰC HIỆN CHẨN ĐOÁN AI</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* CỘT PHẢI: KẾT QUẢ CHẨN ĐOÁN */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-xs">
            <h2 className="text-xs font-extrabold text-black uppercase tracking-widest border-b border-neutral-200 pb-3 mb-4 flex items-center gap-2">
              <FileText className="w-4 h-4 text-black" />
              <span>Kết Quả & Giải Thích AI</span>
            </h2>

            {!result && !submitting && (
              <div className="py-12 text-center text-neutral-400">
                <Sparkles className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
                <p className="font-bold text-black text-sm">Chưa có kết quả chẩn đoán</p>
                <p className="text-xs text-neutral-500 mt-1">
                  Chọn 1 ca mẫu ở trên và nhấn <strong>"THỰC HIỆN CHẨN ĐOÁN AI"</strong> để xem kết quả.
                </p>
              </div>
            )}

            {submitting && (
              <div className="py-12 text-center text-black">
                <Activity className="w-8 h-8 animate-spin mx-auto mb-2 text-black" />
                <p className="font-bold text-sm tracking-tight">Kích hoạt 100 cây quyết định Random Forest...</p>
                <p className="text-xs text-neutral-400 mt-1">Tính toán ma trận trọng số giải thích SHAP TreeExplainer</p>
              </div>
            )}

            {result && !submitting && (
              <div className="space-y-4">
                {/* Banner Kết Quả */}
                <div className={`p-5 rounded-xl border-2 transition-all ${
                  result.prediction === 'CKD'
                    ? 'bg-black text-white border-black'
                    : 'bg-white text-black border-neutral-800'
                }`}>
                  <span className="text-[10px] font-bold uppercase tracking-widest block mb-1 text-neutral-400">
                    {result.prediction === 'CKD' ? '⚠️ KẾT QUẢ CẢNH BÁO LÂM SÀNG' : '✓ KẾT QUẢ AN TOÀN'}
                  </span>
                  <h3 className="text-2xl font-black tracking-tight mb-1">
                    {result.prediction === 'CKD' ? 'NGUY CƠ CAO MẮC BỆNH THẬN (CKD)' : 'BÌNH THƯỜNG (KHÔNG BỆNH)'}
                  </h3>
                  <p className="text-xs">
                    Độ tin cậy thuật toán: <strong className="text-sm">{result.confidence_percentage}%</strong>
                  </p>
                </div>

                {/* Hướng dẫn lâm sàng */}
                <div className="p-4 rounded-lg bg-neutral-50 border border-neutral-200 text-xs space-y-1.5">
                  <h5 className="font-bold text-black uppercase tracking-wider text-[11px]">
                    Khuyến Nghị Xử Trí Lâm Sàng:
                  </h5>
                  {result.prediction === 'CKD' ? (
                    <ul className="list-disc list-inside space-y-1 text-neutral-600">
                      <li>Chỉ định xét nghiệm độ lọc cầu thận ước tính (<strong>eGFR</strong>) và siêu âm thận.</li>
                      <li>Theo dõi sát chỉ số <strong>Creatinine</strong> và protein niệu (Albumin).</li>
                      <li>Kiểm soát nghiêm ngặt huyết áp (&lt; 130/80 mmHg) và đường huyết.</li>
                    </ul>
                  ) : (
                    <ul className="list-disc list-inside space-y-1 text-neutral-600">
                      <li>Các chỉ số xét nghiệm hiện tại nằm trong ngưỡng an toàn.</li>
                      <li>Duy trì chế độ dinh dưỡng lành mạnh, hạn chế muối và uống đủ nước.</li>
                      <li>Tái khám kiểm tra định kỳ sau 6 - 12 tháng.</li>
                    </ul>
                  )}
                </div>

                {/* Biểu đồ SHAP Explainability với Tên Tiếng Việt */}
                <div className="p-4 rounded-lg bg-white border border-neutral-200">
                  <div className="flex justify-between items-center mb-2">
                    <h4 className="font-bold text-black text-[11px] uppercase tracking-wider">
                      Trọng Số Đóng Góp SHAP (XAI)
                    </h4>
                    <span className="text-[10px] text-neutral-500 font-semibold">
                      Thuật toán TreeExplainer
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 mb-3">
                    Mức độ thúc đẩy kết luận của từng chỉ số xét nghiệm cụ thể:
                  </p>

                  <div className="space-y-2.5">
                    {Object.entries(result.shap_importance || {})
                      .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
                      .slice(0, 6)
                      .map(([key, val]) => {
                        const absVal = Math.abs(val);
                        const isRisk = val > 0;
                        const viName = FEATURE_NAMES_VI[key] || key.toUpperCase();

                        return (
                          <div key={key}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-bold text-black">
                                {viName} <span className="font-mono text-[10px] text-neutral-400 font-normal">({key})</span>
                              </span>
                              <span className="font-mono text-[11px] font-bold text-neutral-700">
                                {isRisk ? `+${val.toFixed(3)} (Tăng nguy cơ)` : `${val.toFixed(3)} (Yếu tố an toàn)`}
                              </span>
                            </div>
                            <div className="w-full bg-neutral-200 rounded-full h-2 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${isRisk ? 'bg-black' : 'bg-neutral-500'}`}
                                style={{ width: `${Math.min(absVal * 200, 100)}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
