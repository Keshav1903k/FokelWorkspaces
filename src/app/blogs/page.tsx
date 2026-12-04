"use client";

import Link from "next/link";
import { Calendar, ArrowRight } from "lucide-react";
import { BLOG_POSTS } from "@/constants/blogs";

export default function BlogsPage() {
  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      {/* 1. Clean Photo-Backed Hero Banner */}
      <section className="relative py-20 md:py-24 bg-[#18191C] text-white overflow-hidden">
        <img
          src="/images/properties/i-thum-tower-sector-62/image-1.jpg"
          alt="Commercial Workspace Insights"
          className="absolute inset-0 w-full h-full object-cover opacity-25"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#121316]/80 via-[#121316]/75 to-[#121316]/90" />

        <div className="container mx-auto px-6 max-w-7xl relative z-10 text-center">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white mb-3">
            Workspace &amp; Real Estate Insights
          </h1>
          <p className="text-sm sm:text-base text-white/80 max-w-xl mx-auto leading-relaxed">
            Practical guides, GST registration tips, and commercial office market trends across India.
          </p>
        </div>
      </section>

      {/* 2. Clean 3-Card Blogs Grid */}
      <section className="py-14 md:py-20">
        <div className="container mx-auto px-6 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {BLOG_POSTS.map((post) => (
              <Link
                key={post.slug}
                href={`/blogs/${post.slug}`}
                className="group bg-white border border-[#E3DDD3]/90 rounded-2xl p-4 shadow-[0_4px_20px_rgba(0,0,0,0.03)] hover:shadow-lg hover:border-primary/40 transition-all flex flex-col justify-between"
              >
                <div>
                  {/* Real Property Image with Pill Badge */}
                  <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-slate-100">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-[#18191C] text-[10px] font-bold tracking-wider uppercase px-3 py-1 rounded-full shadow-xs">
                      {post.badge}
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="px-2 pt-5 pb-2">
                    <h2 className="text-lg font-bold text-[#18191C] group-hover:text-primary transition-colors leading-snug line-clamp-2 mb-3">
                      {post.title}
                    </h2>

                    <div className="flex items-center gap-2 text-xs text-[#5C5D61] mb-3">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-medium text-[#18191C]">{post.publishedAt}</span>
                      <span>•</span>
                      <span>{post.author}</span>
                    </div>

                    <p className="text-sm text-[#5C5D61] leading-relaxed line-clamp-3">
                      {post.excerpt}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-2 pt-4 mt-4 border-t border-slate-100 flex items-center justify-between text-[11px] font-bold tracking-wider uppercase">
                  <span className="text-slate-400">{post.readTime}</span>
                  <span className="text-primary inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    READ ARTICLE <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
