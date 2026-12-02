create extension if not exists pg_net;

create table if not exists push_tokens (
  user_id uuid primary key references users(id) on delete cascade,
  token text not null,
  updated_at timestamptz default now()
);

alter table push_tokens enable row level security;

drop policy if exists push_tokens_own on push_tokens;
create policy push_tokens_own on push_tokens for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function notify_private_request() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare
  recipient text;
  sender text;
  task_title text;
begin
  if new.action <> 'ask_for_hand' or new.asked_user_id is null then
    return new;
  end if;

  select token into recipient from push_tokens where user_id = new.asked_user_id;
  if recipient is null then
    return new;
  end if;

  select display_name into sender from users where id = new.user_id;
  select title into task_title from tasks where id = new.task_id;

  perform net.http_post(
    url := 'https://exp.host/--/api/v2/push/send',
    headers := jsonb_build_object('Content-Type', 'application/json'),
    body := jsonb_build_object(
      'to', recipient,
      'title', 'A private request',
      'body', coalesce(sender, 'Someone') || ' could use a hand with “' || coalesce(task_title, 'a task') || '”',
      'sound', 'default',
      'channelId', 'default',
      'data', jsonb_build_object('type', 'private_request', 'flag_id', new.id)
    )
  );
  return new;
exception when others then
  return new;
end $$;

drop trigger if exists task_flags_notify on task_flags;
create trigger task_flags_notify after insert on task_flags for each row execute function notify_private_request();
