// Runs after the build. Puts the front page's real text into build/index.html so search
// engines and link previews can read it without running JavaScript. React takes over on load.
process.env.NODE_ENV = "production";

const fs = require("fs");
const path = require("path");
const babel = require("@babel/core");

const root = path.join(__dirname, "..");
const src = path.join(root, "src") + path.sep;
const page = path.join(root, "build", "index.html");

// Teach Node to load our React files, leaving out the stylesheet imports.
const loadNormally = require.extensions[".js"];
require.extensions[".js"] = (module, file) => {
    if (!file.startsWith(src)) return loadNormally(module, file);
    const source = fs.readFileSync(file, "utf8").replace(/^import .*\.css["'];?\s*$/gm, "");
    const {code} = babel.transformSync(source, {
        filename: file,
        presets: [["react-app", {runtime: "automatic"}]],
        plugins: ["@babel/plugin-transform-modules-commonjs"], // Node's module format
        babelrc: false,
        configFile: false,
    });
    module._compile(code, file);
};

const {createElement} = require("react");
const {renderToStaticMarkup} = require("react-dom/server");
const App = require("../src/App").default;

const emptyRoot = '<div id="root"></div>';
const html = fs.readFileSync(page, "utf8");
if (!html.includes(emptyRoot)) throw new Error("Couldn't find the empty root element in build/index.html");

const content = renderToStaticMarkup(createElement(App));
fs.writeFileSync(page, html.replace(emptyRoot, () => `<div id="root">${content}</div>`));
console.log(`Prerendered the front page (${content.length} characters).`);
