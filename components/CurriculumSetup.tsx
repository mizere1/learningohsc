import React, { useState, FormEvent } from 'react';
import { BrainCircuit, Zap } from 'lucide-react';

interface CurriculumSetupProps {
  onGenerate: (programLevel: string, fieldOfStudy: string, pacingMode: string) => void;
  error: string;
}

const CurriculumSetup: React.FC<CurriculumSetupProps> = ({ onGenerate, error }) => {
  const [programLevel, setProgramLevel] = useState('Certificate');
  const [fieldOfStudy, setFieldOfStudy] = useState('');
  const [pacingMode, setPacingMode] = useState('Traditional');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (fieldOfStudy.trim()) {
      onGenerate(programLevel, fieldOfStudy, pacingMode);
    }
  };

  return (
    <div className="text-center">
      <div className="inline-block bg-oxford-blue p-3 rounded-full mb-4">
        <BrainCircuit className="h-10 w-10 text-oxford-gold" />
      </div>
      <h4 className="text-xl font-bold text-oxford-blue">Create Your AI-Powered Learning Plan</h4>
      <p className="text-gray-600 mt-2 mb-6 max-w-lg mx-auto">Tell us what you want to learn, and our AI will generate a personalized curriculum just for you.</p>

      {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative mb-4" role="alert">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-4 text-left max-w-md mx-auto">
        <div>
          <label htmlFor="program-level" className="text-sm font-medium text-gray-700 block mb-1">Program Level</label>
          <select id="program-level" value={programLevel} onChange={e => setProgramLevel(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue">
            <option>Certificate</option>
            <option>Diploma</option>
            <option>Degree</option>
            <option>Masters</option>
            <option>PhD</option>
          </select>
        </div>
        <div>
          <label htmlFor="field-of-study" className="text-sm font-medium text-gray-700 block mb-1">Field of Study</label>
          <input
            id="field-of-study"
            type="text"
            value={fieldOfStudy}
            onChange={e => setFieldOfStudy(e.target.value)}
            placeholder="e.g., Quantum Computing, Digital Marketing"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue"
            required
          />
        </div>
        <div>
          <label htmlFor="pacing-mode" className="text-sm font-medium text-gray-700 block mb-1">Pacing Mode</label>
          <select id="pacing-mode" value={pacingMode} onChange={e => setPacingMode(e.target.value)} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue">
            <option>Traditional (Time-based)</option>
            <option>Self-Directed (Goal-based)</option>
          </select>
        </div>
        <button
          type="submit"
          className="w-full bg-oxford-gold text-oxford-blue font-bold py-3 px-4 rounded-lg hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-oxford-gold flex justify-center items-center"
        >
          <Zap className="h-5 w-5 mr-2" />
          Generate Plan
        </button>
      </form>
    </div>
  );
};

export default CurriculumSetup;
