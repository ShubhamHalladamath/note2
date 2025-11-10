import React, { useState } from "react";
import { registerUser } from "../api";
import { useNavigate } from "react-router-dom";
// Ensure you have the Phosphor Icons script or package imported/installed
// <script src="https://unpkg.com/@phosphor-icons/web"></script>

const Register = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!username || !password) {
      setMessage("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await registerUser(username, password);
      setMessage("✅ Registration successful! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1500);
      
    } catch (error) {
      console.log("promise failed")
      setMessage(`❌ Registration failed. Try again.`);
    } finally {
      setLoading(false);
    }
  };

  // Custom color codes:
  const accentGreen = "#10b981"; // Emerald-500
  const lightAccent = "#34d399"; // Green-400
  const deepDark = "#0a0a0a"; 
  const cardBg = "rgba(31, 41, 55, 0.8)"; // Gray-800 with 80% opacity for glass effect

  return (
    // Outer container: Deep dark background
    <div className="flex flex-col items-center justify-center min-h-[90vh] bg-gray-900 p-4">
      
      {/* Card container: Glassmorphism effect with border and blur */}
      <div 
        className="p-10 rounded-3xl shadow-2xl w-full max-w-sm backdrop-blur-md border border-gray-700/50 transition duration-500 hover:shadow-emerald-900/30"
        style={{ backgroundColor: cardBg }}
      >
        <h2 className="text-3xl font-light mb-8 text-center text-gray-100 flex items-center justify-center">
          <i className="ph-fill ph-user-plus mr-3 text-4xl" style={{ color: lightAccent }}></i> Create Account
        </h2>

        {/* Username Input - Sleek dark design */}
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className="w-full bg-gray-700/50 text-gray-100 border border-gray-600/50 rounded-xl p-4 mb-4 placeholder-gray-400 focus:ring-2 focus:ring-opacity-80 transition duration-200 shadow-xl shadow-black/30"
          style={{ '--tw-ring-color': accentGreen }}
        />
        
        {/* Password Input - Sleek dark design */}
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="w-full bg-gray-700/50 text-gray-100 border border-gray-600/50 rounded-xl p-4 mb-8 placeholder-gray-400 focus:ring-2 focus:ring-opacity-80 transition duration-200 shadow-xl shadow-black/30"
          style={{ '--tw-ring-color': accentGreen }}
        />

        {/* Register Button - Primary Green Accent with Lift Effect */}
        <button
          onClick={handleRegister}
          disabled={loading}
          className="w-full text-white font-bold py-4 rounded-xl transition duration-300 transform hover:-translate-y-0.5 hover:shadow-2xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shadow-lg"
          style={{ backgroundColor: accentGreen, boxShadow: `0 8px 25px -5px ${accentGreen}66` }}
        >
          {loading ? (
            <i className="ph-bold ph-spinner-gap animate-spin mr-2"></i>
          ) : (
            "Get Started"
          )}
        </button>

        {/* Message Area */}
        {message && (
          <p 
            className={`text-center mt-6 text-sm font-medium p-3 rounded-xl border
              ${message.startsWith("✅") ? 'bg-emerald-900/30 text-emerald-300 border-emerald-700/50' : 'bg-red-900/30 text-red-300 border-red-700/50'}
            `}
          >
            {message}
          </p>
        )}

        {/* Login Link */}
        <p className="text-center mt-8 text-sm text-gray-400">
          Already registered?{" "}
          <span
            onClick={() => navigate("/login")}
            className="font-semibold cursor-pointer transition hover:underline"
            style={{ color: lightAccent }}
          >
            Sign in
          </span>
        </p>
      </div>
    </div>
  );
};

export default Register;