import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Dropdown from '../components/Dropdown';
import { 
  Users, 
  AlertCircle, 
  CheckCircle2, 
  Cpu, 
  Search, 
  RefreshCw, 
  Plus, 
  Trash2, 
  Stethoscope, 
  X, 
  Check, 
  Zap, 
  Phone,
  Filter
} from 'lucide-react';

export default function Dashboard() {
  const navigate = useNavigate();
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('ALL');
  
  // Modal Thêm Bệnh Nhân
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newPatient, setNewPatient] = useState({
    name: '',
    age: '',
    gender: 'Nam',
    phone: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToastMessage({ msg, type });
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchPatients = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/patients');
      if (res.ok) {
        const data = await res.json();
        setPatients(data);
      }
    } catch (err) {
      console.warn("Error fetching patients:", err);
      showToast("Lỗi kết nối máy chủ", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handleCreatePatient = async (e) => {
    e.preventDefault();
    if (!newPatient.name.trim()) {
      showToast("Vui lòng điền họ tên bệnh nhân!", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/patients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPatient)
      });

      if (res.ok) {
        const created = await res.json();
        setPatients(prev => [created, ...prev]);
        setIsModalOpen(false);
        setNewPatient({ name: '', age: '', gender: 'Nam', phone: '' });
        showToast(`Đã tiếp nhận bệnh nhân: ${created.name}`);
      } else {
        const errData = await res.json();
        showToast(errData.error || "Lỗi khi lưu bệnh nhân", "error");
      }
    } catch (err) {
      showToast("Lỗi kết nối máy chủ khi tạo bệnh nhân", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePatient = async (id, name) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa hồ sơ bệnh nhân "${name}" không?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/patients/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setPatients(prev => prev.filter(p => p.id !== id));
        showToast(`Đã xóa hồ sơ: ${name}`);
      } else {
        showToast("Không thể xóa bệnh nhân này", "error");
      }
    } catch (err) {
      showToast("Lỗi khi kết nối xóa", "error");
    }
  };

  const quickFill = (preset) => {
    if (preset === 'ckd') {
      setNewPatient({ name: 'Trần Văn Mạnh (Tiền sử Tiểu đường)', age: 62, gender: 'Nam', phone: '0912888999' });
    } else if (preset === 'normal') {
      setNewPatient({ name: 'Nguyễn Thu Trang (Khám định kỳ)', age: 28, gender: 'Nữ', phone: '0988666555' });
    } else {
      setNewPatient({ name: 'Lê Hoàng Long', age: 45, gender: 'Nam', phone: '0903111222' });
    }
  };

  const filteredPatients = useMemo(() => {
    return patients.filter(p => {
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (p.phone && p.phone.includes(searchQuery)) ||
                          p.id.toString() === searchQuery.trim();
      const matchGender = genderFilter === 'ALL' || p.gender === genderFilter;
      return matchSearch && matchGender;
    });
  }, [patients, searchQuery, genderFilter]);

  const stats = useMemo(() => {
    let ckdCount = 0;
    let normalCount = 0;
    patients.forEach(p => {
      if (p.histories && p.histories.length > 0) {
        if (p.histories[0].prediction === 'CKD') ckdCount++;
        else normalCount++;
      }
    });
    return {
      total: patients.length,
      ckdCount,
      normalCount,
      pending: patients.length - (ckdCount + normalCount)
    };
  }, [patients]);

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50">
          <div className="px-4 py-3 rounded-xl shadow-2xl bg-black text-white text-xs font-semibold flex items-center gap-2.5 border border-neutral-700">
            {toastMessage.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-neutral-300" />
            ) : (
              <Check className="w-4 h-4 text-white" />
            )}
            <span>{toastMessage.msg}</span>
          </div>
        </div>
      )}

      {/* Hero Stats Cards (Monochrome Minimalist) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1 */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">Tổng Hồ Sơ</p>
            <h3 className="text-3xl font-extrabold text-black mt-1 tracking-tight">{stats.total}</h3>
            <span className="text-[11px] text-neutral-500 font-medium">Bệnh nhân tiếp nhận</span>
          </div>
          <div className="w-11 h-11 rounded-lg bg-neutral-100 border border-neutral-200 text-black flex items-center justify-center">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2 */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">Cảnh Báo CKD</p>
            <h3 className="text-3xl font-extrabold text-black mt-1 tracking-tight">{stats.ckdCount}</h3>
            <span className="text-[11px] text-neutral-500 font-medium">Ca phát hiện nguy cơ</span>
          </div>
          <div className="w-11 h-11 rounded-lg bg-neutral-100 border border-neutral-200 text-black flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3 */}
        <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">Chỉ Số Bình Thường</p>
            <h3 className="text-3xl font-extrabold text-black mt-1 tracking-tight">{stats.normalCount}</h3>
            <span className="text-[11px] text-neutral-500 font-medium">Ca không phát hiện bệnh</span>
          </div>
          <div className="w-11 h-11 rounded-lg bg-neutral-100 border border-neutral-200 text-black flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Black Accent */}
        <div className="bg-black p-5 rounded-xl text-white shadow-xs flex items-center justify-between border border-black">
          <div>
            <p className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider">Mô Hình AI Lõi</p>
            <h3 className="text-base font-extrabold text-white mt-1 tracking-tight">Random Forest</h3>
            <span className="text-[11px] text-neutral-400 font-medium">Recall 100% • Acc 97.5%</span>
          </div>
          <div className="w-11 h-11 rounded-lg bg-neutral-800 text-white flex items-center justify-center border border-neutral-700">
            <Cpu className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Action Bar (Search & Filter) */}
      <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs flex flex-col md:flex-row justify-between items-stretch md:items-center gap-3">
        {/* Search & Filter */}
        <div className="flex flex-1 flex-col sm:flex-row items-center gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Tìm kiếm bệnh nhân, số ĐT, mã BN..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-xs font-medium border border-neutral-200 rounded-lg focus:outline-none focus:border-black transition"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-neutral-400" />
            <Dropdown
              value={genderFilter}
              onChange={setGenderFilter}
              options={[
                { value: 'ALL', label: 'Tất cả giới tính' },
                { value: 'Nam', label: 'Nam' },
                { value: 'Nữ', label: 'Nữ' }
              ]}
              className="w-40"
              size="sm"
            />
          </div>

          <button
            onClick={fetchPatients}
            title="Làm mới dữ liệu"
            className="p-2 border border-neutral-200 hover:bg-neutral-100 rounded-lg text-black transition cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Nút Thêm Bệnh Nhân (Solid Black) */}
        <button
          onClick={() => setIsModalOpen(true)}
          className="bg-black hover:bg-neutral-800 text-white font-bold text-xs px-4 py-2.5 rounded-lg shadow-sm transition flex items-center justify-center gap-2 cursor-pointer uppercase tracking-wider"
        >
          <Plus className="w-4 h-4" />
          <span>Tiếp Nhận Bệnh Nhân</span>
        </button>
      </div>

      {/* Danh Sách Bệnh Nhân (Table) */}
      <div className="bg-white rounded-xl border border-neutral-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-neutral-200 flex justify-between items-center bg-neutral-50/50">
          <h2 className="font-extrabold text-black text-sm tracking-tight uppercase">Danh Sách Bệnh Nhân Quản Lý</h2>
          <span className="text-xs font-semibold text-neutral-400">Hiển thị {filteredPatients.length} / {patients.length} hồ sơ</span>
        </div>

        {loading ? (
          <div className="py-16 text-center text-neutral-400">
            <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-neutral-900" />
            <p className="text-xs font-semibold uppercase tracking-wider">Đang tải hồ sơ bệnh nhân...</p>
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="py-16 text-center text-neutral-400">
            <Users className="w-10 h-10 mx-auto mb-2 text-neutral-300" />
            <p className="font-bold text-black text-sm">Không tìm thấy bệnh nhân nào</p>
            <p className="text-xs text-neutral-500 mt-1">
              Nhấn <strong>"Tiếp Nhận Bệnh Nhân"</strong> để thêm hồ sơ mới.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-[10px] font-bold text-neutral-400 uppercase tracking-widest bg-neutral-50">
                  <th className="py-3 px-6">Mã BN</th>
                  <th className="py-3 px-6">Họ Và Tên</th>
                  <th className="py-3 px-6">Tuổi</th>
                  <th className="py-3 px-6">Số Điện Thoại</th>
                  <th className="py-3 px-6">Trạng Thái AI Gần Nhất</th>
                  <th className="py-3 px-6 text-right">Thao Tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 text-xs">
                {filteredPatients.map(p => {
                  const latestHistory = p.histories && p.histories.length > 0 ? p.histories[0] : null;
                  const isCKD = latestHistory && latestHistory.prediction === 'CKD';
                  const isNormal = latestHistory && latestHistory.prediction !== 'CKD';

                  return (
                    <tr key={p.id} className="hover:bg-neutral-50/80 transition">
                      {/* Mã BN */}
                      <td className="py-4 px-6 font-mono text-neutral-500 font-bold">
                        #{p.id.toString().padStart(4, '0')}
                      </td>

                      {/* Họ Tên */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
                            {p.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-bold text-black block text-sm tracking-tight">{p.name}</span>
                            <span className="text-[10px] text-neutral-400 font-medium">Giới tính: {p.gender}</span>
                          </div>
                        </div>
                      </td>

                      {/* Tuổi */}
                      <td className="py-4 px-6 font-semibold text-neutral-800">
                        {p.age} <span className="text-[10px] text-neutral-400 font-normal">tuổi</span>
                      </td>

                      {/* Phone */}
                      <td className="py-4 px-6 font-mono text-neutral-600">
                        {p.phone || <span className="text-neutral-300 italic">Chưa có SĐT</span>}
                      </td>

                      {/* Status AI Badge */}
                      <td className="py-4 px-6">
                        {isCKD ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-black text-white border border-black shadow-xs">
                            <AlertCircle className="w-3.5 h-3.5 text-neutral-300" />
                            <span>Nguy cơ CKD ({latestHistory.confidence}%)</span>
                          </span>
                        ) : isNormal ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-neutral-100 text-neutral-900 border border-neutral-300">
                            <CheckCircle2 className="w-3.5 h-3.5 text-black" />
                            <span>Bình thường ({latestHistory.confidence}%)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium text-neutral-400 bg-neutral-100">
                            <span>Chưa khám</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => navigate(`/diagnose/${p.id}`)}
                            className="bg-black hover:bg-neutral-800 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <Stethoscope className="w-3.5 h-3.5" />
                            <span>Khám AI</span>
                          </button>

                          <button
                            onClick={() => handleDeletePatient(p.id, p.name)}
                            title="Xóa hồ sơ"
                            className="p-1.5 text-neutral-400 hover:text-black hover:bg-neutral-100 rounded-lg transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL THÊM BỆNH NHÂN (BLACK & WHITE MINIMALIST) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-neutral-300 max-w-lg w-full overflow-hidden">
            {/* Header Modal */}
            <div className="px-6 py-4 bg-black text-white flex justify-between items-center">
              <div>
                <h3 className="font-extrabold text-sm uppercase tracking-wider">Tiếp Nhận Hồ Sơ Bệnh Nhân Mới</h3>
                <p className="text-[11px] text-neutral-400 mt-0.5">Nhập thông tin ban đầu để tiến hành chẩn đoán AI</p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-7 h-7 rounded-lg bg-neutral-800 hover:bg-neutral-700 flex items-center justify-center text-white transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick Fill Sample Data */}
            <div className="px-6 py-3 bg-neutral-50 border-b border-neutral-200">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-2 flex items-center gap-1">
                <Zap className="w-3 h-3 text-black" />
                <span>Điền nhanh mẫu kiểm tra:</span>
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => quickFill('ckd')}
                  className="text-[11px] font-bold bg-white hover:bg-neutral-100 text-black border border-neutral-300 px-2.5 py-1 rounded-md transition cursor-pointer"
                >
                  + Mẫu Ca Nguy Cơ CKD
                </button>
                <button
                  type="button"
                  onClick={() => quickFill('normal')}
                  className="text-[11px] font-bold bg-white hover:bg-neutral-100 text-black border border-neutral-300 px-2.5 py-1 rounded-md transition cursor-pointer"
                >
                  + Mẫu Người Khỏe Mạnh
                </button>
              </div>
            </div>

            {/* Form */}
            <form onSubmit={handleCreatePatient} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                  Họ và Tên Bệnh Nhân <span className="text-neutral-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn An"
                  value={newPatient.name}
                  onChange={(e) => setNewPatient({ ...newPatient, name: e.target.value })}
                  className="w-full text-xs font-semibold border border-neutral-300 rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-black transition"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                    Tuổi <span className="text-neutral-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="120"
                    required
                    placeholder="VD: 55"
                    value={newPatient.age}
                    onChange={(e) => setNewPatient({ ...newPatient, age: e.target.value })}
                    className="w-full text-xs font-semibold border border-neutral-300 rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-black transition"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                    Giới Tính
                  </label>
                  <Dropdown
                    value={newPatient.gender}
                    onChange={(val) => setNewPatient({ ...newPatient, gender: val })}
                    options={[
                      { value: 'Nam', label: 'Nam' },
                      { value: 'Nữ', label: 'Nữ' },
                      { value: 'Khác', label: 'Khác' }
                    ]}
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
                  Số Điện Thoại / Mã BHYT
                </label>
                <input
                  type="text"
                  placeholder="VD: 0912345678"
                  value={newPatient.phone}
                  onChange={(e) => setNewPatient({ ...newPatient, phone: e.target.value })}
                  className="w-full text-xs font-semibold border border-neutral-300 rounded-lg px-3.5 py-2.5 focus:outline-none focus:border-black transition"
                />
              </div>

              {/* Actions */}
              <div className="pt-4 flex items-center justify-end gap-2 border-t border-neutral-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-bold text-neutral-600 hover:bg-neutral-100 rounded-lg transition cursor-pointer"
                >
                  HỦY
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 text-xs font-bold bg-black hover:bg-neutral-800 text-white rounded-lg shadow-sm transition cursor-pointer uppercase tracking-wider disabled:opacity-50"
                >
                  {submitting ? 'ĐANG LƯU...' : 'LƯU HỒ SƠ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
