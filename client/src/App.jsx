import { Routes, Route } from "react-router-dom";

import Register from "./pages/Register";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Communities from "./pages/Communities";
import CommunityDetails from "./pages/CommunityDetails";
import Events from "./pages/Events";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import AdminDashboard from "./pages/AdminDashboard";
import Onboarding from "./pages/Onboarding";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Register />} />

      <Route path="/register" element={<Register />} />

      <Route path="/login" element={<Login />} />

      <Route path="/onboarding" element={<Onboarding />} />

      <Route path="/dashboard" element={<Dashboard />} />

      <Route path="/communities" element={<Communities />} />

      <Route
        path="/communities/:communityId"
        element={<CommunityDetails />}
      />

      <Route
        path="/communities/:communityId/events"
        element={<Events />}
      />

      <Route
        path="/notifications"
        element={<Notifications />}
      />

      <Route path="/profile" element={<Profile />} />

      <Route path="/admin" element={<AdminDashboard />} />
    </Routes>
  );
}

export default App;