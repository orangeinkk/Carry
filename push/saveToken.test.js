import { saveToken } from './saveToken';

const fakeSupabase = (result) => {
  const upsert = jest.fn().mockResolvedValue(result);
  const from = jest.fn().mockReturnValue({ upsert });
  return { client: { from }, from, upsert };
};

test('upserts the token for the user, one row per user', async () => {
  const { client, from, upsert } = fakeSupabase({ error: null });
  await saveToken(client, 'user-1', 'ExponentPushToken[abc]');
  expect(from).toHaveBeenCalledWith('push_tokens');
  expect(upsert).toHaveBeenCalledWith(
    { user_id: 'user-1', token: 'ExponentPushToken[abc]' },
    { onConflict: 'user_id' }
  );
});

test('returns true on success', async () => {
  const { client } = fakeSupabase({ error: null });
  expect(await saveToken(client, 'user-1', 't')).toBe(true);
});

test('returns false when the save fails', async () => {
  const { client } = fakeSupabase({ error: { message: 'nope' } });
  expect(await saveToken(client, 'user-1', 't')).toBe(false);
});

test('does nothing without a user or token', async () => {
  const { client, from } = fakeSupabase({ error: null });
  expect(await saveToken(client, null, 't')).toBe(false);
  expect(await saveToken(client, 'user-1', null)).toBe(false);
  expect(from).not.toHaveBeenCalled();
});
