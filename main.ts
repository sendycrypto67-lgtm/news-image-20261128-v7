import * as fs from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SOURCE_NAME = "entry.png";
const MAX_BYTES = 1048576;
const JPEG_MAGIC = Buffer.from([0xff, 0xd8, 0xff]);
const JPEG_EOI = Buffer.from([0xff, 0xd9]);

function fail(message: string): never {
  console.error(`main.ts: error: ${message}`);
  process.exit(1);
}

const sourcePath = path.join(__dirname, SOURCE_NAME);
let stat: fs.Stats;
try {
  stat = fs.statSync(sourcePath);
} catch {
  fail(`source ${SOURCE_NAME} not found next to main.ts`);
}
if (!stat.isFile()) fail(`source ${SOURCE_NAME} is not a regular file`);
if (stat.size === 0) fail(`source ${SOURCE_NAME} is empty`);
if (stat.size > MAX_BYTES) {
  fail(`source ${SOURCE_NAME} is ${stat.size} bytes, over the ${MAX_BYTES} byte limit`);
}
const source = fs.readFileSync(sourcePath);
if (source.length < 3 || !source.subarray(0, 3).equals(JPEG_MAGIC)) {
  fail(`source ${SOURCE_NAME} does not start with the JPEG magic bytes ff d8 ff`);
}
if (source.length < 2 || !source.subarray(-2).equals(JPEG_EOI)) {
  fail(`source ${SOURCE_NAME} does not end with the JPEG end marker ff d9`);
}

const outDirRaw = process.env.MAKEFUN_OUTPUT_DIR;
const outDir = outDirRaw && outDirRaw.trim() !== "" ? outDirRaw : "/output";
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, SOURCE_NAME);
fs.writeFileSync(outPath, source);

let outStat: fs.Stats;
try {
  outStat = fs.statSync(outPath);
} catch {
  fail(`output ${outPath} was not created`);
}
if (!outStat.isFile()) fail(`output ${outPath} is not a regular file`);
if (outStat.size === 0) fail(`output ${outPath} is empty`);
if (outStat.size > MAX_BYTES) {
  fail(`output ${outPath} is ${outStat.size} bytes, over the ${MAX_BYTES} byte limit`);
}
const output = fs.readFileSync(outPath);
if (output.length < 3 || !output.subarray(0, 3).equals(JPEG_MAGIC)) {
  fail(`output does not start with the JPEG magic bytes ff d8 ff`);
}
if (output.length < 2 || !output.subarray(-2).equals(JPEG_EOI)) {
  fail(`output does not end with the JPEG end marker ff d9`);
}
if (!output.equals(source)) {
  fail(`output is not byte-identical to source ${SOURCE_NAME}`);
}
console.log(`main.ts: wrote ${outPath} (${output.length} bytes, verified byte-identical)`);
