import { redirect } from "next/navigation";
import { PageTitle } from "@/components/app/PageTitle";
import { AiDisclaimer } from "@/components/Disclaimer";
import { ChatClient } from "@/components/app/ChatClient";
import { createClient } from "@/lib/supabase/server";

export default async function ChatPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth");

  const { data: rows } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(50);

  const initialMessages = (rows ?? []) as { role: "user" | "assistant"; content: string }[];

  return (
    <div className="mx-auto flex max-w-[820px] flex-col">
      <PageTitle
        title="💬 AI coach"
        subtitle="Ask anything about your budget, savings, or debt — in plain English."
      />
      <ChatClient initialMessages={initialMessages} />
      <AiDisclaimer className="mt-3" />
    </div>
  );
}
