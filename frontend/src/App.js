import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "./components/ui/sonner";
import DashboardLayout from "./components/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Profiles from "./pages/Profiles";
import Servers from "./pages/Servers";
import Logs from "./pages/Logs";
import "./App.css";

function App() {
  return (
    <div className="App min-h-screen bg-cyber-bg">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<DashboardLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="profiles" element={<Profiles />} />
            <Route path="servers" element={<Servers />} />
            <Route path="logs" element={<Logs />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster 
        position="bottom-right" 
        toastOptions={{
          style: {
            background: '#0A0A0A',
            border: '1px solid #262626',
            color: '#e5e5e5',
          },
        }}
      />
    </div>
  );
}

export default App;
