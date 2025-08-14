import { DataSyncService } from '../services/data-sync.js';

export default async function syncRoutes(fastify, options) {
  const syncService = new DataSyncService();

  // Trigger manual sync
  fastify.post('/sync/trigger', async (request, reply) => {
    const { type = 'all' } = request.body;
    
    try {
      // Run sync in background
      syncService.syncData(type).catch(error => {
        fastify.log.error('Sync failed:', error);
      });
      
      return {
        success: true,
        message: 'Sync started in background'
      };
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to start sync' });
    }
  });

  // Get sync status
  fastify.get('/sync/status', async (request, reply) => {
    try {
      const status = await syncService.getSyncStatus();
      return status;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to get sync status' });
    }
  });

  // Get sync history
  fastify.get('/sync/history', async (request, reply) => {
    try {
      const history = await syncService.getSyncHistory();
      return history;
    } catch (error) {
      fastify.log.error(error);
      reply.code(500).send({ error: 'Failed to get sync history' });
    }
  });
}