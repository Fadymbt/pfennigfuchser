import cookie from '@fastify/cookie';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { type FastifyServerOptions } from 'fastify';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { authRoutes } from './auth/routes.ts';
import { businessRoutes } from './business/routes.ts';
import { clientRoutes } from './clients/routes.ts';
import type { Database } from './database.ts';
import { healthRoutes } from './health/routes.ts';
import { invoiceActionRoutes } from './invoices/action-routes.ts';
import { invoiceRoutes } from './invoices/routes.ts';
import { manageRoutes } from './manage/routes.ts';
import { productRoutes } from './products/routes.ts';
import { invitationRoutes } from './team/invitation-routes.ts';
import { teamRoutes } from './team/routes.ts';

// Builds the app without starting it, so tests can call it without a port.
export const buildApp = async (
  db: Database,
  options: FastifyServerOptions = {},
) => {
  const app = Fastify(options);

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cookie);
  await app.register(swagger, {
    openapi: { info: { title: 'Pfennigfuchser API', version: '0.0.0' } },
    transform: jsonSchemaTransform,
  });
  await app.register(swaggerUi, { routePrefix: '/api/docs' });

  await app.register(healthRoutes, { prefix: '/api' });
  await app.register(authRoutes, { prefix: '/api/auth', db });
  await app.register(businessRoutes, { prefix: '/api/businesses', db });
  await app.register(teamRoutes, {
    prefix: '/api/businesses/:businessId/team',
    db,
  });
  await app.register(clientRoutes, {
    prefix: '/api/businesses/:businessId/clients',
    db,
  });
  await app.register(productRoutes, {
    prefix: '/api/businesses/:businessId/products',
    db,
  });
  await app.register(invoiceRoutes, {
    prefix: '/api/businesses/:businessId/invoices',
    db,
  });
  await app.register(invoiceActionRoutes, {
    prefix: '/api/businesses/:businessId/invoices/:invoiceId',
    db,
  });
  await app.register(invitationRoutes, { prefix: '/api/invitations', db });
  await app.register(manageRoutes, { prefix: '/api/manage', db });

  return app;
};
