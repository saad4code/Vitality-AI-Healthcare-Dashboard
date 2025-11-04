// Quick diagnostic script to check Supabase connection and data
// Run with: node check-supabase.js

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkSupabase() {
  console.log('🔍 Checking Supabase connection...\n');
  
  try {
    // Check connection
    console.log('✅ Supabase URL:', supabaseUrl);
    console.log('✅ Connection initialized\n');

    // Check current session
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError) {
      console.log('ℹ️  No active session (user not logged in)');
    } else if (session) {
      console.log('👤 Current user:', session.user.email);
      console.log('   User ID:', session.user.id);
      
      // Check if profile exists
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
      
      if (profileError) {
        console.log('❌ Error fetching profile:', profileError.message);
      } else if (!profile) {
        console.log('⚠️  WARNING: User logged in but NO PROFILE EXISTS!');
        console.log('   This is why you see the white screen.');
        console.log('   User ID:', session.user.id);
        console.log('   Email:', session.user.email);
        console.log('\n📝 To fix, run this SQL in Supabase:');
        console.log(`
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  '${session.user.id}',
  '${session.user.email}',
  'Your Name',  -- Change this
  'clinician'   -- or 'admin'
)
ON CONFLICT (id) DO NOTHING;
        `);
      } else {
        console.log('✅ Profile found:');
        console.log('   Name:', profile.full_name);
        console.log('   Role:', profile.role);
        console.log('   Email:', profile.email);
      }
    } else {
      console.log('ℹ️  No active session');
    }

    // Check profiles table
    console.log('\n📊 Checking profiles table...');
    const { data: profiles, error: profilesError, count } = await supabase
      .from('profiles')
      .select('*', { count: 'exact' });
    
    if (profilesError) {
      console.log('❌ Error accessing profiles:', profilesError.message);
      console.log('   This might be an RLS policy issue');
    } else {
      console.log(`✅ Found ${count || 0} profile(s)`);
      if (profiles && profiles.length > 0) {
        profiles.forEach(p => {
          console.log(`   - ${p.full_name} (${p.email}) - ${p.role}`);
        });
      }
    }

    // Check patients table
    console.log('\n📊 Checking patients table...');
    const { data: patients, error: patientsError, count: patientsCount } = await supabase
      .from('patients')
      .select('*', { count: 'exact', head: true });
    
    if (patientsError) {
      console.log('❌ Error accessing patients:', patientsError.message);
    } else {
      console.log(`✅ Found ${patientsCount || 0} patient(s)`);
    }

    console.log('\n✨ Diagnostic complete!');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

checkSupabase();
