const test = require("node:test");
const assert = require("node:assert/strict");
const { galleryRows, studioInfo, istPlatzhalter, jsonScript, escapeAttr } = require("../tools/site-helpers");

const pic = (width, height) => ({ image: "images/x.webp", width, height });
const L = pic(3, 2), P = pic(2, 3);

test("galleryRows keeps the order and pairs formats into even rows", () => {
  const rows = galleryRows([L, P, P, L]);
  assert.deepEqual(rows.map((r) => r.items.length), [2, 2]);
  assert.deepEqual(rows.flatMap((r) => r.items.map((i) => i.index)), [0, 1, 2, 3]);
});

test("galleryRows never drops a picture, whatever the mix", () => {
  for (let n = 0; n <= 14; n++) {
    const items = Array.from({ length: n }, (_, i) => (i % 3 ? P : L));
    assert.equal(galleryRows(items).reduce((s, r) => s + r.items.length, 0), n);
  }
});

test("galleryRows widens a last unpaired portrait on phones", () => {
  const items = galleryRows([P, P, P]).flatMap((r) => r.items);
  assert.deepEqual(items.map((i) => i.wide), [false, false, true]);
});

test("galleryRows survives missing dimensions and empty entries", () => {
  const rows = galleryRows([{ image: "a.webp", width: 0, height: 0 }, { image: "" }, null]);
  assert.equal(rows.length, 1);
  assert.ok(rows[0].sum > 0);
  assert.deepEqual(galleryRows(undefined), []);
});

test("studioInfo: each phase shows only what is true in it", () => {
  const full = { city: "Aachen", opening: "Frühjahr 2027", street: "Musterweg 1", zip: "52062" };
  const idea = studioInfo({ ...full, phase: "vorstellung" });
  assert.equal(idea.hasAddress, false);
  assert.equal(idea.waitlist, true);
  assert.doesNotMatch(idea.status, /Aachen/);

  const planned = studioInfo({ ...full, phase: "geplant" });
  assert.equal(planned.status, "Studio in Aachen, ab Frühjahr 2027");
  assert.equal(planned.hasAddress, false);

  const open = studioInfo({ ...full, phase: "offen" });
  assert.equal(open.status, "Studio in Aachen");
  assert.equal(open.hasAddress, true);
  assert.equal(open.waitlist, false);
  assert.match(open.route, /Musterweg%201%2C%2052062%20Aachen/);
});

test("studioInfo falls back to the first phase and copes with gaps", () => {
  assert.equal(studioInfo(undefined).phase, "vorstellung");
  assert.equal(studioInfo({ phase: "quatsch" }).phase, "vorstellung");
  assert.equal(studioInfo({ phase: "geplant" }).status, "Eigenes Studio, in Vorbereitung");
  assert.equal(studioInfo({ phase: "offen", city: "Aachen" }).hasAddress, false);
});

test("placeholders are recognised, own pictures are not", () => {
  assert.ok(istPlatzhalter("images/averie-woodard-unsplash-522f61.webp"));
  assert.ok(istPlatzhalter("images/placeholder-4x5.svg"));
  assert.ok(!istPlatzhalter("images/anna-am-fenster-1a2b3c.webp"));
});

test("content cannot break out of a script element or an attribute", () => {
  assert.doesNotMatch(jsonScript({ a: "</script><script>" }), /</);
  assert.equal(escapeAttr('a "b" <c>'), "a &quot;b&quot; &lt;c&gt;");
});
