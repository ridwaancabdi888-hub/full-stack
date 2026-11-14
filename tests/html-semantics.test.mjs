import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

function readHtml(file) {
  return readFileSync(join(root, file), 'utf8');
}

function tagAttributes(html, tag) {
  return [...html.matchAll(new RegExp(`<${tag}\\b([^>]*)>`, 'gi'))].map((match) => match[1]);
}

function attribute(attributes, name) {
  return attributes.match(new RegExp(`\\b${name}=["']([^"']+)["']`, 'i'))?.[1];
}

test('HTML pages include a language, character set, viewport, and title', () => {
  for (const file of ['first.html', 'sec.html', 'table.html', 'assegment.html']) {
    const html = readHtml(file);
    assert.match(html, /<html\b[^>]*\blang=["'][^"']+["']/i, `${file} should declare a language`);
    assert.match(html, /<meta\b[^>]*\bcharset=["']?utf-8["']?/i, `${file} should declare UTF-8`);
    assert.match(html, /<meta\b[^>]*\bname=["']viewport["'][^>]*>/i, `${file} should include a viewport`);
    assert.match(html, /<title>\s*[^<]+\s*<\/title>/i, `${file} should have a non-empty title`);
  }
});

test('practice pages expose one main landmark and a primary heading', () => {
  for (const file of ['first.html', 'sec.html', 'table.html', 'assegment.html']) {
    const html = readHtml(file);
    assert.equal(tagAttributes(html, 'main').length, 1, `${file} should include one main landmark`);
    assert.equal(tagAttributes(html, 'h1').length, 1, `${file} should include one h1`);
  }
});

test('practice pages share responsive styles and keyboard skip navigation', () => {
  for (const file of ['first.html', 'sec.html', 'table.html', 'assegment.html']) {
    const html = readHtml(file);
    assert.match(html, /<link\b[^>]*\brel=["']stylesheet["'][^>]*\bhref=["']styles\.css["']/i);
    assert.match(html, /<a\b[^>]*\bclass=["']skip-link["'][^>]*\bhref=["']#main-content["']/i);
    assert.match(html, /<main\b[^>]*\bid=["']main-content["']/i);
  }

  const styles = readFileSync(join(root, 'styles.css'), 'utf8');
  assert.match(styles, /:focus-visible\s*\{/);
  assert.match(styles, /\.skip-link:focus\s*\{/);
  assert.match(styles, /@media\s*\(max-width:/);
});

test('every practice page provides complete navigation and identifies itself', () => {
  const pages = ['first.html', 'sec.html', 'table.html', 'assegment.html'];

  for (const file of pages) {
    const html = readHtml(file);
    const navigation = html.match(/<nav\b[^>]*\baria-label=["']Practice pages["'][^>]*>([\s\S]*?)<\/nav>/i);

    assert.ok(navigation, `${file} should expose the practice-page navigation`);

    const links = [...navigation[1].matchAll(/<a\b([^>]*)>/gi)].map((match) => match[1]);
    assert.deepEqual(
      links.map((attributes) => attribute(attributes, 'href')),
      ['first.html', 'table.html', 'assegment.html', 'sec.html'],
      `${file} should link to every practice page in a consistent order`,
    );

    const currentLinks = links.filter((attributes) => attribute(attributes, 'aria-current') === 'page');
    assert.equal(currentLinks.length, 1, `${file} should identify exactly one current page`);
    assert.equal(attribute(currentLinks[0], 'href'), file, `${file} should identify itself as current`);
  }
});

test('local links and media remain portable and point to existing files', () => {
  for (const file of ['first.html', 'sec.html', 'table.html', 'assegment.html']) {
    const html = readHtml(file);
    const references = [...html.matchAll(/(?:href|src)=["']([^"']+)["']/gi)]
      .map((match) => match[1])
      .filter((reference) => !/^(?:[a-z]+:|#|\/\/)/i.test(reference));

    for (const reference of references) {
      assert.ok(
        !reference.startsWith('/'),
        `${file} should use a relative path instead of ${reference}`,
      );

      const path = reference.split(/[?#]/, 1)[0];
      const resolvedPath = normalize(join(root, dirname(file), path));
      assert.ok(existsSync(resolvedPath), `${file} references missing ${reference}`);
      assert.ok(statSync(resolvedPath).size > 0, `${file} references empty ${reference}`);
    }
  }
});

test('image examples are portable, sized, and meaningfully described', () => {
  const html = readHtml('first.html');
  const image = tagAttributes(html, 'img')[0];

  assert.equal(attribute(image, 'src'), 'web-basics.svg');
  assert.equal(attribute(image, 'width'), '640');
  assert.equal(attribute(image, 'height'), '360');
  assert.ok(attribute(image, 'alt').length >= 20);
  assert.notEqual(attribute(image, 'alt').toLowerCase(), 'image');
  assert.doesNotMatch(html, /chatgpt\.com\/c\//i, 'practice pages should not link to private conversations');
});

test('video examples load predictably without forced playback', () => {
  const html = readHtml('first.html');
  const video = html.match(/<video\b([^>]*)>[\s\S]*?<\/video>/i)?.[0];
  const source = video?.match(/<source\b([^>]*)>/i)?.[1];

  assert.ok(video, 'first.html should include a video example');
  assert.match(video, /\bcontrols\b/i);
  assert.doesNotMatch(video, /\bautoplay\b/i);
  assert.equal(attribute(source, 'src'), 'B.mp4');
  assert.equal(attribute(source, 'type'), 'video/mp4');
  assert.match(video, /<a\s+href=["']B\.mp4["']>/i, 'video should include a download fallback');
});

test('form labels target unique controls', () => {
  for (const file of ['table.html', 'assegment.html']) {
    const html = readHtml(file);
    const ids = tagAttributes(html, '(?:input|select|textarea)')
      .map((attributes) => attribute(attributes, 'id'))
      .filter(Boolean);

    assert.equal(new Set(ids).size, ids.length, `${file} should not repeat control IDs`);

    for (const label of tagAttributes(html, 'label')) {
      const target = attribute(label, 'for');
      if (target) {
        assert.ok(ids.includes(target), `${file} label points to missing #${target}`);
      }
    }
  }
});

test('registration form exposes useful native validation and grouped choices', () => {
  const html = readHtml('table.html');
  const inputs = tagAttributes(html, 'input');
  const names = inputs.map((attributes) => attribute(attributes, 'name'));

  assert.match(html, /<form\b[^>]*>/i);
  assert.ok(inputs.some((attributes) => /\btype=["']email["']/i.test(attributes) && /\brequired\b/i.test(attributes)));
  assert.ok(inputs.some((attributes) => /\btype=["']password["']/i.test(attributes) && /\bminlength=["']8["']/i.test(attributes)));
  assert.equal(names.filter((name) => name === 'hobbies').length, 3);
  assert.equal(names.filter((name) => name === 'gender').length, 2);
  assert.match(html, /<button\b[^>]*\btype=["']submit["'][^>]*>/i);
});

test('practice forms intercept submissions and announce local-only validation', () => {
  for (const file of ['table.html', 'assegment.html']) {
    const html = readHtml(file);

    assert.match(html, /<script\b[^>]*\bsrc=["']demo-form\.js["'][^>]*\bdefer\b[^>]*><\/script>/i);
    assert.match(html, /<form\b[^>]*\bdata-demo-form\b[^>]*>/i);
    assert.match(
      html,
      /<p\b[^>]*\bdata-demo-form-status\b[^>]*\brole=["']status["'][^>]*\baria-live=["']polite["'][^>]*><\/p>/i,
    );
  }
});

test('data tables provide captions and row and column headers', () => {
  const html = readHtml('table.html');
  const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((match) => match[1]);

  assert.equal(tables.length, 2);
  for (const table of tables) {
    assert.match(table, /<caption>\s*[^<]+\s*<\/caption>/i);
    assert.match(table, /<thead>[\s\S]*<\/thead>/i);
    assert.match(table, /<tbody>[\s\S]*<\/tbody>/i);
    assert.match(table, /<th\b[^>]*\bscope=["']col["']/i);
    assert.match(table, /<th\b[^>]*\bscope=["']row["']/i);
  }
});

test('data tables use responsive labelled scroll regions without obsolete borders', () => {
  for (const file of ['table.html', 'assegment.html']) {
    const html = readHtml(file);
    const tables = tagAttributes(html, 'table');
    const regions = tagAttributes(html, 'div')
      .filter((attributes) => /\btable-scroll\b/.test(attribute(attributes, 'class') ?? ''));

    assert.ok(tables.length > 0);
    assert.equal(regions.length, tables.length, `${file} should wrap each table in a scroll region`);
    assert.doesNotMatch(html, /<table\b[^>]*\bborder=/i);
    for (const attributes of tables) {
      assert.match(attribute(attributes, 'class') ?? '', /\bdata-table\b/);
    }
    for (const attributes of regions) {
      assert.equal(attribute(attributes, 'role'), 'region');
      assert.ok(attribute(attributes, 'aria-label'));
      assert.equal(attribute(attributes, 'tabindex'), '0');
    }
  }
});
