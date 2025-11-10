import React from "react";
import { getUser, logoutUser } from "../utils/auth";
import { useNavigate, useLocation } from "react-router-dom"; // 👈 Import useLocation

const Navbar = () => {
  const user = getUser();
  const navigate = useNavigate();
  const location = useLocation(); // 👈 Get the current path

  const handleLogout = () => {
    logoutUser();
    navigate("/login");
  };

  // Determine the active path for conditional styling
  const isGenerateActive = location.pathname === "/notes";
  const isLibraryActive = location.pathname === "/mynotes";

  // Base classes for the center buttons
  const baseButtonClasses = "flex items-center px-3 py-2 rounded-md text-lg transition duration-150 ease-in-out";

  return (
    <nav className="flex justify-between items-center bg-gray-800 text-white px-8 py-4 border-b border-gray-700">
      
      {/* "Study Notes AI" title on the left */}
      <h1 className="flex items-center font-bold text-2xl cursor-pointer" onClick={() => navigate("/notes")}>
        <span className="bg-green-500 w-4 h-4 mr-2 inline-block"></span>
        Learnify
      </h1>

      {/* Center section with "Generate" and "Library" buttons */}
      <div className="flex items-center gap-4">
        
        {/* "Generate" Button */}
        <button
          onClick={() => (user !== "") ? navigate("/notes") : navigate("/login")}
          // 👈 Conditional Class Application for "Generate"
          className={`${baseButtonClasses} ${
            isGenerateActive 
              ? "bg-green-500 text-black font-semibold" // Active style: Green
              : "text-gray-300 hover:text-white hover:bg-gray-700" // Inactive style
          }`}
        >
          <span className="mr-2">⚡</span>
          Generate
        </button>

        {/* "Library" Button */}
        <button
          onClick={() => navigate("/mynotes")}
          // 👈 Conditional Class Application for "Library"
          className={`${baseButtonClasses} ${
            isLibraryActive
              ? "bg-green-500 text-black font-semibold" // Active style: Green
              : "text-gray-300 hover:text-white hover:bg-gray-700" // Inactive style
          }`}
        >
          <span className="mr-2">📖</span>
          Library
        </button>
      </div>

      {/* Right section for User (No changes needed here) */}
      <div>
        {user ? (
          <div className="flex items-center gap-4">
            <div className="bg-gray-700 text-gray-300 px-4 py-2 rounded-full text-sm">
              User: {user.id || '17807151...'}
            </div>
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded-md text-sm"
            >
              Logout
            </button>
          </div>
        ) : (
          <button
            onClick={() => navigate("/login")}
            className="bg-gray-700 text-gray-300 px-4 py-2 rounded-full text-sm hover:bg-gray-600"
          >
            Login
          </button>
        )}
      </div>
    </nav>
  );
};

export default Navbar;