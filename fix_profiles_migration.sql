-- Run this SQL in your Supabase SQL Editor
-- This will fix the profile creation issue

-- ============================================
-- 1. Update RLS Policies for Profile Creation
-- ============================================

-- Drop ALL existing insert policies first
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can insert any profile" ON profiles;

-- Create a simple policy that allows authenticated users to insert their own profile
-- This is needed for manual profile creation from the application
CREATE POLICY "Enable insert for authenticated users"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Temporarily disable RLS to allow the trigger function to work
-- The trigger will run with elevated permissions
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- ============================================
-- 2. Create Automatic Profile Creation Trigger
-- ============================================

-- Function to handle new user profile creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data->>'role', 'clinician')
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================
-- 3. Grant Permissions & Re-enable RLS with Better Policies
-- ============================================

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated;

-- Re-enable RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Create comprehensive RLS policies
-- 1. SELECT: Anyone authenticated can view all profiles
CREATE POLICY "Enable read access for authenticated users"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

-- 2. INSERT: Users can insert their own profile OR service role (for trigger)
CREATE POLICY "Enable insert for users and service"
  ON profiles FOR INSERT
  WITH CHECK (
    auth.uid() = id 
    OR auth.role() = 'service_role'
  );

-- 3. UPDATE: Users can update their own profile, admins can update any
CREATE POLICY "Enable update for users own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Enable update for admins"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- 4. DELETE: Only admins can delete profiles
CREATE POLICY "Enable delete for admins"
  ON profiles FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- ============================================
-- 4. Fix Existing User Without Profile (OPTIONAL)
-- ============================================
-- If you have an existing user that needs a profile, uncomment and modify this:

/*
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'YOUR_USER_ID_HERE',  -- Replace with actual user ID from auth.users
  'user@example.com',    -- Replace with actual email
  'User Full Name',      -- Replace with actual name
  'clinician'            -- or 'admin'
)
ON CONFLICT (id) DO NOTHING;
*/

-- To find users without profiles, run:
-- SELECT u.id, u.email, u.created_at
-- FROM auth.users u
-- LEFT JOIN profiles p ON u.id = p.id
-- WHERE p.id IS NULL;

SELECT 'Migration completed successfully!' as status;
