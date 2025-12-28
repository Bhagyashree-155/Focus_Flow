import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./pages/Home";
import StudentExam from "./pages/StudentExam";
import Teacher from "./pages/Teacher";
import EnrollFace from "./pages/EnrollFace";
import Practice from "./pages/Practice";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/exam/:sessionId" element={<StudentExam />} />
        <Route path="/teacher" element={<Teacher />} />
        <Route path="/enroll" element={<EnrollFace />} />
        <Route path="/practice" element={<Practice />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
