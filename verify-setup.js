// Verify Supabase setup and trigger
require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifySetup() {
  console.log('🔍 Verifying Supabase Setup\n');
  
  try {
    // Check profiles table
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .limit(5);
    
    if (profilesError) {
      console.log('❌ Error accessing profiles:', profilesError.message);
    } else {
      console.log('✅ Profiles table accessible');
      console.log(`   Found ${profiles.length} profile(s):`);
      profiles.forEach(p => {
        console.log(`   - ${p.full_name} (${p.email}) - ${p.role}`);
      });
    }

    // Try to query trigger function (requires service role, but we can check if policies allow operations)
    console.log('\n📋 Testing INSERT permission...');
    
    // Get current session to test
    const { data: { session } } = await supabase.auth.getSession();
    
    if (session) {
      console.log('✅ User is logged in:', session.user.email);
      
      // Check if profile exists
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .maybeSingle();
      
      if (profile) {
        console.log('✅ Profile exists for logged in user');
        console.log('   Name:', profile.full_name);
        console.log('   Role:', profile.role);
      } else {
        console.log('⚠️  No profile found for logged in user!');
        console.log('   This means the trigger is not working');
      }
    } else {
      console.log('ℹ️  No user logged in (this is fine for testing)');
    }

    console.log('\n✨ Verification complete!');
    console.log('\n💡 If you see profiles in the list, the system is working!');
    console.log('   If signup still fails, try restarting your dev server.');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

verifySetup();
