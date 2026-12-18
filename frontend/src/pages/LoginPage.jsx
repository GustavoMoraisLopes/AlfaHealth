import { useState } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import logoUrl from "../assets/alfas-logo.svg";
import AreaIcon, { areaClass } from "../components/AreaIcon.jsx";
import { loginAccount } from "./registrationApi.js";
import "./LoginPage.css";

const copy = {
  pt: {
    eyebrow: "A TUA CONTA",
    title: "Entrar",
    intro: "Usa o email e a palavra-passe com que te registaste.",
    email: "Email",
    emailPlaceholder: "nome@exemplo.pt",
    password: "Palavra-passe",
    forgot: "Esqueceste-te?",
    show: "Mostrar",
    hide: "Ocultar",
    remember: "Manter a sessão iniciada neste dispositivo",
    submit: "Entrar",
    submitting: "A entrar…",
    credentialsError: "O email ou a palavra-passe não estão certos.",
    inactiveError: "A tua conta ainda não está ativa. Confirma o email e, se necessário, o consentimento do teu encarregado.",
    serverError: "Não foi possível iniciar sessão agora. Tenta novamente mais tarde.",
    recoveryUnavailable: "A recuperação da palavra-passe ainda não está disponível.",
    securityNote: "Por segurança, não dizemos se o email existe. Se a conta estiver à espera do email ou do encarregado, explicamos o que falta depois de entrares.",
    noAccount: "Ainda não tens conta?",
    createAccount: "Criar conta",
    asideTitle: "Continua onde ficaste.",
    asideText: "Os teus recursos, badges e certificados estão guardados.",
    language: "Idioma",
  },
  en: {
    eyebrow: "YOUR ACCOUNT",
    title: "Sign in",
    intro: "Use the email and password you registered with.",
    email: "Email",
    emailPlaceholder: "name@example.com",
    password: "Password",
    forgot: "Forgot?",
    show: "Show",
    hide: "Hide",
    remember: "Keep me signed in on this device",
    submit: "Sign in",
    submitting: "Signing in…",
    credentialsError: "The email or password is incorrect.",
    inactiveError: "Your account is not active yet. Confirm your email and, if required, your guardian's consent.",
    serverError: "We could not sign you in right now. Please try again later.",
    recoveryUnavailable: "Password recovery is not available yet.",
    securityNote: "For security, we do not confirm whether an email exists. If your account is waiting for email or guardian confirmation, we will explain what is needed after you sign in.",
    noAccount: "Don't have an account yet?",
    createAccount: "Create account",
    asideTitle: "Pick up where you left off.",
    asideText: "Your resources, badges and certificates are saved.",
    language: "Language",
  },
};

const healthAreas = [
  { area: "Saúde Mental", label: "Saúde mental" },
  { area: "Alimentação Saudável", label: "Alimentação" },
  { area: "Sono", label: "Sono" },
];

function LoginIllustration({ title, text }) {
  return (
    <aside className="login-illustration" aria-label={`${title} ${text}`}>
      <div className="login-illustration__orbit" aria-hidden="true">
        <span className="login-illustration__ring login-illustration__ring--outer" />
        <span className="login-illustration__ring login-illustration__ring--inner" />
        <span className="login-illustration__dot login-illustration__dot--one" />
        <span className="login-illustration__dot login-illustration__dot--two" />
        <span className="login-illustration__dot login-illustration__dot--three" />
        <img src={logoUrl} alt="" width="90" height="90" />
        {healthAreas.map(({ area, label }) => (
          <span
            className={`login-illustration__badge login-illustration__badge--${areaClass(area).replace("area--", "")} ${areaClass(area)}`}
            key={area}
            title={label}
          >
            <AreaIcon area={area} size={19} />
          </span>
        ))}
      </div>
      <h2>{title}</h2>
      <p>{text}</p>
    </aside>
  );
}

export default function LoginPage() {
  const navigate = useNavigate();
  const { language } = useOutletContext();
  const t = copy[language];
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errorCode, setErrorCode] = useState("");
  const [showRecoveryMessage, setShowRecoveryMessage] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const errorMessage = errorCode === "invalid_credentials"
    ? t.credentialsError
    : errorCode === "account_not_active"
      ? t.inactiveError
      : errorCode
        ? t.serverError
        : "";

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorCode("");
    setShowRecoveryMessage(false);
    setIsSubmitting(true);

    try {
      const result = await loginAccount(email, password);
      localStorage.removeItem("alfas_token");
      localStorage.removeItem("alfas_user");
      sessionStorage.removeItem("alfas_token");
      sessionStorage.removeItem("alfas_user");

      const storage = remember ? localStorage : sessionStorage;
      storage.setItem("alfas_token", result.token);
      storage.setItem("alfas_user", JSON.stringify(result.user));
      navigate("/explorar", { replace: true });
    } catch (loginError) {
      setErrorCode(loginError?.code || "request_failed");
    } finally {
      setIsSubmitting(false);
    }
  }

  function clearErrors() {
    setErrorCode("");
    setShowRecoveryMessage(false);
  }

  return (
    <section className="login-screen">
      <div className="login-screen__layout">
        <section className="login-card" aria-labelledby="login-title">
          <p className="login-card__eyebrow">{t.eyebrow}</p>
          <h1 id="login-title">{t.title}</h1>
          <p className="login-card__intro">{t.intro}</p>

          <form onSubmit={handleSubmit}>
            <label htmlFor="login-email">{t.email}</label>
            <input
              id="login-email"
              name="email"
              type="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck="false"
              maxLength={255}
              placeholder={t.emailPlaceholder}
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearErrors();
              }}
              required
            />

            <div className="login-card__label-row">
              <label htmlFor="login-password">{t.password}</label>
              <button
                type="button"
                className="login-card__forgot"
                onClick={() => {
                  setErrorCode("");
                  setShowRecoveryMessage(true);
                }}
              >
                {t.forgot}
              </button>
            </div>
            <div className={`login-password${errorMessage ? " login-password--error" : ""}`}>
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                aria-invalid={Boolean(errorMessage)}
                aria-describedby={errorMessage ? "login-error" : undefined}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  clearErrors();
                }}
                required
              />
              <button
                type="button"
                className="login-password__toggle"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? t.hide : t.show}
                aria-pressed={showPassword}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M2.5 12s3.2-6 9.5-6 9.5 6 9.5 6-3.2 6-9.5 6-9.5-6-9.5-6Z" />
                  <circle cx="12" cy="12" r="2.5" />
                  {showPassword && <path d="m4 4 16 16" />}
                </svg>
                {showPassword ? t.hide : t.show}
              </button>
            </div>

            {errorMessage && <p className="login-message login-message--error" id="login-error" role="alert">{errorMessage}</p>}
            {showRecoveryMessage && <p className="login-message" role="status">{t.recoveryUnavailable}</p>}

            <label className="login-remember" htmlFor="login-remember">
              <input
                id="login-remember"
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
              />
              <span>{t.remember}</span>
            </label>

            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? t.submitting : t.submit}
            </button>
          </form>

          <div className="login-card__divider" />
          <p className="login-security-note">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3 19 6v5c0 4.7-2.8 8-7 10-4.2-2-7-5.3-7-10V6l7-3Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            <span>{t.securityNote}</span>
          </p>
          <p className="login-card__register">
            {t.noAccount} <Link to="/registo">{t.createAccount}</Link>
          </p>
        </section>

        <LoginIllustration title={t.asideTitle} text={t.asideText} />
      </div>
    </section>
  );
}
