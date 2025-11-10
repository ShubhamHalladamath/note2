import React, { useState, useEffect, useRef, useContext } from "react";
import { getNotes, getChunk } from "../api";
import NoteDisplay from "./NoteDisplay";
import { AuthContext } from "../context/AuthContext";

// --- Model Configuration Array (Define all available models here) ---
const MODEL_OPTIONS = [
  {
    type: "gemini",
    label: "Gemini 1.5 Flash (Google)",
    model: "gemini",
    modelName: "gemini-1.5-flash",
    baseUrl: "none",
    badge: "Fast",
  },
  {
    type: "gemma3",
    label: "Gemma 3 (Ollama)",
    model: "ollama",
    modelName: "gemma3:latest",
    baseUrl: "", // Will be filled by the user's Ollama URL input
    badge: "Local",
  },
  {
    type: "llama3",
    label: "Llama 3.2 (Ollama)",
    model: "ollama",
    modelName: "llama3.2:1b-instruct-q4_K_M",
    baseUrl: "", // Will be filled by the user's Ollama URL input
    badge: "Local",
  },
];

// --- ModelDropdown Component (The ChatGPT-like selector) ---
const ModelDropdown = ({
  selectedModel,
  setSelectedModel,
  ollamaUrl,
  setOllamaUrl,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close the dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownRef]);

  // Handler for model selection
  const handleSelect = (modelOption) => {
    setSelectedModel(modelOption);
    setIsOpen(false);
  };

  const isOllamaSelected = selectedModel.model === "ollama";
  
  // Style for the Ollama URL input to ensure borders are visible
  const ollamaInputStyle = "mt-4 w-full rounded-lg px-4 py-3 text-white placeholder-gray-400 bg-gray-900 border-2 border-gray-700 focus:border-purple-600 focus:outline-none transition-all duration-200 text-sm";


  return (
    <div className="relative z-20" ref={dropdownRef}>
      {/* Selector Button */}
      {/* 🎨 FIX: Changed text to white for better visibility */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center bg-gray-700 text-white px-3 py-1 rounded-full text-sm font-medium hover:bg-gray-600 transition-colors"
      >
        {selectedModel.label}
        <svg
          className={`w-4 h-4 ml-1 transform transition-transform ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          ></path>
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full mt-2 w-72 bg-gray-700 rounded-xl shadow-2xl p-2 border border-gray-600">
          <p className="text-xs text-gray-400 px-2 py-1 mb-1">Select a model</p>
          {MODEL_OPTIONS.map((modelOption) => (
            <button
              key={modelOption.type}
              onClick={() => handleSelect(modelOption)}
              className={`w-full text-left p-2 rounded-lg transition-colors ${
                selectedModel.type === modelOption.type
                  ? "bg-green-600 text-white hover:bg-green-500"
                  // 🎨 FIX: Ensured inactive text is clearly white/light gray
                  : "text-gray-100 hover:bg-gray-600" 
              }`}
            >
              <div className="font-semibold">{modelOption.label}</div>
              <div className="flex items-center text-xs mt-0.5">
                <span
                  className={`px-2 py-0.5 rounded-full ${
                    modelOption.badge === "Fast"
                      ? "bg-blue-800 text-blue-300"
                      : "bg-purple-800 text-purple-300"
                  } mr-2`}
                >
                  {modelOption.badge}
                </span>
                <span className="text-gray-400">
                  {modelOption.modelName}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Ollama URL Input (Conditionally rendered below the dropdown) */}
      {isOllamaSelected && (
        <input
          type="text"
          placeholder="Enter Ollama Base URL (e.g., http://localhost:11434)"
          value={ollamaUrl}
          onChange={(e) => setOllamaUrl(e.target.value)}
          className={ollamaInputStyle}
          required
        />
      )}
    </div>
  );
};

// --- NotesGenerator Component (The main parent) ---
const NotesGenerator = () => {
  const [url, setUrl] = useState("");
  const [summaryType, setSummaryType] = useState("medium");
  const [notesName, setNotesName] = useState("");
  const [loading, setLoading] = useState(false);
  const [chunksCount, setChunksCount] = useState(0);
  const [chunks, setChunks] = useState([]);
  const [displayQueue, setDisplayQueue] = useState([]);
  const [displayIndex, setDisplayIndex] = useState(0);
  const [darkMode, setDarkMode] = useState(true); 
  const fetchingRef = useRef(false);
  const [notesId, setNotesId] = useState(-1);
  const { user } = useContext(AuthContext);

  const [selectedModel, setSelectedModel] = useState(MODEL_OPTIONS[0]);
  const [ollamaUrl, setOllamaUrl] = useState("");

  const handleStart = async () => {
    try {
      if (selectedModel.model === "ollama" && !ollamaUrl) {
        alert("Please enter the Ollama Base URL.");
        return;
      }

      setLoading(true);
      setChunks([]);
      setDisplayQueue([]);
      setDisplayIndex(0);

      const modelDTO = {
        baseUrl: selectedModel.model === "ollama" ? ollamaUrl : "none",
        modelName: selectedModel.modelName,
        model: selectedModel.model,
      };

      const total = await getNotes(
        url,
        summaryType,
        notesName,
        user.id,
        modelDTO
      );

      fetchSequentialChunks(total.notesId, total.chunkSize);
      setNotesId(total.notesId);
      setChunksCount(total.chunkSize);
    } catch (err) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSequentialChunks = async (noteId, total) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    if (noteId == -1) {
      alert("Error");
      return;
    }

    for (let i = 0; i < total; i++) {
      const html = await getChunk(noteId, i);
      setChunks((prev) => [...prev, html]);
      setDisplayQueue((prev) => [...prev, html]);
    }

    fetchingRef.current = false;
  };

  const handleChunkDone = () => {
    setDisplayIndex((prev) => prev + 1);
  };

  const currentChunk = displayQueue[displayIndex] || null;

  const toggleTheme = () => {
    setDarkMode((prev) => !prev);
  };

  const inputStyle =
    "w-full rounded-lg px-4 py-3 text-white placeholder-gray-400 bg-gray-900 border-2 border-gray-700 focus:border-purple-600 focus:outline-none transition-all duration-200";

  return (
    <div
      className={`min-h-screen flex flex-col items-center py-10 transition-colors duration-300 bg-gray-900 text-gray-100`}
    >
      

      {/* --- Model Selector and Input Section Wrapper --- */}
      <div className="w-full max-w-4xl px-8">
        <div className="flex justify-start mb-6">
          <ModelDropdown
            selectedModel={selectedModel}
            setSelectedModel={setSelectedModel}
            ollamaUrl={ollamaUrl}
            setOllamaUrl={setOllamaUrl}
          />
        </div>

        {/* --- Input Section --- */}
        <div className="flex flex-col gap-4">
            
          {/* First Row (Name and Difficulty/Summary Type) */}
          <div className="flex space-x-4">
            <input
              type="text"
              placeholder="Name your notes (e.g., Spring DI Deep Dive)"
              value={notesName}
              onChange={(e) => setNotesName(e.target.value)}
              className={`${inputStyle} flex-grow`}
              required
            />
            <select
              value={summaryType}
              onChange={(e) => setSummaryType(e.target.value)}
              // Apply the new input style to the select element as well
              className={`w-40 ${inputStyle} appearance-none cursor-pointer bg-right`} 
            >
              <option value="short">Short</option>
              <option value="medium">Medium</option>
              <option value="detailed">Detailed</option>
            </select>
          </div>

          {/* Second Row (URL and Generate Button) */}
          <div className="flex space-x-4">
            <input
              type="text"
              placeholder="Enter URL (e.g., https://docs.spring.io)"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              className={`${inputStyle} flex-grow`}
              required
            />
            <button
              onClick={handleStart}
              disabled={
                loading ||
                !url ||
                !notesName ||
                (selectedModel.model === "ollama" && !ollamaUrl)
              }
              className={`w-48 py-3 rounded-lg font-semibold text-lg transition-all flex items-center justify-center ${
                loading
                  ? "opacity-60 cursor-not-allowed bg-green-500 text-black"
                  : "bg-green-500 text-black hover:bg-green-400"
              }`}
            >
              {loading ? (
                "Generating..."
              ) : (
                <>
                  <span className="mr-2">⚡</span>
                  Generate
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* 🧠 Display chunks */}
      <div className="w-full px-4 mt-8">
        {chunksCount > 0 && (
          <p className="text-sm my-4 text-center text-gray-400">
            Fetching {chunks.length}/{chunksCount} chunks...
          </p>
        )}
        
        {displayQueue.slice(0, displayIndex).map((html, i) => (
          <div key={i} className="mb-10">
            <NoteDisplay htmlContent={html} instant darkMode={darkMode} />
          </div>
        ))}

        {currentChunk && (
          <div className="mb-10">
            <NoteDisplay
              htmlContent={currentChunk}
              onDone={handleChunkDone}
              darkMode={darkMode}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default NotesGenerator;