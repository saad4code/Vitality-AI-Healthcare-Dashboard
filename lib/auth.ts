import { supabase, Profile } from './supabase';

export async function signUp(email: string, password: string, fullName: string, role: 'admin' | 'clinician') {
  // Pass metadata so the database trigger can create the profile automatically
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { 
        full_name: fullName,
        role: role,
      },
      emailRedirectTo: undefined, // Disable email confirmation redirect
    },
  });

  if (authError) {
    // Provide better error messages for rate limiting
    if (authError.message.includes('rate limit') || authError.message.includes('Email rate limit exceeded')) {
      throw new Error('Too many signup attempts. Please try again in a few minutes, or contact your administrator to disable email rate limits in Supabase Dashboard.');
    }
    throw authError;
  }
  if (!authData.user) throw new Error('User creation failed');

  // Wait for the trigger to create the profile (trigger runs automatically)
  await new Promise(resolve => setTimeout(resolve, 1500));

  // Check if the profile was created by the trigger
  let existingProfile = null;
  let attempts = 0;
  const maxAttempts = 5;

  while (!existingProfile && attempts < maxAttempts) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', authData.user.id)
      .maybeSingle();
    if (error) {
      // If RLS blocks, just log and continue
      console.warn('Profile check error:', error.message);
    }
    if (data) {
      existingProfile = data;
      break;
    }
    attempts++;
    if (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }

  // If profile not found, just log a warning (don't block signup)
  if (!existingProfile) {
    console.warn('Profile not found after signup. If you see dashboard issues, check Supabase trigger and RLS policies.');
  }

  // Return auth data (user is signed up)
  return authData;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function getCurrentProfile(): Promise<Profile | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (error) throw error;
  return data;
}
