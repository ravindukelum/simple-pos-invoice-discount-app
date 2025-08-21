import { supabase } from './supabase';
import { DB } from './types';
import { SchemaValidator, SchemaValidationError } from './utils/schemaValidator';
import { MigrationManager, MigrationError } from './utils/migrationManager';

export class DatabaseService {
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  // Helper method to check if data represents a complete DB object
  private isCompleteDB(data: any): boolean {
    return data && 
           typeof data === 'object' && 
           Array.isArray(data.partners) && 
           Array.isArray(data.investTxns) && 
           Array.isArray(data.items) && 
           Array.isArray(data.sales) && 
           data.settings && 
           typeof data.settings === 'object';
  }

  // Method to validate data without saving
  validateData(data: any): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    try {
      if (this.isCompleteDB(data)) {
        SchemaValidator.validate(data);
      }
      return { isValid: true, errors: [] };
    } catch (error) {
      if (error instanceof SchemaValidationError) {
        errors.push(error.message);
      } else {
        const errorMessage = error instanceof Error ? error.message : String(error);
        errors.push(`Validation error: ${errorMessage}`);
      }
      return { isValid: false, errors };
    }
  }

  // Method to get migration status
  getMigrationStatus(data: any): { needsMigration: boolean; currentVersion: number; targetVersion: number } {
    const currentVersion = MigrationManager.getSchemaVersion(data);
    const needsMigration = MigrationManager.needsMigration(data);
    
    return {
      needsMigration,
      currentVersion,
      targetVersion: require('./utils/schemaValidator').CURRENT_SCHEMA_VERSION
    };
  }

  // Method to list available backups
  listBackups(): Array<{ key: string; timestamp: string; schemaVersion: number }> {
    return MigrationManager.listBackups(this.userId);
  }

  // Method to restore from backup
  async restoreFromBackup(timestamp?: string): Promise<any | null> {
    const backupData = MigrationManager.restoreFromBackup(this.userId, timestamp);
    if (backupData) {
      console.log('Backup data restored, applying current migrations...');
      try {
        return MigrationManager.validateAndMigrate(backupData);
      } catch (error) {
        console.error('Failed to migrate restored backup data:', error);
        return null;
      }
    }
    return null;
  }

  async saveData(tableName: string, data: any): Promise<boolean> {
    try {
      console.log(`Attempting to save data for user: ${this.userId} to table: ${tableName}`, data);
      
      // Ensure we have a valid session before attempting to save
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session || !session.user) {
        console.error('No valid session found for database operation:', sessionError);
        throw new Error('Authentication required for database operations');
      }
      
      // Use the authenticated user ID from the session
      const authenticatedUserId = session.user.id;
      console.log(`Using authenticated user ID: ${authenticatedUserId}`);
      
      // Validate data before saving (only for complete DB objects)
      if (tableName === 'complete_db' || this.isCompleteDB(data)) {
        try {
          SchemaValidator.validate(data);
        } catch (validationError) {
          console.error('Data validation failed before save:', validationError);
          const errorMessage = validationError instanceof Error ? validationError.message : String(validationError);
          throw new Error(`Data validation failed: ${errorMessage}`);
        }
      }
      
      const { error } = await supabase
        .from(tableName)
        .upsert(
          { user_id: authenticatedUserId, data: data as any },
          tableName === 'complete_db' ? { onConflict: 'user_id' } : {}
        );

      if (error) throw error;
      console.log('Data saved successfully!');
      return true;
    } catch (error) {
      console.error('Error saving data:', error);
      return false;
    }
  }

  async loadData(tableName: string): Promise<any | null> {
    try {
      console.log(`Attempting to load data for user: ${this.userId} from table: ${tableName}`);
      
      // Ensure we have a valid session before attempting to load
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session || !session.user) {
        console.error('No valid session found for database operation:', sessionError);
        throw new Error('Authentication required for database operations');
      }
      
      // Use the authenticated user ID from the session
      const authenticatedUserId = session.user.id;
      console.log(`Using authenticated user ID for load: ${authenticatedUserId}`);
      
      const { data, error } = await supabase
        .from(tableName)
        .select('data')
        .eq('user_id', authenticatedUserId);

      if (error) throw error;

      if (data && data.length > 0) {
        let loadedData = data[0].data;
        console.log('Data loaded successfully:', loadedData);
        
        // Apply migration and validation for complete DB objects
        if (tableName === 'complete_db' || this.isCompleteDB(loadedData)) {
          try {
            // Create backup before migration
            if (MigrationManager.needsMigration(loadedData)) {
              MigrationManager.createBackup(loadedData, this.userId);
            }
            
            // Apply migrations and validate
            loadedData = MigrationManager.validateAndMigrate(loadedData);
            console.log('Data migration and validation completed successfully');
            
            // Save the migrated data back to the database
            if (MigrationManager.needsMigration(data[0].data)) {
              console.log('Saving migrated data back to database...');
              await this.saveData(tableName, loadedData);
            }
          } catch (migrationError) {
            console.error('Migration or validation failed:', migrationError);
            
            // Try to restore from backup
            const backup = MigrationManager.restoreFromBackup(this.userId);
            if (backup) {
              console.log('Restored data from backup due to migration failure');
              return backup;
            }
            
            // If no backup available, return null to trigger seed data
            console.warn('No backup available, will use seed data');
            return null;
          }
        }
        
        return loadedData;
      } else {
        console.log('No data found for user or data is empty.');
        return null;
      }
    } catch (error) {
      console.error('Error loading data:', error);
      return null;
    }
  }
}