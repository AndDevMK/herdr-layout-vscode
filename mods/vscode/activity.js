// The activity bar: one icon per side view; the active one has a bar on its left. Clicking it
// again hides the side bar, as in VSCode. It also answers the palette's and keys' commands.
import { div } from "gpui-kit";
import { v_flex } from "gpui-base";
import { theme, nextCommand, checking, notify } from "herdr";
import { tr } from "./i18n.js";
import { icon, attach, workspace, repoOf, sideState, toggleSide, showSide, showEditor, hideEditor, toggleEditor, toggleBeside, beside, center, spaceEditors, poke, bus, badge, openFile, joinPath, normPath, isAbsPath, onWindows, BLUE, PANEL_BORDER } from "./common.js";
import { perform } from "./actions.js";

const VIEWS = [
  { id: "explorer", icon: "files", label: "Explorer" },
  { id: "search", icon: "search", label: "Search" },
  { id: "scm", icon: "git-branch", label: "Source Control (Git)" },
];

const COMMANDS = {
  quickopen: "editor.quickOpen", checkout: "git.checkoutPick", branch: "git.branchCreateAsk", pull: "git.pull", push: "git.push",
  sync: "git.sync", fetch: "git.fetch", stash: "git.stashAsk", stashpop: "git.stashPop", commit: "git.commit",
};

export class Activity {
  constructor(view, cx) {
    attach(this, view, cx);
    if (!checking()) cx.spawn(async (cx) => {
      for (;;) {
        const command = await nextCommand();
        this.command(command);
        cx.notify();
      }
    });
  }

  command(raw) {
    const ws = this.ws;
    const [c, ...rest] = String(raw).split(":");
    const value = rest.join(":");
    if (c === "open" && value && ws) { const p = normPath(value); openFile(ws, isAbsPath(p) ? p : joinPath(ws.root ?? "", onWindows(ws.on) ? p.replace(/\\/g, "/") : p), { preview: false }); return; }
    const a = { root: ws?.root ?? null, on: ws?.on ?? null, space: ws?.space ?? null, mode: "smart" };
    if (VIEWS.some((v) => v.id === c)) {
      showSide(c);
      if (c === "search" || c === "scm") poke(`${c}-focus`);
    } else if (c === "terminal") toggleEditor();
    else if (c === "beside") toggleBeside();
    else if (c === "attention") perform("agent.next", a);
    else if (c === "remark") {
      if (center().editor) poke("editor-cmd", { cmd: "remark", space: ws?.space ?? null });
      else notify({ title: tr("Open a file or changes first"), body: tr("A remark to the agent is written on lines in the editor."), timeout: 4000 });
    } else if (COMMANDS[c]) {
      if (c !== "quickopen" && !ws?.git) return;
      perform(COMMANDS[c], a);
    }
  }

  // Side by side, the editor's half shows only in spaces that have files open.
  tick(cx) {
    const space = this.ws?.space;
    if (!space || space === this.space) return;
    const moved = this.space !== undefined;
    this.space = space;
    if (!moved || !beside()) return;
    if (spaceEditors(space).tabs.length) showEditor(); else hideEditor();
  }

  render(cx) {
    this.seen = bus.v;
    this.ws = workspace(cx);
    const t = theme(), side = sideState();
    const changes = repoOf(this.ws)?.status?.files.length ?? 0;
    const item = (v) => {
      const on = !side.hidden && side.view === v.id, tip = tr(v.label);
      return div().id(`act-${v.id}`).h(48).w_full().flex_none().flex().items_center().justify_center().cursor_pointer()
        .tooltip(tip).accessibility_label(tip)
        .on_click(() => toggleSide(v.id))
        .child(div().relative().size(40).rounded(8).flex().flex_none().items_center().justify_center()
          .text_color(on ? t.foreground : t.dim)
          .when(on, (el) => el.bg(t.surface))
          .when(!on, (el) => el.hover((s) => s.bg(t.hover).text_color(t.foreground)))
          .child(icon(v.icon, 24))
          // VSCode pins the badge to the item's lower right (24 px down, 8 px from the rail): wider counts grow left, clear of the edge.
          .when(v.id === "scm" && changes > 0, (el) => el.child(div().absolute().top(20).right(4).child(
            badge(t, changes > 999 ? "1k+" : changes).text_size(9).font_semibold().px(4).min_w(8)))));
    };
    return v_flex().id("vsc-activity").size_full().bg(t.chrome).rounded(8).border_1().border_color(PANEL_BORDER).overflow_hidden()
      .children(VIEWS.map(item))
      .child(div().flex_1());
  }
}
