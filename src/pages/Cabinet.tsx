import { useCallback, useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  acceptInvite,
  accountRequest,
  deleteApplicationMessage,
  deleteAppointmentMessage,
  discordLinkStart,
  discordLoginUrl,
  discordUnlink,
  emailChangeStart,
  emailChangeVerify,
  fetchAppointments,
  fetchApplications,
  fetchAppointmentMessages,
  fetchMeResult,
  fetchMessages,
  fetchSessions,
  fetchSettings,
  fetchUnread,
  getToken,
  googleLinkStart,
  googleUnlink,
  loginPassword,
  loginUrl,
  loginVerify,
  logout,
  markSeen,
  passwordChangeConfirm,
  passwordChangeStart,
  registerStart,
  registerVerify,
  revokeSession,
  saveProfile,
  saveSettings,
  sendMessage,
  sendAppointmentMessage,
  setToken,
  updateApplicationMessage,
  updateAppointmentMessage,
  type AppointmentItem,
  type ApplicationItem,
  type DialogueMessage,
  type PublicUser,
  type SessionItem,
  type SettingsData,
  type SettingsField,
} from "../api";
import { TurnstileField } from "../components/TurnstileField";
import { hrefFor } from "../utils/links";
import { formatUaShort } from "../utils/userAgent";
import { formatCountry } from "../utils/countries";
import { formatIp } from "../utils/ip";
import { PortalLayout } from "../components/PortalLayout";
import { VideoPreview } from "../components/Announcements";
import { ChatDocCard, ChatImage } from "../components/ChatFiles";
import {
  compressImageForChat,
  formatFileSize,
  readDocDataUrl,
} from "../utils/chatFiles";
import {
  ROLE_ICONS_UI,
  ROLE_LABELS_UI,
  STAFF_STATUS_LABELS,
  isOffDuty,
  toStaffStatus,
  vacationLabel,
} from "../data/status";
import { personalizationLabels } from "../data/departments";
import "./Cabinet.css";
import "../components/Announcements.css";

const ROBLOX_USERNAME_RE = /^[A-Za-z0-9_]{3,20}$/;

function readHashToken(): string | null {
  const hash = window.location.hash.replace(/^#/, "");
  if (!hash.startsWith("token=")) return null;
  return hash.slice("token=".length);
}

function RoleBadges({ user }: { user: PublicUser }) {
  const visible = user.roleLabels.filter((r) => r.role !== "sysadmin");
  if (visible.length === 0) return null;
  return (
    <span className="cabinet-role-badges">
      {visible.map((r) => (
        <span key={r.role} className="cabinet-role-icon" title={r.label}>
          <Icon icon={ROLE_ICONS_UI[r.role] ?? "mdi:account"} width={16} height={16} />
        </span>
      ))}
    </span>
  );
}

function AuthBox({
  inviteToken,
  onAuthed,
}: {
  inviteToken: string | null;
  onAuthed: (token: string, user: PublicUser) => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [step, setStep] = useState<"form" | "code">("form");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileError, setTurnstileError] = useState<string | null>(null);
  const [turnstileSeed, setTurnstileSeed] = useState(0);

  const resetTurnstile = () => {
    setTurnstileToken("");
    setTurnstileSeed((seed) => seed + 1);
  };

  const switchMode = (m: "login" | "register") => {
    setMode(m);
    setStep("form");
    setChallengeId(null);
    setErr(null);
    setInfo(null);
    setCode("");
    setTurnstileError(null);
    resetTurnstile();
  };

  const sendCode = async (): Promise<void> => {
    setBusy(true);
    setErr(null);
    setInfo(null);
    setTurnstileError(null);
    if (!turnstileToken) {
      setBusy(false);
      setTurnstileError("Підтвердіть, що ви не робот.");
      return;
    }
    const cleanEmail = email.trim().toLowerCase();
    if (mode === "login") {
      const res = await loginPassword(cleanEmail, password, turnstileToken);
      setBusy(false);
      resetTurnstile();
      if (!res.ok) {
        if (res.error.includes("зареєстровано")) {
          setErr(res.error);
          switchMode("register");
          setEmail(cleanEmail);
          return;
        }
        setErr(res.error);
        return;
      }
      setChallengeId(res.challengeId);
      setStep("code");
      setCode("");
      setInfo(`Код надіслано на ${res.email}. Він діє 10 хвилин.`);
      return;
    }
    const res = await registerStart({
      email: cleanEmail,
      password,
      turnstileToken,
    });
    setBusy(false);
    resetTurnstile();
    if (!res.ok) {
      if (res.error.includes("зареєстровано")) {
        setErr("Цей email уже зареєстровано. Увійдіть у кабінет.");
        switchMode("login");
        setEmail(cleanEmail);
        return;
      }
      setErr(res.error);
      return;
    }
    setChallengeId(res.challengeId);
    setStep("code");
    setCode("");
    setInfo(`Код надіслано на ${cleanEmail}. Він діє 10 хвилин.`);
  };

  const onStart = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendCode();
  };

  const onVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challengeId) return;
    setBusy(true);
    setErr(null);
    const res =
      mode === "login"
        ? await loginVerify(challengeId, code.trim())
        : await registerVerify(challengeId, code.trim());
    setBusy(false);
    if (!res.ok) {
      const challengeDead =
        res.error.includes("Почніть спочатку") ||
        res.error.includes("зареєстровано") ||
        res.error.includes("не знайдено") ||
        res.error.includes("заблоковано");
      if (challengeDead) {
        const toLogin = mode === "register" && res.error.includes("зареєстровано");
        setChallengeId(null);
        setStep("form");
        setCode("");
        if (toLogin) {
          setMode("login");
          setTurnstileError(null);
          resetTurnstile();
        }
      }
      setErr(res.error);
      return;
    }
    onAuthed(res.token, res.user);
  };

  const tabClass = (m: "login" | "register") =>
    m === mode ? "cabinet-auth-tab is-active" : "cabinet-auth-tab";

  return (
    <div className="p-block">
      <div className="p-block__head">Вхід та реєстрація</div>
      <div className="p-block__body cabinet-login">
        <div className="cabinet-auth-tabs" role="tablist">
          <button type="button" role="tab" className={tabClass("login")} onClick={() => switchMode("login")}>
            Вхід
          </button>
          <button type="button" role="tab" className={tabClass("register")} onClick={() => switchMode("register")}>
            Реєстрація
          </button>
        </div>

        {inviteToken && (
          <p className="cabinet-invite-hint">
            У вас є запрошення на посаду. Увійдіть або зареєструйтесь — його буде
            застосовано автоматично.
          </p>
        )}

        <TurnstileField
          key={turnstileSeed}
          action={mode === "login" ? "login" : "register"}
          onToken={(token) => setTurnstileToken(token ?? "")}
          onIssue={setTurnstileError}
        />
        {turnstileError && <p className="cabinet-auth-msg cabinet-auth-msg--err">{turnstileError}</p>}

        {step === "form" ? (
          <form onSubmit={onStart} className="cabinet-auth-form">
            <label className="apps-field">
              <span className="apps-field__label">
                Email<em>*</em>
              </span>
              <input
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label className="apps-field">
              <span className="apps-field__label">
                Пароль<em>*</em>
              </span>
              <input
                type="password"
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </label>

            {mode === "register" && (
              <>
                <p className="cabinet-auth-note">
                  Після підтвердження пошти акаунт буде створено, а система
                  одноразово переведе вас до заповнення обов&apos;язкового профілю:
                  прізвище, ім&apos;я, по батькові, вік, Roblox Username і за бажанням
                  інформація про себе. Discord прив&apos;язується пізніше в налаштуваннях.
                </p>
              </>
            )}

            {err && <p className="cabinet-auth-msg cabinet-auth-msg--err">{err}</p>}
            {info && <p className="cabinet-auth-msg cabinet-auth-msg--ok">{info}</p>}
            <button type="submit" className="portal-cta" disabled={busy || !turnstileToken}>
              {busy ? "Зачекайте..." : mode === "login" ? "Увійти" : "Надіслати код"}
            </button>
          </form>
        ) : (
          <form onSubmit={onVerify} className="cabinet-auth-form">
            <p className="cabinet-auth-note">
              {mode === "register"
                ? "Ми надіслали 6-значний код на вашу пошту."
                : "Ми надіслали код для входу на вашу пошту."}
            </p>
            <label className="apps-field">
              <span className="apps-field__label">
                6-значний код<em>*</em>
              </span>
              <input
                className="cabinet-auth-code"
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                placeholder="000000"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                required
              />
            </label>
            {err && <p className="cabinet-auth-msg cabinet-auth-msg--err">{err}</p>}
            {info && <p className="cabinet-auth-msg cabinet-auth-msg--ok">{info}</p>}
            <button type="submit" className="portal-cta" disabled={busy || code.length !== 6}>
              {busy
                ? "Перевірка..."
                : mode === "login"
                  ? "Увійти"
                  : "Завершити реєстрацію"}
            </button>
            <button
              type="button"
              className="cabinet-auth-back"
              disabled={busy}
              onClick={() => void sendCode()}
            >
              Надіслати код ще раз
            </button>
            <button
              type="button"
              className="cabinet-auth-back"
              onClick={() => {
                setStep("form");
                setCode("");
                setErr(null);
                setInfo(null);
              }}
            >
              Змінити дані
            </button>
          </form>
        )}

        <p className="cabinet-auth-or">або</p>
        <a href={loginUrl(inviteToken ? `?invite=${inviteToken}` : undefined)} className="cabinet-google">
          <Icon icon="mdi:google" width={18} height={18} />
          Увійти через Google
        </a>
        <p className="cabinet-auth-note">
          Через Google акаунт, обліковий запис створюється одразу. Підтвердження пошти бере на себе Google.
        </p>
        <a href={discordLoginUrl(inviteToken ? `?invite=${inviteToken}` : undefined)} className="cabinet-google">
          <Icon icon="mdi:discord" width={18} height={18} />
          Увійти через Discord
        </a>
        <p className="cabinet-auth-note">
          Реєстрація через Discord недоступна, але можна увійти через нього, якщо акаунт уже створено.
        </p>
      </div>
    </div>
  );
}

export function CabinetPage() {
  const [user, setUser] = useState<PublicUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [applications, setApplications] = useState<ApplicationItem[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);
  const [inviteToken, setInviteToken] = useState<string | null>(null);
  const [inviteMsg, setInviteMsg] = useState<string | null>(null);
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [pwChangeToken, setPwChangeToken] = useState<string | null>(null);
  const [pwChangeMsg, setPwChangeMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pwChangeBusy, setPwChangeBusy] = useState(false);
  const [initialApp, setInitialApp] = useState<string | null>(null);
  const { "*": cabinetSplat } = useParams();
  const navigate = useNavigate();

  // Секції кабінету — окремі адреси: /cabinet/profile, /cabinet/my-forms,
  // /cabinet/settings. Порожній або невідомий шлях — головна з плитками.
  const section: CabinetTab | null =
    cabinetSplat === "profile"
      ? "profile"
      : cabinetSplat === "my-forms"
        ? "apps"
        : cabinetSplat === "settings"
          ? "settings"
          : null;

  useEffect(() => {
    if (cabinetSplat && section === null) {
      navigate("/cabinet", { replace: true });
    }
  }, [cabinetSplat, section, navigate]);
  const [unread, setUnread] = useState<{ applications: number; appointments: number }>({
    applications: 0,
    appointments: 0,
  });

  const loadUnread = useCallback(async () => {
    setUnread(await fetchUnread());
  }, []);

  const loadUser = useCallback(async () => {
    const res = await fetchMeResult();
    if (!res.ok) {
      setLoadError(res.error);
      setLoading(false);
      return;
    }
    setLoadError(null);
    const me = res.user;
    setUser(me);
    if (me) {
      if (me.needsProfile && window.location.pathname !== hrefFor("/cabinet")) {
        window.location.assign(hrefFor("/cabinet/profile"));
        return;
      }
      void loadUnread();
      if (!me.needsProfile) {
        setApplications(await fetchApplications());
        setAppointments(await fetchAppointments());
      }
    }
    setLoading(false);
  }, [loadUnread]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const hashToken = readHashToken();
    if (hashToken) {
      setToken(hashToken);
      window.history.replaceState(null, "", window.location.pathname);
    }
    const err = url.searchParams.get("auth_error");
    if (err === "banned") {
      setAuthError("Ваш акаунт заблоковано. Зверніться до адміністрації.");
    } else if (err === "blocked_device") {
      setAuthError("Пристрій, з якого ви намагаєтесь увійти, заблоковано.");
    } else if (err === "not_registered") {
      setAuthError(
        "Акаунт Google ще не прив'язано. Зареєструйтесь через email і пароль, а потім прив'яжіть Google у налаштуваннях.",
      );
    } else if (err === "discord_not_registered") {
      setAuthError(
        "Акаунт Discord ще не прив'язано. Зареєструйтесь через email і пароль, а потім прив'яжіть Discord у налаштуваннях.",
      );
    } else if (err) {
      setAuthError("Авторизація не вдалася. Спробуйте ще раз.");
    }

    const googleLinked = url.searchParams.get("google_linked");
    if (googleLinked === "1") {
      setAuthError(null);
      setInviteMsg("Google-акаунт успішно прив'язано.");
    } else if (url.searchParams.get("google_link") === "already") {
      setAuthError("Цей Google-акаунт уже прив'язано до іншого акаунта.");
    } else if (url.searchParams.get("google_link") === "error") {
      setAuthError("Не вдалося прив'язати Google-акаунт. Спробуйте ще раз.");
    }

    const discordLinked = url.searchParams.get("discord_linked");
    if (discordLinked === "1") {
      setAuthError(null);
      setInviteMsg("Discord-акаунт успішно прив'язано.");
    } else if (url.searchParams.get("discord_link") === "already") {
      setAuthError("Цей Discord-акаунт уже прив'язано до іншого акаунта.");
    } else if (url.searchParams.get("discord_link") === "error") {
      setAuthError("Не вдалося прив'язати Discord-акаунт. Спробуйте ще раз.");
    }

    const inv = url.searchParams.get("invite");
    if (inv) {
      setInviteToken(inv);
      url.searchParams.delete("invite");
      window.history.replaceState(null, "", url.pathname + url.search);
    }

    // Легасі-посилання ?tab=... (з минулих релізів) переводимо на окремі сторінки.
    const tabParam = url.searchParams.get("tab");
    const appParam = url.searchParams.get("app");
    let legacySection: string | null = null;
    if (tabParam === "appts" || tabParam === "apps") legacySection = "my-forms";
    else if (tabParam === "profile") legacySection = "profile";
    else if (tabParam === "settings") legacySection = "settings";
    if (appParam) {
      setInitialApp(appParam);
      legacySection = "my-forms";
    }
    if (tabParam || appParam) {
      url.searchParams.delete("tab");
      url.searchParams.delete("app");
      window.history.replaceState(null, "", url.pathname + url.search);
      if (legacySection) navigate(`/cabinet/${legacySection}`, { replace: true });
    }

    const pwTok = url.searchParams.get("pw_change");
    if (pwTok) {
      setPwChangeToken(pwTok);
      url.searchParams.delete("pw_change");
      window.history.replaceState(null, "", url.pathname + url.search);
    }

    if (getToken() || hashToken) {
      void loadUser();
    } else {
      setLoading(false);
    }
  }, [loadUser, navigate]);

  useEffect(() => {
    if (!inviteToken || !user) return;
    if (user.needsProfile) return;
    void (async () => {
      const res = await acceptInvite(inviteToken);
      if (res.ok) {
        setUser(res.user);
        const labels = res.user.roleLabels
          .filter((r) => r.role !== "sysadmin")
          .map((r) => r.label)
          .join(", ");
        setInviteMsg(`Посаду надано: ${labels || res.user.roles.join(", ")}`);
      } else {
        setInviteMsg(res.error);
      }
      setInviteToken(null);
    })();
  }, [inviteToken, user]);

  const onLogout = async () => {
    if (!window.confirm("Точно хочете вийти з облікового запису?")) return;
    await logout();
    setUser(null);
    setApplications([]);
    setAppointments([]);
  };

  const handleAuthed = (token: string, newUser: PublicUser) => {
    setToken(token);
    setUser(newUser);
    setAuthError(null);
    if (newUser.needsProfile) {
      window.location.assign(hrefFor("/cabinet/profile"));
      return;
    }
    void loadUnread();
    void fetchApplications().then(setApplications);
    void fetchAppointments().then(setAppointments);
  };

  const onPwChangeConfirm = async () => {
    if (!pwChangeToken) return;
    setPwChangeBusy(true);
    setPwChangeMsg(null);
    const res = await passwordChangeConfirm(pwChangeToken);
    setPwChangeBusy(false);
    if (!res.ok) {
      setPwChangeMsg({ ok: false, text: res.error });
      return;
    }
    setPwChangeMsg({ ok: true, text: "Пароль успішно змінено. Увійдіть з новим паролем." });
    setPwChangeToken(null);
  };

  const AP_STATUS_UI: Record<string, string> = {
    new: "Нова",
    in_progress: "На розгляді",
    dialogue: "Діалог",
    accepted: "Прийнята",
    rejected: "Відхилена",
  };

  return (
    <PortalLayout title="Особистий кабінет">
      {!user && !loadError && (
        <p className="p-lead">
          Увійдіть або зареєструйтеся, щоб подавати заповнені анкети та відстежувати їх статус, а також
          керувати своїми персональними даними.
        </p>
      )}

      {authError && (
        <div className="p-block cabinet-error">
          <div className="p-block__head">Помилка</div>
          <div className="p-block__body">{authError}</div>
        </div>
      )}

      {inviteMsg && (
        <div className="p-block cabinet-invite-msg">
          <div className="p-block__head p-block__head--teal">Сповіщення</div>
          <div className="p-block__body">{inviteMsg}</div>
        </div>
      )}

      {pwChangeToken && (
        <div className="p-block">
          <div className="p-block__head p-block__head--teal">Підтвердження зміни пароля</div>
          <div className="p-block__body">
            <p className="cabinet-profile-note">
              Натисніть кнопку нижче, щоб підтвердити зміну пароля.
            </p>
            {pwChangeMsg && (
              <p
                className={`cabinet-auth-msg ${pwChangeMsg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
              >
                {pwChangeMsg.text}
              </p>
            )}
            {!pwChangeMsg?.ok && (
              <button
                type="button"
                className="portal-cta"
                onClick={() => void onPwChangeConfirm()}
                disabled={pwChangeBusy}
              >
                {pwChangeBusy ? "Підтвердження..." : "Підтвердити зміну пароля"}
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="p-block">
          <div className="p-block__body">Завантаження...</div>
        </div>
      ) : loadError ? (
        <div className="p-block">
          <div className="p-block__head">Сервер недоступний</div>
          <div className="p-block__body">
            <p className="cabinet-profile-note">
              Не вдалося зв'язатися з сервером. Ваш вхід збережено - спробуйте
              ще раз.
            </p>
            <button
              type="button"
              className="portal-cta"
              onClick={() => {
                setLoading(true);
                setLoadError(null);
                void loadUser();
              }}
            >
              Спробувати ще раз
            </button>
          </div>
        </div>
      ) : !user ? (
        <AuthBox
          inviteToken={inviteToken}
          onAuthed={handleAuthed}
        />
      ) : user.needsProfile ? (
        <ProfileForm
          user={user}
          onCancel={onLogout}
          onSaved={(updated) => {
            setUser(updated);
            void fetchApplications().then(setApplications);
            void fetchAppointments().then(setAppointments);
            void loadUnread();
          }}
        />
      ) : (
        <>
          {user.warnings > 0 && (
            <div className="p-block cabinet-warn">
              <div className="p-block__head">Попередження</div>
              <div className="p-block__body">
                Вас попереджено {user.warnings} раз(ів). За повторні порушення акаунт
                може бути тимчасово заблоковано.
              </div>
            </div>
          )}
          {user.blockedUntil && new Date(user.blockedUntil + "Z") > new Date() && (
            <div className="p-block cabinet-blocked">
              <div className="p-block__head">Тимчасове блокування</div>
              <div className="p-block__body">
                Акаунт заблоковано до{" "}
                {new Date(user.blockedUntil + "Z").toLocaleString("uk-UA")}. Деякі
                дії недоступні.
              </div>
            </div>
          )}
          <div className="p-block cabinet-header">
            <div className="p-block__body cabinet-header__body">
              <div className="cabinet-header__left">
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt="Аватар"
                    className="cabinet-avatar"
                    onError={(e) => {
                      const target = e.currentTarget as HTMLImageElement;
                      target.style.display = "none";
                    }}
                  />
                ) : (
                  <span className="cabinet-avatar cabinet-avatar--empty">Фото</span>
                )}
                <div className="cabinet-header__info">
                  <strong>
                    {user.lastName} {user.firstName} {user.patronymic}
                  </strong>
                  <span className="cabinet-header__email">{user.email ?? "—"}</span>
                  <RoleBadges user={user} />
                </div>
              </div>
              <button type="button" className="cabinet-logout" onClick={onLogout}>
                Вийти
              </button>
            </div>
          </div>

          <CabinetTabs
            user={user}
            applications={applications}
            appointments={appointments}
            unread={unread}
            apStatusUi={AP_STATUS_UI}
            onUserUpdated={setUser}
            section={section}
            initialApp={initialApp}
            onNavigate={() => {
              setInitialApp(null);
              void loadUnread();
            }}
          />
        </>
      )}

    </PortalLayout>
  );
}

type CabinetTab = "profile" | "apps" | "settings";

function CabinetTabs({
  user,
  applications,
  appointments,
  unread,
  apStatusUi,
  onUserUpdated,
  section,
  initialApp,
  onNavigate,
}: {
  user: PublicUser;
  applications: ApplicationItem[];
  appointments: AppointmentItem[];
  unread: { applications: number; appointments: number };
  apStatusUi: Record<string, string>;
  onUserUpdated: (u: PublicUser) => void;
  section: CabinetTab | null;
  initialApp: string | null;
  onNavigate: () => void;
}) {
  const [highlight, setHighlight] = useState<string | null>(initialApp);
  const tab = section;

  useEffect(() => {
    if (initialApp) {
      setHighlight(initialApp);
      const el = document.getElementById(`app-${initialApp}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [initialApp]);

  const tabs: {
    id: CabinetTab;
    label: string;
    desc: string;
    icon: string;
    badge: number;
  }[] = [
    { id: "profile", label: "Профіль", desc: "Персональні дані та аватар", icon: "mdi:account-circle", badge: 0 },
    {
      id: "apps",
      label: "Мої анкети",
      desc: "Анкети та їх статуси",
      icon: "mdi:file-document-edit-outline",
      badge: unread.applications + unread.appointments,
    },
    { id: "settings", label: "Налаштування", desc: "Сповіщення, пароль, пошта", icon: "mdi:cog-outline", badge: 0 },
  ];

  const openTab = (t: CabinetTab) => {
    if (t === "apps") {
      void markSeen("applications");
      void markSeen("appointments");
    }
    onNavigate();
  };

  const tilePath: Record<CabinetTab, string> = {
    profile: "/cabinet/profile",
    apps: "/cabinet/my-forms",
    settings: "/cabinet/settings",
  };

  return (
    <>
      <div className="cabinet-tiles">
        {tabs.map((t) => (
          <Link
            key={t.id}
            to={tilePath[t.id]}
            className={`cabinet-tile${tab === t.id ? " is-active" : ""}`}
            onClick={() => openTab(t.id)}
          >
            <span className="cabinet-tile__icon">
              <Icon icon={t.icon} width={28} height={28} />
            </span>
            <span className="cabinet-tile__label">{t.label}</span>
            <span className="cabinet-tile__desc">{t.desc}</span>
            {t.badge > 0 && <span className="cabinet-tile__badge">{t.badge}</span>}
          </Link>
        ))}
      </div>

      {tab === "profile" && <ProfileTab user={user} onSaved={onUserUpdated} />}

      {tab === "apps" && (
        <div className="p-block">
          <div className="p-block__head p-block__head--teal">Мої анкети</div>
          <div className="p-block__body">
            <p className="cabinet-profile-note">
              Заповнити нову анкету (заявку на посаду, звернення або запис на
              прийом) можна на сторінці «Анкети».
            </p>
            {applications.length === 0 && appointments.length === 0 ? (
              <div className="cabinet-empty">
                <p>Ще немає заповнених анкет.</p>
              </div>
            ) : (
              <>
                {applications.length > 0 && (
                  <>
                    <div className="cabinet-apps__group">Заявки та звернення</div>
                    <ul className="cabinet-apps">
                      {applications.map((app) => (
                        <li
                          key={app.id}
                          id={`app-${app.id}`}
                          className={`cabinet-apps__wrap${highlight === app.id ? " is-highlighted" : ""}`}
                        >
                          <AppItem app={app} user={user} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
                {appointments.length > 0 && (
                  <>
                    <div className="cabinet-apps__group">Записи на прийом</div>
                    <ul className="cabinet-apps">
                      {appointments.map((a) => (
                        <li key={a.id} className="cabinet-apps__item">
                          <div className="cabinet-apps__head">
                            <strong>Запис на прийом</strong>
                            <span className={`cabinet-apps__status cabinet-apps__status--${a.status}`}>
                              {apStatusUi[a.status] ?? a.statusLabel}
                            </span>
                          </div>
                          <div className="cabinet-apps__date">
                            Бажана дата: {a.wantDate} ·{" "}
                            {new Date(a.createdAt + "Z").toLocaleString("uk-UA")}
                          </div>
                          <div className="cabinet-review-answers">
                            <p>{a.body}</p>
                          </div>
                          {(a.status === "accepted" || a.status === "rejected") && (
                            <div className="cabinet-apps__note">
                              Причина: {a.decisionNote || "Не вказана"}
                            </div>
                          )}
                          <AppointmentChat appointment={a} user={user} />
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {tab === "settings" && (
        <SettingsTab user={user} onUserUpdated={onUserUpdated} />
      )}
    </>
  );
}

function AppItem({ app, user }: { app: ApplicationItem; user: PublicUser }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DialogueMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<{ name: string; data: string } | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoOn, setVideoOn] = useState(false);
  const [closedLocal, setClosedLocal] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const isStaffUser = user.roles.some((role) => role !== "patient");

  const canManageMessage = (message: DialogueMessage) => {
    if (message.senderId === user.id) return isStaffUser;
    if (isStaffUser && user.roles.includes("sysadmin") && message.isReviewer) return true;
    return false;
  };

  const deleteMessage = async (messageId: string) => {
    if (!window.confirm("Видалити це повідомлення?")) return;
    setErr(null);
    const res = await deleteApplicationMessage(app.id, messageId);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEditingMessageId(null);
    await loadMessages();
  };

  const saveEditedMessage = async (messageId: string) => {
    const body = editingText.trim();
    if (!body) {
      setErr("Повідомлення не може бути порожнім");
      return;
    }
    setErr(null);
    const res = await updateApplicationMessage(app.id, messageId, body);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEditingMessageId(null);
    setEditingText("");
    await loadMessages();
  };

  const loadMessages = useCallback(async () => {
    const res = await fetchMessages(app.id);
    setMessages(res.messages);
    if (res.dialogueClosed) setClosedLocal(true);
  }, [app.id]);

  useEffect(() => {
    if (!open) return;
    void loadMessages();
    const t = window.setInterval(() => void loadMessages(), 2000);
    return () => window.clearInterval(t);
  }, [open, loadMessages]);

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const video = videoUrl.trim();
    if (!text.trim() && !file && !video && !doc) return;
    if (video && !/^https?:\/\//i.test(video)) {
      setErr("Некоректне посилання на відео");
      return;
    }
    setErr(null);
    setSending(true);
    let imageUrl: string | undefined;
    if (file) {
      try {
        imageUrl = await compressImageForChat(file);
      } catch {
        setSending(false);
        setErr("Не вдалося обробити зображення");
        return;
      }
    }
    const res = await sendMessage(
      app.id,
      text.trim(),
      imageUrl,
      video || undefined,
      doc ?? undefined,
    );
    setSending(false);
    if (res.ok) {
      setText("");
      setFile(null);
      setDoc(null);
      setVideoUrl("");
      void loadMessages();
    } else {
      setErr(res.error);
    }
  };

  const decided = app.status === "accepted" || app.status === "rejected";
  const closed = !!app.dialogueClosedAt || closedLocal;
  const chatAvailable = !decided && !closed && app.status !== "new";
  const historyOnly = decided || closed;

  return (
    <li className="cabinet-apps__item">
      <div className="cabinet-apps__head">
        <strong>{app.formTitle}</strong>
        <span className={`cabinet-apps__status cabinet-apps__status--${app.status}`}>
          {app.statusLabel}
        </span>
      </div>
      <div className="cabinet-apps__date">
        {new Date(app.createdAt + "Z").toLocaleString("uk-UA")}
      </div>
      {decided && (
        <div className="cabinet-apps__note">
          Причина: {app.decisionNote || "Не вказана"}
        </div>
      )}
      {(chatAvailable || historyOnly) && (
        <button
          type="button"
          className="cabinet-logout cabinet-chat-toggle"
          onClick={() => setOpen((v) => !v)}
        >
          {chatAvailable ? (open ? "Закрити діалог" : "Відкрити діалог") : "Історія діалогу"}
        </button>
      )}
      {!decided && !closed && !chatAvailable && (
        <div className="cabinet-apps__note">Діалог відкриється після початку розгляду</div>
      )}
      {!decided && closed && (
        <div className="cabinet-apps__note">Діалог завершено</div>
      )}
      {open && (chatAvailable || historyOnly) && (
        <div className="chat-modal-overlay" onClick={() => setOpen(false)}>
          <div className="chat-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chat-modal__head">
              <strong>Діалог — {app.formTitle}</strong>
              <button
                type="button"
                className="profile-modal__close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="chat-modal__body">
              {messages.length === 0 ? (
                <p className="cabinet-chat__empty">Повідомлень ще немає.</p>
              ) : (
            <ul className="cabinet-chat__list">
              {messages.map((m) => (
                <li
                  key={m.id}
                  className={`cabinet-chat__msg${m.isReviewer ? " cabinet-chat__msg--staff" : ""}`}
                >
                  <span className="cabinet-chat__who">{m.senderName}</span>
                  {editingMessageId === m.id ? (
                    <div className="cabinet-chat__edit">
                      <textarea
                        value={editingText}
                        onChange={(e) => setEditingText(e.target.value)}
                        rows={3}
                        maxLength={2000}
                      />
                      <div className="cabinet-chat__edit-actions">
                        <button type="button" className="portal-cta" onClick={() => void saveEditedMessage(m.id)}>
                          Зберегти
                        </button>
                        <button
                          type="button"
                          className="cabinet-action cabinet-action--no"
                          onClick={() => {
                            setEditingMessageId(null);
                            setEditingText("");
                          }}
                        >
                          Скасувати
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {m.body && <p>{m.body}</p>}
                      {m.imageUrl && (
                        <ChatImage url={m.imageUrl} />
                      )}
                      {m.videoUrl && <VideoPreview url={m.videoUrl} />}
                      {m.doc && (
                        <ChatDocCard name={m.doc.name} url={m.doc.url} size={m.doc.size} />
                      )}
                    </>
                  )}
                  {chatAvailable && canManageMessage(m) && (
                    <div className="cabinet-chat__actions">
                      {m.senderId === user.id && (
                        <button
                          type="button"
                          className="cabinet-chat__action-btn"
                          onClick={() => {
                            setEditingMessageId(m.id);
                            setEditingText(m.body || "");
                          }}
                        >
                          Редагувати
                        </button>
                      )}
                      {(m.senderId === user.id || user.roles.includes("sysadmin")) && (
                        <button
                          type="button"
                          className="cabinet-chat__action-btn cabinet-chat__action-btn--danger"
                          onClick={() => void deleteMessage(m.id)}
                        >
                          Видалити
                        </button>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
          {err && <p className="cabinet-profile-error">{err}</p>}
          {chatAvailable && (
          <form onSubmit={onSend} className="cabinet-chat__form">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Написати повідомлення..."
              maxLength={2000}
            />
            <label className="cabinet-chat__attach" title="Прикріпити зображення">
              <Icon icon="mdi:image-plus" width={18} height={18} />
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <label className="cabinet-chat__attach" title="Прикріпити документ (PDF, TXT, DOC, DOCX)">
              <Icon icon="mdi:file-document-plus-outline" width={18} height={18} />
              <input
                type="file"
                accept=".pdf,.txt,.doc,.docx"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  void readDocDataUrl(f)
                    .then((data) => setDoc({ name: f.name, data }))
                    .catch((er: Error) => setErr(er.message));
                }}
              />
            </label>
            <button
              type="button"
              className="cabinet-chat__attach"
              title="Додати відео за посиланням"
              onClick={() => setVideoOn((v) => !v)}
            >
              <Icon icon="mdi:video-outline" width={18} height={18} />
            </button>
            {file && <span className="cabinet-chat__file">{file.name}</span>}
            {doc && (
              <span className="cabinet-chat__file">
                {doc.name} ({formatFileSize(Math.round((doc.data.length * 3) / 4))})
                <button
                  type="button"
                  className="cabinet-chat__file-remove"
                  onClick={() => setDoc(null)}
                >
                  <Icon icon="mdi:close-circle" width={16} height={16} />
                </button>
              </span>
            )}
            <button type="submit" className="portal-cta" disabled={sending}>
              {sending ? "..." : "Надіслати"}
            </button>
            {videoOn && (
              <div className="cabinet-chat__video">
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="Посилання на відео (YouTube, TikTok)..."
                  maxLength={500}
                />
              </div>
            )}
          </form>
          )}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

function AppointmentChat({ appointment, user }: { appointment: AppointmentItem; user: PublicUser }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<DialogueMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [doc, setDoc] = useState<{ name: string; data: string } | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [videoOn, setVideoOn] = useState(false);
  const [closedLocal, setClosedLocal] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState("");
  const isStaffUser = user.roles.some((role) => role !== "patient");

  const canManageMessage = (message: DialogueMessage) => {
    if (message.senderId === user.id) return isStaffUser;
    if (isStaffUser && user.roles.includes("sysadmin") && message.isReviewer) return true;
    return false;
  };

  const deleteMessage = async (messageId: string) => {
    if (!window.confirm("Видалити це повідомлення?")) return;
    setErr(null);
    const res = await deleteAppointmentMessage(appointment.id, messageId);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEditingMessageId(null);
    await loadMessages();
  };

  const saveEditedMessage = async (messageId: string) => {
    const body = editingText.trim();
    if (!body) {
      setErr("Повідомлення не може бути порожнім");
      return;
    }
    setErr(null);
    const res = await updateAppointmentMessage(appointment.id, messageId, body);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setEditingMessageId(null);
    setEditingText("");
    await loadMessages();
  };
  const terminal = appointment.status === "accepted" || appointment.status === "rejected";
  const dialogueClosed = !!appointment.dialogueClosedAt || closedLocal;
  const closed = terminal || dialogueClosed;
  const chatAvailable = !terminal && !dialogueClosed && appointment.status !== "new";

  const loadMessages = useCallback(async () => {
    const res = await fetchAppointmentMessages(appointment.id);
    setMessages(res.messages);
    if (res.dialogueClosed) setClosedLocal(true);
  }, [appointment.id]);

  useEffect(() => {
    if (!open) return;
    void loadMessages();
    const t = window.setInterval(() => void loadMessages(), 2000);
    return () => window.clearInterval(t);
  }, [open, loadMessages]);

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const video = videoUrl.trim();
    const body = text.trim();
    if (!body && !file && !video && !doc) return;
    if (video && !/^https?:\/\//i.test(video)) {
      setErr("Некоректне посилання на відео");
      return;
    }
    setErr(null);
    setSending(true);
    let imageUrl: string | undefined;
    if (file) {
      try {
        imageUrl = await compressImageForChat(file);
      } catch {
        setSending(false);
        setErr("Не вдалося обробити зображення");
        return;
      }
    }
    const res = await sendAppointmentMessage(
      appointment.id,
      body,
      imageUrl,
      video || undefined,
      doc ?? undefined,
    );
    setSending(false);
    if (!res.ok) {
      setErr(res.error);
      return;
    }
    setText("");
    setFile(null);
    setDoc(null);
    setVideoUrl("");
    await loadMessages();
  };

  return (
    <div className="cabinet-chat">
      {(chatAvailable || closed) && (
        <button type="button" className="cabinet-chat__toggle" onClick={() => setOpen(!open)}>
          {chatAvailable ? (open ? "Закрити чат" : "Чат з адміністрацією") : "Історія діалогу"}
        </button>
      )}
      {!terminal && !dialogueClosed && appointment.status === "new" && (
        <div className="cabinet-apps__note">Діалог відкриється після початку розгляду</div>
      )}
      {!terminal && dialogueClosed && (
        <div className="cabinet-apps__note">Діалог завершено</div>
      )}
      {open && (chatAvailable || closed) && (
        <div className="chat-modal-overlay" onClick={() => setOpen(false)}>
          <div className="chat-modal" onClick={(e) => e.stopPropagation()}>
            <div className="chat-modal__head">
              <strong>Діалог — запис на прийом</strong>
              <button
                type="button"
                className="profile-modal__close"
                onClick={() => setOpen(false)}
              >
                ×
              </button>
            </div>
            <div className="chat-modal__body">
          <ul className="cabinet-chat__list">
            {messages.map((m) => (
              <li
                key={m.id}
                className={`cabinet-chat__msg${m.isReviewer ? " cabinet-chat__msg--staff" : " cabinet-chat__msg--user"}`}
              >
                <span className="cabinet-chat__author">{m.senderName}</span>
                {editingMessageId === m.id ? (
                  <div className="cabinet-chat__edit">
                    <textarea
                      value={editingText}
                      onChange={(e) => setEditingText(e.target.value)}
                      rows={3}
                      maxLength={2000}
                    />
                    <div className="cabinet-chat__edit-actions">
                      <button type="button" className="portal-cta" onClick={() => void saveEditedMessage(m.id)}>
                        Зберегти
                      </button>
                      <button
                        type="button"
                        className="cabinet-action cabinet-action--no"
                        onClick={() => {
                          setEditingMessageId(null);
                          setEditingText("");
                        }}
                      >
                        Скасувати
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {m.body && <p>{m.body}</p>}
                    {m.imageUrl && (
                      <ChatImage url={m.imageUrl} />
                    )}
                    {m.videoUrl && <VideoPreview url={m.videoUrl} />}
                    {m.doc && (
                      <ChatDocCard name={m.doc.name} url={m.doc.url} size={m.doc.size} />
                    )}
                  </>
                )}
                {chatAvailable && canManageMessage(m) && (
                  <div className="cabinet-chat__actions">
                    {m.senderId === user.id && (
                      <button
                        type="button"
                        className="cabinet-chat__action-btn"
                        onClick={() => {
                          setEditingMessageId(m.id);
                          setEditingText(m.body || "");
                        }}
                      >
                        Редагувати
                      </button>
                    )}
                    {(m.senderId === user.id || user.roles.includes("sysadmin")) && (
                      <button
                        type="button"
                        className="cabinet-chat__action-btn cabinet-chat__action-btn--danger"
                        onClick={() => void deleteMessage(m.id)}
                      >
                        Видалити
                      </button>
                    )}
                  </div>
                )}
                <span className="cabinet-chat__date">
                  {new Date(m.createdAt + "Z").toLocaleString("uk-UA")}
                </span>
              </li>
            ))}
          </ul>
          {err && <p className="cabinet-profile-error">{err}</p>}
          {chatAvailable && (
          <form onSubmit={onSend} className="cabinet-chat__form">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Написати повідомлення..."
              maxLength={2000}
            />
            <label className="cabinet-chat__attach" title="Прикріпити зображення">
              <Icon icon="mdi:image-plus" width={18} height={18} />
              <input
                type="file"
                accept="image/*"
                style={{ display: "none" }}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <label className="cabinet-chat__attach" title="Прикріпити документ (PDF, TXT, DOC, DOCX)">
              <Icon icon="mdi:file-document-plus-outline" width={18} height={18} />
              <input
                type="file"
                accept=".pdf,.txt,.doc,.docx"
                style={{ display: "none" }}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  void readDocDataUrl(f)
                    .then((data) => setDoc({ name: f.name, data }))
                    .catch((er: Error) => setErr(er.message));
                }}
              />
            </label>
            <button
              type="button"
              className="cabinet-chat__attach"
              title="Додати відео за посиланням"
              onClick={() => setVideoOn((v) => !v)}
            >
              <Icon icon="mdi:video-outline" width={18} height={18} />
            </button>
            {file && <span className="cabinet-chat__file">{file.name}</span>}
            {doc && (
              <span className="cabinet-chat__file">
                {doc.name} ({formatFileSize(Math.round((doc.data.length * 3) / 4))})
                <button
                  type="button"
                  className="cabinet-chat__file-remove"
                  onClick={() => setDoc(null)}
                >
                  <Icon icon="mdi:close-circle" width={16} height={16} />
                </button>
              </span>
            )}
            <button type="submit" className="portal-cta" disabled={sending}>
              {sending ? "..." : "Надіслати"}
            </button>
            {videoOn && (
              <div className="cabinet-chat__video">
                <input
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="Посилання на відео (YouTube, TikTok)..."
                  maxLength={500}
                />
              </div>
            )}
          </form>
          )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ProfileTab({
  user,
  onSaved,
}: {
  user: PublicUser;
  onSaved: (u: PublicUser) => void;
}) {
  const [firstName, setFirstName] = useState(user.firstName ?? "");
  const [lastName, setLastName] = useState(user.lastName ?? "");
  const [patronymic, setPatronymic] = useState(user.patronymic ?? "");
  const [gender, setGender] = useState(user.gender ?? "");
  const [age, setAge] = useState(user.age ? String(user.age) : "");
  const [bio, setBio] = useState(user.bio ?? "");
  const [robloxUsername, setRobloxUsername] = useState(user.robloxUsername ?? "");
  const [avatar, setAvatar] = useState<string | null>(user.avatar);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);

  const onAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await resizeAvatar(file);
      setAvatar(dataUrl);
    } catch {
      setError("Не вдалося обробити фото. Оберіть інше зображення.");
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const roblox = robloxUsername.trim();
    if (!ROBLOX_USERNAME_RE.test(roblox)) {
      setError("Roblox Username: 3–20 символів, латиниця, цифри та «_»");
      return;
    }
    setSaving(true);
    setError(null);
    setOkMsg(null);
    const res = await saveProfile({
      firstName,
      lastName,
      patronymic,
      gender,
      age: Number(age),
      avatar,
      bio,
      robloxUsername: roblox,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setOkMsg("Профіль збережено.");
    onSaved(res.user);
  };

  const registered = user.createdAt
    ? new Date(user.createdAt + "Z").toLocaleDateString("uk-UA")
    : "—";
  const positionsText = user.roles
    .filter((r) => r !== "patient" && r !== "employee" && r !== "sysadmin")
    .map((r) => ROLE_LABELS_UI[r] ?? r)
    .join(", ");
  const personalization = personalizationLabels(user.personalization ?? []);
  const rolesText = personalization
    .filter((p) => !p.id.startsWith("dept_"))
    .map((p) => p.label)
    .join(", ");
  const deptText = personalization
    .filter((p) => p.id.startsWith("dept_"))
    .map((p) => p.label)
    .join(", ");

  return (
    <div className="p-block">
      <div className="p-block__head p-block__head--teal">Профіль</div>
      <div className="p-block__body">
        <p className="cabinet-profile-note">
          Статус:{" "}
          <strong>
            {isOffDuty(toStaffStatus(user.staffStatus))
              ? vacationLabel(user.vacationEnd, user.staffStatus)
              : STAFF_STATUS_LABELS[toStaffStatus(user.staffStatus)]}
          </strong>
          {positionsText && <> · Посада: {positionsText}</>}
          {rolesText && <> · Ролі: {rolesText}</>}
          {user.specialization?.trim() && (
            <> · Спеціалізація: {user.specialization.trim()}</>
          )}
          {deptText && <> · Відділення: {deptText}</>}
        </p>
        <p className="cabinet-profile-note">Дата реєстрації: {registered}</p>
        <form onSubmit={onSubmit} className="cabinet-profile-form">
          <div className="cabinet-avatar-field">
            <span className="apps-field__label">Фото профілю</span>
            <div className="cabinet-avatar-row">
              {avatar ? (
                <img src={avatar} alt="Аватар" className="cabinet-avatar" />
              ) : (
                <span className="cabinet-avatar cabinet-avatar--empty">Фото</span>
              )}
              <label className="cabinet-avatar-upload">
                Обрати фото
                <input type="file" accept="image/*" onChange={(e) => void onAvatar(e)} hidden />
              </label>
              {avatar && (
                <button type="button" className="cabinet-logout" onClick={() => setAvatar(null)}>
                  Прибрати
                </button>
              )}
            </div>
          </div>
          <label className="apps-field">
            <span className="apps-field__label">
              Прізвище<em>*</em>
            </span>
            <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Ім'я<em>*</em>
            </span>
            <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              По батькові<em>*</em>
            </span>
            <input type="text" value={patronymic} onChange={(e) => setPatronymic(e.target.value)} required />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Стать<em>*</em>
            </span>
            <select value={gender} onChange={(e) => setGender(e.target.value)} required>
              <option value="" disabled>
                Оберіть...
              </option>
              <option value="male">Чоловіча</option>
              <option value="female">Жіноча</option>
            </select>
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Вік<em>*</em>
            </span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{1,2}"
              maxLength={2}
              placeholder="Напр. 25"
              value={age}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
                setAge(digits);
              }}
              required
            />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">Про себе</span>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Коротко про себе (необов'язково)"
              maxLength={300}
              rows={3}
            />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">Roblox Username<em>*</em></span>
            <input
              type="text"
              value={robloxUsername}
              onChange={(e) => setRobloxUsername(e.target.value)}
              placeholder="Ваш Roblox Username (не дисплей-нікнейм)"
              maxLength={20}
              required
            />
          </label>
          <DiscordLinkRow user={user} />
          {error && <p className="cabinet-profile-error">{error}</p>}
          {okMsg && <p className="cabinet-auth-msg cabinet-auth-msg--ok">{okMsg}</p>}
          <button type="submit" className="portal-cta" disabled={saving}>
            {saving ? "Збереження..." : "Зберегти профіль"}
          </button>
        </form>
      </div>
    </div>
  );
}

function SettingsTab({
  user,
  onUserUpdated,
}: {
  user: PublicUser;
  onUserUpdated: (u: PublicUser) => void;
}) {
  return (
    <>
      <EmailNotifBlock user={user} onUserUpdated={onUserUpdated} />
      <PasswordBlock user={user} onUserUpdated={onUserUpdated} />
      <EmailChangeBlock user={user} onUserUpdated={onUserUpdated} />
      <GoogleBlock user={user} />
      <DiscordBlock user={user} />
      <SessionsBlock />
      <AccountBlock />
    </>
  );
}

function EmailNotifBlock({
  user,
  onUserUpdated,
}: {
  user: PublicUser;
  onUserUpdated: (u: PublicUser) => void;
}) {
  const [settings, setSettings] = useState<SettingsData | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void fetchSettings().then(setSettings);
  }, []);

  const toggle = async (field: SettingsField, value: boolean) => {
    if (!settings) return;
    setSettings({ ...settings, [field]: value });
    setSaving(true);
    const saved = await saveSettings({ [field]: value });
    setSaving(false);
    if (saved) setSettings(saved);
    if (field === "emailNotifications") {
      onUserUpdated({ ...user, emailNotifications: value });
    }
  };

  const isReviewer = user.roles.some((r) =>
    ["sysadmin", "main_director", "med_director", "deputy_director"].includes(r),
  );
  const isOperator = user.roles.includes("operator");

  const row = (field: SettingsField, label: string) => (
    <label className="cabinet-settings__row" key={field}>
      <input
        type="checkbox"
        checked={settings?.[field] ?? true}
        onChange={(e) => void toggle(field, e.target.checked)}
        disabled={saving || !settings}
      />
      <span>{label}</span>
    </label>
  );

  return (
    <div className="p-block">
      <div className="p-block__head">Сповіщення</div>
      <div className="p-block__body cabinet-settings">
        <p className="cabinet-settings__group">Оновлення порталу</p>
        {row("notifyRelease", "Нові оновлення сайту: лист на пошту та сповіщення на сайті")}
        <p className="cabinet-settings__group">Сповіщення на пошту</p>
        {row("emailNotifications", "Про статус звернень, заявок та записів на прийом")}
        {row("notifyPatientDialogue", "Про нове повідомлення у діалозі від персоналу")}
        {isReviewer && (
          <>
            <p className="cabinet-settings__group">Звернення</p>
            {row("notifyNewApplication", "Нове звернення")}
            {row(
              "notifyApplicationDialogue",
              "Нове повідомлення пацієнта у діалозі звернення",
            )}
            <p className="cabinet-settings__group">Заявки на посаду</p>
            {row("notifyNewJob", "Нова заявка на посаду")}
            {row("notifyJobDialogue", "Нове повідомлення у діалозі заявки на посаду")}
          </>
        )}
        {isOperator && (
          <>
            <p className="cabinet-settings__group">Записи на прийом</p>
            {row("notifyNewAppointment", "Новий запис на прийом")}
            {row(
              "notifyAppointmentDialogue",
              "Нове повідомлення пацієнта у діалозі запису",
            )}
          </>
        )}
        {saving && <p className="cabinet-profile-note">Збереження...</p>}
      </div>
    </div>
  );
}

function PasswordBlock({
  user,
  onUserUpdated,
}: {
  user: PublicUser;
  onUserUpdated: (u: PublicUser) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [curPw, setCurPw] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) {
      setMsg({ ok: false, text: "Паролі не збігаються." });
      return;
    }
    setBusy(true);
    setMsg(null);
    const res = await passwordChangeStart(pw, user.hasPassword ? curPw : undefined);
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setMsg({
      ok: true,
      text: `Лист із підтвердженням надіслано на ${res.email}. Перейдіть за посиланням у листі, щоб завершити зміну пароля.`,
    });
    setOpen(false);
    setPw("");
    setPw2("");
    setCurPw("");
    onUserUpdated({ ...user, hasPassword: true });
  };

  return (
    <div className="p-block">
      <div className="p-block__head">Пароль</div>
      <div className="p-block__body cabinet-security">
        <div className="cabinet-security__row">
          <span>
            <strong>Статус:</strong>{" "}
            {user.hasPassword ? "встановлено" : "не встановлено"}
          </span>
          <button type="button" className="cabinet-logout" onClick={() => setOpen((v) => !v)}>
            {open ? "Скасувати" : user.hasPassword ? "Змінити пароль" : "Встановити пароль"}
          </button>
        </div>
        {open && (
          <form onSubmit={onSubmit} className="cabinet-auth-form">
            {user.hasPassword && (
              <label className="apps-field">
                <span className="apps-field__label">Поточний пароль</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  required
                />
              </label>
            )}
            <label className="apps-field">
              <span className="apps-field__label">Новий пароль (від 6 символів)</span>
              <input
                type="password"
                autoComplete="new-password"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                minLength={6}
                required
              />
            </label>
            <label className="apps-field">
              <span className="apps-field__label">Повторіть новий пароль</span>
              <input
                type="password"
                autoComplete="new-password"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                minLength={6}
                required
              />
            </label>
            <p className="cabinet-auth-note">
              Після збереження на пошту надійде лист із посиланням для підтвердження.
            </p>
            {msg && (
              <p
                className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
              >
                {msg.text}
              </p>
            )}
            <button type="submit" className="portal-cta" disabled={busy}>
              {busy ? "Надсилання..." : "Надіслати на підтвердження"}
            </button>
          </form>
        )}
        {msg && !open && (
          <p
            className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}

function EmailChangeBlock({
  user,
  onUserUpdated,
}: {
  user: PublicUser;
  onUserUpdated: (u: PublicUser) => void;
}) {
  const [open, setOpen] = useState(false);
  const [em, setEm] = useState("");
  const [pw, setPw] = useState("");
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const onStart = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const res = await emailChangeStart(em.trim().toLowerCase(), pw);
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setChallenge(res.challengeId);
    setMsg({ ok: true, text: `Код надіслано на ${em.trim()}. Він діє 10 хвилин.` });
  };

  const onVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setMsg(null);
    const res = await emailChangeVerify(challenge, code.trim());
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setMsg({ ok: true, text: `Email змінено на ${res.email}` });
    onUserUpdated({ ...user, email: res.email });
    setOpen(false);
    setChallenge(null);
    setCode("");
    setEm("");
    setPw("");
  };

  return (
    <div className="p-block">
      <div className="p-block__head">Email</div>
      <div className="p-block__body cabinet-security">
        <div className="cabinet-security__row">
          <span>
            <strong>Email:</strong> {user.email ?? "—"}
          </span>
          <button type="button" className="cabinet-logout" onClick={() => setOpen((v) => !v)}>
            {open ? "Скасувати" : "Змінити email"}
          </button>
        </div>
        {open && (
          <form onSubmit={challenge ? onVerify : onStart} className="cabinet-auth-form">
            <label className="apps-field">
              <span className="apps-field__label">Новий email</span>
              <input
                type="email"
                value={em}
                onChange={(e) => setEm(e.target.value)}
                disabled={!!challenge}
                required
              />
            </label>
            {user.hasPassword && (
              <label className="apps-field">
                <span className="apps-field__label">Поточний пароль</span>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  disabled={!!challenge}
                  required
                />
              </label>
            )}
            {challenge && (
              <label className="apps-field">
                <span className="apps-field__label">6-значний код з листа</span>
                <input
                  className="cabinet-auth-code"
                  type="text"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </label>
            )}
            {msg && (
              <p
                className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
              >
                {msg.text}
              </p>
            )}
            <button
              type="submit"
              className="portal-cta"
              disabled={busy || (!!challenge && code.length !== 6)}
            >
              {busy ? "Надсилання..." : challenge ? "Підтвердити код" : "Надіслати код"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function GoogleBlock({ user }: { user: PublicUser }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const onLink = async () => {
    setBusy(true);
    setMsg(null);
    const res = await googleLinkStart();
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    window.location.href = res.url;
  };

  const onUnlink = async () => {
    setBusy(true);
    setMsg(null);
    const res = await googleUnlink();
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setMsg({ ok: true, text: "Google-акаунт відв'язано." });
    window.location.reload();
  };

  return (
    <div className="p-block">
      <div className="p-block__head">Google-акаунт</div>
      <div className="p-block__body cabinet-security">
        <div className="cabinet-security__row">
          <span>
            <strong>Статус:</strong>{" "}
            {user.googleLinked ? "прив'язано" : "не прив'язано"}
          </span>
          {user.googleLinked ? (
            <button type="button" className="cabinet-logout" onClick={() => void onUnlink()} disabled={busy}>
              {busy ? "..." : "Відв'язати"}
            </button>
          ) : (
            <button type="button" className="cabinet-logout" onClick={() => void onLink()} disabled={busy}>
              {busy ? "..." : "Прив'язати"}
            </button>
          )}
        </div>
        <p className="cabinet-auth-note">
          Google аккаунт доступний як для реєстрації, так і для входу, якщо акаунт уже створено.
        </p>
        {msg && (
          <p
            className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}

function DiscordLinkRow({ user, showNote }: { user: PublicUser; showNote?: boolean }) {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const onLink = async () => {
    setBusy(true);
    setMsg(null);
    const res = await discordLinkStart();
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    window.location.href = res.url;
  };

  const onUnlink = async () => {
    setBusy(true);
    setMsg(null);
    const res = await discordUnlink();
    setBusy(false);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setMsg({ ok: true, text: "Discord-акаунт відв'язано." });
    window.location.reload();
  };

  return (
    <>
      <div className="cabinet-security__row">
        <span>
          <strong>Статус:</strong>{" "}
          {user.discordLinked
            ? user.discordUsername
              ? `прив'язано (${user.discordUsername})`
              : "прив'язано"
            : "не прив'язано"}
        </span>
        {user.discordLinked ? (
          <button type="button" className="cabinet-logout" onClick={() => void onUnlink()} disabled={busy}>
            {busy ? "..." : "Відв'язати"}
          </button>
        ) : (
          <button type="button" className="cabinet-logout" onClick={() => void onLink()} disabled={busy}>
            {busy ? "..." : "Прив'язати"}
          </button>
        )}
      </div>
      {showNote && (
        <p className="cabinet-auth-note">
          Реєстрація через Discord недоступна, але можна увійти через нього, якщо акаунт уже створено.
        </p>
      )}
      {msg && (
        <p className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}>
          {msg.text}
        </p>
      )}
    </>
  );
}

function DiscordBlock({ user }: { user: PublicUser }) {
  return (
    <div className="p-block">
      <div className="p-block__head">Discord-акаунт</div>
      <div className="p-block__body cabinet-security">
        <DiscordLinkRow user={user} showNote />
      </div>
    </div>
  );
}

function SessionsBlock() {
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busyToken, setBusyToken] = useState<string | null>(null);

  const load = useCallback(async () => {
    const items = await fetchSessions();
    setSessions(items);
    setLoaded(true);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onRevoke = async (token: string) => {
    setBusyToken(token);
    setMsg(null);
    const res = await revokeSession(token);
    setBusyToken(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setMsg({ ok: true, text: "Сесію завершено." });
    void load();
  };

  return (
    <div className="p-block">
      <div className="p-block__head">Активні сесії</div>
      <div className="p-block__body cabinet-security">
        {loaded && sessions.length === 0 && (
          <p className="cabinet-auth-note">Активних сесій не знайдено.</p>
        )}
        <ul className="cabinet-sessions">
          {sessions.map((s) => (
            <li
              key={s.token}
              className={`cabinet-sessions__item${s.isCurrent ? " is-current" : ""}`}
            >
              <div className="cabinet-sessions__meta">
                <strong>{s.isCurrent ? "Поточна сесія" : "Інша сесія"}</strong>
                <span className="cabinet-sessions__ua">{formatUaShort(s.userAgent)}</span>
                <span>
                  IP: {s.ip ? formatIp(s.ip) : "—"}
                  {s.country ? ` · ${formatCountry(s.country)}` : ""}
                </span>
                <span>
                  Остання активність:{" "}
                  {s.lastSeen ? new Date(s.lastSeen + "Z").toLocaleString("uk-UA") : "—"}
                </span>
              </div>
              {!s.isCurrent && (
                <button
                  type="button"
                  className="cabinet-logout"
                  disabled={busyToken === s.token}
                  onClick={() => void onRevoke(s.token)}
                >
                  {busyToken === s.token ? "..." : "Завершити"}
                </button>
              )}
            </li>
          ))}
        </ul>
        {msg && (
          <p
            className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}

function AccountBlock() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState<"export" | "delete" | null>(null);
  const [comment, setComment] = useState("");

  const onRequest = async (kind: "export" | "delete") => {
    setBusy(kind);
    setMsg(null);
    const res = await accountRequest(kind, comment.trim());
    setBusy(null);
    if (!res.ok) {
      setMsg({ ok: false, text: res.error });
      return;
    }
    setComment("");
    setMsg({
      ok: true,
      text:
        kind === "export"
          ? "Запит на експорт даних надіслано адміністрації."
          : "Запит на видалення акаунта надіслано адміністрації.",
    });
  };

  return (
    <div className="p-block">
      <div className="p-block__head">Дані та акаунт</div>
      <div className="p-block__body cabinet-security">
        <label className="cabinet-field">
          <span>Коментар до запиту (необов'язково)</span>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={500}
            rows={2}
            placeholder="Наприклад: прошу надіслати дані на пошту до п'ятниці"
          />
        </label>
        <div className="cabinet-security__row">
          <span>Експорт ваших даних</span>
          <button
            type="button"
            className="cabinet-logout"
            onClick={() => void onRequest("export")}
            disabled={busy !== null}
          >
            {busy === "export" ? "..." : "Запит на експорт"}
          </button>
        </div>
        <div className="cabinet-security__row">
          <span>Видалення акаунта</span>
          <button
            type="button"
            className="cabinet-logout"
            onClick={() => void onRequest("delete")}
            disabled={busy !== null}
          >
            {busy === "delete" ? "..." : "Запит на видалення"}
          </button>
        </div>
        {msg && (
          <p
            className={`cabinet-auth-msg ${msg.ok ? "cabinet-auth-msg--ok" : "cabinet-auth-msg--err"}`}
          >
            {msg.text}
          </p>
        )}
      </div>
    </div>
  );
}

function resizeAvatar(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Не вдалося прочитати файл"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Некоректне зображення"));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas недоступний"));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function ProfileForm({
  user,
  onSaved,
  onCancel,
}: {
  user: PublicUser;
  onSaved: (user: PublicUser) => void;
  onCancel: () => void;
}) {
  const [firstName, setFirstName] = useState(user.firstName ?? "");
  const [lastName, setLastName] = useState(user.lastName ?? "");
  const [patronymic, setPatronymic] = useState(user.patronymic ?? "");
  const [gender, setGender] = useState(user.gender ?? "");
  const [age, setAge] = useState(user.age ? String(user.age) : "");
  const [robloxUsername, setRobloxUsername] = useState(user.robloxUsername ?? "");
  const [avatar, setAvatar] = useState<string | null>(user.avatar);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    try {
      const dataUrl = await resizeAvatar(file);
      setAvatar(dataUrl);
    } catch {
      setError("Не вдалося обробити фото. Оберіть інше зображення.");
    }
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const roblox = robloxUsername.trim();
    if (!ROBLOX_USERNAME_RE.test(roblox)) {
      setError("Roblox Username: 3–20 символів, латиниця, цифри та «_»");
      return;
    }
    setSaving(true);
    setError(null);
    const res = await saveProfile({
      firstName,
      lastName,
      patronymic,
      gender,
      age: Number(age),
      avatar,
      robloxUsername: roblox,
    });
    setSaving(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSaved(res.user);
  };

  return (
    <div className="p-block">
      <div className="p-block__head p-block__head--teal">Заповніть профіль</div>
      <div className="p-block__body">
        <p className="cabinet-profile-note">
          Вкажіть ПІБ українською, стать, вік та Roblox Username — інакше користування
          порталом обмежено.
        </p>
        {user.pending && (
          <p className="cabinet-profile-note">
            Реєстрацію ще не завершено. Акаунт стає повноцінним лише після збереження
            профілю — якщо вийти з цієї сторінки, його буде видалено і доведеться
            зареєструватися заново.
          </p>
        )}
        <form onSubmit={onSubmit} className="cabinet-profile-form">
          <label className="apps-field">
            <span className="apps-field__label">
              Прізвище<em>*</em>
            </span>
            <input
              type="text"
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              required
            />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Ім'я<em>*</em>
            </span>
            <input
              type="text"
              value={firstName}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              По батькові<em>*</em>
            </span>
            <input
              type="text"
              value={patronymic}
              onChange={(e) => setPatronymic(e.target.value)}
              required
            />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Стать<em>*</em>
            </span>
            <select value={gender} onChange={(e) => setGender(e.target.value)} required>
              <option value="" disabled>
                Оберіть...
              </option>
              <option value="male">Чоловіча</option>
              <option value="female">Жіноча</option>
            </select>
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Вік<em>*</em>
            </span>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]{1,2}"
              maxLength={2}
              placeholder="Напр. 25"
              value={age}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 2);
                setAge(digits);
              }}
              required
            />
          </label>
          <label className="apps-field">
            <span className="apps-field__label">
              Roblox Username<em>*</em>
            </span>
            <input
              type="text"
              value={robloxUsername}
              onChange={(e) => setRobloxUsername(e.target.value)}
              placeholder="Ваш Roblox Username (не дисплей-нікнейм)"
              maxLength={20}
              required
            />
          </label>
          <DiscordLinkRow user={user} />
          <div className="cabinet-avatar-field">
            <span className="apps-field__label">Фото профілю</span>
            <div className="cabinet-avatar-row">
              {avatar ? (
                <img src={avatar} alt="Аватар" className="cabinet-avatar" />
              ) : (
                <span className="cabinet-avatar cabinet-avatar--empty">Фото</span>
              )}
              <label className="cabinet-avatar-upload">
                Обрати фото
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void onAvatar(e)}
                  hidden
                />
              </label>
              {avatar && (
                <button
                  type="button"
                  className="cabinet-logout"
                  onClick={() => setAvatar(null)}
                >
                  Прибрати
                </button>
              )}
            </div>
          </div>
          {error && <p className="cabinet-profile-error">{error}</p>}
          <button type="submit" className="portal-cta" disabled={saving}>
            {saving ? "Збереження..." : "Зберегти профіль"}
          </button>
          {user.pending && (
            <button type="button" className="cabinet-logout" onClick={onCancel}>
              Скасувати реєстрацію
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
