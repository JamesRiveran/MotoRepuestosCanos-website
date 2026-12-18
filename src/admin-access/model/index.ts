export { ACCESS_TEXTS, STAFF_ERROR_TEXTS } from './access-texts';
export {
  DISPLAY_NAME_MAX,
  isViewLocked,
  toggleModule,
  validateNewStaff,
  type NewStaffValues,
  type StaffMember,
  type StaffMode,
} from './staff';
export {
  StaffRequestError,
  suggestsTemporary,
  toStaffErrorCode,
  type StaffErrorCode,
} from './staff-error';

import { STAFF_ERROR_TEXTS } from './access-texts';
import { StaffRequestError } from './staff-error';

/** Mensaje para mostrar a partir de cualquier error de «Accesos». */
export function staffErrorMessage(error: unknown): string {
  return error instanceof StaffRequestError
    ? STAFF_ERROR_TEXTS[error.code]
    : STAFF_ERROR_TEXTS.error;
}
