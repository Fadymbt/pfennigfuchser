export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(`The API answered ${status.toString()} ${code}`);
    this.status = status;
    this.code = code;
  }
}

// The browser adds the session cookie by itself, because the page and the API
// share one origin.
const request = async (
  path: string,
  options?: RequestInit,
): Promise<unknown> => {
  const response = await fetch(`/api${path}`, options);

  if (!response.ok) {
    // A proxy may answer with HTML, so the body is not always JSON.
    const body = (await response.json().catch(() => ({}))) as {
      code?: string;
    };
    throw new ApiError(response.status, body.code ?? 'UNKNOWN');
  }

  return response.status === 204 ? null : response.json();
};

export const get = (path: string) => request(path);

const send = (method: string) => (path: string, body?: object) =>
  request(path, {
    method,
    ...(body && {
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  });

export const post = send('POST');

export const put = send('PUT');

export const patch = send('PATCH');

export const del = send('DELETE');

// An answer such as "not found" stays the same, so asking again is useless.
export const retryIfNoAnswer = (count: number, error: Error) =>
  !(error instanceof ApiError) && count < 3;
