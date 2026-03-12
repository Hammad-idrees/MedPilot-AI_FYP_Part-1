import "./App.css";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./features/auth/context/AuthContext";
import { LoginPage } from "./pages/auth/LoginPage";
import { SystemAdminDashboard } from "./pages/dashboards/SystemAdminDashboard";
import { DoctorDashboard } from "./pages/dashboards/DoctorDashboard";
import { ReceptionistDashboard } from "./pages/dashboards/ReceptionistDashboard";
import { AdminCreateUserPage } from "./pages/admin/users/AdminCreateUserPage";
import { AdminEditUserPage } from "./pages/admin/users/AdminEditUserPage";
import { AdminDeleteUserPage } from "./pages/admin/users/AdminDeleteUserPage";
import { ReceptionistCreatePatientPage } from "./pages/receptionist/patients/ReceptionistCreatePatientPage";
import { ReceptionistAssignPatientPage } from "./pages/receptionist/patients/ReceptionistAssignPatientPage";
import { ReceptionistDeletePatientPage } from "./pages/receptionist/patients/ReceptionistDeletePatientPage";
import { RequireAuth } from "./routes/RequireAuth";
import { RoleGate } from "./routes/RoleGate";

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<LoginPage />} />

          <Route element={<RequireAuth />}>
            <Route
              path="/admin/users/create"
              element={
                <RoleGate allow={["SYSTEM_ADMIN"]}>
                  <AdminCreateUserPage />
                </RoleGate>
              }
            />
            <Route
              path="/admin/users/edit"
              element={
                <RoleGate allow={["SYSTEM_ADMIN"]}>
                  <AdminEditUserPage />
                </RoleGate>
              }
            />
            <Route
              path="/admin/users/delete"
              element={
                <RoleGate allow={["SYSTEM_ADMIN"]}>
                  <AdminDeleteUserPage />
                </RoleGate>
              }
            />

            <Route
              path="/receptionist/patients/create"
              element={
                <RoleGate allow={["RECEPTIONIST"]}>
                  <ReceptionistCreatePatientPage />
                </RoleGate>
              }
            />
            <Route
              path="/receptionist/patients/assign"
              element={
                <RoleGate allow={["RECEPTIONIST"]}>
                  <ReceptionistAssignPatientPage />
                </RoleGate>
              }
            />
            <Route
              path="/receptionist/patients/delete"
              element={
                <RoleGate allow={["RECEPTIONIST"]}>
                  <ReceptionistDeletePatientPage />
                </RoleGate>
              }
            />

            <Route
              path="/dashboard/admin"
              element={
                <RoleGate allow={["SYSTEM_ADMIN"]}>
                  <SystemAdminDashboard />
                </RoleGate>
              }
            />
            <Route
              path="/dashboard/doctor"
              element={
                <RoleGate allow={["DOCTOR"]}>
                  <DoctorDashboard />
                </RoleGate>
              }
            />
            <Route
              path="/dashboard/receptionist"
              element={
                <RoleGate allow={["RECEPTIONIST"]}>
                  <ReceptionistDashboard />
                </RoleGate>
              }
            />
          </Route>

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
