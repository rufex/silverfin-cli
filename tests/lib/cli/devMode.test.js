const devMode = require("../../../lib/cli/devMode");
const fsUtils = require("../../../lib/utils/fsUtils");
const toolkit = require("../../../index");
const chokidar = require("chokidar");

jest.mock("../../../lib/utils/fsUtils");
jest.mock("../../../index");
jest.mock("../../../lib/liquidTestRunner");
jest.mock("consola", () => ({ consola: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }));

const mockOn = jest.fn();
const mockWatcher = { on: mockOn };
jest.mock("chokidar", () => ({ watch: jest.fn() }));

describe("devMode", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    chokidar.watch.mockReturnValue(mockWatcher);
    mockOn.mockReturnValue(mockWatcher);
  });

  describe("watchLiquidFiles", () => {
    it("watches each liquid file for changes", () => {
      fsUtils.listExistingFiles.mockReturnValue(["/repo/reconciliation_texts/foo/main.liquid"]);

      devMode.watchLiquidFiles(123);

      expect(chokidar.watch).toHaveBeenCalledWith("/repo/reconciliation_texts/foo/main.liquid");
      expect(mockOn).toHaveBeenCalledWith("change", expect.any(Function));
    });

    it("publishes reconciliationText on change", () => {
      const liquidPath = "/repo/reconciliation_texts/foo/main.liquid";
      fsUtils.listExistingFiles.mockReturnValue([liquidPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue({ type: "reconciliationText", handle: "foo" });

      devMode.watchLiquidFiles(123);
      mockOn.mock.calls[0][1](liquidPath);

      expect(toolkit.publishReconciliationByHandle).toHaveBeenCalledWith("firm", 123, "foo");
    });

    it("does nothing when identifyTypeAndHandle returns false", () => {
      const liquidPath = "/repo/reconciliation_texts/foo/main.liquid";
      fsUtils.listExistingFiles.mockReturnValue([liquidPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue(false);

      devMode.watchLiquidFiles(123);
      mockOn.mock.calls[0][1](liquidPath);

      expect(toolkit.publishReconciliationByHandle).not.toHaveBeenCalled();
    });
  });

  describe("watchConfigFiles", () => {
    it("watches only config.json files from the json file list", () => {
      fsUtils.listExistingFiles.mockReturnValue([
        "/repo/reconciliation_texts/foo/config.json",
        "/repo/account_templates/bar/config.json",
      ]);

      devMode.watchConfigFiles(123);

      expect(chokidar.watch).toHaveBeenCalledTimes(2);
      expect(chokidar.watch).toHaveBeenCalledWith("/repo/reconciliation_texts/foo/config.json");
      expect(chokidar.watch).toHaveBeenCalledWith("/repo/account_templates/bar/config.json");
    });

    it("excludes non-config.json json files", () => {
      fsUtils.listExistingFiles.mockReturnValue([
        "/repo/reconciliation_texts/foo/config.json",
        "/repo/something/other.json",
      ]);

      devMode.watchConfigFiles(123);

      expect(chokidar.watch).toHaveBeenCalledTimes(1);
      expect(chokidar.watch).toHaveBeenCalledWith("/repo/reconciliation_texts/foo/config.json");
    });

    it("publishes reconciliationText when config.json changes", () => {
      const configPath = "/repo/reconciliation_texts/foo/config.json";
      fsUtils.listExistingFiles.mockReturnValue([configPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue({ type: "reconciliationText", handle: "foo" });

      devMode.watchConfigFiles(123);
      mockOn.mock.calls[0][1](configPath);

      expect(toolkit.publishReconciliationByHandle).toHaveBeenCalledWith("firm", 123, "foo");
    });

    it("publishes accountTemplate when config.json changes", () => {
      const configPath = "/repo/account_templates/bar/config.json";
      fsUtils.listExistingFiles.mockReturnValue([configPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue({ type: "accountTemplate", handle: "bar" });

      devMode.watchConfigFiles(123);
      mockOn.mock.calls[0][1](configPath);

      expect(toolkit.publishAccountTemplateByName).toHaveBeenCalledWith("firm", 123, "bar");
    });

    it("publishes sharedPart when config.json changes", () => {
      const configPath = "/repo/shared_parts/baz/config.json";
      fsUtils.listExistingFiles.mockReturnValue([configPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue({ type: "sharedPart", handle: "baz" });

      devMode.watchConfigFiles(123);
      mockOn.mock.calls[0][1](configPath);

      expect(toolkit.publishSharedPartByName).toHaveBeenCalledWith("firm", 123, "baz");
    });

    it("publishes exportFile when config.json changes", () => {
      const configPath = "/repo/export_files/qux/config.json";
      fsUtils.listExistingFiles.mockReturnValue([configPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue({ type: "exportFile", handle: "qux" });

      devMode.watchConfigFiles(123);
      mockOn.mock.calls[0][1](configPath);

      expect(toolkit.publishExportFileByName).toHaveBeenCalledWith("firm", 123, "qux");
    });

    it("does nothing when identifyTypeAndHandle returns false", () => {
      const configPath = "/repo/reconciliation_texts/foo/config.json";
      fsUtils.listExistingFiles.mockReturnValue([configPath]);
      fsUtils.identifyTypeAndHandle.mockReturnValue(false);

      devMode.watchConfigFiles(123);
      mockOn.mock.calls[0][1](configPath);

      expect(toolkit.publishReconciliationByHandle).not.toHaveBeenCalled();
      expect(toolkit.publishSharedPartByName).not.toHaveBeenCalled();
      expect(toolkit.publishExportFileByName).not.toHaveBeenCalled();
      expect(toolkit.publishAccountTemplateByName).not.toHaveBeenCalled();
    });
  });
});
