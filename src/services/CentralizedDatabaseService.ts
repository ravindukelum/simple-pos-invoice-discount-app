import { supabase } from '../supabase';
import { DB, SupabaseUser, UserRole, UserStatus, Partner, InvestTxn, Item, Sale, BusinessSettings } from '../types';

export interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: UserRole;
  status: UserStatus;
  /* organization_id removed for single-store schema */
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
  public supabase = supabase;
  private userProfile: UserProfile | null = null;
  private userRole: UserRole = 'cashier';
  private userPermissions: string[] = [];

  constructor() {
    // Don't call initialize in constructor as it's async
    // Initialize will be called explicitly after construction
  }

  // Initialize user profile and permissions
  async initialize(): Promise<boolean> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return false;

      // Get user profile
      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        this.userProfile = profile;
        this.userRole = profile.role;
        
        // Load permissions for the user's role
        const permissions = await this.getRolePermissions(profile.role);
        this.userPermissions = permissions;
        
        return true;
      } else {
        // Create default user profile if not exists
        try {
          await this.createUserProfile(user);
          // Load permissions for the new user's role
          const permissions = await this.getRolePermissions(this.userRole);
          this.userPermissions = permissions;
          return true;
        } catch (error) {
          console.error('Error creating user profile:', error);
          return false;
        }
      }

      // Get user permissions for current role
      const { data: permissions } = await supabase
        .from('role_permissions')
        .select('permission')
        .eq('role', this.userRole);
      this.userPermissions = permissions?.map(p => p.permission) || [];
    } catch (error) {
      console.error('Error initializing database service:', error);
      return false;
    }
  }

  // Create user profile for new users (single-store)
  private async createUserProfile(user: SupabaseUser): Promise<void> {
    try {
      const profileData = {
        user_id: user.id,
        email: user.email || '',
        full_name: user.user_metadata?.full_name || user.email || 'User',
        role: 'admin' as UserRole,
        status: 'active' as UserStatus
      };

      const { data: profile, error: profileError } = await supabase
        .from('user_profiles')
        .insert(profileData)
        .select()
        .single();

      if (profileError) {
        console.error('Error creating user profile:', profileError);
        throw new Error(`Failed to create user profile: ${profileError.message}`);
      }

      if (profile) {
        this.userProfile = profile;
        this.userRole = profile.role;

        // Create default settings
        await this.createDefaultSettings(user.id);
      }
    } catch (error) {
      console.error('Error creating user profile:', error);
      throw error; // Re-throw to handle in calling function
    }
  }

  // Get user profile (fetch and cache)
  async getUserProfile(): Promise<UserProfile | null> {
    if (this.userProfile) {
      return this.userProfile;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        this.userProfile = profile;
        this.userRole = profile.role;
      }

      return profile;
    } catch (error) {
      console.error('Error getting user profile:', error);
      return null;
    }
  }

  // Public method to create user profile if it doesn't exist
  async createUserProfileIfNotExists(user: SupabaseUser): Promise<UserProfile | null> {
    try {
      // Check if profile already exists
      const { data: existingProfile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (existingProfile) {
        this.userProfile = existingProfile;
        this.userRole = existingProfile.role;
        // Single-store: no organization assignment
        return existingProfile;
      }

      // Create new profile
      await this.createUserProfile(user);
      return this.userProfile;
    } catch (error) {
      console.error('Error in createUserProfileIfNotExists:', error);
      return null;
    }
  }

  // Create default business settings
  async createDefaultSettings(userId: string): Promise<any> {
    try {
      const defaultSettings = {
        user_id: userId,
        business_name: 'My Business',
        currency: 'USD',
        tax_rate: 0.00,
        address: '',
        phone: '',
        email: '',
        logo_url: ''
      };

      // First check if settings already exist
      const { data: existingSettings } = await supabase
        .from('business_settings')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();

      let result;
      
      if (existingSettings) {
        // Update existing settings
        const { data, error } = await supabase
          .from('business_settings')
          .update(defaultSettings)
          .eq('user_id', userId)
          .select();

        if (error) {
          console.error('Error updating default settings:', error);
          throw error;
        }
        
        result = data;
      } else {
        // Insert new settings
        const { data, error } = await supabase
          .from('business_settings')
          .insert(defaultSettings)
          .select();

        if (error) {
          console.error('Error creating default settings:', error);
          throw error;
        }
        
        result = data;
      }

      return result;
    } catch (error) {
      console.error('Default settings creation error:', error);
      throw error;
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

  // Check if user is cashier
  isCashier(): boolean {
    return this.userRole === 'cashier';
  }

  // Get user role
  getUserRole(): UserRole {
    return this.userRole;
  }

  // Load all data from Supabase tables
  async loadData(): Promise<DB | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return null;

      // Load all data without user_id filter to enable single-store model
      // where all users can access all historical data
      const [partnersResult, investTxnsResult, itemsResult, salesResult, settingsResult] = await Promise.all([
        supabase.from('partners').select('*'),
        supabase.from('invest_txns').select('*'),
        supabase.from('items').select('*'),
        supabase.from('sales').select('*'),
        // For business_settings, we still need to filter by user_id since each user has their own settings
        // or we can use limit(1) to get just one settings record for the store
        supabase.from('business_settings').select('*').limit(1)
      ]);

      // Build item id -> sku map for sales mapping
      const itemIdToSku: Record<string, string> = {};
      (itemsResult.data || []).forEach((i: any) => { itemIdToSku[i.id] = i.sku; });

      // Transform data to match expected format
      const partners: Partner[] = partnersResult.data?.map(p => ({
        id: p.id,
        name: p.name,
        email: p.email,
        phone: p.phone,
        address: p.address,
        notes: p.notes
      })) || [];

      const investTxns: InvestTxn[] = investTxnsResult.data?.map(t => ({
        id: t.id,
        partnerId: t.partner_id,
        amount: t.amount,
        type: t.transaction_type,
        description: t.description,
        date: t.date
      })) || [];

      const items: Item[] = itemsResult.data?.map(i => ({
        id: i.id,
        sku: i.sku,
        name: i.name,
        description: i.description,
        buy: i.buy_price,
        sell: i.sell_price,
        qtyOnHand: i.qty_on_hand,
        lowStockThreshold: i.low_stock_threshold,
        category: i.category,
        barcode: i.barcode,
        isActive: i.is_active
      })) || [];

      const sales: Sale[] = salesResult.data?.map(s => ({
        id: s.id,
        sku: itemIdToSku[s.item_id] || '', // Map back to SKU from loaded items
        invoice: s.invoice_number,
        qty: s.quantity,
        unitPrice: s.unit_price,
        discountType: s.discount_type,
        discountValue: s.discount_value,
        discountAmount: s.discount_amount,
        taxRate: s.tax_rate,
        taxAmount: s.tax_amount,
        total: s.total_amount, // Map total_amount from database to total in Sale type
        customer: s.customer_name,
        customerEmail: s.customer_email,
        customerPhone: s.customer_phone,
        notes: s.notes,
        date: s.date
      })) || [];

      // Get the first settings record from the array
      const settingsRecord = settingsResult.data && settingsResult.data.length > 0 ? settingsResult.data[0] : null;
      
      const settings: BusinessSettings = settingsRecord ? {
        businessName: settingsRecord.business_name,
        businessAddress: settingsRecord.business_address,
        phone: settingsRecord.phone,
        email: settingsRecord.email,
        website: settingsRecord.website,
        logoUrl: settingsRecord.logo_url,
        taxRate: settingsRecord.tax_rate,
        taxLabel: settingsRecord.tax_label,
        taxNumber: settingsRecord.tax_number,
        enableTax: settingsRecord.enable_tax,
        currency: settingsRecord.currency,
        currencySymbol: settingsRecord.currency_symbol,
        currencyPosition: settingsRecord.currency_position,
        decimalPlaces: settingsRecord.decimal_places,
        thousandsSeparator: settingsRecord.thousands_separator,
        decimalSeparator: settingsRecord.decimal_separator,
        dateFormat: settingsRecord.date_format,
        timeFormat: settingsRecord.time_format,
        timezone: settingsRecord.timezone,
        lowStockThreshold: settingsRecord.low_stock_threshold,
        enableLowStockAlerts: settingsRecord.enable_low_stock_alerts,
        allowNegativeStock: settingsRecord.allow_negative_stock,
        invoicePrefix: settingsRecord.invoice_prefix,
        invoiceNumberLength: settingsRecord.invoice_number_length,
        invoiceNotes: settingsRecord.invoice_notes,
        invoiceTerms: settingsRecord.invoice_terms,
        defaultPaymentTerms: settingsRecord.default_payment_terms,
        footerText: settingsRecord.footer_text,
        receiptHeader: settingsRecord.receipt_header,
        receiptFooter: settingsRecord.receipt_footer,
        printReceiptAutomatically: settingsRecord.print_receipt_automatically
      } : {
        currency: 'Rs',
        businessName: 'Your Business'
      };

      return {
        partners,
        investTxns,
        items,
        sales,
        settings
      };
    } catch (error) {
      console.error('Error loading data:', error);
      return null;
    }
  }

  // Save data to Supabase tables
  async saveData(data: DB): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Save partners
      if (data.partners.length > 0) {
        const partnersData = data.partners.map(p => ({
          id: p.id,
          user_id: user.id, // Keep user_id for new records to track who created them
          name: p.name,
          email: p.email,
          phone: p.phone,
          address: p.address,
          notes: p.notes
        }));
        const { error: partnersError } = await supabase.from('partners').upsert(partnersData, { onConflict: 'id' });
        if (partnersError) {
          console.error('Error saving partners:', partnersError);
          throw new Error(`Failed to save partners: ${partnersError.message}`);
        }
      }

      // Save investment transactions
      if (data.investTxns.length > 0) {
        const investTxnsData = data.investTxns.map(t => ({
          id: t.id,
          user_id: user.id, // Keep user_id for new records to track who created them
          partner_id: t.partnerId,
          amount: t.amount,
          transaction_type: t.type,
          description: t.description,
          date: t.date
        }));
        const { error: investError } = await supabase.from('invest_txns').upsert(investTxnsData, { onConflict: 'id' });
        if (investError) {
          console.error('Error saving investments:', investError);
          throw new Error(`Failed to save investments: ${investError.message}`);
        }
      }

      // Save items
      if (data.items.length > 0) {
        const itemsData = data.items.map(i => ({
          id: i.id,
          user_id: user.id, // Keep user_id for new records to track who created them
          sku: i.sku,
          name: i.name,
          description: i.description,
          buy_price: i.buy,
          sell_price: i.sell,
          qty_on_hand: i.qtyOnHand,
          low_stock_threshold: i.lowStockThreshold,
          category: i.category,
          barcode: i.barcode,
          is_active: i.isActive
        }));
        const { error: itemsError } = await supabase.from('items').upsert(itemsData, { onConflict: 'id' });
        if (itemsError) {
          console.error('Error saving items:', itemsError);
          throw new Error(`Failed to save items: ${itemsError.message}`);
        }
      }

      // Save sales
      if (data.sales.length > 0) {
        // Resolve item IDs by SKU
        const skus = Array.from(new Set(data.sales.map(s => s.sku).filter(Boolean)));
        let skuToItemId: Record<string, string> = {};
        if (skus.length > 0) {
          const { data: itemsForSales } = await supabase
            .from('items')
            .select('id, sku')
            .in('sku', skus);
          (itemsForSales || []).forEach((it: any) => { skuToItemId[it.sku] = it.id; });
        }

        // Group sales by invoice number to handle the unique constraint
        const salesByInvoice = data.sales.reduce((acc, s) => {
          if (!acc[s.invoice]) {
            acc[s.invoice] = [];
          }
          acc[s.invoice].push(s);
          return acc;
        }, {} as Record<string, Sale[]>);
        
        // Process each invoice group
        const salesData = [];
        for (const [invoice, salesGroup] of Object.entries(salesByInvoice)) {
          // For each invoice, create a unique invoice number for each item
          // by appending a suffix to the base invoice number
          salesGroup.forEach((s, index) => {
            // Calculate total_amount as unitPrice * qty - discountAmount
            const unitPrice = s.unitPrice || 0;
            const qty = s.qty || 0;
            const discountAmount = s.discountAmount || 0;
            const total_amount = (unitPrice * qty) - discountAmount;
            
            // Ensure customer_email is either a valid email or null (not empty string)
            // This is to satisfy the database constraint: customer_email IS NULL OR customer_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'
            const customerEmail = s.customerEmail && s.customerEmail.trim() ? s.customerEmail.trim() : null;
            
            // Create a unique invoice number for each item in the same sale
            // by adding a suffix only if there are multiple items
            const uniqueInvoiceNumber = salesGroup.length > 1 ? `${s.invoice}-${index + 1}` : s.invoice;
            
            salesData.push({
              id: s.id,
              user_id: user.id, // Keep user_id for new records to track who created them
              item_id: skuToItemId[s.sku] || null,
              invoice_number: uniqueInvoiceNumber,
              quantity: s.qty,
              unit_price: s.unitPrice,
              discount_type: s.discountType,
              discount_value: s.discountValue,
              discount_amount: s.discountAmount,
              tax_rate: s.taxRate,
              tax_amount: s.taxAmount,
              total_amount: total_amount,
              customer_name: s.customer,
              customer_email: customerEmail,
              customer_phone: s.customerPhone,
              notes: s.notes,
              date: s.date
            });
          });
        }
        const { error: salesError } = await supabase.from('sales').upsert(salesData, { onConflict: 'id' });
        if (salesError) {
          console.error('Error saving sales:', salesError);
          throw new Error(`Failed to save sales: ${salesError.message}`);
        }
      }

      // Save settings
      const settingsData = {
        user_id: user.id,
        business_name: data.settings.businessName,
        business_address: data.settings.businessAddress,
        phone: data.settings.phone,
        email: data.settings.email,
        website: data.settings.website,
        logo_url: data.settings.logoUrl,
        tax_rate: data.settings.taxRate,
        tax_label: data.settings.taxLabel,
        tax_number: data.settings.taxNumber,
        enable_tax: data.settings.enableTax,
        currency: data.settings.currency,
        currency_symbol: data.settings.currencySymbol,
        currency_position: data.settings.currencyPosition,
        decimal_places: data.settings.decimalPlaces,
        thousands_separator: data.settings.thousandsSeparator,
        decimal_separator: data.settings.decimalSeparator,
        date_format: data.settings.dateFormat,
        time_format: data.settings.timeFormat,
        timezone: data.settings.timezone,
        low_stock_threshold: data.settings.lowStockThreshold,
        enable_low_stock_alerts: data.settings.enableLowStockAlerts,
        allow_negative_stock: data.settings.allowNegativeStock,
        invoice_prefix: data.settings.invoicePrefix,
        invoice_number_length: data.settings.invoiceNumberLength,
        invoice_notes: data.settings.invoiceNotes,
        invoice_terms: data.settings.invoiceTerms,
        default_payment_terms: data.settings.defaultPaymentTerms,
        footer_text: data.settings.footerText,
        receipt_header: data.settings.receiptHeader,
        receipt_footer: data.settings.receiptFooter,
        print_receipt_automatically: data.settings.printReceiptAutomatically
      };
      
      // Check if settings already exist for this user
      const { data: existingSettings } = await supabase
        .from('business_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      let settingsError;
      
      if (existingSettings) {
        // Update existing settings
        const { error } = await supabase
          .from('business_settings')
          .update(settingsData)
          .eq('user_id', user.id);
        settingsError = error;
      } else {
        // Insert new settings
        const { error } = await supabase
          .from('business_settings')
          .insert(settingsData);
        settingsError = error;
      }
      
      if (settingsError) {
        console.error('Error saving settings:', settingsError);
        throw new Error(`Failed to save settings: ${settingsError.message}`);
      }

    } catch (error) {
      console.error('Error saving data:', error);
      throw error;
    }
  }

  // Get filtered data for cashier role
  getFilteredData(data: DB): DB {
    if (this.userRole === 'cashier') {
      return {
        ...data,
        investTxns: [], // Cashiers can't see investments
        settings: {
          ...data.settings,
          // Hide sensitive settings from cashiers
        }
      };
    }
    return data;
  }

  // User management methods
  async getAllUsers(): Promise<UserProfile[]> {
    if (!this.hasPermission('users_read')) {
      throw new Error('Insufficient permissions');
    }

    const { data } = await supabase
      .from('user_profiles')
      .select('*');

    return data || [];
  }

  async createUser(email: string, password: string, role: UserRole, fullName: string): Promise<boolean> {
    if (!this.hasPermission('users_write')) {
      throw new Error('Insufficient permissions');
    }

    try {
      // Import the admin client
      const { getSupabaseAdmin } = await import('../supabase');
      const adminClient = getSupabaseAdmin();
      
      if (!adminClient) {
        throw new Error('Admin client not available. Please set VITE_SUPABASE_SERVICE_ROLE_KEY in your .env file.');
      }

      // First create the auth user with admin client
      const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: fullName }
      });

      if (authError) {
        console.error('Error creating auth user:', authError);
        throw authError;
      }

      if (!authData.user) {
        throw new Error('Failed to create auth user');
      }

      // Then create the user profile using the admin client to bypass RLS
      const { error: profileError } = await adminClient
        .from('user_profiles')
        .insert({
          user_id: authData.user.id,
          email,
          full_name: fullName,
          role,
          status: 'active' as UserStatus
        });

      if (profileError) {
        console.error('Error creating user profile:', profileError);
        throw profileError;
      }

      return true;
    } catch (error) {
      console.error('Error in createUser:', error);
      return false;
    }
  }

  async updateUserRole(userId: string, role: UserRole): Promise<void> {
    if (!this.hasPermission('users_write')) {
      throw new Error('Insufficient permissions');
    }

    await supabase
      .from('user_profiles')
      .update({ role })
      .eq('user_id', userId);

  }

  async updateUserStatus(userId: string, status: UserStatus): Promise<void> {
    if (!this.hasPermission('users_write')) {
      throw new Error('Insufficient permissions');
    }

    await supabase
      .from('user_profiles')
      .update({ status })
      .eq('user_id', userId);
  }

  async deleteUser(userId: string): Promise<void> {
    if (!this.hasPermission('users_delete')) {
      throw new Error('Insufficient permissions');
    }

    await supabase
      .from('user_profiles')
      .delete()
      .eq('user_id', userId);
  }

  async getRolePermissions(role: UserRole): Promise<string[]> {
    const { data } = await supabase
      .from('role_permissions')
      .select('permission')
      .eq('role', role);

    return data?.map(p => p.permission) || [];
  }

  // Simple validation (no complex schema validation needed)
  validateData(data: DB): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.partners || !Array.isArray(data.partners)) {
      errors.push('Partners data is invalid');
    }
    if (!data.items || !Array.isArray(data.items)) {
      errors.push('Items data is invalid');
    }
    if (!data.sales || !Array.isArray(data.sales)) {
      errors.push('Sales data is invalid');
    }
    if (!data.settings || typeof data.settings !== 'object') {
      errors.push('Settings data is invalid');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Update the last login timestamp for the current user
  async updateLastLogin(): Promise<boolean> {
    try {
      if (!this.userProfile) {
        console.error('Cannot update last login: No user profile loaded');
        return false;
      }

      const now = new Date().toISOString();
      const { error } = await supabase
        .from('user_profiles')
        .update({ last_login: now, updated_at: now })
        .eq('user_id', this.userProfile.user_id);

      if (error) {
        console.error('Error updating last login:', error);
        return false;
      }

      // Update local profile
      this.userProfile = {
        ...this.userProfile,
        last_login: now,
        updated_at: now
      };

      return true;
    } catch (error) {
      console.error('Error in updateLastLogin:', error);
      return false;
    }
  }
}