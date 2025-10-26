import * as admin from 'firebase-admin';
import { FirebaseService } from '../../firebase/firebase.service';
import { LoggerService } from './logger.service';

/**
 * Script de migración para agregar campos de auditoría a documentos existentes
 *
 * Este script debe ejecutarse una sola vez después de implementar los campos de auditoría.
 * Actualiza todos los documentos de usuarios y perfiles existentes.
 */
export class MigrationService {
  constructor(
    private readonly firebaseService: FirebaseService,
    private readonly loggerService: LoggerService,
  ) {}

  /**
   * Ejecutar todas las migraciones
   */
  async runMigrations(): Promise<void> {
    try {
      this.loggerService.log('Starting database migrations', 'MigrationService');

      await this.migrateUsers();
      await this.migrateProfiles();

      this.loggerService.log('All migrations completed successfully', 'MigrationService');
    } catch (error) {
      this.loggerService.error('Migration failed', error.stack, 'MigrationService');
      throw error;
    }
  }

  /**
   * Migrar documentos de usuarios
   */
  private async migrateUsers(): Promise<void> {
    try {
      const usersRef = this.firebaseService.collection('users');
      const snapshot = await usersRef.get();

      if (snapshot.empty) {
        this.loggerService.log('No users to migrate', 'MigrationService');
        return;
      }

      const batch = this.firebaseService.createBatch();
      let migratedCount = 0;

      for (const doc of snapshot.docs) {
        const userData = doc.data();
        const updateData: any = {};

        // Agregar campos de auditoría si no existen
        if (!userData.createdBy) {
          updateData.createdBy = userData.uid; // El usuario se creó a sí mismo
        }

        if (!userData.updatedBy) {
          updateData.updatedBy = userData.uid; // Última actualización por el mismo usuario
        }

        if (!userData.loginCount) {
          updateData.loginCount = 1; // Al menos 1 login si existe el documento
        }

        // Solo actualizar si hay cambios
        if (Object.keys(updateData).length > 0) {
          batch.update(doc.ref, updateData);
          migratedCount++;
        }
      }

      if (migratedCount > 0) {
        await batch.commit();
        this.loggerService.log(`Migrated ${migratedCount} user documents`, 'MigrationService');
      } else {
        this.loggerService.log('No user documents needed migration', 'MigrationService');
      }
    } catch (error) {
      this.loggerService.error('Failed to migrate users', error.stack, 'MigrationService');
      throw error;
    }
  }

  /**
   * Migrar documentos de perfiles
   */
  private async migrateProfiles(): Promise<void> {
    try {
      const profilesRef = this.firebaseService.collection('profiles');
      const snapshot = await profilesRef.get();

      if (snapshot.empty) {
        this.loggerService.log('No profiles to migrate', 'MigrationService');
        return;
      }

      const batch = this.firebaseService.createBatch();
      let migratedCount = 0;

      for (const doc of snapshot.docs) {
        const profileData = doc.data();
        const updateData: any = {};

        // Agregar campos de auditoría si no existen
        if (!profileData.createdBy) {
          updateData.createdBy = profileData.ownerId; // Creado por el owner
        }

        if (!profileData.updatedBy) {
          updateData.updatedBy = profileData.ownerId; // Última actualización por el owner
        }

        // Solo actualizar si hay cambios
        if (Object.keys(updateData).length > 0) {
          batch.update(doc.ref, updateData);
          migratedCount++;
        }
      }

      if (migratedCount > 0) {
        await batch.commit();
        this.loggerService.log(`Migrated ${migratedCount} profile documents`, 'MigrationService');
      } else {
        this.loggerService.log('No profile documents needed migration', 'MigrationService');
      }
    } catch (error) {
      this.loggerService.error('Failed to migrate profiles', error.stack, 'MigrationService');
      throw error;
    }
  }

  /**
   * Verificar estado de migración
   */
  async checkMigrationStatus(): Promise<{
    usersTotal: number;
    usersMigrated: number;
    profilesTotal: number;
    profilesMigrated: number;
  }> {
    try {
      // Verificar usuarios
      const usersRef = this.firebaseService.collection('users');
      const usersSnapshot = await usersRef.get();

      let usersMigrated = 0;
      for (const doc of usersSnapshot.docs) {
        const data = doc.data();
        if (data.createdBy && data.updatedBy && data.loginCount !== undefined) {
          usersMigrated++;
        }
      }

      // Verificar perfiles
      const profilesRef = this.firebaseService.collection('profiles');
      const profilesSnapshot = await profilesRef.get();

      let profilesMigrated = 0;
      for (const doc of profilesSnapshot.docs) {
        const data = doc.data();
        if (data.createdBy && data.updatedBy) {
          profilesMigrated++;
        }
      }

      return {
        usersTotal: usersSnapshot.size,
        usersMigrated,
        profilesTotal: profilesSnapshot.size,
        profilesMigrated,
      };
    } catch (error) {
      this.loggerService.error('Failed to check migration status', error.stack, 'MigrationService');
      throw error;
    }
  }
}