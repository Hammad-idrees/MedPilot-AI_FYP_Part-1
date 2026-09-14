import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../auth/context/AuthContext";
import { HttpError } from "../../../services/httpClient";
import { getPatientMedications } from "../services/medicationSafetyService";

export function usePatientMedications(patientId) {
  const { token } = useAuth();
  const [medications, setMedications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!patientId || !token) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await getPatientMedications(token, patientId);
      setMedications(res?.medications || []);
    } catch (e) {
      // 404 means the backend endpoint isn't built yet — show empty list, not an error
      if (e instanceof HttpError && e.status === 404) {
        setMedications([]);
      } else {
        setError(e);
        setMedications([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [patientId, token]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { medications, isLoading, error, refresh };
}
