import { ClientResponseError } from 'pocketbase';
import { getCurrentUser, POCKETBASE_URL } from './pocketbase';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface PocketBaseErrorInfo {
  error: string;
  status?: number;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
  };
}

export function handlePocketBaseError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = getCurrentUser();
  const status = error instanceof ClientResponseError ? error.status : undefined;
  const errInfo: PocketBaseErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    status,
    authInfo: {
      userId: currentUser?.id ?? null,
      email: currentUser?.email ?? null,
      emailVerified: currentUser?.verified ?? null,
    },
    operationType,
    path,
  };
  console.error('PocketBase Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatPocketBaseAuthError(error: unknown): string {
  if (error instanceof ClientResponseError) {
    if (error.isAbort) {
      return 'Sign-in was cancelled before completing.';
    }
    if (error.status === 0) {
      return `Unable to reach ${POCKETBASE_URL}. Please check your network connection and try again.`;
    }
    if (error.status === 429) {
      return 'Too many attempts. Please wait a moment and try again.';
    }

    const fieldErrors = error.response?.data as
      | Record<string, { code?: string; message?: string }>
      | undefined;

    if (fieldErrors) {
      if (fieldErrors.email?.code === 'validation_not_unique') {
        return 'An account with this email already exists. Switch to Sign In to access it.';
      }
      if (fieldErrors.email?.code === 'validation_is_email') {
        return 'Please enter a valid email address.';
      }
      if (
        fieldErrors.password?.code === 'validation_length_out_of_range' ||
        fieldErrors.password?.code === 'validation_min_text_constraint'
      ) {
        return 'Please choose a stronger password (at least 8 characters).';
      }

      const firstFieldMessage = Object.values(fieldErrors).find((f) => f?.message)?.message;
      if (firstFieldMessage) {
        return firstFieldMessage;
      }
    }

    const msg = error.response?.message || error.message || '';
    const lower = msg.toLowerCase();

    if (lower.includes('failed to authenticate')) {
      return 'Incorrect email or password. Please check your details or reset your password.';
    }
    if (lower.includes('oauth2') || lower.includes('provider')) {
      return 'Google sign-in is not yet enabled in PocketBase. Enable the Google OAuth2 provider in PocketBase Admin, or sign in with email and password.';
    }
    if (error.status === 403 && lower.includes('verif')) {
      return 'Please verify your email address before signing in.';
    }
    if (lower.includes('closed') || lower.includes('popup')) {
      return 'Google sign-in window was closed before completing.';
    }

    return msg || 'Unable to authenticate right now.';
  }

  if (error instanceof Error) {
    const lower = error.message.toLowerCase();
    if (lower.includes('closed') || lower.includes('popup')) {
      return 'Google sign-in window was closed before completing.';
    }
    return error.message;
  }

  return 'Unable to authenticate right now.';
}
