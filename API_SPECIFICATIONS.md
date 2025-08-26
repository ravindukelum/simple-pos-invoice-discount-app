# API Specifications - Simple POS Invoice Discount Application

## Overview

The Simple POS Invoice Discount Application uses Supabase as its Backend-as-a-Service (BaaS) provider, which provides:

- **PostgreSQL Database**: For data storage with JSONB support
- **Authentication**: JWT-based user authentication
- **Real-time**: WebSocket connections for live updates
- **Row Level Security**: Database-level security policies
- **RESTful API**: Auto-generated REST endpoints

## Base Configuration

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

## Authentication API

### Sign Up

```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123',
  options: {
    data: {
      full_name: 'John Doe',
      role: 'cashier'
    }
  }
});
```

### Sign In

```typescript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
});
```

### Sign Out

```typescript
const { error } = await supabase.auth.signOut();
```

## Database API

### CentralizedDatabaseService

The application uses a centralized database service to manage all data operations. This service provides methods for loading and saving data to Supabase.

#### Loading Data

```typescript
// Load all data for the application
async loadData() {
  const user = await this.getCurrentUser();
  if (!user) return null;

  // Load partners
  const partnersResult = await supabase.from('partners').select('*');
  
  // Load investment transactions
  const investTxnsResult = await supabase.from('invest_txns').select('*');
  
  // Load inventory items
  const itemsResult = await supabase.from('items').select('*');
  
  // Load sales
  const salesResult = await supabase.from('sales').select('*');
  
  // Load business settings
  const settingsResult = await supabase.from('business_settings').select('*').limit(1);
  
  // Process and return the data
  // ...
}
```

#### Saving Data

```typescript
// Save data to the database
async saveData(data) {
  const user = await this.getCurrentUser();
  if (!user) return { error: 'User not authenticated' };

  // Save partners
  if (data.partners) {
    for (const partner of data.partners) {
      if (partner.id) {
        // Update existing partner
        await supabase.from('partners').update(partner).eq('id', partner.id);
      } else {
        // Insert new partner with user_id
        await supabase.from('partners').insert({
          ...partner,
          user_id: user.id
        });
      }
    }
  }
  
  // Similar logic for other data types
  // ...
}
```

## Data Models

### User Profiles

```typescript
interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'manager' | 'cashier' | 'viewer';
  status: 'active' | 'inactive' | 'suspended';
  created_by?: string;
  created_at: string;
  updated_at: string;
  last_login?: string;
}
```

### Partners

```typescript
interface Partner {
  id: string;
  user_id: string; // Creator of the record
  name: string;
  contact_person?: string;
  phone?: string;
  email?: string;
  address?: string;
  partner_type: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}
```

### Investment Transactions

```typescript
interface InvestmentTransaction {
  id: string;
  user_id: string; // Creator of the record
  partner_id?: string;
  amount: number;
  txn_type: 'investment' | 'withdrawal' | 'adjustment';
  txn_date: string;
  description?: string;
  created_at: string;
  updated_at: string;
}
```

### Inventory Items

```typescript
interface Item {
  id: string;
  user_id: string; // Creator of the record
  name: string;
  description?: string;
  sku?: string;
  barcode?: string;
  category?: string;
  cost_price: number;
  selling_price: number;
  quantity: number;
  reorder_level: number;
  tax_rate?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}
```

### Sales

```typescript
interface Sale {
  id: string;
  user_id: string; // Creator of the record
  invoice_number: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  items: SaleItem[];
  subtotal: number;
  discount_amount?: number;
  discount_type?: 'fixed' | 'percentage';
  tax_amount?: number;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  sale_date: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

interface SaleItem {
  id: string;
  name: string;
  quantity: number;
  price: number;
  total: number;
}
```

### Business Settings

```typescript
interface BusinessSettings {
  id: string;
  user_id: string; // Creator of the record
  business_name: string;
  business_address?: string;
  business_phone?: string;
  business_email?: string;
  tax_rate?: number;
  currency_symbol?: string;
  currency_position?: 'before' | 'after';
  date_format?: string;
  time_format?: '12h' | '24h';
  receipt_header?: string;
  receipt_footer?: string;
  print_receipt_automatically?: boolean;
  created_at: string;
  updated_at: string;
}
```

## Security

### Row Level Security (RLS)

The application uses Supabase's Row Level Security to control access to data. The RLS policies are defined in the `supabase-setup.sql` file.

Key security features:

1. **Permission-Based Access**: Users can only access data if they have the appropriate permissions for their role.
2. **Single Store Model**: All users with appropriate permissions can access all data, regardless of who created it.
3. **User ID Tracking**: New records still include the `user_id` field to track who created them, but this is not used for access control.

### Permission Types

```typescript
type PermissionType =
  | 'sales_read' | 'sales_write' | 'sales_delete'
  | 'inventory_read' | 'inventory_write' | 'inventory_delete'
  | 'partners_read' | 'partners_write' | 'partners_delete'
  | 'investments_read' | 'investments_write' | 'investments_delete'
  | 'settings_read' | 'settings_write'
  | 'users_read' | 'users_write' | 'users_delete'
  | 'reports_read' | 'reports_write';
```

### Role-Based Permissions

- **Admin**: Full access to all features
- **Manager**: Full access except user management
- **Cashier**: Can view inventory and partners, and manage sales
- **Viewer**: Read-only access to sales, inventory, partners, investments, and reports