import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Menjaga aturan arsitektur folder (lihat docs/ARSITEKTUR.md) agar tidak rusak diam-diam saat fitur baru ditambah.
const Root = path.resolve(__dirname, "..");

function SourceFiles(dir: string, withTests = false): string[] {
  const full = path.join(Root, dir);
  return fs
    .readdirSync(full, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && /\.(ts|tsx)$/.test(e.name) && (withTests || !e.name.includes(".test.")))
    .map((e) => path.relative(Root, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
}

function ImportsOf(file: string): string[] {
  const text = fs.readFileSync(path.join(Root, file), "utf8");
  return [...text.matchAll(/(?:from|import)\s*\(?\s*"([^"]+)"/g)].map((m) => m[1]);
}

function ExternalPackage(spec: string): string | null {
  if (spec.startsWith(".") || spec.startsWith("node:")) return null;
  const parts = spec.split("/");
  return spec.startsWith("@") ? `${parts[0]}/${parts[1]}` : parts[0];
}

function Violations(files: string[], isForbidden: (spec: string, file: string) => boolean): string[] {
  return files.flatMap((file) => ImportsOf(file).filter((spec) => isForbidden(spec, file)).map((spec) => `${file} -> ${spec}`));
}

describe("Arsitektur folder", () => {
  it("packages/shared hanya bergantung pada zod (tanpa Express, Prisma, React)", () => {
    const allowed = new Set(["zod"]);
    const bad = Violations(SourceFiles("packages/shared/src"), (spec) => {
      const pkg = ExternalPackage(spec);
      return pkg !== null && !allowed.has(pkg);
    });
    expect(bad).toEqual([]);
  });

  it("packages/shared tidak mengimpor kode dari apps/", () => {
    const bad = Violations(SourceFiles("packages/shared/src", true), (spec) => spec.includes("apps/"));
    expect(bad).toEqual([]);
  });

  it("apps/web hanya memakai React, router, dan @praditacare/shared (tidak menyentuh database atau kode api)", () => {
    const allowed = new Set(["react", "react-dom", "react-router-dom", "@praditacare/shared"]);
    const bad = Violations(SourceFiles("apps/web/src"), (spec) => {
      const pkg = ExternalPackage(spec);
      return spec.includes("apps/api") || (pkg !== null && !allowed.has(pkg));
    });
    expect(bad).toEqual([]);
  });

  it("apps/api tidak mengimpor kode atau library frontend", () => {
    const bad = Violations(SourceFiles("apps/api/src"), (spec) => spec.includes("apps/web") || ExternalPackage(spec) === "react");
    expect(bad).toEqual([]);
  });

  it("hanya App.ts yang memasang routes/ (layer lain tidak bergantung ke routes)", () => {
    const bad = Violations(SourceFiles("apps/api/src"), (spec, file) => /(^|\/)routes\//.test(spec) && file !== "apps/api/src/App.ts");
    expect(bad).toEqual([]);
  });

  it("services/ dan security/ tidak bergantung pada Express sehingga bisa diuji tanpa server", () => {
    const files = [...SourceFiles("apps/api/src/services"), ...SourceFiles("apps/api/src/security")];
    const bad = Violations(files, (spec) => ExternalPackage(spec) === "express" || spec.includes("/middleware/"));
    expect(bad).toEqual([]);
  });

  it("security/ murni: tanpa database dan tanpa library luar", () => {
    const bad = Violations(SourceFiles("apps/api/src/security"), (spec) => ExternalPackage(spec) !== null || spec.includes("Prisma"));
    expect(bad).toEqual([]);
  });

  it("nama file mengikuti konvensi folder", () => {
    const routes = SourceFiles("apps/api/src/routes").filter((f) => !f.endsWith("Routes.ts"));
    const pages = SourceFiles("apps/web/src/pages").filter((f) => !f.endsWith("Page.tsx"));
    const notPascal = [...SourceFiles("apps/api/src"), ...SourceFiles("apps/web/src"), ...SourceFiles("packages/shared/src")]
      .map((f) => path.basename(f))
      .filter((name) => !["index.ts", "main.tsx", "express.d.ts"].includes(name) && !/^[A-Z][A-Za-z0-9]*\.(ts|tsx)$/.test(name));
    expect({ routes, pages, notPascal }).toEqual({ routes: [], pages: [], notPascal: [] });
  });
});
