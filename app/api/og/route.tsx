// Share images (1200×630) for every page, drawn from the database.
// /api/og?path=/projects/meridian picks the layout by route; see the concept board's OG row.
import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { supabase } from "@/lib/supabase";
import { previewFromMarkdown } from "@/lib/plainText";

export const runtime = "nodejs";

const W = 1200;
const H = 630;
const C = {
  bg: "#101010",
  text: "#EDECE6",
  muted: "#ADADA2",
  soft: "#D6D5CE",
  surface: "#161615",
  line: "#232420",
};

const SECTIONS: Record<string, { name: string; line: string }> = {
  "/projects": {
    name: "Projects",
    line: "Full-stack web apps, AI tools and hackathon builds, with write-ups, live links and source code.",
  },
  "/writing": { name: "Writing", line: "Notes on code, building products and hackathons." },
  "/about": {
    name: "About",
    line: "Background, timeline of work, volunteering and hackathon wins, and the tools he builds with.",
  },
};

let fontCache: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 800; style: "normal" }[]> | null = null;
function fonts() {
  fontCache ??= Promise.all(
    ([400, 600, 800] as const).map(async (weight) => ({
      name: "Nunito",
      data: await readFile(join(process.cwd(), "lib/og/fonts", `Nunito-${weight}.ttf`)),
      weight,
      style: "normal" as const,
    })),
  );
  return fontCache;
}

type Picture = { src: string; tall: boolean };

// Width and height from a PNG or JPEG header; the renderer reads only these two formats reliably.
function size(buf: Buffer): { w: number; h: number } | null {
  if (buf.length > 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) return null;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
        return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
      }
      i += 2 + len;
    }
  }
  return null;
}

// At build time nobody is waiting and many pictures download at once, so allow
// longer and try again: a miss here would be saved as a card without its picture.
const BUILDING = process.env.NEXT_PHASE === "phase-production-build";

async function picture(
  url: string | null | undefined,
  tries = BUILDING ? 2 : 1,
): Promise<Picture | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(BUILDING ? 25000 : 5000) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    const dims = size(buf);
    if (!dims) return null;
    const type = buf[0] === 0x89 ? "image/png" : "image/jpeg";
    return { src: `data:${type};base64,${buf.toString("base64")}`, tall: dims.h > dims.w };
  } catch {
    if (tries > 1) return picture(url, tries - 1);
    console.error("Share image: could not load", url);
    return null;
  }
}

async function localPicture(file: string): Promise<Picture> {
  const buf = await readFile(join(process.cwd(), "public", file));
  return { src: `data:image/png;base64,${buf.toString("base64")}`, tall: true };
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: W,
        height: H,
        padding: 64,
        display: "flex",
        background: C.bg,
        color: C.text,
        fontFamily: "Nunito",
      }}
    >
      {children}
    </div>
  );
}

const Mark = () => (
  <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: -0.5 }}>Eyitayo Obembe</div>
);
const Url = ({ path }: { path: string }) => (
  <div style={{ fontSize: 22, color: C.muted }}>{`eyitayo.tech${path === "/" ? "" : path}`}</div>
);
const Column = ({ children }: { children: React.ReactNode }) => (
  <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>{children}</div>
);

function Frame({ pic, alt }: { pic: Picture; alt: string }) {
  return (
    <div
      style={{
        width: 456,
        height: 502,
        marginLeft: 56,
        flexShrink: 0,
        borderRadius: 20,
        border: `1px solid ${C.line}`,
        background: C.surface,
        overflow: "hidden",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={pic.src}
        alt={alt}
        width={456}
        height={502}
        style={{ width: "100%", height: "100%", objectFit: pic.tall ? "contain" : "cover" }}
      />
    </div>
  );
}

function Portrait({ pic, width }: { pic: Picture; width: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={pic.src}
      alt="Eyitayo Obembe"
      width={width}
      height={502}
      style={{
        width,
        height: 502,
        marginLeft: 56,
        flexShrink: 0,
        borderRadius: 20,
        objectFit: "cover",
        objectPosition: "50% 20%",
      }}
    />
  );
}

// Big titles shrink so a long one still fits in two or three lines.
function titleSize(title: string, wide: boolean) {
  const n = title.length;
  if (wide) return n <= 12 ? 120 : n <= 24 ? 92 : n <= 40 ? 72 : 60;
  return n <= 12 ? 76 : n <= 22 ? 72 : n <= 36 ? 60 : 52;
}

function Detail(props: {
  path: string;
  title: string;
  line: string;
  meta: string;
  pic: Picture | null;
  alt: string;
}) {
  const wide = !props.pic;
  const size = titleSize(props.title, wide);
  return (
    <Shell>
      <Column>
        <Mark />
        <div
          style={{
            marginTop: "auto",
            fontSize: size,
            fontWeight: 800,
            lineHeight: 1.04,
            letterSpacing: -size / 32,
            textWrap: "balance",
          }}
        >
          {props.title}
        </div>
        {props.line ? (
          <div
            style={{
              marginTop: 22,
              maxWidth: wide ? 960 : 560,
              fontSize: wide ? 32 : 26,
              lineHeight: 1.38,
              color: C.muted,
            }}
          >
            {props.line}
          </div>
        ) : null}
        {props.meta ? (
          <div style={{ marginTop: 24, fontSize: wide ? 22 : 21, color: C.soft }}>{props.meta}</div>
        ) : null}
        <div style={{ marginTop: 40, display: "flex" }}>
          <Url path={props.path} />
        </div>
      </Column>
      {props.pic ? <Frame pic={props.pic} alt={props.alt} /> : null}
    </Shell>
  );
}

function clip(text: string, max: number) {
  return text.length <= max ? text : text.slice(0, max).replace(/\s+\S*$/, "") + "…";
}

async function render(path: string) {
  if (path === "/") {
    const me = await localPicture("me.png");
    return (
      <Shell>
        <Column>
          <div style={{ marginTop: "auto", fontSize: 120, fontWeight: 800, lineHeight: 1, letterSpacing: -4 }}>
            Eyitayo
          </div>
          <div style={{ marginTop: 28, maxWidth: 600, fontSize: 34, lineHeight: 1.3, color: C.muted }}>
            Software engineer building full-stack web apps and AI products.
          </div>
          <div style={{ marginTop: "auto", display: "flex" }}>
            <Url path="/" />
          </div>
        </Column>
        <Portrait pic={me} width={400} />
      </Shell>
    );
  }

  const section = SECTIONS[path];
  if (section) {
    let count = "";
    if (path === "/projects") {
      const { count: n } = await supabase.from("projects").select("id", { count: "exact", head: true });
      if (n) count = `${n} projects`;
    } else if (path === "/writing") {
      const { count: n } = await supabase
        .from("blog_posts")
        .select("id", { count: "exact", head: true })
        .eq("is_active", true)
        .not("published_at", "is", null);
      if (n) count = `${n} ${n === 1 ? "post" : "posts"}`;
    }
    const me = path === "/about" ? await localPicture("me.png") : null;
    return (
      <Shell>
        <Column>
          <Mark />
          <div style={{ marginTop: "auto", fontSize: 136, fontWeight: 800, lineHeight: 1, letterSpacing: -4 }}>
            {section.name}
          </div>
          <div style={{ marginTop: 24, maxWidth: me ? 640 : 960, fontSize: 30, lineHeight: 1.35, color: C.muted }}>
            {section.line}
          </div>
          <div style={{ marginTop: 40, display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
            <Url path={path} />
            {count ? <div style={{ fontSize: 22, fontWeight: 600 }}>{count}</div> : null}
          </div>
        </Column>
        {me ? <Portrait pic={me} width={300} /> : null}
      </Shell>
    );
  }

  const project = path.match(/^\/projects\/([^/]+)$/);
  if (project) {
    const { data } = await supabase
      .from("projects")
      .select("title, slug, description, tags, image_url, project_images(image_url, order_index)")
      .eq("slug", decodeURIComponent(project[1]))
      .maybeSingle();
    if (data) {
      const images = [...(data.project_images ?? [])].sort((a, b) => a.order_index - b.order_index);
      const pic = await picture(images[0]?.image_url || data.image_url);
      const tags = (data.tags ?? []).slice(0, 5).join(", ");
      return (
        <Detail
          path={path}
          title={data.title}
          line={clip(previewFromMarkdown(data.description, 400), pic ? 130 : 170)}
          meta={tags}
          pic={pic}
          alt={`${data.title} cover image`}
        />
      );
    }
  }

  const post = path.match(/^\/writing\/([^/]+)$/);
  if (post) {
    const { data } = await supabase
      .from("blog_posts")
      .select("title, tagline, content, published_at, image_url, blog_post_images(image_url)")
      .eq("slug", decodeURIComponent(post[1]))
      .eq("is_active", true)
      .maybeSingle();
    if (data) {
      const pic = await picture(data.blog_post_images?.[0]?.image_url || data.image_url);
      const date =
        data.published_at && !isNaN(Date.parse(data.published_at))
          ? new Date(data.published_at).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "long",
              year: "numeric",
              timeZone: "Africa/Lagos",
            })
          : "";
      return (
        <Detail
          path={path}
          title={data.title}
          line={clip(data.tagline || previewFromMarkdown(data.content, 300), pic ? 110 : 170)}
          meta={date}
          pic={pic}
          alt={`Cover photo for ${data.title}`}
        />
      );
    }
  }

  return null;
}

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("path") || "/";
  const path = ("/" + raw.replace(/^\/+|\/+$/g, "")).slice(0, 200);
  const tree = (await render(path)) ?? (await render("/"))!;
  return new ImageResponse(tree, {
    width: W,
    height: H,
    fonts: await fonts(),
    headers: {
      "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
