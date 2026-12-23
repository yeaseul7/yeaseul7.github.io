import { existsSync } from "node:fs";
import { library, profileLinks } from "./src/data/navigation";
import { developmentTopics } from "./src/data/engineering";
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";
import starlightThemeNext from "starlight-theme-next";
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import { unified } from "@astrojs/markdown-remark";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";

export default defineConfig({
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex],
    }),
  },
  integrations: [
    starlight({
      credits: false,
      pagination: false,
      locales: { root: { label: "한국어", lang: "ko" } },
      lastUpdated: false,
      plugins: [starlightThemeNext()],
      customCss: ["./src/styles/custom.css"],
      components: {
        Head: "./src/components/SeoHead.astro",
        Footer: "./src/components/CommentsFooter.astro",
        LastUpdated: "./src/components/UpdatedAt.astro",
        PageFrame: "./src/components/BlogPageFrame.astro",
      },
      sidebar: [
        { label: "예슬의 숲", slug: "index" },
        {
          label: "게임 기획",
          collapsed: true,
          items: [{ autogenerate: { directory: "game" } }],
        },
        {
          label: library.development.label,
          collapsed: true,
          items: [
            { label: "전체 기록", slug: "blog" },
            { label: "학습 로드맵", slug: "roadmap" },
            ...developmentTopics
              .filter(({ directory }) =>
                existsSync(
                  new URL(`./src/content/docs/${directory}/`, import.meta.url),
                ),
              )
              .map(({ label, directory }) => ({
                label,
                collapsed: true,
                items: [{ autogenerate: { directory } }],
              })),
          ],
        },
        { label: library.retrospectives.label, slug: "retrospect" },
        library.exams,
        { label: "이예슬", items: profileLinks },
      ],
      social: [
        {
          href: "https://github.com/yeaseul7",
          icon: "github",
          label: "GitHub",
        },
        {
          href: "/#profile",
          icon: "information",
          label: "이력서 · 자기소개서",
        },
      ],
      title: "Sseong Dev",
      description:
        "Frontend 개발자 이예슬의 개발 블로그. React, TypeScript, Next.js를 주력으로 사용하며 웹 개발과 프론트엔드 기술에 대한 글을 공유합니다.",
      favicon: "/favicon.png",
      head: [
        {
          tag: "link",
          attrs: {
            rel: "sitemap",
            href: "/sitemap-index.xml",
          },
        },
        {
          tag: "meta",
          attrs: {
            name: "google-site-verification",
            content: "strh2kXWs-eYvP8zwz0bIZMLBThPA0mLKvxzYftfQ6k",
          },
        },
        {
          tag: "meta",
          attrs: {
            name: "naver-site-verification",
            content: "6724760dddce453fb49399f0a1133ab8c91d000f",
          },
        },
        {
          tag: "meta",
          attrs: {
            name: "keywords",
            content:
              "프론트엔드, Frontend, React, TypeScript, Next.js, 웹개발, 개발블로그, JavaScript, 개발자, 이예슬, 쎄옹블로그, 쎄옹 블로그, 쎄옹의 개발 블로그, 이예슬 블로그",
          },
        },
        {
          tag: "script",
          attrs: {
            async: true,
            src: "https://www.googletagmanager.com/gtag/js?id=G-CZD8XP5VE0",
          },
        },
        {
          tag: "script",
          content: `
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-CZD8XP5VE0');
          `,
        },
        {
          tag: "meta",
          attrs: {
            name: "google-adsense-account",
            content: "ca-pub-3760441216253528",
          },
        },
        {
          tag: "script",
          attrs: {
            async: true,
            src: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3760441216253528",
            crossorigin: "anonymous",
          },
        },
      ],
    }),
    mdx(),
    sitemap({
      filter: (page) => !new URL(page).pathname.startsWith("/secret/"),
      changefreq: "weekly",
      priority: 0.7,
      namespaces: {
        news: false,
        video: false,
        image: false,
        xhtml: true,
      },
    }),
  ],
  site: "https://yeaseul7.github.io/",
  trailingSlash: "always",
  outDir: "dist",
});
