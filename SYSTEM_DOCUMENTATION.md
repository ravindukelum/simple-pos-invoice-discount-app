# Simple POS Invoice Discount Application - System Documentation

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Technology Stack](#technology-stack)
4. [Database Design](#database-design)
5. [Component Architecture](#component-architecture)
6. [Authentication & Security](#authentication--security)
7. [Data Flow](#data-flow)
8. [API Specifications](#api-specifications)
9. [Functional Requirements](#functional-requirements)
10. [Implementation Guidelines](#implementation-guidelines)
11. [Deployment](#deployment)
12. [Maintenance & Monitoring](#maintenance--monitoring)

## System Overview

### Purpose
The Simple POS Invoice Discount Application is a comprehensive point-of-sale system designed for small to medium businesses. It provides inventory management, sales tracking, partner management, investment tracking, and invoice generation capabilities with advanced discount features.

### Key Features
- **Inventory Management**: Track items, stock levels, and receive low-stock alerts
- **Sales Management**: Create sales transactions with flexible discount options
- **Partner Management**: Manage business partners and investment transactions
- **Invoice Generation**: Generate professional invoices with PDF export
- **Business Settings**: Comprehensive configuration for business information
- **Multi-user Support**: Secure user authentication with data isolation
- **Real-time Notifications**: Stock alerts and transaction confirmations
- **Data Backup & Migration**: Automatic schema migration and backup management

### Target Users
- Small business owners
- Retail store managers
- Service providers
- Freelancers and consultants

## Architecture

### System Architecture Diagram
```
┌─────────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                            │
├─────────────────────────────────────────────────────────────────┤
│  React Frontend (TypeScript)                                   │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │   App.tsx   │ │ Components  │ │   Hooks     │              │
│  │             │ │             │ │             │              │
│  │ - Main UI   │ │ - Modals    │ │ - Inventory │              │
│  │ - Routing   │ │ - Forms     │ │ - Error     │              │
│  │ - State     │ │ - Alerts    │ │ - Handler   │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     SERVICE LAYER                              │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │AuthContext  │ │DatabaseSvc  │ │   Utils     │              │
│  │             │ │             │ │             │              │
│  │ - Login     │ │ - CRUD Ops  │ │ - Migration │              │
│  │ - Register  │ │ - Validation│ │ - Validation│              │
│  │ - Session   │ │ - Backup    │ │ - Formatting│              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                     DATA LAYER                                 │
├─────────────────────────────────────────────────────────────────┤
│  Supabase Backend                                               │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐              │
│  │ PostgreSQL  │ │    Auth     │ │  Real-time  │              │
│  │             │ │             │ │             │              │
│  │ - Tables    │ │ - JWT       │ │ - Subscript │              │
│  │ - RLS       │ │ - Sessions  │ │ - Updates   │              │
│  │ - JSONB     │ │ - Policies  │ │ - Sync      │              │
│  └─────────────┘ └─────────────┘ └─────────────┘              │
└─────────────────────────────────────────────────────────────────┘
```

### Component Interaction Diagram
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│    App.tsx  │◄──►│AuthContext  │◄──►│  Supabase   │
│             │    │             │    │   Auth      │
│ - Main UI   │    │ - User State│    │             │
│ - Tab Nav   │    │ - Login/Out │    │ - JWT       │
│ - State Mgmt│    │ - Session   │    │ - Sessions  │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │
       ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Components  │◄──►│DatabaseSvc  │◄──►│  Supabase   │
│             │    │             │    │  Database   │
│ - Modals    │    │ - CRUD      │    │             │
│ - Forms     │    │ - Validation│    │ - Tables    │
│ - Alerts    │    │ - Migration │    │ - RLS       │
└─────────────┘    └─────────────┘    └─────────────┘
       │
       ▼
┌─────────────┐    ┌─────────────┐
│   Hooks     │◄──►│   Utils     │
│             │    │             │
│ - Inventory │    │ - Validation│
│ - Error     │    │ - Formatting│
│ - Handler   │    │ - Migration │
└─────────────┘    └─────────────┘
```

## Technology Stack

### Frontend
- **Framework**: React 18.2.0 with TypeScript
- **Build Tool**: Vite 7.1.2
- **Styling**: Tailwind CSS 3.4.3
- **Icons**: Lucide React 0.460.0
- **PDF Generation**: jsPDF 3.0.1
- **Canvas Rendering**: html2canvas 1.4.1

### Backend
- **BaaS**: Supabase
- **Database**: PostgreSQL with JSONB support
- **Authentication**: Supabase Auth (JWT-based)
- **Real-time**: Supabase Realtime

### Development Tools
- **Package Manager**: npm
- **TypeScript**: 5.4.2
- **PostCSS**: 8.4.35
- **Autoprefixer**: 10.4.18

### Deployment
- **Hosting**: GitHub Pages
- **CI/CD**: GitHub Actions (via gh-pages)

## Database Design

### Schema Overview
The application uses a hybrid approach with both normalized tables and JSONB storage for flexibility.

### Core Tables

#### 1. complete_db (Main Data Store)
```sql
CREATE TABLE complete_db (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL,
    data JSONB NOT NULL,
    schema_version INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);
```
**Purpose**: Stores complete application state as JSONB for each user
**Features**: 
- One record per user (enforced by unique constraint)
- Organization-based data isolation
- Schema versioning for migrations
- Automatic timestamps

#### 2. user_profiles (User Management)
```sql
CREATE TABLE user_profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    role user_role NOT NULL DEFAULT 'cashier',
    organization_id UUID NOT NULL,
    status user_status NOT NULL DEFAULT 'active',
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```
**Purpose**: Manages user profiles with role-based access control
**Features**:
- Role-based permissions (admin, manager, cashier)
- Organization-based user grouping
- User status tracking
- Last login tracking

#### 3. role_permissions (Permission Management)
```sql
CREATE TABLE role_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role user_role NOT NULL,
    module VARCHAR(50) NOT NULL,
    permission_type permission_type NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```
**Purpose**: Defines granular permissions for each role
**Features**:
- Module-based permission control
- Read/write/delete permission types
- Role-based access matrix

#### 4. user_sessions (Session Tracking)
```sql
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```
**Purpose**: Tracks active user sessions for security
**Features**:
- Session token management
- Session expiration tracking
- Security audit trail

#### 5. partners
```sql
CREATE TABLE partners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

#### 6. items
```sql
CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sku VARCHAR(100) NOT NULL,
    name VARCHAR(255) NOT NULL,
    buy_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    sell_price DECIMAL(10,2) NOT NULL DEFAULT 0,
    qty_on_hand INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, sku)
);
```

#### 7. sales
```sql
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    invoice_number VARCHAR(100) NOT NULL,
    sale_date DATE NOT NULL DEFAULT CURRENT_DATE,
    sku VARCHAR(100) NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10,2),
    customer_name VARCHAR(255),
    customer_address TEXT,
    customer_phone VARCHAR(50),
    customer_email VARCHAR(255),
    status VARCHAR(20) DEFAULT 'Paid',
    payment_method VARCHAR(50),
    payment_reference VARCHAR(255),
    shipping_amount DECIMAL(10,2) DEFAULT 0,
    tax_amount DECIMAL(10,2) DEFAULT 0,
    discount_amount DECIMAL(10,2) DEFAULT 0,
    discount_type discount_type,
    discount_value DECIMAL(10,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Custom Types
```sql
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'cashier');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
CREATE TYPE permission_type AS ENUM ('read', 'write', 'delete');
CREATE TYPE discount_type AS ENUM ('fixed', 'percentage');
```

### Data Types

#### TypeScript Interfaces

##### Core Business Types
```typescript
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

##### Authentication & User Management Types
```typescript
export type UserRole = 'admin' | 'manager' | 'cashier';
export type UserStatus = 'active' | 'inactive' | 'suspended';
export type PermissionType = 'read' | 'write' | 'delete';

export interface UserProfile {
  id: string;
  email: string;
  role: UserRole;
  organization_id: string;
  status: UserStatus;
  last_login?: string;
  created_at: string;
  updated_at: string;
}

export interface RolePermission {
  id: string;
  role: UserRole;
  module: string;
  permission_type: PermissionType;
  created_at: string;
}

export interface UserSession {
  id: string;
  user_id: string;
  session_token: string;
  expires_at: string;
  created_at: string;
}

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  organization_id: string;
  status: UserStatus;
}

export interface ModulePermissions {
  [module: string]: {
    read: boolean;
    write: boolean;
    delete: boolean;
  };
}
```

### Row Level Security (RLS)
All tables implement comprehensive RLS policies with role-based access control:

```sql
-- Enable RLS on all tables
ALTER TABLE complete_db ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- Policies for complete_db (organization-based isolation)
CREATE POLICY "Users can view organization data" ON complete_db
    FOR SELECT USING (
        organization_id = (
            SELECT organization_id FROM user_profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Users can insert organization data" ON complete_db
    FOR INSERT WITH CHECK (
        auth.uid() = user_id AND
        organization_id = (
            SELECT organization_id FROM user_profiles 
            WHERE id = auth.uid()
        )
    );

CREATE POLICY "Users can update organization data" ON complete_db
    FOR UPDATE USING (
        auth.uid() = user_id AND
        organization_id = (
            SELECT organization_id FROM user_profiles 
            WHERE id = auth.uid()
        )
    );

-- Policies for user_profiles (admin and self-access)
CREATE POLICY "Users can view own profile" ON user_profiles
    FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles in organization" ON user_profiles
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.id = auth.uid() 
            AND up.role = 'admin'
            AND up.organization_id = user_profiles.organization_id
        )
    );

CREATE POLICY "Admins can manage users" ON user_profiles
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.id = auth.uid() 
            AND up.role = 'admin'
            AND up.organization_id = user_profiles.organization_id
        )
    );

-- Policies for role_permissions (admin access only)
CREATE POLICY "Admins can view permissions" ON role_permissions
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM user_profiles up
            WHERE up.id = auth.uid() AND up.role = 'admin'
        )
    );
```

## Component Architecture

### Core Components

#### 1. App.tsx
**Purpose**: Main application component and state management
**Responsibilities**:
- Global state management for DB
- Tab navigation
- Modal state management
- Error handling integration
- Real-time inventory alerts

**Key Features**:
- Centralized state with `useState<DB>`
- Tab-based navigation system
- Modal orchestration
- Integration with custom hooks

#### 2. AuthGuard.tsx (Authentication Middleware)
**Purpose**: Role-based authentication and authorization
**Responsibilities**:
- User authentication state management
- Role-based access control
- Route protection
- Session management
- Permission validation

**Key Features**:
- React Context for global auth state
- Supabase Auth integration with role management
- Automatic session restoration
- Module-based permission checking
- Organization-based user isolation

#### 3. CentralizedDatabaseService.ts
**Purpose**: Centralized database operations with role-based filtering
**Responsibilities**:
- CRUD operations with permission checks
- Role-based data filtering
- Organization-based data isolation
- Data validation and schema migration
- User management operations

**Key Features**:
- Type-safe database operations
- Role-based data access control
- Automatic data filtering for cashiers
- User profile management
- Permission-based operation validation

#### 4. UserManagement.tsx
**Purpose**: Admin interface for user management
**Responsibilities**:
- User creation and editing
- Role assignment
- User status management
- Organization user overview

**Key Features**:
- Admin-only access control
- User CRUD operations
- Role-based permission assignment
- User status tracking (active/inactive/suspended)

### UI Components

#### Modal Components
- **AddItemModal**: Item creation and editing
- **AddSaleModal**: Sales transaction creation with advanced features
- **AddPartnerModal**: Partner management
- **AddInvestmentModal**: Investment transaction management
- **StockAdjustmentModal**: Inventory adjustments
- **BusinessSettings**: Comprehensive business configuration

#### Utility Components
- **InventoryAlert**: Real-time stock level notifications
- **Notification**: Toast-style notifications
- **ProtectedRoute**: Authentication-based route protection
- **Modal**: Reusable modal wrapper

### Custom Hooks

#### useInventoryManager
**Purpose**: Inventory operations and stock management
**Features**:
- Stock availability checking
- Low stock detection
- Inventory statistics calculation
- Stock adjustment tracking
- Automated reorder suggestions

#### useErrorHandler
**Purpose**: Centralized error and notification management
**Features**:
- Error state management
- Success/warning/info notifications
- Auto-clearing notifications
- Async operation handling

### Utility Modules

#### migrationManager.ts
**Purpose**: Database schema migration system
**Features**:
- Version-based migrations
- Automatic data transformation
- Backup creation before migration
- Rollback capabilities

#### schemaValidator.ts
**Purpose**: Data validation and integrity
**Features**:
- Type-safe validation
- Schema version checking
- Data structure validation
- Error reporting

#### sessionManager.ts
**Purpose**: Session and authentication management
**Features**:
- Session persistence
- Token refresh handling
- Session validation
- Cleanup on logout

## Authentication & Security

### Role-Based Authentication System
The application implements a comprehensive role-based access control (RBAC) system with three distinct user roles:

#### User Roles
1. **Admin**: Full system access including user management
2. **Manager**: Access to all business modules except user management
3. **Cashier**: Limited access to sales and invoice modules only

### Authentication Flow
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   User      │───►│AuthContext  │───►│  Supabase   │
│             │    │             │    │   Auth      │
│ - Login     │    │ - Validate  │    │             │
│ - Register  │    │ - Store     │    │ - JWT       │
│             │    │ - Session   │    │ - Validate  │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Protected   │◄───│ Session     │◄───│ Database    │
│ Routes      │    │ Manager     │    │ Access      │
│             │    │             │    │             │
│ - Check     │    │ - Persist   │    │ - RLS       │
│ - Redirect  │    │ - Refresh   │    │ - Policies  │
└─────────────┘    └─────────────┘    └─────────────┘
```

### Security Features

#### 1. Row Level Security (RLS)
- All database tables implement RLS with role-based policies
- Organization-based data isolation with role filtering
- Automatic user_id and role filtering
- Prevents data leakage between organizations and unauthorized access

#### 2. JWT Authentication
- Secure token-based authentication with role claims
- Automatic token refresh
- Session persistence
- Secure logout with token invalidation

#### 3. Permission System
- Granular read/write/delete permissions per module
- Role-based access control validation
- Centralized permission management
- Real-time permission checking

#### 4. Data Validation
- Client-side validation with role checks
- Server-side validation via RLS
- Schema validation
- Type safety with TypeScript

#### 5. Environment Security
- Environment variables for sensitive data
- No hardcoded credentials
- Secure API key management

### Permission Matrix
| Module | Admin | Manager | Cashier |
|--------|-------|---------|----------|
| Summary | R/W | R/W | R |
| Partners | R/W | R/W | - |
| Investments | R/W | R/W | - |
| Inventory | R/W | R/W | - |
| Sales | R/W | R/W | R/W |
| Invoices | R/W | R/W | R/W |
| Settings | R/W | R/W | - |
| User Management | R/W | - | - |

## Data Flow

### Application Data Flow
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   User      │───►│    UI       │───►│   State     │
│ Interaction │    │ Component   │    │ Management  │
│             │    │             │    │             │
│ - Click     │    │ - Form      │    │ - useState  │
│ - Input     │    │ - Modal     │    │ - useEffect │
│ - Submit    │    │ - Button    │    │ - Context   │
└─────────────┘    └─────────────┘    └─────────────┘
                          │                   │
                          ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│ Validation  │◄───│ Business    │◄───│ Database    │
│             │    │ Logic       │    │ Service     │
│ - Client    │    │             │    │             │
│ - Schema    │    │ - Rules     │    │ - CRUD      │
│ - Type      │    │ - Calc      │    │ - Sync      │
└─────────────┘    └─────────────┘    └─────────────┘
       │                   │                   │
       ▼                   ▼                   ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Error     │◄───│  Success    │◄───│  Supabase   │
│ Handling    │    │ Response    │    │  Database   │
│             │    │             │    │             │
│ - Display   │    │ - Update UI │    │ - Store     │
│ - Log       │    │ - Notify    │    │ - Persist   │
└─────────────┘    └─────────────┘    └─────────────┘
```

### Sales Transaction Flow
```
┌─────────────┐
│ Add Sale    │
│ Modal       │
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Validate    │
│ Input Data  │
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Check Stock │
│ Availability│
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Calculate   │
│ Totals &    │
│ Discounts   │
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Update      │
│ Inventory   │
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Save to     │
│ Database    │
└─────┬───────┘
      │
      ▼
┌─────────────┐
│ Update UI   │
│ & Notify    │
└─────────────┘
```

## API Specifications

### Supabase Client Configuration
```typescript
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
```

### Database Operations

#### Save Data
```typescript
async saveData(tableName: string, data: any): Promise<boolean> {
  try {
    const { error } = await supabase
      .from(tableName)
      .upsert({
        user_id: this.userId,
        data: data,
        schema_version: CURRENT_SCHEMA_VERSION,
        updated_at: new Date().toISOString()
      });
    
    return !error;
  } catch (error) {
    console.error('Save error:', error);
    return false;
  }
}
```

#### Load Data
```typescript
async loadData(tableName: string): Promise<any | null> {
  try {
    const { data, error } = await supabase
      .from(tableName)
      .select('data, schema_version')
      .eq('user_id', this.userId)
      .single();
    
    if (error || !data) return null;
    
    return MigrationManager.validateAndMigrate(data.data);
  } catch (error) {
    console.error('Load error:', error);
    return null;
  }
}
```

### Authentication API

#### Login
```typescript
const login = async (email: string, password: string): Promise<User> => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  });
  
  if (error) throw error;
  if (!data.user) throw new Error('Login failed');
  
  return data.user;
};
```

#### Register
```typescript
const register = async (email: string, password: string): Promise<User> => {
  const { data, error } = await supabase.auth.signUp({
    email,
    password
  });
  
  if (error) throw error;
  if (!data.user) throw new Error('Registration failed');
  
  return data.user;
};
```

## Functional Requirements

### 1. User Management & Authentication
- **FR-001**: Users must be able to register with email and password
- **FR-002**: Users must be able to login with valid credentials
- **FR-003**: Users must be able to logout securely
- **FR-004**: User sessions must persist across browser sessions
- **FR-005**: Users can only access their organization's data
- **FR-006**: System must support three user roles: Admin, Manager, Cashier
- **FR-007**: Admins can create, edit, and manage user accounts
- **FR-008**: Admins can assign roles and manage permissions
- **FR-009**: Users can only access modules based on their role permissions
- **FR-010**: Cashiers can only access Sales and Invoice modules
- **FR-011**: System must enforce role-based data filtering

### 2. Inventory Management
- **FR-012**: Users can add new items with SKU, name, buy/sell prices
- **FR-013**: Users can edit existing item information
- **FR-014**: Users can adjust stock quantities with reason tracking
- **FR-015**: System displays low stock alerts when items fall below threshold
- **FR-016**: System displays out-of-stock alerts for zero quantity items
- **FR-017**: Users can view inventory statistics and reports

### 3. Sales Management
- **FR-018**: Users can create sales transactions with multiple line items
- **FR-019**: Users can apply percentage or fixed amount discounts
- **FR-020**: Users can add customer information to sales
- **FR-021**: System automatically updates inventory on sale creation
- **FR-022**: Users can specify payment methods and references
- **FR-023**: Users can add shipping and tax amounts
- **FR-024**: System prevents overselling (selling more than available stock)

### 4. Partner & Investment Management
- **FR-025**: Users can add and manage business partners
- **FR-026**: Users can record investment transactions with partners
- **FR-027**: Users can add notes to investment transactions
- **FR-028**: System tracks investment history and totals

### 5. Invoice Generation
- **FR-029**: Users can generate professional invoices from sales
- **FR-030**: Invoices include business information and branding
- **FR-031**: Users can export invoices as PDF files
- **FR-032**: Invoices display itemized details with discounts
- **FR-033**: Invoices include tax calculations and totals

### 6. Business Configuration
- **FR-034**: Users can configure business information and branding
- **FR-035**: Users can set currency and formatting preferences
- **FR-036**: Users can configure tax rates and labels
- **FR-037**: Users can set low stock thresholds
- **FR-038**: Users can customize invoice templates and notes

### 7. Data Management
- **FR-039**: System automatically backs up data before schema changes
- **FR-040**: System migrates data when schema versions change
- **FR-041**: Users can export their complete database
- **FR-042**: Users can import previously exported data
- **FR-043**: System validates data integrity on import/export

### 8. Security & Compliance
- **FR-044**: System must implement Row Level Security (RLS) for all data access
- **FR-045**: All user actions must be logged for audit purposes
- **FR-046**: System must enforce organization-based data isolation
- **FR-047**: Password policies must be enforced for user accounts
- **FR-048**: Session management must include automatic timeout and renewal

## Implementation Guidelines

### Development Setup

#### 1. Environment Configuration
```bash
# Clone repository
git clone <repository-url>
cd simple-pos-invoice-discount-app

# Install dependencies
npm install

# Configure environment
cp supabase-config-template.env .env
# Edit .env with your Supabase credentials

# Start development server
npm run dev
```

#### 2. Supabase Setup
1. Create new Supabase project
2. Run `fresh-supabase-setup.sql` in SQL Editor to create:
   - Database schema with role-based tables
   - Custom types (user_role, user_status, permission_type)
   - Row Level Security policies
   - Default role permissions
   - Admin account initialization
3. Configure environment variables:
   ```bash
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
4. Test authentication and database access
5. Verify admin account creation (admin@example.com / admin123)
6. Test role-based access controls

### Code Standards

#### 1. TypeScript Guidelines
- Use strict TypeScript configuration
- Define interfaces for all data structures
- Use type guards for runtime validation
- Avoid `any` type usage

#### 2. React Best Practices
- Use functional components with hooks
- Implement proper error boundaries
- Use React.memo for performance optimization
- Follow component composition patterns

#### 3. State Management
- Use local state for component-specific data
- Use Context for global state (auth, theme)
- Implement proper state updates with immutability
- Use custom hooks for complex logic

#### 4. Error Handling
- Implement comprehensive error boundaries
- Use try-catch blocks for async operations
- Provide user-friendly error messages
- Log errors for debugging

### Testing Strategy

#### 1. Unit Testing
- Test utility functions
- Test custom hooks
- Test component logic
- Test validation functions

#### 2. Integration Testing
- Test database operations
- Test authentication flow
- Test component interactions
- Test API integrations

#### 3. End-to-End Testing
- Test complete user workflows
- Test cross-browser compatibility
- Test responsive design
- Test performance

### Performance Optimization

#### 1. Frontend Optimization
- Implement code splitting
- Use React.lazy for component loading
- Optimize bundle size
- Implement proper caching strategies

#### 2. Database Optimization
- Use proper indexing
- Implement efficient queries
- Use JSONB for flexible data storage
- Implement connection pooling

#### 3. User Experience
- Implement loading states
- Use optimistic updates
- Provide real-time feedback
- Implement offline capabilities

## Deployment

### Production Deployment

#### 1. Build Process
```bash
# Build for production
npm run build

# Deploy to GitHub Pages
npm run deploy
```

#### 2. Environment Configuration
- Set production environment variables
- Configure Supabase for production
- Set up custom domain (optional)
- Configure SSL certificates

#### 3. Monitoring Setup
- Configure error tracking
- Set up performance monitoring
- Implement usage analytics
- Set up uptime monitoring

### CI/CD Pipeline

#### GitHub Actions Workflow
```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v2
    - name: Setup Node.js
      uses: actions/setup-node@v2
      with:
        node-version: '18'
    - name: Install dependencies
      run: npm install
    - name: Build
      run: npm run build
    - name: Deploy
      run: npm run deploy
```

## Maintenance & Monitoring

### Regular Maintenance Tasks

#### 1. Database Maintenance
- Monitor database performance
- Clean up old backup data
- Optimize query performance
- Update schema as needed

#### 2. Security Updates
- Update dependencies regularly
- Monitor security vulnerabilities
- Review and update RLS policies
- Audit user access patterns

#### 3. Performance Monitoring
- Monitor application performance
- Track user engagement metrics
- Monitor error rates
- Optimize slow operations

### Backup Strategy

#### 1. Automated Backups
- Daily database backups
- Schema version tracking
- User data export capabilities
- Disaster recovery procedures

#### 2. Data Recovery
- Point-in-time recovery
- User-initiated data restoration
- Schema rollback capabilities
- Data integrity verification

### Support & Documentation

#### 1. User Documentation
- User manual and guides
- Video tutorials
- FAQ and troubleshooting
- Feature documentation

#### 2. Developer Documentation
- API documentation
- Code documentation
- Architecture diagrams
- Deployment guides

---

## Conclusion

This comprehensive system documentation provides a complete overview of the Simple POS Invoice Discount Application architecture, implementation, and operational guidelines. The system is designed for scalability, maintainability, and security while providing a rich user experience for small to medium businesses.

For additional information or support, please refer to the individual component documentation or contact the development team.

---

**Document Version**: 1.0  
**Last Updated**: January 2025  
**Maintained By**: Development Team