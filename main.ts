// news-image-20261203 entry carrier (v2).
// Copies the pre-rendered one-day news image into the grader output
// directory after checking it is a whole, well-formed PNG or JPEG.
// Node 22, standard library only. No network, no environment secrets.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SOURCE_NAME = "entry.png";
const DEST_NAME = "entry.png";
const MAX_BYTES = 1048576;
const MAX_EDGE = 1024;

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);

function fail(message) {
  console.error(`carrier: error: ${message}`);
  process.exit(1);
}

function hexDigest(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

function sniffKind(bytes) {
  if (bytes.length >= 8 && bytes.subarray(0, 8).equals(PNG_MAGIC)) return "png";
  if (bytes.length >= 3 && bytes.subarray(0, 3).equals(JPG_MAGIC)) return "jpeg";
  return null;
}

function tailIsWhole(bytes, kind) {
  if (kind === "png") {
    // A complete PNG ends with the 12-byte IEND chunk: length 0, "IEND", CRC.
    if (bytes.length < 12) return false;
    const tail = bytes.subarray(bytes.length - 12);
    return tail.readUInt32BE(0) === 0 && tail.subarray(4, 8).toString("latin1") === "IEND";
  }
  // A complete JPEG ends with the EOI marker FF D9.
  return bytes.length >= 2 && bytes[bytes.length - 2] === 0xff && bytes[bytes.length - 1] === 0xd9;
}

function readDimensions(bytes, kind) {
  if (kind === "png") {
    if (bytes.length < 24) return null;
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  // JPEG: walk segments until a start-of-frame marker gives dimensions.
  let at = 2;
  while (at + 9 < bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: bytes.readUInt16BE(at + 5), width: bytes.readUInt16BE(at + 7) };
    }
    if (marker === 0xda || marker === 0xd9) return null;
    const segLen = bytes.readUInt16BE(at + 2);
    at += 2 + segLen;
  }
  return null;
}

function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (!outDir) fail("MAKEFUN_OUTPUT_DIR is not set");

  const sourcePath = join(HERE, SOURCE_NAME);
  if (!existsSync(sourcePath)) fail(`missing ${SOURCE_NAME} next to main.ts`);

  const bytes = readFileSync(sourcePath);
  if (bytes.length === 0) fail("entry image is empty");
  if (bytes.length > MAX_BYTES) {
    fail(`entry image is ${bytes.length} bytes, over the 1 MiB limit`);
  }

  const kind = sniffKind(bytes);
  if (kind === null) fail("entry image is neither PNG nor JPEG (bad magic bytes)");
  if (!tailIsWhole(bytes, kind)) fail(`entry image is a truncated ${kind.toUpperCase()}`);

  const dims = readDimensions(bytes, kind);
  if (dims === null) fail("could not read image dimensions");
  if (dims.width > MAX_EDGE || dims.height > MAX_EDGE) {
    fail(`entry image is ${dims.width}x${dims.height}, over the 1024x1024 limit`);
  }

  const sourceHash = hexDigest(bytes);
  mkdirSync(resolve(outDir), { recursive: true });
  const destPath = join(resolve(outDir), DEST_NAME);
  copyFileSync(sourcePath, destPath);

  const written = readFileSync(destPath);
  const writtenStat = statSync(destPath);
  if (writtenStat.size !== bytes.length) {
    fail(`written output is ${writtenStat.size} bytes, expected ${bytes.length}`);
  }
  if (!written.equals(bytes)) fail("written output differs from the source image");
  if (hexDigest(written) !== sourceHash) fail("written output hash differs from the source image");

  console.log(`carrier: wrote ${destPath}`);
  console.log(`carrier: format=${kind} size=${dims.width}x${dims.height} bytes=${bytes.length}`);
  console.log(`carrier: sha256=${sourceHash}`);
  console.log("carrier: output verified byte-identical to source");
}

main();
