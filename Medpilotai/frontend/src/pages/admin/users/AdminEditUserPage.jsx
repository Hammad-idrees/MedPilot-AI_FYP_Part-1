import { AppShell } from "../../../layouts/AppShell";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { useEffect, useMemo, useState } from "react";
import { useAdminUsers } from "../../../features/adminUsers/hooks/useAdminUsers";
import { useAdminUserUpdate } from "../../../features/adminUsers/hooks/useAdminUserMutations";

export function AdminEditUserPage() {
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");
  const [selectedUserId, setSelectedUserId] = useState("");

  const { users, byId, isLoading, error, refresh } = useAdminUsers({
    role: roleFilter || undefined,
  });
  const {
    update,
    isLoading: saving,
    error: saveError,
    fieldErrors,
    success,
    clearStatus,
  } = useAdminUserUpdate();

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

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [hospital, setHospital] = useState("");
  const [password, setPassword] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [licenceNumber, setLicenceNumber] = useState("");

  // When a user is selected, populate form fields.
  useEffect(() => {
    if (!selectedUser) return;
    setFullName(selectedUser.fullName || "");
    setEmail(selectedUser.email || "");
    setPhoneNumber(selectedUser.phoneNumber || "");
    setHospital(selectedUser.hospital || "");
    setPassword("");
    setSpecialization(selectedUser.doctorProfile?.specialization || "");
    setLicenceNumber(selectedUser.doctorProfile?.licenceNumber || "");
  }, [selectedUser]);

  const onSave = async (e) => {
    e.preventDefault();
    if (!selectedUserId) return;

    const payload = {
      fullName: fullName || undefined,
      email: email || undefined,
      phoneNumber: phoneNumber || undefined,
      hospital: hospital || undefined,
      password: password || undefined,
      ...(selectedUser?.role === "DOCTOR"
        ? {
            specialization: specialization || undefined,
            licenceNumber: licenceNumber || undefined,
          }
        : {}),
    };

    await update(Number(selectedUserId), payload);
    await refresh();
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-(--text)">
                Edit user details
              </div>
              <div className="mt-2 text-sm text-(--muted)">
                Select a doctor or receptionist and update their information.
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="secondary" onClick={clearStatus} disabled={saving}>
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
          <Alert tone="success" title="Saved">
            {success.message || "User updated successfully"}
          </Alert>
        ) : null}

        {saveError ? (
          <Alert tone="error" title="Save failed">
            {saveError.message || "Request failed"}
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
              onChange={(e) => setSelectedUserId(e.target.value)}
              options={userOptions}
              placeholder={userOptions.length ? "Select a user" : "No users found"}
            />

            {selectedUser ? (
              <div className="rounded-lg border border-(--border) bg-(--bg) p-3 text-sm text-(--text)">
                <div className="font-medium">{selectedUser.fullName}</div>
                <div className="text-(--muted)">
                  {selectedUser.role} • {selectedUser.email}
                </div>
              </div>
            ) : (
              <div className="text-sm text-(--muted)">
                Pick a user to edit.
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm">
            <div className="text-sm font-semibold text-(--text)">
              Edit fields
            </div>
            <form className="mt-4 space-y-4" onSubmit={onSave}>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Input
                  label="Full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  error={fieldErrors.fullName}
                  required
                />
                <Input
                  label="Email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  error={fieldErrors.email}
                  required
                />
                <Input
                  label="Phone number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  error={fieldErrors.phoneNumber}
                  required
                />
                <Input
                  label="Hospital / Clinic"
                  value={hospital}
                  onChange={(e) => setHospital(e.target.value)}
                  error={fieldErrors.hospital}
                  required
                />
                <div className="md:col-span-2">
                  <Input
                    label="Reset password (optional)"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    error={fieldErrors.password}
                    placeholder="Leave empty to keep current password"
                  />
                </div>

                {selectedUser?.role === "DOCTOR" ? (
                  <>
                    <Input
                      label="Specialization"
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      error={fieldErrors.specialization}
                      required
                    />
                    <Input
                      label="Licence number"
                      value={licenceNumber}
                      onChange={(e) => setLicenceNumber(e.target.value)}
                      error={fieldErrors.licenceNumber}
                      required
                    />
                  </>
                ) : null}
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={!selectedUserId || saving}
              >
                {saving ? "Saving..." : "Save changes"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

