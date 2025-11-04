# Fixing Dashboard White Screen Issue

## Problem
When users login successfully, they are redirected to `/dashboard` but see a white screen. The API call to `/api/profiles` returns an empty array `[]`, meaning the user's profile doesn't exist in the database.

## Root Cause
The profile was not being created properly during user registration due to:
1. Row Level Security (RLS) policies that were too restrictive
2. No automatic profile creation mechanism

## Solution Implemented

### 1. Database Migration
Created `supabase/migrations/20251103000000_fix_profile_creation.sql` which:
- Updates RLS policies to allow users to create their own profiles
- Creates a database trigger that automatically creates profiles when users sign up
- Grants necessary permissions

### 2. Updated Auth Function
Modified `lib/auth.ts` to:
- Pass user metadata (full_name, role) to Supabase during signup
- Verify profile creation after signup
- Create profile manually if trigger fails (fallback mechanism)

### 3. Improved Dashboard Loading
Updated `app/dashboard/page.tsx` to:
- Show proper loading states
- Add console logs for debugging
- Better error handling

## Steps to Fix Your Application

### Step 1: Apply the Database Migration

You need to run the new migration in your Supabase project. You have two options:

#### Option A: Via Supabase Dashboard (Recommended)
1. Go to https://supabase.com/dashboard
2. Select your project (azmipixoailhtdzvewph)
3. Go to "SQL Editor"
4. Copy the contents of `supabase/migrations/20251103000000_fix_profile_creation.sql`
5. Paste and run it

#### Option B: Via Supabase CLI
```bash
# Make sure you have .env.local file with your Supabase credentials
# Then run:
npx supabase db push
```

### Step 2: Fix Existing Users

If you already have users that logged in but don't have profiles, you need to create profiles for them manually:

1. Go to Supabase Dashboard > Authentication > Users
2. Copy the user ID
3. Go to SQL Editor and run:

```sql
-- Replace YOUR_USER_ID, email, name, and role accordingly
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'YOUR_USER_ID',
  'user@example.com',
  'User Full Name',
  'clinician'  -- or 'admin'
)
ON CONFLICT (id) DO NOTHING;
```

### Step 3: Test New User Registration

1. Sign out of your application
2. Register a new user
3. The profile should be created automatically
4. After login, you should see the dashboard properly

### Step 4: Check Environment Variables

Make sure you have a `.env.local` file in your project root with:

```env
NEXT_PUBLIC_SUPABASE_URL=https://azmipixoailhtdzvewph.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF6bWlwaXhvYWlsaHRkenZld3BoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjEyODU0NjcsImV4cCI6MjA3Njg2MTQ2N30.anddaty0moShg08FNCU5pLnUqGbRvZfRukwSw7W5rbY
```

### Step 5: Restart Your Development Server

```bash
# Stop the current server (Ctrl+C)
# Then restart:
npm run dev
```

## Debugging

If you still see issues, check the browser console for error messages:

1. Open Developer Tools (F12)
2. Go to Console tab
3. Look for messages like:
   - "Auth loading..."
   - "Profile loaded: ..."
   - "No profile found, redirecting to login"

You can also check the Network tab to see the actual API responses from Supabase.

## Verification

After applying the fix:

1. ✅ New users should be able to register and see the dashboard immediately
2. ✅ The `/api/profiles` endpoint should return the user's profile data (not an empty array)
3. ✅ No white screen on the dashboard
4. ✅ Proper loading states while data is being fetched

## Additional Notes

- The trigger will work for all future user registrations
- Existing users need their profiles created manually (see Step 2)
- The application now has both automatic (trigger) and manual (fallback) profile creation
- Console logs have been added to help debug auth flow issues
