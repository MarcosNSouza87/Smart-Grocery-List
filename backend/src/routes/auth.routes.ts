import { FastifyInstance } from 'fastify';
import { login, googleLogin } from '../controllers/auth.controller';
import { limitRequests } from '../middlewares/rate-limit';

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/login', {
    ...limitRequests(10),
    schema: {
      tags: ['Auth'],
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string' },
        },
      },
    },
  }, login);

  app.post('/auth/google', {
    ...limitRequests(10),
    schema: {
      tags: ['Auth'],
      body: {
        type: 'object',
        required: ['idToken'],
        properties: {
          idToken: { type: 'string' },
        },
      },
    },
  }, googleLogin);
}