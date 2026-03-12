import { useMemo, useState } from "react";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { useAdminUserCreate } from "../hooks/useAdminUserCreate";

const roleMeta = {
  DOCTOR: {
    title: "Create Doctor",
    subtitle: "Provision a doctor account (admin-only).",
  },
  RECEPTIONIST: {
    title: "Create Receptionist",
    subtitle: "Provision a receptionist account (admin-only).",
  },
};

export function CreateUserCard({ role }) {
  const { create, isLoading, error, fieldErrors, success, clearStatus } =
    useAdminUserCreate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [hospital, setHospital] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [licenceNumber, setLicenceNumber] = useState("");

  const meta = roleMeta[role] || roleMeta.RECEPTIONIST;

  const payload = useMemo(() => {
    const base = { fullName, email, password, phoneNumber, hospital };
    if (role === "DOCTOR") return { ...base, specialization, licenceNumber };
    return base;
  }, [
    role,
    fullName,
    email,
    password,
    phoneNumber,
    hospital,
    specialization,
    licenceNumber,
  ]);

  const canSubmit =
    fullName && email && password && phoneNumber && hospital
      ? role === "DOCTOR"
        ? specialization && licenceNumber
        : true
      : false;

  const onSubmit = async (e) => {
    e.preventDefault();
    await create(role, payload);
    setPassword("");
  };

  return (
    <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="text-lg font-semibold text-(--text)">{meta.title}</div>
          <div className="mt-1 text-sm text-(--muted)">{meta.subtitle}</div>
        </div>
        <Button variant="secondary" onClick={clearStatus} disabled={isLoading}>
          Clear
        </Button>
      </div>

      {success ? (
        <div className="mt-4">
          <Alert tone="success" title="User created">
            <div className="text-sm">
              <div>
                <span className="font-medium">Email:</span>{" "}
                {success?.user?.email}
              </div>
              <div>
                <span className="font-medium">Role:</span> {success?.user?.role}
              </div>
            </div>
          </Alert>
        </div>
      ) : null}

      {error ? (
        <div className="mt-4">
          <Alert tone="error" title="Creation failed">
            {error.message || "Request failed"}
          </Alert>
        </div>
      ) : null}

      <form className="mt-4 space-y-4" onSubmit={onSubmit}>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Input
            label="Full name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
            error={fieldErrors.fullName}
          />
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            error={fieldErrors.email}
          />
          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            error={fieldErrors.password}
          />
          <Input
            label="Phone number"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            required
            error={fieldErrors.phoneNumber}
          />
          <div className="md:col-span-2">
            <Input
              label="Hospital / Clinic"
              value={hospital}
              onChange={(e) => setHospital(e.target.value)}
              required
              error={fieldErrors.hospital}
            />
          </div>

          {role === "DOCTOR" ? (
            <>
              <Input
                label="Specialization"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                required
                error={fieldErrors.specialization}
              />
              <Input
                label="Licence number"
                value={licenceNumber}
                onChange={(e) => setLicenceNumber(e.target.value)}
                required
                error={fieldErrors.licenceNumber}
              />
            </>
          ) : null}
        </div>

        <Button type="submit" className="w-full" disabled={isLoading || !canSubmit}>
          {isLoading ? "Creating..." : "Create user"}
        </Button>
      </form>
    </div>
  );
}

