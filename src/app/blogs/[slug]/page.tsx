import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, List, Building2, ArrowRight } from "lucide-react";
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
    title: `${post.title} | Officera`,
    description: post.excerpt,
    alternates: {
      canonical: `/blogs/${post.slug}`,
    },
    openGraph: {
      title: `${post.title} | Officera`,
      description: post.excerpt,
      url: `/blogs/${post.slug}`,
      type: "article",
    },
  };
}

export default async function BlogDetailPage({ params }: BlogDetailPageProps) {
  const { slug } = await params;
  const post = BLOG_POSTS.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-10 md:py-14">
      <article className="container mx-auto px-6 max-w-6xl">
        {/* Back Link */}
        <Link
          href="/blogs"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C5D61] hover:text-primary transition-colors mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Blogs
        </Link>

        {/* Title & Meta Header */}
        <header className="space-y-3 mb-7 max-w-4xl">
          <span className="inline-block px-3 py-1 rounded-full bg-white border border-[#E3DDD3] text-[#18191C] text-[10px] font-bold tracking-wider uppercase">
            {post.badge}
          </span>
          <h1 className="text-2xl sm:text-4xl font-bold text-[#18191C] tracking-tight leading-[1.18]">
            {post.title}
          </h1>
          <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C5D61] pt-1">
            <span className="flex items-center gap-1.5 font-medium text-[#18191C]">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> {post.publishedAt}
            </span>
            <span>•</span>
            <span>{post.author}</span>
            <span>•</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" /> {post.readTime}
            </span>
          </div>
        </header>

        {/* Full-Width Rounded Property Cover Image */}
        <div className="rounded-2xl overflow-hidden border border-[#E3DDD3] mb-8 bg-white shadow-sm aspect-[21/9] max-h-[420px]">
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Two-Column Article Card (Sticky Table of Contents + Reading Column) */}
        <div className="bg-white border border-[#E3DDD3] rounded-2xl p-6 sm:p-10 shadow-xs">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Sidebar: Table of Contents */}
            <aside className="lg:col-span-4 lg:sticky lg:top-28">
              <div className="bg-[#FAF8F5] border border-[#E3DDD3]/80 rounded-xl p-5">
                <div className="flex items-center justify-between mb-4 pb-3 border-b border-[#E3DDD3]/70">
                  <span className="text-sm font-bold text-[#18191C]">
                    Table of Contents
                  </span>
                  <span className="w-7 h-7 rounded-md bg-white border border-[#E3DDD3] flex items-center justify-center text-[#5C5D61]">
                    <List className="w-4 h-4" />
                  </span>
                </div>

                <nav aria-label="Table of contents" className="space-y-3 text-xs">
                  {post.sections.map((section) => (
                    <div key={section.id} className="space-y-1.5">
                      <a
                        href={`#${section.id}`}
                        className="block font-semibold text-[#18191C] hover:text-primary transition-colors leading-snug"
                      >
                        {section.heading}
                      </a>
                      {section.subheadings && section.subheadings.length > 0 && (
                        <div className="pl-3 space-y-1.5 border-l border-[#E3DDD3]">
                          {section.subheadings.map((sub) => (
                            <a
                              key={sub.id}
                              href={`#${sub.id}`}
                              className="block text-[#5C5D61] hover:text-primary transition-colors leading-snug"
                            >
                              {sub.heading}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </nav>
              </div>
            </aside>

            {/* Right Main Reading Column */}
            <div className="lg:col-span-8 space-y-8">
              {/* Intro Paragraphs */}
              <div className="space-y-5">
                {post.intro.map((para, idx) => (
                  <p
                    key={idx}
                    className="text-base sm:text-[17px] text-[#3D3F44] leading-[1.75]"
                  >
                    {para}
                  </p>
                ))}
              </div>

              {/* Structured Sections */}
              {post.sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-28 space-y-4 pt-2"
                >
                  <h2 className="text-xl sm:text-2xl font-bold text-[#18191C] tracking-tight">
                    {section.heading}
                  </h2>

                  {section.paragraphs.map((para, pIdx) => (
                    <p
                      key={pIdx}
                      className="text-base text-[#3D3F44] leading-[1.75]"
                    >
                      {para}
                    </p>
                  ))}

                  {section.bullets && section.bullets.length > 0 && (
                    <ul className="space-y-2.5 pl-5 list-disc text-base text-[#3D3F44] leading-relaxed">
                      {section.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}

                  {section.subheadings && section.subheadings.length > 0 && (
                    <div className="space-y-5 pt-2">
                      {section.subheadings.map((sub) => (
                        <div
                          key={sub.id}
                          id={sub.id}
                          className="scroll-mt-28 space-y-2"
                        >
                          <h3 className="text-lg font-bold text-[#18191C]">
                            {sub.heading}
                          </h3>
                          {sub.paragraphs.map((sp, spIdx) => (
                            <p
                              key={spIdx}
                              className="text-base text-[#3D3F44] leading-[1.75]"
                            >
                              {sp}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              ))}

              {/* Subtle Workspace CTA */}
              <div className="mt-10 p-6 rounded-xl bg-[#FAF8F5] border border-[#E3DDD3] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-[#18191C] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    Explore Verified Spaces in {post.relatedCity}
                  </h3>
                  <p className="text-xs text-[#5C5D61] mt-1">
                    Compare transparent pricing and book a free guided workspace visit.
                  </p>
                </div>
                <Link
                  href={`/workspaces?city=${encodeURIComponent(post.relatedCity)}`}
                  className="px-5 py-2.5 bg-primary hover:bg-[#A93E1B] text-white text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 shrink-0"
                >
                  View Workspaces <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </article>
    </div>
  );
}
