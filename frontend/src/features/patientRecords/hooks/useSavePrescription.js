import { useState } from "react";
import { useAuth } from "../../auth/context/AuthContext";
import { savePrescription } from "../services/patientRecordService";

export function useSavePrescription() {
  const { token } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saved,  setSaved]  = useState(false);
  const [error,  setError]  = useState(null);

  const save = async (payload) => {
    setSaving(true);
    setError(null);
    try {
      await savePrescription(token, payload);
      setSaved(true);
    } catch (e) {
      setError(e?.message || "Failed to save prescription");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => { setSaved(false); setError(null); };

  return { save, saving, saved, error, reset };
}
