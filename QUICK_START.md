# 🚀 QUICK START - Fix Your Dashboard NOW!

## The Problem
- ✅ Login works
- ❌ Dashboard shows white screen
- ❌ No user profile in database

## The Solution (5 minutes)

### 1️⃣ Apply Database Fix (REQUIRED)

**Open this link:**  
👉 https://supabase.com/dashboard/project/azmipixoailhtdzvewph/sql/new

**Copy and paste this SQL:**
```sql
-- Fix Profile Creation Issue

-- Update RLS Policies
DROP POLICY IF EXISTS "Admins can insert profiles" ON profiles;

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can insert any profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create Automatic Profile Creation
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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.profiles TO authenticated;

SELECT 'Migration completed successfully!' as status;
```

**Click "Run" or press Ctrl+Enter**

### 2️⃣ Create Profile for Your Existing User

**From your screenshot, your User ID is:**  
`f86a3c4db-ab53-424d-9b43-8ff08db28498`

**In the same SQL Editor, run this:**
```sql
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  'f86a3c4db-ab53-424d-9b43-8ff08db28498',  -- Your user ID
  'YOUR_EMAIL@example.com',                  -- Replace with your email
  'Your Full Name',                           -- Replace with your name
  'clinician'                                 -- or 'admin'
)
ON CONFLICT (id) DO NOTHING;
```

**⚠️ IMPORTANT:** Replace `YOUR_EMAIL@example.com` and `Your Full Name` with your actual details!

### 3️⃣ Restart Your App

In your terminal:
```bash
# Press Ctrl+C to stop the server
# Then:
npm run dev
```

### 4️⃣ Test It

1. Go to http://localhost:3000
2. Login with your credentials
3. You should now see the dashboard! 🎉

---

## ✅ Verify It Worked

Run this to check:
```bash
node check-supabase.js
```

Should show your profile!

---

## 🎯 For Future Users

After Step 1 (the migration), all NEW users who register will automatically get profiles created. You only need to manually create profiles (Step 2) for users who already exist.

---

## 📞 Still Not Working?

1. Check browser console (F12) for errors
2. Check Supabase logs
3. Make sure you replaced the email and name in Step 2
4. Make sure the user ID is correct (check Authentication → Users in Supabase)

---

**That's it! Your dashboard should now work perfectly! 🚀**
