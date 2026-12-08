import { addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, query, updateDoc, where } from "firebase/firestore";
import { deleteObject, getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { db, storage } from "@/firebase";
import { BLOG_STATUS, blogSlug, excerptFrom, readingMinutes, sortPosts, tagsFrom } from "@/lib/blogFormat";
import { SAMPLE_POSTS } from "@/lib/blogSamples";

const BLOGS = "Blogs";

function rows(snapshot) {
  return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
}

export async function listPublishedPosts() {
  const snapshot = await getDocs(query(collection(db, BLOGS), where("status", "==", BLOG_STATUS.published)));
  return sortPosts(rows(snapshot));
}

/**
 * Posts for the public site. While nothing is published (or the read fails),
 * the sample posts keep the blog from looking empty.
 */
export async function listPublicPosts() {
  try {
    const posts = await listPublishedPosts();
    if (posts.length) return { posts, samples: false };
  } catch (error) {
    console.error(error);
  }
  return { posts: SAMPLE_POSTS, samples: true };
}

export async function findPublicPost(slug) {
  const clean = String(slug || "").trim();
  if (!clean) return null;
  try {
    const snapshot = await getDocs(
      query(collection(db, BLOGS), where("status", "==", BLOG_STATUS.published), where("slug", "==", clean), limit(1))
    );
    if (!snapshot.empty) return { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
  } catch (error) {
    console.error(error);
  }
  return SAMPLE_POSTS.find((post) => post.slug === clean) || null;
}

export async function listAllPosts() {
  return sortPosts(rows(await getDocs(collection(db, BLOGS))));
}

export async function getPost(id) {
  const snap = await getDoc(doc(db, BLOGS, id));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

function payloadFrom(post, existing) {
  const content = String(post.content || "").trim();
  const status = post.status === BLOG_STATUS.published ? BLOG_STATUS.published : BLOG_STATUS.draft;
  const now = new Date();
  const data = {
    title: String(post.title || "").trim(),
    slug: blogSlug(post.slug || post.title),
    excerpt: String(post.excerpt || "").trim() || excerptFrom(content),
    content,
    coverImage: post.coverImage || "",
    coverPath: post.coverPath || "",
    coverAlt: String(post.coverAlt || "").trim(),
    tags: tagsFrom(post.tags),
    author: String(post.author || "").trim() || "Ilmdesk",
    metaTitle: String(post.metaTitle || "").trim(),
    metaDescription: String(post.metaDescription || "").trim(),
    status,
    readMinutes: readingMinutes(content),
    updatedAt: now,
  };
  if (status === BLOG_STATUS.published) data.publishedAt = existing?.publishedAt || now;
  return data;
}

export async function savePost(id, post) {
  if (id) {
    const existing = await getPost(id);
    await updateDoc(doc(db, BLOGS, id), payloadFrom(post, existing));
    return id;
  }
  const created = await addDoc(collection(db, BLOGS), { ...payloadFrom(post, null), createdAt: new Date() });
  return created.id;
}

export async function deletePost(post) {
  if (post?.coverPath) await removeBlogFile(post.coverPath).catch((error) => console.error(error));
  await deleteDoc(doc(db, BLOGS, post.id));
}

export async function uploadBlogImage(file) {
  const safeName = (file.name || "image").replace(/[^\w.\- ]+/g, "");
  const path = `BlogImages/${Date.now().toString(36)}-${safeName}`;
  const storageRef = ref(storage, path);
  await uploadBytes(storageRef, file, { contentType: file.type });
  return { path, url: await getDownloadURL(storageRef) };
}

export async function removeBlogFile(path) {
  if (!path || !path.startsWith("BlogImages/")) return;
  await deleteObject(ref(storage, path));
}
