import { useState } from "react";
import { useAuth } from "../../auth/context/AuthContext";
import { saveDiagnosis } from "../services/patientRecordService";

export function useSaveDiagnosis() {
  const { token } = useAuth();
  const [saving, setSaving]   = useState(false);
  const [saved,  setSaved]    = useState(false);
  const [error,  setError]    = useState(null);

  const save = async (payload) => {
    setSaving(true);
    setError(null);
    try {
      await saveDiagnosis(token, payload);
      setSaved(true);
    } catch (e) {
      setError(e?.message || "Failed to save diagnosis");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => { setSaved(false); setError(null); };

  return { save, saving, saved, error, reset };
}
