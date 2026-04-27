import { AppShell } from "../../layouts/AppShell";
import { Alert } from "../../components/ui/Alert";
import { Button } from "../../components/ui/Button";
import { useNavigate } from "react-router-dom";
import { useAdminStats } from "../../features/adminDashboard/hooks/useAdminStats";
import { ExplainDiagnosis } from "../../features/adminDashboard/ExplainDiagnosis";

function StatCard({ label, value }) {
  return (
    <div className="rounded-2xl border border-(--border) bg-(--card) p-5 shadow-sm">
      <div className="text-xs font-semibold uppercase tracking-wide text-(--muted)">
        {label}
      </div>
      <div className="mt-2 text-3xl font-semibold text-(--text)">
        {value ?? "—"}
      </div>
    </div>
  );
}

export function SystemAdminDashboard() {
  const navigate = useNavigate();
  const { stats, isLoading, error, refresh } = useAdminStats();

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-(--text)">
                System Admin Dashboard
              </div>
              <div className="mt-2 text-sm text-(--muted)">
                Overview statistics and user management shortcuts.
              </div>
            </div>
            <Button variant="secondary" onClick={refresh} disabled={isLoading}>
              {isLoading ? "Refreshing..." : "Refresh stats"}
            </Button>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button onClick={() => navigate("/admin/users/create")}>
              Create user
            </Button>
            <Button variant="secondary" onClick={() => navigate("/admin/users/edit")}>
              Edit user details
            </Button>
            <Button variant="secondary" onClick={() => navigate("/admin/users/delete")}>
              Delete user
            </Button>
          </div>
        </div>

        {error ? (
          <Alert tone="error" title="Could not load stats">
            {error.message || "Request failed"}
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <StatCard label="Total patients" value={stats?.totalPatients} />
          <StatCard label="Total doctors" value={stats?.totalDoctors} />
          <StatCard label="Total receptionists" value={stats?.totalReceptionists} />
        </div>

        {/* Explainable Diagnosis Module */}
        <ExplainDiagnosis />
      </div>
    </AppShell>
  );
}

