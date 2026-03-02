
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { collection, getDocs, query, updateDoc, doc, where, deleteDoc, writeBatch } from 'firebase/firestore';
import { db } from '../services/firebase';
import type { UserData, ExamAttempt, UnitProgress } from '../types';
import Header from './Header';
import Spinner from './Spinner';
import { Users, Check, Clock, Edit, BookCheck, Award, DollarSign, Save, ArrowUpDown, ArrowUp, ArrowDown, Lock, Unlock } from 'lucide-react';
import GradeEntryModal from './GradeEntryModal';

interface ExamRequest extends ExamAttempt {
    userEmail: string;
    userId: string;
}

interface UnitRequest extends UnitProgress {
    userEmail: string;
    userId: string;
}

type SortField = 'email' | 'feeBalance' | 'approved';

const AdminDashboard: React.FC = () => {
  const [learners, setLearners] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState<'all' | 'approved' | 'pending' | 'blocked'>('all');
  const [activeTab, setActiveTab] = useState<'learners' | 'exams' | 'units'>('learners');

  // Sorting state
  const [sortField, setSortField] = useState<SortField>('email');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const [examRequests, setExamRequests] = useState<ExamRequest[]>([]);
  const [loadingExams, setLoadingExams] = useState(true);

  const [unitRequests, setUnitRequests] = useState<UnitRequest[]>([]);
  const [loadingUnits, setLoadingUnits] = useState(true);

  const [isGradeModalOpen, setIsGradeModalOpen] = useState(false);
  const [editingLearner, setEditingLearner] = useState<UserData | null>(null);

  // Fee Editing State
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [feeEditLearner, setFeeEditLearner] = useState<UserData | null>(null);
  const [newFeeBalance, setNewFeeBalance] = useState<string>('');

  const fetchLearners = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const usersCollection = collection(db, 'users');
      const q = query(usersCollection, where("role", "==", "learner"));
      const querySnapshot = await getDocs(q);
      const learnersData = querySnapshot.docs.map(doc => doc.data() as UserData);
      setLearners(learnersData);
    } catch (err) {
      setError('Failed to fetch learners data.');
      console.error(err);
    }
    setLoading(false);
  }, []);

  const fetchExamRequests = useCallback(async () => {
      setLoadingExams(true);
      setError('');
      try {
          const requestsCollection = collection(db, 'examApprovals');
          const q = query(requestsCollection, where('status', '==', 'pending_approval'));
          const querySnapshot = await getDocs(q);
          const requests = querySnapshot.docs.map(doc => doc.data() as ExamRequest);
          setExamRequests(requests);
      } catch (err) {
          setError('Failed to fetch exam approval requests.');
          console.error(err);
      }
      setLoadingExams(false);
  }, []);

  const fetchUnitRequests = useCallback(async () => {
      setLoadingUnits(true);
      setError('');
      try {
          const requestsCollection = collection(db, 'unitApprovals');
          const q = query(requestsCollection, where('status', '==', 'pending_approval'));
          const querySnapshot = await getDocs(q);
          const requests = querySnapshot.docs.map(doc => doc.data() as UnitRequest);
          setUnitRequests(requests);
      } catch (err) {
          setError('Failed to fetch unit approval requests.');
          console.error(err);
      }
      setLoadingUnits(false);
  }, []);


  useEffect(() => {
    if (activeTab === 'learners') {
        fetchLearners();
    } else if (activeTab === 'exams') {
        fetchExamRequests();
    } else if (activeTab === 'units') {
        fetchUnitRequests();
    }
  }, [activeTab, fetchLearners, fetchExamRequests, fetchUnitRequests]);

  const handleApproveLearner = async (uid: string) => {
    try {
      const userDoc = doc(db, 'users', uid);
      await updateDoc(userDoc, { approved: true });
      setLearners(prevLearners =>
        prevLearners.map(learner =>
          learner.uid === uid ? { ...learner, approved: true } : learner
        )
      );
    } catch (err) {
      setError('Failed to approve learner.');
      console.error(err);
    }
  };

  const handleApproveExam = async (userId: string, examId: string) => {
    try {
        const examRef = doc(db, 'users', userId, 'exams', examId);
        await updateDoc(examRef, { status: 'ready_to_take' });

        const approvalRef = doc(db, 'examApprovals', examId);
        await deleteDoc(approvalRef);

        setExamRequests(prev => prev.filter(req => req.id !== examId));
    } catch(err) {
        setError('Failed to approve exam.');
        console.error(err);
    }
  };

  const handleApproveUnit = async (userId: string, unitId: string) => {
    try {
        const unitRef = doc(db, 'users', userId, 'units', unitId);
        await updateDoc(unitRef, { status: 'approved' });

        const approvalRef = doc(db, 'unitApprovals', unitId);
        await deleteDoc(approvalRef);

        setUnitRequests(prev => prev.filter(req => !(req.userId === userId && req.id === unitId)));
    } catch(err) {
        setError('Failed to approve unit.');
        console.error(err);
    }
  };

  const handleOpenGradeModal = (learner: UserData) => {
      setEditingLearner(learner);
      setIsGradeModalOpen(true);
  };

  const handleCloseGradeModal = () => {
      setEditingLearner(null);
      setIsGradeModalOpen(false);
  };

  const handleSaveGrades = async (learnerId: string, grades: { [examId: string]: { score: number | string } }) => {
      try {
          const batch = writeBatch(db);
          Object.entries(grades).forEach(([examId, gradeInfo]) => {
              const score = Number(gradeInfo.score);
              if (!isNaN(score) && score >= 0 && score <= 100) {
                  const examRef = doc(db, 'users', learnerId, 'exams', examId);
                  batch.update(examRef, { score: score, status: 'completed' });
              }
          });
          await batch.commit();
          alert('Grades saved successfully!');
          handleCloseGradeModal();
      } catch (err) {
          setError('Failed to save grades.');
          console.error(err);
      }
  };

  const handleOpenFeeModal = (learner: UserData) => {
      setFeeEditLearner(learner);
      setNewFeeBalance(learner.feeBalance.toString());
      setIsFeeModalOpen(true);
  };

  const handleCloseFeeModal = () => {
      setFeeEditLearner(null);
      setIsFeeModalOpen(false);
  };

  const handleSaveFee = async () => {
      if (!feeEditLearner) return;
      const amount = parseFloat(newFeeBalance);
      if (isNaN(amount)) {
          alert("Please enter a valid number");
          return;
      }

      try {
          const userRef = doc(db, 'users', feeEditLearner.uid);
          await updateDoc(userRef, { feeBalance: amount });

          setLearners(prev => prev.map(l => l.uid === feeEditLearner.uid ? { ...l, feeBalance: amount } : l));
          handleCloseFeeModal();
      } catch (err) {
          console.error("Failed to update fee", err);
          setError('Failed to update fee balance.');
      }
  };

  const handleSort = (field: SortField) => {
      if (sortField === field) {
          setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
      } else {
          setSortField(field);
          setSortDirection('asc');
      }
  };

  const getSortIcon = (field: SortField) => {
      if (sortField !== field) return <ArrowUpDown className="h-4 w-4 ml-1 text-gray-400" />;
      return sortDirection === 'asc' ? <ArrowUp className="h-4 w-4 ml-1 text-oxford-blue" /> : <ArrowDown className="h-4 w-4 ml-1 text-oxford-blue" />;
  };


  const filteredAndSortedLearners = useMemo(() => {
    let result = learners.filter(learner => {
        if (filter === 'approved') return learner.approved;
        if (filter === 'pending') return !learner.approved;
        // Updated blocked filter to exactly 90,000
        if (filter === 'blocked') return learner.feeBalance === 90000;
        return true;
    });

    result.sort((a, b) => {
        const valA = a[sortField];
        const valB = b[sortField];

        if (valA < valB) return sortDirection === 'asc' ? -1 : 1;
        if (valA > valB) return sortDirection === 'asc' ? 1 : -1;
        return 0;
    });

    return result;

  }, [learners, filter, sortField, sortDirection]);

  const renderLearnerManagement = () => (
    <>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 border-b border-gray-200 gap-4">
        <h3 className="text-xl font-semibold text-gray-800 flex items-center">
          <Users className="h-6 w-6 mr-3 text-oxford-blue" />
          Learner Management ({filteredAndSortedLearners.length})
        </h3>
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 items-start sm:items-center">
             <div className="flex space-x-2 bg-gray-200 p-1 rounded-lg">
                 <button onClick={() => setFilter('all')} className={`px-3 py-1 text-sm font-medium rounded-md ${filter === 'all' ? 'bg-oxford-blue text-white' : 'text-gray-600'}`}>All</button>
                 <button onClick={() => setFilter('pending')} className={`px-3 py-1 text-sm font-medium rounded-md ${filter === 'pending' ? 'bg-oxford-blue text-white' : 'text-gray-600'}`}>Pending</button>
                 <button onClick={() => setFilter('approved')} className={`px-3 py-1 text-sm font-medium rounded-md ${filter === 'approved' ? 'bg-oxford-blue text-white' : 'text-gray-600'}`}>Approved</button>
                 <button onClick={() => setFilter('blocked')} className={`px-3 py-1 text-sm font-medium rounded-md ${filter === 'blocked' ? 'bg-red-600 text-white' : 'text-gray-600'}`}>Blocked</button>
              </div>
        </div>
      </div>
      {loading ? (
        <div className="flex justify-center items-center p-12"><Spinner /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
             <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('email')}>
                        <div className="flex items-center">Email {getSortIcon('email')}</div>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('approved')}>
                         <div className="flex items-center">Approval {getSortIcon('approved')}</div>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100" onClick={() => handleSort('feeBalance')}>
                        <div className="flex items-center">Fee Balance {getSortIcon('feeBalance')}</div>
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Login Access</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Grades</th>
                  </tr>
                </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAndSortedLearners.length > 0 ? filteredAndSortedLearners.map(learner => (
                <tr key={learner.uid}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{learner.email}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {learner.approved ? (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                        <Check className="h-3 w-3 mr-1"/> Approved
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                        <Clock className="h-3 w-3 mr-1"/> Pending
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      <div className="flex items-center">
                          <span className={`mr-2 font-mono ${learner.feeBalance === 90000 ? 'text-red-600 font-bold' : 'text-green-600'}`}>
                            K{learner.feeBalance?.toLocaleString()}
                          </span>
                          <button onClick={() => handleOpenFeeModal(learner)} className="text-gray-400 hover:text-oxford-blue" title="Edit Balance / Block / Unblock">
                              <Edit className="h-4 w-4" />
                          </button>
                      </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                      {learner.feeBalance === 90000 ? (
                          <div className="flex items-center text-red-600 font-semibold text-xs border border-red-200 bg-red-50 px-3 py-1 rounded-full w-fit">
                              <Lock className="h-3 w-3 mr-1" />
                              Blocked (90k)
                          </div>
                      ) : (
                          <div className="flex items-center text-green-600 font-semibold text-xs border border-green-200 bg-green-50 px-3 py-1 rounded-full w-fit">
                              <Unlock className="h-3 w-3 mr-1" />
                              Allowed
                          </div>
                      )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    {!learner.approved && (
                      <button
                        onClick={() => handleApproveLearner(learner.uid)}
                        className="bg-green-600 text-white hover:bg-green-700 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center text-xs"
                      >
                        <Check className="h-4 w-4 mr-1"/> Approve
                      </button>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleOpenGradeModal(learner)}
                      className="bg-oxford-blue text-white hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center text-xs"
                    >
                      <Award className="h-4 w-4 mr-1"/> Edit Grades
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="text-center py-10 text-gray-500">No learners found for this filter.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  const renderExamApprovals = () => (
     <>
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-xl font-semibold text-gray-800 flex items-center">
          <Edit className="h-6 w-6 mr-3 text-oxford-blue" />
          Exam Approvals ({examRequests.length})
        </h3>
      </div>
      {loadingExams ? (
        <div className="flex justify-center items-center p-12"><Spinner /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
             <thead className="bg-gray-50">
                <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Learner Email</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Exam</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Cost</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {examRequests.length > 0 ? examRequests.map(req => (
                <tr key={req.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{req.userEmail}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{`Semester ${req.semester} - ${req.type}`}</td>
                   <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">K{req.cost.toLocaleString()}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleApproveExam(req.userId, req.id)}
                      className="bg-green-600 text-white hover:bg-green-700 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center text-xs"
                    >
                      <Check className="h-4 w-4 mr-1"/> Approve Exam
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={4} className="text-center py-10 text-gray-500">No pending exam approvals.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  const renderUnitApprovals = () => (
     <>
      <div className="p-6 border-b border-gray-200">
        <h3 className="text-xl font-semibold text-gray-800 flex items-center">
          <BookCheck className="h-6 w-6 mr-3 text-oxford-blue" />
          Unit Approvals ({unitRequests.length})
        </h3>
      </div>
      {loadingUnits ? (
        <div className="flex justify-center items-center p-12"><Spinner /></div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
             <thead className="bg-gray-50">
                <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Learner Email</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Unit</th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {unitRequests.length > 0 ? unitRequests.map(req => (
                <tr key={req.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{req.userEmail}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">{`S${req.semester} U${req.unit}: ${req.title}`}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button
                      onClick={() => handleApproveUnit(req.userId, req.id)}
                      className="bg-green-600 text-white hover:bg-green-700 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center text-xs"
                    >
                      <Check className="h-4 w-4 mr-1"/> Approve Unit
                    </button>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={3} className="text-center py-10 text-gray-500">No pending unit approvals.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  return (
    <div className="min-h-screen bg-gray-100">
      <Header />
      <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <h2 className="text-3xl font-bold text-oxford-blue mb-6">Admin Dashboard</h2>

        {error && <div className="bg-red-100 text-red-700 p-4 rounded-lg mb-4">{error}</div>}

        <div className="mb-4 border-b border-gray-200">
            <nav className="-mb-px flex space-x-8" aria-label="Tabs">
                <button
                    onClick={() => setActiveTab('learners')}
                    className={`${activeTab === 'learners' ? 'border-oxford-blue text-oxford-blue' : 'border-transparent text-gray-500 hover:text-gray-700'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                >
                    Learner Management
                </button>
                <button
                    onClick={() => setActiveTab('exams')}
                    className={`${activeTab === 'exams' ? 'border-oxford-blue text-oxford-blue' : 'border-transparent text-gray-500 hover:text-gray-700'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                >
                    Exam Approvals
                </button>
                 <button
                    onClick={() => setActiveTab('units')}
                    className={`${activeTab === 'units' ? 'border-oxford-blue text-oxford-blue' : 'border-transparent text-gray-500 hover:text-gray-700'} whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm`}
                >
                    Unit Approvals
                </button>
            </nav>
        </div>

        <div className="bg-white rounded-xl shadow-lg overflow-hidden">
            {activeTab === 'learners' && renderLearnerManagement()}
            {activeTab === 'exams' && renderExamApprovals()}
            {activeTab === 'units' && renderUnitApprovals()}
        </div>
      </main>

      {/* Grade Entry Modal */}
      {isGradeModalOpen && editingLearner && (
        <GradeEntryModal
            learner={editingLearner}
            isOpen={isGradeModalOpen}
            onClose={handleCloseGradeModal}
            onSave={handleSaveGrades}
        />
      )}

      {/* Fee Edit Modal */}
      {isFeeModalOpen && feeEditLearner && (
          <div className="relative z-20" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"></div>
            <div className="fixed inset-0 z-20 overflow-y-auto">
                <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                    <div className="relative transform overflow-hidden rounded-lg bg-white text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-md">
                        <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                            <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">Edit Fee Balance for {feeEditLearner.email}</h3>
                            <p className="text-sm text-gray-500 mb-4">Set balance to <strong>exactly 90,000</strong> to block login. Any other amount allows login.</p>
                            <div className="mt-2">
                                <label htmlFor="fee-balance" className="block text-sm font-medium text-gray-700">Fee Balance (K)</label>
                                <div className="mt-1 relative rounded-md shadow-sm">
                                    <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                        <DollarSign className="h-5 w-5 text-gray-400" aria-hidden="true" />
                                    </div>
                                    <input
                                        type="number"
                                        name="fee-balance"
                                        id="fee-balance"
                                        className="block w-full rounded-md border-gray-300 pl-10 focus:border-oxford-blue focus:ring-oxford-blue sm:text-sm py-2 border"
                                        value={newFeeBalance}
                                        onChange={(e) => setNewFeeBalance(e.target.value)}
                                    />
                                </div>
                            </div>
                            <div className="mt-4 flex justify-between">
                                <button
                                    type="button"
                                    onClick={() => setNewFeeBalance("0")}
                                    className="text-xs bg-green-50 text-green-700 px-2 py-1 rounded border border-green-200 hover:bg-green-100"
                                >
                                    Clear Balance (0)
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setNewFeeBalance("90000")}
                                    className="text-xs bg-red-50 text-red-700 px-2 py-1 rounded border border-red-200 hover:bg-red-100"
                                >
                                    Set Block Limit (90k)
                                </button>
                            </div>
                        </div>
                         <div className="bg-gray-50 px-4 py-3 sm:flex sm:flex-row-reverse sm:px-6">
                            <button
                                type="button"
                                className="inline-flex w-full justify-center rounded-md border border-transparent bg-oxford-blue px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-oxford-blue focus:ring-offset-2 sm:ml-3 sm:w-auto sm:text-sm"
                                onClick={handleSaveFee}
                            >
                                <Save className="h-4 w-4 mr-2"/> Save
                            </button>
                            <button
                                type="button"
                                className="mt-3 inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:mt-0 sm:w-auto sm:text-sm"
                                onClick={handleCloseFeeModal}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            </div>
          </div>
      )}
    </div>
  );
};

export default AdminDashboard;
