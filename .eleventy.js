// Eleventy config. Renders the static site from src/ into _site/.
// All content lives in src/_data/site.json, edited via /admin.
const Image = require("@11ty/eleventy-img");
const path = require("path");
const { texte } = require("./tools/texte");
const { galleryRows, studioInfo, istPlatzhalter, jsonScript, escapeAttr } = require("./tools/site-helpers");

// Responsive WebP variants for a local image path (e.g. "images/foo.webp").
// Returns null when the file is missing, so a build never breaks on content.
async function variants(src) {
  if (!src) return null;
  try {
    const metadata = await Image(path.join("src", src), {
      widths: [480, 800, 1200, 1600],
      formats: ["webp"],
      outputDir: "./_site/images/",
      urlPath: "/images/",
      filenameFormat(id, srcPath, width, format) {
        return `${path.basename(srcPath, path.extname(srcPath))}-${width}w.${format}`;
      },
    });
    return metadata.webp;
  } catch {
    return null;
  }
}

async function respImg(src, alt, sizes, lazy = true, fetchpriority = null) {
  if (!src) return "";
  const imgs = await variants(src);
  const attrs = [`alt="${escapeAttr(alt)}"`, `decoding="async"`];
  if (lazy) attrs.push(`loading="lazy"`);
  if (fetchpriority) attrs.push(`fetchpriority="${fetchpriority}"`);
  if (!imgs) return `<img src="/${escapeAttr(src)}" ${attrs.join(" ")} />`;
  const largest = imgs[imgs.length - 1];
  return `<img src="${largest.url}" srcset="${imgs.map((i) => i.srcset).join(", ")}" sizes="${sizes}" width="${largest.width}" height="${largest.height}" ${attrs.join(" ")} />`;
}

module.exports = function (eleventyConfig) {
  eleventyConfig.addAsyncShortcode("respImg", respImg);

  // srcset string for <link rel="preload" imagesrcset="...">.
  eleventyConfig.addAsyncFilter("srcsetFor", async (src) => {
    const imgs = await variants(src);
    return imgs ? imgs.map((i) => i.srcset).join(", ") : "";
  });
  // URL of the largest variant: target of the gallery links.
  eleventyConfig.addAsyncFilter("largestFor", async (src) => {
    const imgs = await variants(src);
    return imgs ? imgs[imgs.length - 1].url : "/" + src;
  });

  eleventyConfig.addFilter("galleryRows", galleryRows);
  eleventyConfig.addFilter("studioInfo", studioInfo);
  eleventyConfig.addFilter("istPlatzhalter", istPlatzhalter);
  eleventyConfig.addFilter("texte", texte);
  eleventyConfig.addFilter("jsonScript", jsonScript);
  eleventyConfig.addGlobalData("year", () => new Date().getFullYear());

  // Copy static assets through untouched, preserving their paths.
  for (const asset of [
    "src/marke.css", "src/styles.css", "src/script.js", "src/favicon.svg", "src/apple-touch-icon.png",
    "src/og.jpg", "src/images", "src/fonts", "src/admin",
  ]) eleventyConfig.addPassthroughCopy(asset);
  // The admin UI is copied verbatim, not processed as templates.
  eleventyConfig.ignores.add("src/admin/**");

  return {
    dir: { input: "src", output: "_site", data: "_data" },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
};
