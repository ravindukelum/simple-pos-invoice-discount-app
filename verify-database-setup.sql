-- =====================================================
-- DATABASE VERIFICATION SCRIPT
-- Simple POS Invoice Discount Application
-- =====================================================
-- Run this script in your Supabase SQL Editor to verify database setup
-- This will help diagnose why the 'settings' table doesn't exist

-- =====================================================
-- 1. CHECK IF TABLES EXIST
-- =====================================================

-- List all tables in the public schema
SELECT 
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'public'
ORDER BY table_name;

-- =====================================================
-- 2. CHECK SPECIFIC TABLES
-- =====================================================

-- Check if our required tables exist
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'complete_db') 
        THEN '✅ complete_db exists'
        ELSE '❌ complete_db missing'
    END as complete_db_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'partners') 
        THEN '✅ partners exists'
        ELSE '❌ partners missing'
    END as partners_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'invest_txns') 
        THEN '✅ invest_txns exists'
        ELSE '❌ invest_txns missing'
    END as invest_txns_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'items') 
        THEN '✅ items exists'
        ELSE '❌ items missing'
    END as items_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'sales') 
        THEN '✅ sales exists'
        ELSE '❌ sales missing'
    END as sales_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'settings') 
        THEN '✅ settings exists'
        ELSE '❌ settings missing'
    END as settings_status;

-- =====================================================
-- 3. CHECK EXTENSIONS
-- =====================================================

-- Check if required extensions are installed
SELECT 
    extname as extension_name,
    extversion as version
FROM pg_extension 
WHERE extname IN ('uuid-ossp', 'pgcrypto')
ORDER BY extname;

-- =====================================================
-- 4. CHECK CUSTOM TYPES
-- =====================================================

-- Check if custom types exist
SELECT 
    typname as type_name,
    typtype as type_type
FROM pg_type 
WHERE typname IN ('discount_type', 'transaction_type')
ORDER BY typname;

-- =====================================================
-- 5. CHECK RLS POLICIES
-- =====================================================

-- Check RLS policies (only if tables exist)
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd as command_type
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- =====================================================
-- 6. CHECK TRIGGERS
-- =====================================================

-- Check if triggers exist
SELECT 
    trigger_name,
    event_object_table as table_name,
    action_timing,
    event_manipulation
FROM information_schema.triggers 
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

-- =====================================================
-- 7. CHECK FUNCTIONS
-- =====================================================

-- Check if custom functions exist
SELECT 
    routine_name as function_name,
    routine_type
FROM information_schema.routines 
WHERE routine_schema = 'public'
    AND routine_name IN (
        'update_updated_at_column',
        'enforce_single_complete_db_per_user',
        'enforce_single_settings_per_user',
        'create_default_settings_for_user'
    )
ORDER BY routine_name;

-- =====================================================
-- 8. CHECK CURRENT DATABASE
-- =====================================================

-- Show current database name
SELECT current_database() as current_database_name;

-- =====================================================
-- 9. CHECK USER PERMISSIONS
-- =====================================================

-- Check current user and permissions
SELECT 
    current_user as current_user_name,
    session_user as session_user_name;

-- =====================================================
-- 10. SUMMARY MESSAGE
-- =====================================================

SELECT '🔍 Database verification completed!' as status;
SELECT 'If tables are missing, re-run the fresh-supabase-setup.sql script' as next_step;
SELECT 'Make sure you are running the script in the correct Supabase project' as important_note;