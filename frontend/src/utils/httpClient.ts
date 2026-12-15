/** The single axios instance: sends JSON, enforces a timeout and turns every failure into an ApiError with safe Hebrew text. */
import axios from 'axios';
import { ApiErrorKind } from '../enums/ApiErrorKind';
import { ApiError } from '../classes/ApiError';
import { abortError, invalidResponse, toHttpError } from '../functions/apiErrors';
import { isTimeoutAbort, keepRawBody, parseJsonBody, withTimeout } from '../functions/http';
import { TEXTS } from '../lang/heb';
import { DEFAULT_TIMEOUT_MS } from '../constants/http';

/** The body stays raw text, so the interceptors alone decide what counts as JSON. */
export const httpClient = axios.create({
  timeout: DEFAULT_TIMEOUT_MS,
  headers: { Accept: 'application/json' },
  responseType: 'text',
  transformResponse: [keepRawBody],
});

/** The timeout travels in the request signal, so a timeout and a caller abort share one cancellation path. */
httpClient.interceptors.request.use((config) => {
  config.signal = withTimeout(config.signal, config.timeout || DEFAULT_TIMEOUT_MS);
  config.timeout = 0;
  return config;
});

/**
 * Success: the body must be declared, valid JSON. Failure: caller aborts (superseded requests)
 * propagate as AbortError so TanStack Query can ignore them; everything else becomes an ApiError.
 */
httpClient.interceptors.response.use(
  (response) => {
    const body = parseJsonBody(response.headers['content-type'], response.data);
    if (!body.parsed) throw invalidResponse(response.status);
    response.data = body.data;
    return response;
  },
  (error: unknown) => {
    if (axios.isAxiosError(error) && error.response) {
      const body = parseJsonBody(error.response.headers['content-type'], error.response.data);
      throw toHttpError(error.response.status, body.parsed ? body.data : null);
    }
    if (axios.isAxiosError(error) && isTimeoutAbort(error.config?.signal)) {
      throw new ApiError(ApiErrorKind.Timeout, TEXTS.httpErrors.timeout);
    }
    if (axios.isCancel(error)) throw abortError();
    throw new ApiError(ApiErrorKind.Network, TEXTS.httpErrors.network);
  },
);
