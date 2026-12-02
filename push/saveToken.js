export async function saveToken(supabase, userId, token) {
  if (!userId || !token) return false;
  const { error } = await supabase.from('push_tokens').upsert({ user_id: userId, token }, { onConflict: 'user_id' });
  return !error;
}
