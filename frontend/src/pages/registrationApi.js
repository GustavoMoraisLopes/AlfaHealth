const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

async function requestJson(path, options) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, options);
  } catch {
    throw new Error("Não foi possível contactar o servidor. Tenta novamente.");
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(body?.error?.message || "O pedido não foi aceite.");
    error.field = body?.error?.field;
    error.code = body?.error?.code;
    throw error;
  }
  return body;
}

function postJson(path, data) {
  return requestJson(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function loginAccount(email, password) {
  return postJson("/api/login", { email, password });
}

export function registerAccount(data) {
  return postJson("/api/register", data);
}

export function verifyRegistrationEmail(token) {
  return postJson("/api/register/verify-email", { token });
}

export function resendVerificationEmail(email) {
  return postJson("/api/register/resend-verification", { email });
}

export function submitGuardianDetails(registrationToken, guardian) {
  return postJson("/api/register/guardian-details", {
    registration_token: registrationToken,
    ...guardian,
  });
}

export function confirmParentalConsent(token) {
  return postJson("/api/register/confirm-consent", { token });
}

export function getConsentDetails(token) {
  return postJson("/api/register/consent-details", { token });
}
