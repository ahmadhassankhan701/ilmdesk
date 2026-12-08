"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Box, Collapse, Skeleton, Typography } from "@mui/material";
import { ExpandMore } from "@mui/icons-material";
import { usePathname, useRouter } from "next/navigation";
import { ink, muted, primary, primaryHover } from "@/lib/brand";
import { pageBackground, pageColumnSx } from "@/lib/pageColumn";
import PageTrail from "@/components/PageTrail";
import LegacyClassRedirect from "@/components/Classes/LegacyClassRedirect";
import { resolveModulePath } from "@/lib/classCatalog";
import { chapterAnchor, classAnchor, lessonPath, modulePath, subjectPath } from "@/lib/classPath";

function timeOf(value) {
  return value?.toMillis?.() || value?.getTime?.() || Number(value) || 0;
}

function byCreated(items) {
  return [...items].sort((a, b) => timeOf(a.createdAt) - timeOf(b.createdAt) || String(a.name || "").localeCompare(String(b.name || "")));
}

export function ModuleChaptersPage({ classSlug, subjectSlug, moduleSlug }) {
  const router = useRouter();
  const pathname = usePathname();
  const [catalog, setCatalog] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [openChapters, setOpenChapters] = useState(() => new Set());

  useEffect(() => {
    let active = true;

    (async () => {
      if (!classSlug || !subjectSlug || !moduleSlug) {
        if (active) {
          setCatalog(null);
          setFailed(false);
          setLoading(false);
        }
        return;
      }

      setLoading(true);
      setFailed(false);
      try {
        const found = await resolveModulePath(classSlug, subjectSlug, moduleSlug);
        if (!active) return;
        if (!found) {
          setCatalog(null);
          return;
        }
        const canonical = modulePath(found.classItem, found.classes, found.subject, found.subjects, found.module, found.modules);
        if (decodeURI(pathname) !== canonical) router.replace(canonical);
        const chapters = byCreated(found.chapters);
        const topics = found.topics;
        setCatalog({
          ...found,
          chapters: chapters.map((chapter) => ({
            ...chapter,
            chapterId: chapter.id,
            chapterName: chapter.name || "Chapter",
            anchor: chapterAnchor(chapter, chapters),
            topics: byCreated(topics.filter((topic) => topic.chapterID === chapter.id)),
          })),
        });
      } catch (error) {
        console.error("Error fetching chapters and topics:", error);
        if (active) {
          setCatalog(null);
          setFailed(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [classSlug, subjectSlug, moduleSlug, pathname, router]);

  useEffect(() => {
    if (!catalog) return;
    // A link to #chapter-anchor opens that chapter. With no anchor, every chapter starts closed.
    const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (!id) return;
    const target = catalog.chapters.find((chapter) => chapter.anchor === id);
    if (!target) return;
    setOpenChapters(new Set([target.chapterId]));
    window.requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }));
  }, [catalog]);

  const toggleChapter = (chapterId) => {
    setOpenChapters((current) => {
      const next = new Set(current);
      if (next.has(chapterId)) next.delete(chapterId);
      else next.add(chapterId);
      return next;
    });
  };

  const place = catalog
    ? {
        moduleName: catalog.module.name || "Module",
        subjectName: catalog.subject.name || "Subject",
      }
    : null;
  const chapters = catalog?.chapters || [];
  const allOpen = chapters.length > 0 && chapters.every((chapter) => openChapters.has(chapter.chapterId));
  const trail = catalog
    ? [
        { label: "Classes", href: "/classes" },
        { label: catalog.classItem.name || "Class", href: `/classes#${classAnchor(catalog.classItem, catalog.classes)}` },
        { label: catalog.subject.name || "Subject", href: subjectPath(catalog.classItem, catalog.classes, catalog.subject, catalog.subjects) },
        { label: catalog.module.name || "Module" },
      ]
    : [
        { label: "Classes", href: "/classes" },
        { label: "Module" },
      ];

  return (
    <Box sx={{ bgcolor: pageBackground, color: ink, pt: { xs: "96px", md: "112px" }, pb: { xs: 8, md: 12 } }}>
      <Box sx={pageColumnSx}>
        <Box
          sx={{
            borderRadius: { xs: "24px", md: "32px" },
            background: "linear-gradient(145deg, #0A192F 0%, #071322 55%, #123044 100%)",
            px: { xs: 3, sm: 4.5, md: 6 },
            py: { xs: 5, md: 7 },
          }}
        >
          <Typography
            component="p"
            sx={{
              color: "#fff",
              border: "1px solid rgba(255,255,255,0.16)",
              borderRadius: 999,
              px: 1.5,
              py: 0.4,
              fontSize: 12,
              letterSpacing: 0.6,
              mb: 2.5,
              width: "fit-content",
            }}
          >
            Chapters
          </Typography>
          <Typography
            component="h1"
            sx={{
              color: "#fff",
              fontWeight: 700,
              letterSpacing: -1.4,
              lineHeight: 1.05,
              fontSize: { xs: 40, sm: 52, md: 64 },
              maxWidth: 720,
            }}
          >
            {place?.moduleName || "Choose a module"}
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.72)", fontSize: 17, lineHeight: 1.65, maxWidth: 520, mt: 2.5 }}>
            {place
              ? `Chapters inside ${place.subjectName}. Open a topic to study.`
              : "Pick a module from the subject to see its chapters."}
          </Typography>
          <PageTrail onDark items={loading ? [{ label: "Classes", href: "/classes" }, { label: "Module" }] : trail} />
        </Box>

        {loading ? (
          <Box sx={{ mt: 3, display: "grid", gap: 1.5 }}>
            {[0, 1, 2].map((tile) => (
              <Skeleton key={tile} variant="rounded" height={148} sx={{ borderRadius: "22px", bgcolor: "rgba(10, 25, 47, 0.08)" }} />
            ))}
          </Box>
        ) : failed ? (
          <Box sx={{ mt: 3, bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "24px", p: { xs: 3, md: 4 } }}>
            <Typography sx={{ fontWeight: 700, fontSize: 22 }}>Chapters could not be loaded</Typography>
            <Typography sx={{ color: muted, mt: 1 }}>Refresh the page and try again.</Typography>
          </Box>
        ) : !place ? (
          <Box sx={{ mt: 3, bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "24px", p: { xs: 3, md: 4 } }}>
            <Typography sx={{ fontWeight: 700, fontSize: 22 }}>This module is not on the syllabus</Typography>
            <Typography
              component={Link}
              href="/classes"
              sx={{ display: "inline-block", color: primary, fontWeight: 600, mt: 1.5, textDecoration: "none", "&:hover": { color: primaryHover } }}
            >
              Back to classes
            </Typography>
          </Box>
        ) : chapters.length === 0 ? (
          <Box sx={{ mt: 3, bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "24px", p: { xs: 3, md: 4 } }}>
            <Typography sx={{ fontWeight: 700, fontSize: 22 }}>No chapters yet</Typography>
            <Typography sx={{ color: muted, mt: 1 }}>Topics will show here once a chapter is published.</Typography>
          </Box>
        ) : (
          <Box sx={{ mt: { xs: 3, md: 4 } }}>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 2, mb: 1.5, flexWrap: "wrap" }}>
              <Typography sx={{ color: muted, fontSize: 14 }}>
                {chapters.length === 1 ? "1 chapter" : `${chapters.length} chapters`} · open a chapter to see its topics
              </Typography>
              <Box
                component="button"
                type="button"
                onClick={() => setOpenChapters(allOpen ? new Set() : new Set(chapters.map((chapter) => chapter.chapterId)))}
                sx={{ border: 0, bgcolor: "transparent", color: primary, font: "inherit", fontWeight: 700, fontSize: 14, cursor: "pointer", p: 0, "&:hover": { color: primaryHover } }}
              >
                {allOpen ? "Collapse all" : "Expand all"}
              </Box>
            </Box>
            <Box sx={{ display: "grid", gap: 1.25 }}>
              {chapters.map((chapter, index) => {
                const open = openChapters.has(chapter.chapterId);
                const panelId = `chapter-panel-${chapter.chapterId}`;
                return (
                  <Box
                    id={chapter.anchor}
                    key={chapter.chapterId}
                    sx={{
                      bgcolor: "#fff",
                      border: "1px solid",
                      borderColor: open ? "rgba(13, 154, 172, 0.45)" : "#E2E8EC",
                      borderRadius: "20px",
                      overflow: "hidden",
                      scrollMarginTop: { xs: "96px", md: "120px" },
                      boxShadow: open ? "0 10px 30px rgba(10, 25, 47, 0.06)" : "none",
                      transition: "border-color 160ms ease, box-shadow 160ms ease",
                    }}
                  >
                    <Box
                      component="button"
                      type="button"
                      aria-expanded={open}
                      aria-controls={panelId}
                      onClick={() => toggleChapter(chapter.chapterId)}
                      sx={{
                        width: "100%",
                        display: "flex",
                        alignItems: "center",
                        gap: { xs: 1.5, md: 2 },
                        textAlign: "left",
                        border: 0,
                        bgcolor: "transparent",
                        font: "inherit",
                        color: ink,
                        cursor: "pointer",
                        px: { xs: 2, md: 2.75 },
                        py: { xs: 1.75, md: 2.1 },
                        "&:hover": { bgcolor: "rgba(13, 154, 172, 0.04)" },
                      }}
                    >
                      <Box
                        sx={{
                          width: { xs: 40, md: 46 },
                          height: { xs: 40, md: 46 },
                          borderRadius: "14px",
                          flexShrink: 0,
                          display: "grid",
                          placeItems: "center",
                          fontWeight: 700,
                          fontSize: { xs: 15, md: 17 },
                          bgcolor: open ? primary : "rgba(13, 154, 172, 0.1)",
                          color: open ? "#fff" : primary,
                          transition: "background-color 160ms ease, color 160ms ease",
                        }}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </Box>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography sx={{ fontWeight: 700, fontSize: { xs: 17, md: 20 }, letterSpacing: -0.3, lineHeight: 1.25 }}>
                          {chapter.chapterName}
                        </Typography>
                        <Typography sx={{ color: muted, fontSize: 13, mt: 0.25 }}>
                          {chapter.topics.length === 0 ? "No topics yet" : chapter.topics.length === 1 ? "1 topic" : `${chapter.topics.length} topics`}
                        </Typography>
                      </Box>
                      <ExpandMore
                        sx={{
                          flexShrink: 0,
                          color: open ? primary : muted,
                          transform: open ? "rotate(180deg)" : "none",
                          transition: "transform 200ms ease",
                        }}
                      />
                    </Box>
                    <Collapse in={open} timeout={220} unmountOnExit>
                      <Box id={panelId} role="region" aria-label={`${chapter.chapterName} topics`} sx={{ borderTop: "1px solid #E2E8EC", py: 0.5 }}>
                        {chapter.topics.length === 0 ? (
                          <Typography sx={{ color: muted, px: { xs: 2.5, md: 3 }, py: 2 }}>Topics will show here once they are published.</Typography>
                        ) : (
                          chapter.topics.map((topic, topicIndex) => (
                            <Box
                              key={topic.id}
                              component={Link}
                              href={lessonPath({
                                classItem: catalog.classItem,
                                classes: catalog.classes,
                                subject: catalog.subject,
                                subjects: catalog.subjects,
                                module: catalog.module,
                                modules: catalog.modules,
                                chapter,
                                chapters: catalog.chapters,
                                topic,
                                topics: chapter.topics,
                              })}
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1.5,
                                px: { xs: 2, md: 2.75 },
                                py: 1.35,
                                mx: { xs: 0.5, md: 1 },
                                borderRadius: "12px",
                                textDecoration: "none",
                                color: ink,
                                "&:hover": { bgcolor: "rgba(13, 154, 172, 0.07)" },
                                "&:hover .topic-open": { transform: "translateX(3px)" },
                              }}
                            >
                              <Typography sx={{ color: muted, fontSize: 13, fontWeight: 700, width: { xs: 36, md: 46 }, flexShrink: 0, textAlign: "center", fontVariantNumeric: "tabular-nums" }}>
                                {index + 1}.{topicIndex + 1}
                              </Typography>
                              <Typography sx={{ fontWeight: 600, fontSize: 15.5, flex: 1, minWidth: 0 }}>{topic.name}</Typography>
                              <Typography className="topic-open" sx={{ color: primary, fontWeight: 600, fontSize: 14, flexShrink: 0, transition: "transform 160ms ease" }}>
                                Open →
                              </Typography>
                            </Box>
                          ))
                        )}
                      </Box>
                    </Collapse>
                  </Box>
                );
              })}
            </Box>
          </Box>
        )}
      </Box>
    </Box>
  );
}

export default function Page() {
  return <LegacyClassRedirect kind="module" />;
}
