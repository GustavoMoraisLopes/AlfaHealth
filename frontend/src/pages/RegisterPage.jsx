import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  confirmParentalConsent,
  getConsentDetails,
  registerAccount,
  resendVerificationEmail,
  submitGuardianDetails,
  verifyRegistrationEmail,
} from "./registrationApi.js";
import "./RegisterPage.css";
import logoUrl from "../assets/alfas-logo.svg";
import AreaIcon, { areaClass, areaSlug } from "../components/AreaIcon.jsx";

const genderOptions = [
  { value: "Masculino", pt: "Masculino", en: "Male" },
  { value: "Feminino", pt: "Feminino", en: "Female" },
  { value: "Outro", pt: "Outro", en: "Other" },
  { value: "PrefiroNãoDizer", pt: "Prefiro não dizer", en: "Prefer not to say" },
];
const schoolYearOptions = [7, 8, 9, 10, 11, 12];

const copy = {
  pt: {
    start: "COMEÇA AQUI", createAccount: "Cria a tua conta.",
    intro: "Um espaço para aprender mais sobre saúde, ao teu ritmo.",
    name: "Nome completo", yourName: "O teu nome", email: "Email",
    birthDate: "Data de nascimento", birthHelp: "Usada para determinar se é necessário pedir consentimento parental.",
    gender: "Género", choose: "Seleciona uma opção", schoolYear: "Ano de escolaridade",
    chooseYear: "Seleciona o ano", password: "Palavra-passe", passwordHelp: "Escolhe uma palavra-passe segura.",
    show: "Mostrar", hide: "Ocultar", privacyInfo: "Informação de privacidade",
    privacyText: "Usamos estes dados para criar e gerir a conta e adequar os conteúdos. Se fores menor, os dados do encarregado são usados para pedir e registar o consentimento. A palavra-passe é guardada de forma protegida. Os dados pessoais associados à conta são apagados quando a conta é eliminada.",
    privacyCheck: "Li a informação de privacidade acima e quero criar a minha conta.",
    create: "Criar conta", creating: "A criar conta…", activation: "Como funciona a ativação?",
    activationText: "Confirma primeiro o email. Se fores menor de 18 anos, será pedido consentimento ao teu encarregado antes de ativar a conta.",
    already: "Já tens conta?", login: "Iniciar sessão", next: "PRÓXIMO PASSO",
    confirmEmail: "Confirma o teu email.", sentInstructions: "Enviámos as instruções para", confirmToContinue: "Confirma o email para continuares o registo.",
    minorNext: "Depois de confirmares o teu email, vamos pedir os dados do teu encarregado e o respetivo consentimento antes de ativar a conta.",
    regMinor: "REGISTO DE MENOR", guardianDetails: "Dados do encarregado",
    guardianIntro: "Esta etapa aplica-se a contas de menores de 18 anos. A conta só fica ativa depois da confirmação do consentimento.",
    guardianName: "Nome do encarregado", fullName: "Nome completo", guardianEmail: "Email do encarregado",
    guardianHelp: "Usaremos estes dados apenas para pedir e registar o consentimento.",
    guardianSameEmail: "O email do encarregado tem de ser diferente do email do aluno.",
    sendRequest: "Enviar pedido de consentimento", sending: "A enviar pedido…", sent: "Pedido enviado.",
    guardianSent: "Enviámos um email ao teu encarregado com um link para confirmar o consentimento. A conta fica pendente até à confirmação.",
    emailStep: "CONFIRMAÇÃO DE EMAIL", verifyButton: "Confirmar email", verifying: "A confirmar…",
    verifySuccess: "Email confirmado.", adultActive: "A tua conta está ativa.",
    consentPending: "O email já foi confirmado. Aguarda a confirmação do encarregado.",
    verifyError: "Não foi possível confirmar o email. Pede um novo link ou tenta novamente.",
    resendPrompt: "Se ainda não recebeste o email, podes pedir outro link.",
    resend: "Reenviar email de confirmação", resending: "A enviar…", resendSent: "Se a conta estiver pendente, será enviado um novo link.",
    consentStep: "CONSENTIMENTO PARENTAL", consentTitle: "Confirmar consentimento",
    consentText: "Confirma apenas se reconheces o pedido de consentimento para a conta do aluno.",
    consentFor: "Pedido de consentimento para:", requestExpires: "O pedido expira em:",
    localTime: "hora local",
    consentLoading: "A carregar os dados do pedido…", consentLoadError: "Este pedido não existe ou já expirou.",
    consentButton: "Confirmar consentimento", consenting: "A confirmar…", consentSuccess: "Consentimento confirmado. A conta está ativa.",
    backHome: "Voltar ao início", formUnavailable: "Não foi possível contactar o servidor. Tenta novamente.",
    footer: "© 2026 ALFAS · Literacia em Saúde para Jovens",
    sideTitle: "Aprende sobre saúde ao teu ritmo.",
    sidePoints: [
      "Recursos sobre saúde mental, alimentação e sono.",
      "Workshops e webinars pensados para jovens.",
      "Acompanha o que já aprendeste.",
    ],
  },
  en: {
    start: "GET STARTED", createAccount: "Create your account.",
    intro: "A place to learn more about health, at your own pace.",
    name: "Full name", yourName: "Your name", email: "Email",
    birthDate: "Date of birth", birthHelp: "Used to determine whether parental consent is required.",
    gender: "Gender", choose: "Select an option", schoolYear: "School year",
    chooseYear: "Select a year", password: "Password", passwordHelp: "Choose a secure password.",
    show: "Show", hide: "Hide", privacyInfo: "Privacy information",
    privacyText: "We use this data to create and manage the account and tailor content. If you are under 18, guardian details are used to request and record consent. Passwords are stored securely. Personal data associated with the account is deleted when the account is deleted.",
    privacyCheck: "I have read the privacy information above and want to create my account.",
    create: "Create account", creating: "Creating account…", activation: "How does activation work?",
    activationText: "Confirm your email first. If you are under 18, parental consent will be requested before your account is activated.",
    already: "Already have an account?", login: "Sign in", next: "NEXT STEP",
    confirmEmail: "Confirm your email.", sentInstructions: "We sent instructions to", confirmToContinue: "Confirm your email to continue registration.",
    minorNext: "After you confirm your email, we will ask for your guardian’s details and consent before activating your account.",
    regMinor: "MINOR REGISTRATION", guardianDetails: "Guardian details",
    guardianIntro: "This step applies to accounts for people under 18. The account is activated only after consent is confirmed.",
    guardianName: "Guardian name", fullName: "Full name", guardianEmail: "Guardian email",
    guardianHelp: "We will use these details only to request and record consent.",
    guardianSameEmail: "The guardian's email must be different from the student's email.",
    sendRequest: "Send consent request", sending: "Sending request…", sent: "Request sent.",
    guardianSent: "We emailed your guardian a link to confirm consent. The account remains pending until confirmation.",
    emailStep: "EMAIL CONFIRMATION", verifyButton: "Confirm email", verifying: "Confirming…",
    verifySuccess: "Email confirmed.", adultActive: "Your account is active.",
    consentPending: "Your email is confirmed. The account is waiting for your guardian's consent.",
    verifyError: "We could not confirm your email. Request a new link or try again.",
    resendPrompt: "If you have not received the email, you can request another link.",
    resend: "Resend confirmation email", resending: "Sending…", resendSent: "If the account is pending, a new link will be sent.",
    consentStep: "PARENTAL CONSENT", consentTitle: "Confirm consent",
    consentText: "Only confirm if you recognise the consent request for the student’s account.",
    consentFor: "Consent request for:", requestExpires: "Request expires:",
    localTime: "local time",
    consentLoading: "Loading request details…", consentLoadError: "This request does not exist or has expired.",
    consentButton: "Confirm consent", consenting: "Confirming…", consentSuccess: "Consent confirmed. The account is active.",
    backHome: "Back to home", formUnavailable: "Could not reach the server. Please try again.",
    footer: "© 2026 ALFAS · Health Literacy for Young People",
    sideTitle: "Learn about health at your own pace.",
    sidePoints: [
      "Resources on mental health, nutrition and sleep.",
      "Workshops and webinars made for young people.",
      "Keep track of what you have learned.",
    ],
  },
};

function isUnder18(birthDate) {
  if (!birthDate) return false;
  const [year, month, day] = birthDate.split("-").map(Number);
  const today = new Date();
  let age = today.getFullYear() - year;
  if (today.getMonth() + 1 < month || (today.getMonth() + 1 === month && today.getDate() < day)) age -= 1;
  return age >= 0 && age < 18;
}

function localDateValue(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function PageFrame({ language, setLanguage, children }) {
  return (
    <main className="register-page" lang={language === "pt" ? "pt-PT" : "en"}>
      <header className="register-header">
        <Link className="brand" to="/" aria-label="ALFAS — página inicial">
          <img className="brand-mark" src={logoUrl} alt="" width="28" height="28" /><span>ALFAS</span>
        </Link>
        <LanguageLinks language={language} onChange={setLanguage} />
      </header>
      {children}
      <footer className="register-footer">{copy[language].footer}</footer>
    </main>
  );
}

function LanguageLinks({ language, onChange }) {
  return (
    <nav className="language-links" aria-label={language === "pt" ? "Idioma" : "Language"}>
      <button type="button" aria-pressed={language === "pt"} onClick={() => onChange("pt")}>PT</button>
      <button type="button" aria-pressed={language === "en"} onClick={() => onChange("en")}>EN</button>
    </nav>
  );
}

const ASIDE_AREAS = ["Saúde Mental", "Alimentação Saudável", "Sono"];

// Painel ao lado do formulário (só em ecrãs largos; no telemóvel fica escondido).
function RegisterAside({ t }) {
  return (
    <aside className="register-aside">
      <div className="register-aside__art" aria-hidden="true">
        <span className="register-aside__ring" />
        <img src={logoUrl} alt="" width="104" height="104" />
        {ASIDE_AREAS.map((area) => (
          <span className={`register-aside__bubble register-aside__bubble--${areaSlug(area)} ${areaClass(area)}`} key={area}>
            <AreaIcon area={area} size={22} />
          </span>
        ))}
      </div>
      <h2>{t.sideTitle}</h2>
      <ul>
        {t.sidePoints.map((point) => (
          <li key={point}>
            <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true" focusable="false">
              <circle cx="10" cy="10" r="10" />
              <path d="M6 10.4l2.6 2.6L14 7.4" />
            </svg>
            {point}
          </li>
        ))}
      </ul>
    </aside>
  );
}

function PageTitle({ eyebrow, title, description, id }) {
  return (
    <>
      <p className="eyebrow">{eyebrow}</p>
      <h1 id={id}>{title}</h1>
      {description && <p className="intro">{description}</p>}
    </>
  );
}

export default function RegisterPage({ onSubmit }) {
  const navigate = useNavigate();
  const [language, setLanguage] = useState("pt");
  const t = copy[language];
  const [form, setForm] = useState({ name: "", email: "", birth_date: "", gender: "", schoolyear: "", password: "", privacyAccepted: false });
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [fieldMessage, setFieldMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const minor = useMemo(() => isUnder18(form.birth_date), [form.birth_date]);

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setError("");
    setFieldError("");
    setFieldMessage("");
    setSubmitted(false);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldError("");
    setIsSubmitting(true);
    try {
      const { privacyAccepted, ...registrationData } = form;
      await (onSubmit || registerAccount)({
        ...registrationData,
        privacy_accepted: privacyAccepted,
        language_code: language,
      });
      sessionStorage.setItem("alfas_pending_email", form.email);
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError?.field ? "" : submitError?.message || t.formUnavailable);
      setFieldError(submitError?.field || "");
      setFieldMessage(submitError?.field ? submitError.message : "");
      if (submitError?.code === "email_delivery_failed") {
        sessionStorage.setItem("alfas_pending_email", form.email);
        navigate("/registo/confirmar-email", { replace: true });
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <PageFrame language={language} setLanguage={setLanguage}>
        <section className="register-card register-confirmation" aria-live="polite">
          <PageTitle eyebrow={t.next} title={t.confirmEmail} />
          <p>{t.sentInstructions} <strong>{form.email}</strong>. {t.confirmToContinue}</p>
          {minor && <p className="notice">{t.minorNext}</p>}
          <Link className="secondary-link" to="/">{t.backHome}</Link>
        </section>
      </PageFrame>
    );
  }

  const fieldErrorText = language === "pt" ? "Confirma este campo." : "Please check this field.";
  function describedBy(name, helpId) {
    const ids = [];
    if (helpId) ids.push(helpId);
    if (fieldError === name) ids.push(`${name}-error`);
    return ids.length ? ids.join(" ") : undefined;
  }
  function invalid(name) { return fieldError === name ? true : undefined; }
  function FieldError({ name }) {
    return fieldError === name ? <p className="field-error" id={`${name}-error`}>{fieldMessage || fieldErrorText}</p> : null;
  }

  return (
    <PageFrame language={language} setLanguage={setLanguage}>
      <div className="register-layout">
        <section className="register-card" aria-labelledby="register-title">
          <PageTitle eyebrow={t.start} title={t.createAccount} description={t.intro} id="register-title" />
          <form onSubmit={handleSubmit}>
            <label htmlFor="name">{t.name}</label>
            <input id="name" name="name" type="text" autoComplete="name" maxLength={100} placeholder={t.yourName} value={form.name} onChange={updateField} aria-invalid={invalid("name")} aria-describedby={describedBy("name")} required />
            <FieldError name="name" />

            <label htmlFor="email">{t.email}</label>
            <input id="email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck="false" maxLength={255} placeholder="nome@exemplo.pt" value={form.email} onChange={updateField} aria-invalid={invalid("email")} aria-describedby={describedBy("email")} required />
            <FieldError name="email" />

            <label htmlFor="birth_date">{t.birthDate}</label>
            <input id="birth_date" name="birth_date" type="date" autoComplete="bday" max={localDateValue(new Date())} value={form.birth_date} onChange={updateField} aria-invalid={invalid("birth_date")} aria-describedby={describedBy("birth_date", "birth-date-help")} required />
            <p className="field-help" id="birth-date-help">{t.birthHelp}</p>
            <FieldError name="birth_date" />

            <div className="form-row">
              <div>
                <label htmlFor="gender">{t.gender}</label>
                <select id="gender" name="gender" value={form.gender} onChange={updateField} aria-invalid={invalid("gender")} aria-describedby={describedBy("gender")} required>
                  <option value="" disabled>{t.choose}</option>
                  {genderOptions.map((option) => <option key={option.value} value={option.value}>{option[language]}</option>)}
                </select>
                <FieldError name="gender" />
              </div>
              <div>
                <label htmlFor="schoolyear">{t.schoolYear}</label>
                <select id="schoolyear" name="schoolyear" value={form.schoolyear} onChange={updateField} aria-invalid={invalid("schoolyear")} aria-describedby={describedBy("schoolyear")} required>
                  <option value="" disabled>{t.chooseYear}</option>
                  {schoolYearOptions.map((year) => <option key={year} value={`${year}.º ano`}>{language === "pt" ? `${year}.º ano` : `Grade ${year}`}</option>)}
                </select>
                <FieldError name="schoolyear" />
              </div>
            </div>

            <label htmlFor="password">{t.password}</label>
            <div className="password-control">
              <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" minLength={8} value={form.password} onChange={updateField} aria-invalid={invalid("password")} aria-describedby={describedBy("password", "password-help")} required />
              <button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? t.hide : t.show} aria-pressed={showPassword}>{showPassword ? t.hide : t.show}</button>
            </div>
            <p className="field-help" id="password-help">{t.passwordHelp}</p>
            <FieldError name="password" />

            <section className="privacy-details" aria-labelledby="privacy-info-title">
              <h2 id="privacy-info-title">{t.privacyInfo}</h2>
              <p>{t.privacyText}</p>
            </section>
            <label className="privacy-consent" htmlFor="privacyAccepted">
              <input id="privacyAccepted" name="privacyAccepted" type="checkbox" checked={form.privacyAccepted} onChange={updateField} aria-invalid={invalid("privacy_accepted")} aria-describedby={describedBy("privacy_accepted")} required />
              <span>{t.privacyCheck}</span>
            </label>
            <FieldError name="privacy_accepted" />

            {error && <p className="form-message form-error" role="alert">{error}</p>}
            <button className="submit-button" type="submit" disabled={isSubmitting}>{isSubmitting ? t.creating : t.create}</button>
          </form>
          <aside className="activation-note">
            <strong>{t.activation}</strong>
            <p>{t.activationText}</p>
          </aside>
          <p className="login-prompt">{t.already}<Link to="/login">{t.login}</Link></p>
        </section>
        <RegisterAside t={t} />
      </div>
    </PageFrame>
  );
}

export function EmailVerificationPage() {
  const [language, setLanguage] = useState("pt");
  const t = copy[language];
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [resending, setResending] = useState(false);
  const token = params.get("token");
  const [email, setEmail] = useState(() => sessionStorage.getItem("alfas_pending_email") || "");

  async function handleVerify() {
    setError("");
    setIsSubmitting(true);
    try {
      const result = await verifyRegistrationEmail(token);
      if (result.next_step === "guardian_details") {
        sessionStorage.setItem("alfas_registration_token", result.registration_token);
        navigate("/registo/encarregado", { replace: true });
      } else {
        setMessage(result.next_step === "consent_pending" ? t.consentPending : t.adultActive);
        navigate("/registo/confirmar-email", { replace: true });
      }
    } catch (verifyError) {
      setError(verifyError?.message || t.verifyError);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResend(event) {
    event.preventDefault();
    setError("");
    setResendMessage("");
    setResending(true);
    try {
      await resendVerificationEmail(email);
      setResendMessage(t.resendSent);
    } catch (resendError) {
      setError(resendError?.message || t.formUnavailable);
    } finally {
      setResending(false);
    }
  }

  return (
    <PageFrame language={language} setLanguage={setLanguage}>
      <section className="register-card" aria-live="polite">
        <PageTitle eyebrow={t.emailStep} title={t.confirmEmail} />
        {message ? <p className="notice">{message}</p> : <>
          <p className="intro">{token ? t.confirmToContinue : t.resendPrompt}</p>
          {error && <p className="form-message form-error" role="alert">{error}</p>}
          <button className="submit-button" type="button" onClick={handleVerify} disabled={!token || isSubmitting}>{isSubmitting ? t.verifying : t.verifyButton}</button>
          <form className="resend-form" onSubmit={handleResend}>
            <label htmlFor="resend-email">{t.email}</label>
            <input id="resend-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
            <button type="submit" className="secondary-button" disabled={resending}>{resending ? t.resending : t.resend}</button>
            {resendMessage && <p className="notice" role="status">{resendMessage}</p>}
          </form>
        </>}
        <Link className="secondary-link" to="/">{t.backHome}</Link>
      </section>
    </PageFrame>
  );
}

export function GuardianConsentDetails() {
  const [language, setLanguage] = useState("pt");
  const t = copy[language];
  const [guardian, setGuardian] = useState({ name: "", email: "" });
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [guardianError, setGuardianError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const registrationToken = sessionStorage.getItem("alfas_registration_token");
  const studentEmail = sessionStorage.getItem("alfas_pending_email") || "";

  function updateGuardian(event) {
    const { name, value } = event.target;
    setGuardian((current) => ({ ...current, [name]: value }));
    setError("");
    setFieldError("");
    setGuardianError("");
  }

  async function handleGuardianSubmit(event) {
    event.preventDefault();
    setError("");
    setFieldError("");
    setGuardianError("");
    if (!registrationToken) {
      setError(t.verifyError);
      return;
    }
    if (studentEmail && guardian.email.trim().toLowerCase() === studentEmail.trim().toLowerCase()) {
      setFieldError("guardian_email");
      setGuardianError(t.guardianSameEmail);
      return;
    }
    setIsSubmitting(true);
    try {
      await submitGuardianDetails(registrationToken, {
        guardian_name: guardian.name,
        guardian_email: guardian.email,
      });
      sessionStorage.removeItem("alfas_registration_token");
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError?.field ? "" : submitError?.message || t.formUnavailable);
      setFieldError(submitError?.field || "");
      if (submitError?.field) setGuardianError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageFrame language={language} setLanguage={setLanguage}>
      <section className="register-card" aria-labelledby="guardian-title" aria-live="polite">
        {submitted ? <>
          <PageTitle eyebrow={t.next} title={t.sent} id="guardian-title" />
          <p>{t.guardianSent}</p>
        </> : !registrationToken ? <>
          <PageTitle eyebrow={t.regMinor} title={t.guardianDetails} id="guardian-title" />
          <p className="form-message form-error" role="alert">{t.verifyError}</p>
        </> : <>
          <PageTitle eyebrow={t.regMinor} title={t.guardianDetails} description={t.guardianIntro} id="guardian-title" />
          <form onSubmit={handleGuardianSubmit}>
            <label htmlFor="guardian-name">{t.guardianName}</label>
            <input id="guardian-name" name="name" type="text" autoComplete="section-guardian name" maxLength={100} placeholder={t.fullName} value={guardian.name} onChange={updateGuardian} aria-invalid={fieldError === "guardian_name" || undefined} aria-describedby={fieldError === "guardian_name" ? "guardian-name-error" : undefined} required />
            {fieldError === "guardian_name" && <p className="field-error" id="guardian-name-error" role="alert">{guardianError}</p>}
            <label htmlFor="guardian-email">{t.guardianEmail}</label>
            <input id="guardian-email" name="email" type="email" autoComplete="section-guardian email" maxLength={255} placeholder="encarregado@exemplo.pt" value={guardian.email} onChange={updateGuardian} aria-invalid={fieldError === "guardian_email" || undefined} aria-describedby={fieldError === "guardian_email" ? "guardian-email-error" : undefined} required />
            {fieldError === "guardian_email" && <p className="field-error" id="guardian-email-error" role="alert">{guardianError}</p>}
            <p className="field-help">{t.guardianHelp}</p>
            {error && <p className="form-message form-error" role="alert">{error}</p>}
            <button className="submit-button" type="submit" disabled={isSubmitting}>{isSubmitting ? t.sending : t.sendRequest}</button>
          </form>
        </>}
      </section>
    </PageFrame>
  );
}

export function ParentalConsentPage() {
  const [language, setLanguage] = useState("pt");
  const t = copy[language];
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [details, setDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsFailed, setDetailsFailed] = useState(false);
  const token = params.get("token");

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    setLoadingDetails(true);
    setDetailsFailed(false);
    getConsentDetails(token)
      .then((result) => { if (active) setDetails(result); })
      .catch(() => { if (active) setDetailsFailed(true); })
      .finally(() => { if (active) setLoadingDetails(false); });
    return () => { active = false; };
  }, [token]);

  async function handleConfirm() {
    setError("");
    setIsSubmitting(true);
    try {
      await confirmParentalConsent(token);
      setConfirmed(true);
      setMessage(t.consentSuccess);
      navigate("/registo/confirmar-consentimento", { replace: true });
    } catch (confirmError) {
      setError(confirmError?.message || t.verifyError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <PageFrame language={language} setLanguage={setLanguage}>
      <section className="register-card" aria-live="polite">
        <PageTitle eyebrow={t.consentStep} title={confirmed ? t.consentSuccess : t.consentTitle} />
        {confirmed ? <p className="notice">{message}</p> : <>
          <p className="intro">{t.consentText}</p>
          {loadingDetails && <p className="field-help" role="status">{t.consentLoading}</p>}
          {details && <div className="consent-request-details">
            <p><strong>{t.consentFor}</strong> {details.student_name}</p>
            <p><strong>{t.requestExpires}</strong> {new Date(details.expires_at).toLocaleString(language === "pt" ? "pt-PT" : "en-GB", { dateStyle: "medium", timeStyle: "short" })} ({t.localTime})</p>
          </div>}
          {detailsFailed && <p className="form-message form-error" role="alert">{t.consentLoadError}</p>}
          {!token && <p className="form-message form-error" role="alert">{t.consentLoadError}</p>}
          {error && <p className="form-message form-error" role="alert">{error}</p>}
          <button className="submit-button" type="button" onClick={handleConfirm} disabled={!token || !details || loadingDetails || detailsFailed || isSubmitting}>{isSubmitting ? t.consenting : t.consentButton}</button>
        </>}
      </section>
    </PageFrame>
  );
}
