
import React, { useState, useMemo } from 'react';
import { useAuth } from '../hooks/useAuth';
import Header from './Header';
import { CheckCircle, DollarSign, AlertTriangle, BookOpen, GraduationCap, LayoutDashboard, ExternalLink, Unlock } from 'lucide-react';
import type { ExamAttempt, ExamType } from '../types';
import { doc, setDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '../services/firebase';
import Spinner from './Spinner';
import ExamModal from './ExamModal';
import GradesViewer from './GradesViewer';
import CurriculumViewer from './CurriculumViewer';
import CurriculumSetup from './CurriculumSetup';
import LearningModule from './LearningModule';
import type { Curriculum, Unit, Semester, LearningModuleContent, UnitProgress } from '../types';

const LearnerDashboard: React.FC = () => {
  const { user, userData, refetchUserData } = useAuth();
  const [activeTab, setActiveTab] = useState<'portal' | 'exams' | 'curriculum'>('portal');
  const [selectedExam, setSelectedExam] = useState<ExamAttempt | null>(null);
  const [unlockCode, setUnlockCode] = useState('');
  const [isApplyingCode, setIsApplyingCode] = useState(false);

  const [activeUnit, setActiveUnit] = useState<Unit | null>(null);
  const [activeSemester, setActiveSemester] = useState<Semester | null>(null);
  const [moduleContent, setModuleContent] = useState<LearningModuleContent | null>(null);
  const [isGeneratingModule, setIsGeneratingModule] = useState(false);
  const [isGeneratingCurriculum, setIsGeneratingCurriculum] = useState(false);
  const [genError, setGenError] = useState('');

  const currentSemester = useMemo(() => {
    if (!userData?.exams) return 1;
    const exams = Object.values(userData.exams) as ExamAttempt[];
    const passedExams = exams.filter(e => e.type === 'End of Semester Exam' && e.status === 'completed' && (e.score || 0) >= 50);
    if (passedExams.length === 0) return 1;
    const maxSem = Math.max(...passedExams.map(e => e.semester));
    return maxSem + 1;
  }, [userData]);

  const examsForSemester: { type: ExamType, cost: number }[] = [
      { type: 'First Test', cost: 25000 },
      { type: 'Second Test', cost: 25000 },
      { type: 'End of Semester Exam', cost: 50000 },
  ];

  const getExam = (type: ExamType) => {
      const examId = `s${currentSemester}-${type.toLowerCase().replace(/ /g, '-')}`;
      return userData?.exams?.[examId] || {
          id: examId,
          semester: currentSemester,
          type,
          status: 'locked' as const,
          cost: examsForSemester.find(e => e.type === type)?.cost || 0
      };
  };

  const handleTakeExam = (exam: ExamAttempt) => {
    setSelectedExam(exam);
  };

  const handleCloseExamModal = () => {
    setSelectedExam(null);
  };

  const handleApplyUnlockCode = async () => {
    if (!user || !userData || !unlockCode) return;
    setIsApplyingCode(true);
    try {
      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, { unlockCode: unlockCode });
      alert('Code applied successfully!');
      await refetchUserData();
    } catch (e) {
      console.error("Failed to apply unlock code", e);
      alert("Failed to apply code. Please try again.");
    }
    setIsApplyingCode(false);
  };

  const handleGenerateCurriculum = async (level: string, field: string, pacing: string) => {
    if (!user) return;
    setIsGeneratingCurriculum(true);
    setGenError('');
    try {
        // Mock generation for now since we don't have the AI service implementation here
        const mockCurriculum: Curriculum = {
            programLevel: level,
            fieldOfStudy: field,
            semesters: [
                {
                    semester: 1,
                    title: 'Foundations',
                    units: [{ unit: 1, title: 'Introduction', description: 'Basic concepts', projects: [], timeline: '1 week' }]
                },
                {
                    semester: 2,
                    title: 'Advanced Topics',
                    units: [{ unit: 1, title: 'Deep Dive', description: 'Advanced concepts', projects: ['Final Project'], timeline: '2 weeks' }]
                }
            ]
        };
        const userRef = doc(db, 'users', user.uid);
        await updateDoc(userRef, { curriculum: mockCurriculum });
        await refetchUserData();
    } catch (e) {
        setGenError('Failed to generate curriculum.');
    } finally {
        setIsGeneratingCurriculum(false);
    }
  };

  const handleStartLearning = (unit: Unit) => {
      // Find the semester this unit belongs to
      const semester = userData?.curriculum?.semesters.find(s => s.units.some(u => u.unit === unit.unit));
      if (semester) {
          setActiveSemester(semester);
          setActiveUnit(unit);
          // In a real app, we'd fetch or generate content here
          setModuleContent({
              learningObjectives: [`Understand ${unit.title}`],
              youtubeVideos: [],
              readingTopics: [unit.title],
              projectSuggestion: unit.projects[0] || 'Create a summary of what you learned.'
          });
      }
  };

  const handleRequestUnitApproval = async (semester: Semester, unit: Unit) => {
    if (!user || !userData) return;
    const unitId = `s${semester.semester}-u${unit.unit}`;
    try {
        const unitRef = doc(db, 'users', user.uid, 'units', unitId);
        const unitProgress: UnitProgress = {
            id: unitId,
            semester: semester.semester,
            unit: unit.unit,
            title: unit.title,
            status: 'pending_approval'
        };
        await setDoc(unitRef, unitProgress);

        const approvalRef = doc(db, 'unitApprovals', unitId);
        await setDoc(approvalRef, {
            ...unitProgress,
            userId: user.uid,
            userEmail: userData.email,
        });

        alert('Request sent to admin for approval.');
        await refetchUserData();
    } catch (e) {
        alert('Failed to send request.');
    }
  };

  const handleMarkAsComplete = async (semester: Semester, unit: Unit) => {
      if (!user) return;
      const unitId = `s${semester.semester}-u${unit.unit}`;
      try {
          const unitRef = doc(db, 'users', user.uid, 'units', unitId);
          await updateDoc(unitRef, { status: 'completed' });
          await refetchUserData();
      } catch (e) {
          alert('Failed to mark as complete.');
      }
  };

  const handleConfirmPayment = async (exam: ExamAttempt) => {
    if (!user || !userData) return;
    try {
      const examRef = doc(db, 'users', user.uid, 'exams', exam.id);
      await setDoc(examRef, { ...exam, status: 'pending_approval' }, { merge: true });

      const approvalRef = doc(db, 'examApprovals', exam.id);
      await setDoc(approvalRef, {
          ...exam,
          status: 'pending_approval',
          userId: user.uid,
          userEmail: userData.email,
      });

      const userRef = doc(db, 'users', user.uid);
      await updateDoc(userRef, {
        feeBalance: increment(exam.cost)
      });

      alert('Payment confirmed. Your request has been sent to the administrator for approval.');
      await refetchUserData();
    } catch(e) {
        console.error("Payment confirmation failed", e);
        alert("There was an error processing your payment. Please try again.");
    }

    handleCloseExamModal();
  };

  const getButtonForExam = (exam: ExamAttempt) => {
    switch (exam.status) {
        case 'locked':
        case 'pending_payment':
            return <button onClick={() => handleTakeExam(exam)} className="bg-oxford-gold text-oxford-blue text-sm font-semibold px-4 py-2 rounded-lg hover:bg-opacity-90 transition-colors">Pay to Unlock</button>;
        case 'pending_approval':
            return <button disabled className="bg-yellow-400 text-yellow-800 text-sm font-semibold px-4 py-2 rounded-lg cursor-not-allowed">Pending Approval</button>;
        case 'ready_to_take':
             return <button onClick={() => handleTakeExam(exam)} className="bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">Schedule Exam</button>;
        case 'completed':
            return (
              <span className="text-sm font-semibold text-green-700">
                Completed {exam.score !== undefined ? `- Score: ${exam.score}%` : ''}
              </span>
            );
        default:
            return null;
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <h2 className="text-3xl font-bold text-oxford-blue mb-6">Learner Dashboard</h2>

        {userData?.approved ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <AlertTriangle className="h-6 w-6 mr-3 text-oxford-gold" />
                  Account Status
                </h3>
                <div className="flex items-center text-green-600">
                  <CheckCircle className="h-8 w-8 mr-3" />
                  <div>
                    <p className="font-bold text-lg">Approved</p>
                    <p className="text-sm text-gray-500">Your account is active. You have full access.</p>
                  </div>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-lg">
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <DollarSign className="h-6 w-6 mr-3 text-oxford-gold" />
                  Fee Balance
                </h3>
                <div>
                  <p className="text-4xl font-bold text-oxford-blue">K{userData?.feeBalance.toLocaleString()}</p>
                  <p className="text-sm text-gray-500 mt-1">This is your current outstanding balance.</p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-lg md:col-span-2">
                <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
                  <Unlock className="h-6 w-6 mr-3 text-oxford-gold" />
                  Unlock All Semesters
                </h3>
                <div className="flex flex-col sm:flex-row gap-4">
                  <input
                    type="text"
                    value={unlockCode}
                    onChange={(e) => setUnlockCode(e.target.value)}
                    placeholder="Enter unlock code (e.g., 202603)"
                    className="flex-grow px-4 py-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue"
                  />
                  <button
                    onClick={handleApplyUnlockCode}
                    disabled={isApplyingCode || !unlockCode}
                    className="bg-oxford-blue text-white font-bold py-2 px-6 rounded-lg hover:bg-opacity-90 disabled:bg-opacity-50 transition-colors"
                  >
                    {isApplyingCode ? 'Applying...' : 'Apply Code'}
                  </button>
                </div>
                {userData?.unlockCode === '202603' && (
                  <p className="text-green-600 text-sm font-semibold mt-2 flex items-center">
                    <CheckCircle className="h-4 w-4 mr-1" />
                    All semesters are currently unlocked!
                  </p>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-lg overflow-hidden min-h-[600px]">
                <div className="border-b border-gray-200">
                  <nav className="flex" aria-label="Tabs">
                    <button
                      onClick={() => setActiveTab('portal')}
                      className={`w-1/2 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center ${activeTab === 'portal' ? 'border-oxford-blue text-oxford-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                    >
                      <BookOpen className="h-5 w-5 mr-2" />
                      Learning Portal
                    </button>
                    <button
                      onClick={() => setActiveTab('exams')}
                      className={`w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center ${activeTab === 'exams' ? 'border-oxford-blue text-oxford-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                    >
                      <GraduationCap className="h-5 w-5 mr-2" />
                      Exams & Grades
                    </button>
                    <button
                      onClick={() => setActiveTab('curriculum')}
                      className={`w-1/3 py-4 px-1 text-center border-b-2 font-medium text-sm flex items-center justify-center ${activeTab === 'curriculum' ? 'border-oxford-blue text-oxford-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'}`}
                    >
                      <LayoutDashboard className="h-5 w-5 mr-2" />
                      Curriculum
                    </button>
                  </nav>
                </div>

                <div className="p-0 bg-gray-50 h-full">
                    {activeTab === 'portal' ? (
                        <div className="w-full bg-white h-full flex flex-col">
                            <div className="p-2 border-b flex justify-between items-center bg-gray-50">
                                <span className="text-sm text-gray-500 pl-2">Accessing Learning Platform</span>
                                <a
                                    href="https://aquamarine-zabaione-dd471f.netlify.app/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-sm font-medium text-oxford-blue hover:underline flex items-center bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-md transition-colors"
                                >
                                    Open in New Window <ExternalLink className="h-4 w-4 ml-2" />
                                </a>
                            </div>
                            <div className="flex-grow h-[calc(100vh-250px)] min-h-[600px]">
                                <iframe
                                    src="https://aquamarine-zabaione-dd471f.netlify.app/"
                                    title="Learning Platform"
                                    className="w-full h-full border-0"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                />
                            </div>
                        </div>
                    ) : activeTab === 'curriculum' ? (
                        <div className="p-6">
                            {activeUnit && activeSemester ? (
                                <LearningModule
                                    unit={activeUnit}
                                    semester={activeSemester}
                                    content={moduleContent}
                                    isLoading={isGeneratingModule}
                                    error={genError}
                                    onBack={() => setActiveUnit(null)}
                                    examData={userData.exams || {}}
                                    onTakeExam={handleTakeExam}
                                    unitProgress={userData.unitProgress || {}}
                                    onMarkAsComplete={handleMarkAsComplete}
                                />
                            ) : userData.curriculum ? (
                                <CurriculumViewer
                                    curriculum={userData.curriculum}
                                    onStartLearning={handleStartLearning}
                                    onTakeExam={handleTakeExam}
                                    examData={userData.exams || {}}
                                    unitProgress={userData.unitProgress || {}}
                                    onRequestUnitApproval={handleRequestUnitApproval}
                                    unlockCode={userData.unlockCode}
                                />
                            ) : (
                                <CurriculumSetup
                                    onGenerate={handleGenerateCurriculum}
                                    error={genError}
                                />
                            )}
                        </div>
                    ) : (
                        <div className="p-6 space-y-8">
                             <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                                <h3 className="text-xl font-bold text-oxford-blue mb-4 flex items-center">
                                    <LayoutDashboard className="h-5 w-5 mr-2" />
                                    Exam Center - Semester {currentSemester}
                                </h3>
                                <p className="text-gray-600 mb-6">
                                    Below are the available exams for your current semester. You must complete them to advance.
                                </p>
                                <div className="space-y-4">
                                    {examsForSemester.map(examInfo => {
                                        const exam = getExam(examInfo.type);
                                        return (
                                            <div key={exam.type} className="flex flex-col sm:flex-row justify-between items-center bg-gray-50 p-4 rounded-lg border border-gray-200">
                                                <div className="mb-4 sm:mb-0">
                                                    <p className="font-bold text-gray-800 text-lg">{exam.type}</p>
                                                    <p className="text-sm text-gray-500">Fee: K{exam.cost.toLocaleString()}</p>
                                                </div>
                                                {getButtonForExam(exam)}
                                            </div>
                                        );
                                    })}
                                </div>
                             </div>

                             <div className="bg-white p-6 rounded-lg shadow border border-gray-200">
                                <GradesViewer exams={userData.exams || {}} />
                             </div>
                        </div>
                    )}
                </div>
            </div>
          </>
        ) : (
           <div className="bg-white p-6 rounded-xl shadow-lg">
            <h3 className="text-xl font-semibold text-gray-800 mb-4 flex items-center">
              <AlertTriangle className="h-6 w-6 mr-3 text-oxford-gold" />
              Account Status
            </h3>
            <div className="flex items-center text-yellow-600">
              <Spinner size="sm" />
              <div className="ml-3">
                <p className="font-bold text-lg">Pending Approval</p>
                <p className="text-sm text-gray-500">Your dashboard features will be available once an administrator approves your account.</p>
              </div>
            </div>
          </div>
        )}
      </main>
      {selectedExam && (
        <ExamModal
          exam={selectedExam}
          onClose={handleCloseExamModal}
          onConfirmPayment={handleConfirmPayment}
        />
      )}
    </div>
  );
};

export default LearnerDashboard;
