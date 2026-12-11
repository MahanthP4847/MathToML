export interface StudentCredentials {
  studentId: string;
  name: string;
  email: string;
  password: string;
  mode: 'demo' | 'supervised-pilot';
}

export const DEMO_STUDENT_ACCOUNT: StudentCredentials = {
  studentId: 'STU-2026-01',
  name: 'Alex Rivera',
  email: 'student@mathtoml.edu',
  password: 'math2ml-2026',
  mode: 'demo',
};

export function authenticateStudent(
  email: string,
  password: string
): { ok: true; student: Omit<StudentCredentials, 'password'> } | { ok: false; error: string } {
  const normalizedEmail = email.trim().toLowerCase();

  if (!normalizedEmail) {
    return { ok: false, error: 'Please enter your student email.' };
  }
  if (!password.trim()) {
    return { ok: false, error: 'Please enter your password.' };
  }

  if (normalizedEmail !== DEMO_STUDENT_ACCOUNT.email.toLowerCase()) {
    return {
      ok: false,
      error: 'Unrecognized student email. Use the documented demo account or Supervised Pilot ID.',
    };
  }

  if (password !== DEMO_STUDENT_ACCOUNT.password) {
    return {
      ok: false,
      error: 'Incorrect password. Use the documented demo password or Supervised Pilot ID.',
    };
  }

  return {
    ok: true,
    student: {
      studentId: DEMO_STUDENT_ACCOUNT.studentId,
      name: DEMO_STUDENT_ACCOUNT.name,
      email: DEMO_STUDENT_ACCOUNT.email,
      mode: 'demo',
    },
  };
}

/**
 * Creates an isolated per-participant local session for supervised classroom pilots
 * so multiple learners on a shared device never share progress or localStorage state.
 */
export function authenticateSupervisedParticipant(
  participantCode: string,
  displayName?: string
): { ok: true; student: Omit<StudentCredentials, 'password'> } | { ok: false; error: string } {
  const cleanCode = participantCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  if (cleanCode.length < 2 || cleanCode.length > 32) {
    return {
      ok: false,
      error: 'Participant code must be 2–32 letters, numbers, hyphens, or underscores (e.g., P-01).',
    };
  }

  const safeName = (displayName ?? '').trim().slice(0, 60) || `Participant ${cleanCode}`;
  return {
    ok: true,
    student: {
      studentId: `PILOT-${cleanCode}`,
      name: safeName,
      email: `${cleanCode.toLowerCase()}@pilot.local`,
      mode: 'supervised-pilot',
    },
  };
}
