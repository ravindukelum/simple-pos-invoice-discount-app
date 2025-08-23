import { supabase, getSupabaseAdmin } from '../supabase';
import { DB, SupabaseUser, UserRole, UserStatus } from '../types';
import { SchemaValidator, SchemaValidationError } from '../utils/schemaValidator';
import { MigrationManager, MigrationError } from '../utils/migrationManager';

export interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  created_by?: string;
  created_at: string;
  updated_at: string;
  last_login?: string;
}

export interface Permission {
  role: string;
  permission: string;
}

export class CentralizedDatabaseService {
  private userId: string;
  private organizationId: string | null = null;
  private userPermissions: string[] = [];
  private userRole: string | null = null;

  constructor(userId: string) {
    this.userId = userId;
  }

  // Initialize user profile and permissions
  async initialize(): Promise<boolean> {
    try {
      // Get user profile and permissions
      const profile = await this.getUserProfile();
      if (!profile) {
        console.log('User profile not found during initialization');
        return false;
      }

      this.userRole = profile.role;
      
      // Get user permissions based on role
      const { data: permissions, error } = await supabase
        .from('role_permissions')
        .select('permission')
        .eq('role', profile.role);

      if (error) {
        console.error('Error loading permissions:', error);
        return false;
      }

      this.userPermissions = permissions?.map(p => p.permission) || [];
      
      // Get organization ID from complete_db
      const { data: orgData, error: orgError } = await supabase
        .from('complete_db')
        .select('organization_id')
        .limit(1)
        .single();

      if (orgError && orgError.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error loading organization:', orgError);
        return false;
      }

      this.organizationId = orgData?.organization_id || null;
      
      console.log('CentralizedDatabaseService initialized:', {
        userId: this.userId,
        role: this.userRole,
        permissions: this.userPermissions,
        organizationId: this.organizationId
      });
      
      return true;
    } catch (error) {
      console.error('Error initializing CentralizedDatabaseService:', error);
      return false;
    }
  }

  // Check if user has specific permission
  hasPermission(permission: string): boolean {
    return this.userPermissions.includes(permission);
  }

  // Check if user is admin
  isAdmin(): boolean {
    return this.userRole === 'admin';
  }

  // Check if user is cashier (restricted access)
  isCashier(): boolean {
    return this.userRole === 'cashier';
  }

  // Get user profile
  async getUserProfile(): Promise<UserProfile | null> {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', this.userId)
        .single();

      if (error) {
        console.error('Error loading user profile:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  }

  // Create user profile if it doesn't exist
  async createUserProfileIfNotExists(user: SupabaseUser): Promise<UserProfile | null> {
    try {
      // First check if profile already exists
      const existingProfile = await this.getUserProfile();
      if (existingProfile) {
        return existingProfile;
      }

      // Check if there are any existing admins
      const { data: adminCheck } = await supabase
        .from('user_profiles')
        .select('id')
        .eq('role', 'admin')
        .limit(1);

      const isFirstAdmin = !adminCheck || adminCheck.length === 0;
      const derivedFullName = user.user_metadata?.full_name || user.email?.split('@')[0] || user.email;

      // Create user profile
      const { data, error } = await supabase
        .from('user_profiles')
        .insert({
          user_id: this.userId,
          email: user.email,
          full_name: derivedFullName,
          role: isFirstAdmin ? 'admin' : 'cashier',
          status: 'active',
          created_by: this.userId,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating user profile:', error);
        return null;
      }

      // Also create default settings for this user
      await supabase
        .from('settings')
        .insert({ user_id: this.userId })
        .select()
        .single();

      console.log('User profile created successfully:', data);
      return data;
    } catch (error) {
      console.error('Error creating user profile:', error);
      return null;
    }
  }

  // Update user last login
  async updateLastLogin(): Promise<void> {
    try {
      await supabase
        .from('user_profiles')
        .update({ last_login: new Date().toISOString() })
        .eq('user_id', this.userId);
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  }

  // Helper method to check if data represents a complete DB object
  private isCompleteDB(data: unknown): boolean {
    if (!data || typeof data !== 'object') {
      return false;
    }
    
    const dataObj = data as Record<string, unknown>;
    
    return Boolean(Array.isArray(dataObj.partners) && 
           Array.isArray(dataObj.investTxns) && 
           Array.isArray(dataObj.items) && 
           Array.isArray(dataObj.sales) && 
           dataObj.settings && 
           typeof dataObj.settings === 'object');
  }

  // Method to validate data without saving
  validateData(data: unknown): { isValid: boolean; errors: string[] } {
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

  // Save data to centralized store
  async saveData(data: DB): Promise<boolean> {
    try {
      console.log(`Attempting to save data for organization: ${this.organizationId}`);
      
      // Check write permissions
      if (!this.hasPermission('sales_write') && 
          !this.hasPermission('inventory_write') && 
          !this.hasPermission('partners_write') && 
          !this.hasPermission('investments_write')) {
        throw new Error('Insufficient permissions to save data');
      }

      // Ensure we have a valid session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session || !session.user) {
        console.error('No valid session found for database operation:', sessionError);
        throw new Error('Authentication required for database operations');
      }
      
      // Validate data before saving
      if (this.isCompleteDB(data)) {
        try {
          SchemaValidator.validate(data);
        } catch (validationError) {
          console.error('Data validation failed before save:', validationError);
          const errorMessage = validationError instanceof Error ? validationError.message : String(validationError);
          throw new Error(`Data validation failed: ${errorMessage}`);
        }
      }

      // If no organization exists, create one
      if (!this.organizationId) {
        this.organizationId = crypto.randomUUID();
      }
      
      const { error } = await supabase
        .from('complete_db')
        .upsert({
          organization_id: this.organizationId,
          user_id: this.userId, // Track who last updated
          data: data,
          schema_version: 3,
          updated_at: new Date().toISOString()
        }, { onConflict: 'organization_id' });

      if (error) throw error;
      console.log('Data saved successfully to centralized store!');
      return true;
    } catch (error) {
      console.error('Error saving data:', error);
      return false;
    }
  }

  // Load data from centralized store
  async loadData(): Promise<DB | null> {
    try {
      console.log(`Attempting to load data for organization: ${this.organizationId}`);
      
      // Check read permissions
      if (!this.hasPermission('sales_read') && 
          !this.hasPermission('inventory_read') && 
          !this.hasPermission('partners_read') && 
          !this.hasPermission('investments_read')) {
        throw new Error('Insufficient permissions to read data');
      }

      // Ensure we have a valid session
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (sessionError || !session || !session.user) {
        console.error('No valid session found for database operation:', sessionError);
        throw new Error('Authentication required for database operations');
      }
      
      let query = supabase
        .from('complete_db')
        .select('data, organization_id, schema_version');

      // If we have an organization ID, use it; otherwise get the first available
      if (this.organizationId) {
        query = query.eq('organization_id', this.organizationId);
      }
      
      const { data, error } = await query.limit(1).single();

      if (error) {
        if (error.code === 'PGRST116') {
          console.log('No data found in centralized store');
          return null;
        }
        throw error;
      }

      if (data) {
        // Set organization ID if we didn't have it
        if (!this.organizationId) {
          this.organizationId = data.organization_id;
        }
        
        let loadedData = data.data;
        console.log('Data loaded successfully from centralized store:', loadedData);
        
        // Apply migration and validation for complete DB objects
        if (this.isCompleteDB(loadedData)) {
          try {
            // Create backup before migration
            if (MigrationManager.needsMigration(loadedData)) {
              MigrationManager.createBackup(loadedData, this.userId);
            }
            
            // Apply migrations and validate
            loadedData = MigrationManager.validateAndMigrate(loadedData);
            console.log('Data migration and validation completed successfully');
            
            // Save the migrated data back to the database
            if (MigrationManager.needsMigration(data.data)) {
              console.log('Saving migrated data back to centralized store...');
              await this.saveData(loadedData);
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
        console.log('No data found in centralized store.');
        return null;
      }
    } catch (error) {
      console.error('Error loading data from centralized store:', error);
      return null;
    }
  }

  // Get filtered data based on user role (for cashiers)
  getFilteredData(data: DB): DB {
    if (!this.isCashier()) {
      return data; // Non-cashiers get full access
    }

    // Cashiers only get sales and inventory data
    return {
      partners: data.partners || [], // Read-only for customer info
      investTxns: [], // No access to investments
      items: data.items || [], // Read-only inventory
      sales: data.sales || [], // Full access to sales
      settings: {
        ...data.settings,
        // Restrict settings access for cashiers
        businessName: data.settings?.businessName || '',
        currency: data.settings?.currency || 'USD',
        taxRate: data.settings?.taxRate || 0,
        decimalPlaces: data.settings?.decimalPlaces || 2
      }
    };
  }

  // User management methods (admin only)
  async getAllUsers(): Promise<UserProfile[]> {
    if (!this.isAdmin()) {
      throw new Error('Admin access required');
    }

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error loading users:', error);
      return [];
    }
  }

  async createUser(email: string, password: string, role: string, fullName: string): Promise<boolean> {
    if (!this.isAdmin()) {
      throw new Error('Admin access required');
    }

    try {
      // Check if admin client is available
      const supabaseAdmin = getSupabaseAdmin();
      if (!supabaseAdmin) {
        throw new Error('Admin operations require service role key. Please add VITE_SUPABASE_SERVICE_ROLE_KEY to your environment variables.');
      }

      // Create user through Supabase Auth Admin API (proper way)
      const { data: authUser, error: authError } = await supabaseAdmin.auth.admin.createUser({
        email: email,
        password: password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName
        }
      });

      if (authError) {
        console.error('Error creating auth user:', authError);
        throw authError;
      }

      if (!authUser.user) {
        throw new Error('Failed to create auth user - no user returned');
      }

      // Wait for database trigger to create the user profile automatically,
      // then adjust role/full_name if necessary to match requested values.
      const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));
      let createdProfile: any = null;
      for (let attempt = 0; attempt < 10; attempt++) {
        const { data: prof, error: profErr } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('user_id', authUser.user.id)
          .single();
        if (prof && !profErr) {
          createdProfile = prof;
          break;
        }
        await sleep(300);
      }

      if (!createdProfile) {
        console.warn('Profile not found after creation; proceeding without profile update');
      } else {
        const updates: any = {};
        if (createdProfile.role !== role) {
          updates.role = role;
        }
        if (fullName && createdProfile.full_name !== fullName) {
          updates.full_name = fullName;
        }
        if (Object.keys(updates).length > 0) {
          updates.updated_at = new Date().toISOString();
          const { error: updateErr } = await supabase
            .from('user_profiles')
            .update(updates)
            .eq('user_id', authUser.user.id);
          if (updateErr) {
            console.error('Error updating created user profile:', updateErr);
            throw updateErr;
          }
        }
      }

      console.log(`User created successfully: ${email} with role: ${role}`);
      return true;
    } catch (error) {
      console.error('Error creating user:', error);
      return false;
    }
  }

  async updateUserRole(userId: string, role: string): Promise<boolean> {
    if (!this.isAdmin()) {
      throw new Error('Admin access required');
    }

    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ 
          role: role,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating user role:', error);
      return false;
    }
  }

  async updateUserStatus(userId: string, status: string): Promise<boolean> {
    if (!this.isAdmin()) {
      throw new Error('Admin access required');
    }

    try {
      const { error } = await supabase
        .from('user_profiles')
        .update({ 
          status: status as any,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating user status:', error);
      return false;
    }
  }

  async deleteUser(userId: string): Promise<boolean> {
    if (!this.isAdmin()) {
      throw new Error('Admin access required');
    }

    try {
      // Delete user profile (auth user will be handled separately)
      const { error } = await supabase
        .from('user_profiles')
        .delete()
        .eq('user_id', userId);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error deleting user:', error);
      return false;
    }
  }

  // Get available permissions for a role
  async getRolePermissions(role: string): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('role_permissions')
        .select('permission')
        .eq('role', role);

      if (error) throw error;
      return data?.map(p => p.permission) || [];
    } catch (error) {
      console.error('Error loading role permissions:', error);
      return [];
    }
  }
}