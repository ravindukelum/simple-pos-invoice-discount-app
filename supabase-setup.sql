-- =====================================================
-- SUPABASE PROJECT SETUP SCRIPT (SINGLE STORE)
-- Simple POS Invoice Discount Application
-- =====================================================
-- This script sets up a complete database schema for a single store
-- Run this script in your Supabase SQL Editor after creating a new project
-- Production-ready with proper constraints, security, and performance optimizations

-- =====================================================
-- 1. ENABLE REQUIRED EXTENSIONS
-- =====================================================

-- Enable UUID extension for generating unique IDs
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable pgcrypto for additional cryptographic functions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =====================================================
-- 2. CREATE CUSTOM TYPES
-- =====================================================

-- Create enum for user roles
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'manager', 'cashier', 'viewer');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for permission types
DO $$ BEGIN
    CREATE TYPE permission_type AS ENUM (
        'sales_read', 'sales_write', 'sales_delete',
        'inventory_read', 'inventory_write', 'inventory_delete',
        'partners_read', 'partners_write', 'partners_delete',
        'investments_read', 'investments_write', 'investments_delete',
        'settings_read', 'settings_write',
        'users_read', 'users_write', 'users_delete',
        'reports_read', 'reports_write'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for discount types
DO $$ BEGIN
    CREATE TYPE discount_type AS ENUM ('fixed', 'percentage');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for transaction types
DO $$ BEGIN
    CREATE TYPE transaction_type AS ENUM ('investment', 'withdrawal', 'adjustment');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for currency position
DO $$ BEGIN
    CREATE TYPE currency_position AS ENUM ('before', 'after');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for time format
DO $$ BEGIN
    CREATE TYPE time_format AS ENUM ('12h', '24h');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Create enum for user status
DO $$ BEGIN
    CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- =====================================================
-- 3. CREATE MAIN TABLES
-- =====================================================

-- User profiles table for role-based access (single store)
CREATE TABLE IF NOT EXISTS user_profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    full_name TEXT NOT NULL CHECK (length(trim(full_name)) > 0),
    role user_role NOT NULL DEFAULT 'cashier',
    status user_status NOT NULL DEFAULT 'active',
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_login TIMESTAMP WITH TIME ZONE
);

-- Create unique indexes for user_profiles (avoiding ON CONFLICT issues)
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profiles_email ON user_profiles(email);

-- Role permissions table for RBAC
CREATE TABLE IF NOT EXISTS role_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    role user_role NOT NULL,
    permission permission_type NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(role, permission)
);

-- User sessions table for tracking active sessions
CREATE TABLE IF NOT EXISTS user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    session_token TEXT NOT NULL,
    device_info JSONB,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Partners table for investors and suppliers
CREATE TABLE IF NOT EXISTS partners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    contact_person TEXT,
    phone TEXT,
    email TEXT,
    address TEXT,
    partner_type TEXT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Investment transactions table
CREATE TABLE IF NOT EXISTS invest_txns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    partner_id UUID REFERENCES partners(id),
    amount DECIMAL(12,2) NOT NULL CHECK (amount != 0),
    txn_type transaction_type NOT NULL,
    txn_date TIMESTAMP WITH TIME ZONE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Items table for inventory
CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    name TEXT NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT,
    sku TEXT,
    barcode TEXT,
    category TEXT,
    cost_price DECIMAL(12,2) NOT NULL CHECK (cost_price >= 0),
    selling_price DECIMAL(12,2) NOT NULL CHECK (selling_price >= 0),
    quantity INTEGER NOT NULL DEFAULT 0,
    reorder_level INTEGER NOT NULL DEFAULT 5,
    tax_rate DECIMAL(5,2) DEFAULT 0 CHECK (tax_rate >= 0),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sales table for transactions
CREATE TABLE IF NOT EXISTS sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    invoice_number TEXT NOT NULL,
    customer_name TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    items JSONB NOT NULL,
    subtotal DECIMAL(12,2) NOT NULL CHECK (subtotal >= 0),
    discount_amount DECIMAL(12,2) DEFAULT 0 CHECK (discount_amount >= 0),
    discount_type discount_type DEFAULT 'fixed',
    tax_amount DECIMAL(12,2) DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount DECIMAL(12,2) NOT NULL CHECK (total_amount >= 0),
    payment_method TEXT NOT NULL,
    payment_status TEXT NOT NULL,
    sale_date TIMESTAMP WITH TIME ZONE NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Business settings table
CREATE TABLE IF NOT EXISTS business_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id),
    business_name TEXT NOT NULL,
    business_address TEXT,
    business_phone TEXT,
    business_email TEXT,
    tax_rate DECIMAL(5,2) DEFAULT 0 CHECK (tax_rate >= 0),
    currency_symbol TEXT DEFAULT '$',
    currency_position currency_position DEFAULT 'before',
    date_format TEXT DEFAULT 'MM/DD/YYYY',
    time_format time_format DEFAULT '12h',
    receipt_header TEXT,
    receipt_footer TEXT,
    print_receipt_automatically BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 4. INSERT DEFAULT ROLE PERMISSIONS
-- =====================================================

-- Admin permissions (full access)
INSERT INTO role_permissions (role, permission) VALUES
    ('admin', 'sales_read'),
    ('admin', 'sales_write'),
    ('admin', 'sales_delete'),
    ('admin', 'inventory_read'),
    ('admin', 'inventory_write'),
    ('admin', 'inventory_delete'),
    ('admin', 'partners_read'),
    ('admin', 'partners_write'),
    ('admin', 'partners_delete'),
    ('admin', 'investments_read'),
    ('admin', 'investments_write'),
    ('admin', 'investments_delete'),
    ('admin', 'settings_read'),
    ('admin', 'settings_write'),
    ('admin', 'users_read'),
    ('admin', 'users_write'),
    ('admin', 'users_delete'),
    ('admin', 'reports_read'),
    ('admin', 'reports_write')
ON CONFLICT (role, permission) DO NOTHING;

-- Manager permissions (no user management)
INSERT INTO role_permissions (role, permission) VALUES
    ('manager', 'sales_read'),
    ('manager', 'sales_write'),
    ('manager', 'sales_delete'),
    ('manager', 'inventory_read'),
    ('manager', 'inventory_write'),
    ('manager', 'inventory_delete'),
    ('manager', 'partners_read'),
    ('manager', 'partners_write'),
    ('manager', 'partners_delete'),
    ('manager', 'investments_read'),
    ('manager', 'investments_write'),
    ('manager', 'investments_delete'),
    ('manager', 'settings_read'),
    ('manager', 'settings_write'),
    ('manager', 'reports_read'),
    ('manager', 'reports_write')
ON CONFLICT (role, permission) DO NOTHING;

-- Cashier permissions (limited access)
INSERT INTO role_permissions (role, permission) VALUES
    ('cashier', 'sales_read'),
    ('cashier', 'sales_write'),
    ('cashier', 'inventory_read'),
    ('cashier', 'partners_read')
ON CONFLICT (role, permission) DO NOTHING;

-- Viewer permissions (read-only access)
INSERT INTO role_permissions (role, permission) VALUES
    ('viewer', 'sales_read'),
    ('viewer', 'inventory_read'),
    ('viewer', 'partners_read'),
    ('viewer', 'investments_read'),
    ('viewer', 'reports_read')
ON CONFLICT (role, permission) DO NOTHING;

-- =====================================================
-- 5. CREATE UPDATED_AT TRIGGER FUNCTION
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- =====================================================
-- 6. CREATE UPDATED_AT TRIGGERS
-- =====================================================

-- Drop existing triggers if they exist and create new ones
DROP TRIGGER IF EXISTS update_user_profiles_updated_at ON user_profiles;
CREATE TRIGGER update_user_profiles_updated_at BEFORE UPDATE ON user_profiles FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_partners_updated_at ON partners;
CREATE TRIGGER update_partners_updated_at BEFORE UPDATE ON partners FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_invest_txns_updated_at ON invest_txns;
CREATE TRIGGER update_invest_txns_updated_at BEFORE UPDATE ON invest_txns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_items_updated_at ON items;
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_sales_updated_at ON sales;
CREATE TRIGGER update_sales_updated_at BEFORE UPDATE ON sales FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_business_settings_updated_at ON business_settings;
CREATE TRIGGER update_business_settings_updated_at BEFORE UPDATE ON business_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 7. ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================

ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE invest_txns ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 8. CREATE RLS POLICIES
-- =====================================================

-- Helper function to check user permissions
CREATE OR REPLACE FUNCTION has_permission(required_permission permission_type)
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_profiles up
        JOIN role_permissions rp ON up.role = rp.role
        WHERE up.user_id = auth.uid()
        AND up.status = 'active'
        AND rp.permission = required_permission
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM user_profiles
        WHERE user_id = auth.uid()
        AND role = 'admin'
        AND status = 'active'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- User profiles policies
DROP POLICY IF EXISTS "Users can view their own profile" ON user_profiles;
CREATE POLICY "Users can view their own profile" ON user_profiles
    FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view all profiles if they have permission" ON user_profiles;
CREATE POLICY "Users can view all profiles if they have permission" ON user_profiles
    FOR SELECT USING (has_permission('users_read'));

DROP POLICY IF EXISTS "Allow user profile creation during signup" ON user_profiles;
CREATE POLICY "Allow user profile creation during signup" ON user_profiles
    FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins can update user profiles" ON user_profiles;
CREATE POLICY "Admins can update user profiles" ON user_profiles
    FOR UPDATE USING (is_admin());

DROP POLICY IF EXISTS "Admins can delete user profiles" ON user_profiles;
CREATE POLICY "Admins can delete user profiles" ON user_profiles
    FOR DELETE USING (is_admin());

-- Role permissions policies (read-only for all authenticated users)
DROP POLICY IF EXISTS "Authenticated users can view role permissions" ON role_permissions;
CREATE POLICY "Authenticated users can view role permissions" ON role_permissions
    FOR SELECT USING (auth.role() = 'authenticated');

-- User sessions policies
DROP POLICY IF EXISTS "Users can manage their own sessions" ON user_sessions;
CREATE POLICY "Users can manage their own sessions" ON user_sessions
    FOR ALL USING (auth.uid() = user_id);

-- =====================================================
-- 9. SINGLE STORE RLS POLICIES
-- =====================================================
-- These policies allow all users with appropriate permissions to access all data
-- regardless of who created it, enabling a single-store model where all users
-- can view historical data.

-- Partners policies
DROP POLICY IF EXISTS "Users can view partners if they have permission" ON partners;
CREATE POLICY "Users can view partners if they have permission" ON partners
    FOR SELECT USING (has_permission('partners_read'));

DROP POLICY IF EXISTS "Users can insert partners" ON partners;
CREATE POLICY "Users can insert partners" ON partners
    FOR INSERT WITH CHECK (has_permission('partners_write'));

DROP POLICY IF EXISTS "Users can update partners" ON partners;
CREATE POLICY "Users can update partners" ON partners
    FOR UPDATE USING (has_permission('partners_write'));

DROP POLICY IF EXISTS "Users can delete partners" ON partners;
CREATE POLICY "Users can delete partners" ON partners
    FOR DELETE USING (has_permission('partners_delete'));

-- Investment transactions policies
DROP POLICY IF EXISTS "Users can view investments if they have permission" ON invest_txns;
CREATE POLICY "Users can view investments if they have permission" ON invest_txns
    FOR SELECT USING (has_permission('investments_read'));

DROP POLICY IF EXISTS "Users can insert investments" ON invest_txns;
CREATE POLICY "Users can insert investments" ON invest_txns
    FOR INSERT WITH CHECK (has_permission('investments_write'));

DROP POLICY IF EXISTS "Users can update investments" ON invest_txns;
CREATE POLICY "Users can update investments" ON invest_txns
    FOR UPDATE USING (has_permission('investments_write'));

DROP POLICY IF EXISTS "Users can delete investments" ON invest_txns;
CREATE POLICY "Users can delete investments" ON invest_txns
    FOR DELETE USING (has_permission('investments_delete'));

-- Items policies
DROP POLICY IF EXISTS "Users can view items if they have permission" ON items;
CREATE POLICY "Users can view items if they have permission" ON items
    FOR SELECT USING (has_permission('inventory_read'));

DROP POLICY IF EXISTS "Users can insert items" ON items;
CREATE POLICY "Users can insert items" ON items
    FOR INSERT WITH CHECK (has_permission('inventory_write'));

DROP POLICY IF EXISTS "Users can update items" ON items;
CREATE POLICY "Users can update items" ON items
    FOR UPDATE USING (has_permission('inventory_write'));

DROP POLICY IF EXISTS "Users can delete items" ON items;
CREATE POLICY "Users can delete items" ON items
    FOR DELETE USING (has_permission('inventory_delete'));

-- Sales policies
DROP POLICY IF EXISTS "Users can view sales if they have permission" ON sales;
CREATE POLICY "Users can view sales if they have permission" ON sales
    FOR SELECT USING (has_permission('sales_read'));

DROP POLICY IF EXISTS "Users can insert sales" ON sales;
CREATE POLICY "Users can insert sales" ON sales
    FOR INSERT WITH CHECK (has_permission('sales_write'));

DROP POLICY IF EXISTS "Users can update sales" ON sales;
CREATE POLICY "Users can update sales" ON sales
    FOR UPDATE USING (has_permission('sales_write'));

DROP POLICY IF EXISTS "Users can delete sales" ON sales;
CREATE POLICY "Users can delete sales" ON sales
    FOR DELETE USING (has_permission('sales_delete'));

-- Business settings policies
DROP POLICY IF EXISTS "Users can view settings if they have permission" ON business_settings;
CREATE POLICY "Users can view settings if they have permission" ON business_settings
    FOR SELECT USING (has_permission('settings_read'));

DROP POLICY IF EXISTS "Users can insert settings" ON business_settings;
CREATE POLICY "Users can insert settings" ON business_settings
    FOR INSERT WITH CHECK (has_permission('settings_write'));

DROP POLICY IF EXISTS "Users can update settings" ON business_settings;
CREATE POLICY "Users can update settings" ON business_settings
    FOR UPDATE USING (has_permission('settings_write'));

-- =====================================================
-- 10. VERIFY SETUP
-- =====================================================

SELECT 'Database setup completed successfully! 🚀' as status;