import { FastifyInstance } from 'fastify';
import { authenticate } from '../middlewares/auth.middleware';
import * as M from '../controllers/members.controller';
import { limitRequests } from '../middlewares/rate-limit';

const common = { preHandler: authenticate };
const schema = (extra: object = {}) => ({ tags: ['Lists'], security: [{ bearerAuth: [] }], ...extra });
const idParams = { type: 'object', properties: { id: { type: 'string' } } };

export async function membersRoutes(app: FastifyInstance) {
  app.post('/lists/:id/invite', { ...common, schema: schema({ params: idParams }) }, M.createInvite);

  app.post('/lists/join', {
    ...common,
    ...limitRequests(10),
    schema: schema({
      body: {
        type: 'object',
        required: ['code'],
        properties: { code: { type: 'string', minLength: 1 } },
      },
    }),
  }, M.joinList);

  app.delete('/lists/:id/members/me', { ...common, schema: schema({ params: idParams }) }, M.leaveList);

  app.delete('/lists/:id/members/:userId', {
    ...common,
    schema: schema({
      params: { type: 'object', properties: { id: { type: 'string' }, userId: { type: 'string' } } },
    }),
  }, M.removeMember);
}
