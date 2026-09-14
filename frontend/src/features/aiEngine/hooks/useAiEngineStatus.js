import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../auth/context/AuthContext";
import { httpRequest } from "../../../services/httpClient";

const POLL_MS = 30_000;

export function useAiEngineStatus() {
  const { token } = useAuth();
  const [status, setStatus] = useState("unknown"); // "online" | "degraded" | "offline" | "unknown"
  const [detail, setDetail] = useState(null);

  const ping = useCallback(async () => {
    try {
      const data = await httpRequest("/ai-engine/health", { method: "GET", token });
      if (data?.status === "ok") {
        setStatus("online");
        setDetail(data);
      } else {
        setStatus("degraded");
        setDetail(data);
      }
    } catch {
      setStatus("offline");
      setDetail(null);
    }
  }, [token]);

  useEffect(() => {
    ping();
    const id = setInterval(ping, POLL_MS);
    return () => clearInterval(id);
  }, [ping]);

  return { status, detail, ping };
}
