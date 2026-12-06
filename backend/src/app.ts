import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';

import { usersRoutes } from './routes/users.routes';
import { authRoutes } from './routes/auth.routes';
import { listsRoutes } from './routes/lists.routes';
import { itemsRoutes } from './routes/items.routes';
import { membersRoutes } from './routes/members.routes';

interface BuildAppOptions {
  /** Defaults to on, except when running the tests (NODE_ENV=test) */
  rateLimit?: boolean;
}

// CORS_ORIGIN="https://app.example.com,https://admin.example.com". Unset allows any origin (development).
function corsOrigin() {
  const origins = (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
  return origins.length ? origins : '*';
}

export async function buildApp(options: BuildAppOptions = {}) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not set. Add it to your .env file.');
  }

  const rateLimitEnabled = options.rateLimit ?? process.env.NODE_ENV !== 'test';
  const app = Fastify({ logger: false });

  await app.register(cors, {
    origin: corsOrigin(),
    // The plugin only allows GET, HEAD and POST by default
    methods: ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'],
  });

  await app.register(jwt, {
    secret,
    sign: { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  });

  // Only routes that opt in with `config.rateLimit` are limited (see middlewares/rate-limit.ts)
  await app.register(rateLimit, {
    global: false,
    allowList: () => !rateLimitEnabled,
    errorResponseBuilder: () => ({
      statusCode: 429,
      error: 'Too Many Requests',
      message: 'Too many attempts, try again in a moment',
    }),
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'Smart Grocery List API',
        description: 'AI-powered grocery list app — backend API',
        version: '1.0.0',
      },
      tags: [
        { name: 'Auth', description: 'Login and authentication' },
        { name: 'Users', description: 'User registration and management' },
        { name: 'Lists', description: 'Shopping lists' },
        { name: 'Items', description: 'Items within a shopping list' },
      ],
      components: {
        securitySchemes: {
          bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        },
      },
    },
  });

  await app.register(swaggerUi, { routePrefix: '/api-docs' });

  app.get('/health', { schema: { hide: true } }, async () => {
    return { status: 'ok', service: 'smart-grocery-list-api' };
  });

  await app.register(usersRoutes);
  await app.register(authRoutes);
  await app.register(listsRoutes);
  await app.register(itemsRoutes);
  await app.register(membersRoutes);

  return app;
}