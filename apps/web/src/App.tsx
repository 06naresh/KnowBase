import { BrowserRouter, Route, Routes } from "react-router-dom";

import { AppShell } from "@/layouts/AppShell";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppShell />} />
        <Route path="*" element={<AppShell />} />
      </Routes>
    </BrowserRouter>
  );
}
