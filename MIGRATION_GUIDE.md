# Migration Guide

## Single Store Migration

### Overview

This guide explains how to migrate the application to a single store model where all users can access historical data across the store, regardless of which user created the data.

### Changes Made

#### 1. Updated RLS Policies

The Row Level Security (RLS) policies have been modified to allow all users with appropriate permissions to access all data, regardless of who created it. This enables a single-store model where all users can view historical data.

These updated policies are now included in the consolidated `supabase-setup.sql` script.

#### 2. Modified Data Loading Logic

The `CentralizedDatabaseService.ts` file has been updated to remove user_id filters when loading data. This ensures that all users can access all data in the application.

Key changes:
- Removed `.eq('user_id', user.id)` filters from all table queries in the `loadData()` method
- Kept `user_id` field when saving new records to track who created them

### How to Apply These Changes

#### Step 1: Update RLS Policies in Supabase

1. Log in to your Supabase dashboard
2. Navigate to the SQL Editor
3. Copy and paste the contents of `supabase-setup.sql`
4. Run the SQL script

#### Step 2: Update Application Code

1. Update the `CentralizedDatabaseService.ts` file to remove user_id filters when loading data
2. Keep the user_id field when saving new records to track who created them

#### Step 3: Test the Changes

1. Log in with different user accounts
2. Verify that all users can see all data in the application
3. Verify that new records are still associated with the user who created them

## Business Settings Fix

### Issue

After implementing the single-store migration, users were experiencing issues with business settings not saving or loading correctly. The specific error was:

```json
{ 
     "code": "PGRST116", 
     "details": "The result contains 2 rows", 
     "hint": null, 
     "message": "Cannot coerce the result to a single JSON object" 
}
```

### Root Cause

The issue was caused by the removal of the `user_id` filter in the `loadData()` method as part of the single-store migration. When loading business settings, the code was using `.single()` to get a single settings record, but without the `user_id` filter, multiple settings records were being returned (one for each user), causing the PostgreSQL error.

### Solution

The solution involved two main changes to the `CentralizedDatabaseService.ts` file:

1. Changed the business settings query from using `.single()` to using `.limit(1)` to get just one settings record:

```typescript
// Before
const settingsResult = await supabase.from('business_settings').select('*').single();

// After
const settingsResult = await supabase.from('business_settings').select('*').limit(1);
```

2. Updated the code to handle the array result instead of a single object:

```typescript
// Before
if (settingsResult.data) {
  settings = {
    receipt_header: settingsResult.data.receipt_header || '',
    receipt_footer: settingsResult.data.receipt_footer || '',
    print_receipt_automatically: settingsResult.data.print_receipt_automatically || false
  };
}

// After
if (settingsResult.data && settingsResult.data.length > 0) {
  const settingsRecord = settingsResult.data[0];
  settings = {
    receipt_header: settingsRecord.receipt_header || '',
    receipt_footer: settingsRecord.receipt_footer || '',
    print_receipt_automatically: settingsRecord.print_receipt_automatically || false
  };
}
```

### Implementation Notes

- The `.limit(1)` approach ensures we get at most one settings record, regardless of how many exist in the database
- We extract the first record from the array result before accessing its properties
- This approach is more robust and handles the case where multiple settings records exist in the database

### Verification

After implementing these changes, the business settings functionality should work correctly in the single-store model. Users should be able to:

1. Load existing business settings
2. Save changes to business settings
3. See the updated settings immediately after saving