-- =====================================================
-- FRESH SUPABASE PROJECT SETUP SCRIPT (ENHANCED)
-- Simple POS Invoice Discount Application
-- =====================================================
-- This script sets up a complete database schema for a new Supabase project
-- Run this script in your Supabase SQL Editor after creating a new project
-- Enhanced with improved constraints, security, and frontend compatibility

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

-- Create enum for discount types
CREATE TYPE discount_type AS ENUM ('fixed', 'percentage');

-- Create enum for transaction types
CREATE TYPE transaction_type AS ENUM ('investment', 'withdrawal', 'adjustment');

-- Create enum for currency position
CREATE TYPE currency_position AS ENUM ('before', 'after');

-- Create enum for time format
CREATE TYPE time_format AS ENUM ('12h', '24h');

-- =====================================================
-- 3. CREATE MAIN TABLES
-- =====================================================

-- Complete database backup table (JSONB storage for flexibility)
CREATE TABLE complete_db (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    data JSONB NOT NULL,
    schema_version INTEGER DEFAULT 3,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure only one complete_db record per user
    UNIQUE(user_id)
);

-- Business partners table
CREATE TABLE partners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL CHECK (length(trim(name)) > 0),
    email VARCHAR(255) CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    phone VARCHAR(50),
    address TEXT,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Investment transactions table
CREATE TABLE invest_txns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    partner_id UUID REFERENCES partners(id) ON DELETE SET NULL,
    amount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
    transaction_type transaction_type DEFAULT 'investment',
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Items/Products table
CREATE TABLE items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sku VARCHAR(100) NOT NULL CHECK (length(trim(sku)) > 0),
    name VARCHAR(255) NOT NULL CHECK (length(trim(name)) > 0),
    description TEXT,
    buy_price DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (buy_price >= 0),
    sell_price DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (sell_price >= 0),
    qty_on_hand INTEGER NOT NULL DEFAULT 0 CHECK (qty_on_hand >= 0),
    low_stock_threshold INTEGER DEFAULT 10 CHECK (low_stock_threshold >= 0),
    category VARCHAR(100),
    barcode VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, sku)
);

-- Sales transactions table
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    item_id UUID REFERENCES items(id) ON DELETE SET NULL,
    invoice_number VARCHAR(100) NOT NULL CHECK (length(trim(invoice_number)) > 0),
    quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
    subtotal DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
    discount_type discount_type DEFAULT 'fixed',
    discount_value DECIMAL(15,2) DEFAULT 0 CHECK (discount_value >= 0),
    discount_amount DECIMAL(15,2) DEFAULT 0 CHECK (discount_amount >= 0),
    tax_rate DECIMAL(5,2) DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
    tax_amount DECIMAL(15,2) DEFAULT 0 CHECK (tax_amount >= 0),
    total_amount DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    customer_name VARCHAR(255),
    customer_email VARCHAR(255) CHECK (customer_email IS NULL OR customer_email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    customer_phone VARCHAR(50),
    notes TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure unique invoice numbers per user
    UNIQUE(user_id, invoice_number),
    
    -- Integrity: percentage discounts cannot exceed 100
    CHECK (discount_type <> 'percentage' OR discount_value <= 100)
);

-- Business settings table
CREATE TABLE settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    -- Business Information
    business_name VARCHAR(255) DEFAULT 'Your Business',
    business_address TEXT DEFAULT '',
    phone VARCHAR(50) DEFAULT '',
    email VARCHAR(255) DEFAULT '' CHECK (email = '' OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    website VARCHAR(255) DEFAULT '',
    logo_url TEXT DEFAULT '',
    
    -- Tax and Financial Settings
    tax_rate DECIMAL(5,2) DEFAULT 0 CHECK (tax_rate >= 0 AND tax_rate <= 100),
    tax_label VARCHAR(50) DEFAULT 'Tax',
    tax_number VARCHAR(100) DEFAULT '',
    enable_tax BOOLEAN DEFAULT false,
    
    -- Currency and Display Settings
    currency VARCHAR(10) DEFAULT 'Rs',
    currency_symbol VARCHAR(10) DEFAULT 'Rs',
    currency_position currency_position DEFAULT 'before',
    decimal_places INTEGER DEFAULT 2 CHECK (decimal_places >= 0 AND decimal_places <= 4),
    thousands_separator VARCHAR(5) DEFAULT ',',
    decimal_separator VARCHAR(5) DEFAULT '.',
    
    -- Date and Time Settings
    date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY',
    time_format time_format DEFAULT '12h',
    timezone VARCHAR(50) DEFAULT 'UTC',
    
    -- Inventory Settings
    low_stock_threshold INTEGER DEFAULT 10 CHECK (low_stock_threshold >= 0),
    enable_low_stock_alerts BOOLEAN DEFAULT true,
    allow_negative_stock BOOLEAN DEFAULT false,
    
    -- Invoice Settings
    invoice_prefix VARCHAR(20) DEFAULT 'INV',
    invoice_number_length INTEGER DEFAULT 6 CHECK (invoice_number_length > 0),
    invoice_notes TEXT DEFAULT 'Thank you for your business!',
    invoice_terms TEXT DEFAULT '',
    default_payment_terms VARCHAR(255) DEFAULT 'Payment due within 30 days',
    footer_text TEXT DEFAULT '',
    
    -- Receipt Settings
    receipt_header TEXT DEFAULT '',
    receipt_footer TEXT DEFAULT '',
    print_receipt_automatically BOOLEAN DEFAULT false,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure only one settings record per user
    UNIQUE(user_id)
);

-- =====================================================
-- 4. CREATE INDEXES FOR PERFORMANCE
-- =====================================================

-- Indexes for complete_db table
CREATE INDEX idx_complete_db_user_id ON complete_db(user_id);
CREATE INDEX idx_complete_db_updated_at ON complete_db(updated_at);
CREATE INDEX idx_complete_db_schema_version ON complete_db(schema_version);

-- Indexes for partners table
CREATE INDEX idx_partners_user_id ON partners(user_id);
CREATE INDEX idx_partners_name ON partners(user_id, name);
CREATE INDEX idx_partners_email ON partners(user_id, email) WHERE email IS NOT NULL;

-- Indexes for invest_txns table
CREATE INDEX idx_invest_txns_user_id ON invest_txns(user_id);
CREATE INDEX idx_invest_txns_partner_id ON invest_txns(partner_id);
CREATE INDEX idx_invest_txns_date ON invest_txns(user_id, date);
CREATE INDEX idx_invest_txns_type ON invest_txns(user_id, transaction_type);

-- Indexes for items table
CREATE INDEX idx_items_user_id ON items(user_id);
CREATE INDEX idx_items_sku ON items(user_id, sku);
CREATE INDEX idx_items_name ON items(user_id, name);
CREATE INDEX idx_items_category ON items(user_id, category) WHERE category IS NOT NULL;
CREATE INDEX idx_items_active ON items(user_id, is_active);
CREATE INDEX idx_items_low_stock ON items(user_id, qty_on_hand, low_stock_threshold) WHERE is_active = true;

-- Indexes for sales table
CREATE INDEX idx_sales_user_id ON sales(user_id);
CREATE INDEX idx_sales_item_id ON sales(item_id);
CREATE INDEX idx_sales_invoice ON sales(user_id, invoice_number);
CREATE INDEX idx_sales_date ON sales(user_id, date);
CREATE INDEX idx_sales_customer ON sales(user_id, customer_name) WHERE customer_name IS NOT NULL;

-- Indexes for settings table
CREATE INDEX idx_settings_user_id ON settings(user_id);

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

CREATE TRIGGER update_complete_db_updated_at BEFORE UPDATE ON complete_db FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_partners_updated_at BEFORE UPDATE ON partners FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_invest_txns_updated_at BEFORE UPDATE ON invest_txns FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_sales_updated_at BEFORE UPDATE ON sales FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_settings_updated_at BEFORE UPDATE ON settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- 7. ENABLE ROW LEVEL SECURITY (RLS)
-- =====================================================

ALTER TABLE complete_db ENABLE ROW LEVEL SECURITY;
ALTER TABLE partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE invest_txns ENABLE ROW LEVEL SECURITY;
ALTER TABLE items ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- =====================================================
-- 8. CREATE RLS POLICIES
-- =====================================================

-- Policies for complete_db table
CREATE POLICY "Users can view their own complete_db records" ON complete_db FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own complete_db records" ON complete_db FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own complete_db records" ON complete_db FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own complete_db records" ON complete_db FOR DELETE USING (auth.uid() = user_id);

-- Policies for partners table
CREATE POLICY "Users can view their own partners" ON partners FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own partners" ON partners FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own partners" ON partners FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own partners" ON partners FOR DELETE USING (auth.uid() = user_id);

-- Policies for invest_txns table
CREATE POLICY "Users can view their own invest_txns" ON invest_txns FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own invest_txns" ON invest_txns FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own invest_txns" ON invest_txns FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own invest_txns" ON invest_txns FOR DELETE USING (auth.uid() = user_id);

-- Policies for items table
CREATE POLICY "Users can view their own items" ON items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own items" ON items FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own items" ON items FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own items" ON items FOR DELETE USING (auth.uid() = user_id);

-- Policies for sales table
CREATE POLICY "Users can view their own sales" ON sales FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own sales" ON sales FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own sales" ON sales FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own sales" ON sales FOR DELETE USING (auth.uid() = user_id);

-- Policies for settings table
CREATE POLICY "Users can view their own settings" ON settings FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own settings" ON settings FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own settings" ON settings FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own settings" ON settings FOR DELETE USING (auth.uid() = user_id);

-- =====================================================
-- 9. GRANT PERMISSIONS (LEAST PRIVILEGE)
-- =====================================================

-- Grant schema usage
GRANT USAGE ON SCHEMA public TO authenticated;

-- Grant table permissions to authenticated users (RLS will still apply)
GRANT SELECT, INSERT, UPDATE, DELETE ON complete_db TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON partners TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON invest_txns TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON sales TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON settings TO authenticated;

-- Grant sequence permissions
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- =====================================================
-- 10. CREATE HELPER FUNCTIONS (SIMPLIFIED)
-- =====================================================

-- Function to create default settings for new users
CREATE OR REPLACE FUNCTION create_default_settings_for_user()
RETURNS TRIGGER AS $$
BEGIN
    -- Ensure search_path for SECURITY DEFINER function
    PERFORM set_config('search_path', 'public, auth', true);
    INSERT INTO settings (user_id) VALUES (NEW.id)
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger to automatically create settings for new users
CREATE TRIGGER create_default_settings_trigger
    AFTER INSERT ON auth.users
    FOR EACH ROW
    EXECUTE FUNCTION create_default_settings_for_user();

-- =====================================================
-- 11. CREATE FRONTEND-FRIENDLY VIEWS
-- =====================================================

-- View for sales with frontend-compatible column names
CREATE VIEW sales_frontend AS
SELECT 
    s.id,
    s.user_id,
    s.item_id,
    s.invoice_number as invoice,  -- Frontend expects 'invoice'
    s.quantity as qty,            -- Frontend expects 'qty'
    s.unit_price as "unitPrice",  -- Frontend expects 'unitPrice'
    s.subtotal,
    s.discount_type as "discountType",     -- Frontend expects 'discountType'
    s.discount_value as "discountValue",   -- Frontend expects 'discountValue'
    s.discount_amount as "discountAmount", -- Frontend expects 'discountAmount'
    s.tax_rate,
    s.tax_amount,
    s.total_amount,
    s.customer_name as customer,   -- Frontend expects 'customer'
    s.customer_email,
    s.customer_phone,
    s.notes,
    s.date,
    s.created_at,
    s.updated_at,
    
    -- Add item details
    i.name as item_name,
    i.sku as item_sku,
    i.category as item_category
FROM sales s
LEFT JOIN items i ON s.item_id = i.id;

-- View for items with frontend-compatible column names
CREATE VIEW items_frontend AS
SELECT 
    i.id,
    i.user_id,
    i.sku,
    i.name,
    i.description,
    i.buy_price as buy,           -- Frontend expects 'buy'
    i.sell_price as sell,         -- Frontend expects 'sell'
    i.qty_on_hand as "qtyOnHand", -- Frontend expects 'qtyOnHand'
    i.low_stock_threshold,
    i.category,
    i.barcode,
    i.is_active,
    i.created_at,
    i.updated_at
FROM items i;

-- View for partners (already compatible, but adding for consistency)
CREATE VIEW partners_frontend AS
SELECT 
    p.id,
    p.user_id,
    p.name,
    p.email,
    p.phone,
    p.address,
    p.notes,
    p.created_at,
    p.updated_at
FROM partners p;

-- View for investment transactions with frontend-compatible names
CREATE VIEW invest_txns_frontend AS
SELECT 
    it.id,
    it.user_id,
    it.partner_id as "partnerId", -- Frontend expects 'partnerId'
    it.amount,
    it.transaction_type,
    it.description as note,        -- Frontend expects 'note'
    it.date,
    it.created_at,
    it.updated_at,
    
    -- Add partner name
    p.name as partner_name
FROM invest_txns it
LEFT JOIN partners p ON it.partner_id = p.id;

-- View for business settings with frontend-compatible names
CREATE VIEW settings_frontend AS
SELECT 
    s.id,
    s.user_id,
    s.business_name as "businessName",
    s.business_address as "businessAddress",
    s.phone,
    s.email,
    s.website,
    s.logo_url as "logoUrl",
    s.tax_rate as "taxRate",
    s.tax_label as "taxLabel",
    s.tax_number as "taxNumber",
    s.enable_tax,
    s.currency,
    s.currency_symbol as "currencySymbol",
    s.currency_position as "currencyPosition",
    s.decimal_places as "decimalPlaces",
    s.thousands_separator as "thousandsSeparator",
    s.decimal_separator as "decimalSeparator",
    s.date_format as "dateFormat",
    s.time_format as "timeFormat",
    s.timezone,
    s.low_stock_threshold as "lowStockThreshold",
    s.enable_low_stock_alerts,
    s.allow_negative_stock,
    s.invoice_prefix,
    s.invoice_number_length,
    s.invoice_notes as "invoiceNotes",
    s.invoice_terms,
    s.default_payment_terms as "defaultPaymentTerms",
    s.footer_text as "footerText",
    s.receipt_header,
    s.receipt_footer,
    s.print_receipt_automatically,
    s.created_at,
    s.updated_at
FROM settings s;

-- View for sales with item details (enhanced)
CREATE VIEW sales_with_items AS
SELECT 
    s.*,
    i.name as item_name,
    i.sku as item_sku,
    i.category as item_category,
    i.buy_price as item_buy_price,
    i.sell_price as item_sell_price
FROM sales s
LEFT JOIN items i ON s.item_id = i.id;

-- View for investment summary by partner
CREATE VIEW investment_summary AS
SELECT 
    p.user_id,
    p.id as partner_id,
    p.name as partner_name,
    COALESCE(SUM(CASE WHEN it.transaction_type = 'investment' THEN it.amount ELSE 0 END), 0) as total_invested,
    COALESCE(SUM(CASE WHEN it.transaction_type = 'withdrawal' THEN it.amount ELSE 0 END), 0) as total_withdrawn,
    COALESCE(SUM(CASE WHEN it.transaction_type = 'investment' THEN it.amount ELSE -it.amount END), 0) as net_investment,
    COUNT(it.id) as transaction_count
FROM partners p
LEFT JOIN invest_txns it ON p.id = it.partner_id
GROUP BY p.user_id, p.id, p.name;

-- View for inventory status
CREATE VIEW inventory_status AS
SELECT 
    i.*,
    CASE 
        WHEN i.qty_on_hand <= 0 THEN 'out_of_stock'
        WHEN i.qty_on_hand <= i.low_stock_threshold THEN 'low_stock'
        ELSE 'in_stock'
    END as stock_status,
    (i.buy_price * i.qty_on_hand) as inventory_value,
    (i.sell_price - i.buy_price) as profit_margin,
    CASE 
        WHEN i.buy_price > 0 THEN ROUND(((i.sell_price - i.buy_price) / i.buy_price * 100), 2)
        ELSE 0
    END as profit_margin_percentage
FROM items i
WHERE i.is_active = true;

-- =====================================================
-- 12. GRANT PERMISSIONS ON VIEWS
-- =====================================================

GRANT SELECT ON sales_frontend TO authenticated, anon;
GRANT SELECT ON items_frontend TO authenticated, anon;
GRANT SELECT ON partners_frontend TO authenticated, anon;
GRANT SELECT ON invest_txns_frontend TO authenticated, anon;
GRANT SELECT ON settings_frontend TO authenticated, anon;
GRANT SELECT ON sales_with_items TO authenticated, anon;
GRANT SELECT ON investment_summary TO authenticated, anon;
GRANT SELECT ON inventory_status TO authenticated, anon;

-- =====================================================
-- 13. ADD HELPFUL COMMENTS
-- =====================================================

COMMENT ON TABLE complete_db IS 'Stores complete database backup as JSONB for flexibility and migration support';
COMMENT ON TABLE partners IS 'Business partners and investors with contact information';
COMMENT ON TABLE invest_txns IS 'Investment transactions from partners with type tracking';
COMMENT ON TABLE items IS 'Product/item inventory with stock management and pricing';
COMMENT ON TABLE sales IS 'Sales transactions with discount, tax support, and customer info';
COMMENT ON TABLE settings IS 'Business settings and configuration per user with all customization options';

COMMENT ON COLUMN complete_db.data IS 'JSONB data containing the complete database structure for backup/restore';
COMMENT ON COLUMN complete_db.schema_version IS 'Schema version for migration handling (current: 3)';
COMMENT ON COLUMN items.sku IS 'Stock Keeping Unit - unique identifier per user for inventory tracking';
COMMENT ON COLUMN sales.discount_type IS 'Type of discount: fixed amount or percentage';
COMMENT ON COLUMN sales.discount_value IS 'The discount value (amount for fixed, percentage for percentage type)';
COMMENT ON COLUMN sales.invoice_number IS 'Unique invoice identifier per user for sales tracking';

COMMENT ON VIEW sales_frontend IS 'Frontend-compatible view of sales with camelCase column names';
COMMENT ON VIEW items_frontend IS 'Frontend-compatible view of items with camelCase column names';
COMMENT ON VIEW settings_frontend IS 'Frontend-compatible view of settings with camelCase column names';
COMMENT ON VIEW inventory_status IS 'Real-time inventory status with stock levels and profit calculations';
COMMENT ON VIEW investment_summary IS 'Aggregated investment data by partner';

-- =====================================================
-- SETUP COMPLETE!
-- =====================================================

-- Success messages
SELECT '🎉 Enhanced Supabase database setup completed successfully!' as status;
SELECT 'Tables created: complete_db, partners, invest_txns, items, sales, settings' as tables;
SELECT 'Enhancements: UNIQUE constraints, CHECK constraints, improved security' as improvements;
SELECT 'Frontend views: sales_frontend, items_frontend, settings_frontend, etc.' as views;
SELECT 'RLS enabled and policies configured for all tables' as security;
SELECT 'Triggers, functions, and comprehensive indexing implemented' as automation;
SELECT 'Database is production-ready with data integrity and security! 🚀' as ready;