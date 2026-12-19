export {
  APPOINTMENT_REVIEW_ROLES_UI,
  ASSIGNER_ROLES_UI,
  MANAGE_ANN_ROLES_UI,
  REVIEWER_ROLES_UI,
  ROLE_ICONS_UI,
  ROLE_LABELS_UI,
  STAFF_ROLES_UI,
  hasAnyRole,
  isDoctorPosition,
  positionOf,
} from "./positions";

export type StaffStatus = "patient" | "active" | "vacation" | "day_off";

export const STAFF_STATUS_LABELS: Record<StaffStatus, string> = {
  patient: "Пацієнт",
  active: "Працівник лікарні",
  vacation: "У відпустці",
  day_off: "Відгул",
};

/** Отпуск и отгул ведут себя одинаково — просто разные метки. */
export function isOffDuty(value: unknown): boolean {
  return value === "vacation" || value === "day_off";
}

/** «У відпустці до 12.12» / «Відгул до 12.12» — дата из vacation_end (YYYY-MM-DD). */
export function vacationLabel(end?: string | null, status: string = "vacation"): string {
  const key: StaffStatus = status === "vacation" || status === "day_off" ? status : "vacation";
  const base = STAFF_STATUS_LABELS[key];
  if (!end) return base;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(end).trim());
  return m ? `${base} до ${m[3]}.${m[2]}` : base;
}

export const STAFF_STATUS_ORDER: StaffStatus[] = ["patient", "active", "vacation", "day_off"];

export function isStaffStatus(value: unknown): value is StaffStatus {
  return (
    value === "patient" ||
    value === "active" ||
    value === "vacation" ||
    value === "day_off"
  );
}

export function toStaffStatus(value: string | null | undefined): StaffStatus {
  return isStaffStatus(value) ? value : "patient";
}
