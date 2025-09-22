// app/page.tsx
import Link from "next/link";
import { getAllPostsMeta } from "../lib/posts";

export default async function Home() {
  const posts = getAllPostsMeta();

  return (
    <main style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>My Blog</h1>
      <ul>
        {posts.map((p) => (
          <li key={p.slug} style={{ marginBottom: 12 }}>
            <Link href={`/posts/${p.slug}`}>
              <a>
                <strong>{p.title}</strong>
              </a>
            </Link>
            <div style={{ fontSize: 12 }}>
              {p.date} — {p.description}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
