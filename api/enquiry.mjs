export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).end();
  }
  if (req.headers["content-type"]?.split(";")[0] !== "application/json") {
    return res.status(415).end();
  }
  const fields = req.body || {};
  if (fields["bot-field"]) return res.status(200).json({ sent: true });

  const { name, email, interest, message } = fields;
  if (![name, email, interest, message].every(value => typeof value === "string" && value.trim())
      || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) {
    return res.status(400).json({ sent: false });
  }

  if (!process.env.RESEND_API_KEY) return res.status(503).json({ sent: false });
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: process.env.ENQUIRY_FROM || "House of Prayas <onboarding@resend.dev>",
        to: ["shreyasprabhu86@gmail.com"],
        reply_to: email,
        subject: "New House of Prayas enquiry",
        text: `Name: ${name}\nEmail: ${email}\nInterest: ${interest}\n\nMessage:\n${message}`
      })
    });
    if (response.ok && (await response.json()).id) return res.status(200).json({ sent: true });
  } catch {
    // A failed mail request leaves the visitor's form available for retry.
  }
  return res.status(502).json({ sent: false });
}
