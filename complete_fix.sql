-- ============================================
-- COMPLETE FIX FOR PROFILE CREATION ISSUE
-- Run this in Supabase SQL Editor
-- ============================================

-- Step 1: Temporarily disable RLS to clean up
ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Step 2: Drop all existing policies
DROP POLICY IF EXISTS "Users can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
DROP POLICY IF EXISTS "Admins can insert any profile" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for users and service" ON profiles;
DROP POLICY IF EXISTS "Enable update for users own profile" ON profiles;
DROP POLICY IF EXISTS "Enable update for admins" ON profiles;
DROP POLICY IF EXISTS "Enable delete for admins" ON profiles;
DROP POLICY IF EXISTS "Clinicians can view own patients" ON patients;
DROP POLICY IF EXISTS "Clinicians can insert own patients" ON patients;
DROP POLICY IF EXISTS "Clinicians can update own patients" ON patients;
DROP POLICY IF EXISTS "Clinicians can delete own patients" ON patients;
DROP POLICY IF EXISTS "Clinicians can view own predictions" ON risk_predictions;
DROP POLICY IF EXISTS "Clinicians can insert own predictions" ON risk_predictions;
DROP POLICY IF EXISTS "Clinicians can delete own predictions" ON risk_predictions;

-- Step 3: Create the trigger function (with SECURITY DEFINER to bypass RLS)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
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
$$;

-- Step 4: Create the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION public.handle_new_user();

-- Step 5: Re-enable RLS with proper policies
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
CREATE POLICY "Anyone can view profiles"
  ON profiles FOR SELECT
  USING (true);  -- No TO clause means it applies to all roles including anon

CREATE POLICY "Users can insert during signup"
  ON profiles FOR INSERT
  WITH CHECK (true);  -- Allow any user to insert (trigger handles this)

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can do everything"
  ON profiles FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Re-create Patients Policies
CREATE POLICY "Users can view own patients"
  ON patients FOR SELECT
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can insert own patients"
  ON patients FOR INSERT
  TO authenticated
  WITH CHECK (clinician_id = auth.uid());

CREATE POLICY "Users can update own patients"
  ON patients FOR UPDATE
  TO authenticated
  USING (clinician_id = auth.uid())
  WITH CHECK (clinician_id = auth.uid());

CREATE POLICY "Users can delete own patients"
  ON patients FOR DELETE
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Re-create Risk Predictions Policies
CREATE POLICY "Users can view own predictions"
  ON risk_predictions FOR SELECT
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

CREATE POLICY "Users can insert own predictions"
  ON risk_predictions FOR INSERT
  TO authenticated
  WITH CHECK (clinician_id = auth.uid());

CREATE POLICY "Users can delete own predictions"
  ON risk_predictions FOR DELETE
  TO authenticated
  USING (
    clinician_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Step 6: Grant permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated;
GRANT ALL ON public.patients TO authenticated;
GRANT ALL ON public.risk_predictions TO authenticated;

-- Step 7: Verify
SELECT 'Migration completed successfully! Try registering a new user now.' as status;
