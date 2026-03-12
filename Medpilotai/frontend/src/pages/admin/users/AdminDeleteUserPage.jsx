import { AppShell } from "../../../layouts/AppShell";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { useMemo, useState } from "react";
import { useAdminUsers } from "../../../features/adminUsers/hooks/useAdminUsers";
import { useAdminUserDelete } from "../../../features/adminUsers/hooks/useAdminUserMutations";

export function AdminDeleteUserPage() {
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");
  const [confirmText, setConfirmText] = useState("");

  const { users, byId, isLoading, error, refresh } = useAdminUsers({
    role: roleFilter || undefined,
  });
  const {
    remove,
    isLoading: deleting,
    error: deleteError,
    success,
    clearStatus,
  } = useAdminUserDelete();

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) => {
      const name = (u.fullName || "").toLowerCase();
      const email = (u.email || "").toLowerCase();
      const hosp = (u.hospital || "").toLowerCase();
      const role = (u.role || "").toLowerCase();
      const spec = (u.doctorProfile?.specialization || "").toLowerCase();
      return (
        name.includes(q) ||
        email.includes(q) ||
        hosp.includes(q) ||
        role.includes(q) ||
        spec.includes(q)
      );
    });
  }, [users, search]);

  const userOptions = filteredUsers.slice(0, 200).map((u) => ({
    value: String(u.id),
    label: `${u.fullName} • ${u.role} • ${u.email}`,
  }));

  const selectedUser = byId.get(String(selectedUserId)) || null;

  const canDelete =
    Boolean(selectedUserId) &&
    confirmText.trim().toUpperCase() === "DELETE" &&
    !deleting;

  const onDelete = async () => {
    if (!selectedUserId) return;
    await remove(Number(selectedUserId));
    setSelectedUserId("");
    setConfirmText("");
    await refresh();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-(--text)">
                Delete user
              </div>
              <div className="mt-2 text-sm text-(--muted)">
                Delete a doctor or receptionist account. This action cannot be
                undone.
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={clearStatus} disabled={deleting}>
                Clear status
              </Button>
              <Button variant="secondary" onClick={refresh} disabled={isLoading}>
                {isLoading ? "Loading..." : "Refresh list"}
              </Button>
            </div>
          </div>
        </div>

        {error ? (
          <Alert tone="error" title="Could not load users">
            {error.message || "Request failed"}
          </Alert>
        ) : null}

        {success ? (
          <Alert tone="success" title="Deleted">
            {success.message || "User deleted successfully"}
          </Alert>
        ) : null}

        {deleteError ? (
          <Alert tone="error" title="Delete failed">
            {deleteError.message || "Request failed"}
          </Alert>
        ) : null}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm space-y-4">
            <div className="text-sm font-semibold text-(--text)">
              Select user
            </div>

            <Select
              label="Role filter"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setSelectedUserId("");
              }}
              options={[
                { value: "DOCTOR", label: "Doctor" },
                { value: "RECEPTIONIST", label: "Receptionist" },
              ]}
              placeholder="All roles"
            />

            <Input
              label="Search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, hospital, specialization..."
            />

            <Select
              label="User"
              value={selectedUserId}
              onChange={(e) => {
                setSelectedUserId(e.target.value);
                setConfirmText("");
              }}
              options={userOptions}
              placeholder={userOptions.length ? "Select a user" : "No users found"}
            />

            {selectedUser ? (
              <div className="rounded-lg border border-(--border) bg-(--bg) p-3 text-sm text-(--text)">
                <div className="font-medium">{selectedUser.fullName}</div>
                <div className="text-(--muted)">
                  {selectedUser.role} • {selectedUser.email}
                </div>
                <div className="text-(--muted)">{selectedUser.hospital}</div>
              </div>
            ) : (
              <div className="text-sm text-(--muted)">
                Pick a user to delete.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm space-y-4">
            <div className="text-sm font-semibold text-(--text)">
              Confirm delete
            </div>

            <Alert tone="warning" title="Important">
              Backend safety rules may block deletion if the user is referenced
              by patient records (e.g. patients assigned to a doctor).
            </Alert>

            <Input
              label='Type "DELETE" to confirm'
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="DELETE"
              required
            />

            <Button
              variant="danger"
              className="w-full"
              disabled={!canDelete}
              onClick={onDelete}
            >
              {deleting ? "Deleting..." : "Delete user"}
            </Button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

