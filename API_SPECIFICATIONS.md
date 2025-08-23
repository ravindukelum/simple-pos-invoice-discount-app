# API Specifications - Simple POS Invoice Discount Application

## Table of Contents
1. [Overview](#overview)
2. [Authentication API](#authentication-api)
3. [Database API](#database-api)
4. [Data Models](#data-models)
5. [Error Handling](#error-handling)
6. [Rate Limiting](#rate-limiting)
7. [Security](#security)
8. [Examples](#examples)

## Overview

The Simple POS Invoice Discount Application uses Supabase as its Backend-as-a-Service (BaaS) provider, which provides:

- **PostgreSQL Database**: For data storage with JSONB support
- **Authentication**: JWT-based user authentication
- **Real-time**: WebSocket connections for live updates
- **Row Level Security**: Database-level security policies
- **RESTful API**: Auto-generated REST endpoints

### Base Configuration

```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Environment Variables

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Authentication API

### Sign Up

**Endpoint**: `POST /auth/v1/signup`

**Description**: Register a new user account

**Request**:
```typescript
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'securePassword123'
});
```

**Response**:
```typescript
{
  data: {
    user: {
      id: 'uuid',
      email: 'user@example.com',
      created_at: '2025-01-01T00:00:00Z',
      // ... other user fields
    },
    session: {
      access_token: 'jwt-token',
      refresh_token: 'refresh-token',
      expires_in: 3600,
      token_type: 'bearer'
    }
  },
  error: null
}
```

### Sign In

**Endpoint**: `POST /auth/v1/token`

**Description**: Authenticate existing user

**Request**:
```typescript
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'securePassword123'
});
```

**Response**: Same as Sign Up response

### Sign Out

**Endpoint**: `POST /auth/v1/logout`

**Description**: Terminate user session

**Request**:
```typescript
const { error } = await supabase.auth.signOut();
```

**Response**:
```typescript
{
  error: null
}
```

### Get Current User

**Description**: Retrieve current authenticated user

**Request**:
```typescript
const { data: { user } } = await supabase.auth.getUser();
```

**Response**:
```typescript
{
  data: {
    user: {
      id: 'uuid',
      email: 'user@example.com',
      // ... user fields
    }
  }
}
```

### Refresh Session

**Description**: Refresh expired JWT token

**Request**:
```typescript
const { data, error } = await supabase.auth.refreshSession();
```

## Database API

### Complete Database Operations

#### Save Complete Database

**Table**: `complete_db`

**Description**: Save entire application state as JSONB

**Request**:
```typescript
const { data, error } = await supabase
  .from('complete_db')
  .upsert({
    user_id: userId,
    data: completeDbObject,
    schema_version: 3,
    updated_at: new Date().toISOString()
  });
```

**Response**:
```typescript
{
  data: [{
    id: 'uuid',
    user_id: 'user-uuid',
    data: { /* complete DB object */ },
    schema_version: 3,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-01T00:00:00Z'
  }],
  error: null
}
```

#### Load Complete Database

**Request**:
```typescript
const { data, error } = await supabase
  .from('complete_db')
  .select('data, schema_version')
  .eq('user_id', userId)
  .single();
```

**Response**:
```typescript
{
  data: {
    data: {
      partners: [],
      investTxns: [],
      items: [],
      sales: [],
      settings: { /* business settings */ }
    },
    schema_version: 3
  },
  error: null
}
```

### Individual Table Operations

#### Partners

**Create Partner**:
```typescript
const { data, error } = await supabase
  .from('partners')
  .insert({
    user_id: userId,
    name: 'Partner Name'
  });
```

**Read Partners**:
```typescript
const { data, error } = await supabase
  .from('partners')
  .select('*')
  .eq('user_id', userId);
```

**Update Partner**:
```typescript
const { data, error } = await supabase
  .from('partners')
  .update({ name: 'Updated Name' })
  .eq('id', partnerId)
  .eq('user_id', userId);
```

**Delete Partner**:
```typescript
const { data, error } = await supabase
  .from('partners')
  .delete()
  .eq('id', partnerId)
  .eq('user_id', userId);
```

#### Items

**Create Item**:
```typescript
const { data, error } = await supabase
  .from('items')
  .insert({
    user_id: userId,
    sku: 'ITEM001',
    name: 'Product Name',
    buy_price: 10.00,
    sell_price: 15.00,
    qty_on_hand: 100
  });
```

**Read Items**:
```typescript
const { data, error } = await supabase
  .from('items')
  .select('*')
  .eq('user_id', userId)
  .order('name');
```

**Update Item Stock**:
```typescript
const { data, error } = await supabase
  .from('items')
  .update({ qty_on_hand: newQuantity })
  .eq('id', itemId)
  .eq('user_id', userId);
```

#### Sales

**Create Sale**:
```typescript
const { data, error } = await supabase
  .from('sales')
  .insert({
    user_id: userId,
    invoice_number: 'INV-001',
    sale_date: '2025-01-01',
    sku: 'ITEM001',
    quantity: 2,
    unit_price: 15.00,
    customer_name: 'John Doe',
    discount_type: 'percentage',
    discount_value: 10.00,
    discount_amount: 3.00
  });
```

**Read Sales**:
```typescript
const { data, error } = await supabase
  .from('sales')
  .select('*')
  .eq('user_id', userId)
  .order('sale_date', { ascending: false });
```

### Real-time Subscriptions

**Subscribe to Changes**:
```typescript
const subscription = supabase
  .channel('complete_db_changes')
  .on(
    'postgres_changes',
    {
      event: '*',
      schema: 'public',
      table: 'complete_db',
      filter: `user_id=eq.${userId}`
    },
    (payload) => {
      console.log('Database changed:', payload);
      // Handle real-time updates
    }
  )
  .subscribe();
```

**Unsubscribe**:
```typescript
supabase.removeChannel(subscription);
```

## Data Models

### Database Schema Types

```typescript
// Database row types
interface CompleteDbRow {
  id: string;
  user_id: string;
  data: DB;
  schema_version: number;
  created_at: string;
  updated_at: string;
}

interface PartnerRow {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
}

interface ItemRow {
  id: string;
  user_id: string;
  sku: string;
  name: string;
  buy_price: number;
  sell_price: number;
  qty_on_hand: number;
  created_at: string;
  updated_at: string;
}

interface SaleRow {
  id: string;
  user_id: string;
  invoice_number: string;
  sale_date: string;
  sku: string;
  quantity: number;
  unit_price?: number;
  customer_name?: string;
  customer_address?: string;
  customer_phone?: string;
  customer_email?: string;
  status?: 'Paid' | 'Unpaid';
  payment_method?: string;
  payment_reference?: string;
  shipping_amount?: number;
  tax_amount?: number;
  discount_amount?: number;
  discount_type?: 'fixed' | 'percentage';
  discount_value?: number;
  created_at: string;
  updated_at: string;
}
```

### Application Data Types

```typescript
// Application domain types
export type Partner = {
  id: string;
  name: string;
};

export type InvestTxn = {
  id: string;
  date: string;
  partnerId: string;
  amount: number;
  note?: string;
};

export type Item = {
  id: string;
  sku: string;
  name: string;
  buy: number;
  sell: number;
  qtyOnHand: number;
};

export type Sale = {
  id: string;
  date: string;
  invoice: string;
  sku: string;
  qty: number;
  unitPrice?: number;
  customer?: string;
  customerAddress?: string;
  customerPhone?: string;
  customerEmail?: string;
  status?: "Paid" | "Unpaid";
  paymentMethod?: "Cash" | "Card" | "Bank Transfer" | "Digital Wallet" | "Check" | "Other";
  paymentReference?: string;
  shippingAmount?: number;
  taxAmount?: number;
  discountAmount?: number;
  discountType?: "fixed" | "percentage";
  discountValue?: number;
};

export type BusinessSettings = {
  currency: string;
  businessName?: string;
  businessAddress?: string;
  phone?: string;
  email?: string;
  website?: string;
  logoUrl?: string;
  invoiceNotes?: string;
  taxRate?: number;
  taxLabel?: string;
  taxNumber?: string;
  currencySymbol?: string;
  currencyPosition?: 'before' | 'after';
  decimalPlaces?: number;
  thousandsSeparator?: string;
  decimalSeparator?: string;
  dateFormat?: string;
  timeFormat?: '12h' | '24h';
  lowStockThreshold?: number;
  defaultPaymentTerms?: string;
  footerText?: string;
  defaultShippingRate?: number;
  freeShippingThreshold?: number;
  shippingLabel?: string;
  returnPolicy?: string;
  signatureText?: string;
  bankDetails?: string;
  upiId?: string;
};

export type DB = {
  partners: Partner[];
  investTxns: InvestTxn[];
  items: Item[];
  sales: Sale[];
  settings: BusinessSettings;
};
```

## Error Handling

### Error Response Format

```typescript
interface SupabaseError {
  message: string;
  details?: string;
  hint?: string;
  code?: string;
}
```

### Common Error Codes

| Code | Description | Solution |
|------|-------------|----------|
| `23505` | Unique constraint violation | Check for duplicate data |
| `23503` | Foreign key constraint violation | Ensure referenced records exist |
| `42501` | Insufficient privilege | Check RLS policies |
| `22P02` | Invalid input syntax | Validate data types |
| `23514` | Check constraint violation | Validate business rules |

### Error Handling Pattern

```typescript
const handleDatabaseOperation = async () => {
  try {
    const { data, error } = await supabase
      .from('table_name')
      .insert(payload);
    
    if (error) {
      console.error('Database error:', error);
      throw new Error(`Database operation failed: ${error.message}`);
    }
    
    return data;
  } catch (error) {
    console.error('Operation failed:', error);
    // Handle error appropriately
    throw error;
  }
};
```

## Rate Limiting

Supabase implements rate limiting on API requests:

- **Authentication**: 30 requests per hour per IP
- **Database Operations**: 100 requests per second per project
- **Real-time**: 200 concurrent connections per project

### Rate Limit Headers

```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1640995200
```

## Security

### Row Level Security Policies

```sql
-- Complete DB table policies
CREATE POLICY "Users can view own complete_db" ON complete_db
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own complete_db" ON complete_db
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own complete_db" ON complete_db
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own complete_db" ON complete_db
    FOR DELETE USING (auth.uid() = user_id);
```

### JWT Token Structure

```json
{
  "aud": "authenticated",
  "exp": 1640995200,
  "sub": "user-uuid",
  "email": "user@example.com",
  "role": "authenticated",
  "aal": "aal1",
  "amr": [{"method": "password", "timestamp": 1640991600}],
  "session_id": "session-uuid"
}
```

### Security Best Practices

1. **Always use RLS**: Enable Row Level Security on all tables
2. **Validate on client**: Implement client-side validation
3. **Sanitize inputs**: Prevent SQL injection
4. **Use HTTPS**: Ensure encrypted communication
5. **Rotate keys**: Regularly update API keys
6. **Monitor access**: Track unusual access patterns

## Examples

### Complete CRUD Example

```typescript
class DatabaseService {
  private userId: string;
  
  constructor(userId: string) {
    this.userId = userId;
  }
  
  // Save complete database
  async saveData(data: DB): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('complete_db')
        .upsert({
          user_id: this.userId,
          data: data,
          schema_version: 3,
          updated_at: new Date().toISOString()
        });
      
      return !error;
    } catch (error) {
      console.error('Save error:', error);
      return false;
    }
  }
  
  // Load complete database
  async loadData(): Promise<DB | null> {
    try {
      const { data, error } = await supabase
        .from('complete_db')
        .select('data, schema_version')
        .eq('user_id', this.userId)
        .single();
      
      if (error || !data) return null;
      
      // Apply migrations if needed
      return MigrationManager.validateAndMigrate(data.data);
    } catch (error) {
      console.error('Load error:', error);
      return null;
    }
  }
  
  // Create item
  async createItem(item: Omit<Item, 'id'>): Promise<Item | null> {
    try {
      const { data, error } = await supabase
        .from('items')
        .insert({
          user_id: this.userId,
          sku: item.sku,
          name: item.name,
          buy_price: item.buy,
          sell_price: item.sell,
          qty_on_hand: item.qtyOnHand
        })
        .select()
        .single();
      
      if (error) throw error;
      
      return {
        id: data.id,
        sku: data.sku,
        name: data.name,
        buy: data.buy_price,
        sell: data.sell_price,
        qtyOnHand: data.qty_on_hand
      };
    } catch (error) {
      console.error('Create item error:', error);
      return null;
    }
  }
  
  // Update item stock
  async updateItemStock(itemId: string, newQuantity: number): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('items')
        .update({ 
          qty_on_hand: newQuantity,
          updated_at: new Date().toISOString()
        })
        .eq('id', itemId)
        .eq('user_id', this.userId);
      
      return !error;
    } catch (error) {
      console.error('Update stock error:', error);
      return false;
    }
  }
}
```

### Real-time Updates Example

```typescript
class RealtimeManager {
  private subscription: any;
  
  subscribeToChanges(userId: string, onUpdate: (data: any) => void) {
    this.subscription = supabase
      .channel('database_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'complete_db',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          console.log('Real-time update:', payload);
          onUpdate(payload.new?.data);
        }
      )
      .subscribe();
  }
  
  unsubscribe() {
    if (this.subscription) {
      supabase.removeChannel(this.subscription);
    }
  }
}
```

### Authentication Flow Example

```typescript
class AuthManager {
  async login(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });
    
    if (error) throw error;
    if (!data.user) throw new Error('Login failed');
    
    return data.user;
  }
  
  async register(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signUp({
      email,
      password
    });
    
    if (error) throw error;
    if (!data.user) throw new Error('Registration failed');
    
    return data.user;
  }
  
  async logout(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
  
  async getCurrentUser(): Promise<User | null> {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  }
  
  onAuthStateChange(callback: (user: User | null) => void) {
    return supabase.auth.onAuthStateChange((event, session) => {
      callback(session?.user || null);
    });
  }
}
```

---

**Document Version**: 1.0  
**Last Updated**: January 2025  
**Maintained By**: Development Team

For more information about Supabase APIs, visit the [official documentation](https://supabase.com/docs).