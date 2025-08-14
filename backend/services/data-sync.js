import getDB from '../config/database.js';
import getRedis from '../config/redis.js';
import { AlbertaAPIService } from './alberta-api.js';
import cron from 'node-cron';

export class DataSyncService {
  constructor() {
    this.db = getDB();
    this.redis = getRedis();
    this.albertaAPI = new AlbertaAPIService();
    this.isSyncing = false;
    this.syncProgress = {};
  }

  async syncData(type = 'all') {
    if (this.isSyncing) {
      throw new Error('Sync already in progress');
    }

    this.isSyncing = true;
    this.syncProgress = {
      startTime: new Date(),
      status: 'running',
      clinics: { total: 0, processed: 0 },
      physicians: { total: 0, processed: 0 },
      nurses: { total: 0, processed: 0 }
    };

    try {
      console.log('Starting data sync...');
      
      if (type === 'all' || type === 'clinics') {
        await this.syncClinics();
      }
      
      if (type === 'all' || type === 'physicians') {
        await this.syncPhysicians();
      }
      
      if (type === 'all' || type === 'nurses') {
        await this.syncNurses();
      }

      this.syncProgress.status = 'completed';
      this.syncProgress.endTime = new Date();
      
      console.log('Data sync completed successfully');
      
      // Store sync history
      await this.saveSyncHistory(this.syncProgress);
      
    } catch (error) {
      console.error('Sync failed:', error);
      this.syncProgress.status = 'failed';
      this.syncProgress.error = error.message;
      throw error;
    } finally {
      this.isSyncing = false;
    }
  }

  async syncClinics() {
    console.log('Syncing clinics...');
    let page = 1;
    let hasMore = true;
    let totalProcessed = 0;

    while (hasMore) {
      try {
        const data = await this.albertaAPI.fetchClinics(page, 100);
        const clinics = data.items || [];
        
        for (const clinic of clinics) {
          await this.upsertClinic(clinic);
          totalProcessed++;
          this.syncProgress.clinics.processed = totalProcessed;
        }

        hasMore = data.has_next_page || false;
        page++;
        
        // Update progress in Redis
        await this.redis.setEx(
          'sync:progress',
          300,
          JSON.stringify(this.syncProgress)
        );
        
        // Rate limiting
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`Failed to sync clinics page ${page}:`, error);
        throw error;
      }
    }

    console.log(`Synced ${totalProcessed} clinics`);
  }

  async syncPhysicians() {
    console.log('Syncing physicians...');
    let page = 1;
    let hasMore = true;
    let totalProcessed = 0;

    while (hasMore) {
      try {
        const data = await this.albertaAPI.fetchPhysicians(page, 100, false);
        const physicians = data.items || [];
        
        for (const physician of physicians) {
          await this.upsertPhysician(physician, false);
          totalProcessed++;
          this.syncProgress.physicians.processed = totalProcessed;
        }

        hasMore = data.has_next_page || false;
        page++;
        
        await this.redis.setEx(
          'sync:progress',
          300,
          JSON.stringify(this.syncProgress)
        );
        
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`Failed to sync physicians page ${page}:`, error);
        throw error;
      }
    }

    console.log(`Synced ${totalProcessed} physicians`);
  }

  async syncNurses() {
    console.log('Syncing nurse practitioners...');
    let page = 1;
    let hasMore = true;
    let totalProcessed = 0;

    while (hasMore) {
      try {
        const data = await this.albertaAPI.fetchPhysicians(page, 100, true);
        const nurses = data.items || [];
        
        for (const nurse of nurses) {
          await this.upsertPhysician(nurse, true);
          totalProcessed++;
          this.syncProgress.nurses.processed = totalProcessed;
        }

        hasMore = data.has_next_page || false;
        page++;
        
        await this.redis.setEx(
          'sync:progress',
          300,
          JSON.stringify(this.syncProgress)
        );
        
        await new Promise(resolve => setTimeout(resolve, 500));
        
      } catch (error) {
        console.error(`Failed to sync nurses page ${page}:`, error);
        throw error;
      }
    }

    console.log(`Synced ${totalProcessed} nurse practitioners`);
  }

  async upsertClinic(clinicData) {
    const {
      id,
      name,
      street_address,
      city,
      province,
      postal_code,
      lat,
      lng,
      phone,
      fax,
      email,
      website,
      accepts_new_patients,
      wheelchair_access,
      walk_in,
      virtual_appointments,
      hours,
      pcn
    } = clinicData;

    try {
      await this.db`
        INSERT INTO clinics (
          external_id,
          name,
          address,
          city,
          province,
          postal_code,
          lat,
          lng,
          phone,
          fax,
          email,
          website,
          accepts_new_patients,
          has_wheelchair_access,
          walk_in_available,
          offers_virtual,
          hours,
          pcn_id,
          pcn_name
        ) VALUES (
          ${id},
          ${name},
          ${street_address},
          ${city},
          ${province || 'AB'},
          ${postal_code},
          ${lat},
          ${lng},
          ${phone},
          ${fax},
          ${email},
          ${website},
          ${accepts_new_patients || false},
          ${wheelchair_access || false},
          ${walk_in || false},
          ${virtual_appointments || false},
          ${JSON.stringify(hours || {})},
          ${pcn?.id || null},
          ${pcn?.name || null}
        )
        ON CONFLICT (external_id) DO UPDATE SET
          name = EXCLUDED.name,
          address = EXCLUDED.address,
          city = EXCLUDED.city,
          lat = EXCLUDED.lat,
          lng = EXCLUDED.lng,
          phone = EXCLUDED.phone,
          accepts_new_patients = EXCLUDED.accepts_new_patients,
          has_wheelchair_access = EXCLUDED.has_wheelchair_access,
          walk_in_available = EXCLUDED.walk_in_available,
          offers_virtual = EXCLUDED.offers_virtual,
          hours = EXCLUDED.hours,
          updated_at = NOW()
      `;
    } catch (error) {
      console.error(`Failed to upsert clinic ${id}:`, error);
    }
  }

  async upsertPhysician(physicianData, isNursePractitioner = false) {
    const {
      id,
      name,
      designation,
      gender,
      accepts_new_patients,
      languages = [],
      specialties = [],
      clinics = []
    } = physicianData;

    try {
      // Get clinic ID if available
      let clinicId = null;
      if (clinics && clinics.length > 0) {
        const clinic = await this.db`
          SELECT id FROM clinics 
          WHERE external_id = ${clinics[0].id}
        `.then(rows => rows[0]);
        
        clinicId = clinic?.id;
      }

      await this.db`
        INSERT INTO physicians (
          external_id,
          clinic_id,
          name,
          designation,
          is_nurse_practitioner,
          gender,
          accepts_new_patients,
          languages,
          specialties
        ) VALUES (
          ${id},
          ${clinicId},
          ${name},
          ${designation},
          ${isNursePractitioner},
          ${gender},
          ${accepts_new_patients || false},
          ${languages},
          ${specialties}
        )
        ON CONFLICT (external_id) DO UPDATE SET
          clinic_id = EXCLUDED.clinic_id,
          name = EXCLUDED.name,
          designation = EXCLUDED.designation,
          gender = EXCLUDED.gender,
          accepts_new_patients = EXCLUDED.accepts_new_patients,
          languages = EXCLUDED.languages,
          specialties = EXCLUDED.specialties,
          updated_at = NOW()
      `;
    } catch (error) {
      console.error(`Failed to upsert physician ${id}:`, error);
    }
  }

  async getSyncStatus() {
    const cached = await this.redis.get('sync:progress');
    if (cached) {
      return JSON.parse(cached);
    }
    
    return {
      status: this.isSyncing ? 'running' : 'idle',
      lastSync: await this.getLastSyncTime()
    };
  }

  async getLastSyncTime() {
    const lastSync = await this.db`
      SELECT MAX(created_at) as last_sync
      FROM sync_history
      WHERE status = 'completed'
    `.then(rows => rows[0]?.last_sync);
    
    return lastSync;
  }

  async getSyncHistory() {
    const history = await this.db`
      SELECT * FROM sync_history
      ORDER BY created_at DESC
      LIMIT 10
    `;
    
    return history;
  }

  async saveSyncHistory(progress) {
    await this.db`
      INSERT INTO sync_history (
        status,
        started_at,
        completed_at,
        clinics_synced,
        physicians_synced,
        nurses_synced,
        error_message
      ) VALUES (
        ${progress.status},
        ${progress.startTime},
        ${progress.endTime || null},
        ${progress.clinics.processed},
        ${progress.physicians.processed},
        ${progress.nurses.processed},
        ${progress.error || null}
      )
    `;
  }

  // Schedule automatic sync
  scheduleDailySync() {
    // Run sync every day at 2 AM
    cron.schedule('0 2 * * *', async () => {
      console.log('Running scheduled sync...');
      try {
        await this.syncData('all');
      } catch (error) {
        console.error('Scheduled sync failed:', error);
      }
    });
    
    console.log('Daily sync scheduled for 2:00 AM');
  }
}

// Create sync history table if it doesn't exist
const createSyncHistoryTable = async () => {
  const db = getDB();
  await db`
    CREATE TABLE IF NOT EXISTS sync_history (
      id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
      status VARCHAR(50),
      started_at TIMESTAMP,
      completed_at TIMESTAMP,
      clinics_synced INTEGER DEFAULT 0,
      physicians_synced INTEGER DEFAULT 0,
      nurses_synced INTEGER DEFAULT 0,
      error_message TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )
  `;
};

// Initialize sync service
export const initSyncService = async () => {
  await createSyncHistoryTable();
  const syncService = new DataSyncService();
  syncService.scheduleDailySync();
  return syncService;
};