import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { User, Lock, Zap } from "lucide-react";

// ✅ Ensure correct import paths according to your folder structure
import { loginUser } from "../api"; 
import { AuthContext } from "../context/AuthContext";

// ------------------------- Animated Title -------------------------
const AnimatedTitle = () => {
  const fullText = "Learnify: YouTube Notes Generator";
  const [displayedText, setDisplayedText] = useState("");
  const [isTypingDone, setIsTypingDone] = useState(false);

  useEffect(() => {
    if (displayedText.length < fullText.length) {
      const timeoutId = setTimeout(() => {
        setDisplayedText(fullText.substring(0, displayedText.length + 1));
      }, 70); // Typing speed

      return () => clearTimeout(timeoutId);
    } else {
      setIsTypingDone(true);
    }
  }, [displayedText, fullText]);

  const cursorBlinkStyle = `
    @keyframes blink {
      0%, 100% { opacity: 1; }
      50% { opacity: 0; }
    }
    .animate-blink-cursor {
      animation: blink 0.7s infinite step-start;
    }
  `;

  return (
    <>
      <style>{cursorBlinkStyle}</style>
      <h1 className="text-4xl sm:text-5xl font-extrabold text-white mb-12 text-center px-4">
        <span className="text-emerald-400 drop-shadow-lg">{displayedText}</span>
        <span
          className={`inline-block w-1 h-8 ml-1 bg-white align-bottom transition-opacity duration-300 ${
            isTypingDone ? "opacity-0" : "animate-blink-cursor"
          }`}
        ></span>
      </h1>
    </>
  );
};

// --------------------------- Login Form ---------------------------
const Login = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);

  const handleLogin = async () => {
    setError("");
    try {
      console.log("Username:", username);
      console.log("Password:", password);
      const user = await loginUser(username, password);
      login(user); // ✅ Update context + localStorage
      navigate("/notes"); // ✅ Navigate after successful login
    } catch (err) {
      console.error(err);
      setError("Invalid username or password.");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[90vh] bg-gray-900 p-4">
      <AnimatedTitle />

      <div className="bg-gray-800 p-10 rounded-xl shadow-2xl w-full max-w-sm border border-gray-700">
        <h2 className="text-3xl font-extrabold mb-6 text-center text-emerald-400 flex items-center justify-center">
          <Zap className="w-6 h-6 mr-2" />
          Sign In
        </h2>

        {error && (
          <p className="text-red-500 text-sm mb-4 p-2 bg-red-900/50 rounded-lg border border-red-700 text-center">
            {error}
          </p>
        )}

        <div className="space-y-4">
          {/* Username Input */}
          <div className="flex items-center border border-gray-700 bg-gray-700 rounded-lg overflow-hidden transition-all focus-within:border-emerald-500">
            <User className="w-5 h-5 mx-3 text-gray-400" />
            <input
              type="text"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full p-3 bg-gray-700 text-white placeholder-gray-400 focus:outline-none"
              required
            />
          </div>

          {/* Password Input */}
          <div className="flex items-center border border-gray-700 bg-gray-700 rounded-lg overflow-hidden transition-all focus-within:border-emerald-500">
            <Lock className="w-5 h-5 mx-3 text-gray-400" />
            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 bg-gray-700 text-white placeholder-gray-400 focus:outline-none"
              required
            />
          </div>
        </div>

        <button
          onClick={handleLogin}
          className="w-full bg-emerald-500 text-gray-900 font-bold py-3 rounded-lg hover:bg-emerald-400 transition-all mt-6 shadow-lg transform hover:scale-[1.01] active:scale-[0.99]"
        >
          Login
        </button>

        <p className="text-center mt-6 text-sm text-gray-400">
          Don’t have an account?{" "}
          <span
            onClick={() => navigate("/register")}
            className="text-emerald-400 cursor-pointer hover:underline font-medium"
          >
            Sign up now
          </span>
        </p>
      </div>
    </div>
  );
};

export default Login;
