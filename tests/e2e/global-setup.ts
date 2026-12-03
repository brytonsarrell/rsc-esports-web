import { execSync } from "node:child_process";
import net from "node:net";

/**
 * - Local runs: reset the database to supabase/seed.sql (skip with E2E_SKIP_DB_RESET=1).
 * - Docker runs: E2E_SUPABASE_TUNNEL="8000:kong:8000" forwards localhost:8000 inside the
 *   test container to the gateway, so the browser reaches Supabase at the same URL a
 *   real visitor uses (needed for Realtime). Returns a teardown that closes it.
 */
export default async function globalSetup() {
  if (process.env.E2E_SKIP_DB_RESET !== "1") {
    execSync("npx supabase db reset", { stdio: "inherit" });
  }

  const tunnel = process.env.E2E_SUPABASE_TUNNEL;
  if (!tunnel) return;

  const [localPort, host, port] = tunnel.split(":");
  const server = net.createServer((client) => {
    const upstream = net.connect(Number(port), host);
    client.pipe(upstream).pipe(client);
    upstream.on("error", () => client.destroy());
    client.on("error", () => upstream.destroy());
  });
  await new Promise<void>((resolve) => server.listen(Number(localPort), "127.0.0.1", resolve));
  return () => new Promise<void>((resolve) => server.close(() => resolve()));
}
