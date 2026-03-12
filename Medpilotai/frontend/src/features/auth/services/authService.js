import { httpRequest } from "../../../services/httpClient";

export async function login({ email, password }) {
  return await httpRequest("/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

