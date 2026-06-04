import { NextResponse } from "next/server";
import { Resend } from "resend";
import { BRAND } from "@/lib/constants";

/**
 * Contact form handler. Sends the message to support@ via Resend.
 * Until RESEND_API_KEY is set (email phase), it returns a clear 503 so the
 * form tells visitors to email directly.
 */
export async function POST(request: Request) {
  let body: { name?: string; email?: string; message?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const { name, email, message } = body;
  if (!name || !email || !message) {
    return NextResponse.json({ error: "Please fill in every field." }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: `Our contact form isn't live yet — please email us at ${BRAND.supportEmail}.` },
      { status: 503 },
    );
  }

  const resend = new Resend(apiKey);
  try {
    await resend.emails.send({
      // NOTE: this "from" domain must be verified in your Resend account.
      from: `Stara Finance <noreply@${BRAND.domain}>`,
      to: BRAND.supportEmail,
      replyTo: email,
      subject: `Contact form: ${name}`,
      text: `From: ${name} <${email}>\n\n${message}`,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Resend send failed:", err);
    return NextResponse.json(
      { error: "Sorry, we couldn't send your message. Please try again." },
      { status: 500 },
    );
  }
}
