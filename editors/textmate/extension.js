// Starts `blood lsp` for Blood files and restarts it when its settings change.
const vscode = require("vscode");
const { LanguageClient, State } = require("vscode-languageclient/node");

/** @type {LanguageClient | undefined} */
let client;
/** @type {vscode.OutputChannel | undefined} */
let output;
// Starts and stops run one at a time, so quick setting changes can't leave two servers behind.
let queue = Promise.resolve();

function settings() {
  const config = vscode.workspace.getConfiguration("blood");
  return {
    enabled: config.get("lsp.enabled", true),
    // Machine-scoped, so a repository's settings can't choose which program runs.
    command: config.get("path", "").trim() || "blood",
  };
}

async function start() {
  const { enabled, command } = settings();
  if (!enabled || client || !vscode.workspace.isTrusted) return;
  const folder = vscode.workspace.workspaceFolders?.[0];
  const next = new LanguageClient(
    "blood",
    "Blood",
    { command, args: ["lsp"], options: { cwd: folder?.uri.fsPath } },
    {
      // The server reads packages from disk, so an unsaved untitled buffer has nothing to check.
      documentSelector: [{ scheme: "file", language: "blood" }],
      outputChannel: output,
    },
  );
  client = next;
  try {
    await next.start();
  } catch (error) {
    client = undefined;
    const pick = await vscode.window.showErrorMessage(
      `Couldn't start "${command} lsp": ${error instanceof Error ? error.message : error}`,
      "Open settings",
    );
    if (pick) vscode.commands.executeCommand("workbench.action.openSettings", "blood.path");
  }
}

async function stop() {
  const old = client;
  client = undefined;
  // `stop` rejects on a client that never finished starting.
  if (old && old.state !== State.Stopped) await old.stop().catch(() => {});
}

function enqueue(...steps) {
  for (const step of steps) queue = queue.then(step).catch((error) => output?.appendLine(String(error)));
  return queue;
}

function activate(context) {
  output = vscode.window.createOutputChannel("Blood");
  context.subscriptions.push(
    output,
    vscode.commands.registerCommand("blood.restartServer", () => enqueue(stop, start)),
    vscode.workspace.onDidGrantWorkspaceTrust(() => enqueue(start)),
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (event.affectsConfiguration("blood")) enqueue(stop, start);
    }),
  );
  // Don't hold activation open: a missing `blood` waits on the user's answer to the error message.
  enqueue(start);
}

function deactivate() {
  return enqueue(stop);
}

module.exports = { activate, deactivate };
