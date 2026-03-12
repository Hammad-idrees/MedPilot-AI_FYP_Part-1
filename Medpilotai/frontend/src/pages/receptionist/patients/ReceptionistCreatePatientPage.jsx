import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert } from "../../../components/ui/Alert";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { AppShell } from "../../../layouts/AppShell";
import { useCreatePatient } from "../../../features/patients/hooks/useCreatePatient";

const genderOptions = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
];

const bloodGroupOptions = [
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
].map((g) => ({ value: g, label: g }));

export function ReceptionistCreatePatientPage() {
  const navigate = useNavigate();
  const { submit, isLoading, error, fieldErrors, success, clearStatus } =
    useCreatePatient();

  const [fullName, setFullName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [cnic, setCnic] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [allergies, setAllergies] = useState("");
  const [chronicDiseases, setChronicDiseases] = useState("");

  const payload = useMemo(
    () => ({
      fullName,
      dateOfBirth,
      gender,
      phoneNumber,
      cnic,
      bloodGroup,
      allergies: allergies?.trim() ? allergies : undefined,
      chronicDiseases: chronicDiseases?.trim() ? chronicDiseases : undefined,
    }),
    [
      fullName,
      dateOfBirth,
      gender,
      phoneNumber,
      cnic,
      bloodGroup,
      allergies,
      chronicDiseases,
    ],
  );

  const canSubmit =
    fullName &&
    dateOfBirth &&
    gender &&
    phoneNumber &&
    cnic &&
    bloodGroup &&
    !isLoading;

  const onSubmit = async (e) => {
    e.preventDefault();
    await submit(payload);
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="rounded-xl border border-(--border) bg-(--card) p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="text-lg font-semibold text-(--text)">
                Add patient
              </div>
              <div className="mt-2 text-sm text-(--muted)">
                Enter basic patient information. (More fields will be added in
                future iterations.)
              </div>
            </div>
            <Button variant="secondary" onClick={clearStatus} disabled={isLoading}>
              Clear status
            </Button>
          </div>
        </div>

        {success ? (
          <Alert tone="success" title="Patient created">
            <div className="text-sm">
              <div>
                <span className="font-medium">Patient ID:</span>{" "}
                {success?.patient?.id}
              </div>
              <div>
                <span className="font-medium">Name:</span>{" "}
                {success?.patient?.fullName}
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button
                  onClick={() =>
                    navigate("/receptionist/patients/assign", {
                      state: { patientId: success?.patient?.id },
                    })
                  }
                >
                  Assign to doctor
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => window.location.reload()}
                >
                  Add another patient
                </Button>
              </div>
            </div>
          </Alert>
        ) : null}

        {error ? (
          <Alert tone="error" title="Creation failed">
            {error.message || "Request failed"}
          </Alert>
        ) : null}

        <div className="rounded-2xl border border-(--border) bg-(--card) p-6 shadow-sm">
          <form className="space-y-4" onSubmit={onSubmit}>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                error={fieldErrors.fullName}
              />

              <Input
                label="Date of birth"
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                required
                error={fieldErrors.dateOfBirth}
              />

              <Select
                label="Gender"
                value={gender}
                onChange={(e) => setGender(e.target.value)}
                options={genderOptions}
                required
                error={fieldErrors.gender}
                placeholder="Select gender"
              />

              <Input
                label="Phone number"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                required
                error={fieldErrors.phoneNumber}
              />

              <Input
                label="CNIC"
                value={cnic}
                onChange={(e) => setCnic(e.target.value)}
                required
                error={fieldErrors.cnic}
                placeholder="e.g. 12345-1234567-1"
              />

              <Select
                label="Blood group"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                options={bloodGroupOptions}
                required
                error={fieldErrors.bloodGroup}
                placeholder="Select blood group"
              />

              <div className="md:col-span-2">
                <Input
                  label="Allergies (optional)"
                  value={allergies}
                  onChange={(e) => setAllergies(e.target.value)}
                  error={fieldErrors.allergies}
                  placeholder="e.g. Penicillin"
                />
              </div>

              <div className="md:col-span-2">
                <Input
                  label="Chronic diseases (optional)"
                  value={chronicDiseases}
                  onChange={(e) => setChronicDiseases(e.target.value)}
                  error={fieldErrors.chronicDiseases}
                  placeholder="e.g. Diabetes, Hypertension"
                />
              </div>
            </div>

            <Button type="submit" className="w-full" disabled={!canSubmit}>
              {isLoading ? "Saving..." : "Create patient"}
            </Button>
          </form>
        </div>
      </div>
    </AppShell>
  );
}

