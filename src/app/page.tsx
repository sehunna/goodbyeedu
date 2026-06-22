'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  FileCheck, 
  UploadCloud, 
  CheckCircle, 
  AlertCircle, 
  Building, 
  User, 
  Hash, 
  Loader2, 
  HelpCircle,
  FileText,
  Trash2,
  ExternalLink
} from 'lucide-react';

interface Education {
  id: number;
  title: string;
  dueDate: string;
  description: string;
  courses?: string;
}

const DEPARTMENTS = [
  '정보통신과',
  '정보시스템과',
  '기획예산과',
  '총무과',
  '자치행정과',
  '재무과',
  '세무1과',
  '세무2과',
  '민원여권과',
  '복지정책과',
  '사회복지과',
  '어르신장애인복지과',
  '아동청소년과',
  '여성가족과',
  '일자리정책과',
  '지역경제과',
  '문화체육과',
  '관광과',
  '청소행정과',
  '맑은환경과',
  '안전관리과',
  '교통행정과',
  '교통지도과',
  '주거정비과',
  '건축과',
  '도시계획과',
  '토지관리과',
  '건설과',
  '도로과',
  '치수방재과',
  '공원녹지과',
  '보건위생과',
  '건강증진과',
  '보건소',
  '동주민센터 (직접입력)',
];

export default function SubmitPage() {
  const [educations, setEducations] = useState<Education[]>([]);
  const [selectedEdId, setSelectedEdId] = useState<string>('');
  const [department, setDepartment] = useState<string>('정보통신과');
  const [customDept, setCustomDept] = useState<string>('');
  const [phoneSuffix, setPhoneSuffix] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [selectedCourse, setSelectedCourse] = useState<string>('');
  const [coursesOptions, setCoursesOptions] = useState<string[]>([]);
  
  const [file, setFile] = useState<File | null>(null);
  const [isDragActive, setIsDragActive] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 자동 완성 및 일치 체크용 상태
  const [employeeDbMatch, setEmployeeDbMatch] = useState<{ found: boolean; name?: string; department?: string } | null>(null);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  // 진행 상태 및 피드백
  const [loading, setLoading] = useState<boolean>(false);
  const [fetchLoading, setFetchLoading] = useState<boolean>(true);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // 교육 목록 가져오기
  useEffect(() => {
    async function loadEducations() {
      try {
        const res = await fetch('/api/educations?activeOnly=true');
        if (res.ok) {
          const data = await res.json();
          setEducations(data);
          if (data.length > 0) {
            setSelectedEdId(String(data[0].id));
          }
        }
      } catch (err) {
        console.error('Failed to load educations:', err);
      } finally {
        setFetchLoading(false);
      }
    }
    loadEducations();
  }, []);

  const selectedEd = educations.find(e => String(e.id) === selectedEdId);

  // 선택된 교육 대주제에 따라 세부 교육 코스 목록을 파싱
  useEffect(() => {
    if (selectedEd) {
      try {
        const parsed = JSON.parse(selectedEd.courses || '[]');
        setCoursesOptions(parsed);
        if (parsed.length > 0) {
          setSelectedCourse(parsed[0]);
        } else {
          setSelectedCourse('');
        }
      } catch (err) {
        console.error('Failed to parse courses:', err);
        setCoursesOptions([]);
        setSelectedCourse('');
      }
    } else {
      setCoursesOptions([]);
      setSelectedCourse('');
    }
  }, [selectedEdId, educations]);

  // 전화번호 입력 시 자동 매칭
  useEffect(() => {
    async function matchEmployee() {
      if (/^\d{4}$/.test(phoneSuffix)) {
        try {
          const res = await fetch(`/api/employees?phoneSuffix=${phoneSuffix}`);
          if (res.ok) {
            const data = await res.json();
            if (data.found) {
              setEmployeeDbMatch(data);
              setName(data.name);
              setDepartment(data.department);
              setWarningMsg(null);
            } else {
              setEmployeeDbMatch({ found: false });
              setWarningMsg('정보통신과 등록 명단에 없는 전화번호입니다. 전입 또는 신임 직원 등 입력한 정보가 맞다면 그대로 제출해주셔도 됩니다.');
            }
          }
        } catch (err) {
          console.error('Matching employee error:', err);
        }
      } else {
        setEmployeeDbMatch(null);
        setWarningMsg(null);
      }
    }
    matchEmployee();
  }, [phoneSuffix]);

  // 성명이 변경되었을 때, DB 정보와 대조하여 미스매치 시 노티 제공
  useEffect(() => {
    if (employeeDbMatch && employeeDbMatch.found && name.trim()) {
      if (name.trim() !== employeeDbMatch.name) {
        setWarningMsg('입력된 성명과 전화번호가 정보통신과 배치도 정보와 일치하지 않습니다. 인사이동 등으로 기재하신 정보가 맞다면 그대로 제출하셔도 무방합니다.');
      } else {
        setWarningMsg(null);
      }
    }
  }, [name, employeeDbMatch]);

  // 드래그앤드롭 이벤트 핸들러
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    const ext = selectedFile.name.toLowerCase().substring(selectedFile.name.lastIndexOf('.'));
    const allowed = ['.pdf', '.png', '.jpg', '.jpeg'];
    
    if (!allowed.includes(ext)) {
      setStatusMsg({
        type: 'error',
        text: 'PDF, PNG, JPG, JPEG 형식의 파일만 업로드할 수 있습니다.'
      });
      setFile(null);
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setStatusMsg({
        type: 'error',
        text: '파일 크기는 최대 10MB를 초과할 수 없습니다.'
      });
      setFile(null);
      return;
    }

    setStatusMsg(null);
    setFile(selectedFile);
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // 폼 제출
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedEdId) {
      setStatusMsg({ type: 'error', text: '제출할 교육을 선택해주세요.' });
      return;
    }

    const finalDept = department === '동주민센터 (직접입력)' ? customDept.trim() : department;
    if (!finalDept) {
      setStatusMsg({ type: 'error', text: '소속 부서를 선택하거나 입력해주세요.' });
      return;
    }

    if (!phoneSuffix.trim()) {
      setStatusMsg({ type: 'error', text: '사무실 전화번호 뒷자리를 입력해주세요.' });
      return;
    }

    if (!/^\d{4}$/.test(phoneSuffix.trim())) {
      setStatusMsg({ type: 'error', text: '전화번호 뒷자리는 숫자 4자리여야 합니다.' });
      return;
    }

    if (!name.trim()) {
      setStatusMsg({ type: 'error', text: '이름을 입력해주세요.' });
      return;
    }

    if (!file) {
      setStatusMsg({ type: 'error', text: '수료증 파일을 업로드해주세요.' });
      return;
    }

    setLoading(true);
    setStatusMsg(null);

    const formData = new FormData();
    formData.append('educationId', selectedEdId);
    formData.append('name', name.trim());
    formData.append('phoneSuffix', phoneSuffix.trim());
    formData.append('department', finalDept);
    formData.append('selectedCourse', selectedCourse);
    formData.append('file', file);

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        body: formData,
      });

      const result = await res.json();

      if (res.ok) {
        setStatusMsg({
          type: 'success',
          text: result.message || '수료증이 성공적으로 제출되었습니다!'
        });
        // 성공 시 파일은 제거하고 기본값 유지 (다만 인적사항은 재입력 편의를 위해 유지)
        setFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } else {
        setStatusMsg({
          type: 'error',
          text: result.error || '제출 중 오류가 발생했습니다.'
        });
      }
    } catch (err) {
      console.error('Submit error:', err);
      setStatusMsg({
        type: 'error',
        text: '네트워크 오류가 발생했습니다. 행정망 연결을 확인해주세요.'
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-center items-center py-12 px-4 sm:px-6 lg:px-8 max-w-4xl mx-auto w-full">
      {/* 로고 & 타이틀 */}
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center p-3 bg-brand-primary/10 rounded-2xl mb-4 text-brand-primary">
          <FileCheck className="w-10 h-10" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-slate-900 dark:text-white">
          성동구청 필수교육 수료증 제출
        </h1>
        <p className="mt-3 text-lg text-slate-500 dark:text-slate-400">
          행정 업무 효율화를 위한 수료증 수합 자동화 웹서비스입니다.
        </p>
      </div>

      {fetchLoading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 animate-spin text-brand-primary" />
          <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">교육 데이터베이스 연결 중...</p>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 md:grid-cols-5 gap-8">
          
          {/* 왼쪽: 교육 상세 안내 카드 (2/5) */}
          <div className="md:col-span-2 flex flex-col gap-4">
            <div className="glass-card rounded-2xl p-6 flex flex-col justify-between h-full">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-wider text-brand-primary-light">
                  현재 제출중인 교육
                </h3>
                
                {educations.length === 0 ? (
                  <div className="mt-6 text-slate-500 dark:text-slate-400">
                    <p className="text-sm">현재 등록된 교육 수합 일정이 없습니다. 서무 담당자에게 문의해 주세요.</p>
                  </div>
                ) : (
                  <div className="mt-4">
                    <label className="block text-xs font-semibold text-slate-400 uppercase mb-2">
                      교육 과정 선택
                    </label>
                    <select
                      value={selectedEdId}
                      onChange={(e) => setSelectedEdId(e.target.value)}
                      className="w-full rounded-xl bg-slate-100 dark:bg-slate-800 border-0 py-3 px-4 text-sm font-medium focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all cursor-pointer"
                    >
                      {educations.map((ed) => (
                        <option key={ed.id} value={ed.id}>
                          {ed.title}
                        </option>
                      ))}
                    </select>

                    {selectedEd && (
                      <div className="mt-6 animate-fadeIn">
                        <div className="flex items-center gap-2 text-xs font-bold text-rose-500 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/30 px-3 py-1.5 rounded-lg w-fit">
                          <span>마감 기한: {selectedEd.dueDate}</span>
                        </div>
                        <h4 className="mt-4 font-bold text-slate-800 dark:text-slate-100 text-base">
                          {selectedEd.title}
                        </h4>
                        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                          {selectedEd.description || '본 교육에 관한 상세 안내사항이 없습니다.'}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-8 border-t border-slate-200/50 dark:border-slate-700/50 pt-4 text-xs text-slate-400 flex flex-col gap-2">
                <div className="flex items-start gap-1.5">
                  <HelpCircle className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                  <span>제출하신 정보와 파일명은 해시(UUID) 처리되어 안전하게 저장됩니다.</span>
                </div>
                <div className="flex items-start gap-1.5">
                  <HelpCircle className="w-4 h-4 text-brand-primary shrink-0 mt-0.5" />
                  <span>동일한 전화번호 뒷자리로 재제출하면 기존 파일이 삭제되고 업데이트됩니다.</span>
                </div>
                
                <a 
                  href="/admin" 
                  className="mt-4 flex items-center gap-1 text-xs text-brand-primary font-semibold hover:underline w-fit"
                >
                  서무 전용 관리 대시보드 바로가기 <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* 오른쪽: 제출 폼 및 파일 드롭존 (3/5) */}
          <form onSubmit={handleSubmit} className="md:col-span-3 glass-card rounded-2xl p-6 sm:p-8 space-y-6">
            
            {/* 알림 메시지 */}
            {statusMsg && (
              <div className={`p-4 rounded-xl flex items-start gap-3 border ${
                statusMsg.type === 'success' 
                  ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300' 
                  : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300'
              }`}>
                {statusMsg.type === 'success' ? (
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="text-sm font-semibold">{statusMsg.type === 'success' ? '제출 완료' : '제출 실패'}</p>
                  <p className="text-xs mt-1 leading-normal">{statusMsg.text}</p>
                </div>
              </div>
            )}

            {/* 인적 사항 입력 그리드 */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* 소속 부서 선택 */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                  소속 부서
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Building className="w-4 h-4" />
                  </div>
                  <select
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      if (e.target.value !== '동주민센터 (직접입력)') {
                        setCustomDept('');
                      }
                    }}
                    required
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all cursor-pointer"
                  >
                    <option value="">-- 부서 선택 --</option>
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>
                
                {/* 주민센터 등 직접 입력 폼 */}
                {department === '동주민센터 (직접입력)' && (
                  <div className="mt-2 animate-slideDown">
                    <input
                      type="text"
                      placeholder="주민센터명 또는 소속 부서명을 입력해주세요 (예: 성수1가제1동)"
                      value={customDept}
                      onChange={(e) => setCustomDept(e.target.value)}
                      required
                      className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                    />
                  </div>
                )}
              </div>

              {/* 전화번호 뒷자리 입력 */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                  사무실 전화번호 (뒷 4자리)
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Hash className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="예: 1234"
                    maxLength={4}
                    value={phoneSuffix}
                    onChange={(e) => setPhoneSuffix(e.target.value)}
                    required
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                  />
                </div>
              </div>

              {/* 성명 입력 */}
              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                  성명
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    type="text"
                    placeholder="이름 입력"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-3 pl-10 pr-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                  />
                </div>
              </div>

              {/* 수료 세부 교육 과정명 선택 (세부 코스가 등록된 경우에만 노출) */}
              {coursesOptions.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                    이수한 세부 교육 과정명
                  </label>
                  <select
                    value={selectedCourse}
                    onChange={(e) => setSelectedCourse(e.target.value)}
                    required
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-3 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all cursor-pointer"
                  >
                    {coursesOptions.map((course) => (
                      <option key={course} value={course}>
                        {course}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* 정보통신과 좌석배치도 명단 대조 경고 메시지 배너 */}
            {warningMsg && (
              <div className="p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50 rounded-xl flex items-start gap-2.5 text-amber-800 dark:text-amber-300 animate-slideDown">
                <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold">입력 정보 확인 필요</p>
                  <p className="text-xs mt-0.5 leading-relaxed">{warningMsg}</p>
                </div>
              </div>
            )}

            {/* 수료증 파일 업로드 영역 */}
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide mb-2">
                수료증 파일 첨부
              </label>

              {!file ? (
                <div
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`w-full py-8 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center px-6 transition-all cursor-pointer ${
                    isDragActive 
                      ? 'border-brand-primary bg-brand-primary/5 scale-[0.99] shadow-inner' 
                      : 'border-slate-300 dark:border-slate-700 hover:border-brand-primary hover:bg-slate-50/50 dark:hover:bg-slate-900/30'
                  }`}
                >
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf,.png,.jpg,.jpeg"
                    className="hidden"
                  />
                  <UploadCloud className={`w-12 h-12 mb-3 transition-colors ${
                    isDragActive ? 'text-brand-primary' : 'text-slate-400'
                  }`} />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 text-center">
                    파일을 끌어서 놓거나 마우스로 선택하세요
                  </p>
                  <p className="mt-1.5 text-xs text-slate-400 text-center">
                    PDF, PNG, JPG, JPEG 형식 지원 (최대 10MB)
                  </p>
                </div>
              ) : (
                <div className="w-full p-4 bg-brand-primary/5 dark:bg-brand-primary/10 border border-brand-primary/20 rounded-2xl flex items-center justify-between animate-scaleIn">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-2 bg-brand-primary/20 rounded-xl text-brand-primary shrink-0">
                      <FileText className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-800 dark:text-slate-200 truncate pr-4">
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={removeFile}
                    className="p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-xl transition-colors shrink-0"
                    title="파일 삭제"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>

            {/* 제출 버튼 */}
            <button
              type="submit"
              disabled={loading || educations.length === 0}
              className={`w-full py-4 rounded-2xl font-bold text-white shadow-lg shadow-brand-primary/20 flex items-center justify-center gap-2 cursor-pointer transition-all ${
                loading || educations.length === 0
                  ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed shadow-none'
                  : 'bg-brand-primary hover:bg-brand-primary-dark hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>수료증 안전성 검증 및 제출 중...</span>
                </>
              ) : (
                <span>수료증 제출하기</span>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
