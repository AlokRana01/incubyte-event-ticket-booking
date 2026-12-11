import axios from 'axios';
import type { ApiError } from '../types/api';

interface FastApiValidationItem {
  loc?: Array<string | number>;
  msg?: string;
}

interface FastApiErrorPayload {
  detail?: string | FastApiValidationItem[];
}

export function normalizeApiError(error: unknown): ApiError {
  if (!axios.isAxiosError(error)) {
    return {
      status: 0,
      message: error instanceof Error ? error.message : 'An unexpected error occurred.',
    };
  }

  if (!error.response) {
    return {
      status: 0,
      message: 'Unable to reach the server. Please check your connection and try again.',
      isNetworkError: true,
    };
  }

  const { status, data } = error.response;
  const payload = (data ?? {}) as FastApiErrorPayload;

  if (typeof payload.detail === 'string' && payload.detail.trim()) {
    return {
      status,
      message: payload.detail,
    };
  }

  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    const fieldErrors: Record<string, string> = {};
    const messages: string[] = [];

    for (const item of payload.detail) {
      const msg = item.msg?.replace(/^Value error,\s*/i, '') || 'Invalid value.';
      messages.push(msg);
      const locParts = item.loc?.filter((part) => part !== 'body' && part !== 'query');
      const field = locParts && locParts.length > 0 ? String(locParts[locParts.length - 1]) : null;
      if (field && !fieldErrors[field]) {
        fieldErrors[field] = msg;
      }
    }

    return {
      status,
      message: messages[0] || 'Please check your input and try again.',
      fieldErrors,
    };
  }

  return {
    status,
    message: status >= 500
      ? 'A server error occurred. Please try again shortly.'
      : 'Request could not be completed.',
  };
}
