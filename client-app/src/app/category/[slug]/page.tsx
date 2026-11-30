import { permanentRedirect } from "next/navigation";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function CategoryRedirectPage({ params }: PageProps) {
  const { slug } = await params;
  permanentRedirect(`/categories/${encodeURIComponent(slug)}`);
}
