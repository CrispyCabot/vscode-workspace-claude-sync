import * as fs from "fs/promises";
import * as os from "os";
import * as path from "path";
import * as vscode from "vscode";
import {
  CLAUDE_MD_FILENAME,
  SECTION_BEGIN,
  SECTION_END,
  SECTION_HEADING,
  SECTION_NOTE,
} from "./constants";
import { IClaudeReference } from "./IClaudeReference";

export class ClaudeSyncService {
  private syncing = false;
  private pending = false;

  constructor(private readonly output: vscode.OutputChannel) {}

  private get config(): vscode.WorkspaceConfiguration {
    return vscode.workspace.getConfiguration("claudeSync");
  }

  public get isEnabled(): boolean {
    return this.config.get<boolean>("enabled", true);
  }

  public get syncOnWindowFocus(): boolean {
    return this.config.get<boolean>("syncOnWindowFocus", true);
  }

  /** Resolve the configured root CLAUDE.md path, expanding a leading ~. */
  public getRootClaudeMdPath(): string {
    const raw = this.config.get<string>("rootClaudeMdPath", "~/.claude/CLAUDE.md");
    if (raw === "~" || raw.startsWith("~/")) {
      return path.join(os.homedir(), raw.slice(1));
    }
    return path.resolve(raw);
  }

  /**
   * Sync the root CLAUDE.md so its managed section references every workspace
   * folder's CLAUDE.md. Runs are serialized; a request made while syncing is
   * coalesced into a single follow-up run.
   */
  public async sync(reason: string): Promise<void> {
    if (!this.isEnabled) {
      return;
    }
    if (this.syncing) {
      this.pending = true;
      return;
    }

    this.syncing = true;
    try {
      await this.runSync(reason);
    } catch (err) {
      this.output.appendLine(`[claude-sync] sync failed (${reason}): ${String(err)}`);
    } finally {
      this.syncing = false;
      if (this.pending) {
        this.pending = false;
        await this.sync("coalesced");
      }
    }
  }

  private async runSync(reason: string): Promise<void> {
    const rootPath = this.getRootClaudeMdPath();
    const references = await this.collectReferences(rootPath);
    const section = this.buildSection(references);

    const existing = await this.readFileOrEmpty(rootPath);
    const created = existing === undefined;
    const next = this.applySection(existing ?? "", section);

    if (!created && next === existing) {
      this.output.appendLine(
        `[claude-sync] no change (${reason}); ${references.length} reference(s).`
      );
      return;
    }

    await fs.mkdir(path.dirname(rootPath), { recursive: true });
    await fs.writeFile(rootPath, next, "utf8");
    this.output.appendLine(
      `[claude-sync] ${created ? "created" : "updated"} ${rootPath} (${reason}); ` +
        `${references.length} reference(s).`
    );
  }

  /** Find the CLAUDE.md at the root of each workspace folder, skipping the root file itself. */
  private async collectReferences(rootPath: string): Promise<IClaudeReference[]> {
    const folders = vscode.workspace.workspaceFolders ?? [];
    const references: IClaudeReference[] = [];
    const seen = new Set<string>();

    for (const folder of folders) {
      if (folder.uri.scheme !== "file") {
        continue;
      }
      const claudeMdPath = path.join(folder.uri.fsPath, CLAUDE_MD_FILENAME);
      const normalized = path.normalize(claudeMdPath);

      if (normalized === path.normalize(rootPath) || seen.has(normalized)) {
        continue;
      }
      if (!(await this.fileExists(claudeMdPath))) {
        continue;
      }
      seen.add(normalized);
      references.push({ folderName: folder.name, claudeMdPath: normalized });
    }

    references.sort((a, b) => a.claudeMdPath.localeCompare(b.claudeMdPath));
    return references;
  }

  private buildSection(references: IClaudeReference[]): string {
    const lines: string[] = [SECTION_BEGIN, SECTION_NOTE, "", SECTION_HEADING, ""];

    if (references.length === 0) {
      lines.push("_No workspace folders with a CLAUDE.md are currently open._");
    } else {
      for (const ref of references) {
        lines.push(`- ${ref.folderName}: @${ref.claudeMdPath}`);
      }
    }

    lines.push("", SECTION_END);
    return lines.join("\n");
  }

  /** Replace the managed section in place, or append it if not present. */
  private applySection(content: string, section: string): string {
    const beginIdx = content.indexOf(SECTION_BEGIN);
    const endIdx = content.indexOf(SECTION_END);

    if (beginIdx !== -1 && endIdx !== -1 && endIdx > beginIdx) {
      const before = content.slice(0, beginIdx);
      const after = content.slice(endIdx + SECTION_END.length);
      return `${before}${section}${after}`;
    }

    if (content.length === 0) {
      return `${section}\n`;
    }

    const separator = content.endsWith("\n") ? "\n" : "\n\n";
    return `${content}${separator}${section}\n`;
  }

  private async readFileOrEmpty(filePath: string): Promise<string | undefined> {
    try {
      return await fs.readFile(filePath, "utf8");
    } catch {
      return undefined;
    }
  }

  private async fileExists(filePath: string): Promise<boolean> {
    try {
      const stat = await fs.stat(filePath);
      return stat.isFile();
    } catch {
      return false;
    }
  }
}
