// Membaca hasil vitest (JSON) lalu menulis ringkasan ke GitHub Actions dan menegakkan jumlah minimal unit test.
// Pemakaian: node deploy/ci/ringkasan-test.mjs test-results.json [minimal]
import fs from "node:fs";

const [file = "test-results.json", minArg = "200"] = process.argv.slice(2);
const minimum = Number(minArg);
if (!fs.existsSync(file)) {
  console.error(`File hasil test ${file} tidak ada: unit test tidak sempat berjalan.`);
  process.exit(1);
}
const result = JSON.parse(fs.readFileSync(file, "utf8"));
const total = result.numTotalTests;
const passed = result.numPassedTests;
const failed = result.numFailedTests;
const failedTests = result.testResults.flatMap((suite) =>
  suite.assertionResults.filter((t) => t.status === "failed").map((t) => `${suite.name.split("/praditacare/")[1] ?? suite.name} > ${t.fullName}`)
);

const ok = failed === 0 && total >= minimum;
const lines = [
  `## ${ok ? "🟢 Unit test HIJAU" : "🔴 Unit test MERAH"}`,
  "",
  "| Total | Lulus | Gagal | Minimal |",
  "|---:|---:|---:|---:|",
  `| ${total} | ${passed} | ${failed} | ${minimum} |`,
  ""
];
if (failedTests.length) lines.push("### Test yang gagal", "", ...failedTests.map((t) => `- ❌ ${t}`), "");
if (total < minimum) lines.push(`Jumlah unit test (${total}) di bawah target ${minimum}.`, "");
lines.push(ok ? "Lanjut ke tahap **build** lalu **deploy**." : "Pipeline berhenti: tahap **build** dan **deploy** tidak dijalankan.");

const text = lines.join("\n");
console.log(text);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `total=${total}\npassed=${passed}\nfailed=${failed}\n`);
process.exit(ok ? 0 : 1);
