import React, { useState, useEffect } from 'react';
import type { Unit, LearningModuleContent, YoutubeVideo, Semester, ExamAttempt, ExamType, UnitProgress } from '../types';
import Spinner from './Spinner';
import { ArrowLeft, BookOpen as BookIcon, FlaskConical, NotebookText, Youtube, Globe, X, Edit, CheckCircle } from 'lucide-react';
import WikiViewer from './WikiViewer';
import YouTubePlayer from './YouTubePlayer';


interface LearningModuleProps {
    unit: Unit;
    content: LearningModuleContent | null;
    isLoading: boolean;
    error: string;
    onBack: () => void;
    semester: Semester;
    examData: { [key: string]: ExamAttempt };
    onTakeExam: (exam: ExamAttempt) => void;
    unitProgress: { [key: string]: UnitProgress };
    onMarkAsComplete: (semester: Semester, unit: Unit) => void;
}

const examsForSemester: { type: ExamType, cost: number }[] = [
    { type: 'First Test', cost: 25000 },
    { type: 'Second Test', cost: 25000 },
    { type: 'End of Semester Exam', cost: 50000 },
];

const LearningModule: React.FC<LearningModuleProps> = ({ unit, content, isLoading, error, onBack, semester, examData, onTakeExam, unitProgress, onMarkAsComplete }) => {
    const [activeTab, setActiveTab] = useState('lesson');
    const [note, setNote] = useState('');

    const [activeWikiTopic, setActiveWikiTopic] = useState<string | null>(null);
    const [playingVideo, setPlayingVideo] = useState<YoutubeVideo | null>(null);

    const [internalError, setInternalError] = useState(error);


    const unitId = `s${semester.semester}-u${unit.unit}`;
    const isUnitCompleted = unitProgress[unitId]?.status === 'completed';

    useEffect(() => {
        setInternalError(error);
    }, [error]);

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


    const renderContent = () => {
        const contentToRender = content;

        if (isLoading) {
            return (
                <div className="flex flex-col items-center justify-center h-64">
                    <Spinner />
                    <p className="mt-4 text-oxford-blue font-semibold">Curating Learning Resources...</p>
                    <p className="mt-2 text-sm text-gray-600 text-center">Our AI is finding the best videos and articles for you.</p>
                </div>
            );
        }

        if (internalError) {
            return (
                 <div className="text-center p-8 bg-red-50 rounded-lg">
                    <p className="text-red-600 font-semibold mb-4">{internalError}</p>
                    <p className="text-gray-700">Please go back and try generating the module again.</p>
                </div>
            )
        }

        if (!contentToRender) {
            return <div className="text-center p-8"><p className="text-gray-500">No content available for this module.</p></div>
        }

        switch (activeTab) {
            case 'lesson':
                return (
                    <div className="space-y-6">
                        <div className="prose max-w-none">
                            <h4 className="font-bold">Learning Objectives</h4>
                            <ul className="list-disc pl-5">
                                {contentToRender.learningObjectives.map((obj, i) => <li key={i}>{obj}</li>)}
                            </ul>
                        </div>

                        <div className="border-t pt-6">
                            <h4 className="font-bold text-lg flex items-center mb-4"><Youtube className="h-6 w-6 mr-2 text-red-600"/>Watch & Learn</h4>
                            <p className="text-sm text-gray-600 mb-4">Click a video below to watch it inside the app.</p>
                            {contentToRender.youtubeVideos && contentToRender.youtubeVideos.length > 0 ? (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {contentToRender.youtubeVideos.map((video) => (
                                        <button
                                            key={video.id}
                                            onClick={() => setPlayingVideo(video)}
                                            className="group text-left p-3 border rounded-lg hover:bg-gray-50 hover:shadow-md transition-all flex items-start space-x-3"
                                        >
                                            <img src={video.thumbnail || `https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} alt={`Thumbnail for ${video.title}`} className="w-32 object-cover aspect-video rounded-md shadow-sm flex-shrink-0 bg-gray-200" />
                                            <div className="flex-1">
                                                <p className="font-semibold text-oxford-blue group-hover:underline leading-tight">{video.title}</p>
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-500">No videos available for this unit. This may be due to the YouTube API not being configured.</p>
                            )}
                        </div>

                         <div className="border-t pt-6">
                            <h4 className="font-bold text-lg flex items-center mb-4"><Globe className="h-5 w-5 mr-2 text-gray-700"/>Class Notes</h4>
                             <ul className="list-disc pl-5 space-y-2">
                                {contentToRender.readingTopics.map((topic, i) => (
                                    <li key={i}>
                                        <button
                                           onClick={() => setActiveWikiTopic(topic)}
                                           className="text-oxford-blue hover:underline font-medium text-left"
                                        >
                                            {topic}
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                );
            case 'project':
                return (
                    <div className="space-y-4 prose max-w-none">
                         <h4 className="font-bold">Project Suggestion</h4>
                         <p>{contentToRender.projectSuggestion}</p>
                    </div>
                );
            case 'notes':
                 return (
                    <div>
                        <textarea
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            className="w-full h-64 p-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue"
                            placeholder="Type your personal notes for this unit here..."
                        ></textarea>
                    </div>
                );
            case 'exams':
                return (
                     <div className="space-y-3">
                        <p className="text-sm text-gray-600 mb-4">Here are the exams for the current semester ({semester.title}).</p>
                        {examsForSemester.map(examInfo => {
                           const exam = getExamForSemester(semester.semester, examInfo.type, examInfo.cost);
                           return (
                                <div key={exam.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-md border">
                                    <div>
                                        <p className="font-semibold text-gray-700">{exam.type}</p>
                                        <p className="text-xs text-gray-500">Cost: K{exam.cost.toLocaleString()}</p>
                                    </div>
                                    {getButtonForExam(exam)}
                                </div>
                           );
                        })}
                    </div>
                );
            default: return null;
        }
    }

    const tabs = [
        { id: 'lesson', label: 'Lesson Resources', icon: BookIcon },
        { id: 'project', label: 'Project', icon: FlaskConical },
        { id: 'notes', label: 'Notes', icon: NotebookText },
        { id: 'exams', label: 'Examinations', icon: Edit },
    ];

    return (
        <div className="bg-white p-6 rounded-xl shadow-lg relative">
             {playingVideo && (
                <div className="fixed inset-0 bg-black bg-opacity-80 flex items-center justify-center z-50 p-4" onClick={() => setPlayingVideo(null)}>
                    <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-between items-center pb-2">
                             <h3 className="text-white font-semibold truncate text-lg">{playingVideo.title}</h3>
                             <button onClick={() => setPlayingVideo(null)} className="text-white/70 hover:text-white transition-colors" aria-label="Close video player">
                                <X className="h-8 w-8" />
                            </button>
                        </div>
                        <div className="aspect-video bg-black rounded-lg shadow-2xl overflow-hidden">
                            <YouTubePlayer videoId={playingVideo.id} />
                        </div>
                    </div>
                </div>
            )}
             {activeWikiTopic && (
                <WikiViewer topic={activeWikiTopic} onClose={() => setActiveWikiTopic(null)} />
            )}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-4 border-b pb-4 gap-4">
                <div className="flex-grow">
                    <h3 className="text-xl font-bold text-oxford-blue">{unit.title}</h3>
                    <p className="text-sm text-gray-500">{unit.description}</p>
                </div>
                <div className="flex items-center space-x-3 flex-shrink-0">
                    {isUnitCompleted ? (
                        <span className="flex items-center text-sm font-semibold text-green-600 bg-green-100 px-3 py-1.5 rounded-full">
                            <CheckCircle className="h-5 w-5 mr-2" />
                            Unit Completed
                        </span>
                    ) : (
                        <button
                            onClick={() => onMarkAsComplete(semester, unit)}
                            className="flex items-center bg-green-600 text-white hover:bg-green-700 transition-colors duration-300 font-semibold py-1.5 px-3 rounded-lg shadow text-sm"
                        >
                            <CheckCircle className="h-5 w-5 mr-2" />
                            Mark as Complete
                        </button>
                    )}
                    <button onClick={onBack} className="flex items-center text-sm font-semibold text-oxford-blue hover:underline">
                        <ArrowLeft className="h-4 w-4 mr-1" />
                        Back to Curriculum
                    </button>
                </div>
            </div>

            <div className="border-b border-gray-200 mb-4">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`${
                                activeTab === tab.id
                                ? 'border-oxford-blue text-oxford-blue'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            } whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm flex items-center`}
                            aria-current={activeTab === tab.id ? 'page' : undefined}
                        >
                            <tab.icon className="h-5 w-5 mr-2" />
                            {tab.label}
                        </button>
                    ))}
                </nav>
            </div>

            <div className="min-h-[20rem]">
                {renderContent()}
            </div>
        </div>
    );
};

export default LearningModule;
