import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, User, Building2, ArrowRight } from "lucide-react";
import { BLOG_POSTS } from "@/constants/blogs";
import type { Metadata } from "next";

interface BlogDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
  return BLOG_POSTS.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: BlogDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);
  if (!post) {
    return { title: "Blog Not Found | Officera" };
  }
  return {
    title: `${post.title} | Officera Blogs`,
    description: post.excerpt,
  };
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const relatedPosts = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 2);

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-12 md:py-16">
      <article className="container mx-auto px-6 max-w-4xl">
        {/* Back Link */}
        <Link
          href="/blogs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5D61] hover:text-primary transition-colors mb-6"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to all blogs
        </Link>

        {/* Article Header */}
        <header className="space-y-4 mb-8">
          <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold">
            {post.category}
          </span>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-[#18191C] tracking-tight leading-[1.15]">
            {post.title}
          </h1>

          <p className="text-base text-[#5C5D61] leading-relaxed">
            {post.excerpt}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[#E3DDD3] text-xs text-[#5C5D61]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-full bg-[#18191C] text-white flex items-center justify-center">
                <User className="w-3.5 h-3.5" />
              </div>
              <div>
                <span className="font-bold text-[#18191C] block">{post.author.name}</span>
                <span className="text-[11px]">{post.author.role}</span>
              </div>
            </div>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> {post.publishedAt}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> {post.readTime}
            </span>
          </div>
        </header>

        {/* Hero Cover */}
        <div className="rounded-2xl overflow-hidden border border-[#E3DDD3] mb-10 bg-white shadow-sm aspect-video max-h-[420px]">
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Body Content */}
        <div className="bg-white border border-[#E3DDD3] rounded-2xl p-7 sm:p-10 shadow-xs space-y-8">
          {post.sections.map((section, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-xl sm:text-2xl font-bold text-[#18191C] tracking-tight">
                {section.heading}
              </h2>
              {section.paragraphs.map((para, pIdx) => (
                <p key={pIdx} className="text-sm sm:text-base text-[#3D3F44] leading-relaxed">
                  {para}
                </p>
              ))}
            </section>
          ))}

          {/* Embedded CTA */}
          <div className="mt-10 p-6 rounded-xl bg-[#18191C] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold flex items-center gap-2">
                <Building2 className="w-4 h-4 text-primary" />
                {post.relatedCity
                  ? `Explore Verified Spaces in ${post.relatedCity}`
                  : "Explore Verified Workspaces Across India"}
              </h3>
              <p className="text-xs text-white/75 mt-1">
                Compare transparent pricing, book free guided visits, and lock in zero-capex terms.
              </p>
            </div>
            <Link
              href={
                post.relatedCity
                  ? `/workspaces?city=${encodeURIComponent(post.relatedCity)}`
                  : "/workspaces"
              }
              className="px-5 py-2.5 bg-primary hover:bg-[#A93E1B] text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 shrink-0"
            >
              View Workspaces <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <div className="mt-14 space-y-6">
            <h3 className="text-lg font-bold text-[#18191C]">Continue Reading</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {relatedPosts.map((rp) => (
                <Link
                  key={rp.slug}
                  href={`/blogs/${rp.slug}`}
                  className="p-5 bg-white border border-[#E3DDD3] rounded-xl hover:border-primary/50 transition-all group"
                >
                  <span className="text-[10px] font-bold text-primary uppercase tracking-wider">
                    {rp.category}
                  </span>
                  <h4 className="text-base font-bold text-[#18191C] group-hover:text-primary transition-colors mt-1 mb-2 leading-snug">
                    {rp.title}
                  </h4>
                  <p className="text-xs text-[#5C5D61] line-clamp-2">{rp.excerpt}</p>
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
