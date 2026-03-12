import { Button } from "../components/ui/Button";
import { useAuth } from "../features/auth/context/AuthContext";
import { NavLink } from "react-router-dom";

export function AppShell({ children }) {
  const { user, logout } = useAuth();

  const navLinkBase =
    "block rounded-lg px-3 py-2 text-sm transition hover:bg-white/10";
  const navLinkActive = "bg-white/15";

  return (
    <div className="min-h-screen bg-(--bg)">
      <div className="flex min-h-screen">
        <aside className="hidden w-72 flex-col bg-(--sidebar) text-white md:flex">
          <div className="px-5 py-5">
            <div className="text-lg font-semibold">MedPilot AI</div>
            <div className="mt-1 text-xs text-white/80">
              Clinical Decision Support
            </div>
          </div>

          <nav className="px-3">
            {user?.role === "SYSTEM_ADMIN" ? (
              <div className="px-2 py-2">
                <div className="mb-2">
                  <NavLink
                    to="/dashboard/admin"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Admin dashboard
                  </NavLink>
                </div>

                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/70">
                  User Management
                </div>
                <div className="space-y-1">
                  <NavLink
                    to="/admin/users/create"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Create user
                  </NavLink>
                  <NavLink
                    to="/admin/users/edit"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Edit user details
                  </NavLink>
                  <NavLink
                    to="/admin/users/delete"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Delete user
                  </NavLink>
                </div>
              </div>
            ) : null}

            {user?.role === "RECEPTIONIST" ? (
              <div className="px-2 py-2">
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-white/70">
                  Patients
                </div>
                <div className="space-y-1">
                  <NavLink
                    to="/receptionist/patients/create"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Add patient
                  </NavLink>
                  <NavLink
                    to="/receptionist/patients/assign"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Assign to doctor
                  </NavLink>
                  <NavLink
                    to="/receptionist/patients/delete"
                    className={({ isActive }) =>
                      `${navLinkBase} ${isActive ? navLinkActive : ""}`
                    }
                  >
                    Delete patient
                  </NavLink>
                </div>
              </div>
            ) : null}
          </nav>

          <div className="mt-auto px-5 pb-5">
            <div className="text-xs text-white/70">Signed in as</div>
            <div className="mt-1 text-sm font-medium">{user?.fullName}</div>
            <div className="mt-0.5 text-xs text-white/70">{user?.role}</div>
            <Button
              className="mt-3 w-full"
              variant="secondary"
              onClick={logout}
            >
              Logout
            </Button>
          </div>
        </aside>

        <main className="flex-1 p-4 md:p-8">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

