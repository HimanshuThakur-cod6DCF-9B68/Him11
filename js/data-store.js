/**
 * Shared CMS Data Store for both the Public Portfolio and the CMS Admin Portal.
 * - Uses the local PowerShell CMS API (/api/content, /api/upload, /api/inquiries) when running via start-server.ps1.
 * - Uses Supabase for persistent hosted content and media when configured.
 * - Keeps browser drafts for the CMS only; public pages never read those drafts.
 */
(function (global) {
  const STORAGE_KEY = "himanshu_portfolio_cms_v2";

  const FALLBACK_CONTENT = {
    site: {
      brandName: "Himanshu Thakur",
      logoImage: "assets/brand-logo.png",
      brandMarkTop: "HT",
      brandMarkSub: "VISUALS",
      watermarkText: "HIM",
      tagline: "EXPECT THE UNEXPECTED — visuals that tell a story with emotions",
      copyright: "© 2026 Himanshu Thakur. All rights reserved.",
      originNote: "Made in India.",
      defaultTheme: "dark",
      ctaLabel: "Explore Work",
      ctaTarget: "#learn",
      socials: {
        youtube: "https://youtube.com",
        instagram: "https://instagram.com",
        x: "https://x.com",
        linkedin: "https://linkedin.com",
        facebook: "https://facebook.com"
      }
    },
    hero: {
      headline: "EXPECT THE *UNEXPECTED*",
      subtitle: "Visuals that tell a story with emotions.",
      videoUrl: "",
      audioUrl: "",
      image: "assets/hero-doc.jpg",
      imageAlt: "Himanshu Thakur — Filmmaker & Visual Storyteller",
      aboutTitle: "About Me",
      aboutText: "Hi, I’m Himanshu Thakur, a visual storyteller who believes in creating emotions, not just videos.\n\nWith a commerce background, I studied at Shemford School in Kashipur and P.N.G. P.G. College in Ramnagar. I also spent two years working in the corporate world, where I learned a lot—but I realized I wanted to build a life around work that felt more creative and meaningful.\n\nThat journey led me to video creation: a way to tell stories, connect with people, and make every frame feel something. I believe life can take unexpected turns, and that’s what makes the journey exciting.\n\nExpect the unexpected."
    },
    aboutSection: {
      eyebrow: "WHO I AM",
      heading: "Himanshu *Thakur*",
      bio: "I craft emotion-driven visual stories, documentaries, commercial brand films, and atmospheric original cinema rooted in real human experiences.",
      portraitImage: "assets/creator-studio.jpg",
      portraitBadge: "WHO I AM",
      name: "Himanshu Thakur",
      profession: "Filmmaker, Visual Storyteller & Video Editor",
      education: "Filmmaking & Visual Storytelling (Update your degree / institute in CMS → About Me)",
      skills: "Cinematic Documentaries, Short Form Reels, Explainers, Visual Storytelling, Shortfilms, Video Editing, Direction",
      work: "Commercial films & reels for 16+ brands (Hero, Himgiri, JJM Hospital, VibeSoft, The Billes, Devsthali) & Original Series: MASAAN"
    },
    formatsSection: {
      eyebrow: "HOW I TELL MY STORIES",
      heading: "How I tell my stories",
      items: [
        { id: "fmt-1", title: "CINEMATIC DOCUMENTARIES", description: "Atmospheric, character-driven documentaries capturing raw human truth and emotion.", image: "assets/hero-doc.jpg", expanded: false },
        { id: "fmt-2", title: "SHORT FORM", description: "High-retention reels and vertical edits built to move audiences in under 60 seconds.", image: "assets/creator-studio.jpg", expanded: true },
        { id: "fmt-4", title: "STORY TELLING", description: "Emotion-first visual narratives crafted for brands, creators, and cinema.", image: "assets/creator-studio.jpg", expanded: false },
        { id: "fmt-5", title: "SHORTFILMS", description: "Independent narrative cinema exploring folklore, suspense, and human psychology.", image: "assets/hero-doc.jpg", expanded: false }
      ]
    },
    metrics: {
      eyebrow: "PORTFOLIO IMPACT",
      primaryNumber: "16",
      primarySuffix: "+",
      rows: [
        { label: "BRANDS COLLABORATED WITH", value: "16+" },
        { label: "COMMERCIAL CAMPAIGNS", value: "6+" }
      ]
    },
    brandsSection: {
      eyebrow: "TRUSTED BY",
      heading: "Brands I have worked with",
      items: []
    },
    personalSection: {
      eyebrow: "WHAT I HAVE CREATED PERSONALLY",
      title: "MASAAN - SERIES",
      subtitle: "A Folk Horror / Psychological Thriller",
      genre: "Folk Horror, Supernatural Horror, Psychological Thriller, Mystery & Drama",
      videoUrl: "",
      posterImage: "assets/hero-doc.jpg",
      statusBadge: "ORIGINAL SERIES",
      description: "",
      ctaLabel: "▶ Watch Teaser",
      ctaUrl: "https://youtube.com"
    },
    coursesSection: {
      eyebrow: "COMMERCIAL WORK",
      heading: "Commercial work",
      subtitle: "Selected reels edits, brand campaigns, and commercial visual productions.",
      items: []
    },
    photoEssays: [],
    vibeSection: {
      eyebrow: "SEE WHAT'S BEHIND THE CAMERA",
      heading: "Behind the scene, making of video & bloopers",
      subtitle: "Behind the scene, making of video, bloopers, random stuff — unfiltered moments from every shoot.",
      photos: []
    },
    contactSection: {
      eyebrow: "CONTACT ME",
      heading: "Let's make something",
      brandsEmail: "brands@himanshuthakur.in",
      creatorsEmail: "creators@himanshuthakur.in",
      cards: [],
      openRoles: []
    },
    inquiries: []
  };

  let serverAvailable = null;
  let supabaseClientChecked = false;
  let supabaseClient = null;

  function getSupabaseClient() {
    if (supabaseClientChecked) return supabaseClient;
    supabaseClientChecked = true;

    const config = global.CMS_SUPABASE_CONFIG || {};
    const url = String(config.url || "").trim();
    const key = String(config.anonKey || "").trim();
    if (!url || !key || typeof global.supabase?.createClient !== "function") return null;

    supabaseClient = global.supabase.createClient(url, key);
    return supabaseClient;
  }

  function getConfig() {
    return global.CMS_SUPABASE_CONFIG || {};
  }

  function isAdminPage() {
    return /(?:^|\/)admin(?:\.html)?\/?$/i.test(window.location.pathname);
  }

  function cleanContent(content) {
    const safe = clone(content);
    delete safe.cmsSettings;
    delete safe.inquiries;
    return safe;
  }

  function clearLegacyCmsCredentials() {
    try {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (!cached) return;
      const raw = JSON.parse(cached);
      if (!raw.cmsSettings) return;
      delete raw.cmsSettings;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(raw));
    } catch {}
  }

  async function detectServer() {
    if (serverAvailable !== null) return serverAvailable;
    if (window.location.protocol === "file:") {
      serverAvailable = false;
      return false;
    }
    try {
      const res = await fetch("/api/health", { cache: "no-store" });
      serverAvailable = res.ok;
    } catch {
      serverAvailable = false;
    }
    return serverAvailable;
  }

  async function getBackendMode() {
    if (await detectServer()) return "server";
    return getSupabaseClient() ? "supabase" : "static";
  }

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  async function loadContent() {
    clearLegacyCmsCredentials();
    const hasServer = await detectServer();
    if (hasServer) {
      try {
        const res = await fetch("/api/content", { cache: "no-store" });
        if (res.ok) {
          const raw = await res.json();
          const data = cleanContent(raw);
          data.inquiries = Array.isArray(raw.inquiries) ? raw.inquiries : [];
          localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
          return data;
        }
      } catch (err) {
        console.warn("API fetch failed, falling back:", err);
      }
    }

    const client = getSupabaseClient();
    if (client) {
      const config = getConfig();
      try {
        const { data, error } = await client
          .from(config.contentTable || "portfolio_content")
          .select("content")
          .eq("id", config.contentId || "site")
          .maybeSingle();
        if (error) throw error;
        if (data?.content) {
          const content = cleanContent(data.content);
          content.inquiries = [];
          if (isAdminPage()) {
            const { data: authData } = await client.auth.getSession();
            if (authData.session?.user) {
              const { data: inquiries, error: inquiryError } = await client
                .from(config.inquiriesTable || "inquiries")
                .select("id,kind,subject,name,email,message,created_at")
                .order("created_at", { ascending: false });
              if (!inquiryError && Array.isArray(inquiries)) {
                content.inquiries = inquiries.map((entry) => ({
                  ...entry,
                  createdAt: entry.created_at
                }));
              }
            }
          }
          return content;
        }
      } catch (err) {
        console.warn("Supabase content read failed; loading the published JSON seed:", err);
      }
    }

    // Preserve existing browser drafts in the CMS so they can still be exported.
    // Never use a browser-local draft to render the public portfolio.
    if (isAdminPage()) {
      const cached = localStorage.getItem(STORAGE_KEY);
      if (cached) {
        try {
          const raw = JSON.parse(cached);
          const content = cleanContent(raw);
          content.inquiries = Array.isArray(raw.inquiries) ? raw.inquiries : [];
          return content;
        } catch {}
      }
    }

    try {
      const res = await fetch("data/cms-content.json", { cache: "no-store" });
      if (res.ok) {
        const raw = await res.json();
        const content = cleanContent(raw);
        content.inquiries = isAdminPage() && Array.isArray(raw.inquiries) ? raw.inquiries : [];
        return content;
      }
    } catch {}

    return clone(FALLBACK_CONTENT);
  }

  async function saveContent(content) {
    const hasServer = await detectServer();
    const safeContent = cleanContent(content);
    if (hasServer) {
      safeContent.inquiries = Array.isArray(content.inquiries) ? content.inquiries : [];
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(safeContent, null, 2)
      });
      if (!res.ok) {
        throw new Error("Server failed to save CMS content.");
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeContent));
      return { persistedTo: "server" };
    }

    const client = getSupabaseClient();
    if (client) {
      const { data: authData, error: authError } = await client.auth.getSession();
      if (authError) throw authError;
      if (!authData.session?.user) throw new Error("Sign in to the CMS before saving changes.");

      const config = getConfig();
      const { error } = await client
        .from(config.contentTable || "portfolio_content")
        .upsert(
          {
            id: config.contentId || "site",
            content: safeContent,
            updated_at: new Date().toISOString()
          },
          { onConflict: "id" }
        );
      if (error) throw error;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safeContent));
      return { persistedTo: "supabase" };
    }

    safeContent.inquiries = Array.isArray(content.inquiries) ? content.inquiries : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(safeContent));
    return { persistedTo: "localStorage" };
  }

  async function submitInquiry(entry) {
    const payload = {
      id: "inq-" + Date.now(),
      createdAt: new Date().toISOString(),
      ...entry
    };

    const hasServer = await detectServer();
    if (hasServer) {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (res.ok) return { persistedTo: "server", entry: payload };
    }

    const client = getSupabaseClient();
    if (client) {
      const config = getConfig();
      const { error } = await client.from(config.inquiriesTable || "inquiries").insert({
        id: payload.id,
        kind: payload.kind || "",
        subject: payload.subject || "",
        name: payload.name || "",
        email: payload.email || "",
        message: payload.message || "",
        created_at: payload.createdAt
      });
      if (error) throw error;
      return { persistedTo: "supabase", entry: payload };
    }

    const current = await loadContent();
    current.inquiries = [payload, ...(current.inquiries || [])];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    return { persistedTo: "localStorage", entry: payload };
  }

  async function uploadImage(file) {
    const hasServer = await detectServer();
    if (hasServer) {
      const res = await fetch("/api/upload-raw", {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "X-File-Name": encodeURIComponent(file.name)
        },
        body: file
      });
      if (!res.ok) throw new Error("The local server could not store this file.");
      const json = await res.json();
      return json.url;
    }

    const client = getSupabaseClient();
    if (!client) {
      throw new Error("Permanent media storage is not connected. Configure Supabase before uploading images, videos, or music.");
    }

    const { data: authData, error: authError } = await client.auth.getSession();
    if (authError) throw authError;
    if (!authData.session?.user) throw new Error("Sign in to the CMS before uploading media.");

    const config = getConfig();
    const safeName = String(file.name || "media").replace(/[^a-zA-Z0-9._-]+/g, "_");
    const objectPath = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${safeName}`;
    const bucket = client.storage.from(config.bucket || "portfolio-media");
    const { data, error } = await bucket.upload(objectPath, file, {
      upsert: false,
      contentType: file.type || "application/octet-stream"
    });
    if (error) throw error;

    const { data: publicData } = bucket.getPublicUrl(data.path);
    if (!publicData?.publicUrl) throw new Error("Storage saved the file but did not return a public URL.");
    return publicData.publicUrl;
  }

  async function deleteInquiry(id) {
    if (await detectServer()) return false;
    const client = getSupabaseClient();
    if (!client) return false;
    const config = getConfig();
    const { error } = await client
      .from(config.inquiriesTable || "inquiries")
      .delete()
      .eq("id", id);
    if (error) throw error;
    return true;
  }

  async function clearInquiries() {
    if (await detectServer()) return false;
    const client = getSupabaseClient();
    if (!client) return false;
    const config = getConfig();
    const { error } = await client
      .from(config.inquiriesTable || "inquiries")
      .delete()
      .neq("id", "");
    if (error) throw error;
    return true;
  }

  async function resetToFileDefaults() {
    localStorage.removeItem(STORAGE_KEY);
    const res = await fetch("data/cms-content.json", { cache: "no-store" });
    if (res.ok) {
      const defaults = await res.json();
      await saveContent(defaults);
      return defaults;
    }
    return clone(FALLBACK_CONTENT);
  }

  global.CmsStore = {
    detectServer,
    getBackendMode,
    getSupabaseClient,
    exportContent: (content) => cleanContent(content),
    signOut: async () => {
      const client = getSupabaseClient();
      if (client) await client.auth.signOut();
    },
    loadContent,
    saveContent,
    submitInquiry,
    uploadImage,
    deleteInquiry,
    clearInquiries,
    resetToFileDefaults,
    STORAGE_KEY
  };
})(window);
