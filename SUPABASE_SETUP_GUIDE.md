# 🚀 Supabase Project Setup Guide

This guide will help you set up a Supabase project for the Simple POS Invoice Discount Application with proper authentication, database tables, and single-store configuration.

## 📋 Prerequisites

- A Supabase account (sign up at [supabase.com](https://supabase.com))
- Access to your project files
- Basic understanding of SQL (optional)

## 🎯 Step-by-Step Setup

### 1. Create New Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign in
2. Click **"New Project"**
3. Choose your organization
4. Fill in project details:
   - **Name**: `simple-pos-app` (or your preferred name)
   - **Database Password**: Create a strong password (save it!)
   - **Region**: Choose closest to your location
5. Click **"Create new project"**
6. Wait for project initialization (2-3 minutes)

### 2. Get Project Credentials

1. In your Supabase dashboard, go to **Settings > API**
2. Copy the following values:
   - **Project URL** (e.g., `https://abcdefgh.supabase.co`)
   - **anon public key** (long string starting with `eyJ...`)

### 3. Configure Environment Variables

1. Copy `supabase-config-template.env` to `.env`:
   ```bash
   copy supabase-config-template.env .env
   ```

2. Edit `.env` file and replace the placeholder values:
   ```env
   VITE_SUPABASE_URL=https://your-actual-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-actual-anon-key-here
   ```

### 4. Set Up Database Schema

1. In your Supabase dashboard, go to **SQL Editor**
2. Click **"New query"**
3. Copy the entire contents of `supabase-setup.sql`
4. Paste it into the SQL editor
5. Click **"Run"** to execute the script
6. You should see success messages confirming table creation

### 5. Configure Authentication

1. Go to **Authentication > Settings** in your Supabase dashboard
2. Under **Site URL**, add:
   - Development: `http://localhost:5173`
   - Production: Your actual domain (when deployed)
3. Under **Redirect URLs**, add the same URLs
4. Ensure **Email** authentication is enabled
5. Configure email templates if desired (optional)

### 6. Verify Setup

1. Restart your development server:
   ```bash
   npm run dev
   ```

2. Open your application in the browser
3. Try to register a new account
4. Check if you can log in successfully
5. Verify that data operations work (create partners, items, etc.)

## 📊 Database Tables Created

The setup script creates the following tables:

| Table | Purpose |
|-------|----------|
| `complete_db` | JSONB backup storage for data export/import |
| `partners` | Business partners and investors |
| `invest_txns` | Investment transactions |
| `items` | Product inventory with stock management |
| `sales` | Sales transactions with discounts and tax |
| `settings` | Business configuration per user |

## 🔒 Security Features

✅ **Row Level Security (RLS)** enabled on all tables  
✅ **User isolation** - users can only access their own data  
✅ **Proper authentication** with Supabase Auth  
✅ **Data validation** with constraints and triggers  
✅ **Automatic timestamps** with updated_at triggers  

## 🛠️ Troubleshooting

### Authentication Issues

**Problem**: Can't log in or register
- ✅ Check if `.env` file exists and has correct values
- ✅ Verify Site URL in Supabase Auth settings
- ✅ Ensure email authentication is enabled
- ✅ Check browser console for errors

### Database Issues

**Problem**: Data operations fail
- ✅ Verify SQL script ran successfully
- ✅ Check if RLS policies are active
- ✅ Ensure user is authenticated
- ✅ Check Supabase logs for errors

### Environment Issues

**Problem**: App can't connect to Supabase
- ✅ Restart development server after changing `.env`
- ✅ Verify environment variable names (must start with `VITE_`)
- ✅ Check for typos in URLs and keys

## 🔄 Migration from Old Project

If you have data in an old Supabase project:

1. Export data using the app's export feature
2. Set up the new project following this guide
3. Import data using the app's import feature
4. Verify all data transferred correctly

## 📞 Support

If you encounter issues:

1. Check the browser console for error messages
2. Review Supabase logs in your dashboard
3. Verify all setup steps were completed
4. Ensure your Supabase project is active and not paused

## 🎉 Success!

Once setup is complete, you should have:

- ✅ A fresh Supabase project with proper authentication
- ✅ All database tables with RLS security
- ✅ Working login/registration
- ✅ Data isolation between users
- ✅ Full application functionality

Your Simple POS Invoice Discount Application is now ready to use with a secure, scalable backend! 🚀