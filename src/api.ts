const API_BASE = "https://sh-site.xeraze-official.workers.dev";
const TOKEN_KEY = "sh_token";

/** Максимальний час очікування відповіді від API, мс. */
const FETCH_TIMEOUT_MS = 15_000;

/** Таймаут для вивантажень (експорт, архів аудиту): вони більші за звичайні запити. */
const DOWNLOAD_TIMEOUT_MS = 60_000;

export interface RoleLabel {
  role: string;
  label: string;
}

export interface PublicUser {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  patronymic: string | null;
  gender: string | null;
  age: number | null;
  avatar: string | null;
  roles: string[];
  roleLabels: RoleLabel[];
  specialization: string | null;
  personalization: string[];
  staffStatus: string;
  vacationEnd: string | null;
  needsProfile: boolean;
  emailNotifications: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
  discordLinked: boolean;
  bio: string | null;
  discordUsername: string | null;
  robloxUsername: string | null;
  createdAt: string;
  pending: boolean;
  warnings: number;
  blockedUntil: string | null;
}

export interface ApplicationItem {
  id: string;
  formId: string;
  formTitle: string;
  answers: { label: string; value: string }[];
  status: string;
  statusLabel: string;
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  author?: {
    id: string;
    name: string;
    email: string | null;
    age?: number | null;
    registeredAt?: string | null;
    bio?: string | null;
    avatar?: string | null;
    roles?: string[];
    specialization?: string | null;
    personalization?: string[];
    staffStatus?: string;
    discordUsername?: string | null;
    robloxUsername?: string | null;
  };
  reviewer?: {
    id: string;
    name: string;
    email: string | null;
    registeredAt?: string | null;
    bio?: string | null;
    avatar: string | null;
    roles?: string[];
    specialization?: string | null;
    personalization?: string[];
    staffStatus?: string;
    discordUsername?: string | null;
    robloxUsername?: string | null;
  } | null;
  dialogueClosedAt?: string | null;
}

export interface NotificationItem {
  id: string;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  createdAt: string;
}

export interface AnnouncementDoc {
  name: string;
  url: string;
  size: number;
}

export interface AnnouncementItem {
  id: string;
  type: "short" | "regular";
  title: string | null;
  summary: string | null;
  text: string;
  tags: string[];
  visibility: string;
  active: number;
  archived: boolean;
  createdAt: string;
  images: string[];
  videoLinks: string[];
  bannerImage: string | null;
  bannerVideo: string | null;
  documents: AnnouncementDoc[];
}

export interface PublicAnnouncement {
  id: string;
  type: string;
  title: string | null;
  summary: string | null;
  text: string;
  tags: string[];
  visibility: string;
  images: string[];
  videoLinks: string[];
  bannerImage: string | null;
  bannerVideo: string | null;
  documents: AnnouncementDoc[];
  createdAt: string;
  likes: number;
  liked: boolean;
  category?: string;
  archived: boolean;
}

export interface AppointmentItem {
  id: string;
  body: string;
  wantDate: string;
  status: string;
  statusLabel: string;
  createdAt: string;
  decidedAt: string | null;
  decisionNote: string | null;
  author?: {
    id: string;
    name: string;
    email: string | null;
    age?: number | null;
    registeredAt?: string | null;
    bio?: string | null;
    avatar?: string | null;
    roles?: string[];
    specialization?: string | null;
    personalization?: string[];
    staffStatus?: string;
    discordUsername?: string | null;
    robloxUsername?: string | null;
  };
  operator?: {
    id: string;
    name: string;
    email: string | null;
    registeredAt?: string | null;
    bio?: string | null;
    avatar: string | null;
    roles?: string[];
    specialization?: string | null;
    personalization?: string[];
    staffStatus?: string;
    discordUsername?: string | null;
    robloxUsername?: string | null;
  } | null;
  msgCount?: number;
  dialogueClosedAt?: string | null;
}

export interface DialogueMessage {
  id: string;
  senderId: string;
  body: string;
  createdAt: string;
  senderName: string;
  isReviewer: boolean;
  imageUrl?: string | null;
  videoUrl?: string | null;
  doc?: { name: string; url: string; size: number } | null;
}

export interface InviteItem {
  token: string;
  role: string;
  roleLabel: string;
  email: string | null;
  expiresAt: string;
  link: string;
}

export interface InvitesResult {
  invites: InviteItem[];
  assignable: string[];
}

const TOKEN_COOKIE = "sh_token";

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const part = document.cookie.split("; ").find((c) => c.startsWith(prefix));
  if (!part) return null;
  try {
    return decodeURIComponent(part.slice(prefix.length));
  } catch {
    return null;
  }
}

function writeCookie(name: string, value: string | null, maxAge: number): void {
  try {
    document.cookie = value
      ? `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; samesite=lax`
      : `${name}=; path=/; max-age=0; samesite=lax`;
  } catch {
    return;
  }
}

export function getToken(): string | null {
  let local: string | null = null;
  try {
    local = localStorage.getItem(TOKEN_KEY);
  } catch {
    local = null;
  }
  if (local) return local;
  const fromCookie = readCookie(TOKEN_COOKIE);
  if (fromCookie) {
    try {
      localStorage.setItem(TOKEN_KEY, fromCookie);
    } catch {
      return fromCookie;
    }
    return fromCookie;
  }
  return null;
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    writeCookie(TOKEN_COOKIE, token, token ? 60 * 60 * 24 * 30 : 0);
    return;
  }
  writeCookie(TOKEN_COOKIE, token, token ? 60 * 60 * 24 * 30 : 0);
}

export function loginUrl(extra?: string): string {
  const redirect = extra ? `/cabinet${extra}` : "/cabinet";
  return `${API_BASE}/auth/google?redirect=${encodeURIComponent(redirect)}`;
}

export function discordLoginUrl(extra?: string): string {
  const redirect = extra ? `/cabinet${extra}` : "/cabinet";
  return `${API_BASE}/auth/discord?redirect=${encodeURIComponent(redirect)}`;
}

async function apiFetch<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
  attempt = 0,
): Promise<
  | { ok: true; data: T }
  | { ok: false; status: number; error: string; data: Partial<T> }
> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: options.method ?? "GET",
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      // Запит без відповіді не має висіти вічно: таймаут кидає ту саму
      // гілку catch, що й недоступний сервер (з повтором лише для GET).
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    const data = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data.error ?? "Помилка сервера",
        data,
      };
    }
    return { ok: true, data };
  } catch {
    const method = options.method ?? "GET";
    if (method === "GET" && attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 700 * (attempt + 1)));
      return apiFetch(path, options, attempt + 1);
    }
    return { ok: false, status: 0, error: "Сервер недоступний", data: {} as Partial<T> };
  }
}

export type MeResult =
  | { ok: true; user: PublicUser | null }
  | { ok: false; error: string; status: number };

export async function fetchMeResult(): Promise<MeResult> {
  const res = await apiFetch<{ user: PublicUser | null }>("/api/me");
  if (res.ok) return { ok: true, user: res.data.user ?? null };
  return { ok: false, error: res.error, status: res.status };
}

export async function fetchMe(): Promise<PublicUser | null> {
  const res = await fetchMeResult();
  return res.ok ? res.user : null;
}

export async function saveProfile(input: {
  firstName: string;
  lastName: string;
  patronymic: string;
  gender: string;
  age: number;
  avatar?: string | null;
  bio?: string | null;
  discordUsername?: string | null;
  robloxUsername?: string | null;
}): Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }> {
  const res = await apiFetch<{ user: PublicUser }>("/api/profile", {
    method: "POST",
    body: input,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, user: res.data.user };
}

export interface AuthChallengeStart {
  challengeId: string;
  email: string;
}

export interface AuthVerifyResult {
  token: string;
  user: PublicUser;
}

export async function registerStart(input: {
  email: string;
  password: string;
  turnstileToken: string;
}): Promise<{ ok: true; challengeId: string } | { ok: false; error: string }> {
  const res = await apiFetch<AuthChallengeStart>("/api/auth/register/start", {
    method: "POST",
    body: input,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, challengeId: res.data.challengeId };
}

export async function registerVerify(
  challengeId: string,
  code: string,
): Promise<{ ok: true; token: string; user: PublicUser } | { ok: false; error: string }> {
  const res = await apiFetch<AuthVerifyResult>("/api/auth/register/verify", {
    method: "POST",
    body: { challengeId, code },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, token: res.data.token, user: res.data.user };
}

export async function loginPassword(
  email: string,
  password: string,
  turnstileToken: string,
): Promise<{ ok: true; challengeId: string; email: string } | { ok: false; error: string }> {
  const res = await apiFetch<{ challengeId: string; email: string }>("/api/auth/login/password", {
    method: "POST",
    body: { email, password, turnstileToken },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, challengeId: res.data.challengeId, email: res.data.email };
}

export async function loginVerify(
  challengeId: string,
  code: string,
): Promise<{ ok: true; token: string; user: PublicUser } | { ok: false; error: string }> {
  const res = await apiFetch<AuthVerifyResult>("/api/auth/login/verify", {
    method: "POST",
    body: { challengeId, code },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, token: res.data.token, user: res.data.user };
}

export async function setPassword(
  newPassword: string,
  currentPassword?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch<{ ok: boolean }>("/api/auth/set-password", {
    method: "POST",
    body: { newPassword, currentPassword },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function emailChangeStart(
  email: string,
  password: string,
): Promise<{ ok: true; challengeId: string } | { ok: false; error: string }> {
  const res = await apiFetch<AuthChallengeStart>("/api/auth/email-change/start", {
    method: "POST",
    body: { email, password },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, challengeId: res.data.challengeId };
}

export async function emailChangeVerify(
  challengeId: string,
  code: string,
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const res = await apiFetch<{ ok: boolean; email: string }>(
    "/api/auth/email-change/verify",
    { method: "POST", body: { challengeId, code } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, email: res.data.email };
}

export async function passwordChangeStart(
  newPassword: string,
  currentPassword?: string,
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const res = await apiFetch<{ ok: boolean; email: string }>(
    "/api/auth/password-change/start",
    { method: "POST", body: { newPassword, currentPassword } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, email: res.data.email };
}

export async function passwordChangeConfirm(
  token: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch<{ ok: boolean }>(
    "/api/auth/password-change/confirm",
    { method: "POST", body: { token } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function googleLinkStart(): Promise<
  { ok: true; url: string } | { ok: false; error: string }
> {
  const res = await apiFetch<{ url: string }>("/api/auth/google/link", {
    method: "POST",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, url: res.data.url };
}

export async function googleUnlink(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const res = await apiFetch<{ ok: boolean }>("/api/auth/google/unlink", {
    method: "POST",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function discordLinkStart(): Promise<
  { ok: true; url: string } | { ok: false; error: string }
> {
  const res = await apiFetch<{ url: string }>("/api/auth/discord/link", {
    method: "POST",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, url: res.data.url };
}

export async function discordUnlink(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const res = await apiFetch<{ ok: boolean }>("/api/auth/discord/unlink", {
    method: "POST",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function accountRequest(
  kind: "export" | "delete",
  comment?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch<{ ok: boolean }>("/api/account/request", {
    method: "POST",
    body: { kind, comment: comment ?? "" },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export interface AdminUserItem {
  id: string;
  email: string | null;
  name: string;
  lastName?: string | null;
  firstName?: string | null;
  patronymic?: string | null;
  roles: string[];
  avatar?: string | null;
  age?: number | null;
  bio?: string | null;
  specialization?: string | null;
  personalization?: string[];
  discordUsername?: string | null;
  robloxUsername?: string | null;
  banned: boolean;
  bannedReason: string | null;
  bannedAt: string | null;
  lastIp: string | null;
  lastUa: string | null;
  lastCountry: string | null;
  lastSeen: string | null;
  createdAt: string;
  warnings: number;
  warningReason: string | null;
  warningList?: { n: number; reason: string | null; createdAt: string }[];
  blockedUntil: string | null;
  staffStatus?: string;
  vacationEnd?: string | null;
  staffStatusReason?: string | null;
}

export async function fetchAdminUsers(): Promise<AdminUserItem[]> {
  const res = await apiFetch<{ users: AdminUserItem[] }>("/api/admin/users");
  if (!res.ok) return [];
  return res.data.users;
}

export interface StaffEmployeeItem {
  id: string;
  email: string | null;
  name: string;
  roles: string[];
  specialization: string | null;
  personalization: string[];
  staffStatus?: string;
  vacationStart?: string | null;
  vacationEnd?: string | null;
  staffStatusReason?: string | null;
  avatar?: string | null;
  age?: number | null;
  bio?: string | null;
  createdAt?: string;
  discordUsername?: string | null;
  robloxUsername?: string | null;
}

export async function fetchStaffEmployees(): Promise<StaffEmployeeItem[]> {
  const res = await apiFetch<{ employees: StaffEmployeeItem[] }>("/api/staff/employees");
  if (!res.ok) return [];
  return res.data.employees;
}

export interface DepartmentStaffItem {
  id: string;
  name: string;
  gender: string | null;
  roles: string[];
  specialization: string | null;
  personalization: string[];
  staffStatus: string;
  vacationEnd?: string | null;
  avatar: string | null;
  age: number | null;
  bio: string | null;
}

export async function fetchDepartmentStaff(): Promise<DepartmentStaffItem[]> {
  const res = await apiFetch<{ employees: DepartmentStaffItem[] }>("/api/departments/staff");
  if (!res.ok) return [];
  return res.data.employees;
}

let deptStaffCache: DepartmentStaffItem[] | null = null;
let deptStaffLoading: Promise<DepartmentStaffItem[]> | null = null;

export function fetchDepartmentStaffOnce(): Promise<DepartmentStaffItem[]> {
  if (deptStaffCache) return Promise.resolve(deptStaffCache);
  if (!deptStaffLoading) {
    deptStaffLoading = fetchDepartmentStaff().then((items) => {
      if (items.length === 0) {
        deptStaffLoading = null;
        return [] as DepartmentStaffItem[];
      }
      deptStaffCache = items;
      return items;
    });
  }
  return deptStaffLoading;
}

export interface ChangelogCommit {
  sha: string;
  message: string;
  date: string | null;
  url: string;
}

export interface ChangelogVersion {
  name: string;
  date: string | null;
  /** Текст опису релізу з GitHub; для старих версій може бути відсутнім. */
  body?: string | null;
  commits: ChangelogCommit[];
}

export interface Changelog {
  versions: ChangelogVersion[];
  unreleased: ChangelogVersion;
}

export async function fetchChangelog(): Promise<Changelog | null> {
  const res = await apiFetch<Changelog>("/api/changelog");
  if (!res.ok) return null;
  return res.data;
}

export async function adminSetStaffStatus(
  userId: string,
  status: string,
  dates?: {
    vacationStart?: string | null;
    vacationEnd?: string | null;
    reason?: string | null;
  },
): Promise<{ ok: boolean; error?: string }> {
  const res = await apiFetch<{ ok: boolean; error?: string }>("/api/admin/staff-status", {
    method: "POST",
    body: {
      userId,
      status,
      vacationStart: dates?.vacationStart ?? null,
      vacationEnd: dates?.vacationEnd ?? null,
      reason: dates?.reason ?? null,
    },
  });
  return res.ok ? res.data : { ok: false, error: res.data?.error };
}

export async function adminSetBan(
  id: string,
  banned: boolean,
  reason?: string,
  opts?: { banIp?: boolean; banUa?: boolean },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch<{ ok: boolean }>(`/api/admin/users/${id}/ban`, {
    method: "POST",
    body: { banned, reason, banIp: opts?.banIp, banUa: opts?.banUa },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function adminUserAction(
  id: string,
  action: "warn" | "timeout" | "unblock" | "delete" | "remove_warning" | "edit_name",
  payload?: {
    reason?: string;
    hours?: number;
    warningId?: string;
    lastName?: string;
    firstName?: string;
    patronymic?: string;
  },
): Promise<
  { ok: true; warnings?: number; blockedUntil?: string | null } | { ok: false; error: string }
> {
  const res = await apiFetch<{ warnings?: number; blockedUntil?: string | null }>(
    `/api/admin/users/${id}/${action}`,
    { method: "POST", body: payload ?? {} },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return {
    ok: true,
    warnings: res.data.warnings,
    blockedUntil: res.data.blockedUntil ?? null,
  };
}

export async function adminExportUser(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const headers: Record<string, string> = {};
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}/api/admin/users/${id}/export`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error ?? "Не вдалося експортувати" };
    }
    const text = await res.text();
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `user-${id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, error: "Помилка експорту" };
  }
}

export interface AccountRequestItem {
  id: string;
  userId: string;
  kind: string;
  status: string;
  createdAt: string;
  comment?: string | null;
  email: string | null;
  name: string;
}

export interface WarningHistoryItem {
  id: string;
  kind: string;
  reason: string | null;
  createdAt: string;
  issuedBy: { id: string; name: string } | null;
}

export async function fetchUserWarnings(
  id: string,
): Promise<WarningHistoryItem[]> {
  const res = await apiFetch<{ warnings: WarningHistoryItem[] }>(
    `/api/admin/users/${id}/warnings`,
  );
  if (!res.ok) return [];
  return res.data.warnings;
}

export interface AuditEntry {
  id: string;
  action: string;
  details: string | null;
  createdAt: string;
  actor: { id: string; name: string } | null;
  target: { id: string; name: string } | null;
}

export async function fetchAuditLog(): Promise<AuditEntry[]> {
  const res = await apiFetch<{ entries: AuditEntry[] }>("/api/admin/audit");
  if (!res.ok) return [];
  return res.data.entries;
}

export interface EmailLogItem {
  id: string;
  email: string;
  subject: string;
  via: string | null;
  ok: boolean;
  error: string | null;
  code: string | null;
  createdAt: string;
}

export interface EmailLogStats {
  total: number;
  delivered: number;
  failed: number;
}

export interface EmailRetryItem {
  email: string;
  subject: string;
  attempts: number;
  nextAttemptAt: string;
  createdAt: string;
}

export interface EmailLogData {
  emails: EmailLogItem[];
  stats: EmailLogStats;
  queue: EmailRetryItem[];
}

export async function fetchEmailLog(): Promise<EmailLogData> {
  const res = await apiFetch<EmailLogData>("/api/admin/emails");
  if (!res.ok) return { emails: [], stats: { total: 0, delivered: 0, failed: 0 }, queue: [] };
  return res.data;
}

export interface AuditArchiveItem {
  month: string;
  size: number;
  entries: number;
  createdAt: string;
  available: boolean;
}

export async function fetchAuditArchives(): Promise<AuditArchiveItem[]> {
  const res = await apiFetch<{ archives: AuditArchiveItem[] }>(
    "/api/admin/audit/archives",
  );
  if (!res.ok) return [];
  return res.data.archives;
}

export async function downloadAuditArchive(
  month: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const headers: Record<string, string> = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  try {
    const res = await fetch(`${API_BASE}/api/admin/audit/archives/${month}`, {
      headers,
      signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      return { ok: false, error: data.error ?? "Не вдалося завантажити архів" };
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-${month}.json`;
    a.click();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, error: "Сервер недоступний" };
  }
}

export async function fetchAccountRequests(): Promise<AccountRequestItem[]> {
  const res = await apiFetch<{ requests: AccountRequestItem[] }>("/api/admin/account-requests");
  if (!res.ok) return [];
  return res.data.requests;
}

export async function resolveAccountRequest(
  id: string,
  done: boolean,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/admin/account-requests`, {
    method: "POST",
    body: { id, done, note },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

/**
 * Системне повідомлення (розсилка): сповіщення на сайті + листи на пошту.
 * Листи йдуть партіями по 10 — Gmail обмежує швидкість масової розсилки,
 * тож виклик повторюється, доки сервер відповідає `pending > 0`.
 */
export async function adminSystemNotice(payload: {
  title: string;
  body: string;
  author: string;
  audience: "all" | "staff";
  onBatch?: (emailed: number) => void;
}): Promise<{ ok: true; notified: number; emailed: number } | { ok: false; error: string }> {
  const key = crypto.randomUUID();
  let notified = 0;
  let emailed = 0;
  // 30 × 10 = 300 листів за один запуск — більше, ніж є активних користувачів.
  for (let i = 0; i < 30; i++) {
    const res = await apiFetch<{ notified?: number; emailed?: number; pending?: number }>(
      "/api/admin/system-notice",
      {
        method: "POST",
        body: {
          key,
          title: payload.title,
          body: payload.body,
          author: payload.author,
          audience: payload.audience,
          limit: 10,
        },
      },
    );
    if (!res.ok) return { ok: false, error: res.error };
    notified += res.data.notified ?? 0;
    emailed += res.data.emailed ?? 0;
    payload.onBatch?.(emailed);
    if (!res.data.pending) return { ok: true, notified, emailed };
  }
  return { ok: true, notified, emailed };
}

export async function fetchUnread(): Promise<{ applications: number; appointments: number }> {
  const res = await apiFetch<{ applications: number; appointments: number }>("/api/unread");
  if (!res.ok) return { applications: 0, appointments: 0 };
  return res.data;
}

export async function markSeen(scope: "applications" | "appointments"): Promise<void> {
  await apiFetch("/api/unread", { method: "POST", body: { scope } });
}

export async function fetchAppointmentMessages(
  id: string,
): Promise<{ messages: DialogueMessage[]; status: string; dialogueClosed?: boolean }> {
  const res = await apiFetch<{ messages: DialogueMessage[]; status: string; dialogueClosed?: boolean }>(
    `/api/appointments/${id}/messages`,
  );
  if (!res.ok) return { messages: [], status: "" };
  return res.data;
}

export async function sendAppointmentMessage(
  id: string,
  body: string,
  imageUrl?: string,
  videoUrl?: string,
  doc?: { name: string; data: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/appointments/${id}/messages`, {
    method: "POST",
    body: { body, imageUrl, videoUrl, doc },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function updateAppointmentMessage(
  appointmentId: string,
  messageId: string,
  body: string,
  patch: {
    imageUrl?: string | null;
    videoUrl?: string | null;
    doc?: { name: string; data: string } | null;
    removeImage?: boolean;
    removeVideo?: boolean;
    removeDoc?: boolean;
  } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/appointments/${appointmentId}/messages/${messageId}`, {
    method: "PATCH",
    body: { body, ...patch },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function deleteAppointmentMessage(
  appointmentId: string,
  messageId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/appointments/${appointmentId}/messages/${messageId}`, {
    method: "DELETE",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export function announcementLink(id: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}announcements/${id}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export interface SettingsData {
  emailNotifications: boolean;
  notifyNewApplication: boolean;
  notifyApplicationDialogue: boolean;
  notifyNewJob: boolean;
  notifyJobDialogue: boolean;
  notifyNewAppointment: boolean;
  notifyAppointmentDialogue: boolean;
  notifyPatientDialogue: boolean;
  notifyRelease: boolean;
}

export type SettingsField = keyof SettingsData;

export async function fetchSettings(): Promise<SettingsData> {
  const res = await apiFetch<SettingsData>("/api/settings");
  if (!res.ok) {
    return {
      emailNotifications: true,
      notifyNewApplication: true,
      notifyApplicationDialogue: true,
      notifyNewJob: true,
      notifyJobDialogue: true,
      notifyNewAppointment: true,
      notifyAppointmentDialogue: true,
      notifyPatientDialogue: true,
      notifyRelease: true,
    };
  }
  return res.data;
}

export async function saveSettings(
  patch: Partial<SettingsData>,
): Promise<SettingsData | null> {
  const res = await apiFetch<SettingsData>("/api/settings", {
    method: "POST",
    body: patch,
  });
  if (!res.ok) return null;
  return res.data;
}

export async function submitApplication(
  formId: string,
  answers: { label: string; value: string }[],
  renderedAt: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch("/api/applications", {
    method: "POST",
    body: { formId, answers, renderedAt },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function fetchApplications(): Promise<ApplicationItem[]> {
  const res = await apiFetch<{ applications: ApplicationItem[] }>("/api/applications");
  if (!res.ok) return [];
  return res.data.applications;
}

export async function fetchApplicationsReview(): Promise<ApplicationItem[]> {
  const res = await apiFetch<{ applications: ApplicationItem[] }>("/api/applications/review");
  if (!res.ok) return [];
  return res.data.applications;
}

export async function setApplicationStatus(
  id: string,
  status: string,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/applications/${id}/status`, {
    method: "POST",
    body: { status, note },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function fetchMessages(
  id: string,
): Promise<{ messages: DialogueMessage[]; status: string; dialogueClosed?: boolean }> {
  const res = await apiFetch<{ messages: DialogueMessage[]; status: string; dialogueClosed?: boolean }>(
    `/api/applications/${id}/messages`,
  );
  if (!res.ok) return { messages: [], status: "" };
  return res.data;
}

export async function sendMessage(
  id: string,
  body: string,
  imageUrl?: string,
  videoUrl?: string,
  doc?: { name: string; data: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/applications/${id}/messages`, {
    method: "POST",
    body: { body, imageUrl, videoUrl, doc },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function updateApplicationMessage(
  appId: string,
  messageId: string,
  body: string,
  patch: {
    imageUrl?: string | null;
    videoUrl?: string | null;
    doc?: { name: string; data: string } | null;
    removeImage?: boolean;
    removeVideo?: boolean;
    removeDoc?: boolean;
  } = {},
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/applications/${appId}/messages/${messageId}`, {
    method: "PATCH",
    body: { body, ...patch },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function deleteApplicationMessage(
  appId: string,
  messageId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/applications/${appId}/messages/${messageId}`, {
    method: "DELETE",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function fetchNotifications(): Promise<NotificationItem[] | null> {
  const res = await apiFetch<{ notifications: NotificationItem[] }>("/api/notifications");
  if (!res.ok) return null;
  return res.data.notifications;
}

export async function fetchUnreadCount(): Promise<number> {
  const res = await apiFetch<{ unread: number }>("/api/notifications");
  if (!res.ok) return 0;
  return res.data.unread;
}

export async function markNotificationsRead(ids?: string[]): Promise<void> {
  await apiFetch("/api/notifications", {
    method: "POST",
    body: ids ? { ids } : {},
  });
}

export async function clearNotifications(): Promise<{ ok: boolean }> {
  const res = await apiFetch("/api/notifications", { method: "DELETE" });
  return { ok: res.ok };
}

export async function adminArchiveClear(): Promise<
  { ok: true; deleted: number } | { ok: false; error: string }
> {
  const res = await apiFetch<{ ok: boolean; deleted?: number; error?: string }>(
    "/api/archive/clear",
    { method: "POST" },
  );
  if (!res.ok || typeof res.data?.deleted !== "number") {
    return { ok: false, error: res.ok ? (res.data.error ?? "Помилка") : res.error };
  }
  return { ok: true, deleted: res.data.deleted };
}

export async function logout(): Promise<void> {
  await apiFetch("/api/logout", { method: "POST" });
  setToken(null);
}

export async function fetchAnnouncement(
  id: string,
): Promise<{ ok: true; announcement: PublicAnnouncement } | { ok: false; error: string }> {
  const res = await apiFetch<{ announcement: PublicAnnouncement }>(
    `/api/announcements/${encodeURIComponent(id)}`,
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, announcement: res.data.announcement };
}

export async function fetchAnnouncements(): Promise<PublicAnnouncement[]> {
  const res = await apiFetch<{ announcements: PublicAnnouncement[] }>("/api/announcements");
  if (!res.ok) return [];
  return res.data.announcements;
}

export async function toggleAnnouncementLike(
  id: string,
): Promise<
  | { ok: true; liked: boolean; likes: number }
  | { ok: false; error: string; status: number }
> {
  const res = await apiFetch<{ liked: boolean; likes: number }>(
    `/api/announcements/${id}/like`,
    { method: "POST" },
  );
  if (!res.ok) return { ok: false, error: res.error, status: res.status };
  return { ok: true, liked: res.data.liked, likes: res.data.likes };
}

export async function fetchAnnouncementsManage(): Promise<AnnouncementItem[]> {
  const res = await apiFetch<{ announcements: AnnouncementItem[] }>(
    "/api/announcements/manage",
  );
  if (!res.ok) return [];
  return res.data.announcements;
}

export async function saveAnnouncement(input: {
  type: "short" | "regular";
  title?: string;
  summary?: string;
  text: string;
  tags?: string[];
  visibility?: string;
  images?: string[];
  videoLinks?: string[];
  bannerImage?: string;
  bannerVideo?: string;
  documents?: ({ name: string; data: string } | { name: string; url: string; size: number })[];
  id?: string;
  active?: boolean;
}): Promise<{ ok: true } | { ok: false; error: string; freeAt?: string }> {
  const res = await apiFetch<{ freeAt?: string }>("/api/announcements/manage", {
    method: "POST",
    body: input,
  });
  if (!res.ok) return { ok: false, error: res.error, freeAt: res.data.freeAt };
  return { ok: true };
}

export async function deleteAppointment(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/appointments/${id}`, { method: "DELETE" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function deleteApplication(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/applications/${id}`, { method: "DELETE" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function deleteAnnouncement(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/announcements/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export interface DocumentationItem {
  id: string;
  category: string;
  title: string;
  text: string;
  summary: string;
  signature: string | null;
  pdfUrl: string | null;
  visibility: string;
  archived: boolean;
  active: boolean;
  images: string[];
  videoLinks: string[];
  documents: { name: string; url: string; size: number }[];
  createdAt: string;
  updatedAt: string | null;
}

export async function fetchDocumentation(): Promise<DocumentationItem[]> {
  const res = await apiFetch<{ documentation: DocumentationItem[] }>(
    "/api/documentation",
  );
  if (!res.ok) return [];
  return res.data.documentation;
}

export async function fetchDocumentationManage(): Promise<DocumentationItem[]> {
  const res = await apiFetch<{ documentation: DocumentationItem[] }>(
    "/api/documentation/manage",
  );
  if (!res.ok) return [];
  return res.data.documentation;
}

export async function saveDocumentation(input: {
  id?: string;
  category: string;
  title: string;
  text: string;
  summary?: string;
  signature?: string | null;
  pdf?: string | null;
  visibility?: string;
  images?: string[];
  videoLinks?: string[];
  documents?: ({ name: string; data: string } | { name: string; url: string; size: number })[];
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const res = await apiFetch<{ id: string }>("/api/documentation/manage", {
    method: "POST",
    body: input,
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, id: res.data.id };
}

export async function deleteDocumentation(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/documentation/${id}`, { method: "DELETE" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function archiveDocumentation(
  id: string,
  archived: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/documentation/${id}/archive`, {
    method: "POST",
    body: { archived },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export function documentationLink(id: string): string {
  return `${window.location.origin}${import.meta.env.BASE_URL}documentation#doc-${id}`;
}

export async function archiveAnnouncement(
  id: string,
  archived: boolean,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/announcements/${id}/archive`, {
    method: "POST",
    body: { archived },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function assignRole(
  email: string,
  role: string,
): Promise<
  | { ok: true; assigned: boolean; link?: string; emailed?: boolean }
  | { ok: false; error: string }
> {
  const res = await apiFetch<{ assigned: boolean; link?: string; emailed?: boolean }>(
    "/api/roles/assign",
    { method: "POST", body: { email, role } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return {
    ok: true,
    assigned: res.data.assigned,
    link: res.data.link,
    emailed: res.data.emailed,
  };
}

export async function revokeRole(
  email: string,
  role: string,
): Promise<{ ok: true; roles: string[] } | { ok: false; error: string }> {
  const res = await apiFetch<{ roles: string[] }>("/api/roles/revoke", {
    method: "POST",
    body: { email, role },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, roles: res.data.roles };
}

export async function setSpecialization(
  email: string,
  specialization: string,
): Promise<{ ok: true; specialization: string | null } | { ok: false; error: string }> {
  const res = await apiFetch<{ specialization: string | null }>(
    "/api/admin/specialization",
    { method: "POST", body: { email, specialization } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, specialization: res.data.specialization };
}

export interface PersonalizationCategory {
  id: string;
  label: string;
}

export interface PersonalizationItem {
  id: string;
  label: string;
  category: string;
}

export async function fetchPersonalizationRegistry(): Promise<{
  categories: PersonalizationCategory[];
  items: PersonalizationItem[];
} | null> {
  const res = await apiFetch<{ categories: PersonalizationCategory[]; items: PersonalizationItem[] }>(
    "/api/admin/personalization",
  );
  if (!res.ok) return null;
  return { categories: res.data.categories, items: res.data.items };
}

export async function fetchUserPersonalization(
  email: string,
): Promise<{ ok: true; personalization: string[] } | { ok: false; error: string }> {
  const res = await apiFetch<{ personalization: string[] }>(
    `/api/admin/personalization?email=${encodeURIComponent(email)}`,
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, personalization: res.data.personalization };
}

export async function savePersonalization(
  email: string,
  items: string[],
): Promise<{ ok: true; personalization: string[] } | { ok: false; error: string }> {
  const res = await apiFetch<{ personalization: string[] }>(
    "/api/admin/personalization",
    { method: "POST", body: { email, items } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, personalization: res.data.personalization };
}

export async function fetchInvites(): Promise<InvitesResult> {
  const res = await apiFetch<InvitesResult>("/api/invites");
  if (!res.ok) return { invites: [], assignable: [] };
  return res.data;
}

export async function acceptInvite(
  token: string,
): Promise<{ ok: true; user: PublicUser } | { ok: false; error: string }> {
  const res = await apiFetch<{ user: PublicUser }>("/api/invites/accept", {
    method: "POST",
    body: { token },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, user: res.data.user };
}

export async function deleteInvite(
  token: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/invites/${token}`, { method: "DELETE" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function fetchArchive(): Promise<PublicAnnouncement[]> {
  const res = await apiFetch<{ announcements: PublicAnnouncement[] }>("/api/archive");
  if (!res.ok) return [];
  return res.data.announcements;
}

export async function createArchiveCode(
  id: string,
): Promise<{ ok: true; code: string } | { ok: false; error: string }> {
  const res = await apiFetch<{ code: string }>(`/api/announcements/${id}/archive-code`, {
    method: "POST",
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, code: res.data.code };
}

export async function redeemArchiveCode(
  code: string,
): Promise<
  { ok: true; announcement: PublicAnnouncement } | { ok: false; error: string }
> {
  const res = await apiFetch<{ announcement: PublicAnnouncement }>(
    "/api/archive/redeem",
    { method: "POST", body: { code } },
  );
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, announcement: res.data.announcement };
}

export async function createAppointment(
  body: string,
  wantDate: string,
  renderedAt: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch("/api/appointments", {
    method: "POST",
    body: { body, wantDate, renderedAt },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function fetchAppointments(): Promise<AppointmentItem[]> {
  const res = await apiFetch<{ appointments: AppointmentItem[] }>("/api/appointments");
  if (!res.ok) return [];
  return res.data.appointments;
}

export async function fetchAppointmentsQueue(): Promise<AppointmentItem[]> {
  const res = await apiFetch<{ appointments: AppointmentItem[] }>("/api/appointments/queue");
  if (!res.ok) return [];
  return res.data.appointments;
}

export async function setAppointmentStatus(
  id: string,
  status: string,
  note?: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/appointments/${id}/status`, {
    method: "POST",
    body: { status, note },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function closeApplicationDialogue(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/applications/${id}/close-dialogue`, { method: "POST" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export async function closeAppointmentDialogue(
  id: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch(`/api/appointments/${id}/close-dialogue`, { method: "POST" });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}

export interface SessionItem {
  token: string;
  isCurrent: boolean;
  userAgent: string | null;
  ip: string | null;
  country: string | null;
  lastSeen: string | null;
  createdAt: string;
}

export async function fetchSessions(): Promise<SessionItem[]> {
  const res = await apiFetch<{ sessions: SessionItem[] }>("/api/auth/sessions");
  if (!res.ok) return [];
  return res.data.sessions;
}

export async function revokeSession(token: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const res = await apiFetch("/api/auth/sessions/revoke", {
    method: "POST",
    body: { token },
  });
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true };
}
