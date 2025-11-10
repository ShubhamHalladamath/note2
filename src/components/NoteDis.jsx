import React, { useState, useRef } from "react";
import NoteDisplay from "./NoteDisplay";
import DOMPurify from "dompurify";
import { saveNotes } from "../api";

const NotesDisplay = ({ note }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [htmlContent, setHtmlContent] = useState("");
  const editableRef = useRef(null);
  const [isDark , setDark] = useState(true);
  if (!note)
    return (
      // 🎨 CSS Update: Dark background and grey text for no-note message
      <div className="flex flex-col items-center justify-center h-full text-gray-500 bg-gray-950 flex-1">
        <div className="text-4xl mb-3">💬</div>
        <p>Select a note from the left panel to view its content</p>
      </div>
    );

  // 🧠 Handle Edit / Save Toggle (Functionality remains the same)
  const handleEditToggle = async () => {
    if (isEditing) {
      // Save Mode
      const rawHtml = editableRef.current.innerHTML;
      const safeHtml = DOMPurify.sanitize(rawHtml);
      setHtmlContent(safeHtml);
      console.log("📝 Edited HTML:", safeHtml);

      try {
        const dataId = note.dataList?.[0]?.id;
        if (!dataId) throw new Error("No data ID found to save notes");
        await saveNotes({ id: dataId, htmlCode: safeHtml });
        alert("✅ Notes saved successfully!");
      } catch (error) {
        console.error("Error saving notes:", error);
        alert("❌ Failed to save notes");
      }
    } else {
      // Edit Mode: Combine all chunks
      const combinedHtml = note.dataList.map((chunk) => chunk.htmlCode).join("<br><br>");
      setHtmlContent(combinedHtml);
    }
    setIsEditing((prev) => !prev);
  };

  // 🪄 Execute rich-text command (Functionality remains the same)
  const execCommand = (command, value = null) => {
    document.execCommand(command, false, value);
  };

  // 🖼️ Add image by prompting for URL (Functionality remains the same)
  const handleAddImage = () => {
    const url = prompt("Enter image URL:");
    if (url) {
      execCommand("insertImage", url);
    }
  };
  const handleToggle = () => {
      setDark ((isDark) ? false : true);
  }

  return (
    // 🎨 CSS Update: Main container uses dark background from NotesList parent
    <div className="flex-1 bg-grey-950 overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6 border-b-2 border-gray-700 pb-2">
          <h2 className="text-2xl font-bold text-gray-100">{note.name}</h2> {/* Dark text color changed */}
          
          <button
            onClick={handleEditToggle}
            className={`px-4 py-2 rounded-md text-sm font-semibold transition shadow-lg ${
              isEditing
                // 🎨 Edit/Save button color adjusted for dark theme (green/blue accent)
                ? "bg-green-500 hover:bg-green-600 text-black"
                : "bg-blue-600 hover:bg-blue-700 text-white"
            }`}
          >
            {isEditing ? "💾 Save" : "✏️ Edit"}
          </button>
        </div>

        {/* ✨ Toolbar (only visible in edit mode) */}
        {isEditing && (
          // 🎨 CSS Update: Dark theme toolbar buttons
          <div className="flex items-center gap-2 mb-3 bg-gray-800 p-2 rounded-lg shadow-md">
            <button
              onClick={() => execCommand("bold")}
              className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm font-semibold text-gray-200"
              title="Bold (Ctrl+B)"
            >
              <b>B</b>
            </button>

            <button
              onClick={() => execCommand("italic")}
              className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm italic text-gray-200"
              title="Italic (Ctrl+I)"
            >
              I
            </button>

            <button
              onClick={handleAddImage}
              className="px-3 py-1 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-200"
              title="Insert Image by URL"
            >
              🖼️ Image
            </button>
          </div>
        )}

        {/* Editable / Read-only Area */}
        {isEditing ? (
          <>
            {/* 🎨 CSS Update: Editable area styled for dark mode */}
            <div
              ref={editableRef}
              contentEditable
              suppressContentEditableWarning
              className="prose border border-gray-700 bg-gray-900 text-gray-200 shadow-inner p-4 rounded-md focus:outline-none focus:border-green-500"
              style={{ minHeight: "70vh", cursor: "text" }}
              dangerouslySetInnerHTML={{ __html: htmlContent }}
            />
            <p className="text-sm text-gray-500 mt-4">
              💡 <b>Edit Mode:</b> Click anywhere to type. Use toolbar buttons for formatting or images.
            </p>
          </>
        ) : (
          // Read-only Mode (NoteDisplay will apply text-gray-200)
          <div className="space-y-4">
           
            {note.dataList.map((chunk) => (
               
              <NoteDisplay key={chunk.id} htmlContent={chunk.htmlCode} instant />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default NotesDisplay;