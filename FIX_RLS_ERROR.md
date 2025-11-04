# 🔥 FIX RLS ERROR - URGENT

## Error You're Getting
```
Profile creation failed: new row violates row-level security policy for table "profiles"
```

## Why This Happens
The Row Level Security (RLS) policies are blocking profile creation during signup.

## 🚀 SOLUTION - Do This NOW

### Step 1: Open Supabase SQL Editor
👉 https://supabase.com/dashboard/project/azmipixoailhtdzvewph/sql/new

### Step 2: Copy & Paste This SQL
Copy the **ENTIRE contents** of the file: `complete_fix.sql`

Or use this direct link to the file and copy everything:
📁 `e:\Vitality AI Healthcare Dashboard\complete_fix.sql`

### Step 3: Click "Run" (or press Ctrl+Enter)

You should see: ✅ `Migration completed successfully! Try registering a new user now.`

### Step 4: Restart Your Application
```bash
# Press Ctrl+C in your terminal to stop the server
# Then restart:
npm run dev
```

### Step 5: Test Registration
1. Go to http://localhost:3000/auth/register
2. Fill in the form
3. Click Register
4. Should work without errors now! 🎉

## What the Fix Does

✅ Cleans up all conflicting RLS policies  
✅ Creates a database trigger that auto-creates profiles  
✅ Sets up proper RLS policies that allow profile creation  
✅ Fixes all table permissions  

## Still Getting Errors?

Check the browser console (F12) for detailed error messages and let me know!

## Quick Test After Fix

After running the SQL and restarting:

1. Register a new user
2. Should redirect to dashboard automatically
3. No RLS errors
4. Profile should be created

---

**The complete_fix.sql file has EVERYTHING you need. Just run it in Supabase SQL Editor!**
