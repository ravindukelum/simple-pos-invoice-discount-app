# Database Setup Instructions

## Supabase Database Setup

This application requires a Supabase database to store user data. Follow these steps to set up the database:

### 1. Create a Supabase Project

1. Go to [Supabase](https://supabase.com) and create a new project
2. Note down your project URL and anon key
3. Update your `.env` file with the Supabase credentials:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

### 2. Run Database Setup Script

1. Open your Supabase project dashboard
2. Go to the SQL Editor
3. Copy the contents of `database-setup.sql` and paste it into the SQL Editor
4. Click "Run" to execute the script

### 3. Verify Database Setup

After running the script, you should see the following tables in your database:

- `complete_db` - Stores complete application data as JSON for each user
- `partners` - Individual partner records (optional, for future use)
- `items` - Individual item/product records (optional, for future use)
- `sales` - Individual sales transaction records (optional, for future use)
- `invest_txns` - Individual investment transaction records (optional, for future use)
- `settings` - User application settings (optional, for future use)

### 4. Row Level Security (RLS)

The script automatically enables Row Level Security to ensure users can only access their own data. Each table has policies that:

- Allow users to view, insert, update, and delete only their own records
- Use `auth.uid()` to identify the current user
- Prevent data leakage between users

### 5. Database Features

- **Automatic timestamps**: `created_at` and `updated_at` fields are automatically managed
- **Single complete_db record**: Each user can only have one complete_db record (enforced by trigger)
- **Indexes**: Optimized for performance with user_id indexes
- **JSONB storage**: Flexible data storage using PostgreSQL's JSONB type

### 6. Authentication

Make sure to enable authentication in your Supabase project:

1. Go to Authentication > Settings
2. Enable the authentication providers you want to use (Email, Google, etc.)
3. Configure any additional settings as needed

### Troubleshooting

If you encounter any issues:

1. Check that all SQL commands executed successfully
2. Verify that RLS is enabled on all tables
3. Ensure your environment variables are correctly set
4. Check the Supabase logs for any error messages

### Data Migration

The application includes automatic data migration and validation:

- Schema validation ensures data integrity
- Migration system handles data structure changes
- Automatic backups before migrations
- Rollback capabilities if needed