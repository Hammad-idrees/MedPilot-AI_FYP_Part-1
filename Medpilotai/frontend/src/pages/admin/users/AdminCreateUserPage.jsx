import { AppShell } from "../../../layouts/AppShell";
import { CreateUserCard } from "../../../features/adminUsers/components/CreateUserCard";

export function AdminCreateUserPage() {
  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="text-lg font-semibold text-(--text)">Create users</div>
          <div className="mt-2 text-sm text-(--muted)">
            Provision doctor and receptionist accounts.
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <CreateUserCard role="DOCTOR" />
          <CreateUserCard role="RECEPTIONIST" />
        </div>
      </div>
    </AppShell>
  );
}

