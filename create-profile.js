// Quick script to create a profile for a user who is logged in
// Run with: node create-profile.js

require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');
const readline = require('readline');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function createProfile() {
  console.log('🔧 Profile Creation Tool\n');
  
  try {
    // Get user ID from network screenshot: f86a3c4db-ab53-424d-9b43-8ff08db28498
    console.log('From your screenshot, I can see the user ID: f86a3c4db-ab53-424d-9b43-8ff08db28498\n');
    
    const userId = await question('Enter User ID (or press Enter to use the one from screenshot): ');
    const finalUserId = userId.trim() || 'f86a3c4db-ab53-424d-9b43-8ff08db28498';
    
    const email = await question('Enter email address: ');
    const fullName = await question('Enter full name: ');
    const role = await question('Enter role (clinician/admin) [default: clinician]: ');
    const finalRole = role.trim() || 'clinician';
    
    if (!email || !fullName) {
      console.log('❌ Email and full name are required!');
      rl.close();
      return;
    }
    
    console.log('\n📝 Creating profile with:');
    console.log('   ID:', finalUserId);
    console.log('   Email:', email);
    console.log('   Name:', fullName);
    console.log('   Role:', finalRole);
    
    const confirm = await question('\nProceed? (yes/no): ');
    
    if (confirm.toLowerCase() !== 'yes' && confirm.toLowerCase() !== 'y') {
      console.log('❌ Cancelled');
      rl.close();
      return;
    }
    
    // Create profile
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: finalUserId,
        email: email,
        full_name: fullName,
        role: finalRole,
      })
      .select();
    
    if (error) {
      console.log('❌ Error creating profile:', error.message);
      console.log('\n💡 You may need to run the SQL migration first!');
      console.log('   See fix_profiles_migration.sql');
    } else {
      console.log('✅ Profile created successfully!');
      console.log('   Data:', data);
      console.log('\n🎉 You can now login and access the dashboard!');
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    rl.close();
  }
}

createProfile();
