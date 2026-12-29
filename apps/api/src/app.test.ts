import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from './app.ts';

describe('API skeleton', () => {
  let app: Awaited<ReturnType<typeof buildApp>>;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(() => app.close());

  it('reports that it is healthy', async () => {
    const response = await app.inject('/api/health');

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: 'ok' });
  });

  it('describes the health endpoint in the OpenAPI document', async () => {
    const response = await app.inject('/api/docs/json');

    expect(response.json()).toHaveProperty(['paths', '/api/health', 'get']);
  });
});
