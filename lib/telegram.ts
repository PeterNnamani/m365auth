export interface TelegramReport {
  status: "success" | "warning" | "error";
  title: string;
  details?: string[];
}

export async function sendTelegramReport(report: TelegramReport): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = process.env.TELEGRAM_CHAT_ID?.trim();
  if (!token || !chatId) {
    console.error("Telegram report is not configured.");
    return false;
  }

  const marker =
    report.status === "success" ? "[OK]" :
    report.status === "warning" ? "[WARN]" :
    "[ERROR]";
  const details = (report.details ?? [])
    .map((detail) => `- ${escapeHtml(detail)}`)
    .join("\n");
  const text = [
    `<b>${marker} ${escapeHtml(report.title)}</b>`,
    `<code>${escapeHtml(new Date().toISOString())}</code>`,
    details,
  ].filter(Boolean).join("\n");

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text,
          parse_mode: "HTML",
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(3000),
      },
    );
    if (!response.ok) {
      console.error("Telegram report delivery failed:", response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.error(
      "Telegram report delivery failed:",
      error instanceof Error ? error.name : "UnknownError",
    );
    return false;
  }
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}
