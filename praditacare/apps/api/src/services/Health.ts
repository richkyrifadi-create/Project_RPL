export interface HealthResult {
  HttpStatus: 200 | 503;
  Body: { Status: "OK" | "ERROR"; Database: "UP" | "DOWN" };
}

/**
 * Cek kesehatan untuk Docker HEALTHCHECK, Nginx depends_on, dan cek-online.sh.
 * Server dianggap sehat hanya bila database menjawab dalam batas waktu; bila tidak, 503 agar container ditandai unhealthy.
 */
export async function CheckHealth(pingDatabase: () => Promise<unknown>, timeoutMs = 3000): Promise<HealthResult> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), timeoutMs);
  });
  try {
    await Promise.race([pingDatabase(), timeout]);
    return { HttpStatus: 200, Body: { Status: "OK", Database: "UP" } };
  } catch {
    return { HttpStatus: 503, Body: { Status: "ERROR", Database: "DOWN" } };
  } finally {
    clearTimeout(timer);
  }
}
