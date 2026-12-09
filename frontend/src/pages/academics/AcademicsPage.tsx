import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiArrowLeft,
  FiBookOpen,
  FiEye,
  FiPlus,
  FiSearch,
  FiTrash2,
} from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/connection/store';
import {
  createAcademicYearThunk,
  createClassThunk,
  createSectionThunk,
  createSubjectThunk,
  deleteClassThunk,
  deleteSubjectThunk,
  fetchAcademicYearsThunk,
  fetchClassesThunk,
  fetchSubjectsThunk,
  setCurrentAcademicYearThunk,
} from '@/connection/thunks/academicThunks';
import { fetchStudentsThunk } from '@/connection/thunks/studentThunks';
import { addToast } from '@/connection/slices/toastSlice';
import type { ClassItem, Student } from '@/types';
import { Avatar, Badge, Button, Input, Modal, Select, Tabs } from '@/components/ui';
import { FormField } from '@/components/form';
import { DataTable, type ColumnDef } from '@/components/table';
import { PageHeader } from '@/components/layout';
import { formatDate } from '@/utils/formatters';

function getClassWing(name: string): string {
  const lower = name.toLowerCase();
  if (['nursery', 'lkg', 'ukg'].includes(lower)) return 'Pre-Primary';
  const match = lower.match(/\d+/);
  const num = match ? Number(match[0]) : 0;
  if (num >= 1 && num <= 5) return 'Primary';
  if (num >= 6 && num <= 8) return 'Middle';
  return 'Secondary';
}

export function AcademicsPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { years, classes, subjects } = useAppSelector((s) => s.academic);
  const { items: classStudents, loading: studentsLoading } = useAppSelector(
    (s) => s.student
  );

  const [tab, setTab] = useState('classes');
  const [searchText, setSearchText] = useState('');
  const [wingFilter, setWingFilter] = useState('ALL');
  const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
  const [sectionFilter, setSectionFilter] = useState('');
  const [studentSearch, setStudentSearch] = useState('');

  const [classModal, setClassModal] = useState(false);
  const [className, setClassName] = useState('');
  const [classOrder, setClassOrder] = useState('1');
  const [sectionsText, setSectionsText] = useState('A, B');

  const [sectionClassId, setSectionClassId] = useState<string | null>(null);
  const [sectionName, setSectionName] = useState('');

  const [subjectModal, setSubjectModal] = useState(false);
  const [subjectName, setSubjectName] = useState('');
  const [subjectCode, setSubjectCode] = useState('');

  const [yearModal, setYearModal] = useState(false);
  const [yearName, setYearName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    dispatch(fetchClassesThunk());
    dispatch(fetchSubjectsThunk());
    dispatch(fetchAcademicYearsThunk());
  }, [dispatch]);

  const openClassRoster = (cls: ClassItem) => {
    setSelectedClass(cls);
    setSectionFilter('');
    setStudentSearch('');
    dispatch(fetchStudentsThunk({ classId: cls.id, limit: 100 }));
  };

  const handleAddClass = async () => {
    const res = await dispatch(
      createClassThunk({
        name: className,
        displayOrder: Number(classOrder) || 0,
        sections: sectionsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      })
    );
    if (createClassThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Class created' }));
      setClassModal(false);
      setClassName('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleDeleteClass = async (id: string) => {
    const res = await dispatch(deleteClassThunk(id));
    if (deleteClassThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Class deleted' }));
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Cannot delete' }));
    }
  };

  const handleAddSection = async () => {
    if (!sectionClassId || !sectionName.trim()) return;
    const res = await dispatch(
      createSectionThunk({ classId: sectionClassId, name: sectionName.trim() })
    );
    if (createSectionThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Section added' }));
      setSectionClassId(null);
      setSectionName('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleAddSubject = async () => {
    const res = await dispatch(
      createSubjectThunk({ name: subjectName, code: subjectCode })
    );
    if (createSubjectThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Subject created' }));
      setSubjectModal(false);
      setSubjectName('');
      setSubjectCode('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const handleDeleteSubject = async (id: string) => {
    const res = await dispatch(deleteSubjectThunk(id));
    if (deleteSubjectThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Subject deleted' }));
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Cannot delete' }));
    }
  };

  const handleAddYear = async () => {
    const res = await dispatch(
      createAcademicYearThunk({
        name: yearName,
        startDate,
        endDate,
        isCurrent: years.length === 0,
      })
    );
    if (createAcademicYearThunk.fulfilled.match(res)) {
      dispatch(addToast({ variant: 'success', message: 'Academic year created' }));
      setYearModal(false);
      setYearName('');
    } else {
      dispatch(addToast({ variant: 'error', message: res.payload || 'Failed' }));
    }
  };

  const visibleClasses = classes.filter((cls) => {
    const q = searchText.trim().toLowerCase();
    if (q && !cls.name.toLowerCase().includes(q)) return false;
    if (wingFilter !== 'ALL' && getClassWing(cls.name) !== wingFilter) return false;
    return true;
  });

  const maxClassStrength = Math.max(
    1,
    ...classes.map((c) => c._count?.students ?? 0)
  );

  const filteredRosterStudents = classStudents.filter((st) => {
    if (selectedClass && st.classId !== selectedClass.id) return false;
    if (sectionFilter && st.sectionId !== sectionFilter) return false;
    const q = studentSearch.trim().toLowerCase();
    if (
      q &&
      !st.name.toLowerCase().includes(q) &&
      !st.admissionNo.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const studentColumns: ColumnDef<Student>[] = [
    {
      key: 'student',
      header: 'Student',
      sortable: true,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-3">
          <Avatar src={r.photoUrl} name={r.name} size="sm" />
          <div>
            <p className="font-medium text-[var(--ink)]">{r.name}</p>
            <p className="text-xs text-[var(--muted)]">{r.admissionNo}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'section',
      header: 'Section',
      render: (r) => <Badge variant="primary">Sec {r.section?.name}</Badge>,
    },
    {
      key: 'rollNumber',
      header: 'Roll No',
      render: (r) => r.rollNumber || '—',
    },
    {
      key: 'fatherName',
      header: "Father's Name",
      render: (r) => r.fatherName,
    },
    {
      key: 'phone',
      header: 'Guardian Phone',
      render: (r) => r.guardianPhone,
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <Badge variant={r.status === 'ACTIVE' ? 'success' : 'neutral'}>
          {r.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Profile',
      render: (r) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/students/${r.id}`);
          }}
          aria-label="View student"
        >
          <FiEye className="h-4 w-4" />
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Academics Setup"
        subtitle="Nursery to Class 10 manila class folders, sections, subjects, and academic sessions"
      />

      <Tabs
        activeKey={tab}
        onChange={(k) => {
          setTab(k);
          setSelectedClass(null);
        }}
        items={[
          { key: 'classes', label: 'Classes & Sections', badge: classes.length },
          { key: 'subjects', label: 'Subjects', badge: subjects.length },
          { key: 'years', label: 'Academic Years', badge: years.length },
        ]}
      />

      {tab === 'classes' && !selectedClass && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-full sm:w-64">
              <Input
                leftIcon={<FiSearch className="h-4 w-4" />}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Search class..."
              />
            </div>
            <div className="w-44">
              <Select
                value={wingFilter}
                onChange={(e) => setWingFilter(e.target.value)}
                options={[
                  { value: 'ALL', label: 'All Wings' },
                  { value: 'Pre-Primary', label: 'Pre-Primary' },
                  { value: 'Primary', label: 'Primary (1–5)' },
                  { value: 'Middle', label: 'Middle (6–8)' },
                  { value: 'Secondary', label: 'Secondary (9–10)' },
                ]}
              />
            </div>
            <span className="text-xs font-semibold text-[var(--desk-muted)] [text-shadow:var(--desk-emboss)]">
              {visibleClasses.length} class folders · Click any folder to view students
            </span>
            <div className="ml-auto">
              <Button leftIcon={<FiPlus />} onClick={() => setClassModal(true)}>
                Add Class
              </Button>
            </div>
          </div>

          <div className="co-grid">
            {visibleClasses.map((cls, idx) => {
              const count = cls._count?.students ?? 0;
              const pct = Math.max(12, Math.round((count / maxClassStrength) * 100));
              const wing = getClassWing(cls.name);

              return (
                <article
                  key={cls.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openClassRoster(cls)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openClassRoster(cls);
                    }
                  }}
                  className="co-folder"
                  style={{ animationDelay: `${idx * 25}ms` }}
                  aria-label={`Open ${cls.name} students`}
                >
                  <div className="co-tab">
                    <span className="co-tab-label">{wing}</span>
                  </div>
                  <div className="co-sheet" aria-hidden="true" />
                  <div className="co-body">
                    <header className="flex items-center gap-3 min-w-0">
                      <div className="sk-card-ic !h-10 !w-10 !rounded-xl shrink-0">
                        <FiBookOpen className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <b className="block truncate font-heading text-base font-semibold text-[var(--ink)]">
                          {cls.name}
                        </b>
                        <small className="block truncate text-xs text-[var(--muted)]">
                          {cls.sections.length} section(s) ·{' '}
                          {cls.sections.map((s) => s.name).join(', ')}
                        </small>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClass(cls.id);
                        }}
                        className="rounded-full p-1.5 text-[var(--muted)] hover:bg-[var(--red-bg)] hover:text-[var(--red)] cursor-pointer"
                        aria-label={`Delete ${cls.name}`}
                      >
                        <FiTrash2 className="h-4 w-4" />
                      </button>
                    </header>

                    <div className="grid grid-cols-[auto_minmax(0,1fr)_28px] items-center gap-2.5">
                      <span className="label-cap">Strength</span>
                      <div className="meter h-2">
                        <i style={{ width: `${pct}%` }} />
                      </div>
                      <b className="text-right text-xs font-bold text-[var(--green)] tabular-nums">
                        {count}
                      </b>
                    </div>

                    <dl className="co-figs">
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Students
                        </dt>
                        <dd className="font-heading text-lg font-bold text-[var(--ink)]">
                          {count}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                          Sections
                        </dt>
                        <dd className="font-heading text-lg font-bold text-[var(--ink)]">
                          {cls.sections.length}
                        </dd>
                      </div>
                    </dl>

                    <footer className="flex items-center justify-between gap-2 min-h-[28px]">
                      <div
                        className="flex flex-wrap items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {cls.sections.map((sec) => (
                          <Badge key={sec.id} variant="primary">
                            {sec.name} ({sec._count?.students ?? 0})
                          </Badge>
                        ))}
                        <button
                          type="button"
                          onClick={() => setSectionClassId(cls.id)}
                          className="rounded-md border border-dashed border-[var(--accent)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--accent)] hover:bg-white/60 cursor-pointer"
                        >
                          + Sec
                        </button>
                      </div>
                      <small className="co-owner">KVM</small>
                    </footer>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'classes' && selectedClass && (
        <div className="space-y-4">
          <div className="sk-card flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<FiArrowLeft />}
                onClick={() => setSelectedClass(null)}
              >
                All Classes
              </Button>
              <div>
                <h2 className="font-heading text-xl font-bold text-[var(--ink)]">
                  {selectedClass.name} — Students Roster
                </h2>
                <p className="text-xs text-[var(--muted)]">
                  {filteredRosterStudents.length} student(s) shown · Click any row to
                  open full profile
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="w-40">
                <Select
                  value={sectionFilter}
                  onChange={(e) => setSectionFilter(e.target.value)}
                  placeholder="All Sections"
                  options={selectedClass.sections.map((s) => ({
                    value: s.id,
                    label: `Section ${s.name}`,
                  }))}
                />
              </div>
            </div>
          </div>

          <DataTable
            columns={studentColumns}
            data={filteredRosterStudents}
            keyExtractor={(r) => r.id}
            loading={studentsLoading}
            searchValue={studentSearch}
            onSearchChange={setStudentSearch}
            searchPlaceholder={`Search students in ${selectedClass.name}...`}
            onRowClick={(r) => navigate(`/students/${r.id}`)}
            emptyTitle={`No students in ${selectedClass.name}`}
            emptyDescription="Admit students or adjust the section filter."
          />
        </div>
      )}

      {tab === 'subjects' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button leftIcon={<FiPlus />} onClick={() => setSubjectModal(true)}>
              Add Subject
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {subjects.map((sub) => (
              <div
                key={sub.id}
                className="sk-card !p-4 flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold text-[var(--ink)]">{sub.name}</p>
                  <Badge variant="accent" className="mt-1">
                    {sub.code}
                  </Badge>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSubject(sub.id)}
                  className="rounded-full p-1.5 text-[var(--muted)] hover:bg-[var(--red-bg)] hover:text-[var(--red)] cursor-pointer"
                >
                  <FiTrash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'years' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button leftIcon={<FiPlus />} onClick={() => setYearModal(true)}>
              Add Academic Year
            </Button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {years.map((yr) => (
              <div
                key={yr.id}
                className="sk-card !p-4 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-[var(--ink)]">{yr.name}</p>
                    {yr.isCurrent && <Badge variant="success">Current</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {formatDate(yr.startDate)} – {formatDate(yr.endDate)}
                  </p>
                </div>
                {!yr.isCurrent && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => dispatch(setCurrentAcademicYearThunk(yr.id))}
                  >
                    Set Current
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <Modal
        isOpen={classModal}
        onClose={() => setClassModal(false)}
        title="Add Class"
        footer={
          <>
            <Button variant="outline" onClick={() => setClassModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddClass}>Save Class</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Class Name" required>
            <Input
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="e.g. Class 10"
            />
          </FormField>
          <FormField label="Display Order">
            <Input
              type="number"
              value={classOrder}
              onChange={(e) => setClassOrder(e.target.value)}
            />
          </FormField>
          <FormField label="Initial Sections (comma separated)">
            <Input
              value={sectionsText}
              onChange={(e) => setSectionsText(e.target.value)}
              placeholder="A, B"
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        isOpen={Boolean(sectionClassId)}
        onClose={() => setSectionClassId(null)}
        title="Add Section"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSectionClassId(null)}>
              Cancel
            </Button>
            <Button onClick={handleAddSection}>Add Section</Button>
          </>
        }
      >
        <FormField label="Section Name" required>
          <Input
            value={sectionName}
            onChange={(e) => setSectionName(e.target.value)}
            placeholder="e.g. C"
          />
        </FormField>
      </Modal>

      <Modal
        isOpen={subjectModal}
        onClose={() => setSubjectModal(false)}
        title="Add Subject"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setSubjectModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddSubject}>Save Subject</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Subject Name" required>
            <Input
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g. Biology"
            />
          </FormField>
          <FormField label="Subject Code" required>
            <Input
              value={subjectCode}
              onChange={(e) => setSubjectCode(e.target.value)}
              placeholder="e.g. BIO"
            />
          </FormField>
        </div>
      </Modal>

      <Modal
        isOpen={yearModal}
        onClose={() => setYearModal(false)}
        title="Add Academic Year"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setYearModal(false)}>
              Cancel
            </Button>
            <Button onClick={handleAddYear}>Save</Button>
          </>
        }
      >
        <div className="space-y-3">
          <FormField label="Session Name" required>
            <Input
              value={yearName}
              onChange={(e) => setYearName(e.target.value)}
              placeholder="e.g. 2027-28"
            />
          </FormField>
          <FormField label="Start Date" required>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </FormField>
          <FormField label="End Date" required>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </FormField>
        </div>
      </Modal>
    </div>
  );
}
