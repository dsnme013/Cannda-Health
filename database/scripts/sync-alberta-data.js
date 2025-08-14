import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import postgres from 'postgres';
import { createClient } from 'redis';
import axios from 'axios';
import cron from 'node-cron';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../../.env') });

// Database connection
const sql = postgres(process.env.DATABASE_URL);

// Redis connection
const redis = createClient({ url: process.env.REDIS_URL });
await redis.connect();

class AlbertaDataSync {
  constructor() {
    this.baseURL = 'https://albertafindadoctor.ca';
    this.syncStatus = {
      isRunning: false,
      lastSync: null,
      clinicsProcessed: 0,
      physiciansProcessed: 0,
      errors: [],
    };
  }

  async syncAll() {
    if (this.syncStatus.isRunning) {
      console.log('Sync already in progress');
      return;
    }

    console.log('Starting Alberta data sync...');
    this.syncStatus.isRunning = true;
    this.syncStatus.startTime = new Date();

    try {
      await this.syncClinics();
      await this.syncPhysicians();
      await this.syncNurses();
      
      this.syncStatus.lastSync = new Date();
      await this.saveSyncHistory('completed');
      
      console.log('Sync completed successfully!');
      console.log(`Clinics processed: ${this.syncStatus.clinicsProcessed}`);
      console.log(`Physicians processed: ${this.syncStatus.physiciansProcessed}`);
      
    } catch (error) {
      console.error('Sync failed:', error);
      this.syncStatus.errors.push(error.message);
      await this.saveSyncHistory('failed');
    } finally {
      this.syncStatus.isRunning = false;
    }
  }

  async syncClinics() {
    console.log('Syncing clinics...');
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      try {
        const response = await axios.get(`${this.baseURL}/search/directory/clinics`, {
          params: {
            page,
            limit: 100,
            'with[]': ['pcn', 'physicians', 'services'],
          },
          timeout: 30000,
        });

        const data = response.data;
        const clinics = data.items || data.data || [];

        for (const clinic of clinics) {
          await this.upsertClinic(clinic);
          this.syncStatus.clinicsProcessed++;
        }

        console.log(`Processed page ${page} with ${clinics.length} clinics`);
        
        hasMore = data.has_next_page || data.hasNextPage || false;
        page++;

        // Rate limiting
        await this.sleep(500);

      } catch (error) {
        console.error(`Error syncing clinics page ${page}:`, error.message);
        hasMore = false;
      }
    }
  }

  async syncPhysicians() {
    console.log('Syncing physicians...');
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      try {
        const response = await axios.get(`${this.baseURL}/search/directory/physicians`, {
          params: {
            page,
            limit: 100,
            is_nurse_practitioner: 0,
            'with[]': ['clinics', 'languages', 'specialties'],
          },
          timeout: 30000,
        });

        const data = response.data;
        const physicians = data.items || data.data || [];

        for (const physician of physicians) {
          await this.upsertPhysician(physician, false);
          this.syncStatus.physiciansProcessed++;
        }

        console.log(`Processed page ${page} with ${physicians.length} physicians`);
        
        hasMore = data.has_next_page || data.hasNextPage || false;
        page++;

        await this.sleep(500);

      } catch (error) {
        console.error(`Error syncing physicians page ${page}:`, error.message);
        hasMore = false;
      }
    }
  }

  async syncNurses() {
    console.log('Syncing nurse practitioners...');
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      try {
        const response = await axios.get(`${this.baseURL}/search/directory/physicians`, {
          params: {
            page,
            limit: 100,
            is_nurse_practitioner: 1,
            'with[]': ['clinics', 'languages', 'specialties'],
          },
          timeout: 30000,
        });

        const data = response.data;
        const nurses = data.items || data.data || [];

        for (const nurse of nurses) {
          await this.upsertPhysician(nurse, true);
        }

        console.log(`Processed page ${page} with ${nurses.length} nurse practitioners`);
        
        hasMore = data.has_next_page || data.hasNextPage || false;
        page++;

        await this.sleep(500);

      } catch (error) {
        console.error(`Error syncing nurses page ${page}:`, error.message);
        hasMore = false;
      }
    }
  }

  async upsertClinic(clinicData) {
    try {
      const {
        id,
        name,
        street_address,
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
        wheelchair_access,
        has_wheelchair_access,
        walk_in,
        walk_in_available,
        virtual_appointments,
        offers_virtual,
        hours,
        pcn,
      } = clinicData;

      await sql`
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
          ${id || null},
          ${name},
          ${street_address || address},
          ${city},
          ${province || 'AB'},
          ${postal_code},
          ${parseFloat(lat) || null},
          ${parseFloat(lng) || null},
          ${phone},
          ${fax || null},
          ${email || null},
          ${website || null},
          ${accepts_new_patients || false},
          ${wheelchair_access || has_wheelchair_access || false},
          ${walk_in || walk_in_available || false},
          ${virtual_appointments || offers_virtual || false},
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
      console.error(`Failed to upsert clinic ${clinicData.id}:`, error.message);
    }
  }

  async upsertPhysician(physicianData, isNursePractitioner) {
    try {
      const {
        id,
        name,
        designation,
        gender,
        accepts_new_patients,
        languages = [],
        specialties = [],
        clinics = [],
      } = physicianData;

      // Get clinic ID if available
      let clinicId = null;
      if (clinics && clinics.length > 0) {
        const clinic = await sql`
          SELECT id FROM clinics 
          WHERE external_id = ${clinics[0].id}
          LIMIT 1
        `.then(rows => rows[0]);
        
        clinicId = clinic?.id;
      }

      await sql`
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
          ${id || null},
          ${clinicId},
          ${name},
          ${designation || null},
          ${isNursePractitioner},
          ${gender || null},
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
      console.error(`Failed to upsert physician ${physicianData.id}:`, error.message);
    }
  }

  async saveSyncHistory(status) {
    try {
      await sql`
        INSERT INTO sync_history (
          sync_type,
          status,
          started_at,
          completed_at,
          records_processed,
          error_message
        ) VALUES (
          'full_sync',
          ${status},
          ${this.syncStatus.startTime},
          ${status === 'completed' ? new Date() : null},
          ${this.syncStatus.clinicsProcessed + this.syncStatus.physiciansProcessed},
          ${this.syncStatus.errors.length > 0 ? this.syncStatus.errors.join(', ') : null}
        )
      `;
    } catch (error) {
      console.error('Failed to save sync history:', error);
    }
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Run sync
const sync = new AlbertaDataSync();

// Command line arguments
const args = process.argv.slice(2);

if (args.includes('--schedule')) {
  // Schedule daily sync at 2 AM
  cron.schedule('0 2 * * *', async () => {
    console.log('Running scheduled sync...');
    await sync.syncAll();
  });
  
  console.log('Sync scheduled for 2:00 AM daily');
} else {
  // Run immediately
  await sync.syncAll();
  process.exit(0);
}