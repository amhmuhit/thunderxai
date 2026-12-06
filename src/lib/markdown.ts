export function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function codeBlockHtml(code: string): string {
  return (
    `<div class="code-wrap"><pre dir="ltr"><code>${code || " "}</code></pre>` +
    `<button class="copy-below" type="button" data-copy="true">Copy Code</button></div>`
  );
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function applySearchHighlight(html: string, query: string): string {
  const q = query.trim();
  if (!q) return html;
  const re = new RegExp(`(${escapeRegExp(escHtml(q))})`, "gi");
  const parts = html.split(/(<[^>]+>)/g);
  let insideButton = false;

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (part.startsWith("<")) {
      if (/^<button\b/i.test(part)) insideButton = true;
      else if (/^<\/button>/i.test(part)) insideButton = false;
      continue;
    }
    if (!insideButton && part) {
      parts[i] = part.replace(re, `<mark data-search-hit="true">$1</mark>`);
    }
  }
  return parts.join("");
}

export function renderMarkdown(src: string, highlightQuery?: string): string {
  let s = escHtml(src);

  // Extract fenced code blocks first so inline formatting never touches code
  const blocks: string[] = [];
  s = s.replace(/```(\w*)\n?([\s\S]*?)```/g, (_m, _lang, code: string) => {
    blocks.push(code.replace(/\n$/, ""));
    return `\u0000B${blocks.length - 1}\u0000`;
  });

  const inline = (t: string): string =>
    t
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/(^|[\s(])\*([^*\n]+)\*/g, "$1<i>$2</i>")
      .replace(
        /!\[([^\]]*)\]\((https?:[^)\s]+)\)/g,
        '<figure class="img-wrap"><img src="$2" alt="$1" loading="lazy" /><button class="img-dl" type="button" data-url="$2">Download Image</button></figure>'
      )
      .replace(
        /\[([^\]]+)\]\((https?:[^)\s]+)\)/g,
        '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>'
      );

  let html = "";
  let inUl = false;
  const closeUl = () => {
    if (inUl) {
      html += "</ul>";
      inUl = false;
    }
  };

  for (const raw of s.split("\n")) {
    const line = raw.trim();
    if (!line) {
      closeUl();
      continue;
    }

    const bm = line.match(/^\u0000B(\d+)\u0000$/);
    if (bm) {
      closeUl();
      html += codeBlockHtml(blocks[Number(bm[1])]);
      continue;
    }

    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      closeUl();
      html += `<h3>${inline(h3[1])}</h3>`;
      continue;
    }

    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      closeUl();
      html += `<h2>${inline(h2[1])}</h2>`;
      continue;
    }

    const h1 = line.match(/^#\s+(.+)$/);
    if (h1) {
      closeUl();
      html += `<h1>${inline(h1[1])}</h1>`;
      continue;
    }

    if (/^&gt;\s?/.test(line)) {
      closeUl();
      html += `<blockquote>${inline(line.replace(/^&gt;\s?/, ""))}</blockquote>`;
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      if (!inUl) {
        html += "<ul>";
        inUl = true;
      }
      html += `<li>${inline(line.replace(/^[-*]\s+/, ""))}</li>`;
      continue;
    }

    if (/^\d+[.)]\s/.test(line)) {
      closeUl();
      html += `<span class="ol">${inline(line)}</span>`;
      continue;
    }

    if (/^\|/.test(line)) {
      closeUl();
      if (!/^[\s:|-]+$/.test(line.replace(/\|/g, ""))) {
        const cells = line
          .split("|")
          .slice(1, -1)
          .map((c) => `<span class="tc">${inline(c.trim())}</span>`)
          .join("");
        html += `<div class="trow">${cells}</div>`;
      }
      continue;
    }

    closeUl();
    html += `${inline(line)}<br />`;
  }

  closeUl();
  html = html
    .replace(/\n{2,}/g, "\n")
    .replace(/\u0000B(\d+)\u0000/g, (_m, idx) => codeBlockHtml(blocks[Number(idx)]));

  if (highlightQuery) {
    html = applySearchHighlight(html, highlightQuery);
  }

  return `<div class="md">${html}</div>`;
}
