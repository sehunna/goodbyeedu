'use client';

import React, { useState, useEffect } from 'react';
import {
  FileText,
  Download,
  Trash2,
  Edit2,
  PlusCircle,
  Search,
  ArrowLeft,
  Calendar,
  Users,
  CheckCircle2,
  AlertCircle,
  Clock,
  Building,
  Loader2,
  FileSpreadsheet,
  X
} from 'lucide-react';
import Link from 'next/link';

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
];

interface Submission {
  id: number;
  education_id: number;
  name: string;
  phone_suffix: string;
  department: string;
  selected_course?: string;
  original_filename: string;
  stored_filename: string;
  file_size: number;
  submitted_at: string;
  education_title: string;
  education_due_date: string;
}

interface EducationStat {
  education_id: number;
  title: string;
  dueDate: string;
  description?: string;
  courses?: string;
  active?: number;
  submission_count: number;
}

interface Employee {
  id: number;
  name: string;
  phone_suffix: string;
  department: string;
  rank?: string;
  email?: string;
}

export default function AdminDashboard() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [stats, setStats] = useState<EducationStat[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitLoading, setSubmitLoading] = useState<boolean>(false);
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // 필터 및 검색 상태
  const [selectedEdFilter, setSelectedEdFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // 새 교육 등록 상태
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [newTitle, setNewTitle] = useState<string>('');
  const [newDueDate, setNewDueDate] = useState<string>('');
  const [newDescription, setNewDescription] = useState<string>('');
  const [newCourses, setNewCourses] = useState<string[]>(['']);

  // 교육 수정 및 삭제 상태
  const [editingEd, setEditingEd] = useState<EducationStat | null>(null);
  const [editTitle, setEditTitle] = useState<string>('');
  const [editDueDate, setEditDueDate] = useState<string>('');
  const [editDescription, setEditDescription] = useState<string>('');
  const [editCourses, setEditCourses] = useState<string[]>([]);
  const [deletingEd, setDeletingEd] = useState<EducationStat | null>(null);

  // 부서 선택, 직원 목록 관리 및 선택된 교육 상태
  const [selectedDept, setSelectedDept] = useState<string>('정보통신과');
  const [showEmployeeModal, setShowEmployeeModal] = useState<boolean>(false);
  const [deptEmployees, setDeptEmployees] = useState<Employee[]>([]);
  const [loadingEmployees, setLoadingEmployees] = useState<boolean>(false);
  const [newEmpName, setNewEmpName] = useState<string>('');
  const [newEmpPhone, setNewEmpPhone] = useState<string>('');
  const [newEmpRank, setNewEmpRank] = useState<string>('');
  const [newEmpEmail, setNewEmpEmail] = useState<string>('');
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editEmpName, setEditEmpName] = useState<string>('');
  const [editEmpPhone, setEditEmpPhone] = useState<string>('');
  const [editEmpRank, setEditEmpRank] = useState<string>('');
  const [editEmpEmail, setEditEmpEmail] = useState<string>('');
  const [empSearchQuery, setEmpSearchQuery] = useState<string>('');
  const [currentEmpPage, setCurrentEmpPage] = useState<number>(1);

  const [selectedEdId, setSelectedEdId] = useState<number | null>(null);
  const [currentTab, setCurrentTab] = useState<'submitted' | 'unsubmitted'>('submitted');

  // 에러/성공 메시지
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // 데이터 조회
  const loadData = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/submissions');
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || []);
        setStats(data.stats || []);
      } else {
        const error = await res.json();
        showAlert('error', error.error || '데이터 조회에 실패했습니다.');
      }
    } catch (err) {
      console.error('Fetch error:', err);
      showAlert('error', '서버와의 통신에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // stats 로드 완료 시 첫 번째 교육 자동 선택
  useEffect(() => {
    if (stats.length > 0 && selectedEdId === null) {
      setSelectedEdId(stats[0].education_id);
    }
  }, [stats]);

  // 선택된 부서 변경 시 직원 목록 로드
  useEffect(() => {
    if (selectedDept) {
      loadEmployees(selectedDept);
      setEmpSearchQuery('');
      setCurrentEmpPage(1);
    }
  }, [selectedDept]);

  // 특정 부서의 직원 목록 로드
  const loadEmployees = async (dept: string) => {
    try {
      setLoadingEmployees(true);
      const res = await fetch(`/api/admin/employees?department=${encodeURIComponent(dept)}`);
      if (res.ok) {
        const data = await res.json();
        setDeptEmployees(data || []);
      }
    } catch (err) {
      console.error('Failed to load employees:', err);
    } finally {
      setLoadingEmployees(false);
    }
  };

  // 교육 활성/비활성 상태 변경 토글
  const handleToggleActive = async (item: EducationStat) => {
    try {
      const currentActive = item.active === undefined ? 1 : item.active;
      const newActive = currentActive ? 0 : 1;
      
      const res = await fetch('/api/educations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: item.education_id,
          title: item.title,
          dueDate: item.dueDate,
          description: item.description || '',
          courses: JSON.parse(item.courses || '[]'),
          active: newActive
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showAlert('success', `"${item.title}" 교육이 ${newActive ? '활성화' : '비활성화'} 되었습니다.`);
        await loadData();
      } else {
        showAlert('error', data.error || '상태 변경 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '활성화 상태 변경 중 통신 오류 발생');
    }
  };

  // 직원 추가 처리
  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmpName.trim()) {
      showAlert('error', '이름을 입력해주세요.');
      return;
    }
    const phoneVal = newEmpPhone.trim();
    if (phoneVal !== '' && !/^\d{4}$/.test(phoneVal)) {
      showAlert('error', '전화번호 뒷자리는 숫자 4자리여야 합니다.');
      return;
    }

    try {
      const res = await fetch('/api/admin/employees', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newEmpName.trim(),
          phoneSuffix: phoneVal || null,
          department: selectedDept,
          rank: newEmpRank.trim() || null,
          email: newEmpEmail.trim() || null
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showAlert('success', '직원이 등록되었습니다.');
        setNewEmpName('');
        setNewEmpPhone('');
        setNewEmpRank('');
        setNewEmpEmail('');
        await loadEmployees(selectedDept);
      } else {
        showAlert('error', data.error || '직원 추가 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '직원 추가 중 통신 오류 발생');
    }
  };

  // 직원 수정 처리
  const handleEditEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    if (!editEmpName.trim()) {
      showAlert('error', '이름을 입력해 주세요.');
      return;
    }
    const phoneVal = editEmpPhone.trim();
    if (phoneVal !== '' && !/^\d{4}$/.test(phoneVal)) {
      showAlert('error', '전화번호 뒷자리는 숫자 4자리여야 합니다.');
      return;
    }

    try {
      const res = await fetch('/api/admin/employees', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingEmp.id,
          name: editEmpName.trim(),
          phoneSuffix: phoneVal || null,
          department: selectedDept,
          rank: editEmpRank.trim() || null,
          email: editEmpEmail.trim() || null
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showAlert('success', '직원 정보가 수정되었습니다.');
        setEditingEmp(null);
        setEditEmpName('');
        setEditEmpPhone('');
        setEditEmpRank('');
        setEditEmpEmail('');
        await loadEmployees(selectedDept);
      } else {
        showAlert('error', data.error || '직원 수정 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '직원 수정 중 통신 오류 발생');
    }
  };

  // 직원 삭제 처리
  const handleDeleteEmployee = async (id: number, name: string) => {
    if (!confirm(`정말로 직원 [${name}]을 명단에서 삭제하시겠습니까?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/employees?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok) {
        showAlert('success', '직원이 삭제되었습니다.');
        await loadEmployees(selectedDept);
      } else {
        showAlert('error', data.error || '직원 삭제 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '직원 삭제 중 통신 오류 발생');
    }
  };

  const showAlert = (type: 'success' | 'error', message: string) => {
    setAlert({ type, message });
    setTimeout(() => {
      setAlert(null);
    }, 4000);
  };

  // 새 교육 일정 등록
  const handleAddEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newDueDate) {
      showAlert('error', '교육 제목과 마감기한은 필수로 기입해주셔야 합니다.');
      return;
    }

    setSubmitLoading(true);
    try {
      const res = await fetch('/api/educations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newTitle.trim(),
          dueDate: newDueDate,
          description: newDescription.trim(),
          courses: newCourses.filter(c => c.trim() !== '')
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showAlert('success', '새 교육 일정이 정상 등록되었습니다.');
        setNewTitle('');
        setNewDueDate('');
        setNewDescription('');
        setNewCourses(['']);
        setShowAddForm(false);
        await loadData();
      } else {
        showAlert('error', data.error || '교육 일정 등록 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '네트워크 통신 오류 발생');
    } finally {
      setSubmitLoading(false);
    }
  };

  // 개별 제출 내역 삭제
  const handleDeleteSubmission = async (id: number) => {
    if (!confirm('정말로 이 수료증 제출 건을 삭제하시겠습니까?\n파일과 데이터베이스 기록이 즉시 영구 삭제됩니다.')) {
      return;
    }

    setActionLoading(id);
    try {
      const res = await fetch(`/api/admin/submissions?id=${id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok) {
        showAlert('success', '제출 건이 성공적으로 삭제되었습니다.');
        await loadData();
      } else {
        showAlert('error', data.error || '삭제 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '삭제 처리 도중 통신 오류 발생');
    } finally {
      setActionLoading(null);
    }
  };

  // 수합 ZIP 파일 다운로드
  const handleDownloadZip = (educationId: number, title: string) => {
    // 브라우저 기본 다운로드 동작 트리거
    window.location.href = `/api/admin/download?educationId=${educationId}`;
    showAlert('success', `[${title}] 수합 다운로드를 준비 중입니다. 잠시 기다려주세요.`);
  };

  // 날짜 년도 4자리 제약 및 변경 처리기
  const handleDateChange = (value: string, setter: (val: string) => void) => {
    const parts = value.split('-');
    if (parts[0] && parts[0].length > 4) {
      parts[0] = parts[0].substring(0, 4);
      setter(parts.join('-'));
    } else {
      setter(value);
    }
  };

  // 교육 수정 모달 열기
  const handleOpenEditModal = (ed: EducationStat) => {
    setEditingEd(ed);
    setEditTitle(ed.title);
    setEditDueDate(ed.dueDate);
    setEditDescription(ed.description || '');
    try {
      setEditCourses(JSON.parse(ed.courses || '[]'));
    } catch (e) {
      setEditCourses([]);
    }
  };

  // 교육 일정 수정 제출
  const handleEditEducation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEd) return;

    if (!editTitle.trim() || !editDueDate) {
      showAlert('error', '교육 제목과 마감기한은 필수로 기입해주셔야 합니다.');
      return;
    }

    setSubmitLoading(true);
    try {
      const res = await fetch('/api/educations', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingEd.education_id,
          title: editTitle.trim(),
          dueDate: editDueDate,
          description: editDescription.trim(),
          courses: editCourses.filter(c => c.trim() !== '')
        }),
      });

      const data = await res.json();
      if (res.ok) {
        showAlert('success', '교육 일정이 성공적으로 수정되었습니다.');
        setEditingEd(null);
        await loadData();
      } else {
        showAlert('error', data.error || '교육 일정 수정 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '네트워크 통신 오류 발생');
    } finally {
      setSubmitLoading(false);
    }
  };

  // 교육 일정 삭제
  const handleDeleteEducation = async () => {
    if (!deletingEd) return;

    setSubmitLoading(true);
    try {
      const res = await fetch(`/api/educations?id=${deletingEd.education_id}`, {
        method: 'DELETE',
      });
      const data = await res.json();

      if (res.ok) {
        showAlert('success', '교육 일정 및 제출 내역이 완전히 삭제되었습니다.');
        setDeletingEd(null);
        await loadData();
      } else {
        showAlert('error', data.error || '교육 일정 삭제 실패');
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '네트워크 통신 오류 발생');
    } finally {
      setSubmitLoading(false);
    }
  };

  // 선택된 교육 정보 및 마감 기한 등 계산
  const selectedEd = stats.find(s => s.education_id === selectedEdId);
  const currentEdTitle = selectedEd ? selectedEd.title : '';

  // 제출 완료 목록 계산 (선택된 교육 & 선택된 부서 & 검색어)
  const filteredSubmitted = submissions.filter((sub) => {
    if (selectedEdId !== null && sub.education_id !== selectedEdId) return false;
    if (sub.department !== selectedDept) return false;
    
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      sub.name.toLowerCase().includes(query) ||
      sub.phone_suffix.includes(query) ||
      sub.original_filename.toLowerCase().includes(query)
    );
  });

  // 미제출 목록 계산 (선택된 부서의 직원 DB 명단 중 미제출자 & 검색어)
  const unsubmittedList = deptEmployees.filter((emp) => {
    if (selectedEdId === null) return false;
    // 해당 교육에 해당 전화번호 뒷자리로 제출한 내역이 있는지 확인
    const hasSubmitted = submissions.some(
      (sub) => sub.education_id === selectedEdId && sub.phone_suffix === emp.phone_suffix
    );
    return !hasSubmitted;
  });

  const filteredUnsubmitted = unsubmittedList.filter((emp) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      emp.name.toLowerCase().includes(query) ||
      emp.phone_suffix.includes(query)
    );
  });

  // 부서 임직원 검색 결과 및 페이징 계산
  const filteredDeptEmployees = deptEmployees.filter((emp) => {
    const query = empSearchQuery.toLowerCase().trim();
    if (!query) return true;
    return (
      emp.name.toLowerCase().includes(query) ||
      emp.phone_suffix.includes(query)
    );
  });

  const EMP_ITEMS_PER_PAGE = 7;
  const totalEmpPages = Math.ceil(filteredDeptEmployees.length / EMP_ITEMS_PER_PAGE);
  const activeEmpPage = Math.min(Math.max(1, currentEmpPage), totalEmpPages || 1);
  const displayedDeptEmployees = filteredDeptEmployees.slice(
    (activeEmpPage - 1) * EMP_ITEMS_PER_PAGE,
    activeEmpPage * EMP_ITEMS_PER_PAGE
  );

  return (
    <div className="flex-1 flex flex-col py-8 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full space-y-6">
      
      {/* 상단 네비게이션 & 제목 */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-4 border-b border-slate-200/50 dark:border-slate-800/50">
        <div>
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-brand-primary font-bold hover:underline mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> 직원 제출 페이지로 가기
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
              <span>서무 담당자 관리자 대시보드</span>
              <span className="px-2 py-0.5 bg-brand-primary/10 text-brand-primary text-xs font-semibold rounded-full">
                행정망 모드
              </span>
            </h1>
            
            {/* 부서 선택기 */}
            <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 rounded-xl">
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">부서:</span>
              <select
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                className="bg-transparent border-0 py-0 pl-1 pr-7 text-xs font-bold focus:ring-0 text-slate-800 dark:text-slate-200 cursor-pointer"
              >
                {DEPARTMENTS.filter(d => d !== '동주민센터 (직접입력)').map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
            
            {/* 직원 목록 관리 버튼 */}
            <button
              onClick={() => {
                setShowEmployeeModal(true);
                setEmpSearchQuery('');
                setCurrentEmpPage(1);
              }}
              className="text-xs bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold py-1.5 px-3 rounded-xl transition-all cursor-pointer flex items-center gap-1"
            >
              <Users className="w-3.5 h-3.5" />
              <span>직원 목록 관리</span>
            </button>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 bg-brand-primary hover:bg-brand-primary-dark text-white text-sm font-bold py-2.5 px-4 rounded-xl cursor-pointer shadow-md shadow-brand-primary/10 transition-all hover:scale-[1.01]"
        >
          <PlusCircle className="w-4 h-4" />
          <span>새 교육 일정 추가</span>
        </button>
      </div>

      {/* 성공/에러 알림 */}
      {alert && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 animate-slideDown ${
          alert.type === 'success'
            ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300'
            : 'bg-rose-50 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/50 text-rose-800 dark:text-rose-300'
        }`}>
          {alert.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
          )}
          <span className="text-sm font-medium">{alert.message}</span>
        </div>
      )}

      {/* 새 교육 추가 슬라이드 폼 */}
      {showAddForm && (
        <div className="glass-card rounded-2xl p-6 border-l-4 border-l-brand-primary animate-fadeIn">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-brand-primary" />
              <span>새 필수교육 일정 등록</span>
            </h3>
            <button
              onClick={() => setShowAddForm(false)}
              className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <form onSubmit={handleAddEducation} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">교육명</label>
              <input
                type="text"
                placeholder="예: 2026년 청렴교육 및 공직기강 예방교육"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                required
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">마감 기한</label>
              <input
                type="date"
                value={newDueDate}
                onChange={(e) => handleDateChange(e.target.value, setNewDueDate)}
                required
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">상세 안내 설명 (선택)</label>
              <textarea
                placeholder="직원들에게 안내할 자세한 교육 이수 방법, 메일 기재 안내 사항 등을 입력하세요."
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                rows={2}
                className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
              />
            </div>
            
            {/* 세부 과정명 동적 리스트 입력기 */}
            <div className="md:col-span-3 border-t border-slate-200/30 dark:border-slate-800/30 pt-4 mt-2">
              <div className="flex justify-between items-center mb-3">
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">
                  선택 가능한 세부 과정명 목록 (택 1 수료용, 비워두면 단일 과정으로 제출됨)
                </label>
                <button
                  type="button"
                  onClick={() => setNewCourses([...newCourses, ''])}
                  className="text-xs bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold py-1 px-3 rounded-lg transition-colors cursor-pointer"
                >
                  + 과정 추가
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {newCourses.map((course, idx) => (
                  <div key={idx} className="flex gap-2 items-center">
                    <input
                      type="text"
                      placeholder={`과정명 ${idx + 1} (예: 사이버 교육 코스 A)`}
                      value={course}
                      onChange={(e) => {
                        const updated = [...newCourses];
                        updated[idx] = e.target.value;
                        setNewCourses(updated);
                      }}
                      className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                    />
                    {newCourses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          const updated = newCourses.filter((_, i) => i !== idx);
                          setNewCourses(updated);
                        }}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="md:col-span-3 flex justify-end">
              <button
                type="submit"
                disabled={submitLoading}
                className="bg-brand-primary text-white text-sm font-bold py-2 px-5 rounded-xl cursor-pointer hover:bg-brand-primary-dark transition-colors flex items-center gap-1.5"
              >
                {submitLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>교육 일정 추가완료</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 2단 그리드: 통계 및 교육별 다운로드 카드 */}
      <div>
        <h2 className="text-sm font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-3">
          교육별 수합 현황 및 다운로드
        </h2>
        {stats.length === 0 ? (
          <div className="glass-card rounded-2xl p-6 text-center text-slate-500 dark:text-slate-400 text-sm">
            등록된 교육 일정이 존재하지 않습니다. 우측 상단의 추가 버튼을 이용해 첫 교육 일정을 등록하세요!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {stats.map((item) => {
              const isSelected = selectedEdId === item.education_id;
              const isInactive = item.active === 0;
              return (
                <div
                  key={item.education_id}
                  onClick={() => setSelectedEdId(item.education_id)}
                  className={`glass-card rounded-2xl p-5 flex flex-col justify-between transition-all cursor-pointer relative border-2 ${
                    isSelected
                      ? 'border-brand-primary bg-brand-primary/5 dark:bg-brand-primary/10 shadow-lg shadow-brand-primary/5 scale-[1.01]'
                      : 'border-slate-200/50 dark:border-slate-800/50 hover:border-brand-primary/30'
                  } ${
                    isInactive
                      ? 'opacity-65 saturate-50 border-dashed bg-slate-100/50 dark:bg-slate-900/50'
                      : ''
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-brand-primary/10 text-brand-primary text-[10px] font-bold rounded-lg uppercase">
                          ID: {item.education_id}
                        </span>
                        <div className="flex items-center gap-0.5">
                          <button
                            onClick={(e) => { e.stopPropagation(); handleOpenEditModal(item); }}
                            className="p-1 text-slate-400 hover:text-brand-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                            title="교육 일정 수정"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeletingEd(item); }}
                            className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer"
                            title="교육 일정 삭제"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleToggleActive(item); }}
                            className={`p-1 rounded-lg transition-colors cursor-pointer text-[9px] font-bold px-1.5 ml-1 ${
                              isInactive 
                                ? 'bg-slate-200 hover:bg-slate-350 text-slate-600 dark:bg-slate-850 dark:hover:bg-slate-750' 
                                : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 text-emerald-600'
                            }`}
                            title={isInactive ? '교육 활성화 토글' : '교육 비활성화 토글'}
                          >
                            {isInactive ? '비활성' : '활성'}
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {isSelected && (
                          <span className="px-1.5 py-0.5 bg-brand-primary text-white text-[9px] font-bold rounded-lg uppercase animate-pulse">
                            선택됨
                          </span>
                        )}
                        <span className="text-xs text-rose-500 font-bold flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" /> 기한: {item.dueDate}
                        </span>
                      </div>
                    </div>
                    <h3 className="mt-3 font-bold text-slate-800 dark:text-slate-100 text-base line-clamp-1">
                      {item.title}
                    </h3>
                    
                    <div className="mt-4 grid grid-cols-2 gap-2 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-200/30 dark:border-slate-800/30">
                      <div className="text-center border-r border-slate-200/50 dark:border-slate-800/50">
                        <span className="block text-[10px] font-bold text-slate-400">제출 직원 수</span>
                        <span className="text-xl font-black text-brand-primary">{item.submission_count}명</span>
                      </div>
                      <div className="text-center flex flex-col justify-center items-center">
                        <span className="block text-[10px] font-bold text-slate-400">상태</span>
                        <span className="text-xs font-bold text-slate-500 mt-1">
                          {item.submission_count > 0 ? '수합 진행 중' : '수합 대기'}
                        </span>
                      </div>
                    </div>
                  </div>
  
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/50">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDownloadZip(item.education_id, item.title); }}
                      className="w-full flex items-center justify-center gap-1.5 bg-brand-primary/10 hover:bg-brand-primary text-brand-primary hover:text-white font-bold text-xs py-2.5 px-4 rounded-xl cursor-pointer transition-all active:scale-[0.98]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>엑셀 + 수료증(ZIP) 일괄 다운로드</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 하단: 제출 내역 데이터 테이블 */}
      <div className="glass-card rounded-2xl overflow-hidden flex flex-col">
        {/* 테이블 컨트롤 (검색, 필터링) */}
        <div className="p-5 border-b border-slate-200/50 dark:border-slate-800/50 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col md:flex-row justify-between items-stretch md:items-center gap-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-brand-primary" />
            <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm">
              {currentEdTitle ? `"${currentEdTitle}" 수합 상세 내역 (${selectedDept})` : '선택된 교육 일정이 없습니다.'}
            </h3>
          </div>

          {selectedEdId !== null && (
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
              {/* 제출/미제출 탭 선택 */}
              <div className="flex bg-slate-100 dark:bg-slate-900 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setCurrentTab('submitted')}
                  className={`text-xs font-bold py-1.5 px-3 rounded-lg transition-all cursor-pointer ${
                    currentTab === 'submitted'
                      ? 'bg-white dark:bg-slate-800 text-brand-primary shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-350'
                  }`}
                >
                  제출 완료 ({filteredSubmitted.length}건)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentTab('unsubmitted')}
                  className={`text-xs font-bold py-1.5 px-3 rounded-lg transition-all cursor-pointer ${
                    currentTab === 'unsubmitted'
                      ? 'bg-white dark:bg-slate-800 text-brand-primary shadow-sm'
                      : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-350'
                  }`}
                >
                  미제출 ({filteredUnsubmitted.length}명)
                </button>
              </div>

              {/* 통합 검색바 */}
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Search className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  placeholder="이름 / 전화번호 검색"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-xs py-2 px-3 focus:ring-1 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all w-full sm:w-48"
                />
              </div>
            </div>
          )}
        </div>

        {/* 테이블 본체 */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-brand-primary" />
              <p className="mt-2 text-xs text-slate-400">수합 명단 로딩 중...</p>
            </div>
          ) : selectedEdId === null ? (
            <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-xs">
              상단의 교육 일정 카드를 클릭해 주세요.
            </div>
          ) : currentTab === 'submitted' ? (
            filteredSubmitted.length === 0 ? (
              <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-xs">
                제출 완료한 직원이 없습니다.
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-900/50 text-slate-400 font-bold border-b border-slate-200/30 dark:border-slate-800/30">
                    <th className="py-3.5 px-5">소속 부서</th>
                    <th className="py-3.5 px-4">전화번호 (뒤 4자리)</th>
                    <th className="py-3.5 px-4">이름</th>
                    <th className="py-3.5 px-4">수료 과정명</th>
                    <th className="py-3.5 px-4">수료증 파일</th>
                    <th className="py-3.5 px-4">제출 시간</th>
                    <th className="py-3.5 px-5 text-right">관리</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                  {filteredSubmitted.map((sub) => (
                    <tr key={sub.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/20 text-slate-700 dark:text-slate-300">
                      <td className="py-3 px-5">
                        <span className="inline-flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-slate-400" />
                          {sub.department}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium">{sub.phone_suffix}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-150">{sub.name}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-medium">{sub.selected_course || '-'}</td>
                      <td className="py-3 px-4 max-w-[200px] truncate" title={sub.original_filename}>
                        <span className="inline-flex items-center gap-1 text-slate-500 hover:text-brand-primary cursor-default">
                          <FileText className="w-3 h-3 text-slate-400" />
                          {sub.original_filename}
                        </span>
                        <span className="text-[10px] text-slate-400 ml-1.5">
                          ({(sub.file_size / 1024).toFixed(0)} KB)
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {sub.submitted_at}
                        </span>
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          onClick={() => handleDeleteSubmission(sub.id)}
                          disabled={actionLoading === sub.id}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors inline-flex items-center justify-center cursor-pointer"
                          title="제출 내역 삭제"
                        >
                          {actionLoading === sub.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          ) : (
            filteredUnsubmitted.length === 0 ? (
              <div className="text-center py-16 text-slate-400 dark:text-slate-500 text-xs">
                미제출 직원이 없습니다. (100% 제출 완료)
              </div>
            ) : (
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50/80 dark:bg-slate-900/50 text-slate-400 font-bold border-b border-slate-200/30 dark:border-slate-800/30">
                    <th className="py-3.5 px-5">소속 부서</th>
                    <th className="py-3.5 px-4">전화번호 (뒤 4자리)</th>
                    <th className="py-3.5 px-4">이름</th>
                    <th className="py-3.5 px-5 text-right">상태</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/40">
                  {filteredUnsubmitted.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/30 dark:hover:bg-slate-900/20 text-slate-700 dark:text-slate-300">
                      <td className="py-3 px-5">
                        <span className="inline-flex items-center gap-1">
                          <Building className="w-3.5 h-3.5 text-slate-400" />
                          {emp.department}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium">{emp.phone_suffix}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-150">{emp.name}</td>
                      <td className="py-3 px-5 text-right">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/20 text-rose-600 dark:text-rose-400 animate-pulse">
                          미제출
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>

      {/* 교육 정보 수정 모달 */}
      {editingEd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-2xl rounded-2xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-950">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="w-5 h-5 text-brand-primary" />
                <span>필수교육 일정 수정 (ID: {editingEd.education_id})</span>
              </h3>
              <button
                onClick={() => setEditingEd(null)}
                className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleEditEducation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">교육명</label>
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    required
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">마감 기한</label>
                  <input
                    type="date"
                    value={editDueDate}
                    onChange={(e) => handleDateChange(e.target.value, setEditDueDate)}
                    required
                    className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1">상세 안내 설명 (선택)</label>
                <textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2.5 px-4 text-sm focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                />
              </div>

              <div className="border-t border-slate-200/30 dark:border-slate-800/30 pt-4">
                <div className="flex justify-between items-center mb-3">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400">
                    선택 가능한 세부 과정명 목록
                  </label>
                  <button
                    type="button"
                    onClick={() => setEditCourses([...editCourses, ''])}
                    className="text-xs bg-brand-primary/10 hover:bg-brand-primary/20 text-brand-primary font-bold py-1 px-3 rounded-lg transition-colors cursor-pointer"
                  >
                    + 과정 추가
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[160px] overflow-y-auto p-1">
                  {editCourses.map((course, idx) => (
                    <div key={idx} className="flex gap-2 items-center">
                      <input
                        type="text"
                        placeholder={`과정명 ${idx + 1}`}
                        value={course}
                        onChange={(e) => {
                          const updated = [...editCourses];
                          updated[idx] = e.target.value;
                          setEditCourses(updated);
                        }}
                        className="flex-1 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs focus:ring-2 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                      />
                      {editCourses.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = editCourses.filter((_, i) => i !== idx);
                            setEditCourses(updated);
                          }}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200/30 dark:border-slate-800/30">
                <button
                  type="button"
                  onClick={() => setEditingEd(null)}
                  className="bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 text-slate-700 dark:text-slate-350 text-sm font-bold py-2.5 px-5 rounded-xl cursor-pointer transition-colors"
                >
                  취소
                </button>
                <button
                  type="submit"
                  disabled={submitLoading}
                  className="bg-brand-primary hover:bg-brand-primary-dark text-white text-sm font-bold py-2.5 px-5 rounded-xl cursor-pointer transition-colors flex items-center gap-1.5"
                >
                  {submitLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>수정완료</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 교육 삭제 확인 경고 모달 */}
      {deletingEd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-md rounded-2xl p-6 shadow-2xl relative border border-rose-200/50 dark:border-rose-900/30 bg-white dark:bg-slate-950 text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-rose-100 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 mb-4">
              <AlertCircle className="h-6 w-6" />
            </div>
            
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">
              정말로 교육 일정을 삭제하시겠습니까?
            </h3>
            
            <div className="text-sm text-slate-500 dark:text-slate-400 space-y-3 mb-6 font-medium">
              <p className="font-semibold text-rose-600 dark:text-rose-400">
                [경고] 교육 일정을 삭제하면 등록된 모든 제출자 정보 및 디스크 상에 저장된 실제 수료증 파일들이 영구히 복구 불가능하게 삭제됩니다.
              </p>
              <div className="p-3 bg-slate-50 dark:bg-slate-900/50 rounded-xl text-left border border-slate-200/30 dark:border-slate-800/30">
                <p className="text-[10px] font-bold text-slate-400 uppercase">삭제 대상 교육 정보</p>
                <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{deletingEd.title}</p>
                <p className="text-xs text-rose-500 font-bold mt-1">마감 기한: {deletingEd.dueDate}</p>
                <p className="text-xs text-brand-primary font-bold mt-0.5">연관 제출자 수: {deletingEd.submission_count}명</p>
              </div>
            </div>

            <div className="flex gap-3 justify-center">
              <button
                type="button"
                onClick={() => setDeletingEd(null)}
                className="flex-1 bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 text-slate-700 dark:text-slate-350 text-sm font-bold py-2.5 px-4 rounded-xl cursor-pointer transition-colors"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleDeleteEducation}
                disabled={submitLoading}
                className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold py-2.5 px-4 rounded-xl cursor-pointer transition-colors flex items-center justify-center gap-1.5"
              >
                {submitLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>확인 후 삭제</span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 부서 직원 목록 관리 모달 */}
      {showEmployeeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fadeIn">
          <div className="glass-card w-full max-w-3xl rounded-2xl p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto border border-slate-200/50 dark:border-slate-800/50 bg-white dark:bg-slate-950">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-brand-primary" />
                <span>부서 직원 명단 관리 ({selectedDept})</span>
              </h3>
              <button
                onClick={() => {
                  setShowEmployeeModal(false);
                  setEditingEmp(null);
                  setNewEmpName('');
                  setNewEmpPhone('');
                  setNewEmpRank('');
                  setNewEmpEmail('');
                }}
                className="p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
               {/* ① 왼쪽: 직원 등록 / 수정 폼 */}
              <div className="md:col-span-2 bg-slate-50 dark:bg-slate-900/40 p-4 rounded-2xl border border-slate-200/30 dark:border-slate-800/30 h-fit">
                <h4 className="text-xs font-bold text-slate-400 uppercase mb-3">
                  {editingEmp ? '직원 정보 수정' : '신규 직원 등록'}
                </h4>
                
                {editingEmp ? (
                  <form onSubmit={handleEditEmployee} className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">성명</label>
                      <input
                        type="text"
                        value={editEmpName}
                        onChange={(e) => setEditEmpName(e.target.value)}
                        required
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">직급 (선택)</label>
                      <input
                        type="text"
                        placeholder="예: 주무관, 팀장"
                        value={editEmpRank}
                        onChange={(e) => setEditEmpRank(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">전화번호 뒷자리 (4자리, 선택)</label>
                      <input
                        type="text"
                        maxLength={4}
                        placeholder="예: 1234"
                        value={editEmpPhone}
                        onChange={(e) => setEditEmpPhone(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">이메일 (선택)</label>
                      <input
                        type="email"
                        placeholder="예: gildong@sd.go.kr"
                        value={editEmpEmail}
                        onChange={(e) => setEditEmpEmail(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEmp(null);
                          setEditEmpName('');
                          setEditEmpPhone('');
                          setEditEmpRank('');
                          setEditEmpEmail('');
                        }}
                        className="flex-1 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 py-2 rounded-xl text-xs font-bold cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        type="submit"
                        className="flex-1 bg-brand-primary text-white py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-brand-primary-dark"
                      >
                        수정완료
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleAddEmployee} className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">성명</label>
                      <input
                        type="text"
                        placeholder="이름 입력"
                        value={newEmpName}
                        onChange={(e) => setNewEmpName(e.target.value)}
                        required
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">직급 (선택)</label>
                      <input
                        type="text"
                        placeholder="예: 주무관, 팀장"
                        value={newEmpRank}
                        onChange={(e) => setNewEmpRank(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">전화번호 뒷자리 (4자리, 선택)</label>
                      <input
                        type="text"
                        placeholder="예: 1234"
                        maxLength={4}
                        value={newEmpPhone}
                        onChange={(e) => setNewEmpPhone(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">이메일 (선택)</label>
                      <input
                        type="email"
                        placeholder="예: gildong@sd.go.kr"
                        value={newEmpEmail}
                        onChange={(e) => setNewEmpEmail(e.target.value)}
                        className="w-full rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 py-2 px-3 text-xs text-slate-800 dark:text-slate-200"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-brand-primary text-white py-2 rounded-xl text-xs font-bold cursor-pointer hover:bg-brand-primary-dark mt-2"
                    >
                      직원 등록
                    </button>
                  </form>
                )}
              </div>

              {/* 오른쪽: 직원 목록 */}
              <div className="md:col-span-3 flex flex-col min-h-[300px]">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase">
                    등록된 직원 목록 ({filteredDeptEmployees.length} / {deptEmployees.length}명)
                  </h4>
                  {/* 검색창 */}
                  <div className="relative w-full sm:w-48">
                    <div className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none text-slate-400">
                      <Search className="w-3 h-3" />
                    </div>
                    <input
                      type="text"
                      placeholder="이름 / 전화번호 검색"
                      value={empSearchQuery}
                      onChange={(e) => {
                        setEmpSearchQuery(e.target.value);
                        setCurrentEmpPage(1);
                      }}
                      className="pl-7 w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-[11px] py-1 px-2 focus:ring-1 focus:ring-brand-primary text-slate-800 dark:text-slate-200 transition-all"
                    />
                  </div>
                </div>

                {loadingEmployees ? (
                  <div className="flex-1 flex flex-col items-center justify-center py-10">
                    <Loader2 className="w-6 h-6 animate-spin text-brand-primary" />
                    <p className="text-[10px] text-slate-400 mt-1.5">직원 정보를 불러오는 중...</p>
                  </div>
                ) : filteredDeptEmployees.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-slate-400 text-xs text-center py-10 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    검색 결과 또는 등록된 직원이 없습니다.
                  </div>
                ) : (
                  <>
                    <div className="border border-slate-200/50 dark:border-slate-800/50 rounded-xl overflow-hidden bg-white dark:bg-slate-950/40">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-900 text-slate-400 font-bold border-b border-slate-200/30 dark:border-slate-800/30">
                            <th className="py-2.5 px-3">이름</th>
                            <th className="py-2.5 px-3">직급</th>
                            <th className="py-2.5 px-3">전화번호 뒷자리</th>
                            <th className="py-2.5 px-3">이메일</th>
                            <th className="py-2.5 px-3 text-right">관리</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/30 text-slate-700 dark:text-slate-350">
                          {displayedDeptEmployees.map((emp) => (
                            <tr key={emp.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/10">
                              <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-150">{emp.name}</td>
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400">{emp.rank || '-'}</td>
                              <td className="py-2.5 px-3 font-mono">{emp.phone_suffix || '-'}</td>
                              <td className="py-2.5 px-3 text-slate-600 dark:text-slate-400 max-w-[120px] truncate" title={emp.email}>{emp.email || '-'}</td>
                              <td className="py-2.5 px-3 text-right flex gap-1 justify-end">
                                <button
                                  onClick={() => {
                                    setEditingEmp(emp);
                                    setEditEmpName(emp.name);
                                    setEditEmpPhone(emp.phone_suffix || '');
                                    setEditEmpRank(emp.rank || '');
                                    setEditEmpEmail(emp.email || '');
                                  }}
                                  className="p-1 text-slate-400 hover:text-brand-primary hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                                  title="수정"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteEmployee(emp.id, emp.name)}
                                  className="p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-lg transition-colors cursor-pointer"
                                  title="삭제"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* 페이징 컨트롤 */}
                    {totalEmpPages > 1 && (
                      <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/30">
                        <button
                          type="button"
                          disabled={activeEmpPage === 1}
                          onClick={() => setCurrentEmpPage(activeEmpPage - 1)}
                          className="text-[10px] font-bold text-slate-500 hover:text-brand-primary disabled:text-slate-300 disabled:hover:text-slate-300 px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer transition-colors"
                        >
                          이전
                        </button>
                        <span className="text-[10px] font-bold text-slate-500">
                          {activeEmpPage} / {totalEmpPages} 페이지
                        </span>
                        <button
                          type="button"
                          disabled={activeEmpPage === totalEmpPages}
                          onClick={() => setCurrentEmpPage(activeEmpPage + 1)}
                          className="text-[10px] font-bold text-slate-500 hover:text-brand-primary disabled:text-slate-300 disabled:hover:text-slate-300 px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer transition-colors"
                        >
                          다음
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      
    </div>
  );
}
