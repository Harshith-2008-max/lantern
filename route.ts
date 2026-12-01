import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

export const dynamic = "force-dynamic";

/** Directories/files that should never leave the sandbox. */
const SKIP = new Set([
  "node_modules",
  ".next",
  ".git",
  ".turbo",
  ".env",
  "lantern-source.zip",
  "lantern-source.tar.gz",
  "tsconfig.tsbuildinfo",
  "next-env.d.ts",
]);

const ENV_EXAMPLE = `# Lantern — any Postgres will do
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db
`;

async function walk(dir: string, zip: JSZip, rel: string) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP.has(entry.name)) continue;
    const abs = path.join(dir, entry.name);
    const target = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      zip.folder(target);
      await walk(abs, zip, target);
    } else if (entry.isFile()) {
      try {
        zip.file(target, await readFile(abs));
      } catch {
        // unreadable file — skip rather than fail the whole archive
      }
    }
  }
}

/** Streams the project source (minus deps, build output and secrets) as a zip. */
export async function GET() {
  const zip = new JSZip();
  await walk(process.cwd(), zip, "");
  zip.file(".env.example", ENV_EXAMPLE);

  const buf = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
  });

  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/zip",
      'Content-Disposition': 'attachment; filename="lantern-source.zip"',
      "Content-Length": String(buf.length),
      "Cache-Control": "no-store",
    },
  });
}
