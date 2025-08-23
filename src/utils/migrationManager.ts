import { DB, seed, MigrationData, BackupData, BackupInfo } from '../types';
import { SchemaValidator, CURRENT_SCHEMA_VERSION, SchemaValidationError } from './schemaValidator';

// Migration interface
interface Migration {
  version: number;
  description: string;
  migrate: (data: MigrationData) => MigrationData;
}

// Migration error class
export class MigrationError extends Error {
  constructor(message: string, public version?: number, public originalError?: Error) {
    super(message);
    this.name = 'MigrationError';
  }
}

// Migration manager class
export class MigrationManager {
  private static migrations: Migration[] = [
    // Example migration from version 0 to 1
    {
      version: 1,
      description: 'Initial schema with basic validation',
      migrate: (data: MigrationData) => {
        // Ensure all required fields exist
        if (!data) {
          return seed();
        }
        
        // Ensure arrays exist
        data.partners = data.partners || [];
        data.investTxns = data.investTxns || [];
        data.items = data.items || [];
        data.sales = data.sales || [];
        data.settings = data.settings || { currency: 'Rs' };
        
        // Ensure settings has required currency field
        if (!data.settings.currency) {
          data.settings.currency = 'Rs';
        }
        
        // Add schema version
        data._schemaVersion = 1;
        
        return data;
      }
    },
    // Migration from version 1 to 2: Add comprehensive business settings
    {
      version: 2,
      description: 'Add comprehensive business settings fields',
      migrate: (data: MigrationData) => {
        // Ensure settings object exists
        if (!data.settings) {
          data.settings = {
            currency: 'USD' // Required field with default value
          };
        }
        
        // Add new business settings fields with defaults
        const settings = data.settings as any;
        const defaultSettings = {
          // Business Information
          businessName: settings.businessName || '',
          businessAddress: settings.businessAddress || '',
          phone: settings.phone || '',
          email: settings.email || '',
          website: settings.website || '',
          logoUrl: settings.logoUrl || '',
          
          // Tax and Financial Settings
          taxRate: settings.taxRate || 0,
          taxNumber: settings.taxNumber || '',
          enableTax: settings.enableTax || false,
          
          // Currency and Display Settings
          currency: settings.currency || 'Rs',
          currencySymbol: settings.currencySymbol || 'Rs',
          currencyPosition: settings.currencyPosition || 'before',
          decimalPlaces: settings.decimalPlaces || 2,
          thousandsSeparator: settings.thousandsSeparator || ',',
          decimalSeparator: settings.decimalSeparator || '.',
          
          // Date and Time Settings
          dateFormat: settings.dateFormat || 'DD/MM/YYYY',
          timeFormat: settings.timeFormat || '24h',
          timezone: settings.timezone || 'UTC',
          
          // Inventory Settings
          lowStockThreshold: settings.lowStockThreshold || 10,
          enableLowStockAlerts: settings.enableLowStockAlerts || true,
          allowNegativeStock: settings.allowNegativeStock || false,
          
          // Invoice Settings
          invoicePrefix: settings.invoicePrefix || 'INV',
          invoiceNumberLength: settings.invoiceNumberLength || 6,
          invoiceNotes: settings.invoiceNotes || 'Thank you for your business!',
          invoiceTerms: settings.invoiceTerms || '',
          
          // Receipt Settings
          receiptHeader: settings.receiptHeader || '',
          receiptFooter: settings.receiptFooter || '',
          printReceiptAutomatically: settings.printReceiptAutomatically || false
        };
        
        // Merge with existing settings
        data.settings = { ...defaultSettings, ...data.settings };
        
        // Update schema version
        data._schemaVersion = 2;
        
        return data;
      }
    },
    
    {
      version: 3,
      description: 'Add discount type and value fields to sales',
      migrate: (data: MigrationData) => {
        // Ensure sales array exists
        if (!data.sales) {
          data.sales = [];
        }
        
        // Update existing sales to include new discount fields
        data.sales = data.sales.map((sale: any) => {
          // If sale has discountAmount but no discountType/discountValue, set defaults
          if (sale.discountAmount && sale.discountAmount > 0) {
            if (!sale.discountType) {
              sale.discountType = 'fixed';
            }
            if (sale.discountValue === undefined) {
              sale.discountValue = sale.discountAmount;
            }
          }
          
          return sale;
        });
        
        // Update schema version
        data._schemaVersion = 3;
        
        return data;
      }
    }
    // Future migrations can be added here
    // {
    //   version: 4,
    //   description: 'Add tax rates to settings',
    //   migrate: (data: any) => {
    //     data.settings.taxRate = data.settings.taxRate || 0;
    //     data._schemaVersion = 4;
    //     return data;
    //   }
    // }
  ];

  // Get current schema version from data
  static getSchemaVersion(data: MigrationData): number {
    return data?._schemaVersion || 0;
  }

  // Check if migration is needed
  static needsMigration(data: MigrationData): boolean {
    const currentVersion = this.getSchemaVersion(data);
    return currentVersion < CURRENT_SCHEMA_VERSION;
  }

  // Get required migrations for data
  static getRequiredMigrations(data: MigrationData): Migration[] {
    const currentVersion = this.getSchemaVersion(data);
    return this.migrations.filter(migration => migration.version > currentVersion);
  }

  // Apply a single migration
  static applyMigration(data: MigrationData, migration: Migration): MigrationData {
    try {
      console.log(`Applying migration v${migration.version}: ${migration.description}`);
      const migratedData = migration.migrate(data);
      
      // Ensure schema version is updated
      migratedData._schemaVersion = migration.version;
      
      return migratedData;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      throw new MigrationError(
        `Failed to apply migration v${migration.version}: ${errorMessage}`,
        migration.version,
        error instanceof Error ? error : new Error(String(error))
      );
    }
  }

  // Apply all required migrations
  static migrate(data: MigrationData): MigrationData {
    if (!this.needsMigration(data)) {
      console.log('No migration needed, data is up to date');
      return data;
    }

    const requiredMigrations = this.getRequiredMigrations(data);
    console.log(`Applying ${requiredMigrations.length} migration(s)`);

    let migratedData = data;
    
    for (const migration of requiredMigrations) {
      migratedData = this.applyMigration(migratedData, migration);
    }

    console.log(`Migration completed. Schema version: ${this.getSchemaVersion(migratedData)}`);
    return migratedData;
  }

  // Validate and migrate data
  static validateAndMigrate(data: MigrationData): DB {
    try {
      // First, apply any necessary migrations
      const migratedData = this.migrate(data);
      
      // Then validate the migrated data
      SchemaValidator.validate(migratedData);
      
      // Remove schema version from the final data (internal use only)
      const { _schemaVersion, ...cleanData } = migratedData;
      
      return cleanData as DB;
    } catch (error) {
      if (error instanceof SchemaValidationError) {
        console.error('Schema validation failed:', error.message);
        throw new MigrationError(
          `Data validation failed after migration: ${error.message}`,
          undefined,
          error
        );
      } else if (error instanceof MigrationError) {
        console.error('Migration failed:', error.message);
        throw error;
      } else {
        console.error('Unexpected error during validation and migration:', error);
        const errorMessage = error instanceof Error ? error.message : String(error);
        throw new MigrationError(
          `Unexpected error during validation and migration: ${errorMessage}`,
          undefined,
          error instanceof Error ? error : new Error(String(error))
        );
      }
    }
  }

  // Create backup of data before migration
  static createBackup(data: MigrationData, userId: string): void {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupKey = `backup_${userId}_${timestamp}`;
      const backupData = {
        timestamp,
        schemaVersion: this.getSchemaVersion(data),
        data: JSON.parse(JSON.stringify(data)) // Deep clone
      };
      
      localStorage.setItem(backupKey, JSON.stringify(backupData));
      console.log(`Backup created: ${backupKey}`);
      
      // Keep only the last 5 backups per user
      this.cleanupOldBackups(userId);
    } catch (error) {
      console.warn('Failed to create backup:', error);
      // Don't throw error, as backup failure shouldn't prevent migration
    }
  }

  // Clean up old backups
  private static cleanupOldBackups(userId: string): void {
    try {
      const backupKeys = Object.keys(localStorage)
        .filter(key => key.startsWith(`backup_${userId}_`))
        .sort()
        .reverse(); // Most recent first
      
      // Remove backups beyond the limit
      const maxBackups = 5;
      if (backupKeys.length > maxBackups) {
        const keysToRemove = backupKeys.slice(maxBackups);
        keysToRemove.forEach(key => {
          localStorage.removeItem(key);
          console.log(`Removed old backup: ${key}`);
        });
      }
    } catch (error) {
      console.warn('Failed to cleanup old backups:', error);
    }
  }

  // Restore from backup
  static restoreFromBackup(userId: string, timestamp?: string): MigrationData | null {
    try {
      let backupKey: string;
      
      if (timestamp) {
        backupKey = `backup_${userId}_${timestamp}`;
      } else {
        // Get the most recent backup
        const backupKeys = Object.keys(localStorage)
          .filter(key => key.startsWith(`backup_${userId}_`))
          .sort()
          .reverse();
        
        if (backupKeys.length === 0) {
          console.log('No backups found for user');
          return null;
        }
        
        backupKey = backupKeys[0];
      }
      
      const backupData = localStorage.getItem(backupKey);
      if (!backupData) {
        console.log(`Backup not found: ${backupKey}`);
        return null;
      }
      
      const parsed = JSON.parse(backupData);
      console.log(`Restored from backup: ${backupKey}`);
      return parsed.data;
    } catch (error) {
      console.error('Failed to restore from backup:', error);
      return null;
    }
  }

  // List available backups for a user
  static listBackups(userId: string): BackupInfo[] {
    try {
      const backups = Object.keys(localStorage)
        .filter(key => key.startsWith(`backup_${userId}_`))
        .map(key => {
          try {
            const data = JSON.parse(localStorage.getItem(key) || '{}');
            return {
              key,
              timestamp: data.timestamp || 'unknown',
              schemaVersion: data.schemaVersion || 0
            };
          } catch {
            return null;
          }
        })
        .filter(backup => backup !== null)
        .sort((a, b) => b!.timestamp.localeCompare(a!.timestamp));
      
      return backups as BackupInfo[];
    } catch (error) {
      console.error('Failed to list backups:', error);
      return [];
    }
  }
}