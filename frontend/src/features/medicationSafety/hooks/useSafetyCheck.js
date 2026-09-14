import { useState } from "react";
import { useAuth } from "../../auth/context/AuthContext";
import { HttpError } from "../../../services/httpClient";
import { runSafetyCheck } from "../services/medicationSafetyService";

export function useSafetyCheck() {
  const { token } = useAuth();
  const [result, setResult] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const check = async (payload) => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await runSafetyCheck(token, payload);
      setResult(res?.result || null);
    } catch (e) {
      // 404 = backend not built yet; show a friendly "not available" instead of a crash
      if (e instanceof HttpError && e.status === 404) {
        setError(new Error("Safety check endpoint is not available yet. Backend coming soon."));
      } else {
        setError(e);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setResult(null);
    setError(null);
  };

  return { result, isLoading, error, check, reset };
}
