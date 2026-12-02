import path from "node:path";

/** Path yang jelas meminta file (punya ekstensi, atau di bawah /assets/): tidak boleh dijawab index.html. */
export function IsStaticFileRequest(requestPath: string): boolean {
  if (requestPath.startsWith("/assets/")) return true;
  const lastSegment = requestPath.split("/").pop() ?? "";
  return path.extname(lastSegment) !== "";
}

/**
 * Cache untuk file web hasil build: aset ber-hash di /assets/ tidak pernah berubah isinya (cache 1 tahun),
 * sedangkan index.html dan file lain harus selalu dicek ulang agar versi baru langsung terpakai setelah deploy.
 */
export function CacheControlFor(relativePath: string): string {
  const normalized = relativePath.split(path.sep).join("/").replace(/^\/+/, "");
  return normalized.startsWith("assets/") ? "public, max-age=31536000, immutable" : "no-cache";
}
