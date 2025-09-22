// src/lib/posts.ts
import fs from "fs";
import path from "path";

export type PostMeta = {
  title: string;
  date: string;
  description?: string;
  slug: string;
};

const postsDir = path.join(process.cwd(), "posts");

/** Baca file dengan aman */
function readFileSafe(filepath: string) {
  return fs.existsSync(filepath) ? fs.readFileSync(filepath, "utf8") : "";
}

/** Hasil parse frontmatter */
type FrontmatterData = Record<string, string>;

/** Parse frontmatter sederhana (--- ... ---) */
function parseFrontmatter(fileContents: string) {
  const fmRegex = /^---\s*[\r\n]+([\s\S]*?)\r?\n---\s*/;
  const match = fileContents.match(fmRegex);

  if (!match) {
    return { data: {} as FrontmatterData, content: fileContents };
  }

  const raw = match[1];
  const content = fileContents.slice(match[0].length);

  const data: FrontmatterData = {};
  raw.split(/\r?\n/).forEach((line) => {
    const idx = line.indexOf(":");
    if (idx > -1) {
      const key = line.slice(0, idx).trim();
      let val = line.slice(idx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      // simpan sebagai string
      data[key] = val;
    }
  });

  return { data, content };
}

/** Escape HTML sederhana */
function escapeHtml(str: string) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Inline markdown -> HTML (bold, italic, code, links) */
function inlineMarkdown(text: string) {
  let t = text;
  // inline code `code`
  t = t.replace(/`([^`]+)`/g, (_m, code) => `<code>${escapeHtml(code)}</code>`);
  // bold **text**
  t = t.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // italic *text* (hindari konflik dengan bold)
  t = t.replace(/(^|[^*])\*(?!\*)([^*]+)\*(?=[^*]|$)/g, "$1<em>$2</em>");
  // links [text](url)
  t = t.replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    (_m, textMatch, url) =>
      `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(
        textMatch
      )}</a>`
  );
  return t;
}

/** Markdown sederhana -> HTML (headings, lists, code blocks, paragraphs) */
function markdownToHtml(mdRaw: string) {
  if (!mdRaw) return "";

  let md = mdRaw.replace(/\r\n/g, "\n");

  // code blocks ```lang\n...\n```
  md = md.replace(/```(\w+)?\n([\s\S]*?)```/g, (_m, lang, code) => {
    return `<pre><code${lang ? ` class="language-${lang}"` : ""}>${escapeHtml(
      code
    )}</code></pre>`;
  });

  // headings
  md = md.replace(/^####\s+(.+)$/gm, "<h4>$1</h4>");
  md = md.replace(/^###\s+(.+)$/gm, "<h3>$1</h3>");
  md = md.replace(/^##\s+(.+)$/gm, "<h2>$1</h2>");
  md = md.replace(/^#\s+(.+)$/gm, "<h1>$1</h1>");

  // unordered lists: consecutive lines starting with "- "
  md = md.replace(/(^|\n)((?:- .*(\n|$))+)/g, (_m, before, block) => {
    const items = block
      .trim()
      .split("\n")
      .map((line: string) => line.replace(/^- /, "").trim())
      .map((item: string) => `<li>${inlineMarkdown(item)}</li>`)
      .join("");
    return `\n<ul>${items}</ul>\n`;
  });

  // paragraphs: split by blank line, but don't wrap blocks that are already tags
  const parts = md.split(/\n{2,}/).map((p) => p.trim());
  const html = parts
    .map((part) => {
      if (!part) return "";
      // jika sudah tag blok, biarkan
      if (/^<(h[1-4]|ul|pre|blockquote)/.test(part)) return part;
      return `<p>${inlineMarkdown(part)}</p>`;
    })
    .join("\n\n");

  return html;
}

/** Get slugs (filenames .md) */
export function getPostSlugs(): string[] {
  if (!fs.existsSync(postsDir)) return [];
  return fs.readdirSync(postsDir).filter((f) => f.endsWith(".md"));
}

/** Get metadata dari filename (slugFilename mis. "hello-world.md") */
export function getPostMeta(slugFilename: string): PostMeta {
  const fullPath = path.join(postsDir, slugFilename);
  const fileContents = readFileSafe(fullPath);
  const { data } = parseFrontmatter(fileContents);
  const slug = slugFilename.replace(/\.md$/, "");

  return {
    title: data.title || slug,
    date: data.date || "",
    description: data.description || "",
    slug,
  };
}

/** Get konten post (HTML) dan meta */
export async function getPostContent(slug: string) {
  const fullPath = path.join(postsDir, `${slug}.md`);
  const fileContents = readFileSafe(fullPath);
  const { data, content } = parseFrontmatter(fileContents);
  const contentHtml = markdownToHtml(content);

  return {
    meta: {
      title: data.title || slug,
      date: data.date || "",
      description: data.description || "",
      slug,
    } as PostMeta,
    contentHtml,
  };
}

/** Get semua meta, urut berdasarkan tanggal terbaru (jika ada) */
export function getAllPostsMeta(): PostMeta[] {
  const slugs = getPostSlugs();
  return slugs
    .map(getPostMeta)
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}
