import * as vscode from "vscode";
import { ClaudeSyncService } from "./ClaudeSyncService";

export function activate(context: vscode.ExtensionContext): void {
  const output = vscode.window.createOutputChannel("Claude Workspace Sync");
  const service = new ClaudeSyncService(output);
  context.subscriptions.push(output);

  // Opening / reloading a window.
  void service.sync("activation");

  // Adding or removing a workspace folder.
  context.subscriptions.push(
    vscode.workspace.onDidChangeWorkspaceFolders(() => {
      void service.sync("workspace-folders-changed");
    })
  );

  // Selecting / focusing this window (multiple windows may target the same root CLAUDE.md).
  context.subscriptions.push(
    vscode.window.onDidChangeWindowState((state) => {
      if (state.focused && service.syncOnWindowFocus) {
        void service.sync("window-focused");
      }
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("claudeSync.sync", async () => {
      await service.sync("manual-command");
      vscode.window.showInformationMessage("Claude Sync: root CLAUDE.md synced.");
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand("claudeSync.openRootClaudeMd", async () => {
      const doc = await vscode.workspace.openTextDocument(service.getRootClaudeMdPath());
      await vscode.window.showTextDocument(doc);
    })
  );
}

export function deactivate(): void {
  // Nothing to clean up; disposables are handled via context.subscriptions.
}
