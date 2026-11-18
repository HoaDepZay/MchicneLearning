import React, { useState, useMemo, useRef } from 'react';
import rawData from '../data/knn_dataset.json';
import Dropdown from '../components/Dropdown';
import { 
  Sparkles, 
  Activity, 
  Sliders, 
  Info, 
  CheckCircle2, 
  AlertCircle, 
  Target, 
  ListOrdered,
  Zap
} from 'lucide-react';

const FEATURE_CONFIG = {
  hemo: { label: 'Huyết sắc tố Hemoglobin (hemo)', unit: 'g/dL', min: 3, max: 18, desc: 'Lượng sắc tố trong máu (Người khỏe mạnh thường > 13 g/dL)' },
  sc: { label: 'Creatinine huyết thanh (sc)', unit: 'mg/dL', min: 0.4, max: 15, desc: 'Chỉ số vàng đánh giá chức năng lọc thận (Người khỏe mạnh < 1.2 mg/dL)' },
  al: { label: 'Đạm Albumin nước tiểu (al)', unit: 'mức 0-5', min: 0, max: 5, desc: 'Lượng protein trong nước tiểu (Người khỏe mạnh là 0)' },
  bp: { label: 'Huyết áp tâm trương (bp)', unit: 'mmHg', min: 50, max: 180, desc: 'Chỉ số huyết áp đo tại mạch (Bình thường: 70 - 90 mmHg)' },
  bgr: { label: 'Đường huyết ngẫu nhiên (bgr)', unit: 'mg/dL', min: 50, max: 500, desc: 'Nồng độ đường trong máu (Bình thường: 70 - 120 mg/dL)' },
  age: { label: 'Độ tuổi bệnh nhân (age)', unit: 'tuổi', min: 5, max: 90, desc: 'Tuổi của bệnh nhân (5 - 90 tuổi)' }
};

const PRESETS = [
  { name: 'Ca bệnh thận rõ rệt', sc: 4.5, hemo: 8.5, bp: 90, al: 3, bgr: 180, age: 58 },
  { name: 'Ca khỏe mạnh bình thường', sc: 0.9, hemo: 15.2, bp: 70, al: 0, bgr: 100, age: 35 },
  { name: 'Ca ranh giới mập mờ', sc: 1.5, hemo: 12.0, bp: 80, al: 1, bgr: 130, age: 52 }
];

export default function KNNSimulator() {
  const [xAxis, setXAxis] = useState('hemo');
  const [yAxis, setYAxis] = useState('sc');
  const [kValue, setKValue] = useState(5);
  
  const [queryPoint, setQueryPoint] = useState({
    hemo: 11.5,
    sc: 2.2,
    al: 1,
    bp: 80,
    bgr: 130,
    age: 50
  });

  const svgRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const xLimits = useMemo(() => {
    const vals = rawData.map(d => d[xAxis]);
    const min = Math.floor(Math.min(...vals));
    const max = Math.ceil(Math.max(...vals));
    return { min, max: max === min ? min + 1 : max };
  }, [xAxis]);

  const yLimits = useMemo(() => {
    const vals = rawData.map(d => d[yAxis]);
    const min = Math.floor(Math.min(...vals));
    const max = Math.ceil(Math.max(...vals));
    return { min, max: max === min ? min + 1 : max };
  }, [yAxis]);

  const width = 640;
  const height = 440;
  const padding = { top: 30, right: 30, bottom: 50, left: 60 };

  const scaleX = (val) => {
    return padding.left + ((val - xLimits.min) / (xLimits.max - xLimits.min)) * (width - padding.left - padding.right);
  };

  const scaleY = (val) => {
    return height - padding.bottom - ((val - yLimits.min) / (yLimits.max - yLimits.min)) * (height - padding.top - padding.bottom);
  };

  const invertX = (px) => {
    const clamped = Math.max(padding.left, Math.min(width - padding.right, px));
    const ratio = (clamped - padding.left) / (width - padding.left - padding.right);
    return xLimits.min + ratio * (xLimits.max - xLimits.min);
  };

  const invertY = (py) => {
    const clamped = Math.max(padding.top, Math.min(height - padding.bottom, py));
    const ratio = (height - padding.bottom - clamped) / (height - padding.top - padding.bottom);
    return yLimits.min + ratio * (yLimits.max - yLimits.min);
  };

  const neighbors = useMemo(() => {
    const qX = queryPoint[xAxis];
    const qY = queryPoint[yAxis];
    const rangeX = xLimits.max - xLimits.min || 1;
    const rangeY = yLimits.max - yLimits.min || 1;

    const list = rawData.map((d, index) => {
      const normDX = (d[xAxis] - qX) / rangeX;
      const normDY = (d[yAxis] - qY) / rangeY;
      const dist = Math.sqrt(normDX * normDX + normDY * normDY);
      const rawDist = Math.sqrt(Math.pow(d[xAxis] - qX, 2) + Math.pow(d[yAxis] - qY, 2));

      return {
        id: index + 1,
        ...d,
        normDist: dist,
        rawDist: rawDist.toFixed(2),
        svgX: scaleX(d[xAxis]),
        svgY: scaleY(d[yAxis])
      };
    });

    list.sort((a, b) => a.normDist - b.normDist);
    return list;
  }, [queryPoint, xAxis, yAxis, xLimits, yLimits]);

  const kNearest = useMemo(() => {
    return neighbors.slice(0, kValue);
  }, [neighbors, kValue]);

  const neighborhoodRadius = useMemo(() => {
    if (kNearest.length === 0) return 0;
    const kth = kNearest[kNearest.length - 1];
    const qX_svg = scaleX(queryPoint[xAxis]);
    const qY_svg = scaleY(queryPoint[yAxis]);
    return Math.sqrt(Math.pow(kth.svgX - qX_svg, 2) + Math.pow(kth.svgY - qY_svg, 2));
  }, [kNearest, queryPoint, xAxis, yAxis]);

  const voteStats = useMemo(() => {
    let ckdCount = 0;
    let notCkdCount = 0;
    kNearest.forEach(n => {
      if (n.classification === 1) ckdCount++;
      else notCkdCount++;
    });

    const ckdPercent = Math.round((ckdCount / kValue) * 100);
    const notCkdPercent = Math.round((notCkdCount / kValue) * 100);
    const isCKD = ckdCount > notCkdCount;

    return {
      ckdCount,
      notCkdCount,
      ckdPercent,
      notCkdPercent,
      isCKD,
      confidence: Math.max(ckdPercent, notCkdPercent)
    };
  }, [kNearest, kValue]);

  const handleSvgMove = (e) => {
    if (!svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    const clientX = e.clientX || (e.touches && e.touches[0].clientX);
    const clientY = e.clientY || (e.touches && e.touches[0].clientY);
    
    const scale = width / rect.width;
    const px = (clientX - rect.left) * scale;
    const py = (clientY - rect.top) * scale;

    const newX = parseFloat(invertX(px).toFixed(1));
    const newY = parseFloat(invertY(py).toFixed(1));

    setQueryPoint(prev => ({
      ...prev,
      [xAxis]: newX,
      [yAxis]: newY
    }));
  };

  const handlePointerDown = (e) => {
    setIsDragging(true);
    handleSvgMove(e);
  };

  const handlePointerMove = (e) => {
    if (isDragging) {
      handleSvgMove(e);
    }
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Presets */}
      <div className="bg-white p-6 rounded-xl border border-neutral-200 shadow-xs">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-black text-white text-[10px] font-bold uppercase tracking-wider rounded-md mb-2">
              <Sparkles className="w-3 h-3 text-white" />
              <span>Machine Learning Visualizer • UCI CKD Dataset (268 mẫu)</span>
            </div>
            <h1 className="text-xl font-extrabold text-black tracking-tight">
              Mô Phỏng Trực Quan Thuật Toán K-Nearest Neighbors (KNN)
            </h1>
            <p className="text-xs text-neutral-500 mt-1 max-w-2xl">
              Khám phá cách thuật toán KNN phân loại bệnh nhân suy thận dựa trên khoảng cách Euclid. 
              <strong className="text-black"> Nhấp hoặc kéo thả điểm màu vàng</strong> trên đồ thị để xem quá trình tìm láng giềng và bỏ phiếu số đông diễn ra trong thời gian thực.
            </p>
          </div>
          
          <div className="flex items-center gap-2 bg-neutral-50 p-2 rounded-lg border border-neutral-200">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Ca mẫu:</span>
            {PRESETS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => setQueryPoint(prev => ({ ...prev, ...p }))}
                className="text-xs font-bold bg-white border border-neutral-300 hover:bg-neutral-100 text-black px-2.5 py-1.5 rounded-md transition cursor-pointer"
              >
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Control Bar */}
      <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
        {/* K Slider */}
        <div>
          <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1 flex items-center justify-between">
            <span>Tham số K:</span>
            <span className="text-black font-extrabold text-sm">{kValue} láng giềng</span>
          </label>
          <div className="flex items-center gap-1.5">
            {[1, 3, 5, 7, 9, 15].map(val => (
              <button
                key={val}
                onClick={() => setKValue(val)}
                className={`flex-1 py-1.5 text-xs font-extrabold rounded-md transition cursor-pointer ${
                  kValue === val
                    ? 'bg-black text-white'
                    : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                }`}
              >
                K={val}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-neutral-400 mt-1 italic">
            *Chọn K lẻ để tránh số phiếu bị hòa nhau.
          </p>
        </div>

        {/* X Axis */}
        <div>
          <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
            Trục X (Hoành độ)
          </label>
          <Dropdown
            value={xAxis}
            onChange={setXAxis}
            options={Object.entries(FEATURE_CONFIG).map(([k, cfg]) => ({
              value: k,
              label: cfg.label,
              desc: cfg.desc,
              disabled: k === yAxis
            }))}
          />
          <p className="text-[10px] text-neutral-400 mt-1 truncate">{FEATURE_CONFIG[xAxis].desc}</p>
        </div>

        {/* Y Axis */}
        <div>
          <label className="block text-[11px] font-bold text-black uppercase tracking-wider mb-1">
            Trục Y (Tung độ)
          </label>
          <Dropdown
            value={yAxis}
            onChange={setYAxis}
            options={Object.entries(FEATURE_CONFIG).map(([k, cfg]) => ({
              value: k,
              label: cfg.label,
              desc: cfg.desc,
              disabled: k === xAxis
            }))}
          />
          <p className="text-[10px] text-neutral-400 mt-1 truncate">{FEATURE_CONFIG[yAxis].desc}</p>
        </div>

        {/* Query Point info */}
        <div className="bg-neutral-100 p-3 rounded-lg border border-neutral-200">
          <span className="text-[10px] font-bold text-black uppercase tracking-wider block mb-1">
            Bệnh nhân mới (Query):
          </span>
          <div className="text-xs font-semibold text-neutral-800 space-y-0.5">
            <div>• {FEATURE_CONFIG[xAxis].label}: <strong className="text-black">{queryPoint[xAxis]}</strong></div>
            <div>• {FEATURE_CONFIG[yAxis].label}: <strong className="text-black">{queryPoint[yAxis]}</strong></div>
          </div>
        </div>
      </div>

      {/* Main Graph & Verdict */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* SVG Graph (7 Cột) */}
        <div className="lg:col-span-7 bg-white p-5 rounded-xl border border-neutral-200 shadow-xs">
          <div className="flex justify-between items-center mb-3">
            <h3 className="font-bold text-black text-xs uppercase tracking-wider">
              Không Gian Biểu Diễn 2 Chiều
            </h3>
            {/* Chú thích màu */}
            <div className="flex items-center gap-4 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block"></span>
                <span>CKD (Có bệnh)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span>
                <span>Khỏe mạnh</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-amber-400 border border-black inline-block"></span>
                <span className="text-black font-extrabold">BN Mới</span>
              </span>
            </div>
          </div>

          <div className="relative border border-neutral-800 rounded-lg bg-black overflow-hidden select-none cursor-crosshair">
            <svg
              ref={svgRef}
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
            >
              {/* Grid Lines */}
              {[...Array(6)].map((_, i) => {
                const y = padding.top + (i * (height - padding.top - padding.bottom)) / 5;
                const val = (yLimits.max - (i * (yLimits.max - yLimits.min)) / 5).toFixed(1);
                return (
                  <g key={`y-${i}`}>
                    <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="#262626" strokeDasharray="3 3" />
                    <text x={padding.left - 8} y={y + 4} fill="#737373" fontSize="10" textAnchor="end" fontFamily="Montserrat">
                      {val}
                    </text>
                  </g>
                );
              })}

              {[...Array(6)].map((_, i) => {
                const x = padding.left + (i * (width - padding.left - padding.right)) / 5;
                const val = (xLimits.min + (i * (xLimits.max - xLimits.min)) / 5).toFixed(1);
                return (
                  <g key={`x-${i}`}>
                    <line x1={x} y1={padding.top} x2={x} y2={height - padding.bottom} stroke="#262626" strokeDasharray="3 3" />
                    <text x={x} y={height - padding.bottom + 18} fill="#737373" fontSize="10" textAnchor="middle" fontFamily="Montserrat">
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Axis Labels */}
              <text
                x={width / 2}
                y={height - 12}
                fill="#d4d4d4"
                fontSize="10"
                fontWeight="bold"
                textAnchor="middle"
                fontFamily="Montserrat"
              >
                {FEATURE_CONFIG[xAxis].label} ({FEATURE_CONFIG[xAxis].unit}) →
              </text>
              <text
                x={-(height / 2)}
                y={18}
                fill="#d4d4d4"
                fontSize="10"
                fontWeight="bold"
                textAnchor="middle"
                transform="rotate(-90)"
                fontFamily="Montserrat"
              >
                ↑ {FEATURE_CONFIG[yAxis].label} ({FEATURE_CONFIG[yAxis].unit})
              </text>

              {/* Vòng tròn bán kính vùng lân cận KNN */}
              {neighborhoodRadius > 0 && (
                <circle
                  cx={scaleX(queryPoint[xAxis])}
                  cy={scaleY(queryPoint[yAxis])}
                  r={neighborhoodRadius}
                  fill="rgba(255, 255, 255, 0.05)"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                  strokeDasharray="4 4"
                />
              )}

              {/* Đường nối nét đứt */}
              {kNearest.map((n) => (
                <line
                  key={`line-${n.id}`}
                  x1={scaleX(queryPoint[xAxis])}
                  y1={scaleY(queryPoint[yAxis])}
                  x2={n.svgX}
                  y2={n.svgY}
                  stroke="#ffffff"
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                  opacity="0.8"
                />
              ))}

              {/* Các điểm dữ liệu bệnh nhân */}
              {rawData.map((d, index) => {
                const isCKD = d.classification === 1;
                const isSelected = kNearest.some(n => n.id === index + 1);
                const cx = scaleX(d[xAxis]);
                const cy = scaleY(d[yAxis]);

                return (
                  <circle
                    key={`point-${index}`}
                    cx={cx}
                    cy={cy}
                    r={isSelected ? 6 : 3.5}
                    fill={isCKD ? '#ef4444' : '#10b981'}
                    stroke={isSelected ? '#ffffff' : (isCKD ? '#7f1d1d' : '#064e3b')}
                    strokeWidth={isSelected ? 2 : 0.8}
                    opacity={isSelected ? 1 : 0.6}
                  />
                );
              })}

              {/* Điểm bệnh nhân mới (Query Point) */}
              <g>
                <circle
                  cx={scaleX(queryPoint[xAxis])}
                  cy={scaleY(queryPoint[yAxis])}
                  r="14"
                  fill="rgba(251, 191, 36, 0.2)"
                  className="animate-ping"
                />
                <circle
                  cx={scaleX(queryPoint[xAxis])}
                  cy={scaleY(queryPoint[yAxis])}
                  r="7"
                  fill="#fbbf24"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={scaleX(queryPoint[xAxis])}
                  y={scaleY(queryPoint[yAxis]) - 12}
                  fill="#ffffff"
                  fontSize="10"
                  fontWeight="bold"
                  textAnchor="middle"
                  fontFamily="Montserrat"
                >
                  BN Mới
                </text>
              </g>
            </svg>
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-neutral-400">
            <span>💡 <strong>Mẹo:</strong> Nhấp hoặc kéo chuột trên nền đen để thay đổi vị trí chẩn đoán.</span>
            <span>Tổng số mẫu: <strong>{rawData.length}</strong> ca</span>
          </div>
        </div>

        {/* Cột Phải: Kết Quả & Quy Trình 3 Bước (5 Cột) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Card Kết Luận */}
          <div className={`p-5 rounded-xl border-2 transition-colors ${
            voteStats.isCKD 
              ? 'bg-black text-white border-black' 
              : 'bg-white text-black border-neutral-800'
          }`}>
            <span className="text-[10px] font-bold uppercase tracking-widest block mb-1 text-neutral-400">
              {voteStats.isCKD ? '⚠️ KẾT LUẬN THUẬT TOÁN KNN' : '✓ KẾT LUẬN THUẬT TOÁN KNN'}
            </span>
            <h2 className="text-2xl font-black tracking-tight mb-1">
              {voteStats.isCKD ? 'NGUY CƠ CAO MẮC CKD' : 'KHỎE MẠNH (BÌNH THƯỜNG)'}
            </h2>
            <p className="text-xs">
              Độ tin cậy biểu quyết: <strong className="text-sm">{voteStats.confidence}%</strong> ({voteStats.isCKD ? voteStats.ckdCount : voteStats.notCkdCount}/{kValue} phiếu)
            </p>

            {/* Thanh biểu quyết số đông */}
            <div className="mt-4 pt-3 border-t border-neutral-700">
              <div className="flex justify-between text-[11px] font-bold mb-1">
                <span>CKD: {voteStats.ckdCount} phiếu ({voteStats.ckdPercent}%)</span>
                <span>Bình thường: {voteStats.notCkdCount} phiếu ({voteStats.notCkdPercent}%)</span>
              </div>
              <div className="w-full bg-neutral-800 rounded-full h-2.5 overflow-hidden flex">
                <div 
                  className="bg-red-500 h-full transition-all duration-300"
                  style={{ width: `${voteStats.ckdPercent}%` }}
                ></div>
                <div 
                  className="bg-emerald-500 h-full transition-all duration-300"
                  style={{ width: `${voteStats.notCkdPercent}%` }}
                ></div>
              </div>
            </div>
          </div>

          {/* Quy Trình 3 Bước */}
          <div className="bg-white p-5 rounded-xl border border-neutral-200 shadow-xs space-y-3">
            <h4 className="font-extrabold text-black text-xs uppercase tracking-wider flex items-center gap-1.5">
              <ListOrdered className="w-3.5 h-3.5 text-black" />
              <span>Quy trình 3 bước thuật toán:</span>
            </h4>
            
            <div className="space-y-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200">
                <div className="font-bold text-black mb-0.5">1. Tính khoảng cách Euclid (d):</div>
                <p className="font-mono text-[10px] text-neutral-500">d = √[(x_mới - x_i)² + (y_mới - y_i)²]</p>
              </div>

              <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200">
                <div className="font-bold text-black mb-0.5">2. Lọc {kValue} láng giềng gần nhất:</div>
                <p className="text-[11px] text-neutral-600">Lấy {kValue} hồ sơ có khoảng cách nhỏ nhất trên biểu đồ.</p>
              </div>

              <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200">
                <div className="font-bold text-black mb-0.5">3. Bỏ phiếu số đông (Majority Vote):</div>
                <p className="text-[11px] text-neutral-600">Nhóm nào chiếm đa số phiếu thì gán kết quả đó cho bệnh nhân mới.</p>
              </div>
            </div>
          </div>

          {/* Bảng Danh Sách Top K */}
          <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-xs">
            <h4 className="font-bold text-black text-[10px] uppercase tracking-widest mb-2">
              Danh Sách {kValue} Láng Giềng Gần Nhất:
            </h4>
            <div className="max-h-40 overflow-y-auto">
              <table className="w-full text-[11px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-400 font-bold">
                    <th className="py-1 px-2">Top</th>
                    <th className="py-1 px-2">{xAxis}</th>
                    <th className="py-1 px-2">{yAxis}</th>
                    <th className="py-1 px-2">Khoảng cách</th>
                    <th className="py-1 px-2 text-right">Thực tế</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {kNearest.map((n, idx) => (
                    <tr key={n.id} className="hover:bg-neutral-50">
                      <td className="py-1 px-2 font-bold text-black">#{idx + 1}</td>
                      <td className="py-1 px-2 font-semibold">{n[xAxis]}</td>
                      <td className="py-1 px-2 font-semibold">{n[yAxis]}</td>
                      <td className="py-1 px-2 font-mono text-neutral-500">{n.rawDist}</td>
                      <td className="py-1 px-2 text-right">
                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                          n.classification === 1 
                            ? 'bg-black text-white' 
                            : 'bg-neutral-100 text-neutral-800 border border-neutral-300'
                        }`}>
                          {n.classification === 1 ? 'CKD' : 'Khỏe'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
