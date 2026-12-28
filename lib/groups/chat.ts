import "server-only";
import type { createClient } from "@/lib/supabase/server";

type Client = Awaited<ReturnType<typeof createClient>>;

export type GroupMessage = { id: string; group_id: string; sender_id: string; body: string; created_at: string; deleted_at: string | null };

export type GroupChatSummary = {
  group_id: string;
  slug: string;
  name: string;
  last_body: string | null;
  last_sender: string | null;
  last_at: string | null;
  last_from_me: boolean | null;
  unread: number;
};

export const GROUP_MESSAGE_COLUMNS = "id, group_id, sender_id, body, created_at, deleted_at";
const CHAT_LIMIT = 200;

/** The group chat's latest messages, oldest first. Null until the group chat SQL (SQL 45) is run. */
export async function getGroupChat(supabase: Client, groupId: string): Promise<GroupMessage[] | null> {
  const { data, error } = await supabase
    .from("group_messages")
    .select(GROUP_MESSAGE_COLUMNS)
    .eq("group_id", groupId)
    .order("created_at", { ascending: false })
    .limit(CHAT_LIMIT);
  if (error) return null;
  return ((data ?? []) as GroupMessage[]).reverse();
}

/** All my groups' chats with unread counts, newest first. Empty until SQL 45 is run. */
export async function getGroupChats(supabase: Client): Promise<GroupChatSummary[]> {
  const { data, error } = await supabase.rpc("get_group_chats");
  if (error) return [];
  return (data ?? []) as GroupChatSummary[];
}
