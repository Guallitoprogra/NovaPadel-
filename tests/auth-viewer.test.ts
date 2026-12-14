import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";

test("missing provider configuration cannot fabricate a viewer or bypass guards", () => {
  const env = { ...process.env };
  delete env.NEXT_PUBLIC_SUPABASE_URL;
  delete env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  // Next normally resolves the server-only marker inside its server compiler.
  // Use that package's own empty server entry in this isolated Node process;
  // the actual authentication/configuration/redirect functions remain intact.
  const script = `
    import assert from "node:assert/strict";
    import { registerHooks } from "node:module";
    registerHooks({ resolve(specifier, context, next) {
      const result = next(specifier, context);
      return specifier === "server-only"
        ? { ...result, url: result.url.replace(/index\\.js$/, "empty.js") }
        : result;
    }});
    const { getViewer, requireUser, requireAdmin } = await import("./src/lib/auth.ts");
    const { createAdminReservationAction, cancelAdminReservationAction } = await import("./src/app/admin/actions.ts");
    const { createClientTestReservationAction, joinOpenTestMatchAction } = await import("./src/app/reservas/actions.ts");
    assert.equal(await getViewer(), null);
    await assert.rejects(requireUser("/reservas"), error =>
      error.digest === "NEXT_REDIRECT;replace;/iniciar-sesion?next=%2Freservas;307;"
    );
    await assert.rejects(requireAdmin(), error =>
      error.digest === "NEXT_REDIRECT;replace;/iniciar-sesion?next=%2Fadmin;307;"
    );
    await assert.rejects(requireUser("//evil.example"), error =>
      error.digest === "NEXT_REDIRECT;replace;/iniciar-sesion?next=%2Freservas;307;"
    );
    for (const action of [createAdminReservationAction, cancelAdminReservationAction]) {
      await assert.rejects(action({status:"idle",message:""},new FormData()), error =>
        error.digest === "NEXT_REDIRECT;replace;/iniciar-sesion?next=%2Fadmin;307;"
      );
    }
    for (const [action, path] of [[createClientTestReservationAction, "%2Freservas"], [joinOpenTestMatchAction, "%2Fpartidos"]]) {
      await assert.rejects(action({status:"idle",message:""},new FormData()), error =>
        error.digest === "NEXT_REDIRECT;replace;/iniciar-sesion?next="+path+";307;"
      );
    }
  `;
  const result = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", script], {
    cwd: process.cwd(), env, encoding: "utf8", timeout: 15_000,
  });
  assert.equal(result.status, 0, result.stderr || result.stdout);
});
