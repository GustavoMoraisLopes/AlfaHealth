const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

export function getProfileToken() {
  return localStorage.getItem("alfas_token") || sessionStorage.getItem("alfas_token");
}

async function requestProfile(path, token, options = {}) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        Authorization: `Bearer ${token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error("Não foi possível contactar o servidor.");
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body?.error?.message || "Não foi possível atualizar o perfil.");
    error.code = body?.error?.code;
    error.field = body?.error?.field;
    error.status = response.status;
    throw error;
  }
  return body;
}

export function getProfile(token = getProfileToken()) {
  if (!token) throw new Error("Inicia sessão para consultar o perfil.");
  return requestProfile("/api/profile", token);
}

export function updateProfile(changes, token = getProfileToken()) {
  if (!token) throw new Error("Inicia sessão para alterar o perfil.");
  return requestProfile("/api/profile", token, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}
