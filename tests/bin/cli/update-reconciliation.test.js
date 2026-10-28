const fsPromises = require("fs").promises;
const path = require("path");
const os = require("os");

jest.mock("consola");
jest.mock("../../../lib/api/sfApi");

const SF = require("../../../lib/api/sfApi");
const consola = require("consola");
const toolkit = require("../../../index");

describe("update-reconciliation", () => {
  let tempDir;
  let originalCwd;

  let originalExit;

  beforeEach(async () => {
    jest.clearAllMocks();

    tempDir = await fsPromises.mkdtemp(path.join(os.tmpdir(), "sf-cli-test-"));

    originalCwd = process.cwd();
    process.chdir(tempDir);

    originalExit = process.exit;
    process.exit = jest.fn();

    consola.success = jest.fn();
    consola.error = jest.fn();
    consola.info = jest.fn();
    consola.log = jest.fn();
    consola.warn = jest.fn();
  });

  afterEach(async () => {
    process.chdir(originalCwd);
    process.exit = originalExit;
    await fsPromises.rm(tempDir, { recursive: true, force: true });
  });

  describe("publishReconciliationByHandle", () => {
    it("should update reconciliation when config and id exist", async () => {
      // Setup: copy market-repo fixture with reconciliation_text_1
      const fixturesPath = path.join(__dirname, "../../../fixtures/market-repo");
      await fsPromises.cp(fixturesPath, tempDir, { recursive: true });

      SF.updateReconciliationText.mockResolvedValue({
        data: { handle: "reconciliation_text_1" },
      });

      await toolkit.publishReconciliationByHandle("firm", "1001", "reconciliation_text_1");

      expect(SF.updateReconciliationText).toHaveBeenCalledWith("firm", "1001", 8801, expect.any(Object));
      expect(consola.success).toHaveBeenCalledWith(expect.stringContaining("reconciliation_text_1"));
    });

    it("should return false when config file does not exist", async () => {
      const result = await toolkit.publishReconciliationByHandle("firm", "1001", "nonexistent_handle");
      expect(result).toBe(false);
      expect(SF.updateReconciliationText).not.toHaveBeenCalled();
    });

    it("should return false when config has no matching firm id", async () => {
      const fixturesPath = path.join(__dirname, "../../../fixtures/market-repo");
      await fsPromises.cp(fixturesPath, tempDir, { recursive: true });

      const result = await toolkit.publishReconciliationByHandle("firm", "9999", "reconciliation_text_1");
      expect(result).toBe(false);
      expect(SF.updateReconciliationText).not.toHaveBeenCalled();
    });

    it("should prepend the firm configuration of that firm to the main liquid", async () => {
      const fixturesPath = path.join(__dirname, "../../../fixtures/market-repo");
      await fsPromises.cp(fixturesPath, tempDir, { recursive: true });
      const templateDir = path.join(tempDir, "reconciliation_texts", "reconciliation_text_1");
      await fsPromises.mkdir(path.join(templateDir, "firm_configurations"), { recursive: true });
      await fsPromises.writeFile(path.join(templateDir, "firm_configurations", "firm_1001.liquid"), "Firm 1001 configuration");
      const mainLiquid = await fsPromises.readFile(path.join(templateDir, "main.liquid"), "utf-8");

      SF.updateReconciliationText.mockResolvedValue({
        data: { handle: "reconciliation_text_1" },
      });

      await toolkit.publishReconciliationByHandle("firm", "1001", "reconciliation_text_1");

      const templateSent = SF.updateReconciliationText.mock.calls[0][3];
      expect(templateSent.text).toBe(
        `{% comment %}FIRM CONFIGURATION START{% endcomment %}\nFirm 1001 configuration\n{% comment %}FIRM CONFIGURATION END{% endcomment %}\n${mainLiquid}`
      );
    });
  });

  describe("publishReconciliationById", () => {
    it("should update reconciliation when matching handle found by ID", async () => {
      const fixturesPath = path.join(__dirname, "../../../fixtures/market-repo");
      await fsPromises.cp(fixturesPath, tempDir, { recursive: true });

      SF.updateReconciliationText.mockResolvedValue({
        data: { handle: "reconciliation_text_1" },
      });

      await toolkit.publishReconciliationById("firm", "1001", 8801);

      expect(SF.updateReconciliationText).toHaveBeenCalledWith("firm", "1001", 8801, expect.any(Object));
      expect(consola.success).toHaveBeenCalledWith(expect.stringContaining("reconciliation_text_1"));
    });

    it("should return false when no local template has the given id", async () => {
      const result = await toolkit.publishReconciliationById("firm", "1001", 99999);
      expect(result).toBe(false);
      expect(consola.error).toHaveBeenCalledWith(expect.stringContaining("No template found"));
    });

    it("should prepend the firm configuration of that firm to the main liquid", async () => {
      const fixturesPath = path.join(__dirname, "../../../fixtures/market-repo");
      await fsPromises.cp(fixturesPath, tempDir, { recursive: true });
      const templateDir = path.join(tempDir, "reconciliation_texts", "reconciliation_text_1");
      await fsPromises.mkdir(path.join(templateDir, "firm_configurations"), { recursive: true });
      await fsPromises.writeFile(path.join(templateDir, "firm_configurations", "firm_1001.liquid"), "Firm 1001 configuration");
      const mainLiquid = await fsPromises.readFile(path.join(templateDir, "main.liquid"), "utf-8");

      SF.updateReconciliationText.mockResolvedValue({
        data: { handle: "reconciliation_text_1" },
      });

      await toolkit.publishReconciliationById("firm", "1001", 8801);

      const templateSent = SF.updateReconciliationText.mock.calls[0][3];
      expect(templateSent.text).toBe(
        `{% comment %}FIRM CONFIGURATION START{% endcomment %}\nFirm 1001 configuration\n{% comment %}FIRM CONFIGURATION END{% endcomment %}\n${mainLiquid}`
      );
    });
  });
});
