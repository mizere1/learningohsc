import React from 'react';
import type { ExamAttempt } from '../types';
import { X, CreditCard, Clock, MessageSquare } from 'lucide-react';

interface ExamModalProps {
    exam: ExamAttempt;
    onClose: () => void;
    onConfirmPayment: (exam: ExamAttempt) => void;
}

const ExamModal: React.FC<ExamModalProps> = ({ exam, onClose, onConfirmPayment }) => {

    const renderContent = () => {
        switch(exam.status) {
            case 'locked':
            case 'pending_payment':
                return (
                    <>
                        <div className="text-center">
                            <CreditCard className="mx-auto h-12 w-12 text-oxford-blue" />
                            <h3 className="mt-4 text-lg font-medium leading-6 text-gray-900" id="modal-title">
                                Pay for Exam
                            </h3>
                            <div className="mt-2">
                                <p className="text-sm text-gray-500">
                                    To take the "{exam.type}", you need to pay the exam fee.
                                </p>
                                <p className="text-2xl font-bold text-oxford-blue mt-4">
                                    Cost: K{exam.cost.toLocaleString()}
                                </p>
                                <p className="text-xs text-gray-400 mt-1">
                                    This amount will be added to your outstanding fee balance.
                                </p>
                            </div>
                        </div>
                        <div className="mt-5 sm:mt-6">
                            <button
                                type="button"
                                className="inline-flex w-full justify-center rounded-md border border-transparent bg-oxford-blue px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-oxford-blue focus:ring-offset-2 sm:text-sm"
                                onClick={() => onConfirmPayment(exam)}
                            >
                                Confirm Payment & Request Approval
                            </button>
                        </div>
                    </>
                );
            case 'pending_approval':
                 return (
                    <div className="text-center">
                        <Clock className="mx-auto h-12 w-12 text-yellow-500" />
                        <h3 className="mt-4 text-lg font-medium leading-6 text-gray-900">
                            Pending Approval
                        </h3>
                        <p className="mt-2 text-sm text-gray-500">
                            Your payment has been received. An administrator will review your request shortly. You can take the exam once it's approved.
                        </p>
                    </div>
                );
             case 'ready_to_take':
                 return (
                    <div className="text-center">
                        <MessageSquare className="mx-auto h-12 w-12 text-green-500" />
                        <h3 className="mt-4 text-lg font-medium leading-6 text-gray-900">
                            Schedule Your Exam
                        </h3>
                        <div className="mt-2 text-sm text-gray-600 bg-green-50 p-4 rounded-lg">
                           <p>Your exam "{exam.type}" is approved and ready.</p>
                           <p className="mt-2">
                               Please contact us on WhatsApp to schedule your exam time:
                           </p>
                           <p className="font-bold text-lg text-green-800 mt-2">
                               +265996982449
                           </p>
                        </div>
                         <div className="mt-5 sm:mt-6">
                            <button
                                type="button"
                                className="inline-flex w-full justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-base font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-oxford-blue focus:ring-offset-2 sm:text-sm"
                                onClick={onClose}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                );
            default:
                return <p>Unknown exam status.</p>;
        }
    }

    return (
        <div className="relative z-10" aria-labelledby="modal-title" role="dialog" aria-modal="true">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity"></div>
            <div className="fixed inset-0 z-10 overflow-y-auto">
                <div className="flex min-h-full items-end justify-center p-4 text-center sm:items-center sm:p-0">
                    <div className="relative transform overflow-hidden rounded-lg bg-white px-4 pt-5 pb-4 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-sm sm:p-6">
                        <div className="absolute top-0 right-0 hidden pt-4 pr-4 sm:block">
                            <button
                                type="button"
                                className="rounded-md bg-white text-gray-400 hover:text-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                                onClick={onClose}
                            >
                                <span className="sr-only">Close</span>
                                <X className="h-6 w-6" aria-hidden="true" />
                            </button>
                        </div>
                        {renderContent()}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ExamModal;