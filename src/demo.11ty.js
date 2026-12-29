// /admin/demo.json: content and sample inquiries for the trial admin at
// /admin/?demo. Only written while meta.demo_note marks this copy as a demo.
const crypto = require("crypto");

module.exports = class {
  data() {
    return {
      permalink: (data) => (data.site.meta.demo_note ? "/admin/demo.json" : false),
      eleventyExcludeFromCollections: true,
    };
  }

  render({ site, beispielanfragen }) {
    const stand = crypto.createHash("sha1").update(JSON.stringify(site)).digest("hex").slice(0, 12);
    return JSON.stringify({ stand, content: site, anfragen: beispielanfragen || [] });
  }
};
