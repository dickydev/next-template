// app/posts/[slug]/page.tsx
import { getPostContent } from "../../../lib/posts";

type Props = { params: { slug: string } };

export default async function PostPage({ params }: Props) {
  const { meta, contentHtml } = await getPostContent(params.slug);

  return (
    <article style={{ padding: 24 }}>
      <h1>{meta.title}</h1>
      <div style={{ fontSize: 14, color: "#666" }}>{meta.date}</div>
      <div dangerouslySetInnerHTML={{ __html: contentHtml }} />
    </article>
  );
}
