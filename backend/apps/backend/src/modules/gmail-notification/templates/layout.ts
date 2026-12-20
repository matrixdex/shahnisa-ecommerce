/* Shared look for Shahnisa emails: dark header with the wordmark, a light
   card for the content and just the website address underneath. Inline
   styles and tables, which is what email clients render reliably. */

export const C = {
  night: "#121813",
  ground: "#f4efe5",
  card: "#fffdf9",
  ink: "#1e241f",
  soft: "#4a524b",
  muted: "#7a8079",
  gold: "#a9803f",
  line: "#e4dfd2",
}
export const SERIF = "Georgia, 'Times New Roman', serif"
export const SANS = "'Helvetica Neue', Helvetica, Arial, sans-serif"

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export function paragraph(text: string): string {
  return `<p style="margin:0 0 16px;font-family:${SANS};font-size:15px;line-height:1.6;color:${C.soft};">${escapeHtml(text)}</p>`
}

export function button(label: string, href: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 0;">
              <tr>
                <td style="background:${C.gold};border-radius:4px;">
                  <a href="${escapeHtml(href)}" style="display:inline-block;padding:12px 22px;font-family:${SANS};font-size:13px;letter-spacing:1.5px;text-transform:uppercase;color:${C.night};text-decoration:none;font-weight:bold;">${escapeHtml(label)}</a>
                </td>
              </tr>
            </table>`
}

export function emailLayout(opts: { title: string; preheader: string; heading: string; bodyHtml: string; siteUrl: string }): string {
  const site = opts.siteUrl.replace(/\/$/, "")
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background:${C.ground};">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.ground};">
  <tr>
    <td align="center" style="padding:24px 12px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;">
        <tr>
          <td align="center" style="background:${C.night};padding:28px 24px;border-radius:8px 8px 0 0;">
            <a href="${escapeHtml(site)}" style="font-family:${SERIF};font-size:30px;letter-spacing:2px;color:#efeae0;text-decoration:none;">Shahnisa</a>
          </td>
        </tr>
        <tr>
          <td style="background:${C.card};padding:32px 28px;border-radius:0 0 8px 8px;">
            <h1 style="margin:0 0 16px;font-family:${SERIF};font-weight:normal;font-size:28px;line-height:1.2;color:${C.ink};">${escapeHtml(opts.heading)}</h1>
            ${opts.bodyHtml}
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:18px 12px;font-family:${SANS};font-size:12px;line-height:1.6;">
            <a href="${escapeHtml(site)}" style="color:${C.muted};">${escapeHtml(site.replace(/^https?:\/\//, ""))}</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`
}
