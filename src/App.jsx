import React, { useContext } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/Login";
import Register from "./components/Register";
import NotesGenerator from "./components/NotesGenerator";
import NotesList from "./components/NotesList";
import Navbar from "./components/Navbar";
import { AuthContext } from "./context/AuthContext";

const App = () => {
  const { user } = useContext(AuthContext);

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Navigate to={user ? "/notes" : "/login"} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/notes" element={user ? <NotesGenerator /> : <Navigate to="/login" />} />
        <Route path="/mynotes" element={user ? <NotesList /> : <Navigate to="/login" />} />
      </Routes>
    </>
  );
};

export default App;
