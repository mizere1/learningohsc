
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import type { UserData } from '../types';
import { BookOpen } from 'lucide-react';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Sanitize email input
    const sanitizedEmail = email.trim();

    try {
      const userCredential = await signInWithEmailAndPassword(auth, sanitizedEmail, password);

      // Strict Fee Balance Check
      const userRef = doc(db, 'users', userCredential.user.uid);
      const docSnap = await getDoc(userRef);

      if (docSnap.exists()) {
        const userData = docSnap.data() as UserData;

        // ADMINS override all checks.
        // LEARNERS must have balance EXACTLY 90,000 to be blocked.
        if (userData.role !== 'admin' && userData.feeBalance === 90000) {
          await signOut(auth);
          setError('You cannot log in because of the balance. Please contact the admin to assist');
          setLoading(false);
          return;
        }
      }

      navigate('/');
    } catch (err: any) {
      console.error("Login Error:", err);
      if (err.code === 'auth/invalid-credential') {
        setError('Invalid email or password. Please try again.');
      } else if (err.code === 'auth/user-not-found') {
        setError('No account found with this email.');
      } else if (err.code === 'auth/wrong-password') {
        setError('Incorrect password.');
      } else if (err.code === 'auth/too-many-requests') {
        setError('Access disabled due to many failed attempts. Reset your password or try again later.');
      } else {
        setError('Failed to log in. Please check your credentials.');
      }
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8 space-y-6">
        <div className="text-center">
          <div className="inline-block bg-oxford-blue p-3 rounded-full mb-4">
            <BookOpen className="h-8 w-8 text-oxford-gold" />
          </div>
          <h1 className="text-3xl font-bold text-oxford-blue">Welcome Back</h1>
          <p className="text-gray-600 mt-2">Log in to your Oxford Home Study account</p>
        </div>

        {error && <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg relative" role="alert">{error}</div>}

        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="text-sm font-medium text-gray-700 block">Email Address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue"
              required
            />
          </div>
          <div>
            <label htmlFor="password-login" className="text-sm font-medium text-gray-700 block">Password</label>
            <input
              id="password-login"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-oxford-blue focus:border-oxford-blue"
              required
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-oxford-blue text-white font-bold py-3 px-4 rounded-lg hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-oxford-blue disabled:bg-opacity-50 flex justify-center items-center"
          >
            {loading ? 'Logging in...' : 'Log In'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-600">
          Don't have an account? <Link to="/signup" className="font-medium text-oxford-blue hover:underline">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
