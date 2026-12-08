"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Box, Button, CircularProgress, IconButton, InputAdornment, TextField, Typography } from "@mui/material";
import { ArrowBack, Close, DeleteOutline, EditOutlined, ImageOutlined, OpenInNew } from "@mui/icons-material";
import { toast } from "react-toastify";
import SideBar from "@/components/SideBar";
import PageTitle from "@/components/Dashboard/PageTitle";
import RichTextField from "@/components/Dashboard/RichTextField";
import { fieldSx } from "@/components/AuthFrame";
import { useAuth } from "@/context/AuthContext";
import { deletePost, listAllPosts, removeBlogFile, savePost, uploadBlogImage } from "@/lib/blog";
import { BLOG_STATUS, blogErrors, blogSlug, excerptFrom, formatPostDate, postSeo, readingMinutes, tagsFrom } from "@/lib/blogFormat";
import { prepareImage, UploadPrepError } from "@/lib/prepareUpload";

const ink = "#0A192F";
const muted = "#5C6B7A";
const primary = "#0D9AAC";
const accent = "#FF6B6B";

const EMPTY = {
  id: "",
  title: "",
  slug: "",
  excerpt: "",
  content: "",
  coverImage: "",
  coverPath: "",
  coverAlt: "",
  tags: "",
  author: "",
  metaTitle: "",
  metaDescription: "",
  status: BLOG_STATUS.draft,
};

const pill = { textTransform: "none", fontWeight: 700, borderRadius: 999, px: 2.25, boxShadow: "none" };

function siteOrigin() {
  if (typeof window !== "undefined") return window.location.origin;
  return "https://www.ilmdesk.com";
}

export default function BlogDesk() {
  const { state, ready } = useAuth();
  const router = useRouter();
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);

  const load = async () => {
    try {
      setPosts(await listAllPosts());
    } catch (error) {
      console.error(error);
      toast.error("Could not load posts.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!ready) return;
    if (!state.user) {
      router.replace("/auth");
      return;
    }
    if (state.user.role !== "owner") {
      router.replace("/dashboard");
      return;
    }
    load();
  }, [ready, state.user, router]);

  const remove = async (post) => {
    if (!window.confirm(`Delete "${post.title || "this post"}"? This cannot be undone.`)) return;
    try {
      await deletePost(post);
      setPosts((current) => current.filter((item) => item.id !== post.id));
      toast.success("Post deleted.");
    } catch (error) {
      console.error(error);
      toast.error("Could not delete this post.");
    }
  };

  if (editing) {
    return (
      <SideBar>
        <PostEditor
          initial={editing}
          others={posts}
          onClose={() => setEditing(null)}
          onSaved={async (id) => {
            await load();
            setEditing((current) => (current ? { ...current, id } : current));
          }}
        />
      </SideBar>
    );
  }

  const published = posts.filter((post) => post.status === BLOG_STATUS.published).length;

  return (
    <SideBar>
      <PageTitle
        eyebrow="Blog"
        title="Articles"
        body="Write articles for students and search engines. Published posts appear on the blog and on the home page. Until one is published, the site shows sample posts."
      />
      <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, flexWrap: "wrap", mb: 2 }}>
        <Button onClick={() => setEditing({ ...EMPTY, author: state.user?.name || "" })} sx={{ ...pill, bgcolor: primary, color: "#fff", "&:hover": { bgcolor: "#0A8494" } }}>
          New post
        </Button>
        {!loading ? (
          <Typography sx={{ color: muted, fontSize: 14 }}>
            {published} published · {posts.length - published} draft{posts.length - published === 1 ? "" : "s"}
          </Typography>
        ) : null}
      </Box>
      {loading ? (
        <Typography sx={{ color: muted }}>Loading…</Typography>
      ) : posts.length === 0 ? (
        <Box sx={{ bgcolor: "#fff", border: "1px dashed #C9D3D9", borderRadius: "16px", p: 3 }}>
          <Typography sx={{ fontWeight: 700, color: ink }}>No posts yet</Typography>
          <Typography sx={{ color: muted, mt: 0.5 }}>Your first published post replaces the sample posts on the site.</Typography>
        </Box>
      ) : (
        <Box sx={{ display: "grid", gap: 1 }}>
          {posts.map((post) => {
            const live = post.status === BLOG_STATUS.published;
            return (
              <Box key={post.id} sx={{ display: "flex", gap: 1.5, alignItems: "center", bgcolor: "#fff", border: "1px solid #E2E8EC", borderRadius: "16px", p: 1.25, flexWrap: { xs: "wrap", sm: "nowrap" } }}>
                <Box sx={{ width: 96, height: 64, borderRadius: "10px", overflow: "hidden", bgcolor: "#F0F3F5", flexShrink: 0, display: "grid", placeItems: "center" }}>
                  {post.coverImage ? <Box component="img" src={post.coverImage} alt="" sx={{ width: "100%", height: "100%", objectFit: "cover" }} /> : <ImageOutlined sx={{ color: "#9AA8B4" }} />}
                </Box>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                    <Typography sx={{ fontWeight: 700, color: ink }}>{post.title || "Untitled"}</Typography>
                    <Box sx={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.6, textTransform: "uppercase", borderRadius: 999, px: 1, py: 0.2, bgcolor: live ? "rgba(27, 127, 78, 0.1)" : "#F0F3F5", color: live ? "#1B7F4E" : muted }}>
                      {live ? "Published" : "Draft"}
                    </Box>
                  </Box>
                  <Typography sx={{ color: muted, fontSize: 13, mt: 0.35 }}>
                    {[live ? formatPostDate(post.publishedAt) : `Edited ${formatPostDate(post.updatedAt)}`, `${post.readMinutes || 1} min read`, `/blog/${post.slug}`].filter(Boolean).join(" · ")}
                  </Typography>
                </Box>
                <Box sx={{ display: "flex", gap: 0.5, flexShrink: 0, ml: { xs: "auto", sm: 0 } }}>
                  {live ? (
                    <IconButton aria-label="View on site" component="a" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer">
                      <OpenInNew sx={{ fontSize: 19 }} />
                    </IconButton>
                  ) : null}
                  <IconButton aria-label="Edit post" onClick={() => setEditing({ ...EMPTY, ...post, tags: (post.tags || []).join(", ") })}>
                    <EditOutlined sx={{ fontSize: 19 }} />
                  </IconButton>
                  <IconButton aria-label="Delete post" onClick={() => remove(post)} sx={{ color: accent }}>
                    <DeleteOutline sx={{ fontSize: 19 }} />
                  </IconButton>
                </Box>
              </Box>
            );
          })}
        </Box>
      )}
    </SideBar>
  );
}

function Counter({ value, max }) {
  const length = String(value || "").length;
  return (
    <Typography component="span" sx={{ fontSize: 12, color: length > max ? accent : muted }}>
      {length}/{max}
    </Typography>
  );
}

function PostEditor({ initial, others, onClose, onSaved }) {
  const [post, setPost] = useState(initial);
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.id && initial.slug));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState("");
  const [uploading, setUploading] = useState(false);
  const [replacedCover, setReplacedCover] = useState([]);

  const patch = (next) => setPost((current) => ({ ...current, ...next }));
  const seo = useMemo(() => postSeo({ ...post, excerpt: post.excerpt || excerptFrom(post.content) }), [post]);
  const live = post.status === BLOG_STATUS.published;
  const minutes = readingMinutes(post.content);

  const setTitle = (title) => patch(slugTouched ? { title } : { title, slug: blogSlug(title) });

  const addCover = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setUploading(true);
      const prepared = await prepareImage(file, "cover");
      const stored = await uploadBlogImage(prepared);
      if (post.coverPath) setReplacedCover((current) => [...current, post.coverPath]);
      patch({ coverImage: stored.url, coverPath: stored.path, coverAlt: post.coverAlt || post.title });
    } catch (error) {
      console.error(error);
      toast.error(error instanceof UploadPrepError ? error.message : "The cover could not be uploaded.");
    } finally {
      setUploading(false);
    }
  };

  const addInlineImage = async (file) => {
    try {
      const prepared = await prepareImage(file, "lesson");
      const stored = await uploadBlogImage(prepared);
      return stored.url;
    } catch (error) {
      console.error(error);
      toast.error(error instanceof UploadPrepError ? error.message : "This image could not be added.");
      return "";
    }
  };

  const save = async (status) => {
    const next = { ...post, status, slug: blogSlug(post.slug || post.title), tags: tagsFrom(post.tags) };
    const found = blogErrors(next, others);
    setErrors(found);
    if (Object.keys(found).length) {
      toast.error(Object.values(found)[0]);
      return;
    }
    try {
      setSaving(status);
      const id = await savePost(post.id, next);
      await Promise.all(replacedCover.filter((path) => path !== next.coverPath).map((path) => removeBlogFile(path).catch(() => {})));
      setReplacedCover([]);
      setPost({ ...next, id, tags: next.tags.join(", ") });
      setSlugTouched(true);
      toast.success(status === BLOG_STATUS.published ? "Post published." : "Draft saved.");
      await onSaved(id);
    } catch (error) {
      console.error(error);
      toast.error(error.message || "Could not save this post.");
    } finally {
      setSaving("");
    }
  };

  return (
    <Box>
      <Button onClick={onClose} startIcon={<ArrowBack />} sx={{ textTransform: "none", fontWeight: 700, color: ink, mb: 1.5, px: 0 }}>
        All posts
      </Button>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", lg: "minmax(0, 1fr) 340px" }, alignItems: "start" }}>
        <Box sx={{ bgcolor: "#fff", borderRadius: "22px", borderTop: `3px solid ${primary}`, p: { xs: 2, md: 3 }, display: "grid", gap: 2 }}>
          <TextField
            fullWidth
            variant="standard"
            placeholder="Post title"
            value={post.title}
            error={Boolean(errors.title)}
            helperText={errors.title || " "}
            onChange={(event) => setTitle(event.target.value)}
            inputProps={{ maxLength: 120, "aria-label": "Post title" }}
            InputProps={{ disableUnderline: true, sx: { fontSize: { xs: 26, md: 34 }, fontWeight: 700, letterSpacing: -0.6, color: ink } }}
          />
          <TextField
            size="small"
            label="Link"
            value={post.slug}
            error={Boolean(errors.slug)}
            helperText={errors.slug || `${siteOrigin()}/blog/${post.slug || "your-post"}`}
            onChange={(event) => {
              setSlugTouched(true);
              patch({ slug: event.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") });
            }}
            InputProps={{ startAdornment: <InputAdornment position="start">/blog/</InputAdornment> }}
            sx={fieldSx}
          />

          <Box>
            <Typography sx={{ fontWeight: 700, color: ink, mb: 1 }}>Cover image</Typography>
            {post.coverImage ? (
              <Box sx={{ position: "relative", borderRadius: "16px", overflow: "hidden", border: "1px solid #E2E8EC" }}>
                <Box component="img" src={post.coverImage} alt={post.coverAlt || ""} sx={{ width: "100%", aspectRatio: "1200 / 630", objectFit: "cover", display: "block" }} />
                <IconButton
                  aria-label="Remove cover"
                  onClick={() => {
                    if (post.coverPath) setReplacedCover((current) => [...current, post.coverPath]);
                    patch({ coverImage: "", coverPath: "" });
                  }}
                  sx={{ position: "absolute", top: 8, right: 8, bgcolor: "#fff", "&:hover": { bgcolor: "#fff" } }}
                >
                  <Close sx={{ fontSize: 18 }} />
                </IconButton>
              </Box>
            ) : (
              <Button component="label" disabled={uploading} sx={{ width: "100%", border: "1px dashed #C9D3D9", borderRadius: "16px", py: 4, textTransform: "none", color: muted, flexDirection: "column", gap: 0.5 }}>
                {uploading ? <CircularProgress size={22} /> : <ImageOutlined />}
                <Box component="span" sx={{ fontWeight: 700, color: ink }}>{uploading ? "Uploading…" : "Add a cover image"}</Box>
                <Box component="span" sx={{ fontSize: 13 }}>Landscape, about 1200×630. Used on the blog and in link previews.</Box>
                <input hidden type="file" accept="image/*" onChange={addCover} />
              </Button>
            )}
            {post.coverImage ? (
              <TextField size="small" fullWidth label="Cover description (alt text)" value={post.coverAlt} onChange={(event) => patch({ coverAlt: event.target.value })} inputProps={{ maxLength: 140 }} sx={{ ...fieldSx, mt: 1 }} />
            ) : null}
          </Box>

          <Box>
            <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", mb: 1 }}>
              <Typography sx={{ fontWeight: 700, color: ink }}>Article</Typography>
              <Typography sx={{ color: muted, fontSize: 13 }}>{minutes} min read</Typography>
            </Box>
            <RichTextField value={post.content} onChange={(content) => patch({ content })} onAddImage={addInlineImage} placeholder="Write the article. Use H2 and H3 for sections: search engines read them as the outline." />
            {errors.content ? <Typography sx={{ color: accent, fontSize: 13, mt: 0.75 }}>{errors.content}</Typography> : null}
          </Box>

          <TextField
            fullWidth
            multiline
            minRows={2}
            label="Excerpt"
            placeholder={excerptFrom(post.content) || "A one or two sentence summary shown on the blog list."}
            value={post.excerpt}
            onChange={(event) => patch({ excerpt: event.target.value })}
            helperText={<Counter value={post.excerpt} max={220} />}
            inputProps={{ maxLength: 260 }}
            sx={fieldSx}
          />
        </Box>

        <Box sx={{ display: "grid", gap: 2, position: { lg: "sticky" }, top: { lg: 24 } }}>
          <Box sx={{ bgcolor: "#fff", borderRadius: "22px", p: 2.5 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: muted }}>Status</Typography>
            <Typography sx={{ fontWeight: 700, color: live ? "#1B7F4E" : ink, fontSize: 18, mt: 0.5 }}>{live ? "Published" : "Draft"}</Typography>
            <Typography sx={{ color: muted, fontSize: 13, mt: 0.25 }}>
              {live ? "Visible on the blog. Saving updates it." : "Only you can see a draft."}
            </Typography>
            <Box sx={{ display: "grid", gap: 1, mt: 2 }}>
              <Button disabled={Boolean(saving) || uploading} onClick={() => save(BLOG_STATUS.published)} sx={{ ...pill, py: 1, bgcolor: primary, color: "#fff", "&:hover": { bgcolor: "#0A8494" } }}>
                {saving === BLOG_STATUS.published ? "Publishing…" : live ? "Update post" : "Publish"}
              </Button>
              <Button disabled={Boolean(saving) || uploading} onClick={() => save(BLOG_STATUS.draft)} sx={{ ...pill, py: 1, color: ink, border: "1px solid #C9D3D9" }}>
                {saving === BLOG_STATUS.draft ? "Saving…" : live ? "Unpublish to draft" : "Save draft"}
              </Button>
              {live && post.slug ? (
                <Button component="a" href={`/blog/${post.slug}`} target="_blank" rel="noreferrer" endIcon={<OpenInNew sx={{ fontSize: 16 }} />} sx={{ ...pill, color: primary }}>
                  View on site
                </Button>
              ) : null}
            </Box>
          </Box>

          <Box sx={{ bgcolor: "#fff", borderRadius: "22px", p: 2.5, display: "grid", gap: 1.5 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: muted }}>Details</Typography>
            <TextField size="small" label="Author" value={post.author} onChange={(event) => patch({ author: event.target.value })} inputProps={{ maxLength: 60 }} sx={fieldSx} />
            <TextField size="small" label="Tags" placeholder="MDCAT, Chemistry" helperText="Separate with commas. Up to 8." value={post.tags} onChange={(event) => patch({ tags: event.target.value })} sx={fieldSx} />
          </Box>

          <Box sx={{ bgcolor: "#fff", borderRadius: "22px", p: 2.5, display: "grid", gap: 1.5 }}>
            <Typography sx={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, textTransform: "uppercase", color: muted }}>Search engine (SEO)</Typography>
            <TextField
              size="small"
              label="SEO title"
              placeholder={post.title || "Defaults to the post title"}
              value={post.metaTitle}
              onChange={(event) => patch({ metaTitle: event.target.value })}
              helperText={<Counter value={post.metaTitle || post.title} max={60} />}
              sx={fieldSx}
            />
            <TextField
              size="small"
              multiline
              minRows={3}
              label="Meta description"
              placeholder="Defaults to the excerpt"
              value={post.metaDescription}
              error={Boolean(errors.metaDescription)}
              onChange={(event) => patch({ metaDescription: event.target.value })}
              helperText={errors.metaDescription || <Counter value={post.metaDescription || seo.description} max={160} />}
              sx={fieldSx}
            />
            <Box sx={{ border: "1px solid #E2E8EC", borderRadius: "14px", p: 1.5, bgcolor: "#FBFCFD" }}>
              <Typography sx={{ fontSize: 11, color: muted, fontWeight: 700, letterSpacing: 0.8, mb: 0.75 }}>GOOGLE PREVIEW</Typography>
              <Typography sx={{ fontSize: 12, color: "#202124" }} noWrap>
                {siteOrigin().replace(/^https?:\/\//, "")} › blog › {post.slug || "your-post"}
              </Typography>
              <Typography sx={{ fontSize: 17, color: "#1a0dab", lineHeight: 1.3, mt: 0.25, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                {seo.title} | Ilmdesk
              </Typography>
              <Typography sx={{ fontSize: 13, color: "#4d5156", lineHeight: 1.45, mt: 0.25, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                {seo.description || "Add an excerpt or a meta description."}
              </Typography>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
}
