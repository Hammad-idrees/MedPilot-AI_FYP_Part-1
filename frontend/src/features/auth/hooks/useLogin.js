import { useState } from "react";
import { login as loginApi } from "../services/authService";
import { useAuth } from "../context/AuthContext";

export function useLogin() {
  const { setToken, setUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = async ({ email, password }) => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await loginApi({ email, password });
      setToken(data.token);
      setUser(data.user);
      return data;
    } catch (e) {
      setError(e);
      throw e;
    } finally {
      setIsLoading(false);
    }
  };

  return { login, isLoading, error, setError };
}

