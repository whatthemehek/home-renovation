import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { createInterface } from "node:readline";

const [sessionPath, outputPath] = process.argv.slice(2);

if (!sessionPath || !outputPath) {
  throw new Error("Usage: node scripts/export-codex-chat.mjs SESSION.jsonl OUTPUT.md");
}

const roleLabel = (payload) => {
  if (payload.type === "user_message") return "User";
  return "Assistant";
};

function stripHarnessInstructions(value) {
  let text = String(value ?? "").replaceAll("\r\n", "\n").trim();
  if (text.startsWith("User request:\n")) text = text.slice("User request:\n".length);
  const instructions = text.indexOf("\n\nAdditional agent instructions:");
  if (instructions >= 0) text = text.slice(0, instructions);
  if (text.startsWith("Additional agent instructions:")
    || text.startsWith("When referencing local files that the user may want to preview")) {
    return "";
  }
  return text
    .replace(/<recommended_plugins>[\s\S]*?<\/recommended_plugins>/g, "")
    .replace(/<environment_context>[\s\S]*?<\/environment_context>/g, "")
    .trim();
}

function redactPublicTranscript(value) {
  return value
    .replace(/gh[pousr]_[A-Za-z0-9_]{16,}/g, "[REDACTED_GITHUB_TOKEN]")
    .replace(/sk-[A-Za-z0-9_-]{16,}/g, "[REDACTED_API_KEY]")
    .replace(/AKIA[A-Z0-9]{16}/g, "[REDACTED_AWS_ACCESS_KEY]")
    .replace(/\/srv\/limitlabs\/3d-reconstruction-test/g, "<repo-root>")
    .replace(/http:\/\/100\.122\.130\.5(?=[:/])/g, "http://[private-host]");
}

function githubMarkdown(value) {
  return value
    .replace(/<AgentImage path="([^"]+)" alt="([^"]*)"\s*\/>/g, (_, path, alt) => `![${alt}](../${path})`)
    .replace(/<AgentLink path="([^"]+)">([^<]+)<\/AgentLink>/g, (_, path, label) => `[${label}](../${path})`)
    .replace(/<AgentLink abs="[^"]+">([^<]+)<\/AgentLink>/g, (_, label) => `${label} *(local absolute path omitted)*`);
}

const extensionForMime = (mime) => ({
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
}[mime] ?? "");

const events = [];
const attachments = new Map();
const assetDir = join(dirname(outputPath), "codex-chat-assets");
await mkdir(assetDir, { recursive: true });

const lines = createInterface({
  input: createReadStream(sessionPath, { encoding: "utf8" }),
  crlfDelay: Infinity,
});

for await (const line of lines) {
  if (!line.trim()) continue;
  const record = JSON.parse(line);
  const payload = record.type === "event_msg" ? record.payload : null;
  if (!payload || !["user_message", "agent_message"].includes(payload.type)) continue;

  const event = {
    timestamp: record.timestamp,
    role: roleLabel(payload),
    text: githubMarkdown(redactPublicTranscript(
      payload.type === "user_message"
        ? stripHarnessInstructions(payload.message)
        : String(payload.message ?? "").trim(),
    )),
    images: [],
  };

  for (const image of payload.images ?? []) {
    if (typeof image !== "string") continue;
    const match = image.match(/^data:([^;,]+);base64,([A-Za-z0-9+/=\s]+)$/);
    if (!match) continue;
    const buffer = Buffer.from(match[2].replaceAll(/\s/g, ""), "base64");
    const digest = createHash("sha256").update(buffer).digest("hex").slice(0, 12);
    const extension = extensionForMime(match[1]);
    if (!extension) continue;
    if (!attachments.has(digest)) {
      const filename = `attachment-${String(attachments.size + 1).padStart(2, "0")}-${digest}${extension}`;
      await writeFile(join(assetDir, filename), buffer);
      attachments.set(digest, filename);
    }
    event.images.push(attachments.get(digest));
  }

  if (event.text || event.images.length) events.push(event);
}

const outputDir = dirname(outputPath);
const attachmentReferences = events.reduce((total, event) => total + event.images.length, 0);
const markdown = [
  "# Codex conversation transcript",
  "",
  "> Public-safe export of the user-visible conversation for this reconstruction project.",
  "> Hidden system/developer prompts, internal reasoning, tool calls and outputs, credentials, and runtime metadata are intentionally excluded.",
  "",
  `- Visible messages: ${events.length}`,
  `- User attachment references: ${attachmentReferences} (${attachments.size} unique files)`,
  "",
];

events.forEach((event, index) => {
  markdown.push(`## ${String(index + 1).padStart(3, "0")} — ${event.role}`, "");
  if (event.text) markdown.push(event.text, "");
  event.images.forEach((filename, index) => {
    const path = relative(outputDir, join(assetDir, filename)).replaceAll("\\", "/");
    markdown.push(`![User attachment ${index + 1}](${path})`, "");
  });
  markdown.push("---", "");
});

await writeFile(outputPath, `${markdown.join("\n")}\n`, "utf8");

const transcript = await readFile(outputPath, "utf8");
process.stdout.write(JSON.stringify({
  output: outputPath,
  bytes: Buffer.byteLength(transcript),
  messages: events.length,
  attachmentReferences,
  uniqueAttachments: attachments.size,
}) + "\n");
