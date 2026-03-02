import React, { useState, useMemo } from 'react';
import type { Curriculum, Unit, ExamAttempt, ExamType, UnitProgress, Semester } from '../types';
import { ChevronDown, BookCopy, Edit, Lock, Send, Hourglass, CheckCircle } from 'lucide-react';

interface CurriculumViewerProps {
  curriculum: Curriculum;
  onStartLearning: (unit: Unit) => void;
  onTakeExam: (exam: ExamAttempt) => void;
  examData: { [key: string]: ExamAttempt };
  unitProgress: { [key: string]: UnitProgress };
  onRequestUnitApproval: (semester: Semester, unit: Unit) => void;
  unlockCode?: string;
}

const examsForSemester: { type: ExamType, cost: number }[] = [
    { type: 'First Test', cost: 25000 },
    { type: 'Second Test', cost: 25000 },
    { type: 'End of Semester Exam', cost: 50000 },
];

const CurriculumViewer: React.FC<CurriculumViewerProps> = ({ curriculum, onStartLearning, onTakeExam, examData, unitProgress, onRequestUnitApproval, unlockCode }) => {
  const [openSemester, setOpenSemester] = useState<number | null>(curriculum.semesters.length > 0 ? curriculum.semesters[0].semester : null);

  const maxPassedSemester = useMemo(() => {
    const passingScore = 50; // A passing score is 50% or higher
    const endOfSemExams = (Object.values(examData) as ExamAttempt[])
        .filter((e: ExamAttempt) => e.type === 'End of Semester Exam' && e.status === 'completed' && (e.score ?? 0) >= passingScore);

    if (endOfSemExams.length === 0) {
        return 0; // No semesters passed yet
    }

    return Math.max(0, ...endOfSemExams.map(e => e.semester));
  }, [examData]);

  const getExamForSemester = (semesterNumber: number, examType: ExamType, cost: number): ExamAttempt => {
    const examId = `s${semesterNumber}-${examType.toLowerCase().replace(/ /g, '-')}`;
    return examData[examId] || {
        id: examId,
        semester: semesterNumber,
        type: examType,
        status: 'locked',
        cost: cost,
    };
  };

  const getButtonForExam = (exam: ExamAttempt) => {
    switch (exam.status) {
        case 'locked':
        case 'pending_payment':
            return <button onClick={() => onTakeExam(exam)} className="bg-oxford-gold text-oxford-blue text-sm font-semibold px-4 py-2 rounded-lg hover:bg-opacity-90 transition-colors">Pay to Unlock</button>;
        case 'pending_approval':
            return <button disabled className="bg-yellow-400 text-yellow-800 text-sm font-semibold px-4 py-2 rounded-lg cursor-not-allowed">Pending Approval</button>;
        case 'ready_to_take':
             return <button onClick={() => onTakeExam(exam)} className="bg-green-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-green-700 transition-colors">Schedule Exam</button>;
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
    <div>
      <div className="mb-4 pb-4 border-b border-gray-200">
          <h3 className="text-xl font-semibold text-oxford-blue">{curriculum.fieldOfStudy}</h3>
          <p className="text-sm text-gray-500">{curriculum.programLevel}</p>
      </div>
      <div className="space-y-2">
        {curriculum.semesters.map(semester => (
          <div key={semester.semester} className="border border-gray-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setOpenSemester(openSemester === semester.semester ? null : semester.semester)}
              className="w-full flex justify-between items-center p-4 bg-gray-50 hover:bg-gray-100 focus:outline-none"
              aria-expanded={openSemester === semester.semester}
            >
              <h4 className="font-semibold text-oxford-blue">{`Semester ${semester.semester}: ${semester.title}`}</h4>
              <ChevronDown className={`h-5 w-5 text-gray-500 transition-transform ${openSemester === semester.semester ? 'rotate-180' : ''}`} />
            </button>
            {openSemester === semester.semester && (
              <div className="bg-white">
                <div className="p-4 divide-y divide-gray-100">
                    {semester.units.map(unit => {
                        const isAllUnlocked = unlockCode === '202603';
                        const isSemesterLocked = !isAllUnlocked && semester.semester > maxPassedSemester + 1;
                        const lockReason = `Pass the Semester ${semester.semester - 1} End of Semester Exam to unlock this unit.`;
                        const unitId = `s${semester.semester}-u${unit.unit}`;
                        const progress = unitProgress[unitId];
                        const status = progress?.status;

                        const getUnitActionButton = () => {
                            if (isSemesterLocked) {
                                return (
                                    <div className="relative group ml-4 flex-shrink-0">
                                        <button disabled className="bg-gray-300 text-gray-500 text-sm font-semibold px-4 py-2 rounded-lg cursor-not-allowed flex items-center">
                                            <Lock className="h-4 w-4 mr-1" />
                                            Locked
                                        </button>
                                        <div className="absolute bottom-full mb-2 w-max max-w-xs -translate-x-1/2 left-1/2 hidden group-hover:block bg-gray-800 text-white text-xs rounded py-1 px-2 text-center z-10 shadow-lg">
                                            {lockReason}
                                        </div>
                                    </div>
                                );
                            }
                            if (status === 'completed') {
                                return (
                                    <div className="flex items-center space-x-2 ml-4 flex-shrink-0">
                                        <span className="text-sm font-semibold text-green-600 flex items-center bg-green-50 px-3 py-1.5 rounded-full"><CheckCircle className="h-4 w-4 mr-1.5"/> Completed</span>
                                        <button onClick={() => onStartLearning(unit)} className="bg-gray-200 text-gray-700 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors">
                                            Review Unit
                                        </button>
                                    </div>
                                );
                            }
                            if (status === 'approved' || status === 'in_progress') {
                                return <button onClick={() => onStartLearning(unit)} className="ml-4 flex-shrink-0 bg-oxford-blue text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-opacity-90 transition-colors">Start Unit</button>;
                            }
                            if (status === 'pending_approval') {
                                return <button disabled className="ml-4 flex-shrink-0 bg-yellow-400 text-yellow-800 text-sm font-semibold px-4 py-2 rounded-lg cursor-not-allowed flex items-center"><Hourglass className="h-4 w-4 mr-1.5 animate-spin"/> Pending Approval</button>;
                            }

                            return <button onClick={() => onRequestUnitApproval(semester, unit)} className="ml-4 flex-shrink-0 bg-oxford-gold text-oxford-blue text-sm font-semibold px-4 py-2 rounded-lg hover:bg-opacity-90 transition-colors flex items-center"><Send className="h-4 w-4 mr-1.5"/> Request to Start</button>;
                        };


                        return (
                          <div key={unit.unit} className="py-3">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h5 className={`font-bold flex items-center ${isSemesterLocked ? 'text-gray-400' : 'text-gray-800'}`}>
                                        <BookCopy className={`h-4 w-4 mr-2 ${isSemesterLocked ? 'text-gray-400' : 'text-oxford-gold'}`} />
                                        {unit.title}
                                    </h5>
                                    <p className={`text-sm mt-1 ml-6 ${isSemesterLocked ? 'text-gray-400' : 'text-gray-600'}`}>{unit.description}</p>
                                    <div className="ml-6 mt-2">
                                        <p className={`text-xs font-semibold ${isSemesterLocked ? 'text-gray-400' : 'text-gray-500'}`}>Timeline: <span className="font-normal">{unit.timeline}</span></p>
                                        {unit.projects.length > 0 && <p className={`text-xs font-semibold mt-1 ${isSemesterLocked ? 'text-gray-400' : 'text-gray-500'}`}>Projects: <span className="font-normal">{unit.projects.join(', ')}</span></p>}
                                    </div>
                                </div>
                                {getUnitActionButton()}
                            </div>
                          </div>
                        );
                    })}
                </div>
                 <div className="p-4 border-t border-gray-200 bg-gray-50">
                    <h5 className="font-bold text-gray-800 mb-3 flex items-center"><Edit className="h-4 w-4 mr-2 text-oxford-blue" />Examinations</h5>
                    <div className="space-y-3">
                        {examsForSemester.map(examInfo => {
                           const exam = getExamForSemester(semester.semester, examInfo.type, examInfo.cost);
                           return (
                                <div key={exam.id} className="flex justify-between items-center bg-white p-3 rounded-md border">
                                    <div>
                                        <p className="font-semibold text-gray-700">{exam.type}</p>
                                        <p className="text-xs text-gray-500">Cost: K{exam.cost.toLocaleString()}</p>
                                    </div>
                                    {getButtonForExam(exam)}
                                </div>
                           );
                        })}
                    </div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default CurriculumViewer;