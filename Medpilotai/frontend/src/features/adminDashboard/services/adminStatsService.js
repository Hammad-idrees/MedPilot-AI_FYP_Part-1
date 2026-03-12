import { httpRequest } from "../../../services/httpClient";

export async function getAdminStats(token) {
  return await httpRequest("/admin/stats", {
    method: "GET",
    token,
  });
}

