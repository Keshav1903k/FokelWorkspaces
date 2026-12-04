"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search, Clock, ArrowRight, BookOpen, Calendar, User } from "lucide-react";
import { BLOG_POSTS, BlogPost } from "@/constants/blogs";

const CATEGORIES: ("All" | BlogPost["category"])[] = [
  "All",
  "Virtual Offices & GST",
  "Workspace Strategy",
  "Market Guides",
  "Commercial Real Estate",
];

export default function BlogsPage() {
  const [selectedCategory, setSelectedCategory] = useState<"All" | BlogPost["category"]>("All");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredPosts = BLOG_POSTS.filter((post) => {
    const matchesCat = selectedCategory === "All" || post.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      post.title.toLowerCase().includes(q) ||
      post.excerpt.toLowerCase().includes(q) ||
      post.category.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const featuredPost =
    selectedCategory === "All" && !searchQuery
      ? BLOG_POSTS.find((p) => p.featured) || BLOG_POSTS[0]
      : null;

  const gridPosts = featuredPost
    ? filteredPosts.filter((p) => p.slug !== featuredPost.slug)
    : filteredPosts;

  return (
    <div className="flex flex-col min-h-screen bg-[#FAF8F5]">
      {/* 1. Hero Header */}
      <section className="relative pt-20 pb-16 md:pt-24 md:pb-20 bg-[#121316] text-white border-b border-[#282A2E] overflow-hidden">
        <div className="container mx-auto px-6 max-w-7xl relative z-10">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 mb-4">
              <span className="w-6 h-px bg-primary" />
              <span className="text-xs font-semibold text-primary uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5" /> Officera Journal & Insights
              </span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-white leading-[1.12] mb-4">
              Workspace Guides, GST Compliance &{" "}
              <span className="text-primary">Market Insights</span>
            </h1>
            <p className="text-sm sm:text-base text-white/75 leading-relaxed max-w-2xl">
              Practical playbooks from India&apos;s commercial real estate and business registration advisors to help founders and enterprise teams lease smarter.
            </p>
          </div>
        </div>
      </section>

      {/* 2. Search & Category Filters */}
      <section className="border-b border-[#E3DDD3] bg-white sticky top-[65px] z-30">
        <div className="container mx-auto px-6 max-w-7xl py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                  selectedCategory === cat
                    ? "bg-[#18191C] text-white shadow-xs"
                    : "bg-[#F5F2EB] text-[#5C5D61] hover:bg-[#EAE4D9] hover:text-[#18191C]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search articles, GST, cities..."
              className="w-full bg-[#FAF8F5] border border-[#E3DDD3] rounded-lg pl-9 pr-3 py-2 text-xs text-[#18191C] placeholder:text-slate-400 focus:outline-none focus:border-primary transition-colors"
            />
          </div>
        </div>
      </section>

      {/* 3. Main Editorial Content */}
      <section className="py-12 md:py-16">
        <div className="container mx-auto px-6 max-w-7xl space-y-12">
          {/* Featured Article */}
          {featuredPost && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4 }}
            >
              <Link
                href={`/blogs/${featuredPost.slug}`}
                className="group grid grid-cols-1 lg:grid-cols-12 bg-white border border-[#E3DDD3] rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all"
              >
                <div className="lg:col-span-6 relative h-64 lg:h-auto min-h-[280px] overflow-hidden bg-slate-100">
                  <img
                    src={featuredPost.coverImage}
                    alt={featuredPost.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-4 left-4 bg-primary text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-sm shadow">
                    Featured Guide
                  </span>
                </div>
                <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#5C5D61] mb-3">
                      <span className="font-semibold text-primary">
                        {featuredPost.category}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {featuredPost.readTime}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" /> {featuredPost.publishedAt}
                      </span>
                    </div>

                    <h2 className="text-2xl sm:text-3xl font-bold text-[#18191C] group-hover:text-primary transition-colors leading-snug mb-4">
                      {featuredPost.title}
                    </h2>

                    <p className="text-sm text-[#5C5D61] leading-relaxed mb-6">
                      {featuredPost.excerpt}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-5 border-t border-[#E3DDD3]/70">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-[#F5F2EB] border border-[#E3DDD3] flex items-center justify-center text-primary">
                        <User className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-[#18191C]">
                          {featuredPost.author.name}
                        </p>
                        <p className="text-[11px] text-[#5C5D61]">
                          {featuredPost.author.role}
                        </p>
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary group-hover:translate-x-1 transition-transform">
                      Read Article <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            </motion.div>
          )}

          {/* Article Grid */}
          {gridPosts.length === 0 ? (
            <div className="text-center py-16 bg-white border border-[#E3DDD3] rounded-2xl">
              <BookOpen className="w-10 h-10 text-slate-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-[#18191C]">No matching articles found</h3>
              <p className="text-xs text-[#5C5D61] mt-1">
                Try clearing your search or selecting a different category.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {gridPosts.map((post, idx) => (
                <motion.div
                  key={post.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <Link
                    href={`/blogs/${post.slug}`}
                    className="group h-full flex flex-col bg-white border border-[#E3DDD3] rounded-2xl overflow-hidden shadow-xs hover:shadow-md hover:border-primary/40 transition-all"
                  >
                    <div className="relative h-48 bg-slate-100 overflow-hidden">
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <span className="absolute top-3 left-3 bg-white/95 backdrop-blur-xs text-[#18191C] text-[10px] font-bold px-2.5 py-1 rounded-sm border border-[#E3DDD3]">
                        {post.category}
                      </span>
                    </div>

                    <div className="p-6 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-2 text-[11px] text-[#5C5D61] mb-2.5">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> {post.publishedAt}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" /> {post.readTime}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-[#18191C] group-hover:text-primary transition-colors leading-snug mb-2.5">
                          {post.title}
                        </h3>

                        <p className="text-xs text-[#5C5D61] leading-relaxed line-clamp-3 mb-4">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-[#E3DDD3]/60 flex items-center justify-between text-xs">
                        <span className="font-medium text-[#18191C]">
                          {post.author.name}
                        </span>
                        <span className="font-semibold text-primary inline-flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          Read <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
