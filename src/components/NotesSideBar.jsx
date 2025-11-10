import React from "react";

const NotesSidebar = ({ notes, selectedNote, onSelect }) => {
  return (
    <div className="w-1/4 bg-gray-800 text-white p-4 overflow-y-auto rounded-r-xl">
      <h2 className="text-lg font-bold mb-4 border-b border-gray-600 pb-2">
        📚 My Notes
      </h2>
      {notes && notes.length > 0 ? (
        <ul className="space-y-2">
          {notes.map((note) => (
            <li
              key={note.id}
              onClick={() => onSelect(note)}
              className={`cursor-pointer p-3 rounded-lg transition-all ${
                selectedNote?.id === note.id
                  ? "bg-blue-600 text-white"
                  : "bg-gray-700 hover:bg-gray-600"
              }`}
            >
              {note.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-300">No notes available yet.</p>
      )}
    </div>
  );
};

export default NotesSidebar;
