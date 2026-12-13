import fs from "node:fs";
let html = fs.readFileSync("dist/index.html", "utf8");
const read = (file) => fs.readFileSync("dist/" + file, "utf8");
const data = read("map.json").replaceAll("<", "\\u003c");
html = html
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, file) =>
      '<script type="application/json" id="embedded">' +
      data +
      '</script><script type="module">' +
      read(file).replaceAll("</script", "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, file) => "<style>" + read(file) + "</style>",
  );
fs.mkdirSync("outputs", { recursive: true });
fs.writeFileSync("outputs/Marmara.html", html);
