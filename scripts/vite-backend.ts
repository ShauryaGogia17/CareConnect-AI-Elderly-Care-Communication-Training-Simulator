import { spawn, type ChildProcess } from "node:child_process";
import type { Plugin, PreviewServer, ViteDevServer } from "vite";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function healthy(target: string) {
  try {
    const response = await fetch(target + "/api/health", { signal: AbortSignal.timeout(1000) });
    return response.ok && (await response.json() as { status?: string }).status === "ok";
  } catch {
    return false;
  }
}

// Start the local API with Vite, while allowing an existing API process to be reused.
export function localBackend(target: string): Plugin {
  let child: ChildProcess | undefined;
  const stop = () => {
    if (child && child.exitCode === null) child.kill();
    child = undefined;
  };
  const start = async (server: ViteDevServer | PreviewServer) => {
    if (await healthy(target)) {
      server.config.logger.info("Using the running CareConnect API at " + target);
      return;
    }
    let failure: Error | undefined;
    child = spawn(process.execPath, [
      "--env-file-if-exists=.env", "--import", "tsx", "--watch", "server/index.ts",
    ], { cwd: server.config.root, stdio: "inherit", env: process.env });
    child.once("error", (error) => { failure = error; });
    child.once("exit", (code) => {
      failure ??= new Error("CareConnect API exited with code " + code);
    });
    server.httpServer?.once("close", stop);
    for (let attempt = 0; attempt < 100; attempt++) {
      if (failure) break;
      if (await healthy(target)) return;
      await wait(150);
    }
    stop();
    throw failure ?? new Error("CareConnect API did not start. Run npm run server to see its output.");
  };
  return {
    name: "careconnect-local-backend",
    apply: "serve",
    configureServer: start,
    configurePreviewServer: start,
    closeBundle: stop,
  };
}
