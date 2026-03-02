import React, { useMemo } from 'react';
import type { ExamAttempt } from '../types';
import { Award, Check, X } from 'lucide-react';

interface GradesViewerProps {
    exams: { [key: string]: ExamAttempt };
}

const GradesViewer: React.FC<GradesViewerProps> = ({ exams }) => {
    const completedExams = useMemo(() => {
        return (Object.values(exams) as ExamAttempt[])
            .filter((exam: ExamAttempt) => exam.status === 'completed' && exam.score !== undefined)
            .sort((a, b) => {
                if (a.semester !== b.semester) {
                    return a.semester - b.semester;
                }
                const typeOrder: { [key: string]: number } = { 'First Test': 1, 'Second Test': 2, 'End of Semester Exam': 3 };
                return typeOrder[a.type] - typeOrder[b.type];
            });
    }, [exams]);

    const examsBySemester = useMemo(() => {
        return completedExams.reduce((acc, exam) => {
            (acc[exam.semester] = acc[exam.semester] || []).push(exam);
            return acc;
        }, {} as { [semester: number]: ExamAttempt[] });
    }, [completedExams]);

    if (completedExams.length === 0) {
        return (
            <div className="text-center py-12">
                <Award className="mx-auto h-12 w-12 text-gray-400" />
                <h3 className="mt-2 text-lg font-medium text-gray-900">No Grades Available</h3>
                <p className="mt-1 text-sm text-gray-500">
                    Your grades will appear here once you've completed and been graded for your exams.
                </p>
            </div>
        );
    }

    return (
        <div>
            <h3 className="text-xl font-semibold text-oxford-blue mb-4">My Academic Record</h3>
            <div className="space-y-6">
                {Object.entries(examsBySemester)
                    .sort(([semA], [semB]) => Number(semA) - Number(semB))
                    .map(([semester, semesterExams]: [string, ExamAttempt[]]) => (
                        <div key={semester}>
                            <h4 className="font-bold text-md text-oxford-blue mb-2 pb-1 border-b border-gray-200">Semester {semester}</h4>
                            <div className="space-y-3">
                                {semesterExams.map(exam => {
                                    const isPass = (exam.score ?? 0) >= 50;
                                    return (
                                        <div key={exam.id} className="grid grid-cols-3 items-center gap-4 p-3 bg-gray-50 rounded-md">
                                            <p className="font-medium text-sm text-gray-800 col-span-2">{exam.type}</p>
                                            <div className={`flex items-center justify-end font-bold text-sm rounded-full px-3 py-1 ${isPass ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                                {isPass ? <Check className="h-4 w-4 mr-2" /> : <X className="h-4 w-4 mr-2" />}
                                                <span>Score: {exam.score}%</span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
            </div>
        </div>
    );
};

export default GradesViewer;