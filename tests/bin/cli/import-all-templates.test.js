const SUFFIXES = ["Reconciliations", "ExportFiles", "AccountTemplates", "SharedParts"];

describe("silverfin import-all-templates", () => {
  let toolkit;
  let consola;
  let calls;
  let originalArgv;
  let originalExit;

  async function runCommand(...args) {
    process.argv = ["node", "silverfin", "import-all-templates", ...args];
    jest.isolateModules(() => {
      jest.doMock("../../../index");
      jest.doMock("consola");
      jest.doMock("../../../lib/api/firmCredentials", () => ({
        firmCredentials: { getDefaultFirmId: jest.fn(), getHost: jest.fn(), SF_DEFAULT_HOST: undefined },
      }));
      jest.doMock("../../../lib/cli/cwdValidator", () => ({ CwdValidator: { run: jest.fn() } }));
      jest.doMock("../../../lib/cli/autoCompletions", () => ({ AutoCompletions: { set: jest.fn() } }));
      jest.doMock("../../../lib/cli/cliUpdater", () => ({ CliUpdater: { checkVersions: jest.fn() } }));
      toolkit = require("../../../index");
      consola = require("consola").consola;
      consola.error = jest.fn();
      consola.info = jest.fn();
      for (const prefix of ["fetchAll", "fetchExisting"]) {
        for (const suffix of SUFFIXES) {
          toolkit[prefix + suffix].mockImplementation(async (...params) => {
            await new Promise((resolve) => setImmediate(resolve));
            calls.push([prefix + suffix, ...params]);
          });
        }
      }
      require("../../../bin/cli");
    });
    for (let i = 0; i < 10; i++) await new Promise((resolve) => setImmediate(resolve));
  }

  beforeEach(() => {
    calls = [];
    originalArgv = process.argv;
    originalExit = process.exit;
    process.exit = jest.fn(() => {
      throw new Error("exit");
    });
  });

  afterEach(() => {
    process.argv = originalArgv;
    process.exit = originalExit;
    process.removeAllListeners("uncaughtException");
    process.removeAllListeners("unhandledRejection");
  });

  it.each([
    ["--existing", "fetchExisting"],
    ["--all", "fetchAll"],
  ])("%s should import every template type in sequence", async (flag, prefix) => {
    await runCommand("--firm", "100", flag, "--yes");

    expect(calls).toEqual(SUFFIXES.map((suffix) => [prefix + suffix, "firm", "100"]));
  });

  it("should import from a partner", async () => {
    await runCommand("--partner", "25", "--existing", "--yes");

    expect(calls).toEqual(SUFFIXES.map((suffix) => ["fetchExisting" + suffix, "partner", "25"]));
  });
});
