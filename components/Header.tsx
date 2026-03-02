
import React from 'react';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useAuth } from '../hooks/useAuth';
import { LogOut } from 'lucide-react';

const Header: React.FC = () => {
  const { userData } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Error signing out: ", error);
    }
  };

  return (
    <header className="bg-oxford-blue text-white shadow-lg">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          <h1 className="text-xl sm:text-2xl font-bold text-oxford-gold">Oxford Home Study Portal</h1>
          <div className="flex items-center space-x-4">
            {userData && <span className="hidden sm:block text-sm">{userData.email}</span>}
            <button
              onClick={handleLogout}
              className="flex items-center bg-white text-oxford-blue hover:bg-gray-200 transition-colors duration-300 font-semibold py-2 px-4 rounded-lg shadow"
              aria-label="Logout"
            >
              <LogOut className="h-5 w-5 mr-2" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
