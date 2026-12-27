const editor = getEditor();

function define(name: string, handler: () => void | Promise<void>) {
    registerHandler(name, handler);
    editor.registerCommand(name, "Keymap helper", name, null);
}

function run(action: string, count = 1) {
    editor.executeActions([{ action, count }]);
}

define("close_tab_or_collapse_cursors", () => {
    run(editor.getAllCursors().length > 1 ? "remove_secondary_cursors" : "close_tab");
});

define("up_10_lines", () => run("move_up", 10));
define("down_10_lines", () => run("move_down", 10));
define("select_up_10_lines", () => run("select_up", 10));
define("select_down_10_lines", () => run("select_down", 10));
define("tree_up_5", () => run("file_explorer_up", 5));
define("tree_down_5", () => run("file_explorer_down", 5));

define("select_all_matches", async () => {
    if (!editor.getPrimaryCursor()?.selection) {
        run("add_cursor_next_match");
        await editor.flush();
    }
    const selection = editor.getPrimaryCursor()?.selection;
    if (!selection) return;
    const id = editor.getActiveBufferId();
    const word = await editor.getBufferText(id, selection.start, selection.end);
    const text = await editor.getBufferText(id, 0, editor.getBufferLength(id));
    const extra = text.split(word).length - 2;
    if (extra > 0) run("add_cursor_next_match", extra);
});

define("indent_lines", async () => {
    const cursors = editor.getAllCursors();
    if (cursors.some((c) => c.selection)) return run("insert_tab");
    const id = editor.getActiveBufferId();
    const text = await editor.getBufferText(id, 0, editor.getBufferLength(id));
    const unit = /^\t/m.test(text) ? "\t" : "    ";
    const starts = new Set<number>();
    for (const c of cursors) {
        const before = await editor.getBufferText(id, 0, c.position);
        const column = before.slice(before.lastIndexOf("\n") + 1);
        starts.add(c.position - encodeURIComponent(column).replace(/%../g, ".").length);
    }
    for (const start of [...starts].sort((a, b) => b - a)) editor.insertText(id, start, unit);
});
