# Admin User Setup Guide

After running the `fresh-supabase-setup.sql` script, you need to create the admin user through Supabase Auth to ensure proper password hashing.

## Method 1: Using Supabase Dashboard (Recommended)

1. Go to your Supabase project dashboard
2. Navigate to **Authentication** > **Users**
3. Click **Add User**
4. Enter the following details:
   - **Email**: `admin@example.com`
   - **Password**: `admin123`
   - **Auto Confirm User**: ✅ (checked)
5. Click **Create User**
6. Copy the generated User ID
7. Go to **Database** > **Table Editor**
8. Open the `user_profiles` table
9. Find the row with `user_id = '00000000-0000-0000-0000-000000000001'`
10. Update the `user_id` field with the actual User ID from step 6

## Method 2: Using Supabase CLI

```bash
# First, make sure you're logged in to Supabase CLI
supabase login

# Link your project
supabase link --project-ref YOUR_PROJECT_REF

# Create the admin user
supabase auth users create admin@example.com --password admin123
```

After creating the user, you'll need to update the `user_profiles` table with the correct `user_id`.

## Method 3: Using the Application (After Initial Setup)

1. Temporarily modify the application to allow user registration
2. Register the admin user through the UI
3. Manually update the user's role to 'admin' in the database
4. Remove the registration functionality

## Verification

After setup, you should be able to log in with:
- **Email**: `admin@example.com`
- **Password**: `admin123`

The user should have full admin access to all modules including user management.

## Security Note

**Important**: Change the default admin password immediately after first login for security purposes.