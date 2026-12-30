import assert from "node:assert/strict"
import { readdir, readFile, stat } from "node:fs/promises"
import { dirname, join, relative } from "node:path"
import test from "node:test"
import { fileURLToPath } from "node:url"
import { chooseLocale, readSurface } from "../src/i18n/surface.ts"

test("public URLs remain scoped, with precise namespace boundaries", () => {
  assert.deepEqual(readSurface("/en-us/pricing"), {
    surface: "web",
    base: "",
    remainder: "/en-us/pricing",
    locale: "en-us",
  })
  assert.deepEqual(readSurface("/auth/es-es/account"), {
    surface: "auth",
    base: "/auth",
    remainder: "/es-es/account",
    locale: "es-es",
  })
  assert.deepEqual(readSurface("/studio/en-in/organizations"), {
    surface: "studio",
    base: "/studio",
    remainder: "/en-in/organizations",
    locale: "en-in",
  })
  assert.equal(readSurface("/authentication/en-us").surface, "web")
  assert.equal(
    readSurface("/auth/api/auth/get-session").remainder,
    "/api/auth/get-session"
  )
  assert.equal(
    readSurface("/studio/api/onboarding/invitations").locale,
    undefined
  )
  assert.equal(readSurface("/console/en-us").surface, "web")
})

test("locale redirects honor valid cookies and ordered language preference", () => {
  assert.equal(chooseLocale("en-in", "es;q=1"), "en-in")
  assert.equal(chooseLocale("not-a-locale", "en;q=0.1,es;q=0.9"), "es-es")
  assert.equal(chooseLocale(undefined, "en-IN;q=1,es;q=0.5"), "en-in")
  assert.equal(chooseLocale(undefined, "es;q=0,en;q=0.9"), "en-us")
  assert.equal(chooseLocale(undefined, null), "en-us")
})

const appRoot = fileURLToPath(new URL("../..", import.meta.url))
const frontend = join(appRoot, "loftlancer")
const routeKinds = new Set([
  "page.tsx",
  "layout.tsx",
  "loading.tsx",
  "error.tsx",
  "not-found.tsx",
])

async function listRoutes(directory) {
  const result = []
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, item.name)
    if (item.isDirectory()) result.push(...(await listRoutes(path)))
    else if (routeKinds.has(item.name)) result.push(path)
  }
  return result
}

test("every existing Web, Auth and Studio route is mounted by import, with Console omitted", async () => {
  let count = 0
  for (const name of ["web", "auth", "studio"]) {
    const source = join(appRoot, "..", "surfaces", name, "src/app/[lang]")
    const target = join(
      frontend,
      "src/app",
      name === "web" ? "" : name,
      "[lang]"
    )
    for (const route of await listRoutes(source)) {
      count++
      const mount = join(target, relative(source, route))
      const content = await readFile(mount, "utf8")
      const original = (await readFile(route, "utf8")).trimStart()
      const importPath = relative(dirname(mount), route).replace(/\.tsx$/, "")
      assert.ok(content.includes(`from "${importPath}"`), mount)
      for (const namedExport of [
        "generateMetadata",
        "generateStaticParams",
        "viewport",
      ]) {
        if (
          new RegExp(
            `^export (?:async )?(?:function|const) ${namedExport}\\b`,
            "m"
          ).test(original)
        ) {
          assert.ok(
            content.includes(namedExport),
            `${mount} must preserve ${namedExport}`
          )
        }
      }
      if (/^export const instant = false\b/m.test(original)) {
        assert.ok(content.includes("export const instant = false"), mount)
      }
    }
  }
  assert.equal(count, 237)
  await assert.rejects(stat(join(frontend, "src/app/console")), {
    code: "ENOENT",
  })
})

test("Studio PWA start URL, scope, and assets remain inside the Studio namespace", async () => {
  const manifest = JSON.parse(
    await readFile(
      join(frontend, "public/studio/favicon/site.webmanifest"),
      "utf8"
    )
  )
  assert.equal(manifest.start_url, "/studio/en-us")
  assert.equal(manifest.scope, "/studio/")
  for (const asset of [...manifest.icons, ...manifest.screenshots]) {
    assert.ok(asset.src.startsWith("/studio/favicon/"))
    assert.ok((await stat(join(frontend, "public", asset.src))).isFile())
  }
})
