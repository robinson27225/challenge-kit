// G2G and Gmail are WYSIWYG editors, so a post has to be pasted as formatted text, not as Markdown symbols.
// The blocks write a small Markdown-like source (paragraphs, "* " bullets with 3-space nesting, [text](address) links).
// This file turns that source into a tree, then into HTML (for the clipboard), plain text (the fallback),
// and page elements (the preview). No innerHTML is ever used.

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const BARE_URL = /https?:\/\/[^\s<>]+/g;

/** Plain text with web addresses in it -> parts, with each address a link (a trailing . , ; : ! ? ) is not part of it). */
function autolink(text) {
    const parts = [];
    let last = 0;
    for (const m of text.matchAll(BARE_URL)) {
        const url = m[0].replace(/[.,;:!?)]+$/, "");
        if (m.index > last) parts.push({ text: text.slice(last, m.index) });
        parts.push({ text: url, href: url });
        last = m.index + url.length;
    }
    if (last < text.length) parts.push({ text: text.slice(last) });
    return parts;
}

/** "text with [a link](https://x.y) in it" -> [{text}, {text, href}, {text}]. Bare web addresses become links too. */
export function inline(source) {
    const parts = [];
    let last = 0;
    for (const m of source.matchAll(LINK)) {
        if (m.index > last) parts.push(...autolink(source.slice(last, m.index)));
        parts.push({ text: m[1], href: m[2] });
        last = m.index + m[0].length;
    }
    if (last < source.length) parts.push(...autolink(source.slice(last)));
    return parts;
}

/** Source -> blocks: { type: "p", parts }, { type: "ul", items: [{ parts, children: [item...] }] },
 *  or { type: "table", rows: [[parts, ...], ...] } (lines with tabs; the first row is the header). */
export function parse(source) {
    const blocks = [];
    let list = null;
    let table = null;
    for (const raw of source.replace(/\r\n/g, "\n").split("\n")) {
        const line = raw.replace(/\s+$/, "");
        if (!line.trim()) {
            list = null;
            table = null;
            continue;
        }
        if (line.includes("\t")) {
            list = null;
            if (!table) {
                table = { type: "table", rows: [] };
                blocks.push(table);
            }
            table.rows.push(line.split("\t").map((cell) => inline(cell.trim())));
            continue;
        }
        table = null;
        const bullet = line.match(/^( *)[*•] (.*)$/);
        if (bullet) {
            const depth = Math.min(Math.floor(bullet[1].length / 3), 1);
            const item = { parts: inline(bullet[2].trim()), children: [] };
            if (!list) {
                list = { type: "ul", items: [] };
                blocks.push(list);
            }
            if (depth === 0 || list.items.length === 0) list.items.push(item);
            else list.items[list.items.length - 1].children.push(item);
        } else {
            list = null;
            blocks.push({ type: "p", parts: inline(line.trim()) });
        }
    }
    return blocks;
}

const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const partsHtml = (parts) => parts.map((p) => (p.href ? `<a href="${esc(p.href)}">${esc(p.text)}</a>` : esc(p.text))).join("");
const itemHtml = (it) => `<li>${partsHtml(it.parts)}${it.children.length ? `<ul>${it.children.map(itemHtml).join("")}</ul>` : ""}</li>`;

// Gmail keeps a pasted table's borders only when they are written into the table itself.
const TABLE_STYLE = 'border="1" cellpadding="5" cellspacing="0" style="border-collapse:collapse;border:1px solid #999"';
const tableHtml = (rows) =>
    `<table ${TABLE_STYLE}>${rows
        .map((r, i) => `<tr>${r.map((cell) => `<${i ? "td" : "th"} style="border:1px solid #999;text-align:left">${partsHtml(cell)}</${i ? "td" : "th"}>`).join("")}</tr>`)
        .join("")}</table>`;

export function toHtml(source) {
    return parse(source)
        .map((b) => (b.type === "p" ? `<p>${partsHtml(b.parts)}</p>` : b.type === "table" ? tableHtml(b.rows) : `<ul>${b.items.map(itemHtml).join("")}</ul>`))
        .join("\n");
}

/** Plain-text fallback: links become "text (address)". */
export function toPlain(source) {
    const partsPlain = (parts) => parts.map((p) => (p.href ? `${p.text} (${p.href})` : p.text)).join("");
    const itemPlain = (it, pad) => [`${pad}* ${partsPlain(it.parts)}`, ...it.children.map((c) => itemPlain(c, "   "))].join("\n");
    return parse(source)
        .map((b) => (b.type === "p" ? partsPlain(b.parts) : b.type === "table" ? b.rows.map((r) => r.map(partsPlain).join("\t")).join("\n") : b.items.map((i) => itemPlain(i, "")).join("\n")))
        .join("\n\n");
}

/** Builds the same blocks as page elements, for the preview. */
export function toElements(source, doc = document) {
    const el = (tag, props = {}) => Object.assign(doc.createElement(tag), props);
    const fill = (node, parts) => {
        for (const p of parts) {
            if (p.href) node.append(el("a", { href: p.href, textContent: p.text, target: "_blank", rel: "noopener" }));
            else node.append(doc.createTextNode(p.text));
        }
    };
    const item = (it) => {
        const li = el("li");
        fill(li, it.parts);
        if (it.children.length) {
            const ul = el("ul");
            it.children.forEach((c) => ul.append(item(c)));
            li.append(ul);
        }
        return li;
    };
    return parse(source).map((b) => {
        if (b.type === "p") {
            const p = el("p");
            fill(p, b.parts);
            return p;
        }
        if (b.type === "table") {
            const table = el("table", { className: "table table-bordered table-sm w-auto" });
            b.rows.forEach((r, i) => {
                const tr = el("tr");
                r.forEach((cell) => {
                    const td = el(i ? "td" : "th");
                    fill(td, cell);
                    tr.append(td);
                });
                table.append(tr);
            });
            return table;
        }
        const ul = el("ul");
        b.items.forEach((i) => ul.append(item(i)));
        return ul;
    });
}
