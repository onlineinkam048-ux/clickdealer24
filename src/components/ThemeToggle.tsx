import React, { useState, useEffect } from 'react';
import { Cloud, Sun } from 'lucide-react';

export const ThemeToggle: React.FC = () => {
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'light') {
      setIsDarkMode(false);
      document.body.classList.add('light-mode');
    } else {
      setIsDarkMode(true);
      document.body.classList.remove('light-mode');
    }
  }, []);

  const toggleTheme = () => {
    const newMode = !isDarkMode;
    setIsDarkMode(newMode);
    if (newMode) {
      document.body.classList.remove('light-mode');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.add('light-mode');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <button
      onClick={toggleTheme}
      className={`flex items-center p-1 rounded-full w-14 h-7 relative transition-all duration-300 shrink-0 ${
        isDarkMode ? 'bg-indigo-900 border border-indigo-700' : 'bg-blue-200 border border-blue-300'
      }`}
      title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
    >
      <div
        className={`absolute top-1 w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300 ${
          isDarkMode ? 'left-1 bg-indigo-700' : 'left-8 bg-yellow-400'
        }`}
      >
        {isDarkMode ? <Cloud className="w-3 h-3 text-indigo-200" /> : <Sun className="w-3 h-3 text-white" />}
      </div>
    </button>
  );
};
