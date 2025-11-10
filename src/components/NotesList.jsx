import React, { useState, useContext } from "react";
import { AuthContext } from "../context/AuthContext";
import { loginUser } from "../api";
import NotesSidebar from "./NotesSideBar";
import NotesDisplay from "./NoteDis";

const NotesList = () => {
  const { user, login } = useContext(AuthContext);
  const [selectedNote, setSelectedNote] = useState(null);
  const [loading, setLoading] = useState(false);

  // Fallback for unauthenticated users
  if (!user) return <p className="text-center mt-10 text-gray-400">⚠️ Please log in first to view your notes.</p>;

  // 🔁 Refresh handler (Logic remains identical)
  const handleRefresh = async () => {
    try {
      setLoading(true);

      if (!user.username || !user.password) {
        alert("Missing saved credentials. Please log in again.");
        return;
      }

      // 🔄 Call backend again with saved credentials
      const updatedUser = await loginUser(user.username, user.password);
      
      // ✅ Update both localStorage + context
      login(updatedUser);

      alert("✅ Notes refreshed!");
    } catch (err) {
      console.error("Refresh failed:", err);
      alert("❌ Failed to refresh. Please log in again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    // 🎨 Template: Deep background (black/gray-950) and full height container
    <div className="flex flex-col h-[90vh] bg-gray-950 text-gray-100">
      
      {/* Top Bar (Header) - Green/Black Aesthetic */}
      <div className="flex justify-between items-center px-8 py-4 bg-gray-900 border-b border-gray-800 shadow-lg">
        <h2 className="text-xl font-bold text-gray-200 flex items-center">
          <span className="mr-2 text-green-500">📓</span>
          Notes Library
        </h2>
        
        {/* Refresh Button - Green Accent */}
        <button
          onClick={handleRefresh}
          className={`px-5 py-2 rounded-lg font-bold transition-all text-sm shadow-lg ${
            loading
              ? "bg-gray-700 text-gray-400 cursor-not-allowed shadow-none"
              : "bg-green-500 text-black hover:bg-green-400 active:bg-green-600" 
          }`}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "🔁 Refresh Notes"}
        </button>
        <span className="text-sm text-gray-500 ml-4">User: {user.username}</span>
      </div>

      {/* Main Section - Flex layout for Sidebar and Display */}
      <div className="flex flex-1 overflow-hidden">
        {/* NOTE: You must ensure NotesSidebar and NotesDisplay components are styled internally
           to match this green/black template (e.g., sidebar bg-gray-800, list item bg-green-600 on select) */}
        <NotesSidebar
          notes={user.notesList}
          selectedNote={selectedNote}
          onSelect={setSelectedNote}
        />
        <NotesDisplay note={selectedNote} />
      </div>
    </div>
  );
};

export default NotesList;