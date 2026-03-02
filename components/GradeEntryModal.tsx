import React, { useState, useEffect, useMemo } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { UserData, ExamAttempt, ExamType } from '../types';
import Spinner from './Spinner';
import { X, Save } from 'lucide-react';

interface GradeEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    learner: UserData;
    onSave: (learnerId: string, grades: { [examId: string]: { score: number | string } }) => void;
}

const examTypeOrder: { [key in ExamType]: number } = {
    'First Test': 1,
    'Second Test': 2,
    'End of Semester Exam': 3,
};

const GradeEntryModal: React.FC<GradeEntryModalProps> = ({ isOpen, onClose, learner, onSave }) => {
    const [exams, setExams] = useState<ExamAttempt[]>([]);
    const [loading, setLoading] = useState(true);
    const [grades, setGrades] = useState<{ [examId: string]: { score: number | string } }>({});
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isOpen) return;

        const fetchExams = async () => {
            setLoading(true);
            try {
                const examsCollection = collection(db, 'users', learner.uid, 'exams');
                const querySnapshot = await getDocs(examsCollection);
                const fetchedExams = querySnapshot.docs.map(doc => doc.data() as ExamAttempt);

                // Client-side sorting to avoid needing a composite index in Firestore
                fetchedExams.sort((a, b) => {
                    if (a.semester !== b.semester) {
                        return a.semester - b.semester;
                    }
                    return examTypeOrder[a.type] - examTypeOrder[b.type];
                });

                setExams(fetchedExams);

                // Initialize grades state
                const initialGrades: { [examId: string]: { score: number | string } } = {};
                fetchedExams.forEach(exam => {
                    initialGrades[exam.id] = { score: exam.score ?? '' };
                });
                setGrades(initialGrades);

            } catch (error) {
                console.error("Failed to fetch exams for learner:", error);
            }
            setLoading(false);
        };

        fetchExams();
    }, [isOpen, learner.uid]);

    const handleGradeChange = (examId: string, score: string) => {
        const numericScore = score === '' ? '' : Math.max(0, Math.min(100, Number(score)));
        setGrades(prev => ({
            ...prev,
            [examId]: { ...prev[examId], score: numericScore },
        }));
    };

    const handleSaveClick = async () => {
        setIsSaving(true);
        await onSave(learner.uid, grades);
        setIsSaving(false);
    };

    const examsBySemester = useMemo(() => {
        return exams.reduce((acc, exam) => {
            (acc[exam.semester] = acc[exam.semester] || []).push(exam);
            return acc;
        }, {} as { [semester: number]: ExamAttempt[] });
    }, [exams]);

    if (!isOpen) return null;

    return (
        <div className="relative z-20" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"></div>
            <div className="fixed inset-0 z-20 overflow-y-auto">
                <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                    <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-2xl">
                        <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                            <div className="sm:flex sm:items-start">
                                <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                                    <h3 className="text-lg font-semibold leading-6 text-gray-900" id="modal-title">
                                        Edit Grades for {learner.email}
                                    </h3>
                                    <div className="mt-4 max-h-[60vh] overflow-y-auto pr-2">
                                        {loading ? (
                                            <div className="flex justify-center items-center h-48"><Spinner /></div>
                                        ) : Object.keys(examsBySemester).length > 0 ? (
                                            Object.entries(examsBySemester)
                                            .sort(([semA], [semB]) => Number(semA) - Number(semB))
                                            // FIX: Explicitly type map parameters to resolve 'unknown' type error.
                                            .map(([semester, semesterExams]: [string, ExamAttempt[]]) => (
                                                <div key={semester} className="mb-4">
                                                    <h4 className="font-bold text-md text-oxford-blue mb-2">Semester {semester}</h4>
                                                    <div className="space-y-2">
                                                        {semesterExams.map(exam => (
                                                            <div key={exam.id} className="grid grid-cols-3 items-center gap-4 p-2 bg-gray-50 rounded-md">
                                                                <label htmlFor={`grade-${exam.id}`} className="font-medium text-sm text-gray-700 col-span-2">{exam.type}</label>
                                                                <input
                                                                    id={`grade-${exam.id}`}
                                                                    type="number"
                                                                    min="0"
                                                                    max="100"
                                                                    value={grades[exam.id]?.score ?? ''}
                                                                    onChange={e => handleGradeChange(exam.id, e.target.value)}
                                                                    className="w-full px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue"
                                                                    placeholder="Score (0-100)"
                                                                    disabled={isSaving}
                                                                />
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-center text-gray-500 py-8">This learner has no exams yet.</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                            <button
                                type="button"
                                className="inline-flex w-full justify-center rounded-md border border-transparent bg-oxford-blue px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-oxford-blue focus:ring-offset-2 sm:ml-3 sm:w-auto sm:text-sm disabled:bg-opacity-50"
                                onClick={handleSaveClick}
                                disabled={isSaving || loading}
                            >
                                <Save className="h-4 w-4 mr-2" />
                                {isSaving ? 'Saving...' : 'Save Grades'}
                            </button>
                            <button
                                type="button"
                                className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0 sm:w-auto sm:text-sm"
                                onClick={onClose}
                                disabled={isSaving}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default GradeEntryModal;