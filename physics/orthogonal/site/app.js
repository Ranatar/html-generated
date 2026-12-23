(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target2) => (target2 = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target2, "default", { value: mod, enumerable: true }) : target2,
    mod
  ));

  // node_modules/katex/dist/katex.min.js
  var require_katex_min = __commonJS({
    "node_modules/katex/dist/katex.min.js"(exports, module) {
      !function(e, t) {
        "object" == typeof exports && "object" == typeof module ? module.exports = t() : "function" == typeof define && define.amd ? define([], t) : "object" == typeof exports ? exports.katex = t() : e.katex = t();
      }("undefined" != typeof self ? self : exports, function() {
        return function() {
          "use strict";
          var e = { d: function(t2, r5) {
            for (var n2 in r5) e.o(r5, n2) && !e.o(t2, n2) && Object.defineProperty(t2, n2, { enumerable: true, get: r5[n2] });
          }, o: function(e2, t2) {
            return Object.prototype.hasOwnProperty.call(e2, t2);
          } }, t = {};
          e.d(t, { default: function() {
            return ko;
          } });
          class r extends Error {
            constructor(e2, t2) {
              let n2, o2, s2 = "KaTeX parse error: " + e2;
              const i2 = t2 && t2.loc;
              if (i2 && i2.start <= i2.end) {
                const e3 = i2.lexer.input;
                n2 = i2.start, o2 = i2.end, n2 === e3.length ? s2 += " at end of input: " : s2 += " at position " + (n2 + 1) + ": ";
                const t3 = e3.slice(n2, o2).replace(/[^]/g, "$&̲");
                let r5, l2;
                r5 = n2 > 15 ? "…" + e3.slice(n2 - 15, n2) : e3.slice(0, n2), l2 = o2 + 15 < e3.length ? e3.slice(o2, o2 + 15) + "…" : e3.slice(o2), s2 += r5 + t3 + l2;
              }
              super(s2), this.name = "ParseError", this.position = void 0, this.length = void 0, this.rawMessage = void 0, Object.setPrototypeOf(this, r.prototype), this.position = n2, null != n2 && null != o2 && (this.length = o2 - n2), this.rawMessage = e2;
            }
          }
          var n = r;
          const o = /([A-Z])/g, s = (e2) => e2.replace(o, "-$1").toLowerCase(), i = { "&": "&amp;", ">": "&gt;", "<": "&lt;", '"': "&quot;", "'": "&#x27;" }, l = /[&><"']/g, a = (e2) => String(e2).replace(l, (e3) => i[e3]), c = (e2) => "ordgroup" === e2.type || "color" === e2.type ? 1 === e2.body.length ? c(e2.body[0]) : e2 : "font" === e2.type ? c(e2.body) : e2, h2 = /* @__PURE__ */ new Set(["mathord", "textord", "atom"]), m = (e2) => h2.has(c(e2).type), u = { displayMode: { type: "boolean", description: "Render math in display mode, which puts the math in display style (so \\int and \\sum are large, for example), and centers the math on the page on its own line.", cli: "-d, --display-mode" }, output: { type: { enum: ["htmlAndMathml", "html", "mathml"] }, description: "Determines the markup language of the output.", cli: "-F, --format <type>" }, leqno: { type: "boolean", description: "Render display math in leqno style (left-justified tags)." }, fleqn: { type: "boolean", description: "Render display math flush left." }, throwOnError: { type: "boolean", default: true, cli: "-t, --no-throw-on-error", cliDescription: "Render errors (in the color given by --error-color) instead of throwing a ParseError exception when encountering an error." }, errorColor: { type: "string", default: "#cc0000", cli: "-c, --error-color <color>", cliDescription: "A color string given in the format 'rgb' or 'rrggbb' (no #). This option determines the color of errors rendered by the -t option.", cliProcessor: (e2) => "#" + e2 }, macros: { type: "object", cli: "-m, --macro <def>", cliDescription: "Define custom macro of the form '\\foo:expansion' (use multiple -m arguments for multiple macros).", cliDefault: [], cliProcessor: (e2, t2) => (t2.push(e2), t2) }, minRuleThickness: { type: "number", description: "Specifies a minimum thickness, in ems, for fraction lines, `\\sqrt` top lines, `{array}` vertical lines, `\\hline`, `\\hdashline`, `\\underline`, `\\overline`, and the borders of `\\fbox`, `\\boxed`, and `\\fcolorbox`.", processor: (e2) => Math.max(0, e2), cli: "--min-rule-thickness <size>", cliProcessor: parseFloat }, colorIsTextColor: { type: "boolean", description: "Makes \\color behave like LaTeX's 2-argument \\textcolor, instead of LaTeX's one-argument \\color mode change.", cli: "-b, --color-is-text-color" }, strict: { type: [{ enum: ["warn", "ignore", "error"] }, "boolean", "function"], description: "Turn on strict / LaTeX faithfulness mode, which throws an error if the input uses features that are not supported by LaTeX.", cli: "-S, --strict", cliDefault: false }, trust: { type: ["boolean", "function"], description: "Trust the input, enabling all HTML features such as \\url.", cli: "-T, --trust" }, maxSize: { type: "number", default: 1 / 0, description: "If non-zero, all user-specified sizes, e.g. in \\rule{500em}{500em}, will be capped to maxSize ems. Otherwise, elements and spaces can be arbitrarily large", processor: (e2) => Math.max(0, e2), cli: "-s, --max-size <n>", cliProcessor: parseInt }, maxExpand: { type: "number", default: 1e3, description: "Limit the number of macro expansions to the specified number, to prevent e.g. infinite macro loops. If set to Infinity, the macro expander will try to fully expand as in LaTeX.", processor: (e2) => Math.max(0, e2), cli: "-e, --max-expand <n>", cliProcessor: (e2) => "Infinity" === e2 ? 1 / 0 : parseInt(e2) }, globalGroup: { type: "boolean", cli: false } };
          function p(e2) {
            if (void 0 !== e2.default) return e2.default;
            return function(e3) {
              if ("string" != typeof e3) return e3.enum[0];
              switch (e3) {
                case "boolean":
                  return false;
                case "string":
                  return "";
                case "number":
                  return 0;
                case "object":
                  return {};
                default:
                  throw new Error("Unexpected schema type; settings must declare an explicit default.");
              }
            }(Array.isArray(e2.type) ? e2.type[0] : e2.type);
          }
          function d(e2, t2, r5, n2) {
            const o2 = r5[t2];
            e2[t2] = void 0 !== o2 ? n2.processor ? n2.processor(o2) : o2 : p(n2);
          }
          class g2 {
            constructor(e2) {
              void 0 === e2 && (e2 = {}), this.displayMode = void 0, this.output = void 0, this.leqno = void 0, this.fleqn = void 0, this.throwOnError = void 0, this.errorColor = void 0, this.macros = void 0, this.minRuleThickness = void 0, this.colorIsTextColor = void 0, this.strict = void 0, this.trust = void 0, this.maxSize = void 0, this.maxExpand = void 0, this.globalGroup = void 0, e2 = e2 || {};
              for (const t2 of Object.keys(u)) {
                const r5 = u[t2];
                r5 && d(this, t2, e2, r5);
              }
            }
            reportNonstrict(e2, t2, r5) {
              let o2 = this.strict;
              if ("function" == typeof o2 && (o2 = o2(e2, t2, r5)), o2 && "ignore" !== o2) {
                if (true === o2 || "error" === o2) throw new n("LaTeX-incompatible input and strict mode is set to 'error': " + t2 + " [" + e2 + "]", r5);
                "warn" === o2 ? "undefined" != typeof console && console.warn("LaTeX-incompatible input and strict mode is set to 'warn': " + t2 + " [" + e2 + "]") : "undefined" != typeof console && console.warn("LaTeX-incompatible input and strict mode is set to unrecognized '" + o2 + "': " + t2 + " [" + e2 + "]");
              }
            }
            useStrictBehavior(e2, t2, r5) {
              let n2 = this.strict;
              if ("function" == typeof n2) try {
                n2 = n2(e2, t2, r5);
              } catch (e3) {
                n2 = "error";
              }
              return !(!n2 || "ignore" === n2) && (true === n2 || "error" === n2 || ("warn" === n2 ? ("undefined" != typeof console && console.warn("LaTeX-incompatible input and strict mode is set to 'warn': " + t2 + " [" + e2 + "]"), false) : ("undefined" != typeof console && console.warn("LaTeX-incompatible input and strict mode is set to unrecognized '" + n2 + "': " + t2 + " [" + e2 + "]"), false)));
            }
            isTrusted(e2) {
              if ("url" in e2 && e2.url && !e2.protocol) {
                const t3 = ((e3) => {
                  const t4 = /^[\x00-\x20]*([^\\/#?]*?)(:|&#0*58|&#x0*3a|&colon)/i.exec(e3);
                  return t4 ? ":" !== t4[2] ? null : /^[a-zA-Z][a-zA-Z0-9+\-.]*$/.test(t4[1]) ? t4[1].toLowerCase() : null : "_relative";
                })(e2.url);
                if (null == t3) return false;
                e2.protocol = t3;
              }
              const t2 = "function" == typeof this.trust ? this.trust(e2) : this.trust;
              return Boolean(t2);
            }
          }
          class f2 {
            constructor(e2, t2, r5) {
              this.id = void 0, this.size = void 0, this.cramped = void 0, this.id = e2, this.size = t2, this.cramped = r5;
            }
            sup() {
              return b[y[this.id]];
            }
            sub() {
              return b[x[this.id]];
            }
            fracNum() {
              return b[w[this.id]];
            }
            fracDen() {
              return b[v[this.id]];
            }
            cramp() {
              return b[k[this.id]];
            }
            text() {
              return b[z[this.id]];
            }
            isTight() {
              return this.size >= 2;
            }
          }
          const b = [new f2(0, 0, false), new f2(1, 0, true), new f2(2, 1, false), new f2(3, 1, true), new f2(4, 2, false), new f2(5, 2, true), new f2(6, 3, false), new f2(7, 3, true)], y = [4, 5, 4, 5, 6, 7, 6, 7], x = [5, 5, 5, 5, 7, 7, 7, 7], w = [2, 3, 4, 5, 6, 7, 6, 7], v = [3, 3, 5, 5, 7, 7, 7, 7], k = [1, 1, 3, 3, 5, 5, 7, 7], z = [0, 1, 2, 3, 2, 3, 2, 3];
          var S3 = { DISPLAY: b[0], TEXT: b[2], SCRIPT: b[4], SCRIPTSCRIPT: b[6] };
          const M2 = [{ name: "latin", blocks: [[256, 591], [768, 879]] }, { name: "cyrillic", blocks: [[1024, 1279]] }, { name: "armenian", blocks: [[1328, 1423]] }, { name: "brahmic", blocks: [[2304, 4255]] }, { name: "georgian", blocks: [[4256, 4351]] }, { name: "cjk", blocks: [[12288, 12543], [19968, 40879], [65280, 65376]] }, { name: "hangul", blocks: [[44032, 55215]] }];
          const A = [];
          function T(e2) {
            for (let t2 = 0; t2 < A.length; t2 += 2) if (e2 >= A[t2] && e2 <= A[t2 + 1]) return true;
            return false;
          }
          M2.forEach((e2) => e2.blocks.forEach((e3) => A.push(...e3)));
          const B = (e2) => e2 + " " + e2, C2 = 80, q = { doubleleftarrow: "M262 157\nl10-10c34-36 62.7-77 86-123 3.3-8 5-13.3 5-16 0-5.3-6.7-8-20-8-7.3\n 0-12.2.5-14.5 1.5-2.3 1-4.8 4.5-7.5 10.5-49.3 97.3-121.7 169.3-217 216-28\n 14-57.3 25-88 33-6.7 2-11 3.8-13 5.5-2 1.7-3 4.2-3 7.5s1 5.8 3 7.5\nc2 1.7 6.3 3.5 13 5.5 68 17.3 128.2 47.8 180.5 91.5 52.3 43.7 93.8 96.2 124.5\n 157.5 9.3 8 15.3 12.3 18 13h6c12-.7 18-4 18-10 0-2-1.7-7-5-15-23.3-46-52-87\n-86-123l-10-10h399738v-40H218c328 0 0 0 0 0l-10-8c-26.7-20-65.7-43-117-69 2.7\n-2 6-3.7 10-5 36.7-16 72.3-37.3 107-64l10-8h399782v-40z\nm8 0v40h399730v-40zm0 194v40h399730v-40z", doublerightarrow: "M399738 392l\n-10 10c-34 36-62.7 77-86 123-3.3 8-5 13.3-5 16 0 5.3 6.7 8 20 8 7.3 0 12.2-.5\n 14.5-1.5 2.3-1 4.8-4.5 7.5-10.5 49.3-97.3 121.7-169.3 217-216 28-14 57.3-25 88\n-33 6.7-2 11-3.8 13-5.5 2-1.7 3-4.2 3-7.5s-1-5.8-3-7.5c-2-1.7-6.3-3.5-13-5.5-68\n-17.3-128.2-47.8-180.5-91.5-52.3-43.7-93.8-96.2-124.5-157.5-9.3-8-15.3-12.3-18\n-13h-6c-12 .7-18 4-18 10 0 2 1.7 7 5 15 23.3 46 52 87 86 123l10 10H0v40h399782\nc-328 0 0 0 0 0l10 8c26.7 20 65.7 43 117 69-2.7 2-6 3.7-10 5-36.7 16-72.3 37.3\n-107 64l-10 8H0v40zM0 157v40h399730v-40zm0 194v40h399730v-40z", leftarrow: "M400000 241H110l3-3c68.7-52.7 113.7-120\n 135-202 4-14.7 6-23 6-25 0-7.3-7-11-21-11-8 0-13.2.8-15.5 2.5-2.3 1.7-4.2 5.8\n-5.5 12.5-1.3 4.7-2.7 10.3-4 17-12 48.7-34.8 92-68.5 130S65.3 228.3 18 247\nc-10 4-16 7.7-18 11 0 8.7 6 14.3 18 17 47.3 18.7 87.8 47 121.5 85S196 441.3 208\n 490c.7 2 1.3 5 2 9s1.2 6.7 1.5 8c.3 1.3 1 3.3 2 6s2.2 4.5 3.5 5.5c1.3 1 3.3\n 1.8 6 2.5s6 1 10 1c14 0 21-3.7 21-11 0-2-2-10.3-6-25-20-79.3-65-146.7-135-202\n l-3-3h399890zM100 241v40h399900v-40z", leftbrace: "M6 548l-6-6v-35l6-11c56-104 135.3-181.3 238-232 57.3-28.7 117\n-45 179-50h399577v120H403c-43.3 7-81 15-113 26-100.7 33-179.7 91-237 174-2.7\n 5-6 9-10 13-.7 1-7.3 1-20 1H6z", leftbraceunder: "M0 6l6-6h17c12.688 0 19.313.3 20 1 4 4 7.313 8.3 10 13\n 35.313 51.3 80.813 93.8 136.5 127.5 55.688 33.7 117.188 55.8 184.5 66.5.688\n 0 2 .3 4 1 18.688 2.7 76 4.3 172 5h399450v120H429l-6-1c-124.688-8-235-61.7\n-331-161C60.687 138.7 32.312 99.3 7 54L0 41V6z", leftgroup: "M400000 80\nH435C64 80 168.3 229.4 21 260c-5.9 1.2-18 0-18 0-2 0-3-1-3-3v-38C76 61 257 0\n 435 0h399565z", leftgroupunder: "M400000 262\nH435C64 262 168.3 112.6 21 82c-5.9-1.2-18 0-18 0-2 0-3 1-3 3v38c76 158 257 219\n 435 219h399565z", leftharpoon: "M0 267c.7 5.3 3 10 7 14h399993v-40H93c3.3\n-3.3 10.2-9.5 20.5-18.5s17.8-15.8 22.5-20.5c50.7-52 88-110.3 112-175 4-11.3 5\n-18.3 3-21-1.3-4-7.3-6-18-6-8 0-13 .7-15 2s-4.7 6.7-8 16c-42 98.7-107.3 174.7\n-196 228-6.7 4.7-10.7 8-12 10-1.3 2-2 5.7-2 11zm100-26v40h399900v-40z", leftharpoonplus: "M0 267c.7 5.3 3 10 7 14h399993v-40H93c3.3-3.3 10.2-9.5\n 20.5-18.5s17.8-15.8 22.5-20.5c50.7-52 88-110.3 112-175 4-11.3 5-18.3 3-21-1.3\n-4-7.3-6-18-6-8 0-13 .7-15 2s-4.7 6.7-8 16c-42 98.7-107.3 174.7-196 228-6.7 4.7\n-10.7 8-12 10-1.3 2-2 5.7-2 11zm100-26v40h399900v-40zM0 435v40h400000v-40z\nm0 0v40h400000v-40z", leftharpoondown: "M7 241c-4 4-6.333 8.667-7 14 0 5.333.667 9 2 11s5.333\n 5.333 12 10c90.667 54 156 130 196 228 3.333 10.667 6.333 16.333 9 17 2 .667 5\n 1 9 1h5c10.667 0 16.667-2 18-6 2-2.667 1-9.667-3-21-32-87.333-82.667-157.667\n-152-211l-3-3h399907v-40zM93 281 H400000 v-40L7 241z", leftharpoondownplus: "M7 435c-4 4-6.3 8.7-7 14 0 5.3.7 9 2 11s5.3 5.3 12\n 10c90.7 54 156 130 196 228 3.3 10.7 6.3 16.3 9 17 2 .7 5 1 9 1h5c10.7 0 16.7\n-2 18-6 2-2.7 1-9.7-3-21-32-87.3-82.7-157.7-152-211l-3-3h399907v-40H7zm93 0\nv40h399900v-40zM0 241v40h399900v-40zm0 0v40h399900v-40z", lefthook: "M400000 281 H103s-33-11.2-61-33.5S0 197.3 0 164s14.2-61.2 42.5\n-83.5C70.8 58.2 104 47 142 47 c16.7 0 25 6.7 25 20 0 12-8.7 18.7-26 20-40 3.3\n-68.7 15.7-86 37-10 12-15 25.3-15 40 0 22.7 9.8 40.7 29.5 54 19.7 13.3 43.5 21\n 71.5 23h399859zM103 281v-40h399897v40z", leftlinesegment: B("M40 281 V428 H0 V94 H40 V241 H400000 v40z"), leftbracketunder: B("M0 0 h120 V290 H399995 v120 H0z"), leftbracketover: B("M0 440 h120 V150 H399995 v-120 H0z"), leftmapsto: B("M40 281 V448H0V74H40V241H400000v40z"), leftToFrom: "M0 147h400000v40H0zm0 214c68 40 115.7 95.7 143 167h22c15.3 0 23\n-.3 23-1 0-1.3-5.3-13.7-16-37-18-35.3-41.3-69-70-101l-7-8h399905v-40H95l7-8\nc28.7-32 52-65.7 70-101 10.7-23.3 16-35.7 16-37 0-.7-7.7-1-23-1h-22C115.7 265.3\n 68 321 0 361zm0-174v-40h399900v40zm100 154v40h399900v-40z", longequal: B("M0 50 h400000 v40H0z m0 194h40000v40H0z"), midbrace: "M200428 334\nc-100.7-8.3-195.3-44-280-108-55.3-42-101.7-93-139-153l-9-14c-2.7 4-5.7 8.7-9 14\n-53.3 86.7-123.7 153-211 199-66.7 36-137.3 56.3-212 62H0V214h199568c178.3-11.7\n 311.7-78.3 403-201 6-8 9.7-12 11-12 .7-.7 6.7-1 18-1s17.3.3 18 1c1.3 0 5 4 11\n 12 44.7 59.3 101.3 106.3 170 141s145.3 54.3 229 60h199572v120z", midbraceunder: "M199572 214\nc100.7 8.3 195.3 44 280 108 55.3 42 101.7 93 139 153l9 14c2.7-4 5.7-8.7 9-14\n 53.3-86.7 123.7-153 211-199 66.7-36 137.3-56.3 212-62h199568v120H200432c-178.3\n 11.7-311.7 78.3-403 201-6 8-9.7 12-11 12-.7.7-6.7 1-18 1s-17.3-.3-18-1c-1.3 0\n-5-4-11-12-44.7-59.3-101.3-106.3-170-141s-145.3-54.3-229-60H0V214z", oiintSize1: "M512.6 71.6c272.6 0 320.3 106.8 320.3 178.2 0 70.8-47.7 177.6\n-320.3 177.6S193.1 320.6 193.1 249.8c0-71.4 46.9-178.2 319.5-178.2z\nm368.1 178.2c0-86.4-60.9-215.4-368.1-215.4-306.4 0-367.3 129-367.3 215.4 0 85.8\n60.9 214.8 367.3 214.8 307.2 0 368.1-129 368.1-214.8z", oiintSize2: "M757.8 100.1c384.7 0 451.1 137.6 451.1 230 0 91.3-66.4 228.8\n-451.1 228.8-386.3 0-452.7-137.5-452.7-228.8 0-92.4 66.4-230 452.7-230z\nm502.4 230c0-111.2-82.4-277.2-502.4-277.2s-504 166-504 277.2\nc0 110 84 276 504 276s502.4-166 502.4-276z", oiiintSize1: "M681.4 71.6c408.9 0 480.5 106.8 480.5 178.2 0 70.8-71.6 177.6\n-480.5 177.6S202.1 320.6 202.1 249.8c0-71.4 70.5-178.2 479.3-178.2z\nm525.8 178.2c0-86.4-86.8-215.4-525.7-215.4-437.9 0-524.7 129-524.7 215.4 0\n85.8 86.8 214.8 524.7 214.8 438.9 0 525.7-129 525.7-214.8z", oiiintSize2: "M1021.2 53c603.6 0 707.8 165.8 707.8 277.2 0 110-104.2 275.8\n-707.8 275.8-606 0-710.2-165.8-710.2-275.8C311 218.8 415.2 53 1021.2 53z\nm770.4 277.1c0-131.2-126.4-327.6-770.5-327.6S248.4 198.9 248.4 330.1\nc0 130 128.8 326.4 772.7 326.4s770.5-196.4 770.5-326.4z", rightarrow: "M0 241v40h399891c-47.3 35.3-84 78-110 128\n-16.7 32-27.7 63.7-33 95 0 1.3-.2 2.7-.5 4-.3 1.3-.5 2.3-.5 3 0 7.3 6.7 11 20\n 11 8 0 13.2-.8 15.5-2.5 2.3-1.7 4.2-5.5 5.5-11.5 2-13.3 5.7-27 11-41 14.7-44.7\n 39-84.5 73-119.5s73.7-60.2 119-75.5c6-2 9-5.7 9-11s-3-9-9-11c-45.3-15.3-85\n-40.5-119-75.5s-58.3-74.8-73-119.5c-4.7-14-8.3-27.3-11-40-1.3-6.7-3.2-10.8-5.5\n-12.5-2.3-1.7-7.5-2.5-15.5-2.5-14 0-21 3.7-21 11 0 2 2 10.3 6 25 20.7 83.3 67\n 151.7 139 205zm0 0v40h399900v-40z", rightbrace: "M400000 542l\n-6 6h-17c-12.7 0-19.3-.3-20-1-4-4-7.3-8.3-10-13-35.3-51.3-80.8-93.8-136.5-127.5\ns-117.2-55.8-184.5-66.5c-.7 0-2-.3-4-1-18.7-2.7-76-4.3-172-5H0V214h399571l6 1\nc124.7 8 235 61.7 331 161 31.3 33.3 59.7 72.7 85 118l7 13v35z", rightbraceunder: "M399994 0l6 6v35l-6 11c-56 104-135.3 181.3-238 232-57.3\n 28.7-117 45-179 50H-300V214h399897c43.3-7 81-15 113-26 100.7-33 179.7-91 237\n-174 2.7-5 6-9 10-13 .7-1 7.3-1 20-1h17z", rightgroup: "M0 80h399565c371 0 266.7 149.4 414 180 5.9 1.2 18 0 18 0 2 0\n 3-1 3-3v-38c-76-158-257-219-435-219H0z", rightgroupunder: "M0 262h399565c371 0 266.7-149.4 414-180 5.9-1.2 18 0 18\n 0 2 0 3 1 3 3v38c-76 158-257 219-435 219H0z", rightharpoon: "M0 241v40h399993c4.7-4.7 7-9.3 7-14 0-9.3\n-3.7-15.3-11-18-92.7-56.7-159-133.7-199-231-3.3-9.3-6-14.7-8-16-2-1.3-7-2-15-2\n-10.7 0-16.7 2-18 6-2 2.7-1 9.7 3 21 15.3 42 36.7 81.8 64 119.5 27.3 37.7 58\n 69.2 92 94.5zm0 0v40h399900v-40z", rightharpoonplus: "M0 241v40h399993c4.7-4.7 7-9.3 7-14 0-9.3-3.7-15.3-11\n-18-92.7-56.7-159-133.7-199-231-3.3-9.3-6-14.7-8-16-2-1.3-7-2-15-2-10.7 0-16.7\n 2-18 6-2 2.7-1 9.7 3 21 15.3 42 36.7 81.8 64 119.5 27.3 37.7 58 69.2 92 94.5z\nm0 0v40h399900v-40z m100 194v40h399900v-40zm0 0v40h399900v-40z", rightharpoondown: "M399747 511c0 7.3 6.7 11 20 11 8 0 13-.8 15-2.5s4.7-6.8\n 8-15.5c40-94 99.3-166.3 178-217 13.3-8 20.3-12.3 21-13 5.3-3.3 8.5-5.8 9.5\n-7.5 1-1.7 1.5-5.2 1.5-10.5s-2.3-10.3-7-15H0v40h399908c-34 25.3-64.7 57-92 95\n-27.3 38-48.7 77.7-64 119-3.3 8.7-5 14-5 16zM0 241v40h399900v-40z", rightharpoondownplus: "M399747 705c0 7.3 6.7 11 20 11 8 0 13-.8\n 15-2.5s4.7-6.8 8-15.5c40-94 99.3-166.3 178-217 13.3-8 20.3-12.3 21-13 5.3-3.3\n 8.5-5.8 9.5-7.5 1-1.7 1.5-5.2 1.5-10.5s-2.3-10.3-7-15H0v40h399908c-34 25.3\n-64.7 57-92 95-27.3 38-48.7 77.7-64 119-3.3 8.7-5 14-5 16zM0 435v40h399900v-40z\nm0-194v40h400000v-40zm0 0v40h400000v-40z", righthook: "M399859 241c-764 0 0 0 0 0 40-3.3 68.7-15.7 86-37 10-12 15-25.3\n 15-40 0-22.7-9.8-40.7-29.5-54-19.7-13.3-43.5-21-71.5-23-17.3-1.3-26-8-26-20 0\n-13.3 8.7-20 26-20 38 0 71 11.2 99 33.5 0 0 7 5.6 21 16.7 14 11.2 21 33.5 21\n 66.8s-14 61.2-42 83.5c-28 22.3-61 33.5-99 33.5L0 241z M0 281v-40h399859v40z", rightlinesegment: B("M399960 241 V94 h40 V428 h-40 V281 H0 v-40z"), rightbracketunder: B("M399995 0 h-120 V290 H0 v120 H400000z"), rightbracketover: B("M399995 440 h-120 V150 H0 v-120 H399995z"), rightToFrom: "M400000 167c-70.7-42-118-97.7-142-167h-23c-15.3 0-23 .3-23\n 1 0 1.3 5.3 13.7 16 37 18 35.3 41.3 69 70 101l7 8H0v40h399905l-7 8c-28.7 32\n-52 65.7-70 101-10.7 23.3-16 35.7-16 37 0 .7 7.7 1 23 1h23c24-69.3 71.3-125 142\n-167z M100 147v40h399900v-40zM0 341v40h399900v-40z", twoheadleftarrow: "M0 167c68 40\n 115.7 95.7 143 167h22c15.3 0 23-.3 23-1 0-1.3-5.3-13.7-16-37-18-35.3-41.3-69\n-70-101l-7-8h125l9 7c50.7 39.3 85 86 103 140h46c0-4.7-6.3-18.7-19-42-18-35.3\n-40-67.3-66-96l-9-9h399716v-40H284l9-9c26-28.7 48-60.7 66-96 12.7-23.333 19\n-37.333 19-42h-46c-18 54-52.3 100.7-103 140l-9 7H95l7-8c28.7-32 52-65.7 70-101\n 10.7-23.333 16-35.7 16-37 0-.7-7.7-1-23-1h-22C115.7 71.3 68 127 0 167z", twoheadrightarrow: "M400000 167\nc-68-40-115.7-95.7-143-167h-22c-15.3 0-23 .3-23 1 0 1.3 5.3 13.7 16 37 18 35.3\n 41.3 69 70 101l7 8h-125l-9-7c-50.7-39.3-85-86-103-140h-46c0 4.7 6.3 18.7 19 42\n 18 35.3 40 67.3 66 96l9 9H0v40h399716l-9 9c-26 28.7-48 60.7-66 96-12.7 23.333\n-19 37.333-19 42h46c18-54 52.3-100.7 103-140l9-7h125l-7 8c-28.7 32-52 65.7-70\n 101-10.7 23.333-16 35.7-16 37 0 .7 7.7 1 23 1h22c27.3-71.3 75-127 143-167z", tilde1: "M200 55.538c-77 0-168 73.953-177 73.953-3 0-7\n-2.175-9-5.437L2 97c-1-2-2-4-2-6 0-4 2-7 5-9l20-12C116 12 171 0 207 0c86 0\n 114 68 191 68 78 0 168-68 177-68 4 0 7 2 9 5l12 19c1 2.175 2 4.35 2 6.525 0\n 4.35-2 7.613-5 9.788l-19 13.05c-92 63.077-116.937 75.308-183 76.128\n-68.267.847-113-73.952-191-73.952z", tilde2: "M344 55.266c-142 0-300.638 81.316-311.5 86.418\n-8.01 3.762-22.5 10.91-23.5 5.562L1 120c-1-2-1-3-1-4 0-5 3-9 8-10l18.4-9C160.9\n 31.9 283 0 358 0c148 0 188 122 331 122s314-97 326-97c4 0 8 2 10 7l7 21.114\nc1 2.14 1 3.21 1 4.28 0 5.347-3 9.626-7 10.696l-22.3 12.622C852.6 158.372 751\n 181.476 676 181.476c-149 0-189-126.21-332-126.21z", tilde3: "M786 59C457 59 32 175.242 13 175.242c-6 0-10-3.457\n-11-10.37L.15 138c-1-7 3-12 10-13l19.2-6.4C378.4 40.7 634.3 0 804.3 0c337 0\n 411.8 157 746.8 157 328 0 754-112 773-112 5 0 10 3 11 9l1 14.075c1 8.066-.697\n 16.595-6.697 17.492l-21.052 7.31c-367.9 98.146-609.15 122.696-778.15 122.696\n -338 0-409-156.573-744-156.573z", tilde4: "M786 58C457 58 32 177.487 13 177.487c-6 0-10-3.345\n-11-10.035L.15 143c-1-7 3-12 10-13l22-6.7C381.2 35 637.15 0 807.15 0c337 0 409\n 177 744 177 328 0 754-127 773-127 5 0 10 3 11 9l1 14.794c1 7.805-3 13.38-9\n 14.495l-20.7 5.574c-366.85 99.79-607.3 139.372-776.3 139.372-338 0-409\n -175.236-744-175.236z", vec: "M377 20c0-5.333 1.833-10 5.5-14S391 0 397 0c4.667 0 8.667 1.667 12 5\n3.333 2.667 6.667 9 10 19 6.667 24.667 20.333 43.667 41 57 7.333 4.667 11\n10.667 11 18 0 6-1 10-3 12s-6.667 5-14 9c-28.667 14.667-53.667 35.667-75 63\n-1.333 1.333-3.167 3.5-5.5 6.5s-4 4.833-5 5.5c-1 .667-2.5 1.333-4.5 2s-4.333 1\n-7 1c-4.667 0-9.167-1.833-13.5-5.5S337 184 337 178c0-12.667 15.667-32.333 47-59\nH213l-171-1c-8.667-6-13-12.333-13-19 0-4.667 4.333-11.333 13-20h359\nc-16-25.333-24-45-24-59z", widehat1: "M529 0h5l519 115c5 1 9 5 9 10 0 1-1 2-1 3l-4 22\nc-1 5-5 9-11 9h-2L532 67 19 159h-2c-5 0-9-4-11-9l-5-22c-1-6 2-12 8-13z", widehat2: "M1181 0h2l1171 176c6 0 10 5 10 11l-2 23c-1 6-5 10\n-11 10h-1L1182 67 15 220h-1c-6 0-10-4-11-10l-2-23c-1-6 4-11 10-11z", widehat3: "M1181 0h2l1171 236c6 0 10 5 10 11l-2 23c-1 6-5 10\n-11 10h-1L1182 67 15 280h-1c-6 0-10-4-11-10l-2-23c-1-6 4-11 10-11z", widehat4: "M1181 0h2l1171 296c6 0 10 5 10 11l-2 23c-1 6-5 10\n-11 10h-1L1182 67 15 340h-1c-6 0-10-4-11-10l-2-23c-1-6 4-11 10-11z", widecheck1: "M529,159h5l519,-115c5,-1,9,-5,9,-10c0,-1,-1,-2,-1,-3l-4,-22c-1,\n-5,-5,-9,-11,-9h-2l-512,92l-513,-92h-2c-5,0,-9,4,-11,9l-5,22c-1,6,2,12,8,13z", widecheck2: "M1181,220h2l1171,-176c6,0,10,-5,10,-11l-2,-23c-1,-6,-5,-10,\n-11,-10h-1l-1168,153l-1167,-153h-1c-6,0,-10,4,-11,10l-2,23c-1,6,4,11,10,11z", widecheck3: "M1181,280h2l1171,-236c6,0,10,-5,10,-11l-2,-23c-1,-6,-5,-10,\n-11,-10h-1l-1168,213l-1167,-213h-1c-6,0,-10,4,-11,10l-2,23c-1,6,4,11,10,11z", widecheck4: "M1181,340h2l1171,-296c6,0,10,-5,10,-11l-2,-23c-1,-6,-5,-10,\n-11,-10h-1l-1168,273l-1167,-273h-1c-6,0,-10,4,-11,10l-2,23c-1,6,4,11,10,11z", baraboveleftarrow: "M400000 620h-399890l3 -3c68.7 -52.7 113.7 -120 135 -202\nc4 -14.7 6 -23 6 -25c0 -7.3 -7 -11 -21 -11c-8 0 -13.2 0.8 -15.5 2.5\nc-2.3 1.7 -4.2 5.8 -5.5 12.5c-1.3 4.7 -2.7 10.3 -4 17c-12 48.7 -34.8 92 -68.5 130\ns-74.2 66.3 -121.5 85c-10 4 -16 7.7 -18 11c0 8.7 6 14.3 18 17c47.3 18.7 87.8 47\n121.5 85s56.5 81.3 68.5 130c0.7 2 1.3 5 2 9s1.2 6.7 1.5 8c0.3 1.3 1 3.3 2 6\ns2.2 4.5 3.5 5.5c1.3 1 3.3 1.8 6 2.5s6 1 10 1c14 0 21 -3.7 21 -11\nc0 -2 -2 -10.3 -6 -25c-20 -79.3 -65 -146.7 -135 -202l-3 -3h399890z\nM100 620v40h399900v-40z M0 241v40h399900v-40zM0 241v40h399900v-40z", rightarrowabovebar: "M0 241v40h399891c-47.3 35.3-84 78-110 128-16.7 32\n-27.7 63.7-33 95 0 1.3-.2 2.7-.5 4-.3 1.3-.5 2.3-.5 3 0 7.3 6.7 11 20 11 8 0\n13.2-.8 15.5-2.5 2.3-1.7 4.2-5.5 5.5-11.5 2-13.3 5.7-27 11-41 14.7-44.7 39\n-84.5 73-119.5s73.7-60.2 119-75.5c6-2 9-5.7 9-11s-3-9-9-11c-45.3-15.3-85-40.5\n-119-75.5s-58.3-74.8-73-119.5c-4.7-14-8.3-27.3-11-40-1.3-6.7-3.2-10.8-5.5\n-12.5-2.3-1.7-7.5-2.5-15.5-2.5-14 0-21 3.7-21 11 0 2 2 10.3 6 25 20.7 83.3 67\n151.7 139 205zm96 379h399894v40H0zm0 0h399904v40H0z", baraboveshortleftharpoon: "M507,435c-4,4,-6.3,8.7,-7,14c0,5.3,0.7,9,2,11\nc1.3,2,5.3,5.3,12,10c90.7,54,156,130,196,228c3.3,10.7,6.3,16.3,9,17\nc2,0.7,5,1,9,1c0,0,5,0,5,0c10.7,0,16.7,-2,18,-6c2,-2.7,1,-9.7,-3,-21\nc-32,-87.3,-82.7,-157.7,-152,-211c0,0,-3,-3,-3,-3l399351,0l0,-40\nc-398570,0,-399437,0,-399437,0z M593 435 v40 H399500 v-40z\nM0 281 v-40 H399908 v40z M0 281 v-40 H399908 v40z", rightharpoonaboveshortbar: "M0,241 l0,40c399126,0,399993,0,399993,0\nc4.7,-4.7,7,-9.3,7,-14c0,-9.3,-3.7,-15.3,-11,-18c-92.7,-56.7,-159,-133.7,-199,\n-231c-3.3,-9.3,-6,-14.7,-8,-16c-2,-1.3,-7,-2,-15,-2c-10.7,0,-16.7,2,-18,6\nc-2,2.7,-1,9.7,3,21c15.3,42,36.7,81.8,64,119.5c27.3,37.7,58,69.2,92,94.5z\nM0 241 v40 H399908 v-40z M0 475 v-40 H399500 v40z M0 475 v-40 H399500 v40z", shortbaraboveleftharpoon: "M7,435c-4,4,-6.3,8.7,-7,14c0,5.3,0.7,9,2,11\nc1.3,2,5.3,5.3,12,10c90.7,54,156,130,196,228c3.3,10.7,6.3,16.3,9,17c2,0.7,5,1,9,\n1c0,0,5,0,5,0c10.7,0,16.7,-2,18,-6c2,-2.7,1,-9.7,-3,-21c-32,-87.3,-82.7,-157.7,\n-152,-211c0,0,-3,-3,-3,-3l399907,0l0,-40c-399126,0,-399993,0,-399993,0z\nM93 435 v40 H400000 v-40z M500 241 v40 H400000 v-40z M500 241 v40 H400000 v-40z", shortrightharpoonabovebar: "M53,241l0,40c398570,0,399437,0,399437,0\nc4.7,-4.7,7,-9.3,7,-14c0,-9.3,-3.7,-15.3,-11,-18c-92.7,-56.7,-159,-133.7,-199,\n-231c-3.3,-9.3,-6,-14.7,-8,-16c-2,-1.3,-7,-2,-15,-2c-10.7,0,-16.7,2,-18,6\nc-2,2.7,-1,9.7,3,21c15.3,42,36.7,81.8,64,119.5c27.3,37.7,58,69.2,92,94.5z\nM500 241 v40 H399408 v-40z M500 435 v40 H400000 v-40z" };
          class I {
            constructor(e2) {
              this.children = void 0, this.classes = void 0, this.height = void 0, this.depth = void 0, this.maxFontSize = void 0, this.style = void 0, this.children = e2, this.classes = [], this.height = 0, this.depth = 0, this.maxFontSize = 0, this.style = {};
            }
            hasClass(e2) {
              return this.classes.includes(e2);
            }
            toNode() {
              const e2 = document.createDocumentFragment();
              for (let t2 = 0; t2 < this.children.length; t2++) e2.appendChild(this.children[t2].toNode());
              return e2;
            }
            toMarkup() {
              let e2 = "";
              for (let t2 = 0; t2 < this.children.length; t2++) e2 += this.children[t2].toMarkup();
              return e2;
            }
            toText() {
              return this.children.map((e2) => {
                if ("toText" in e2) return e2.toText();
                throw new Error("Expected MathDomNode with toText, got " + e2.constructor.name);
              }).join("");
            }
          }
          const R = { pt: 1, mm: 7227 / 2540, cm: 7227 / 254, in: 72.27, bp: 1.00375, pc: 12, dd: 1238 / 1157, cc: 14856 / 1157, nd: 685 / 642, nc: 1370 / 107, sp: 1 / 65536, px: 1.00375 }, E = { ex: true, em: true, mu: true }, H = function(e2) {
            return "string" != typeof e2 && (e2 = e2.unit), e2 in R || e2 in E || "ex" === e2;
          }, N = function(e2, t2) {
            let r5;
            if (e2.unit in R) r5 = R[e2.unit] / t2.fontMetrics().ptPerEm / t2.sizeMultiplier;
            else if ("mu" === e2.unit) r5 = t2.fontMetrics().cssEmPerMu;
            else {
              let o2;
              if (o2 = t2.style.isTight() ? t2.havingStyle(t2.style.text()) : t2, "ex" === e2.unit) r5 = o2.fontMetrics().xHeight;
              else {
                if ("em" !== e2.unit) throw new n("Invalid unit: '" + e2.unit + "'");
                r5 = o2.fontMetrics().quad;
              }
              o2 !== t2 && (r5 *= o2.sizeMultiplier / t2.sizeMultiplier);
            }
            return Math.min(e2.number * r5, t2.maxSize);
          }, O = function(e2) {
            return +e2.toFixed(4) + "em";
          }, D = function(e2) {
            return e2.filter((e3) => e3).join(" ");
          }, L = function(e2) {
            let t2 = "";
            for (const r5 of Object.keys(e2)) {
              const n2 = e2[r5];
              void 0 !== n2 && (t2 += s(r5) + ":" + n2 + ";");
            }
            return t2;
          }, P2 = function(e2, t2, r5) {
            if (this.classes = e2 || [], this.attributes = {}, this.height = 0, this.depth = 0, this.maxFontSize = 0, this.style = r5 || {}, t2) {
              t2.style.isTight() && this.classes.push("mtight");
              const e3 = t2.getColor();
              e3 && (this.style.color = e3);
            }
          }, F = function(e2) {
            const t2 = document.createElement(e2);
            t2.className = D(this.classes), Object.assign(t2.style, this.style);
            for (const e3 of Object.keys(this.attributes)) t2.setAttribute(e3, this.attributes[e3]);
            for (let e3 = 0; e3 < this.children.length; e3++) t2.appendChild(this.children[e3].toNode());
            return t2;
          }, V = /[\s"'>/=\x00-\x1f]/, G = function(e2) {
            let t2 = "<" + e2;
            this.classes.length && (t2 += ' class="' + a(D(this.classes)) + '"');
            const r5 = L(this.style);
            r5 && (t2 += ' style="' + a(r5) + '"');
            for (const e3 of Object.keys(this.attributes)) {
              if (V.test(e3)) throw new n("Invalid attribute name '" + e3 + "'");
              t2 += " " + e3 + '="' + a(this.attributes[e3]) + '"';
            }
            t2 += ">";
            for (let e3 = 0; e3 < this.children.length; e3++) t2 += this.children[e3].toMarkup();
            return t2 += "</" + e2 + ">", t2;
          };
          class U {
            constructor(e2, t2, r5, n2) {
              this.children = void 0, this.attributes = void 0, this.classes = void 0, this.height = void 0, this.depth = void 0, this.width = void 0, this.maxFontSize = void 0, this.style = void 0, this.italic = void 0, P2.call(this, e2, r5, n2), this.children = t2 || [];
            }
            setAttribute(e2, t2) {
              this.attributes[e2] = t2;
            }
            hasClass(e2) {
              return this.classes.includes(e2);
            }
            toNode() {
              return F.call(this, "span");
            }
            toMarkup() {
              return G.call(this, "span");
            }
          }
          class X {
            constructor(e2, t2, r5, n2) {
              this.children = void 0, this.attributes = void 0, this.classes = void 0, this.height = void 0, this.depth = void 0, this.maxFontSize = void 0, this.style = void 0, P2.call(this, t2, n2), this.children = r5 || [], this.setAttribute("href", e2);
            }
            setAttribute(e2, t2) {
              this.attributes[e2] = t2;
            }
            hasClass(e2) {
              return this.classes.includes(e2);
            }
            toNode() {
              return F.call(this, "a");
            }
            toMarkup() {
              return G.call(this, "a");
            }
          }
          class Y {
            constructor(e2, t2, r5) {
              this.src = void 0, this.alt = void 0, this.classes = void 0, this.height = void 0, this.depth = void 0, this.maxFontSize = void 0, this.style = void 0, this.alt = t2, this.src = e2, this.classes = ["mord"], this.height = 0, this.depth = 0, this.maxFontSize = 0, this.style = r5;
            }
            hasClass(e2) {
              return this.classes.includes(e2);
            }
            toNode() {
              const e2 = document.createElement("img");
              return e2.src = this.src, e2.alt = this.alt, e2.className = "mord", Object.assign(e2.style, this.style), e2;
            }
            toMarkup() {
              let e2 = '<img src="' + a(this.src) + '" alt="' + a(this.alt) + '"';
              const t2 = L(this.style);
              return t2 && (e2 += ' style="' + a(t2) + '"'), e2 += "'/>", e2;
            }
          }
          const j = { "î": "ı̂", "ï": "ı̈", "í": "ı́", "ì": "ı̀" };
          class W {
            constructor(e2, t2, r5, n2, o2, s2, i2, l2) {
              this.text = void 0, this.height = void 0, this.depth = void 0, this.italic = void 0, this.skew = void 0, this.width = void 0, this.maxFontSize = void 0, this.classes = void 0, this.style = void 0, this.text = e2, this.height = t2 || 0, this.depth = r5 || 0, this.italic = n2 || 0, this.skew = o2 || 0, this.width = s2 || 0, this.classes = i2 || [], this.style = l2 || {}, this.maxFontSize = 0;
              const a2 = function(e3) {
                for (let t3 = 0; t3 < M2.length; t3++) {
                  const r6 = M2[t3];
                  for (let t4 = 0; t4 < r6.blocks.length; t4++) {
                    const n3 = r6.blocks[t4];
                    if (e3 >= n3[0] && e3 <= n3[1]) return r6.name;
                  }
                }
                return null;
              }(this.text.charCodeAt(0));
              a2 && this.classes.push(a2 + "_fallback"), /[\xee\xef\xed\xec]/.test(this.text) && (this.text = j[this.text]);
            }
            hasClass(e2) {
              return this.classes.includes(e2);
            }
            toNode() {
              const e2 = document.createTextNode(this.text);
              let t2 = null;
              return this.italic > 0 && (t2 = document.createElement("span"), t2.style.marginRight = O(this.italic)), this.classes.length > 0 && (t2 = t2 || document.createElement("span"), t2.className = D(this.classes)), Object.keys(this.style).length > 0 && (t2 = t2 || document.createElement("span"), Object.assign(t2.style, this.style)), t2 ? (t2.appendChild(e2), t2) : e2;
            }
            toMarkup() {
              let e2 = false, t2 = "<span";
              this.classes.length && (e2 = true, t2 += ' class="', t2 += a(D(this.classes)), t2 += '"');
              let r5 = "";
              this.italic > 0 && (r5 += "margin-right:" + O(this.italic) + ";"), r5 += L(this.style), r5 && (e2 = true, t2 += ' style="' + a(r5) + '"');
              const n2 = a(this.text);
              return e2 ? (t2 += ">", t2 += n2, t2 += "</span>", t2) : n2;
            }
          }
          class _ {
            constructor(e2, t2) {
              this.children = void 0, this.attributes = void 0, this.children = e2 || [], this.attributes = t2 || {};
            }
            toNode() {
              const e2 = document.createElementNS("http://www.w3.org/2000/svg", "svg");
              for (const t2 of Object.keys(this.attributes)) e2.setAttribute(t2, this.attributes[t2]);
              for (let t2 = 0; t2 < this.children.length; t2++) e2.appendChild(this.children[t2].toNode());
              return e2;
            }
            toMarkup() {
              let e2 = '<svg xmlns="http://www.w3.org/2000/svg"';
              for (const t2 of Object.keys(this.attributes)) e2 += " " + t2 + '="' + a(this.attributes[t2]) + '"';
              e2 += ">";
              for (let t2 = 0; t2 < this.children.length; t2++) e2 += this.children[t2].toMarkup();
              return e2 += "</svg>", e2;
            }
          }
          class $ {
            constructor(e2, t2) {
              this.pathName = void 0, this.alternate = void 0, this.pathName = e2, this.alternate = t2;
            }
            toNode() {
              const e2 = document.createElementNS("http://www.w3.org/2000/svg", "path");
              return this.alternate ? e2.setAttribute("d", this.alternate) : e2.setAttribute("d", q[this.pathName]), e2;
            }
            toMarkup() {
              return this.alternate ? '<path d="' + a(this.alternate) + '"/>' : '<path d="' + a(q[this.pathName]) + '"/>';
            }
          }
          class Z {
            constructor(e2) {
              this.attributes = void 0, this.attributes = e2 || {};
            }
            toNode() {
              const e2 = document.createElementNS("http://www.w3.org/2000/svg", "line");
              for (const t2 of Object.keys(this.attributes)) e2.setAttribute(t2, this.attributes[t2]);
              return e2;
            }
            toMarkup() {
              let e2 = "<line";
              for (const t2 of Object.keys(this.attributes)) e2 += " " + t2 + '="' + a(this.attributes[t2]) + '"';
              return e2 += "/>", e2;
            }
          }
          var K = { "AMS-Regular": { 32: [0, 0, 0, 0, 0.25], 65: [0, 0.68889, 0, 0, 0.72222], 66: [0, 0.68889, 0, 0, 0.66667], 67: [0, 0.68889, 0, 0, 0.72222], 68: [0, 0.68889, 0, 0, 0.72222], 69: [0, 0.68889, 0, 0, 0.66667], 70: [0, 0.68889, 0, 0, 0.61111], 71: [0, 0.68889, 0, 0, 0.77778], 72: [0, 0.68889, 0, 0, 0.77778], 73: [0, 0.68889, 0, 0, 0.38889], 74: [0.16667, 0.68889, 0, 0, 0.5], 75: [0, 0.68889, 0, 0, 0.77778], 76: [0, 0.68889, 0, 0, 0.66667], 77: [0, 0.68889, 0, 0, 0.94445], 78: [0, 0.68889, 0, 0, 0.72222], 79: [0.16667, 0.68889, 0, 0, 0.77778], 80: [0, 0.68889, 0, 0, 0.61111], 81: [0.16667, 0.68889, 0, 0, 0.77778], 82: [0, 0.68889, 0, 0, 0.72222], 83: [0, 0.68889, 0, 0, 0.55556], 84: [0, 0.68889, 0, 0, 0.66667], 85: [0, 0.68889, 0, 0, 0.72222], 86: [0, 0.68889, 0, 0, 0.72222], 87: [0, 0.68889, 0, 0, 1], 88: [0, 0.68889, 0, 0, 0.72222], 89: [0, 0.68889, 0, 0, 0.72222], 90: [0, 0.68889, 0, 0, 0.66667], 107: [0, 0.68889, 0, 0, 0.55556], 160: [0, 0, 0, 0, 0.25], 165: [0, 0.675, 0.025, 0, 0.75], 174: [0.15559, 0.69224, 0, 0, 0.94666], 240: [0, 0.68889, 0, 0, 0.55556], 295: [0, 0.68889, 0, 0, 0.54028], 710: [0, 0.825, 0, 0, 2.33334], 732: [0, 0.9, 0, 0, 2.33334], 770: [0, 0.825, 0, 0, 2.33334], 771: [0, 0.9, 0, 0, 2.33334], 989: [0.08167, 0.58167, 0, 0, 0.77778], 1008: [0, 0.43056, 0.04028, 0, 0.66667], 8245: [0, 0.54986, 0, 0, 0.275], 8463: [0, 0.68889, 0, 0, 0.54028], 8487: [0, 0.68889, 0, 0, 0.72222], 8498: [0, 0.68889, 0, 0, 0.55556], 8502: [0, 0.68889, 0, 0, 0.66667], 8503: [0, 0.68889, 0, 0, 0.44445], 8504: [0, 0.68889, 0, 0, 0.66667], 8513: [0, 0.68889, 0, 0, 0.63889], 8592: [-0.03598, 0.46402, 0, 0, 0.5], 8594: [-0.03598, 0.46402, 0, 0, 0.5], 8602: [-0.13313, 0.36687, 0, 0, 1], 8603: [-0.13313, 0.36687, 0, 0, 1], 8606: [0.01354, 0.52239, 0, 0, 1], 8608: [0.01354, 0.52239, 0, 0, 1], 8610: [0.01354, 0.52239, 0, 0, 1.11111], 8611: [0.01354, 0.52239, 0, 0, 1.11111], 8619: [0, 0.54986, 0, 0, 1], 8620: [0, 0.54986, 0, 0, 1], 8621: [-0.13313, 0.37788, 0, 0, 1.38889], 8622: [-0.13313, 0.36687, 0, 0, 1], 8624: [0, 0.69224, 0, 0, 0.5], 8625: [0, 0.69224, 0, 0, 0.5], 8630: [0, 0.43056, 0, 0, 1], 8631: [0, 0.43056, 0, 0, 1], 8634: [0.08198, 0.58198, 0, 0, 0.77778], 8635: [0.08198, 0.58198, 0, 0, 0.77778], 8638: [0.19444, 0.69224, 0, 0, 0.41667], 8639: [0.19444, 0.69224, 0, 0, 0.41667], 8642: [0.19444, 0.69224, 0, 0, 0.41667], 8643: [0.19444, 0.69224, 0, 0, 0.41667], 8644: [0.1808, 0.675, 0, 0, 1], 8646: [0.1808, 0.675, 0, 0, 1], 8647: [0.1808, 0.675, 0, 0, 1], 8648: [0.19444, 0.69224, 0, 0, 0.83334], 8649: [0.1808, 0.675, 0, 0, 1], 8650: [0.19444, 0.69224, 0, 0, 0.83334], 8651: [0.01354, 0.52239, 0, 0, 1], 8652: [0.01354, 0.52239, 0, 0, 1], 8653: [-0.13313, 0.36687, 0, 0, 1], 8654: [-0.13313, 0.36687, 0, 0, 1], 8655: [-0.13313, 0.36687, 0, 0, 1], 8666: [0.13667, 0.63667, 0, 0, 1], 8667: [0.13667, 0.63667, 0, 0, 1], 8669: [-0.13313, 0.37788, 0, 0, 1], 8672: [-0.064, 0.437, 0, 0, 1.334], 8674: [-0.064, 0.437, 0, 0, 1.334], 8705: [0, 0.825, 0, 0, 0.5], 8708: [0, 0.68889, 0, 0, 0.55556], 8709: [0.08167, 0.58167, 0, 0, 0.77778], 8717: [0, 0.43056, 0, 0, 0.42917], 8722: [-0.03598, 0.46402, 0, 0, 0.5], 8724: [0.08198, 0.69224, 0, 0, 0.77778], 8726: [0.08167, 0.58167, 0, 0, 0.77778], 8733: [0, 0.69224, 0, 0, 0.77778], 8736: [0, 0.69224, 0, 0, 0.72222], 8737: [0, 0.69224, 0, 0, 0.72222], 8738: [0.03517, 0.52239, 0, 0, 0.72222], 8739: [0.08167, 0.58167, 0, 0, 0.22222], 8740: [0.25142, 0.74111, 0, 0, 0.27778], 8741: [0.08167, 0.58167, 0, 0, 0.38889], 8742: [0.25142, 0.74111, 0, 0, 0.5], 8756: [0, 0.69224, 0, 0, 0.66667], 8757: [0, 0.69224, 0, 0, 0.66667], 8764: [-0.13313, 0.36687, 0, 0, 0.77778], 8765: [-0.13313, 0.37788, 0, 0, 0.77778], 8769: [-0.13313, 0.36687, 0, 0, 0.77778], 8770: [-0.03625, 0.46375, 0, 0, 0.77778], 8774: [0.30274, 0.79383, 0, 0, 0.77778], 8776: [-0.01688, 0.48312, 0, 0, 0.77778], 8778: [0.08167, 0.58167, 0, 0, 0.77778], 8782: [0.06062, 0.54986, 0, 0, 0.77778], 8783: [0.06062, 0.54986, 0, 0, 0.77778], 8785: [0.08198, 0.58198, 0, 0, 0.77778], 8786: [0.08198, 0.58198, 0, 0, 0.77778], 8787: [0.08198, 0.58198, 0, 0, 0.77778], 8790: [0, 0.69224, 0, 0, 0.77778], 8791: [0.22958, 0.72958, 0, 0, 0.77778], 8796: [0.08198, 0.91667, 0, 0, 0.77778], 8806: [0.25583, 0.75583, 0, 0, 0.77778], 8807: [0.25583, 0.75583, 0, 0, 0.77778], 8808: [0.25142, 0.75726, 0, 0, 0.77778], 8809: [0.25142, 0.75726, 0, 0, 0.77778], 8812: [0.25583, 0.75583, 0, 0, 0.5], 8814: [0.20576, 0.70576, 0, 0, 0.77778], 8815: [0.20576, 0.70576, 0, 0, 0.77778], 8816: [0.30274, 0.79383, 0, 0, 0.77778], 8817: [0.30274, 0.79383, 0, 0, 0.77778], 8818: [0.22958, 0.72958, 0, 0, 0.77778], 8819: [0.22958, 0.72958, 0, 0, 0.77778], 8822: [0.1808, 0.675, 0, 0, 0.77778], 8823: [0.1808, 0.675, 0, 0, 0.77778], 8828: [0.13667, 0.63667, 0, 0, 0.77778], 8829: [0.13667, 0.63667, 0, 0, 0.77778], 8830: [0.22958, 0.72958, 0, 0, 0.77778], 8831: [0.22958, 0.72958, 0, 0, 0.77778], 8832: [0.20576, 0.70576, 0, 0, 0.77778], 8833: [0.20576, 0.70576, 0, 0, 0.77778], 8840: [0.30274, 0.79383, 0, 0, 0.77778], 8841: [0.30274, 0.79383, 0, 0, 0.77778], 8842: [0.13597, 0.63597, 0, 0, 0.77778], 8843: [0.13597, 0.63597, 0, 0, 0.77778], 8847: [0.03517, 0.54986, 0, 0, 0.77778], 8848: [0.03517, 0.54986, 0, 0, 0.77778], 8858: [0.08198, 0.58198, 0, 0, 0.77778], 8859: [0.08198, 0.58198, 0, 0, 0.77778], 8861: [0.08198, 0.58198, 0, 0, 0.77778], 8862: [0, 0.675, 0, 0, 0.77778], 8863: [0, 0.675, 0, 0, 0.77778], 8864: [0, 0.675, 0, 0, 0.77778], 8865: [0, 0.675, 0, 0, 0.77778], 8872: [0, 0.69224, 0, 0, 0.61111], 8873: [0, 0.69224, 0, 0, 0.72222], 8874: [0, 0.69224, 0, 0, 0.88889], 8876: [0, 0.68889, 0, 0, 0.61111], 8877: [0, 0.68889, 0, 0, 0.61111], 8878: [0, 0.68889, 0, 0, 0.72222], 8879: [0, 0.68889, 0, 0, 0.72222], 8882: [0.03517, 0.54986, 0, 0, 0.77778], 8883: [0.03517, 0.54986, 0, 0, 0.77778], 8884: [0.13667, 0.63667, 0, 0, 0.77778], 8885: [0.13667, 0.63667, 0, 0, 0.77778], 8888: [0, 0.54986, 0, 0, 1.11111], 8890: [0.19444, 0.43056, 0, 0, 0.55556], 8891: [0.19444, 0.69224, 0, 0, 0.61111], 8892: [0.19444, 0.69224, 0, 0, 0.61111], 8901: [0, 0.54986, 0, 0, 0.27778], 8903: [0.08167, 0.58167, 0, 0, 0.77778], 8905: [0.08167, 0.58167, 0, 0, 0.77778], 8906: [0.08167, 0.58167, 0, 0, 0.77778], 8907: [0, 0.69224, 0, 0, 0.77778], 8908: [0, 0.69224, 0, 0, 0.77778], 8909: [-0.03598, 0.46402, 0, 0, 0.77778], 8910: [0, 0.54986, 0, 0, 0.76042], 8911: [0, 0.54986, 0, 0, 0.76042], 8912: [0.03517, 0.54986, 0, 0, 0.77778], 8913: [0.03517, 0.54986, 0, 0, 0.77778], 8914: [0, 0.54986, 0, 0, 0.66667], 8915: [0, 0.54986, 0, 0, 0.66667], 8916: [0, 0.69224, 0, 0, 0.66667], 8918: [0.0391, 0.5391, 0, 0, 0.77778], 8919: [0.0391, 0.5391, 0, 0, 0.77778], 8920: [0.03517, 0.54986, 0, 0, 1.33334], 8921: [0.03517, 0.54986, 0, 0, 1.33334], 8922: [0.38569, 0.88569, 0, 0, 0.77778], 8923: [0.38569, 0.88569, 0, 0, 0.77778], 8926: [0.13667, 0.63667, 0, 0, 0.77778], 8927: [0.13667, 0.63667, 0, 0, 0.77778], 8928: [0.30274, 0.79383, 0, 0, 0.77778], 8929: [0.30274, 0.79383, 0, 0, 0.77778], 8934: [0.23222, 0.74111, 0, 0, 0.77778], 8935: [0.23222, 0.74111, 0, 0, 0.77778], 8936: [0.23222, 0.74111, 0, 0, 0.77778], 8937: [0.23222, 0.74111, 0, 0, 0.77778], 8938: [0.20576, 0.70576, 0, 0, 0.77778], 8939: [0.20576, 0.70576, 0, 0, 0.77778], 8940: [0.30274, 0.79383, 0, 0, 0.77778], 8941: [0.30274, 0.79383, 0, 0, 0.77778], 8994: [0.19444, 0.69224, 0, 0, 0.77778], 8995: [0.19444, 0.69224, 0, 0, 0.77778], 9416: [0.15559, 0.69224, 0, 0, 0.90222], 9484: [0, 0.69224, 0, 0, 0.5], 9488: [0, 0.69224, 0, 0, 0.5], 9492: [0, 0.37788, 0, 0, 0.5], 9496: [0, 0.37788, 0, 0, 0.5], 9585: [0.19444, 0.68889, 0, 0, 0.88889], 9586: [0.19444, 0.74111, 0, 0, 0.88889], 9632: [0, 0.675, 0, 0, 0.77778], 9633: [0, 0.675, 0, 0, 0.77778], 9650: [0, 0.54986, 0, 0, 0.72222], 9651: [0, 0.54986, 0, 0, 0.72222], 9654: [0.03517, 0.54986, 0, 0, 0.77778], 9660: [0, 0.54986, 0, 0, 0.72222], 9661: [0, 0.54986, 0, 0, 0.72222], 9664: [0.03517, 0.54986, 0, 0, 0.77778], 9674: [0.11111, 0.69224, 0, 0, 0.66667], 9733: [0.19444, 0.69224, 0, 0, 0.94445], 10003: [0, 0.69224, 0, 0, 0.83334], 10016: [0, 0.69224, 0, 0, 0.83334], 10731: [0.11111, 0.69224, 0, 0, 0.66667], 10846: [0.19444, 0.75583, 0, 0, 0.61111], 10877: [0.13667, 0.63667, 0, 0, 0.77778], 10878: [0.13667, 0.63667, 0, 0, 0.77778], 10885: [0.25583, 0.75583, 0, 0, 0.77778], 10886: [0.25583, 0.75583, 0, 0, 0.77778], 10887: [0.13597, 0.63597, 0, 0, 0.77778], 10888: [0.13597, 0.63597, 0, 0, 0.77778], 10889: [0.26167, 0.75726, 0, 0, 0.77778], 10890: [0.26167, 0.75726, 0, 0, 0.77778], 10891: [0.48256, 0.98256, 0, 0, 0.77778], 10892: [0.48256, 0.98256, 0, 0, 0.77778], 10901: [0.13667, 0.63667, 0, 0, 0.77778], 10902: [0.13667, 0.63667, 0, 0, 0.77778], 10933: [0.25142, 0.75726, 0, 0, 0.77778], 10934: [0.25142, 0.75726, 0, 0, 0.77778], 10935: [0.26167, 0.75726, 0, 0, 0.77778], 10936: [0.26167, 0.75726, 0, 0, 0.77778], 10937: [0.26167, 0.75726, 0, 0, 0.77778], 10938: [0.26167, 0.75726, 0, 0, 0.77778], 10949: [0.25583, 0.75583, 0, 0, 0.77778], 10950: [0.25583, 0.75583, 0, 0, 0.77778], 10955: [0.28481, 0.79383, 0, 0, 0.77778], 10956: [0.28481, 0.79383, 0, 0, 0.77778], 57350: [0.08167, 0.58167, 0, 0, 0.22222], 57351: [0.08167, 0.58167, 0, 0, 0.38889], 57352: [0.08167, 0.58167, 0, 0, 0.77778], 57353: [0, 0.43056, 0.04028, 0, 0.66667], 57356: [0.25142, 0.75726, 0, 0, 0.77778], 57357: [0.25142, 0.75726, 0, 0, 0.77778], 57358: [0.41951, 0.91951, 0, 0, 0.77778], 57359: [0.30274, 0.79383, 0, 0, 0.77778], 57360: [0.30274, 0.79383, 0, 0, 0.77778], 57361: [0.41951, 0.91951, 0, 0, 0.77778], 57366: [0.25142, 0.75726, 0, 0, 0.77778], 57367: [0.25142, 0.75726, 0, 0, 0.77778], 57368: [0.25142, 0.75726, 0, 0, 0.77778], 57369: [0.25142, 0.75726, 0, 0, 0.77778], 57370: [0.13597, 0.63597, 0, 0, 0.77778], 57371: [0.13597, 0.63597, 0, 0, 0.77778] }, "Caligraphic-Regular": { 32: [0, 0, 0, 0, 0.25], 65: [0, 0.68333, 0, 0.19445, 0.79847], 66: [0, 0.68333, 0.03041, 0.13889, 0.65681], 67: [0, 0.68333, 0.05834, 0.13889, 0.52653], 68: [0, 0.68333, 0.02778, 0.08334, 0.77139], 69: [0, 0.68333, 0.08944, 0.11111, 0.52778], 70: [0, 0.68333, 0.09931, 0.11111, 0.71875], 71: [0.09722, 0.68333, 0.0593, 0.11111, 0.59487], 72: [0, 0.68333, 965e-5, 0.11111, 0.84452], 73: [0, 0.68333, 0.07382, 0, 0.54452], 74: [0.09722, 0.68333, 0.18472, 0.16667, 0.67778], 75: [0, 0.68333, 0.01445, 0.05556, 0.76195], 76: [0, 0.68333, 0, 0.13889, 0.68972], 77: [0, 0.68333, 0, 0.13889, 1.2009], 78: [0, 0.68333, 0.14736, 0.08334, 0.82049], 79: [0, 0.68333, 0.02778, 0.11111, 0.79611], 80: [0, 0.68333, 0.08222, 0.08334, 0.69556], 81: [0.09722, 0.68333, 0, 0.11111, 0.81667], 82: [0, 0.68333, 0, 0.08334, 0.8475], 83: [0, 0.68333, 0.075, 0.13889, 0.60556], 84: [0, 0.68333, 0.25417, 0, 0.54464], 85: [0, 0.68333, 0.09931, 0.08334, 0.62583], 86: [0, 0.68333, 0.08222, 0, 0.61278], 87: [0, 0.68333, 0.08222, 0.08334, 0.98778], 88: [0, 0.68333, 0.14643, 0.13889, 0.7133], 89: [0.09722, 0.68333, 0.08222, 0.08334, 0.66834], 90: [0, 0.68333, 0.07944, 0.13889, 0.72473], 160: [0, 0, 0, 0, 0.25] }, "Fraktur-Regular": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69141, 0, 0, 0.29574], 34: [0, 0.69141, 0, 0, 0.21471], 38: [0, 0.69141, 0, 0, 0.73786], 39: [0, 0.69141, 0, 0, 0.21201], 40: [0.24982, 0.74947, 0, 0, 0.38865], 41: [0.24982, 0.74947, 0, 0, 0.38865], 42: [0, 0.62119, 0, 0, 0.27764], 43: [0.08319, 0.58283, 0, 0, 0.75623], 44: [0, 0.10803, 0, 0, 0.27764], 45: [0.08319, 0.58283, 0, 0, 0.75623], 46: [0, 0.10803, 0, 0, 0.27764], 47: [0.24982, 0.74947, 0, 0, 0.50181], 48: [0, 0.47534, 0, 0, 0.50181], 49: [0, 0.47534, 0, 0, 0.50181], 50: [0, 0.47534, 0, 0, 0.50181], 51: [0.18906, 0.47534, 0, 0, 0.50181], 52: [0.18906, 0.47534, 0, 0, 0.50181], 53: [0.18906, 0.47534, 0, 0, 0.50181], 54: [0, 0.69141, 0, 0, 0.50181], 55: [0.18906, 0.47534, 0, 0, 0.50181], 56: [0, 0.69141, 0, 0, 0.50181], 57: [0.18906, 0.47534, 0, 0, 0.50181], 58: [0, 0.47534, 0, 0, 0.21606], 59: [0.12604, 0.47534, 0, 0, 0.21606], 61: [-0.13099, 0.36866, 0, 0, 0.75623], 63: [0, 0.69141, 0, 0, 0.36245], 65: [0, 0.69141, 0, 0, 0.7176], 66: [0, 0.69141, 0, 0, 0.88397], 67: [0, 0.69141, 0, 0, 0.61254], 68: [0, 0.69141, 0, 0, 0.83158], 69: [0, 0.69141, 0, 0, 0.66278], 70: [0.12604, 0.69141, 0, 0, 0.61119], 71: [0, 0.69141, 0, 0, 0.78539], 72: [0.06302, 0.69141, 0, 0, 0.7203], 73: [0, 0.69141, 0, 0, 0.55448], 74: [0.12604, 0.69141, 0, 0, 0.55231], 75: [0, 0.69141, 0, 0, 0.66845], 76: [0, 0.69141, 0, 0, 0.66602], 77: [0, 0.69141, 0, 0, 1.04953], 78: [0, 0.69141, 0, 0, 0.83212], 79: [0, 0.69141, 0, 0, 0.82699], 80: [0.18906, 0.69141, 0, 0, 0.82753], 81: [0.03781, 0.69141, 0, 0, 0.82699], 82: [0, 0.69141, 0, 0, 0.82807], 83: [0, 0.69141, 0, 0, 0.82861], 84: [0, 0.69141, 0, 0, 0.66899], 85: [0, 0.69141, 0, 0, 0.64576], 86: [0, 0.69141, 0, 0, 0.83131], 87: [0, 0.69141, 0, 0, 1.04602], 88: [0, 0.69141, 0, 0, 0.71922], 89: [0.18906, 0.69141, 0, 0, 0.83293], 90: [0.12604, 0.69141, 0, 0, 0.60201], 91: [0.24982, 0.74947, 0, 0, 0.27764], 93: [0.24982, 0.74947, 0, 0, 0.27764], 94: [0, 0.69141, 0, 0, 0.49965], 97: [0, 0.47534, 0, 0, 0.50046], 98: [0, 0.69141, 0, 0, 0.51315], 99: [0, 0.47534, 0, 0, 0.38946], 100: [0, 0.62119, 0, 0, 0.49857], 101: [0, 0.47534, 0, 0, 0.40053], 102: [0.18906, 0.69141, 0, 0, 0.32626], 103: [0.18906, 0.47534, 0, 0, 0.5037], 104: [0.18906, 0.69141, 0, 0, 0.52126], 105: [0, 0.69141, 0, 0, 0.27899], 106: [0, 0.69141, 0, 0, 0.28088], 107: [0, 0.69141, 0, 0, 0.38946], 108: [0, 0.69141, 0, 0, 0.27953], 109: [0, 0.47534, 0, 0, 0.76676], 110: [0, 0.47534, 0, 0, 0.52666], 111: [0, 0.47534, 0, 0, 0.48885], 112: [0.18906, 0.52396, 0, 0, 0.50046], 113: [0.18906, 0.47534, 0, 0, 0.48912], 114: [0, 0.47534, 0, 0, 0.38919], 115: [0, 0.47534, 0, 0, 0.44266], 116: [0, 0.62119, 0, 0, 0.33301], 117: [0, 0.47534, 0, 0, 0.5172], 118: [0, 0.52396, 0, 0, 0.5118], 119: [0, 0.52396, 0, 0, 0.77351], 120: [0.18906, 0.47534, 0, 0, 0.38865], 121: [0.18906, 0.47534, 0, 0, 0.49884], 122: [0.18906, 0.47534, 0, 0, 0.39054], 160: [0, 0, 0, 0, 0.25], 8216: [0, 0.69141, 0, 0, 0.21471], 8217: [0, 0.69141, 0, 0, 0.21471], 58112: [0, 0.62119, 0, 0, 0.49749], 58113: [0, 0.62119, 0, 0, 0.4983], 58114: [0.18906, 0.69141, 0, 0, 0.33328], 58115: [0.18906, 0.69141, 0, 0, 0.32923], 58116: [0.18906, 0.47534, 0, 0, 0.50343], 58117: [0, 0.69141, 0, 0, 0.33301], 58118: [0, 0.62119, 0, 0, 0.33409], 58119: [0, 0.47534, 0, 0, 0.50073] }, "Main-Bold": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0, 0, 0.35], 34: [0, 0.69444, 0, 0, 0.60278], 35: [0.19444, 0.69444, 0, 0, 0.95833], 36: [0.05556, 0.75, 0, 0, 0.575], 37: [0.05556, 0.75, 0, 0, 0.95833], 38: [0, 0.69444, 0, 0, 0.89444], 39: [0, 0.69444, 0, 0, 0.31944], 40: [0.25, 0.75, 0, 0, 0.44722], 41: [0.25, 0.75, 0, 0, 0.44722], 42: [0, 0.75, 0, 0, 0.575], 43: [0.13333, 0.63333, 0, 0, 0.89444], 44: [0.19444, 0.15556, 0, 0, 0.31944], 45: [0, 0.44444, 0, 0, 0.38333], 46: [0, 0.15556, 0, 0, 0.31944], 47: [0.25, 0.75, 0, 0, 0.575], 48: [0, 0.64444, 0, 0, 0.575], 49: [0, 0.64444, 0, 0, 0.575], 50: [0, 0.64444, 0, 0, 0.575], 51: [0, 0.64444, 0, 0, 0.575], 52: [0, 0.64444, 0, 0, 0.575], 53: [0, 0.64444, 0, 0, 0.575], 54: [0, 0.64444, 0, 0, 0.575], 55: [0, 0.64444, 0, 0, 0.575], 56: [0, 0.64444, 0, 0, 0.575], 57: [0, 0.64444, 0, 0, 0.575], 58: [0, 0.44444, 0, 0, 0.31944], 59: [0.19444, 0.44444, 0, 0, 0.31944], 60: [0.08556, 0.58556, 0, 0, 0.89444], 61: [-0.10889, 0.39111, 0, 0, 0.89444], 62: [0.08556, 0.58556, 0, 0, 0.89444], 63: [0, 0.69444, 0, 0, 0.54305], 64: [0, 0.69444, 0, 0, 0.89444], 65: [0, 0.68611, 0, 0, 0.86944], 66: [0, 0.68611, 0, 0, 0.81805], 67: [0, 0.68611, 0, 0, 0.83055], 68: [0, 0.68611, 0, 0, 0.88194], 69: [0, 0.68611, 0, 0, 0.75555], 70: [0, 0.68611, 0, 0, 0.72361], 71: [0, 0.68611, 0, 0, 0.90416], 72: [0, 0.68611, 0, 0, 0.9], 73: [0, 0.68611, 0, 0, 0.43611], 74: [0, 0.68611, 0, 0, 0.59444], 75: [0, 0.68611, 0, 0, 0.90138], 76: [0, 0.68611, 0, 0, 0.69166], 77: [0, 0.68611, 0, 0, 1.09166], 78: [0, 0.68611, 0, 0, 0.9], 79: [0, 0.68611, 0, 0, 0.86388], 80: [0, 0.68611, 0, 0, 0.78611], 81: [0.19444, 0.68611, 0, 0, 0.86388], 82: [0, 0.68611, 0, 0, 0.8625], 83: [0, 0.68611, 0, 0, 0.63889], 84: [0, 0.68611, 0, 0, 0.8], 85: [0, 0.68611, 0, 0, 0.88472], 86: [0, 0.68611, 0.01597, 0, 0.86944], 87: [0, 0.68611, 0.01597, 0, 1.18888], 88: [0, 0.68611, 0, 0, 0.86944], 89: [0, 0.68611, 0.02875, 0, 0.86944], 90: [0, 0.68611, 0, 0, 0.70277], 91: [0.25, 0.75, 0, 0, 0.31944], 92: [0.25, 0.75, 0, 0, 0.575], 93: [0.25, 0.75, 0, 0, 0.31944], 94: [0, 0.69444, 0, 0, 0.575], 95: [0.31, 0.13444, 0.03194, 0, 0.575], 97: [0, 0.44444, 0, 0, 0.55902], 98: [0, 0.69444, 0, 0, 0.63889], 99: [0, 0.44444, 0, 0, 0.51111], 100: [0, 0.69444, 0, 0, 0.63889], 101: [0, 0.44444, 0, 0, 0.52708], 102: [0, 0.69444, 0.10903, 0, 0.35139], 103: [0.19444, 0.44444, 0.01597, 0, 0.575], 104: [0, 0.69444, 0, 0, 0.63889], 105: [0, 0.69444, 0, 0, 0.31944], 106: [0.19444, 0.69444, 0, 0, 0.35139], 107: [0, 0.69444, 0, 0, 0.60694], 108: [0, 0.69444, 0, 0, 0.31944], 109: [0, 0.44444, 0, 0, 0.95833], 110: [0, 0.44444, 0, 0, 0.63889], 111: [0, 0.44444, 0, 0, 0.575], 112: [0.19444, 0.44444, 0, 0, 0.63889], 113: [0.19444, 0.44444, 0, 0, 0.60694], 114: [0, 0.44444, 0, 0, 0.47361], 115: [0, 0.44444, 0, 0, 0.45361], 116: [0, 0.63492, 0, 0, 0.44722], 117: [0, 0.44444, 0, 0, 0.63889], 118: [0, 0.44444, 0.01597, 0, 0.60694], 119: [0, 0.44444, 0.01597, 0, 0.83055], 120: [0, 0.44444, 0, 0, 0.60694], 121: [0.19444, 0.44444, 0.01597, 0, 0.60694], 122: [0, 0.44444, 0, 0, 0.51111], 123: [0.25, 0.75, 0, 0, 0.575], 124: [0.25, 0.75, 0, 0, 0.31944], 125: [0.25, 0.75, 0, 0, 0.575], 126: [0.35, 0.34444, 0, 0, 0.575], 160: [0, 0, 0, 0, 0.25], 163: [0, 0.69444, 0, 0, 0.86853], 168: [0, 0.69444, 0, 0, 0.575], 172: [0, 0.44444, 0, 0, 0.76666], 176: [0, 0.69444, 0, 0, 0.86944], 177: [0.13333, 0.63333, 0, 0, 0.89444], 184: [0.17014, 0, 0, 0, 0.51111], 198: [0, 0.68611, 0, 0, 1.04166], 215: [0.13333, 0.63333, 0, 0, 0.89444], 216: [0.04861, 0.73472, 0, 0, 0.89444], 223: [0, 0.69444, 0, 0, 0.59722], 230: [0, 0.44444, 0, 0, 0.83055], 247: [0.13333, 0.63333, 0, 0, 0.89444], 248: [0.09722, 0.54167, 0, 0, 0.575], 305: [0, 0.44444, 0, 0, 0.31944], 338: [0, 0.68611, 0, 0, 1.16944], 339: [0, 0.44444, 0, 0, 0.89444], 567: [0.19444, 0.44444, 0, 0, 0.35139], 710: [0, 0.69444, 0, 0, 0.575], 711: [0, 0.63194, 0, 0, 0.575], 713: [0, 0.59611, 0, 0, 0.575], 714: [0, 0.69444, 0, 0, 0.575], 715: [0, 0.69444, 0, 0, 0.575], 728: [0, 0.69444, 0, 0, 0.575], 729: [0, 0.69444, 0, 0, 0.31944], 730: [0, 0.69444, 0, 0, 0.86944], 732: [0, 0.69444, 0, 0, 0.575], 733: [0, 0.69444, 0, 0, 0.575], 915: [0, 0.68611, 0, 0, 0.69166], 916: [0, 0.68611, 0, 0, 0.95833], 920: [0, 0.68611, 0, 0, 0.89444], 923: [0, 0.68611, 0, 0, 0.80555], 926: [0, 0.68611, 0, 0, 0.76666], 928: [0, 0.68611, 0, 0, 0.9], 931: [0, 0.68611, 0, 0, 0.83055], 933: [0, 0.68611, 0, 0, 0.89444], 934: [0, 0.68611, 0, 0, 0.83055], 936: [0, 0.68611, 0, 0, 0.89444], 937: [0, 0.68611, 0, 0, 0.83055], 8211: [0, 0.44444, 0.03194, 0, 0.575], 8212: [0, 0.44444, 0.03194, 0, 1.14999], 8216: [0, 0.69444, 0, 0, 0.31944], 8217: [0, 0.69444, 0, 0, 0.31944], 8220: [0, 0.69444, 0, 0, 0.60278], 8221: [0, 0.69444, 0, 0, 0.60278], 8224: [0.19444, 0.69444, 0, 0, 0.51111], 8225: [0.19444, 0.69444, 0, 0, 0.51111], 8242: [0, 0.55556, 0, 0, 0.34444], 8407: [0, 0.72444, 0.15486, 0, 0.575], 8463: [0, 0.69444, 0, 0, 0.66759], 8465: [0, 0.69444, 0, 0, 0.83055], 8467: [0, 0.69444, 0, 0, 0.47361], 8472: [0.19444, 0.44444, 0, 0, 0.74027], 8476: [0, 0.69444, 0, 0, 0.83055], 8501: [0, 0.69444, 0, 0, 0.70277], 8592: [-0.10889, 0.39111, 0, 0, 1.14999], 8593: [0.19444, 0.69444, 0, 0, 0.575], 8594: [-0.10889, 0.39111, 0, 0, 1.14999], 8595: [0.19444, 0.69444, 0, 0, 0.575], 8596: [-0.10889, 0.39111, 0, 0, 1.14999], 8597: [0.25, 0.75, 0, 0, 0.575], 8598: [0.19444, 0.69444, 0, 0, 1.14999], 8599: [0.19444, 0.69444, 0, 0, 1.14999], 8600: [0.19444, 0.69444, 0, 0, 1.14999], 8601: [0.19444, 0.69444, 0, 0, 1.14999], 8636: [-0.10889, 0.39111, 0, 0, 1.14999], 8637: [-0.10889, 0.39111, 0, 0, 1.14999], 8640: [-0.10889, 0.39111, 0, 0, 1.14999], 8641: [-0.10889, 0.39111, 0, 0, 1.14999], 8656: [-0.10889, 0.39111, 0, 0, 1.14999], 8657: [0.19444, 0.69444, 0, 0, 0.70277], 8658: [-0.10889, 0.39111, 0, 0, 1.14999], 8659: [0.19444, 0.69444, 0, 0, 0.70277], 8660: [-0.10889, 0.39111, 0, 0, 1.14999], 8661: [0.25, 0.75, 0, 0, 0.70277], 8704: [0, 0.69444, 0, 0, 0.63889], 8706: [0, 0.69444, 0.06389, 0, 0.62847], 8707: [0, 0.69444, 0, 0, 0.63889], 8709: [0.05556, 0.75, 0, 0, 0.575], 8711: [0, 0.68611, 0, 0, 0.95833], 8712: [0.08556, 0.58556, 0, 0, 0.76666], 8715: [0.08556, 0.58556, 0, 0, 0.76666], 8722: [0.13333, 0.63333, 0, 0, 0.89444], 8723: [0.13333, 0.63333, 0, 0, 0.89444], 8725: [0.25, 0.75, 0, 0, 0.575], 8726: [0.25, 0.75, 0, 0, 0.575], 8727: [-0.02778, 0.47222, 0, 0, 0.575], 8728: [-0.02639, 0.47361, 0, 0, 0.575], 8729: [-0.02639, 0.47361, 0, 0, 0.575], 8730: [0.18, 0.82, 0, 0, 0.95833], 8733: [0, 0.44444, 0, 0, 0.89444], 8734: [0, 0.44444, 0, 0, 1.14999], 8736: [0, 0.69224, 0, 0, 0.72222], 8739: [0.25, 0.75, 0, 0, 0.31944], 8741: [0.25, 0.75, 0, 0, 0.575], 8743: [0, 0.55556, 0, 0, 0.76666], 8744: [0, 0.55556, 0, 0, 0.76666], 8745: [0, 0.55556, 0, 0, 0.76666], 8746: [0, 0.55556, 0, 0, 0.76666], 8747: [0.19444, 0.69444, 0.12778, 0, 0.56875], 8764: [-0.10889, 0.39111, 0, 0, 0.89444], 8768: [0.19444, 0.69444, 0, 0, 0.31944], 8771: [222e-5, 0.50222, 0, 0, 0.89444], 8773: [0.027, 0.638, 0, 0, 0.894], 8776: [0.02444, 0.52444, 0, 0, 0.89444], 8781: [222e-5, 0.50222, 0, 0, 0.89444], 8801: [222e-5, 0.50222, 0, 0, 0.89444], 8804: [0.19667, 0.69667, 0, 0, 0.89444], 8805: [0.19667, 0.69667, 0, 0, 0.89444], 8810: [0.08556, 0.58556, 0, 0, 1.14999], 8811: [0.08556, 0.58556, 0, 0, 1.14999], 8826: [0.08556, 0.58556, 0, 0, 0.89444], 8827: [0.08556, 0.58556, 0, 0, 0.89444], 8834: [0.08556, 0.58556, 0, 0, 0.89444], 8835: [0.08556, 0.58556, 0, 0, 0.89444], 8838: [0.19667, 0.69667, 0, 0, 0.89444], 8839: [0.19667, 0.69667, 0, 0, 0.89444], 8846: [0, 0.55556, 0, 0, 0.76666], 8849: [0.19667, 0.69667, 0, 0, 0.89444], 8850: [0.19667, 0.69667, 0, 0, 0.89444], 8851: [0, 0.55556, 0, 0, 0.76666], 8852: [0, 0.55556, 0, 0, 0.76666], 8853: [0.13333, 0.63333, 0, 0, 0.89444], 8854: [0.13333, 0.63333, 0, 0, 0.89444], 8855: [0.13333, 0.63333, 0, 0, 0.89444], 8856: [0.13333, 0.63333, 0, 0, 0.89444], 8857: [0.13333, 0.63333, 0, 0, 0.89444], 8866: [0, 0.69444, 0, 0, 0.70277], 8867: [0, 0.69444, 0, 0, 0.70277], 8868: [0, 0.69444, 0, 0, 0.89444], 8869: [0, 0.69444, 0, 0, 0.89444], 8900: [-0.02639, 0.47361, 0, 0, 0.575], 8901: [-0.02639, 0.47361, 0, 0, 0.31944], 8902: [-0.02778, 0.47222, 0, 0, 0.575], 8968: [0.25, 0.75, 0, 0, 0.51111], 8969: [0.25, 0.75, 0, 0, 0.51111], 8970: [0.25, 0.75, 0, 0, 0.51111], 8971: [0.25, 0.75, 0, 0, 0.51111], 8994: [-0.13889, 0.36111, 0, 0, 1.14999], 8995: [-0.13889, 0.36111, 0, 0, 1.14999], 9651: [0.19444, 0.69444, 0, 0, 1.02222], 9657: [-0.02778, 0.47222, 0, 0, 0.575], 9661: [0.19444, 0.69444, 0, 0, 1.02222], 9667: [-0.02778, 0.47222, 0, 0, 0.575], 9711: [0.19444, 0.69444, 0, 0, 1.14999], 9824: [0.12963, 0.69444, 0, 0, 0.89444], 9825: [0.12963, 0.69444, 0, 0, 0.89444], 9826: [0.12963, 0.69444, 0, 0, 0.89444], 9827: [0.12963, 0.69444, 0, 0, 0.89444], 9837: [0, 0.75, 0, 0, 0.44722], 9838: [0.19444, 0.69444, 0, 0, 0.44722], 9839: [0.19444, 0.69444, 0, 0, 0.44722], 10216: [0.25, 0.75, 0, 0, 0.44722], 10217: [0.25, 0.75, 0, 0, 0.44722], 10815: [0, 0.68611, 0, 0, 0.9], 10927: [0.19667, 0.69667, 0, 0, 0.89444], 10928: [0.19667, 0.69667, 0, 0, 0.89444], 57376: [0.19444, 0.69444, 0, 0, 0] }, "Main-BoldItalic": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0.11417, 0, 0.38611], 34: [0, 0.69444, 0.07939, 0, 0.62055], 35: [0.19444, 0.69444, 0.06833, 0, 0.94444], 37: [0.05556, 0.75, 0.12861, 0, 0.94444], 38: [0, 0.69444, 0.08528, 0, 0.88555], 39: [0, 0.69444, 0.12945, 0, 0.35555], 40: [0.25, 0.75, 0.15806, 0, 0.47333], 41: [0.25, 0.75, 0.03306, 0, 0.47333], 42: [0, 0.75, 0.14333, 0, 0.59111], 43: [0.10333, 0.60333, 0.03306, 0, 0.88555], 44: [0.19444, 0.14722, 0, 0, 0.35555], 45: [0, 0.44444, 0.02611, 0, 0.41444], 46: [0, 0.14722, 0, 0, 0.35555], 47: [0.25, 0.75, 0.15806, 0, 0.59111], 48: [0, 0.64444, 0.13167, 0, 0.59111], 49: [0, 0.64444, 0.13167, 0, 0.59111], 50: [0, 0.64444, 0.13167, 0, 0.59111], 51: [0, 0.64444, 0.13167, 0, 0.59111], 52: [0.19444, 0.64444, 0.13167, 0, 0.59111], 53: [0, 0.64444, 0.13167, 0, 0.59111], 54: [0, 0.64444, 0.13167, 0, 0.59111], 55: [0.19444, 0.64444, 0.13167, 0, 0.59111], 56: [0, 0.64444, 0.13167, 0, 0.59111], 57: [0, 0.64444, 0.13167, 0, 0.59111], 58: [0, 0.44444, 0.06695, 0, 0.35555], 59: [0.19444, 0.44444, 0.06695, 0, 0.35555], 61: [-0.10889, 0.39111, 0.06833, 0, 0.88555], 63: [0, 0.69444, 0.11472, 0, 0.59111], 64: [0, 0.69444, 0.09208, 0, 0.88555], 65: [0, 0.68611, 0, 0, 0.86555], 66: [0, 0.68611, 0.0992, 0, 0.81666], 67: [0, 0.68611, 0.14208, 0, 0.82666], 68: [0, 0.68611, 0.09062, 0, 0.87555], 69: [0, 0.68611, 0.11431, 0, 0.75666], 70: [0, 0.68611, 0.12903, 0, 0.72722], 71: [0, 0.68611, 0.07347, 0, 0.89527], 72: [0, 0.68611, 0.17208, 0, 0.8961], 73: [0, 0.68611, 0.15681, 0, 0.47166], 74: [0, 0.68611, 0.145, 0, 0.61055], 75: [0, 0.68611, 0.14208, 0, 0.89499], 76: [0, 0.68611, 0, 0, 0.69777], 77: [0, 0.68611, 0.17208, 0, 1.07277], 78: [0, 0.68611, 0.17208, 0, 0.8961], 79: [0, 0.68611, 0.09062, 0, 0.85499], 80: [0, 0.68611, 0.0992, 0, 0.78721], 81: [0.19444, 0.68611, 0.09062, 0, 0.85499], 82: [0, 0.68611, 0.02559, 0, 0.85944], 83: [0, 0.68611, 0.11264, 0, 0.64999], 84: [0, 0.68611, 0.12903, 0, 0.7961], 85: [0, 0.68611, 0.17208, 0, 0.88083], 86: [0, 0.68611, 0.18625, 0, 0.86555], 87: [0, 0.68611, 0.18625, 0, 1.15999], 88: [0, 0.68611, 0.15681, 0, 0.86555], 89: [0, 0.68611, 0.19803, 0, 0.86555], 90: [0, 0.68611, 0.14208, 0, 0.70888], 91: [0.25, 0.75, 0.1875, 0, 0.35611], 93: [0.25, 0.75, 0.09972, 0, 0.35611], 94: [0, 0.69444, 0.06709, 0, 0.59111], 95: [0.31, 0.13444, 0.09811, 0, 0.59111], 97: [0, 0.44444, 0.09426, 0, 0.59111], 98: [0, 0.69444, 0.07861, 0, 0.53222], 99: [0, 0.44444, 0.05222, 0, 0.53222], 100: [0, 0.69444, 0.10861, 0, 0.59111], 101: [0, 0.44444, 0.085, 0, 0.53222], 102: [0.19444, 0.69444, 0.21778, 0, 0.4], 103: [0.19444, 0.44444, 0.105, 0, 0.53222], 104: [0, 0.69444, 0.09426, 0, 0.59111], 105: [0, 0.69326, 0.11387, 0, 0.35555], 106: [0.19444, 0.69326, 0.1672, 0, 0.35555], 107: [0, 0.69444, 0.11111, 0, 0.53222], 108: [0, 0.69444, 0.10861, 0, 0.29666], 109: [0, 0.44444, 0.09426, 0, 0.94444], 110: [0, 0.44444, 0.09426, 0, 0.64999], 111: [0, 0.44444, 0.07861, 0, 0.59111], 112: [0.19444, 0.44444, 0.07861, 0, 0.59111], 113: [0.19444, 0.44444, 0.105, 0, 0.53222], 114: [0, 0.44444, 0.11111, 0, 0.50167], 115: [0, 0.44444, 0.08167, 0, 0.48694], 116: [0, 0.63492, 0.09639, 0, 0.385], 117: [0, 0.44444, 0.09426, 0, 0.62055], 118: [0, 0.44444, 0.11111, 0, 0.53222], 119: [0, 0.44444, 0.11111, 0, 0.76777], 120: [0, 0.44444, 0.12583, 0, 0.56055], 121: [0.19444, 0.44444, 0.105, 0, 0.56166], 122: [0, 0.44444, 0.13889, 0, 0.49055], 126: [0.35, 0.34444, 0.11472, 0, 0.59111], 160: [0, 0, 0, 0, 0.25], 168: [0, 0.69444, 0.11473, 0, 0.59111], 176: [0, 0.69444, 0, 0, 0.94888], 184: [0.17014, 0, 0, 0, 0.53222], 198: [0, 0.68611, 0.11431, 0, 1.02277], 216: [0.04861, 0.73472, 0.09062, 0, 0.88555], 223: [0.19444, 0.69444, 0.09736, 0, 0.665], 230: [0, 0.44444, 0.085, 0, 0.82666], 248: [0.09722, 0.54167, 0.09458, 0, 0.59111], 305: [0, 0.44444, 0.09426, 0, 0.35555], 338: [0, 0.68611, 0.11431, 0, 1.14054], 339: [0, 0.44444, 0.085, 0, 0.82666], 567: [0.19444, 0.44444, 0.04611, 0, 0.385], 710: [0, 0.69444, 0.06709, 0, 0.59111], 711: [0, 0.63194, 0.08271, 0, 0.59111], 713: [0, 0.59444, 0.10444, 0, 0.59111], 714: [0, 0.69444, 0.08528, 0, 0.59111], 715: [0, 0.69444, 0, 0, 0.59111], 728: [0, 0.69444, 0.10333, 0, 0.59111], 729: [0, 0.69444, 0.12945, 0, 0.35555], 730: [0, 0.69444, 0, 0, 0.94888], 732: [0, 0.69444, 0.11472, 0, 0.59111], 733: [0, 0.69444, 0.11472, 0, 0.59111], 915: [0, 0.68611, 0.12903, 0, 0.69777], 916: [0, 0.68611, 0, 0, 0.94444], 920: [0, 0.68611, 0.09062, 0, 0.88555], 923: [0, 0.68611, 0, 0, 0.80666], 926: [0, 0.68611, 0.15092, 0, 0.76777], 928: [0, 0.68611, 0.17208, 0, 0.8961], 931: [0, 0.68611, 0.11431, 0, 0.82666], 933: [0, 0.68611, 0.10778, 0, 0.88555], 934: [0, 0.68611, 0.05632, 0, 0.82666], 936: [0, 0.68611, 0.10778, 0, 0.88555], 937: [0, 0.68611, 0.0992, 0, 0.82666], 8211: [0, 0.44444, 0.09811, 0, 0.59111], 8212: [0, 0.44444, 0.09811, 0, 1.18221], 8216: [0, 0.69444, 0.12945, 0, 0.35555], 8217: [0, 0.69444, 0.12945, 0, 0.35555], 8220: [0, 0.69444, 0.16772, 0, 0.62055], 8221: [0, 0.69444, 0.07939, 0, 0.62055] }, "Main-Italic": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0.12417, 0, 0.30667], 34: [0, 0.69444, 0.06961, 0, 0.51444], 35: [0.19444, 0.69444, 0.06616, 0, 0.81777], 37: [0.05556, 0.75, 0.13639, 0, 0.81777], 38: [0, 0.69444, 0.09694, 0, 0.76666], 39: [0, 0.69444, 0.12417, 0, 0.30667], 40: [0.25, 0.75, 0.16194, 0, 0.40889], 41: [0.25, 0.75, 0.03694, 0, 0.40889], 42: [0, 0.75, 0.14917, 0, 0.51111], 43: [0.05667, 0.56167, 0.03694, 0, 0.76666], 44: [0.19444, 0.10556, 0, 0, 0.30667], 45: [0, 0.43056, 0.02826, 0, 0.35778], 46: [0, 0.10556, 0, 0, 0.30667], 47: [0.25, 0.75, 0.16194, 0, 0.51111], 48: [0, 0.64444, 0.13556, 0, 0.51111], 49: [0, 0.64444, 0.13556, 0, 0.51111], 50: [0, 0.64444, 0.13556, 0, 0.51111], 51: [0, 0.64444, 0.13556, 0, 0.51111], 52: [0.19444, 0.64444, 0.13556, 0, 0.51111], 53: [0, 0.64444, 0.13556, 0, 0.51111], 54: [0, 0.64444, 0.13556, 0, 0.51111], 55: [0.19444, 0.64444, 0.13556, 0, 0.51111], 56: [0, 0.64444, 0.13556, 0, 0.51111], 57: [0, 0.64444, 0.13556, 0, 0.51111], 58: [0, 0.43056, 0.0582, 0, 0.30667], 59: [0.19444, 0.43056, 0.0582, 0, 0.30667], 61: [-0.13313, 0.36687, 0.06616, 0, 0.76666], 63: [0, 0.69444, 0.1225, 0, 0.51111], 64: [0, 0.69444, 0.09597, 0, 0.76666], 65: [0, 0.68333, 0, 0, 0.74333], 66: [0, 0.68333, 0.10257, 0, 0.70389], 67: [0, 0.68333, 0.14528, 0, 0.71555], 68: [0, 0.68333, 0.09403, 0, 0.755], 69: [0, 0.68333, 0.12028, 0, 0.67833], 70: [0, 0.68333, 0.13305, 0, 0.65277], 71: [0, 0.68333, 0.08722, 0, 0.77361], 72: [0, 0.68333, 0.16389, 0, 0.74333], 73: [0, 0.68333, 0.15806, 0, 0.38555], 74: [0, 0.68333, 0.14028, 0, 0.525], 75: [0, 0.68333, 0.14528, 0, 0.76888], 76: [0, 0.68333, 0, 0, 0.62722], 77: [0, 0.68333, 0.16389, 0, 0.89666], 78: [0, 0.68333, 0.16389, 0, 0.74333], 79: [0, 0.68333, 0.09403, 0, 0.76666], 80: [0, 0.68333, 0.10257, 0, 0.67833], 81: [0.19444, 0.68333, 0.09403, 0, 0.76666], 82: [0, 0.68333, 0.03868, 0, 0.72944], 83: [0, 0.68333, 0.11972, 0, 0.56222], 84: [0, 0.68333, 0.13305, 0, 0.71555], 85: [0, 0.68333, 0.16389, 0, 0.74333], 86: [0, 0.68333, 0.18361, 0, 0.74333], 87: [0, 0.68333, 0.18361, 0, 0.99888], 88: [0, 0.68333, 0.15806, 0, 0.74333], 89: [0, 0.68333, 0.19383, 0, 0.74333], 90: [0, 0.68333, 0.14528, 0, 0.61333], 91: [0.25, 0.75, 0.1875, 0, 0.30667], 93: [0.25, 0.75, 0.10528, 0, 0.30667], 94: [0, 0.69444, 0.06646, 0, 0.51111], 95: [0.31, 0.12056, 0.09208, 0, 0.51111], 97: [0, 0.43056, 0.07671, 0, 0.51111], 98: [0, 0.69444, 0.06312, 0, 0.46], 99: [0, 0.43056, 0.05653, 0, 0.46], 100: [0, 0.69444, 0.10333, 0, 0.51111], 101: [0, 0.43056, 0.07514, 0, 0.46], 102: [0.19444, 0.69444, 0.21194, 0, 0.30667], 103: [0.19444, 0.43056, 0.08847, 0, 0.46], 104: [0, 0.69444, 0.07671, 0, 0.51111], 105: [0, 0.65536, 0.1019, 0, 0.30667], 106: [0.19444, 0.65536, 0.14467, 0, 0.30667], 107: [0, 0.69444, 0.10764, 0, 0.46], 108: [0, 0.69444, 0.10333, 0, 0.25555], 109: [0, 0.43056, 0.07671, 0, 0.81777], 110: [0, 0.43056, 0.07671, 0, 0.56222], 111: [0, 0.43056, 0.06312, 0, 0.51111], 112: [0.19444, 0.43056, 0.06312, 0, 0.51111], 113: [0.19444, 0.43056, 0.08847, 0, 0.46], 114: [0, 0.43056, 0.10764, 0, 0.42166], 115: [0, 0.43056, 0.08208, 0, 0.40889], 116: [0, 0.61508, 0.09486, 0, 0.33222], 117: [0, 0.43056, 0.07671, 0, 0.53666], 118: [0, 0.43056, 0.10764, 0, 0.46], 119: [0, 0.43056, 0.10764, 0, 0.66444], 120: [0, 0.43056, 0.12042, 0, 0.46389], 121: [0.19444, 0.43056, 0.08847, 0, 0.48555], 122: [0, 0.43056, 0.12292, 0, 0.40889], 126: [0.35, 0.31786, 0.11585, 0, 0.51111], 160: [0, 0, 0, 0, 0.25], 168: [0, 0.66786, 0.10474, 0, 0.51111], 176: [0, 0.69444, 0, 0, 0.83129], 184: [0.17014, 0, 0, 0, 0.46], 198: [0, 0.68333, 0.12028, 0, 0.88277], 216: [0.04861, 0.73194, 0.09403, 0, 0.76666], 223: [0.19444, 0.69444, 0.10514, 0, 0.53666], 230: [0, 0.43056, 0.07514, 0, 0.71555], 248: [0.09722, 0.52778, 0.09194, 0, 0.51111], 338: [0, 0.68333, 0.12028, 0, 0.98499], 339: [0, 0.43056, 0.07514, 0, 0.71555], 710: [0, 0.69444, 0.06646, 0, 0.51111], 711: [0, 0.62847, 0.08295, 0, 0.51111], 713: [0, 0.56167, 0.10333, 0, 0.51111], 714: [0, 0.69444, 0.09694, 0, 0.51111], 715: [0, 0.69444, 0, 0, 0.51111], 728: [0, 0.69444, 0.10806, 0, 0.51111], 729: [0, 0.66786, 0.11752, 0, 0.30667], 730: [0, 0.69444, 0, 0, 0.83129], 732: [0, 0.66786, 0.11585, 0, 0.51111], 733: [0, 0.69444, 0.1225, 0, 0.51111], 915: [0, 0.68333, 0.13305, 0, 0.62722], 916: [0, 0.68333, 0, 0, 0.81777], 920: [0, 0.68333, 0.09403, 0, 0.76666], 923: [0, 0.68333, 0, 0, 0.69222], 926: [0, 0.68333, 0.15294, 0, 0.66444], 928: [0, 0.68333, 0.16389, 0, 0.74333], 931: [0, 0.68333, 0.12028, 0, 0.71555], 933: [0, 0.68333, 0.11111, 0, 0.76666], 934: [0, 0.68333, 0.05986, 0, 0.71555], 936: [0, 0.68333, 0.11111, 0, 0.76666], 937: [0, 0.68333, 0.10257, 0, 0.71555], 8211: [0, 0.43056, 0.09208, 0, 0.51111], 8212: [0, 0.43056, 0.09208, 0, 1.02222], 8216: [0, 0.69444, 0.12417, 0, 0.30667], 8217: [0, 0.69444, 0.12417, 0, 0.30667], 8220: [0, 0.69444, 0.1685, 0, 0.51444], 8221: [0, 0.69444, 0.06961, 0, 0.51444], 8463: [0, 0.68889, 0, 0, 0.54028] }, "Main-Regular": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0, 0, 0.27778], 34: [0, 0.69444, 0, 0, 0.5], 35: [0.19444, 0.69444, 0, 0, 0.83334], 36: [0.05556, 0.75, 0, 0, 0.5], 37: [0.05556, 0.75, 0, 0, 0.83334], 38: [0, 0.69444, 0, 0, 0.77778], 39: [0, 0.69444, 0, 0, 0.27778], 40: [0.25, 0.75, 0, 0, 0.38889], 41: [0.25, 0.75, 0, 0, 0.38889], 42: [0, 0.75, 0, 0, 0.5], 43: [0.08333, 0.58333, 0, 0, 0.77778], 44: [0.19444, 0.10556, 0, 0, 0.27778], 45: [0, 0.43056, 0, 0, 0.33333], 46: [0, 0.10556, 0, 0, 0.27778], 47: [0.25, 0.75, 0, 0, 0.5], 48: [0, 0.64444, 0, 0, 0.5], 49: [0, 0.64444, 0, 0, 0.5], 50: [0, 0.64444, 0, 0, 0.5], 51: [0, 0.64444, 0, 0, 0.5], 52: [0, 0.64444, 0, 0, 0.5], 53: [0, 0.64444, 0, 0, 0.5], 54: [0, 0.64444, 0, 0, 0.5], 55: [0, 0.64444, 0, 0, 0.5], 56: [0, 0.64444, 0, 0, 0.5], 57: [0, 0.64444, 0, 0, 0.5], 58: [0, 0.43056, 0, 0, 0.27778], 59: [0.19444, 0.43056, 0, 0, 0.27778], 60: [0.0391, 0.5391, 0, 0, 0.77778], 61: [-0.13313, 0.36687, 0, 0, 0.77778], 62: [0.0391, 0.5391, 0, 0, 0.77778], 63: [0, 0.69444, 0, 0, 0.47222], 64: [0, 0.69444, 0, 0, 0.77778], 65: [0, 0.68333, 0, 0, 0.75], 66: [0, 0.68333, 0, 0, 0.70834], 67: [0, 0.68333, 0, 0, 0.72222], 68: [0, 0.68333, 0, 0, 0.76389], 69: [0, 0.68333, 0, 0, 0.68056], 70: [0, 0.68333, 0, 0, 0.65278], 71: [0, 0.68333, 0, 0, 0.78472], 72: [0, 0.68333, 0, 0, 0.75], 73: [0, 0.68333, 0, 0, 0.36111], 74: [0, 0.68333, 0, 0, 0.51389], 75: [0, 0.68333, 0, 0, 0.77778], 76: [0, 0.68333, 0, 0, 0.625], 77: [0, 0.68333, 0, 0, 0.91667], 78: [0, 0.68333, 0, 0, 0.75], 79: [0, 0.68333, 0, 0, 0.77778], 80: [0, 0.68333, 0, 0, 0.68056], 81: [0.19444, 0.68333, 0, 0, 0.77778], 82: [0, 0.68333, 0, 0, 0.73611], 83: [0, 0.68333, 0, 0, 0.55556], 84: [0, 0.68333, 0, 0, 0.72222], 85: [0, 0.68333, 0, 0, 0.75], 86: [0, 0.68333, 0.01389, 0, 0.75], 87: [0, 0.68333, 0.01389, 0, 1.02778], 88: [0, 0.68333, 0, 0, 0.75], 89: [0, 0.68333, 0.025, 0, 0.75], 90: [0, 0.68333, 0, 0, 0.61111], 91: [0.25, 0.75, 0, 0, 0.27778], 92: [0.25, 0.75, 0, 0, 0.5], 93: [0.25, 0.75, 0, 0, 0.27778], 94: [0, 0.69444, 0, 0, 0.5], 95: [0.31, 0.12056, 0.02778, 0, 0.5], 97: [0, 0.43056, 0, 0, 0.5], 98: [0, 0.69444, 0, 0, 0.55556], 99: [0, 0.43056, 0, 0, 0.44445], 100: [0, 0.69444, 0, 0, 0.55556], 101: [0, 0.43056, 0, 0, 0.44445], 102: [0, 0.69444, 0.07778, 0, 0.30556], 103: [0.19444, 0.43056, 0.01389, 0, 0.5], 104: [0, 0.69444, 0, 0, 0.55556], 105: [0, 0.66786, 0, 0, 0.27778], 106: [0.19444, 0.66786, 0, 0, 0.30556], 107: [0, 0.69444, 0, 0, 0.52778], 108: [0, 0.69444, 0, 0, 0.27778], 109: [0, 0.43056, 0, 0, 0.83334], 110: [0, 0.43056, 0, 0, 0.55556], 111: [0, 0.43056, 0, 0, 0.5], 112: [0.19444, 0.43056, 0, 0, 0.55556], 113: [0.19444, 0.43056, 0, 0, 0.52778], 114: [0, 0.43056, 0, 0, 0.39167], 115: [0, 0.43056, 0, 0, 0.39445], 116: [0, 0.61508, 0, 0, 0.38889], 117: [0, 0.43056, 0, 0, 0.55556], 118: [0, 0.43056, 0.01389, 0, 0.52778], 119: [0, 0.43056, 0.01389, 0, 0.72222], 120: [0, 0.43056, 0, 0, 0.52778], 121: [0.19444, 0.43056, 0.01389, 0, 0.52778], 122: [0, 0.43056, 0, 0, 0.44445], 123: [0.25, 0.75, 0, 0, 0.5], 124: [0.25, 0.75, 0, 0, 0.27778], 125: [0.25, 0.75, 0, 0, 0.5], 126: [0.35, 0.31786, 0, 0, 0.5], 160: [0, 0, 0, 0, 0.25], 163: [0, 0.69444, 0, 0, 0.76909], 167: [0.19444, 0.69444, 0, 0, 0.44445], 168: [0, 0.66786, 0, 0, 0.5], 172: [0, 0.43056, 0, 0, 0.66667], 176: [0, 0.69444, 0, 0, 0.75], 177: [0.08333, 0.58333, 0, 0, 0.77778], 182: [0.19444, 0.69444, 0, 0, 0.61111], 184: [0.17014, 0, 0, 0, 0.44445], 198: [0, 0.68333, 0, 0, 0.90278], 215: [0.08333, 0.58333, 0, 0, 0.77778], 216: [0.04861, 0.73194, 0, 0, 0.77778], 223: [0, 0.69444, 0, 0, 0.5], 230: [0, 0.43056, 0, 0, 0.72222], 247: [0.08333, 0.58333, 0, 0, 0.77778], 248: [0.09722, 0.52778, 0, 0, 0.5], 305: [0, 0.43056, 0, 0, 0.27778], 338: [0, 0.68333, 0, 0, 1.01389], 339: [0, 0.43056, 0, 0, 0.77778], 567: [0.19444, 0.43056, 0, 0, 0.30556], 710: [0, 0.69444, 0, 0, 0.5], 711: [0, 0.62847, 0, 0, 0.5], 713: [0, 0.56778, 0, 0, 0.5], 714: [0, 0.69444, 0, 0, 0.5], 715: [0, 0.69444, 0, 0, 0.5], 728: [0, 0.69444, 0, 0, 0.5], 729: [0, 0.66786, 0, 0, 0.27778], 730: [0, 0.69444, 0, 0, 0.75], 732: [0, 0.66786, 0, 0, 0.5], 733: [0, 0.69444, 0, 0, 0.5], 915: [0, 0.68333, 0, 0, 0.625], 916: [0, 0.68333, 0, 0, 0.83334], 920: [0, 0.68333, 0, 0, 0.77778], 923: [0, 0.68333, 0, 0, 0.69445], 926: [0, 0.68333, 0, 0, 0.66667], 928: [0, 0.68333, 0, 0, 0.75], 931: [0, 0.68333, 0, 0, 0.72222], 933: [0, 0.68333, 0, 0, 0.77778], 934: [0, 0.68333, 0, 0, 0.72222], 936: [0, 0.68333, 0, 0, 0.77778], 937: [0, 0.68333, 0, 0, 0.72222], 8211: [0, 0.43056, 0.02778, 0, 0.5], 8212: [0, 0.43056, 0.02778, 0, 1], 8216: [0, 0.69444, 0, 0, 0.27778], 8217: [0, 0.69444, 0, 0, 0.27778], 8220: [0, 0.69444, 0, 0, 0.5], 8221: [0, 0.69444, 0, 0, 0.5], 8224: [0.19444, 0.69444, 0, 0, 0.44445], 8225: [0.19444, 0.69444, 0, 0, 0.44445], 8230: [0, 0.123, 0, 0, 1.172], 8242: [0, 0.55556, 0, 0, 0.275], 8407: [0, 0.71444, 0.15382, 0, 0.5], 8463: [0, 0.68889, 0, 0, 0.54028], 8465: [0, 0.69444, 0, 0, 0.72222], 8467: [0, 0.69444, 0, 0.11111, 0.41667], 8472: [0.19444, 0.43056, 0, 0.11111, 0.63646], 8476: [0, 0.69444, 0, 0, 0.72222], 8501: [0, 0.69444, 0, 0, 0.61111], 8592: [-0.13313, 0.36687, 0, 0, 1], 8593: [0.19444, 0.69444, 0, 0, 0.5], 8594: [-0.13313, 0.36687, 0, 0, 1], 8595: [0.19444, 0.69444, 0, 0, 0.5], 8596: [-0.13313, 0.36687, 0, 0, 1], 8597: [0.25, 0.75, 0, 0, 0.5], 8598: [0.19444, 0.69444, 0, 0, 1], 8599: [0.19444, 0.69444, 0, 0, 1], 8600: [0.19444, 0.69444, 0, 0, 1], 8601: [0.19444, 0.69444, 0, 0, 1], 8614: [0.011, 0.511, 0, 0, 1], 8617: [0.011, 0.511, 0, 0, 1.126], 8618: [0.011, 0.511, 0, 0, 1.126], 8636: [-0.13313, 0.36687, 0, 0, 1], 8637: [-0.13313, 0.36687, 0, 0, 1], 8640: [-0.13313, 0.36687, 0, 0, 1], 8641: [-0.13313, 0.36687, 0, 0, 1], 8652: [0.011, 0.671, 0, 0, 1], 8656: [-0.13313, 0.36687, 0, 0, 1], 8657: [0.19444, 0.69444, 0, 0, 0.61111], 8658: [-0.13313, 0.36687, 0, 0, 1], 8659: [0.19444, 0.69444, 0, 0, 0.61111], 8660: [-0.13313, 0.36687, 0, 0, 1], 8661: [0.25, 0.75, 0, 0, 0.61111], 8704: [0, 0.69444, 0, 0, 0.55556], 8706: [0, 0.69444, 0.05556, 0.08334, 0.5309], 8707: [0, 0.69444, 0, 0, 0.55556], 8709: [0.05556, 0.75, 0, 0, 0.5], 8711: [0, 0.68333, 0, 0, 0.83334], 8712: [0.0391, 0.5391, 0, 0, 0.66667], 8715: [0.0391, 0.5391, 0, 0, 0.66667], 8722: [0.08333, 0.58333, 0, 0, 0.77778], 8723: [0.08333, 0.58333, 0, 0, 0.77778], 8725: [0.25, 0.75, 0, 0, 0.5], 8726: [0.25, 0.75, 0, 0, 0.5], 8727: [-0.03472, 0.46528, 0, 0, 0.5], 8728: [-0.05555, 0.44445, 0, 0, 0.5], 8729: [-0.05555, 0.44445, 0, 0, 0.5], 8730: [0.2, 0.8, 0, 0, 0.83334], 8733: [0, 0.43056, 0, 0, 0.77778], 8734: [0, 0.43056, 0, 0, 1], 8736: [0, 0.69224, 0, 0, 0.72222], 8739: [0.25, 0.75, 0, 0, 0.27778], 8741: [0.25, 0.75, 0, 0, 0.5], 8743: [0, 0.55556, 0, 0, 0.66667], 8744: [0, 0.55556, 0, 0, 0.66667], 8745: [0, 0.55556, 0, 0, 0.66667], 8746: [0, 0.55556, 0, 0, 0.66667], 8747: [0.19444, 0.69444, 0.11111, 0, 0.41667], 8764: [-0.13313, 0.36687, 0, 0, 0.77778], 8768: [0.19444, 0.69444, 0, 0, 0.27778], 8771: [-0.03625, 0.46375, 0, 0, 0.77778], 8773: [-0.022, 0.589, 0, 0, 0.778], 8776: [-0.01688, 0.48312, 0, 0, 0.77778], 8781: [-0.03625, 0.46375, 0, 0, 0.77778], 8784: [-0.133, 0.673, 0, 0, 0.778], 8801: [-0.03625, 0.46375, 0, 0, 0.77778], 8804: [0.13597, 0.63597, 0, 0, 0.77778], 8805: [0.13597, 0.63597, 0, 0, 0.77778], 8810: [0.0391, 0.5391, 0, 0, 1], 8811: [0.0391, 0.5391, 0, 0, 1], 8826: [0.0391, 0.5391, 0, 0, 0.77778], 8827: [0.0391, 0.5391, 0, 0, 0.77778], 8834: [0.0391, 0.5391, 0, 0, 0.77778], 8835: [0.0391, 0.5391, 0, 0, 0.77778], 8838: [0.13597, 0.63597, 0, 0, 0.77778], 8839: [0.13597, 0.63597, 0, 0, 0.77778], 8846: [0, 0.55556, 0, 0, 0.66667], 8849: [0.13597, 0.63597, 0, 0, 0.77778], 8850: [0.13597, 0.63597, 0, 0, 0.77778], 8851: [0, 0.55556, 0, 0, 0.66667], 8852: [0, 0.55556, 0, 0, 0.66667], 8853: [0.08333, 0.58333, 0, 0, 0.77778], 8854: [0.08333, 0.58333, 0, 0, 0.77778], 8855: [0.08333, 0.58333, 0, 0, 0.77778], 8856: [0.08333, 0.58333, 0, 0, 0.77778], 8857: [0.08333, 0.58333, 0, 0, 0.77778], 8866: [0, 0.69444, 0, 0, 0.61111], 8867: [0, 0.69444, 0, 0, 0.61111], 8868: [0, 0.69444, 0, 0, 0.77778], 8869: [0, 0.69444, 0, 0, 0.77778], 8872: [0.249, 0.75, 0, 0, 0.867], 8900: [-0.05555, 0.44445, 0, 0, 0.5], 8901: [-0.05555, 0.44445, 0, 0, 0.27778], 8902: [-0.03472, 0.46528, 0, 0, 0.5], 8904: [5e-3, 0.505, 0, 0, 0.9], 8942: [0.03, 0.903, 0, 0, 0.278], 8943: [-0.19, 0.313, 0, 0, 1.172], 8945: [-0.1, 0.823, 0, 0, 1.282], 8968: [0.25, 0.75, 0, 0, 0.44445], 8969: [0.25, 0.75, 0, 0, 0.44445], 8970: [0.25, 0.75, 0, 0, 0.44445], 8971: [0.25, 0.75, 0, 0, 0.44445], 8994: [-0.14236, 0.35764, 0, 0, 1], 8995: [-0.14236, 0.35764, 0, 0, 1], 9136: [0.244, 0.744, 0, 0, 0.412], 9137: [0.244, 0.745, 0, 0, 0.412], 9651: [0.19444, 0.69444, 0, 0, 0.88889], 9657: [-0.03472, 0.46528, 0, 0, 0.5], 9661: [0.19444, 0.69444, 0, 0, 0.88889], 9667: [-0.03472, 0.46528, 0, 0, 0.5], 9711: [0.19444, 0.69444, 0, 0, 1], 9824: [0.12963, 0.69444, 0, 0, 0.77778], 9825: [0.12963, 0.69444, 0, 0, 0.77778], 9826: [0.12963, 0.69444, 0, 0, 0.77778], 9827: [0.12963, 0.69444, 0, 0, 0.77778], 9837: [0, 0.75, 0, 0, 0.38889], 9838: [0.19444, 0.69444, 0, 0, 0.38889], 9839: [0.19444, 0.69444, 0, 0, 0.38889], 10216: [0.25, 0.75, 0, 0, 0.38889], 10217: [0.25, 0.75, 0, 0, 0.38889], 10222: [0.244, 0.744, 0, 0, 0.412], 10223: [0.244, 0.745, 0, 0, 0.412], 10229: [0.011, 0.511, 0, 0, 1.609], 10230: [0.011, 0.511, 0, 0, 1.638], 10231: [0.011, 0.511, 0, 0, 1.859], 10232: [0.024, 0.525, 0, 0, 1.609], 10233: [0.024, 0.525, 0, 0, 1.638], 10234: [0.024, 0.525, 0, 0, 1.858], 10236: [0.011, 0.511, 0, 0, 1.638], 10815: [0, 0.68333, 0, 0, 0.75], 10927: [0.13597, 0.63597, 0, 0, 0.77778], 10928: [0.13597, 0.63597, 0, 0, 0.77778], 57376: [0.19444, 0.69444, 0, 0, 0] }, "Math-BoldItalic": { 32: [0, 0, 0, 0, 0.25], 48: [0, 0.44444, 0, 0, 0.575], 49: [0, 0.44444, 0, 0, 0.575], 50: [0, 0.44444, 0, 0, 0.575], 51: [0.19444, 0.44444, 0, 0, 0.575], 52: [0.19444, 0.44444, 0, 0, 0.575], 53: [0.19444, 0.44444, 0, 0, 0.575], 54: [0, 0.64444, 0, 0, 0.575], 55: [0.19444, 0.44444, 0, 0, 0.575], 56: [0, 0.64444, 0, 0, 0.575], 57: [0.19444, 0.44444, 0, 0, 0.575], 65: [0, 0.68611, 0, 0, 0.86944], 66: [0, 0.68611, 0.04835, 0, 0.8664], 67: [0, 0.68611, 0.06979, 0, 0.81694], 68: [0, 0.68611, 0.03194, 0, 0.93812], 69: [0, 0.68611, 0.05451, 0, 0.81007], 70: [0, 0.68611, 0.15972, 0, 0.68889], 71: [0, 0.68611, 0, 0, 0.88673], 72: [0, 0.68611, 0.08229, 0, 0.98229], 73: [0, 0.68611, 0.07778, 0, 0.51111], 74: [0, 0.68611, 0.10069, 0, 0.63125], 75: [0, 0.68611, 0.06979, 0, 0.97118], 76: [0, 0.68611, 0, 0, 0.75555], 77: [0, 0.68611, 0.11424, 0, 1.14201], 78: [0, 0.68611, 0.11424, 0, 0.95034], 79: [0, 0.68611, 0.03194, 0, 0.83666], 80: [0, 0.68611, 0.15972, 0, 0.72309], 81: [0.19444, 0.68611, 0, 0, 0.86861], 82: [0, 0.68611, 421e-5, 0, 0.87235], 83: [0, 0.68611, 0.05382, 0, 0.69271], 84: [0, 0.68611, 0.15972, 0, 0.63663], 85: [0, 0.68611, 0.11424, 0, 0.80027], 86: [0, 0.68611, 0.25555, 0, 0.67778], 87: [0, 0.68611, 0.15972, 0, 1.09305], 88: [0, 0.68611, 0.07778, 0, 0.94722], 89: [0, 0.68611, 0.25555, 0, 0.67458], 90: [0, 0.68611, 0.06979, 0, 0.77257], 97: [0, 0.44444, 0, 0, 0.63287], 98: [0, 0.69444, 0, 0, 0.52083], 99: [0, 0.44444, 0, 0, 0.51342], 100: [0, 0.69444, 0, 0, 0.60972], 101: [0, 0.44444, 0, 0, 0.55361], 102: [0.19444, 0.69444, 0.11042, 0, 0.56806], 103: [0.19444, 0.44444, 0.03704, 0, 0.5449], 104: [0, 0.69444, 0, 0, 0.66759], 105: [0, 0.69326, 0, 0, 0.4048], 106: [0.19444, 0.69326, 0.0622, 0, 0.47083], 107: [0, 0.69444, 0.01852, 0, 0.6037], 108: [0, 0.69444, 88e-4, 0, 0.34815], 109: [0, 0.44444, 0, 0, 1.0324], 110: [0, 0.44444, 0, 0, 0.71296], 111: [0, 0.44444, 0, 0, 0.58472], 112: [0.19444, 0.44444, 0, 0, 0.60092], 113: [0.19444, 0.44444, 0.03704, 0, 0.54213], 114: [0, 0.44444, 0.03194, 0, 0.5287], 115: [0, 0.44444, 0, 0, 0.53125], 116: [0, 0.63492, 0, 0, 0.41528], 117: [0, 0.44444, 0, 0, 0.68102], 118: [0, 0.44444, 0.03704, 0, 0.56666], 119: [0, 0.44444, 0.02778, 0, 0.83148], 120: [0, 0.44444, 0, 0, 0.65903], 121: [0.19444, 0.44444, 0.03704, 0, 0.59028], 122: [0, 0.44444, 0.04213, 0, 0.55509], 160: [0, 0, 0, 0, 0.25], 915: [0, 0.68611, 0.15972, 0, 0.65694], 916: [0, 0.68611, 0, 0, 0.95833], 920: [0, 0.68611, 0.03194, 0, 0.86722], 923: [0, 0.68611, 0, 0, 0.80555], 926: [0, 0.68611, 0.07458, 0, 0.84125], 928: [0, 0.68611, 0.08229, 0, 0.98229], 931: [0, 0.68611, 0.05451, 0, 0.88507], 933: [0, 0.68611, 0.15972, 0, 0.67083], 934: [0, 0.68611, 0, 0, 0.76666], 936: [0, 0.68611, 0.11653, 0, 0.71402], 937: [0, 0.68611, 0.04835, 0, 0.8789], 945: [0, 0.44444, 0, 0, 0.76064], 946: [0.19444, 0.69444, 0.03403, 0, 0.65972], 947: [0.19444, 0.44444, 0.06389, 0, 0.59003], 948: [0, 0.69444, 0.03819, 0, 0.52222], 949: [0, 0.44444, 0, 0, 0.52882], 950: [0.19444, 0.69444, 0.06215, 0, 0.50833], 951: [0.19444, 0.44444, 0.03704, 0, 0.6], 952: [0, 0.69444, 0.03194, 0, 0.5618], 953: [0, 0.44444, 0, 0, 0.41204], 954: [0, 0.44444, 0, 0, 0.66759], 955: [0, 0.69444, 0, 0, 0.67083], 956: [0.19444, 0.44444, 0, 0, 0.70787], 957: [0, 0.44444, 0.06898, 0, 0.57685], 958: [0.19444, 0.69444, 0.03021, 0, 0.50833], 959: [0, 0.44444, 0, 0, 0.58472], 960: [0, 0.44444, 0.03704, 0, 0.68241], 961: [0.19444, 0.44444, 0, 0, 0.6118], 962: [0.09722, 0.44444, 0.07917, 0, 0.42361], 963: [0, 0.44444, 0.03704, 0, 0.68588], 964: [0, 0.44444, 0.13472, 0, 0.52083], 965: [0, 0.44444, 0.03704, 0, 0.63055], 966: [0.19444, 0.44444, 0, 0, 0.74722], 967: [0.19444, 0.44444, 0, 0, 0.71805], 968: [0.19444, 0.69444, 0.03704, 0, 0.75833], 969: [0, 0.44444, 0.03704, 0, 0.71782], 977: [0, 0.69444, 0, 0, 0.69155], 981: [0.19444, 0.69444, 0, 0, 0.7125], 982: [0, 0.44444, 0.03194, 0, 0.975], 1009: [0.19444, 0.44444, 0, 0, 0.6118], 1013: [0, 0.44444, 0, 0, 0.48333], 57649: [0, 0.44444, 0, 0, 0.39352], 57911: [0.19444, 0.44444, 0, 0, 0.43889] }, "Math-Italic": { 32: [0, 0, 0, 0, 0.25], 48: [0, 0.43056, 0, 0, 0.5], 49: [0, 0.43056, 0, 0, 0.5], 50: [0, 0.43056, 0, 0, 0.5], 51: [0.19444, 0.43056, 0, 0, 0.5], 52: [0.19444, 0.43056, 0, 0, 0.5], 53: [0.19444, 0.43056, 0, 0, 0.5], 54: [0, 0.64444, 0, 0, 0.5], 55: [0.19444, 0.43056, 0, 0, 0.5], 56: [0, 0.64444, 0, 0, 0.5], 57: [0.19444, 0.43056, 0, 0, 0.5], 65: [0, 0.68333, 0, 0.13889, 0.75], 66: [0, 0.68333, 0.05017, 0.08334, 0.75851], 67: [0, 0.68333, 0.07153, 0.08334, 0.71472], 68: [0, 0.68333, 0.02778, 0.05556, 0.82792], 69: [0, 0.68333, 0.05764, 0.08334, 0.7382], 70: [0, 0.68333, 0.13889, 0.08334, 0.64306], 71: [0, 0.68333, 0, 0.08334, 0.78625], 72: [0, 0.68333, 0.08125, 0.05556, 0.83125], 73: [0, 0.68333, 0.07847, 0.11111, 0.43958], 74: [0, 0.68333, 0.09618, 0.16667, 0.55451], 75: [0, 0.68333, 0.07153, 0.05556, 0.84931], 76: [0, 0.68333, 0, 0.02778, 0.68056], 77: [0, 0.68333, 0.10903, 0.08334, 0.97014], 78: [0, 0.68333, 0.10903, 0.08334, 0.80347], 79: [0, 0.68333, 0.02778, 0.08334, 0.76278], 80: [0, 0.68333, 0.13889, 0.08334, 0.64201], 81: [0.19444, 0.68333, 0, 0.08334, 0.79056], 82: [0, 0.68333, 773e-5, 0.08334, 0.75929], 83: [0, 0.68333, 0.05764, 0.08334, 0.6132], 84: [0, 0.68333, 0.13889, 0.08334, 0.58438], 85: [0, 0.68333, 0.10903, 0.02778, 0.68278], 86: [0, 0.68333, 0.22222, 0, 0.58333], 87: [0, 0.68333, 0.13889, 0, 0.94445], 88: [0, 0.68333, 0.07847, 0.08334, 0.82847], 89: [0, 0.68333, 0.22222, 0, 0.58056], 90: [0, 0.68333, 0.07153, 0.08334, 0.68264], 97: [0, 0.43056, 0, 0, 0.52859], 98: [0, 0.69444, 0, 0, 0.42917], 99: [0, 0.43056, 0, 0.05556, 0.43276], 100: [0, 0.69444, 0, 0.16667, 0.52049], 101: [0, 0.43056, 0, 0.05556, 0.46563], 102: [0.19444, 0.69444, 0.10764, 0.16667, 0.48959], 103: [0.19444, 0.43056, 0.03588, 0.02778, 0.47697], 104: [0, 0.69444, 0, 0, 0.57616], 105: [0, 0.65952, 0, 0, 0.34451], 106: [0.19444, 0.65952, 0.05724, 0, 0.41181], 107: [0, 0.69444, 0.03148, 0, 0.5206], 108: [0, 0.69444, 0.01968, 0.08334, 0.29838], 109: [0, 0.43056, 0, 0, 0.87801], 110: [0, 0.43056, 0, 0, 0.60023], 111: [0, 0.43056, 0, 0.05556, 0.48472], 112: [0.19444, 0.43056, 0, 0.08334, 0.50313], 113: [0.19444, 0.43056, 0.03588, 0.08334, 0.44641], 114: [0, 0.43056, 0.02778, 0.05556, 0.45116], 115: [0, 0.43056, 0, 0.05556, 0.46875], 116: [0, 0.61508, 0, 0.08334, 0.36111], 117: [0, 0.43056, 0, 0.02778, 0.57246], 118: [0, 0.43056, 0.03588, 0.02778, 0.48472], 119: [0, 0.43056, 0.02691, 0.08334, 0.71592], 120: [0, 0.43056, 0, 0.02778, 0.57153], 121: [0.19444, 0.43056, 0.03588, 0.05556, 0.49028], 122: [0, 0.43056, 0.04398, 0.05556, 0.46505], 160: [0, 0, 0, 0, 0.25], 915: [0, 0.68333, 0.13889, 0.08334, 0.61528], 916: [0, 0.68333, 0, 0.16667, 0.83334], 920: [0, 0.68333, 0.02778, 0.08334, 0.76278], 923: [0, 0.68333, 0, 0.16667, 0.69445], 926: [0, 0.68333, 0.07569, 0.08334, 0.74236], 928: [0, 0.68333, 0.08125, 0.05556, 0.83125], 931: [0, 0.68333, 0.05764, 0.08334, 0.77986], 933: [0, 0.68333, 0.13889, 0.05556, 0.58333], 934: [0, 0.68333, 0, 0.08334, 0.66667], 936: [0, 0.68333, 0.11, 0.05556, 0.61222], 937: [0, 0.68333, 0.05017, 0.08334, 0.7724], 945: [0, 0.43056, 37e-4, 0.02778, 0.6397], 946: [0.19444, 0.69444, 0.05278, 0.08334, 0.56563], 947: [0.19444, 0.43056, 0.05556, 0, 0.51773], 948: [0, 0.69444, 0.03785, 0.05556, 0.44444], 949: [0, 0.43056, 0, 0.08334, 0.46632], 950: [0.19444, 0.69444, 0.07378, 0.08334, 0.4375], 951: [0.19444, 0.43056, 0.03588, 0.05556, 0.49653], 952: [0, 0.69444, 0.02778, 0.08334, 0.46944], 953: [0, 0.43056, 0, 0.05556, 0.35394], 954: [0, 0.43056, 0, 0, 0.57616], 955: [0, 0.69444, 0, 0, 0.58334], 956: [0.19444, 0.43056, 0, 0.02778, 0.60255], 957: [0, 0.43056, 0.06366, 0.02778, 0.49398], 958: [0.19444, 0.69444, 0.04601, 0.11111, 0.4375], 959: [0, 0.43056, 0, 0.05556, 0.48472], 960: [0, 0.43056, 0.03588, 0, 0.57003], 961: [0.19444, 0.43056, 0, 0.08334, 0.51702], 962: [0.09722, 0.43056, 0.07986, 0.08334, 0.36285], 963: [0, 0.43056, 0.03588, 0, 0.57141], 964: [0, 0.43056, 0.1132, 0.02778, 0.43715], 965: [0, 0.43056, 0.03588, 0.02778, 0.54028], 966: [0.19444, 0.43056, 0, 0.08334, 0.65417], 967: [0.19444, 0.43056, 0, 0.05556, 0.62569], 968: [0.19444, 0.69444, 0.03588, 0.11111, 0.65139], 969: [0, 0.43056, 0.03588, 0, 0.62245], 977: [0, 0.69444, 0, 0.08334, 0.59144], 981: [0.19444, 0.69444, 0, 0.08334, 0.59583], 982: [0, 0.43056, 0.02778, 0, 0.82813], 1009: [0.19444, 0.43056, 0, 0.08334, 0.51702], 1013: [0, 0.43056, 0, 0.05556, 0.4059], 57649: [0, 0.43056, 0, 0.02778, 0.32246], 57911: [0.19444, 0.43056, 0, 0.08334, 0.38403] }, "SansSerif-Bold": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0, 0, 0.36667], 34: [0, 0.69444, 0, 0, 0.55834], 35: [0.19444, 0.69444, 0, 0, 0.91667], 36: [0.05556, 0.75, 0, 0, 0.55], 37: [0.05556, 0.75, 0, 0, 1.02912], 38: [0, 0.69444, 0, 0, 0.83056], 39: [0, 0.69444, 0, 0, 0.30556], 40: [0.25, 0.75, 0, 0, 0.42778], 41: [0.25, 0.75, 0, 0, 0.42778], 42: [0, 0.75, 0, 0, 0.55], 43: [0.11667, 0.61667, 0, 0, 0.85556], 44: [0.10556, 0.13056, 0, 0, 0.30556], 45: [0, 0.45833, 0, 0, 0.36667], 46: [0, 0.13056, 0, 0, 0.30556], 47: [0.25, 0.75, 0, 0, 0.55], 48: [0, 0.69444, 0, 0, 0.55], 49: [0, 0.69444, 0, 0, 0.55], 50: [0, 0.69444, 0, 0, 0.55], 51: [0, 0.69444, 0, 0, 0.55], 52: [0, 0.69444, 0, 0, 0.55], 53: [0, 0.69444, 0, 0, 0.55], 54: [0, 0.69444, 0, 0, 0.55], 55: [0, 0.69444, 0, 0, 0.55], 56: [0, 0.69444, 0, 0, 0.55], 57: [0, 0.69444, 0, 0, 0.55], 58: [0, 0.45833, 0, 0, 0.30556], 59: [0.10556, 0.45833, 0, 0, 0.30556], 61: [-0.09375, 0.40625, 0, 0, 0.85556], 63: [0, 0.69444, 0, 0, 0.51945], 64: [0, 0.69444, 0, 0, 0.73334], 65: [0, 0.69444, 0, 0, 0.73334], 66: [0, 0.69444, 0, 0, 0.73334], 67: [0, 0.69444, 0, 0, 0.70278], 68: [0, 0.69444, 0, 0, 0.79445], 69: [0, 0.69444, 0, 0, 0.64167], 70: [0, 0.69444, 0, 0, 0.61111], 71: [0, 0.69444, 0, 0, 0.73334], 72: [0, 0.69444, 0, 0, 0.79445], 73: [0, 0.69444, 0, 0, 0.33056], 74: [0, 0.69444, 0, 0, 0.51945], 75: [0, 0.69444, 0, 0, 0.76389], 76: [0, 0.69444, 0, 0, 0.58056], 77: [0, 0.69444, 0, 0, 0.97778], 78: [0, 0.69444, 0, 0, 0.79445], 79: [0, 0.69444, 0, 0, 0.79445], 80: [0, 0.69444, 0, 0, 0.70278], 81: [0.10556, 0.69444, 0, 0, 0.79445], 82: [0, 0.69444, 0, 0, 0.70278], 83: [0, 0.69444, 0, 0, 0.61111], 84: [0, 0.69444, 0, 0, 0.73334], 85: [0, 0.69444, 0, 0, 0.76389], 86: [0, 0.69444, 0.01528, 0, 0.73334], 87: [0, 0.69444, 0.01528, 0, 1.03889], 88: [0, 0.69444, 0, 0, 0.73334], 89: [0, 0.69444, 0.0275, 0, 0.73334], 90: [0, 0.69444, 0, 0, 0.67223], 91: [0.25, 0.75, 0, 0, 0.34306], 93: [0.25, 0.75, 0, 0, 0.34306], 94: [0, 0.69444, 0, 0, 0.55], 95: [0.35, 0.10833, 0.03056, 0, 0.55], 97: [0, 0.45833, 0, 0, 0.525], 98: [0, 0.69444, 0, 0, 0.56111], 99: [0, 0.45833, 0, 0, 0.48889], 100: [0, 0.69444, 0, 0, 0.56111], 101: [0, 0.45833, 0, 0, 0.51111], 102: [0, 0.69444, 0.07639, 0, 0.33611], 103: [0.19444, 0.45833, 0.01528, 0, 0.55], 104: [0, 0.69444, 0, 0, 0.56111], 105: [0, 0.69444, 0, 0, 0.25556], 106: [0.19444, 0.69444, 0, 0, 0.28611], 107: [0, 0.69444, 0, 0, 0.53056], 108: [0, 0.69444, 0, 0, 0.25556], 109: [0, 0.45833, 0, 0, 0.86667], 110: [0, 0.45833, 0, 0, 0.56111], 111: [0, 0.45833, 0, 0, 0.55], 112: [0.19444, 0.45833, 0, 0, 0.56111], 113: [0.19444, 0.45833, 0, 0, 0.56111], 114: [0, 0.45833, 0.01528, 0, 0.37222], 115: [0, 0.45833, 0, 0, 0.42167], 116: [0, 0.58929, 0, 0, 0.40417], 117: [0, 0.45833, 0, 0, 0.56111], 118: [0, 0.45833, 0.01528, 0, 0.5], 119: [0, 0.45833, 0.01528, 0, 0.74445], 120: [0, 0.45833, 0, 0, 0.5], 121: [0.19444, 0.45833, 0.01528, 0, 0.5], 122: [0, 0.45833, 0, 0, 0.47639], 126: [0.35, 0.34444, 0, 0, 0.55], 160: [0, 0, 0, 0, 0.25], 168: [0, 0.69444, 0, 0, 0.55], 176: [0, 0.69444, 0, 0, 0.73334], 180: [0, 0.69444, 0, 0, 0.55], 184: [0.17014, 0, 0, 0, 0.48889], 305: [0, 0.45833, 0, 0, 0.25556], 567: [0.19444, 0.45833, 0, 0, 0.28611], 710: [0, 0.69444, 0, 0, 0.55], 711: [0, 0.63542, 0, 0, 0.55], 713: [0, 0.63778, 0, 0, 0.55], 728: [0, 0.69444, 0, 0, 0.55], 729: [0, 0.69444, 0, 0, 0.30556], 730: [0, 0.69444, 0, 0, 0.73334], 732: [0, 0.69444, 0, 0, 0.55], 733: [0, 0.69444, 0, 0, 0.55], 915: [0, 0.69444, 0, 0, 0.58056], 916: [0, 0.69444, 0, 0, 0.91667], 920: [0, 0.69444, 0, 0, 0.85556], 923: [0, 0.69444, 0, 0, 0.67223], 926: [0, 0.69444, 0, 0, 0.73334], 928: [0, 0.69444, 0, 0, 0.79445], 931: [0, 0.69444, 0, 0, 0.79445], 933: [0, 0.69444, 0, 0, 0.85556], 934: [0, 0.69444, 0, 0, 0.79445], 936: [0, 0.69444, 0, 0, 0.85556], 937: [0, 0.69444, 0, 0, 0.79445], 8211: [0, 0.45833, 0.03056, 0, 0.55], 8212: [0, 0.45833, 0.03056, 0, 1.10001], 8216: [0, 0.69444, 0, 0, 0.30556], 8217: [0, 0.69444, 0, 0, 0.30556], 8220: [0, 0.69444, 0, 0, 0.55834], 8221: [0, 0.69444, 0, 0, 0.55834] }, "SansSerif-Italic": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0.05733, 0, 0.31945], 34: [0, 0.69444, 316e-5, 0, 0.5], 35: [0.19444, 0.69444, 0.05087, 0, 0.83334], 36: [0.05556, 0.75, 0.11156, 0, 0.5], 37: [0.05556, 0.75, 0.03126, 0, 0.83334], 38: [0, 0.69444, 0.03058, 0, 0.75834], 39: [0, 0.69444, 0.07816, 0, 0.27778], 40: [0.25, 0.75, 0.13164, 0, 0.38889], 41: [0.25, 0.75, 0.02536, 0, 0.38889], 42: [0, 0.75, 0.11775, 0, 0.5], 43: [0.08333, 0.58333, 0.02536, 0, 0.77778], 44: [0.125, 0.08333, 0, 0, 0.27778], 45: [0, 0.44444, 0.01946, 0, 0.33333], 46: [0, 0.08333, 0, 0, 0.27778], 47: [0.25, 0.75, 0.13164, 0, 0.5], 48: [0, 0.65556, 0.11156, 0, 0.5], 49: [0, 0.65556, 0.11156, 0, 0.5], 50: [0, 0.65556, 0.11156, 0, 0.5], 51: [0, 0.65556, 0.11156, 0, 0.5], 52: [0, 0.65556, 0.11156, 0, 0.5], 53: [0, 0.65556, 0.11156, 0, 0.5], 54: [0, 0.65556, 0.11156, 0, 0.5], 55: [0, 0.65556, 0.11156, 0, 0.5], 56: [0, 0.65556, 0.11156, 0, 0.5], 57: [0, 0.65556, 0.11156, 0, 0.5], 58: [0, 0.44444, 0.02502, 0, 0.27778], 59: [0.125, 0.44444, 0.02502, 0, 0.27778], 61: [-0.13, 0.37, 0.05087, 0, 0.77778], 63: [0, 0.69444, 0.11809, 0, 0.47222], 64: [0, 0.69444, 0.07555, 0, 0.66667], 65: [0, 0.69444, 0, 0, 0.66667], 66: [0, 0.69444, 0.08293, 0, 0.66667], 67: [0, 0.69444, 0.11983, 0, 0.63889], 68: [0, 0.69444, 0.07555, 0, 0.72223], 69: [0, 0.69444, 0.11983, 0, 0.59722], 70: [0, 0.69444, 0.13372, 0, 0.56945], 71: [0, 0.69444, 0.11983, 0, 0.66667], 72: [0, 0.69444, 0.08094, 0, 0.70834], 73: [0, 0.69444, 0.13372, 0, 0.27778], 74: [0, 0.69444, 0.08094, 0, 0.47222], 75: [0, 0.69444, 0.11983, 0, 0.69445], 76: [0, 0.69444, 0, 0, 0.54167], 77: [0, 0.69444, 0.08094, 0, 0.875], 78: [0, 0.69444, 0.08094, 0, 0.70834], 79: [0, 0.69444, 0.07555, 0, 0.73611], 80: [0, 0.69444, 0.08293, 0, 0.63889], 81: [0.125, 0.69444, 0.07555, 0, 0.73611], 82: [0, 0.69444, 0.08293, 0, 0.64584], 83: [0, 0.69444, 0.09205, 0, 0.55556], 84: [0, 0.69444, 0.13372, 0, 0.68056], 85: [0, 0.69444, 0.08094, 0, 0.6875], 86: [0, 0.69444, 0.1615, 0, 0.66667], 87: [0, 0.69444, 0.1615, 0, 0.94445], 88: [0, 0.69444, 0.13372, 0, 0.66667], 89: [0, 0.69444, 0.17261, 0, 0.66667], 90: [0, 0.69444, 0.11983, 0, 0.61111], 91: [0.25, 0.75, 0.15942, 0, 0.28889], 93: [0.25, 0.75, 0.08719, 0, 0.28889], 94: [0, 0.69444, 0.0799, 0, 0.5], 95: [0.35, 0.09444, 0.08616, 0, 0.5], 97: [0, 0.44444, 981e-5, 0, 0.48056], 98: [0, 0.69444, 0.03057, 0, 0.51667], 99: [0, 0.44444, 0.08336, 0, 0.44445], 100: [0, 0.69444, 0.09483, 0, 0.51667], 101: [0, 0.44444, 0.06778, 0, 0.44445], 102: [0, 0.69444, 0.21705, 0, 0.30556], 103: [0.19444, 0.44444, 0.10836, 0, 0.5], 104: [0, 0.69444, 0.01778, 0, 0.51667], 105: [0, 0.67937, 0.09718, 0, 0.23889], 106: [0.19444, 0.67937, 0.09162, 0, 0.26667], 107: [0, 0.69444, 0.08336, 0, 0.48889], 108: [0, 0.69444, 0.09483, 0, 0.23889], 109: [0, 0.44444, 0.01778, 0, 0.79445], 110: [0, 0.44444, 0.01778, 0, 0.51667], 111: [0, 0.44444, 0.06613, 0, 0.5], 112: [0.19444, 0.44444, 0.0389, 0, 0.51667], 113: [0.19444, 0.44444, 0.04169, 0, 0.51667], 114: [0, 0.44444, 0.10836, 0, 0.34167], 115: [0, 0.44444, 0.0778, 0, 0.38333], 116: [0, 0.57143, 0.07225, 0, 0.36111], 117: [0, 0.44444, 0.04169, 0, 0.51667], 118: [0, 0.44444, 0.10836, 0, 0.46111], 119: [0, 0.44444, 0.10836, 0, 0.68334], 120: [0, 0.44444, 0.09169, 0, 0.46111], 121: [0.19444, 0.44444, 0.10836, 0, 0.46111], 122: [0, 0.44444, 0.08752, 0, 0.43472], 126: [0.35, 0.32659, 0.08826, 0, 0.5], 160: [0, 0, 0, 0, 0.25], 168: [0, 0.67937, 0.06385, 0, 0.5], 176: [0, 0.69444, 0, 0, 0.73752], 184: [0.17014, 0, 0, 0, 0.44445], 305: [0, 0.44444, 0.04169, 0, 0.23889], 567: [0.19444, 0.44444, 0.04169, 0, 0.26667], 710: [0, 0.69444, 0.0799, 0, 0.5], 711: [0, 0.63194, 0.08432, 0, 0.5], 713: [0, 0.60889, 0.08776, 0, 0.5], 714: [0, 0.69444, 0.09205, 0, 0.5], 715: [0, 0.69444, 0, 0, 0.5], 728: [0, 0.69444, 0.09483, 0, 0.5], 729: [0, 0.67937, 0.07774, 0, 0.27778], 730: [0, 0.69444, 0, 0, 0.73752], 732: [0, 0.67659, 0.08826, 0, 0.5], 733: [0, 0.69444, 0.09205, 0, 0.5], 915: [0, 0.69444, 0.13372, 0, 0.54167], 916: [0, 0.69444, 0, 0, 0.83334], 920: [0, 0.69444, 0.07555, 0, 0.77778], 923: [0, 0.69444, 0, 0, 0.61111], 926: [0, 0.69444, 0.12816, 0, 0.66667], 928: [0, 0.69444, 0.08094, 0, 0.70834], 931: [0, 0.69444, 0.11983, 0, 0.72222], 933: [0, 0.69444, 0.09031, 0, 0.77778], 934: [0, 0.69444, 0.04603, 0, 0.72222], 936: [0, 0.69444, 0.09031, 0, 0.77778], 937: [0, 0.69444, 0.08293, 0, 0.72222], 8211: [0, 0.44444, 0.08616, 0, 0.5], 8212: [0, 0.44444, 0.08616, 0, 1], 8216: [0, 0.69444, 0.07816, 0, 0.27778], 8217: [0, 0.69444, 0.07816, 0, 0.27778], 8220: [0, 0.69444, 0.14205, 0, 0.5], 8221: [0, 0.69444, 316e-5, 0, 0.5] }, "SansSerif-Regular": { 32: [0, 0, 0, 0, 0.25], 33: [0, 0.69444, 0, 0, 0.31945], 34: [0, 0.69444, 0, 0, 0.5], 35: [0.19444, 0.69444, 0, 0, 0.83334], 36: [0.05556, 0.75, 0, 0, 0.5], 37: [0.05556, 0.75, 0, 0, 0.83334], 38: [0, 0.69444, 0, 0, 0.75834], 39: [0, 0.69444, 0, 0, 0.27778], 40: [0.25, 0.75, 0, 0, 0.38889], 41: [0.25, 0.75, 0, 0, 0.38889], 42: [0, 0.75, 0, 0, 0.5], 43: [0.08333, 0.58333, 0, 0, 0.77778], 44: [0.125, 0.08333, 0, 0, 0.27778], 45: [0, 0.44444, 0, 0, 0.33333], 46: [0, 0.08333, 0, 0, 0.27778], 47: [0.25, 0.75, 0, 0, 0.5], 48: [0, 0.65556, 0, 0, 0.5], 49: [0, 0.65556, 0, 0, 0.5], 50: [0, 0.65556, 0, 0, 0.5], 51: [0, 0.65556, 0, 0, 0.5], 52: [0, 0.65556, 0, 0, 0.5], 53: [0, 0.65556, 0, 0, 0.5], 54: [0, 0.65556, 0, 0, 0.5], 55: [0, 0.65556, 0, 0, 0.5], 56: [0, 0.65556, 0, 0, 0.5], 57: [0, 0.65556, 0, 0, 0.5], 58: [0, 0.44444, 0, 0, 0.27778], 59: [0.125, 0.44444, 0, 0, 0.27778], 61: [-0.13, 0.37, 0, 0, 0.77778], 63: [0, 0.69444, 0, 0, 0.47222], 64: [0, 0.69444, 0, 0, 0.66667], 65: [0, 0.69444, 0, 0, 0.66667], 66: [0, 0.69444, 0, 0, 0.66667], 67: [0, 0.69444, 0, 0, 0.63889], 68: [0, 0.69444, 0, 0, 0.72223], 69: [0, 0.69444, 0, 0, 0.59722], 70: [0, 0.69444, 0, 0, 0.56945], 71: [0, 0.69444, 0, 0, 0.66667], 72: [0, 0.69444, 0, 0, 0.70834], 73: [0, 0.69444, 0, 0, 0.27778], 74: [0, 0.69444, 0, 0, 0.47222], 75: [0, 0.69444, 0, 0, 0.69445], 76: [0, 0.69444, 0, 0, 0.54167], 77: [0, 0.69444, 0, 0, 0.875], 78: [0, 0.69444, 0, 0, 0.70834], 79: [0, 0.69444, 0, 0, 0.73611], 80: [0, 0.69444, 0, 0, 0.63889], 81: [0.125, 0.69444, 0, 0, 0.73611], 82: [0, 0.69444, 0, 0, 0.64584], 83: [0, 0.69444, 0, 0, 0.55556], 84: [0, 0.69444, 0, 0, 0.68056], 85: [0, 0.69444, 0, 0, 0.6875], 86: [0, 0.69444, 0.01389, 0, 0.66667], 87: [0, 0.69444, 0.01389, 0, 0.94445], 88: [0, 0.69444, 0, 0, 0.66667], 89: [0, 0.69444, 0.025, 0, 0.66667], 90: [0, 0.69444, 0, 0, 0.61111], 91: [0.25, 0.75, 0, 0, 0.28889], 93: [0.25, 0.75, 0, 0, 0.28889], 94: [0, 0.69444, 0, 0, 0.5], 95: [0.35, 0.09444, 0.02778, 0, 0.5], 97: [0, 0.44444, 0, 0, 0.48056], 98: [0, 0.69444, 0, 0, 0.51667], 99: [0, 0.44444, 0, 0, 0.44445], 100: [0, 0.69444, 0, 0, 0.51667], 101: [0, 0.44444, 0, 0, 0.44445], 102: [0, 0.69444, 0.06944, 0, 0.30556], 103: [0.19444, 0.44444, 0.01389, 0, 0.5], 104: [0, 0.69444, 0, 0, 0.51667], 105: [0, 0.67937, 0, 0, 0.23889], 106: [0.19444, 0.67937, 0, 0, 0.26667], 107: [0, 0.69444, 0, 0, 0.48889], 108: [0, 0.69444, 0, 0, 0.23889], 109: [0, 0.44444, 0, 0, 0.79445], 110: [0, 0.44444, 0, 0, 0.51667], 111: [0, 0.44444, 0, 0, 0.5], 112: [0.19444, 0.44444, 0, 0, 0.51667], 113: [0.19444, 0.44444, 0, 0, 0.51667], 114: [0, 0.44444, 0.01389, 0, 0.34167], 115: [0, 0.44444, 0, 0, 0.38333], 116: [0, 0.57143, 0, 0, 0.36111], 117: [0, 0.44444, 0, 0, 0.51667], 118: [0, 0.44444, 0.01389, 0, 0.46111], 119: [0, 0.44444, 0.01389, 0, 0.68334], 120: [0, 0.44444, 0, 0, 0.46111], 121: [0.19444, 0.44444, 0.01389, 0, 0.46111], 122: [0, 0.44444, 0, 0, 0.43472], 126: [0.35, 0.32659, 0, 0, 0.5], 160: [0, 0, 0, 0, 0.25], 168: [0, 0.67937, 0, 0, 0.5], 176: [0, 0.69444, 0, 0, 0.66667], 184: [0.17014, 0, 0, 0, 0.44445], 305: [0, 0.44444, 0, 0, 0.23889], 567: [0.19444, 0.44444, 0, 0, 0.26667], 710: [0, 0.69444, 0, 0, 0.5], 711: [0, 0.63194, 0, 0, 0.5], 713: [0, 0.60889, 0, 0, 0.5], 714: [0, 0.69444, 0, 0, 0.5], 715: [0, 0.69444, 0, 0, 0.5], 728: [0, 0.69444, 0, 0, 0.5], 729: [0, 0.67937, 0, 0, 0.27778], 730: [0, 0.69444, 0, 0, 0.66667], 732: [0, 0.67659, 0, 0, 0.5], 733: [0, 0.69444, 0, 0, 0.5], 915: [0, 0.69444, 0, 0, 0.54167], 916: [0, 0.69444, 0, 0, 0.83334], 920: [0, 0.69444, 0, 0, 0.77778], 923: [0, 0.69444, 0, 0, 0.61111], 926: [0, 0.69444, 0, 0, 0.66667], 928: [0, 0.69444, 0, 0, 0.70834], 931: [0, 0.69444, 0, 0, 0.72222], 933: [0, 0.69444, 0, 0, 0.77778], 934: [0, 0.69444, 0, 0, 0.72222], 936: [0, 0.69444, 0, 0, 0.77778], 937: [0, 0.69444, 0, 0, 0.72222], 8211: [0, 0.44444, 0.02778, 0, 0.5], 8212: [0, 0.44444, 0.02778, 0, 1], 8216: [0, 0.69444, 0, 0, 0.27778], 8217: [0, 0.69444, 0, 0, 0.27778], 8220: [0, 0.69444, 0, 0, 0.5], 8221: [0, 0.69444, 0, 0, 0.5] }, "Script-Regular": { 32: [0, 0, 0, 0, 0.25], 65: [0, 0.7, 0.22925, 0, 0.80253], 66: [0, 0.7, 0.04087, 0, 0.90757], 67: [0, 0.7, 0.1689, 0, 0.66619], 68: [0, 0.7, 0.09371, 0, 0.77443], 69: [0, 0.7, 0.18583, 0, 0.56162], 70: [0, 0.7, 0.13634, 0, 0.89544], 71: [0, 0.7, 0.17322, 0, 0.60961], 72: [0, 0.7, 0.29694, 0, 0.96919], 73: [0, 0.7, 0.19189, 0, 0.80907], 74: [0.27778, 0.7, 0.19189, 0, 1.05159], 75: [0, 0.7, 0.31259, 0, 0.91364], 76: [0, 0.7, 0.19189, 0, 0.87373], 77: [0, 0.7, 0.15981, 0, 1.08031], 78: [0, 0.7, 0.3525, 0, 0.9015], 79: [0, 0.7, 0.08078, 0, 0.73787], 80: [0, 0.7, 0.08078, 0, 1.01262], 81: [0, 0.7, 0.03305, 0, 0.88282], 82: [0, 0.7, 0.06259, 0, 0.85], 83: [0, 0.7, 0.19189, 0, 0.86767], 84: [0, 0.7, 0.29087, 0, 0.74697], 85: [0, 0.7, 0.25815, 0, 0.79996], 86: [0, 0.7, 0.27523, 0, 0.62204], 87: [0, 0.7, 0.27523, 0, 0.80532], 88: [0, 0.7, 0.26006, 0, 0.94445], 89: [0, 0.7, 0.2939, 0, 0.70961], 90: [0, 0.7, 0.24037, 0, 0.8212], 160: [0, 0, 0, 0, 0.25] }, "Size1-Regular": { 32: [0, 0, 0, 0, 0.25], 40: [0.35001, 0.85, 0, 0, 0.45834], 41: [0.35001, 0.85, 0, 0, 0.45834], 47: [0.35001, 0.85, 0, 0, 0.57778], 91: [0.35001, 0.85, 0, 0, 0.41667], 92: [0.35001, 0.85, 0, 0, 0.57778], 93: [0.35001, 0.85, 0, 0, 0.41667], 123: [0.35001, 0.85, 0, 0, 0.58334], 125: [0.35001, 0.85, 0, 0, 0.58334], 160: [0, 0, 0, 0, 0.25], 710: [0, 0.72222, 0, 0, 0.55556], 732: [0, 0.72222, 0, 0, 0.55556], 770: [0, 0.72222, 0, 0, 0.55556], 771: [0, 0.72222, 0, 0, 0.55556], 8214: [-99e-5, 0.601, 0, 0, 0.77778], 8593: [1e-5, 0.6, 0, 0, 0.66667], 8595: [1e-5, 0.6, 0, 0, 0.66667], 8657: [1e-5, 0.6, 0, 0, 0.77778], 8659: [1e-5, 0.6, 0, 0, 0.77778], 8719: [0.25001, 0.75, 0, 0, 0.94445], 8720: [0.25001, 0.75, 0, 0, 0.94445], 8721: [0.25001, 0.75, 0, 0, 1.05556], 8730: [0.35001, 0.85, 0, 0, 1], 8739: [-599e-5, 0.606, 0, 0, 0.33333], 8741: [-599e-5, 0.606, 0, 0, 0.55556], 8747: [0.30612, 0.805, 0.19445, 0, 0.47222], 8748: [0.306, 0.805, 0.19445, 0, 0.47222], 8749: [0.306, 0.805, 0.19445, 0, 0.47222], 8750: [0.30612, 0.805, 0.19445, 0, 0.47222], 8896: [0.25001, 0.75, 0, 0, 0.83334], 8897: [0.25001, 0.75, 0, 0, 0.83334], 8898: [0.25001, 0.75, 0, 0, 0.83334], 8899: [0.25001, 0.75, 0, 0, 0.83334], 8968: [0.35001, 0.85, 0, 0, 0.47222], 8969: [0.35001, 0.85, 0, 0, 0.47222], 8970: [0.35001, 0.85, 0, 0, 0.47222], 8971: [0.35001, 0.85, 0, 0, 0.47222], 9168: [-99e-5, 0.601, 0, 0, 0.66667], 10216: [0.35001, 0.85, 0, 0, 0.47222], 10217: [0.35001, 0.85, 0, 0, 0.47222], 10752: [0.25001, 0.75, 0, 0, 1.11111], 10753: [0.25001, 0.75, 0, 0, 1.11111], 10754: [0.25001, 0.75, 0, 0, 1.11111], 10756: [0.25001, 0.75, 0, 0, 0.83334], 10758: [0.25001, 0.75, 0, 0, 0.83334] }, "Size2-Regular": { 32: [0, 0, 0, 0, 0.25], 40: [0.65002, 1.15, 0, 0, 0.59722], 41: [0.65002, 1.15, 0, 0, 0.59722], 47: [0.65002, 1.15, 0, 0, 0.81111], 91: [0.65002, 1.15, 0, 0, 0.47222], 92: [0.65002, 1.15, 0, 0, 0.81111], 93: [0.65002, 1.15, 0, 0, 0.47222], 123: [0.65002, 1.15, 0, 0, 0.66667], 125: [0.65002, 1.15, 0, 0, 0.66667], 160: [0, 0, 0, 0, 0.25], 710: [0, 0.75, 0, 0, 1], 732: [0, 0.75, 0, 0, 1], 770: [0, 0.75, 0, 0, 1], 771: [0, 0.75, 0, 0, 1], 8719: [0.55001, 1.05, 0, 0, 1.27778], 8720: [0.55001, 1.05, 0, 0, 1.27778], 8721: [0.55001, 1.05, 0, 0, 1.44445], 8730: [0.65002, 1.15, 0, 0, 1], 8747: [0.86225, 1.36, 0.44445, 0, 0.55556], 8748: [0.862, 1.36, 0.44445, 0, 0.55556], 8749: [0.862, 1.36, 0.44445, 0, 0.55556], 8750: [0.86225, 1.36, 0.44445, 0, 0.55556], 8896: [0.55001, 1.05, 0, 0, 1.11111], 8897: [0.55001, 1.05, 0, 0, 1.11111], 8898: [0.55001, 1.05, 0, 0, 1.11111], 8899: [0.55001, 1.05, 0, 0, 1.11111], 8968: [0.65002, 1.15, 0, 0, 0.52778], 8969: [0.65002, 1.15, 0, 0, 0.52778], 8970: [0.65002, 1.15, 0, 0, 0.52778], 8971: [0.65002, 1.15, 0, 0, 0.52778], 10216: [0.65002, 1.15, 0, 0, 0.61111], 10217: [0.65002, 1.15, 0, 0, 0.61111], 10752: [0.55001, 1.05, 0, 0, 1.51112], 10753: [0.55001, 1.05, 0, 0, 1.51112], 10754: [0.55001, 1.05, 0, 0, 1.51112], 10756: [0.55001, 1.05, 0, 0, 1.11111], 10758: [0.55001, 1.05, 0, 0, 1.11111] }, "Size3-Regular": { 32: [0, 0, 0, 0, 0.25], 40: [0.95003, 1.45, 0, 0, 0.73611], 41: [0.95003, 1.45, 0, 0, 0.73611], 47: [0.95003, 1.45, 0, 0, 1.04445], 91: [0.95003, 1.45, 0, 0, 0.52778], 92: [0.95003, 1.45, 0, 0, 1.04445], 93: [0.95003, 1.45, 0, 0, 0.52778], 123: [0.95003, 1.45, 0, 0, 0.75], 125: [0.95003, 1.45, 0, 0, 0.75], 160: [0, 0, 0, 0, 0.25], 710: [0, 0.75, 0, 0, 1.44445], 732: [0, 0.75, 0, 0, 1.44445], 770: [0, 0.75, 0, 0, 1.44445], 771: [0, 0.75, 0, 0, 1.44445], 8730: [0.95003, 1.45, 0, 0, 1], 8968: [0.95003, 1.45, 0, 0, 0.58334], 8969: [0.95003, 1.45, 0, 0, 0.58334], 8970: [0.95003, 1.45, 0, 0, 0.58334], 8971: [0.95003, 1.45, 0, 0, 0.58334], 10216: [0.95003, 1.45, 0, 0, 0.75], 10217: [0.95003, 1.45, 0, 0, 0.75] }, "Size4-Regular": { 32: [0, 0, 0, 0, 0.25], 40: [1.25003, 1.75, 0, 0, 0.79167], 41: [1.25003, 1.75, 0, 0, 0.79167], 47: [1.25003, 1.75, 0, 0, 1.27778], 91: [1.25003, 1.75, 0, 0, 0.58334], 92: [1.25003, 1.75, 0, 0, 1.27778], 93: [1.25003, 1.75, 0, 0, 0.58334], 123: [1.25003, 1.75, 0, 0, 0.80556], 125: [1.25003, 1.75, 0, 0, 0.80556], 160: [0, 0, 0, 0, 0.25], 710: [0, 0.825, 0, 0, 1.8889], 732: [0, 0.825, 0, 0, 1.8889], 770: [0, 0.825, 0, 0, 1.8889], 771: [0, 0.825, 0, 0, 1.8889], 8730: [1.25003, 1.75, 0, 0, 1], 8968: [1.25003, 1.75, 0, 0, 0.63889], 8969: [1.25003, 1.75, 0, 0, 0.63889], 8970: [1.25003, 1.75, 0, 0, 0.63889], 8971: [1.25003, 1.75, 0, 0, 0.63889], 9115: [0.64502, 1.155, 0, 0, 0.875], 9116: [1e-5, 0.6, 0, 0, 0.875], 9117: [0.64502, 1.155, 0, 0, 0.875], 9118: [0.64502, 1.155, 0, 0, 0.875], 9119: [1e-5, 0.6, 0, 0, 0.875], 9120: [0.64502, 1.155, 0, 0, 0.875], 9121: [0.64502, 1.155, 0, 0, 0.66667], 9122: [-99e-5, 0.601, 0, 0, 0.66667], 9123: [0.64502, 1.155, 0, 0, 0.66667], 9124: [0.64502, 1.155, 0, 0, 0.66667], 9125: [-99e-5, 0.601, 0, 0, 0.66667], 9126: [0.64502, 1.155, 0, 0, 0.66667], 9127: [1e-5, 0.9, 0, 0, 0.88889], 9128: [0.65002, 1.15, 0, 0, 0.88889], 9129: [0.90001, 0, 0, 0, 0.88889], 9130: [0, 0.3, 0, 0, 0.88889], 9131: [1e-5, 0.9, 0, 0, 0.88889], 9132: [0.65002, 1.15, 0, 0, 0.88889], 9133: [0.90001, 0, 0, 0, 0.88889], 9143: [0.88502, 0.915, 0, 0, 1.05556], 10216: [1.25003, 1.75, 0, 0, 0.80556], 10217: [1.25003, 1.75, 0, 0, 0.80556], 57344: [-499e-5, 0.605, 0, 0, 1.05556], 57345: [-499e-5, 0.605, 0, 0, 1.05556], 57680: [0, 0.12, 0, 0, 0.45], 57681: [0, 0.12, 0, 0, 0.45], 57682: [0, 0.12, 0, 0, 0.45], 57683: [0, 0.12, 0, 0, 0.45] }, "Typewriter-Regular": { 32: [0, 0, 0, 0, 0.525], 33: [0, 0.61111, 0, 0, 0.525], 34: [0, 0.61111, 0, 0, 0.525], 35: [0, 0.61111, 0, 0, 0.525], 36: [0.08333, 0.69444, 0, 0, 0.525], 37: [0.08333, 0.69444, 0, 0, 0.525], 38: [0, 0.61111, 0, 0, 0.525], 39: [0, 0.61111, 0, 0, 0.525], 40: [0.08333, 0.69444, 0, 0, 0.525], 41: [0.08333, 0.69444, 0, 0, 0.525], 42: [0, 0.52083, 0, 0, 0.525], 43: [-0.08056, 0.53055, 0, 0, 0.525], 44: [0.13889, 0.125, 0, 0, 0.525], 45: [-0.08056, 0.53055, 0, 0, 0.525], 46: [0, 0.125, 0, 0, 0.525], 47: [0.08333, 0.69444, 0, 0, 0.525], 48: [0, 0.61111, 0, 0, 0.525], 49: [0, 0.61111, 0, 0, 0.525], 50: [0, 0.61111, 0, 0, 0.525], 51: [0, 0.61111, 0, 0, 0.525], 52: [0, 0.61111, 0, 0, 0.525], 53: [0, 0.61111, 0, 0, 0.525], 54: [0, 0.61111, 0, 0, 0.525], 55: [0, 0.61111, 0, 0, 0.525], 56: [0, 0.61111, 0, 0, 0.525], 57: [0, 0.61111, 0, 0, 0.525], 58: [0, 0.43056, 0, 0, 0.525], 59: [0.13889, 0.43056, 0, 0, 0.525], 60: [-0.05556, 0.55556, 0, 0, 0.525], 61: [-0.19549, 0.41562, 0, 0, 0.525], 62: [-0.05556, 0.55556, 0, 0, 0.525], 63: [0, 0.61111, 0, 0, 0.525], 64: [0, 0.61111, 0, 0, 0.525], 65: [0, 0.61111, 0, 0, 0.525], 66: [0, 0.61111, 0, 0, 0.525], 67: [0, 0.61111, 0, 0, 0.525], 68: [0, 0.61111, 0, 0, 0.525], 69: [0, 0.61111, 0, 0, 0.525], 70: [0, 0.61111, 0, 0, 0.525], 71: [0, 0.61111, 0, 0, 0.525], 72: [0, 0.61111, 0, 0, 0.525], 73: [0, 0.61111, 0, 0, 0.525], 74: [0, 0.61111, 0, 0, 0.525], 75: [0, 0.61111, 0, 0, 0.525], 76: [0, 0.61111, 0, 0, 0.525], 77: [0, 0.61111, 0, 0, 0.525], 78: [0, 0.61111, 0, 0, 0.525], 79: [0, 0.61111, 0, 0, 0.525], 80: [0, 0.61111, 0, 0, 0.525], 81: [0.13889, 0.61111, 0, 0, 0.525], 82: [0, 0.61111, 0, 0, 0.525], 83: [0, 0.61111, 0, 0, 0.525], 84: [0, 0.61111, 0, 0, 0.525], 85: [0, 0.61111, 0, 0, 0.525], 86: [0, 0.61111, 0, 0, 0.525], 87: [0, 0.61111, 0, 0, 0.525], 88: [0, 0.61111, 0, 0, 0.525], 89: [0, 0.61111, 0, 0, 0.525], 90: [0, 0.61111, 0, 0, 0.525], 91: [0.08333, 0.69444, 0, 0, 0.525], 92: [0.08333, 0.69444, 0, 0, 0.525], 93: [0.08333, 0.69444, 0, 0, 0.525], 94: [0, 0.61111, 0, 0, 0.525], 95: [0.09514, 0, 0, 0, 0.525], 96: [0, 0.61111, 0, 0, 0.525], 97: [0, 0.43056, 0, 0, 0.525], 98: [0, 0.61111, 0, 0, 0.525], 99: [0, 0.43056, 0, 0, 0.525], 100: [0, 0.61111, 0, 0, 0.525], 101: [0, 0.43056, 0, 0, 0.525], 102: [0, 0.61111, 0, 0, 0.525], 103: [0.22222, 0.43056, 0, 0, 0.525], 104: [0, 0.61111, 0, 0, 0.525], 105: [0, 0.61111, 0, 0, 0.525], 106: [0.22222, 0.61111, 0, 0, 0.525], 107: [0, 0.61111, 0, 0, 0.525], 108: [0, 0.61111, 0, 0, 0.525], 109: [0, 0.43056, 0, 0, 0.525], 110: [0, 0.43056, 0, 0, 0.525], 111: [0, 0.43056, 0, 0, 0.525], 112: [0.22222, 0.43056, 0, 0, 0.525], 113: [0.22222, 0.43056, 0, 0, 0.525], 114: [0, 0.43056, 0, 0, 0.525], 115: [0, 0.43056, 0, 0, 0.525], 116: [0, 0.55358, 0, 0, 0.525], 117: [0, 0.43056, 0, 0, 0.525], 118: [0, 0.43056, 0, 0, 0.525], 119: [0, 0.43056, 0, 0, 0.525], 120: [0, 0.43056, 0, 0, 0.525], 121: [0.22222, 0.43056, 0, 0, 0.525], 122: [0, 0.43056, 0, 0, 0.525], 123: [0.08333, 0.69444, 0, 0, 0.525], 124: [0.08333, 0.69444, 0, 0, 0.525], 125: [0.08333, 0.69444, 0, 0, 0.525], 126: [0, 0.61111, 0, 0, 0.525], 127: [0, 0.61111, 0, 0, 0.525], 160: [0, 0, 0, 0, 0.525], 176: [0, 0.61111, 0, 0, 0.525], 184: [0.19445, 0, 0, 0, 0.525], 305: [0, 0.43056, 0, 0, 0.525], 567: [0.22222, 0.43056, 0, 0, 0.525], 711: [0, 0.56597, 0, 0, 0.525], 713: [0, 0.56555, 0, 0, 0.525], 714: [0, 0.61111, 0, 0, 0.525], 715: [0, 0.61111, 0, 0, 0.525], 728: [0, 0.61111, 0, 0, 0.525], 730: [0, 0.61111, 0, 0, 0.525], 770: [0, 0.61111, 0, 0, 0.525], 771: [0, 0.61111, 0, 0, 0.525], 776: [0, 0.61111, 0, 0, 0.525], 915: [0, 0.61111, 0, 0, 0.525], 916: [0, 0.61111, 0, 0, 0.525], 920: [0, 0.61111, 0, 0, 0.525], 923: [0, 0.61111, 0, 0, 0.525], 926: [0, 0.61111, 0, 0, 0.525], 928: [0, 0.61111, 0, 0, 0.525], 931: [0, 0.61111, 0, 0, 0.525], 933: [0, 0.61111, 0, 0, 0.525], 934: [0, 0.61111, 0, 0, 0.525], 936: [0, 0.61111, 0, 0, 0.525], 937: [0, 0.61111, 0, 0, 0.525], 8216: [0, 0.61111, 0, 0, 0.525], 8217: [0, 0.61111, 0, 0, 0.525], 8242: [0, 0.61111, 0, 0, 0.525], 9251: [0.11111, 0.21944, 0, 0, 0.525] } };
          const J = { slant: [0.25, 0.25, 0.25], space: [0, 0, 0], stretch: [0, 0, 0], shrink: [0, 0, 0], xHeight: [0.431, 0.431, 0.431], quad: [1, 1.171, 1.472], extraSpace: [0, 0, 0], num1: [0.677, 0.732, 0.925], num2: [0.394, 0.384, 0.387], num3: [0.444, 0.471, 0.504], denom1: [0.686, 0.752, 1.025], denom2: [0.345, 0.344, 0.532], sup1: [0.413, 0.503, 0.504], sup2: [0.363, 0.431, 0.404], sup3: [0.289, 0.286, 0.294], sub1: [0.15, 0.143, 0.2], sub2: [0.247, 0.286, 0.4], supDrop: [0.386, 0.353, 0.494], subDrop: [0.05, 0.071, 0.1], delim1: [2.39, 1.7, 1.98], delim2: [1.01, 1.157, 1.42], axisHeight: [0.25, 0.25, 0.25], defaultRuleThickness: [0.04, 0.049, 0.049], bigOpSpacing1: [0.111, 0.111, 0.111], bigOpSpacing2: [0.166, 0.166, 0.166], bigOpSpacing3: [0.2, 0.2, 0.2], bigOpSpacing4: [0.6, 0.611, 0.611], bigOpSpacing5: [0.1, 0.143, 0.143], sqrtRuleThickness: [0.04, 0.04, 0.04], ptPerEm: [10, 10, 10], doubleRuleSep: [0.2, 0.2, 0.2], arrayRuleWidth: [0.04, 0.04, 0.04], fboxsep: [0.3, 0.3, 0.3], fboxrule: [0.04, 0.04, 0.04] }, Q = { "Å": "A", "Ð": "D", "Þ": "o", "å": "a", "ð": "d", "þ": "o", "А": "A", "Б": "B", "В": "B", "Г": "F", "Д": "A", "Е": "E", "Ж": "K", "З": "3", "И": "N", "Й": "N", "К": "K", "Л": "N", "М": "M", "Н": "H", "О": "O", "П": "N", "Р": "P", "С": "C", "Т": "T", "У": "y", "Ф": "O", "Х": "X", "Ц": "U", "Ч": "h", "Ш": "W", "Щ": "W", "Ъ": "B", "Ы": "X", "Ь": "B", "Э": "3", "Ю": "X", "Я": "R", "а": "a", "б": "b", "в": "a", "г": "r", "д": "y", "е": "e", "ж": "m", "з": "e", "и": "n", "й": "n", "к": "n", "л": "n", "м": "m", "н": "n", "о": "o", "п": "n", "р": "p", "с": "c", "т": "o", "у": "y", "ф": "b", "х": "x", "ц": "n", "ч": "n", "ш": "w", "щ": "w", "ъ": "a", "ы": "m", "ь": "a", "э": "e", "ю": "m", "я": "r" };
          function ee(e2, t2, r5) {
            if (!K[t2]) throw new Error("Font metrics not found for font: " + t2 + ".");
            let n2 = e2.charCodeAt(0), o2 = K[t2][n2];
            if (!o2 && e2[0] in Q && (n2 = Q[e2[0]].charCodeAt(0), o2 = K[t2][n2]), o2 || "text" !== r5 || T(n2) && (o2 = K[t2][77]), o2) return { depth: o2[0], height: o2[1], italic: o2[2], skew: o2[3], width: o2[4] };
          }
          const te = {};
          const re = { math: {}, text: {} };
          var ne = re;
          function oe(e2, t2, r5, n2, o2, s2) {
            re[e2][o2] = { font: t2, group: r5, replace: n2 }, s2 && n2 && (re[e2][n2] = re[e2][o2]);
          }
          const se = "math", ie = "text", le = "main", ae = "ams", ce = "accent-token", he = "bin", me = "close", ue = "inner", pe = "mathord", de = "op-token", ge = "open", fe = "punct", be = "rel", ye = "spacing", xe = "textord";
          oe(se, le, be, "≡", "\\equiv", true), oe(se, le, be, "≺", "\\prec", true), oe(se, le, be, "≻", "\\succ", true), oe(se, le, be, "∼", "\\sim", true), oe(se, le, be, "⊥", "\\perp"), oe(se, le, be, "⪯", "\\preceq", true), oe(se, le, be, "⪰", "\\succeq", true), oe(se, le, be, "≃", "\\simeq", true), oe(se, le, be, "∣", "\\mid", true), oe(se, le, be, "≪", "\\ll", true), oe(se, le, be, "≫", "\\gg", true), oe(se, le, be, "≍", "\\asymp", true), oe(se, le, be, "∥", "\\parallel"), oe(se, le, be, "⋈", "\\bowtie", true), oe(se, le, be, "⌣", "\\smile", true), oe(se, le, be, "⊑", "\\sqsubseteq", true), oe(se, le, be, "⊒", "\\sqsupseteq", true), oe(se, le, be, "≐", "\\doteq", true), oe(se, le, be, "⌢", "\\frown", true), oe(se, le, be, "∋", "\\ni", true), oe(se, le, be, "∝", "\\propto", true), oe(se, le, be, "⊢", "\\vdash", true), oe(se, le, be, "⊣", "\\dashv", true), oe(se, le, be, "∋", "\\owns"), oe(se, le, fe, ".", "\\ldotp"), oe(se, le, fe, "⋅", "\\cdotp"), oe(se, le, fe, "⋅", "·"), oe(ie, le, xe, "⋅", "·"), oe(se, le, xe, "#", "\\#"), oe(ie, le, xe, "#", "\\#"), oe(se, le, xe, "&", "\\&"), oe(ie, le, xe, "&", "\\&"), oe(se, le, xe, "ℵ", "\\aleph", true), oe(se, le, xe, "∀", "\\forall", true), oe(se, le, xe, "ℏ", "\\hbar", true), oe(se, le, xe, "∃", "\\exists", true), oe(se, le, xe, "∇", "\\nabla", true), oe(se, le, xe, "♭", "\\flat", true), oe(se, le, xe, "ℓ", "\\ell", true), oe(se, le, xe, "♮", "\\natural", true), oe(se, le, xe, "♣", "\\clubsuit", true), oe(se, le, xe, "℘", "\\wp", true), oe(se, le, xe, "♯", "\\sharp", true), oe(se, le, xe, "♢", "\\diamondsuit", true), oe(se, le, xe, "ℜ", "\\Re", true), oe(se, le, xe, "♡", "\\heartsuit", true), oe(se, le, xe, "ℑ", "\\Im", true), oe(se, le, xe, "♠", "\\spadesuit", true), oe(se, le, xe, "§", "\\S", true), oe(ie, le, xe, "§", "\\S"), oe(se, le, xe, "¶", "\\P", true), oe(ie, le, xe, "¶", "\\P"), oe(se, le, xe, "†", "\\dag"), oe(ie, le, xe, "†", "\\dag"), oe(ie, le, xe, "†", "\\textdagger"), oe(se, le, xe, "‡", "\\ddag"), oe(ie, le, xe, "‡", "\\ddag"), oe(ie, le, xe, "‡", "\\textdaggerdbl"), oe(se, le, me, "⎱", "\\rmoustache", true), oe(se, le, ge, "⎰", "\\lmoustache", true), oe(se, le, me, "⟯", "\\rgroup", true), oe(se, le, ge, "⟮", "\\lgroup", true), oe(se, le, he, "∓", "\\mp", true), oe(se, le, he, "⊖", "\\ominus", true), oe(se, le, he, "⊎", "\\uplus", true), oe(se, le, he, "⊓", "\\sqcap", true), oe(se, le, he, "∗", "\\ast"), oe(se, le, he, "⊔", "\\sqcup", true), oe(se, le, he, "◯", "\\bigcirc", true), oe(se, le, he, "∙", "\\bullet", true), oe(se, le, he, "‡", "\\ddagger"), oe(se, le, he, "≀", "\\wr", true), oe(se, le, he, "⨿", "\\amalg"), oe(se, le, he, "&", "\\And"), oe(se, le, be, "⟵", "\\longleftarrow", true), oe(se, le, be, "⇐", "\\Leftarrow", true), oe(se, le, be, "⟸", "\\Longleftarrow", true), oe(se, le, be, "⟶", "\\longrightarrow", true), oe(se, le, be, "⇒", "\\Rightarrow", true), oe(se, le, be, "⟹", "\\Longrightarrow", true), oe(se, le, be, "↔", "\\leftrightarrow", true), oe(se, le, be, "⟷", "\\longleftrightarrow", true), oe(se, le, be, "⇔", "\\Leftrightarrow", true), oe(se, le, be, "⟺", "\\Longleftrightarrow", true), oe(se, le, be, "↦", "\\mapsto", true), oe(se, le, be, "⟼", "\\longmapsto", true), oe(se, le, be, "↗", "\\nearrow", true), oe(se, le, be, "↩", "\\hookleftarrow", true), oe(se, le, be, "↪", "\\hookrightarrow", true), oe(se, le, be, "↘", "\\searrow", true), oe(se, le, be, "↼", "\\leftharpoonup", true), oe(se, le, be, "⇀", "\\rightharpoonup", true), oe(se, le, be, "↙", "\\swarrow", true), oe(se, le, be, "↽", "\\leftharpoondown", true), oe(se, le, be, "⇁", "\\rightharpoondown", true), oe(se, le, be, "↖", "\\nwarrow", true), oe(se, le, be, "⇌", "\\rightleftharpoons", true), oe(se, ae, be, "≮", "\\nless", true), oe(se, ae, be, "", "\\@nleqslant"), oe(se, ae, be, "", "\\@nleqq"), oe(se, ae, be, "⪇", "\\lneq", true), oe(se, ae, be, "≨", "\\lneqq", true), oe(se, ae, be, "", "\\@lvertneqq"), oe(se, ae, be, "⋦", "\\lnsim", true), oe(se, ae, be, "⪉", "\\lnapprox", true), oe(se, ae, be, "⊀", "\\nprec", true), oe(se, ae, be, "⋠", "\\npreceq", true), oe(se, ae, be, "⋨", "\\precnsim", true), oe(se, ae, be, "⪹", "\\precnapprox", true), oe(se, ae, be, "≁", "\\nsim", true), oe(se, ae, be, "", "\\@nshortmid"), oe(se, ae, be, "∤", "\\nmid", true), oe(se, ae, be, "⊬", "\\nvdash", true), oe(se, ae, be, "⊭", "\\nvDash", true), oe(se, ae, be, "⋪", "\\ntriangleleft"), oe(se, ae, be, "⋬", "\\ntrianglelefteq", true), oe(se, ae, be, "⊊", "\\subsetneq", true), oe(se, ae, be, "", "\\@varsubsetneq"), oe(se, ae, be, "⫋", "\\subsetneqq", true), oe(se, ae, be, "", "\\@varsubsetneqq"), oe(se, ae, be, "≯", "\\ngtr", true), oe(se, ae, be, "", "\\@ngeqslant"), oe(se, ae, be, "", "\\@ngeqq"), oe(se, ae, be, "⪈", "\\gneq", true), oe(se, ae, be, "≩", "\\gneqq", true), oe(se, ae, be, "", "\\@gvertneqq"), oe(se, ae, be, "⋧", "\\gnsim", true), oe(se, ae, be, "⪊", "\\gnapprox", true), oe(se, ae, be, "⊁", "\\nsucc", true), oe(se, ae, be, "⋡", "\\nsucceq", true), oe(se, ae, be, "⋩", "\\succnsim", true), oe(se, ae, be, "⪺", "\\succnapprox", true), oe(se, ae, be, "≆", "\\ncong", true), oe(se, ae, be, "", "\\@nshortparallel"), oe(se, ae, be, "∦", "\\nparallel", true), oe(se, ae, be, "⊯", "\\nVDash", true), oe(se, ae, be, "⋫", "\\ntriangleright"), oe(se, ae, be, "⋭", "\\ntrianglerighteq", true), oe(se, ae, be, "", "\\@nsupseteqq"), oe(se, ae, be, "⊋", "\\supsetneq", true), oe(se, ae, be, "", "\\@varsupsetneq"), oe(se, ae, be, "⫌", "\\supsetneqq", true), oe(se, ae, be, "", "\\@varsupsetneqq"), oe(se, ae, be, "⊮", "\\nVdash", true), oe(se, ae, be, "⪵", "\\precneqq", true), oe(se, ae, be, "⪶", "\\succneqq", true), oe(se, ae, be, "", "\\@nsubseteqq"), oe(se, ae, he, "⊴", "\\unlhd"), oe(se, ae, he, "⊵", "\\unrhd"), oe(se, ae, be, "↚", "\\nleftarrow", true), oe(se, ae, be, "↛", "\\nrightarrow", true), oe(se, ae, be, "⇍", "\\nLeftarrow", true), oe(se, ae, be, "⇏", "\\nRightarrow", true), oe(se, ae, be, "↮", "\\nleftrightarrow", true), oe(se, ae, be, "⇎", "\\nLeftrightarrow", true), oe(se, ae, be, "△", "\\vartriangle"), oe(se, ae, xe, "ℏ", "\\hslash"), oe(se, ae, xe, "▽", "\\triangledown"), oe(se, ae, xe, "◊", "\\lozenge"), oe(se, ae, xe, "Ⓢ", "\\circledS"), oe(se, ae, xe, "®", "\\circledR"), oe(ie, ae, xe, "®", "\\circledR"), oe(se, ae, xe, "∡", "\\measuredangle", true), oe(se, ae, xe, "∄", "\\nexists"), oe(se, ae, xe, "℧", "\\mho"), oe(se, ae, xe, "Ⅎ", "\\Finv", true), oe(se, ae, xe, "⅁", "\\Game", true), oe(se, ae, xe, "‵", "\\backprime"), oe(se, ae, xe, "▲", "\\blacktriangle"), oe(se, ae, xe, "▼", "\\blacktriangledown"), oe(se, ae, xe, "■", "\\blacksquare"), oe(se, ae, xe, "⧫", "\\blacklozenge"), oe(se, ae, xe, "★", "\\bigstar"), oe(se, ae, xe, "∢", "\\sphericalangle", true), oe(se, ae, xe, "∁", "\\complement", true), oe(se, ae, xe, "ð", "\\eth", true), oe(ie, le, xe, "ð", "ð"), oe(se, ae, xe, "╱", "\\diagup"), oe(se, ae, xe, "╲", "\\diagdown"), oe(se, ae, xe, "□", "\\square"), oe(se, ae, xe, "□", "\\Box"), oe(se, ae, xe, "◊", "\\Diamond"), oe(se, ae, xe, "¥", "\\yen", true), oe(ie, ae, xe, "¥", "\\yen", true), oe(se, ae, xe, "✓", "\\checkmark", true), oe(ie, ae, xe, "✓", "\\checkmark"), oe(se, ae, xe, "ℶ", "\\beth", true), oe(se, ae, xe, "ℸ", "\\daleth", true), oe(se, ae, xe, "ℷ", "\\gimel", true), oe(se, ae, xe, "ϝ", "\\digamma", true), oe(se, ae, xe, "ϰ", "\\varkappa"), oe(se, ae, ge, "┌", "\\@ulcorner", true), oe(se, ae, me, "┐", "\\@urcorner", true), oe(se, ae, ge, "└", "\\@llcorner", true), oe(se, ae, me, "┘", "\\@lrcorner", true), oe(se, ae, be, "≦", "\\leqq", true), oe(se, ae, be, "⩽", "\\leqslant", true), oe(se, ae, be, "⪕", "\\eqslantless", true), oe(se, ae, be, "≲", "\\lesssim", true), oe(se, ae, be, "⪅", "\\lessapprox", true), oe(se, ae, be, "≊", "\\approxeq", true), oe(se, ae, he, "⋖", "\\lessdot"), oe(se, ae, be, "⋘", "\\lll", true), oe(se, ae, be, "≶", "\\lessgtr", true), oe(se, ae, be, "⋚", "\\lesseqgtr", true), oe(se, ae, be, "⪋", "\\lesseqqgtr", true), oe(se, ae, be, "≑", "\\doteqdot"), oe(se, ae, be, "≓", "\\risingdotseq", true), oe(se, ae, be, "≒", "\\fallingdotseq", true), oe(se, ae, be, "∽", "\\backsim", true), oe(se, ae, be, "⋍", "\\backsimeq", true), oe(se, ae, be, "⫅", "\\subseteqq", true), oe(se, ae, be, "⋐", "\\Subset", true), oe(se, ae, be, "⊏", "\\sqsubset", true), oe(se, ae, be, "≼", "\\preccurlyeq", true), oe(se, ae, be, "⋞", "\\curlyeqprec", true), oe(se, ae, be, "≾", "\\precsim", true), oe(se, ae, be, "⪷", "\\precapprox", true), oe(se, ae, be, "⊲", "\\vartriangleleft"), oe(se, ae, be, "⊴", "\\trianglelefteq"), oe(se, ae, be, "⊨", "\\vDash", true), oe(se, ae, be, "⊪", "\\Vvdash", true), oe(se, ae, be, "⌣", "\\smallsmile"), oe(se, ae, be, "⌢", "\\smallfrown"), oe(se, ae, be, "≏", "\\bumpeq", true), oe(se, ae, be, "≎", "\\Bumpeq", true), oe(se, ae, be, "≧", "\\geqq", true), oe(se, ae, be, "⩾", "\\geqslant", true), oe(se, ae, be, "⪖", "\\eqslantgtr", true), oe(se, ae, be, "≳", "\\gtrsim", true), oe(se, ae, be, "⪆", "\\gtrapprox", true), oe(se, ae, he, "⋗", "\\gtrdot"), oe(se, ae, be, "⋙", "\\ggg", true), oe(se, ae, be, "≷", "\\gtrless", true), oe(se, ae, be, "⋛", "\\gtreqless", true), oe(se, ae, be, "⪌", "\\gtreqqless", true), oe(se, ae, be, "≖", "\\eqcirc", true), oe(se, ae, be, "≗", "\\circeq", true), oe(se, ae, be, "≜", "\\triangleq", true), oe(se, ae, be, "∼", "\\thicksim"), oe(se, ae, be, "≈", "\\thickapprox"), oe(se, ae, be, "⫆", "\\supseteqq", true), oe(se, ae, be, "⋑", "\\Supset", true), oe(se, ae, be, "⊐", "\\sqsupset", true), oe(se, ae, be, "≽", "\\succcurlyeq", true), oe(se, ae, be, "⋟", "\\curlyeqsucc", true), oe(se, ae, be, "≿", "\\succsim", true), oe(se, ae, be, "⪸", "\\succapprox", true), oe(se, ae, be, "⊳", "\\vartriangleright"), oe(se, ae, be, "⊵", "\\trianglerighteq"), oe(se, ae, be, "⊩", "\\Vdash", true), oe(se, ae, be, "∣", "\\shortmid"), oe(se, ae, be, "∥", "\\shortparallel"), oe(se, ae, be, "≬", "\\between", true), oe(se, ae, be, "⋔", "\\pitchfork", true), oe(se, ae, be, "∝", "\\varpropto"), oe(se, ae, be, "◀", "\\blacktriangleleft"), oe(se, ae, be, "∴", "\\therefore", true), oe(se, ae, be, "∍", "\\backepsilon"), oe(se, ae, be, "▶", "\\blacktriangleright"), oe(se, ae, be, "∵", "\\because", true), oe(se, ae, be, "⋘", "\\llless"), oe(se, ae, be, "⋙", "\\gggtr"), oe(se, ae, he, "⊲", "\\lhd"), oe(se, ae, he, "⊳", "\\rhd"), oe(se, ae, be, "≂", "\\eqsim", true), oe(se, le, be, "⋈", "\\Join"), oe(se, ae, be, "≑", "\\Doteq", true), oe(se, ae, he, "∔", "\\dotplus", true), oe(se, ae, he, "∖", "\\smallsetminus"), oe(se, ae, he, "⋒", "\\Cap", true), oe(se, ae, he, "⋓", "\\Cup", true), oe(se, ae, he, "⩞", "\\doublebarwedge", true), oe(se, ae, he, "⊟", "\\boxminus", true), oe(se, ae, he, "⊞", "\\boxplus", true), oe(se, ae, he, "⋇", "\\divideontimes", true), oe(se, ae, he, "⋉", "\\ltimes", true), oe(se, ae, he, "⋊", "\\rtimes", true), oe(se, ae, he, "⋋", "\\leftthreetimes", true), oe(se, ae, he, "⋌", "\\rightthreetimes", true), oe(se, ae, he, "⋏", "\\curlywedge", true), oe(se, ae, he, "⋎", "\\curlyvee", true), oe(se, ae, he, "⊝", "\\circleddash", true), oe(se, ae, he, "⊛", "\\circledast", true), oe(se, ae, he, "⋅", "\\centerdot"), oe(se, ae, he, "⊺", "\\intercal", true), oe(se, ae, he, "⋒", "\\doublecap"), oe(se, ae, he, "⋓", "\\doublecup"), oe(se, ae, he, "⊠", "\\boxtimes", true), oe(se, ae, be, "⇢", "\\dashrightarrow", true), oe(se, ae, be, "⇠", "\\dashleftarrow", true), oe(se, ae, be, "⇇", "\\leftleftarrows", true), oe(se, ae, be, "⇆", "\\leftrightarrows", true), oe(se, ae, be, "⇚", "\\Lleftarrow", true), oe(se, ae, be, "↞", "\\twoheadleftarrow", true), oe(se, ae, be, "↢", "\\leftarrowtail", true), oe(se, ae, be, "↫", "\\looparrowleft", true), oe(se, ae, be, "⇋", "\\leftrightharpoons", true), oe(se, ae, be, "↶", "\\curvearrowleft", true), oe(se, ae, be, "↺", "\\circlearrowleft", true), oe(se, ae, be, "↰", "\\Lsh", true), oe(se, ae, be, "⇈", "\\upuparrows", true), oe(se, ae, be, "↿", "\\upharpoonleft", true), oe(se, ae, be, "⇃", "\\downharpoonleft", true), oe(se, le, be, "⊶", "\\origof", true), oe(se, le, be, "⊷", "\\imageof", true), oe(se, ae, be, "⊸", "\\multimap", true), oe(se, ae, be, "↭", "\\leftrightsquigarrow", true), oe(se, ae, be, "⇉", "\\rightrightarrows", true), oe(se, ae, be, "⇄", "\\rightleftarrows", true), oe(se, ae, be, "↠", "\\twoheadrightarrow", true), oe(se, ae, be, "↣", "\\rightarrowtail", true), oe(se, ae, be, "↬", "\\looparrowright", true), oe(se, ae, be, "↷", "\\curvearrowright", true), oe(se, ae, be, "↻", "\\circlearrowright", true), oe(se, ae, be, "↱", "\\Rsh", true), oe(se, ae, be, "⇊", "\\downdownarrows", true), oe(se, ae, be, "↾", "\\upharpoonright", true), oe(se, ae, be, "⇂", "\\downharpoonright", true), oe(se, ae, be, "⇝", "\\rightsquigarrow", true), oe(se, ae, be, "⇝", "\\leadsto"), oe(se, ae, be, "⇛", "\\Rrightarrow", true), oe(se, ae, be, "↾", "\\restriction"), oe(se, le, xe, "‘", "`"), oe(se, le, xe, "$", "\\$"), oe(ie, le, xe, "$", "\\$"), oe(ie, le, xe, "$", "\\textdollar"), oe(se, le, xe, "%", "\\%"), oe(ie, le, xe, "%", "\\%"), oe(se, le, xe, "_", "\\_"), oe(ie, le, xe, "_", "\\_"), oe(ie, le, xe, "_", "\\textunderscore"), oe(se, le, xe, "∠", "\\angle", true), oe(se, le, xe, "∞", "\\infty", true), oe(se, le, xe, "′", "\\prime"), oe(se, le, xe, "△", "\\triangle"), oe(se, le, xe, "Γ", "\\Gamma", true), oe(se, le, xe, "Δ", "\\Delta", true), oe(se, le, xe, "Θ", "\\Theta", true), oe(se, le, xe, "Λ", "\\Lambda", true), oe(se, le, xe, "Ξ", "\\Xi", true), oe(se, le, xe, "Π", "\\Pi", true), oe(se, le, xe, "Σ", "\\Sigma", true), oe(se, le, xe, "Υ", "\\Upsilon", true), oe(se, le, xe, "Φ", "\\Phi", true), oe(se, le, xe, "Ψ", "\\Psi", true), oe(se, le, xe, "Ω", "\\Omega", true), oe(se, le, xe, "A", "Α"), oe(se, le, xe, "B", "Β"), oe(se, le, xe, "E", "Ε"), oe(se, le, xe, "Z", "Ζ"), oe(se, le, xe, "H", "Η"), oe(se, le, xe, "I", "Ι"), oe(se, le, xe, "K", "Κ"), oe(se, le, xe, "M", "Μ"), oe(se, le, xe, "N", "Ν"), oe(se, le, xe, "O", "Ο"), oe(se, le, xe, "P", "Ρ"), oe(se, le, xe, "T", "Τ"), oe(se, le, xe, "X", "Χ"), oe(se, le, xe, "¬", "\\neg", true), oe(se, le, xe, "¬", "\\lnot"), oe(se, le, xe, "⊤", "\\top"), oe(se, le, xe, "⊥", "\\bot"), oe(se, le, xe, "∅", "\\emptyset"), oe(se, ae, xe, "∅", "\\varnothing"), oe(se, le, pe, "α", "\\alpha", true), oe(se, le, pe, "β", "\\beta", true), oe(se, le, pe, "γ", "\\gamma", true), oe(se, le, pe, "δ", "\\delta", true), oe(se, le, pe, "ϵ", "\\epsilon", true), oe(se, le, pe, "ζ", "\\zeta", true), oe(se, le, pe, "η", "\\eta", true), oe(se, le, pe, "θ", "\\theta", true), oe(se, le, pe, "ι", "\\iota", true), oe(se, le, pe, "κ", "\\kappa", true), oe(se, le, pe, "λ", "\\lambda", true), oe(se, le, pe, "μ", "\\mu", true), oe(se, le, pe, "ν", "\\nu", true), oe(se, le, pe, "ξ", "\\xi", true), oe(se, le, pe, "ο", "\\omicron", true), oe(se, le, pe, "π", "\\pi", true), oe(se, le, pe, "ρ", "\\rho", true), oe(se, le, pe, "σ", "\\sigma", true), oe(se, le, pe, "τ", "\\tau", true), oe(se, le, pe, "υ", "\\upsilon", true), oe(se, le, pe, "ϕ", "\\phi", true), oe(se, le, pe, "χ", "\\chi", true), oe(se, le, pe, "ψ", "\\psi", true), oe(se, le, pe, "ω", "\\omega", true), oe(se, le, pe, "ε", "\\varepsilon", true), oe(se, le, pe, "ϑ", "\\vartheta", true), oe(se, le, pe, "ϖ", "\\varpi", true), oe(se, le, pe, "ϱ", "\\varrho", true), oe(se, le, pe, "ς", "\\varsigma", true), oe(se, le, pe, "φ", "\\varphi", true), oe(se, le, he, "∗", "*", true), oe(se, le, he, "+", "+"), oe(se, le, he, "−", "-", true), oe(se, le, he, "⋅", "\\cdot", true), oe(se, le, he, "∘", "\\circ", true), oe(se, le, he, "÷", "\\div", true), oe(se, le, he, "±", "\\pm", true), oe(se, le, he, "×", "\\times", true), oe(se, le, he, "∩", "\\cap", true), oe(se, le, he, "∪", "\\cup", true), oe(se, le, he, "∖", "\\setminus", true), oe(se, le, he, "∧", "\\land"), oe(se, le, he, "∨", "\\lor"), oe(se, le, he, "∧", "\\wedge", true), oe(se, le, he, "∨", "\\vee", true), oe(se, le, xe, "√", "\\surd"), oe(se, le, ge, "⟨", "\\langle", true), oe(se, le, ge, "∣", "\\lvert"), oe(se, le, ge, "∥", "\\lVert"), oe(se, le, me, "?", "?"), oe(se, le, me, "!", "!"), oe(se, le, me, "⟩", "\\rangle", true), oe(se, le, me, "∣", "\\rvert"), oe(se, le, me, "∥", "\\rVert"), oe(se, le, be, "=", "="), oe(se, le, be, ":", ":"), oe(se, le, be, "≈", "\\approx", true), oe(se, le, be, "≅", "\\cong", true), oe(se, le, be, "≥", "\\ge"), oe(se, le, be, "≥", "\\geq", true), oe(se, le, be, "←", "\\gets"), oe(se, le, be, ">", "\\gt", true), oe(se, le, be, "∈", "\\in", true), oe(se, le, be, "", "\\@not"), oe(se, le, be, "⊂", "\\subset", true), oe(se, le, be, "⊃", "\\supset", true), oe(se, le, be, "⊆", "\\subseteq", true), oe(se, le, be, "⊇", "\\supseteq", true), oe(se, ae, be, "⊈", "\\nsubseteq", true), oe(se, ae, be, "⊉", "\\nsupseteq", true), oe(se, le, be, "⊨", "\\models"), oe(se, le, be, "←", "\\leftarrow", true), oe(se, le, be, "≤", "\\le"), oe(se, le, be, "≤", "\\leq", true), oe(se, le, be, "<", "\\lt", true), oe(se, le, be, "→", "\\rightarrow", true), oe(se, le, be, "→", "\\to"), oe(se, ae, be, "≱", "\\ngeq", true), oe(se, ae, be, "≰", "\\nleq", true), oe(se, le, ye, " ", "\\ "), oe(se, le, ye, " ", "\\space"), oe(se, le, ye, " ", "\\nobreakspace"), oe(ie, le, ye, " ", "\\ "), oe(ie, le, ye, " ", " "), oe(ie, le, ye, " ", "\\space"), oe(ie, le, ye, " ", "\\nobreakspace"), oe(se, le, ye, "", "\\nobreak"), oe(se, le, ye, "", "\\allowbreak"), oe(se, le, fe, ",", ","), oe(se, le, fe, ";", ";"), oe(se, ae, he, "⊼", "\\barwedge", true), oe(se, ae, he, "⊻", "\\veebar", true), oe(se, le, he, "⊙", "\\odot", true), oe(se, le, he, "⊕", "\\oplus", true), oe(se, le, he, "⊗", "\\otimes", true), oe(se, le, xe, "∂", "\\partial", true), oe(se, le, he, "⊘", "\\oslash", true), oe(se, ae, he, "⊚", "\\circledcirc", true), oe(se, ae, he, "⊡", "\\boxdot", true), oe(se, le, he, "△", "\\bigtriangleup"), oe(se, le, he, "▽", "\\bigtriangledown"), oe(se, le, he, "†", "\\dagger"), oe(se, le, he, "⋄", "\\diamond"), oe(se, le, he, "⋆", "\\star"), oe(se, le, he, "◃", "\\triangleleft"), oe(se, le, he, "▹", "\\triangleright"), oe(se, le, ge, "{", "\\{"), oe(ie, le, xe, "{", "\\{"), oe(ie, le, xe, "{", "\\textbraceleft"), oe(se, le, me, "}", "\\}"), oe(ie, le, xe, "}", "\\}"), oe(ie, le, xe, "}", "\\textbraceright"), oe(se, le, ge, "{", "\\lbrace"), oe(se, le, me, "}", "\\rbrace"), oe(se, le, ge, "[", "\\lbrack", true), oe(ie, le, xe, "[", "\\lbrack", true), oe(se, le, me, "]", "\\rbrack", true), oe(ie, le, xe, "]", "\\rbrack", true), oe(se, le, ge, "(", "\\lparen", true), oe(se, le, me, ")", "\\rparen", true), oe(ie, le, xe, "<", "\\textless", true), oe(ie, le, xe, ">", "\\textgreater", true), oe(se, le, ge, "⌊", "\\lfloor", true), oe(se, le, me, "⌋", "\\rfloor", true), oe(se, le, ge, "⌈", "\\lceil", true), oe(se, le, me, "⌉", "\\rceil", true), oe(se, le, xe, "\\", "\\backslash"), oe(se, le, xe, "∣", "|"), oe(se, le, xe, "∣", "\\vert"), oe(ie, le, xe, "|", "\\textbar", true), oe(se, le, xe, "∥", "\\|"), oe(se, le, xe, "∥", "\\Vert"), oe(ie, le, xe, "∥", "\\textbardbl"), oe(ie, le, xe, "~", "\\textasciitilde"), oe(ie, le, xe, "\\", "\\textbackslash"), oe(ie, le, xe, "^", "\\textasciicircum"), oe(se, le, be, "↑", "\\uparrow", true), oe(se, le, be, "⇑", "\\Uparrow", true), oe(se, le, be, "↓", "\\downarrow", true), oe(se, le, be, "⇓", "\\Downarrow", true), oe(se, le, be, "↕", "\\updownarrow", true), oe(se, le, be, "⇕", "\\Updownarrow", true), oe(se, le, de, "∐", "\\coprod"), oe(se, le, de, "⋁", "\\bigvee"), oe(se, le, de, "⋀", "\\bigwedge"), oe(se, le, de, "⨄", "\\biguplus"), oe(se, le, de, "⋂", "\\bigcap"), oe(se, le, de, "⋃", "\\bigcup"), oe(se, le, de, "∫", "\\int"), oe(se, le, de, "∫", "\\intop"), oe(se, le, de, "∬", "\\iint"), oe(se, le, de, "∭", "\\iiint"), oe(se, le, de, "∏", "\\prod"), oe(se, le, de, "∑", "\\sum"), oe(se, le, de, "⨂", "\\bigotimes"), oe(se, le, de, "⨁", "\\bigoplus"), oe(se, le, de, "⨀", "\\bigodot"), oe(se, le, de, "∮", "\\oint"), oe(se, le, de, "∯", "\\oiint"), oe(se, le, de, "∰", "\\oiiint"), oe(se, le, de, "⨆", "\\bigsqcup"), oe(se, le, de, "∫", "\\smallint"), oe(ie, le, ue, "…", "\\textellipsis"), oe(se, le, ue, "…", "\\mathellipsis"), oe(ie, le, ue, "…", "\\ldots", true), oe(se, le, ue, "…", "\\ldots", true), oe(se, le, ue, "⋯", "\\@cdots", true), oe(se, le, ue, "⋱", "\\ddots", true), oe(se, le, xe, "⋮", "\\varvdots"), oe(ie, le, xe, "⋮", "\\varvdots"), oe(se, le, ce, "ˊ", "\\acute"), oe(se, le, ce, "ˋ", "\\grave"), oe(se, le, ce, "¨", "\\ddot"), oe(se, le, ce, "~", "\\tilde"), oe(se, le, ce, "ˉ", "\\bar"), oe(se, le, ce, "˘", "\\breve"), oe(se, le, ce, "ˇ", "\\check"), oe(se, le, ce, "^", "\\hat"), oe(se, le, ce, "⃗", "\\vec"), oe(se, le, ce, "˙", "\\dot"), oe(se, le, ce, "˚", "\\mathring"), oe(se, le, pe, "", "\\@imath"), oe(se, le, pe, "", "\\@jmath"), oe(se, le, xe, "ı", "ı"), oe(se, le, xe, "ȷ", "ȷ"), oe(ie, le, xe, "ı", "\\i", true), oe(ie, le, xe, "ȷ", "\\j", true), oe(ie, le, xe, "ß", "\\ss", true), oe(ie, le, xe, "æ", "\\ae", true), oe(ie, le, xe, "œ", "\\oe", true), oe(ie, le, xe, "ø", "\\o", true), oe(ie, le, xe, "Æ", "\\AE", true), oe(ie, le, xe, "Œ", "\\OE", true), oe(ie, le, xe, "Ø", "\\O", true), oe(ie, le, ce, "ˊ", "\\'"), oe(ie, le, ce, "ˋ", "\\`"), oe(ie, le, ce, "ˆ", "\\^"), oe(ie, le, ce, "˜", "\\~"), oe(ie, le, ce, "ˉ", "\\="), oe(ie, le, ce, "˘", "\\u"), oe(ie, le, ce, "˙", "\\."), oe(ie, le, ce, "¸", "\\c"), oe(ie, le, ce, "˚", "\\r"), oe(ie, le, ce, "ˇ", "\\v"), oe(ie, le, ce, "¨", '\\"'), oe(ie, le, ce, "˝", "\\H"), oe(ie, le, ce, "◯", "\\textcircled");
          const we = { "--": true, "---": true, "``": true, "''": true };
          oe(ie, le, xe, "–", "--", true), oe(ie, le, xe, "–", "\\textendash"), oe(ie, le, xe, "—", "---", true), oe(ie, le, xe, "—", "\\textemdash"), oe(ie, le, xe, "‘", "`", true), oe(ie, le, xe, "‘", "\\textquoteleft"), oe(ie, le, xe, "’", "'", true), oe(ie, le, xe, "’", "\\textquoteright"), oe(ie, le, xe, "“", "``", true), oe(ie, le, xe, "“", "\\textquotedblleft"), oe(ie, le, xe, "”", "''", true), oe(ie, le, xe, "”", "\\textquotedblright"), oe(se, le, xe, "°", "\\degree", true), oe(ie, le, xe, "°", "\\degree"), oe(ie, le, xe, "°", "\\textdegree", true), oe(se, le, xe, "£", "\\pounds"), oe(se, le, xe, "£", "\\mathsterling", true), oe(ie, le, xe, "£", "\\pounds"), oe(ie, le, xe, "£", "\\textsterling", true), oe(se, ae, xe, "✠", "\\maltese"), oe(ie, ae, xe, "✠", "\\maltese");
          const ve = '0123456789/@."';
          for (let e2 = 0; e2 < 14; e2++) {
            const t2 = ve.charAt(e2);
            oe(se, le, xe, t2, t2);
          }
          const ke = '0123456789!@*()-=+";:?/.,';
          for (let e2 = 0; e2 < 25; e2++) {
            const t2 = ke.charAt(e2);
            oe(ie, le, xe, t2, t2);
          }
          const ze = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
          for (let e2 = 0; e2 < 52; e2++) {
            const t2 = ze.charAt(e2);
            oe(se, le, pe, t2, t2), oe(ie, le, xe, t2, t2);
          }
          let Se;
          oe(se, ae, xe, "C", "ℂ"), oe(ie, ae, xe, "C", "ℂ"), oe(se, ae, xe, "H", "ℍ"), oe(ie, ae, xe, "H", "ℍ"), oe(se, ae, xe, "N", "ℕ"), oe(ie, ae, xe, "N", "ℕ"), oe(se, ae, xe, "P", "ℙ"), oe(ie, ae, xe, "P", "ℙ"), oe(se, ae, xe, "Q", "ℚ"), oe(ie, ae, xe, "Q", "ℚ"), oe(se, ae, xe, "R", "ℝ"), oe(ie, ae, xe, "R", "ℝ"), oe(se, ae, xe, "Z", "ℤ"), oe(ie, ae, xe, "Z", "ℤ"), oe(se, le, pe, "h", "ℎ"), oe(ie, le, pe, "h", "ℎ");
          for (let e2 = 0; e2 < 52; e2++) {
            const t2 = ze.charAt(e2);
            Se = String.fromCharCode(55349, 56320 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56372 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56424 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56580 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56684 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56736 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56788 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56840 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56944 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), e2 < 26 && (Se = String.fromCharCode(55349, 56632 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 56476 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se));
          }
          Se = String.fromCharCode(55349, 56668), oe(se, le, pe, "k", Se), oe(ie, le, xe, "k", Se);
          for (let e2 = 0; e2 < 10; e2++) {
            const t2 = e2.toString();
            Se = String.fromCharCode(55349, 57294 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 57314 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 57324 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se), Se = String.fromCharCode(55349, 57334 + e2), oe(se, le, pe, t2, Se), oe(ie, le, xe, t2, Se);
          }
          const Me = "ÐÞþ";
          for (let e2 = 0; e2 < 3; e2++) {
            const t2 = Me.charAt(e2);
            oe(se, le, pe, t2, t2), oe(ie, le, xe, t2, t2);
          }
          const Ae = { mathClass: "mathbf", textClass: "textbf", font: "Main-Bold" }, Te = { mathClass: "mathnormal", textClass: "textit", font: "Math-Italic" }, Be = { mathClass: "boldsymbol", textClass: "boldsymbol", font: "Main-BoldItalic" }, Ce = { mathClass: "", textClass: "", font: "" }, qe = { mathClass: "mathfrak", textClass: "textfrak", font: "Fraktur-Regular" }, Ie = { mathClass: "mathbb", textClass: "textbb", font: "AMS-Regular" }, Re = { mathClass: "mathboldfrak", textClass: "textboldfrak", font: "Fraktur-Regular" }, Ee = { mathClass: "mathsf", textClass: "textsf", font: "SansSerif-Regular" }, He = { mathClass: "mathboldsf", textClass: "textboldsf", font: "SansSerif-Bold" }, Ne = { mathClass: "mathitsf", textClass: "textitsf", font: "SansSerif-Italic" }, Oe = { mathClass: "mathtt", textClass: "texttt", font: "Typewriter-Regular" }, De = [Ae, Ae, Te, Te, Be, Be, { mathClass: "mathscr", textClass: "textscr", font: "Script-Regular" }, Ce, Ce, Ce, qe, qe, Ie, Ie, Re, Re, Ee, Ee, He, He, Ne, Ne, Ce, Ce, Oe, Oe], Le = [Ae, Ce, Ee, He, Oe], Pe = function(e2, t2, r5) {
            if (ne[r5][e2]) {
              const t3 = ne[r5][e2].replace;
              t3 && (e2 = t3);
            }
            return { value: e2, metrics: ee(e2, t2, r5) };
          }, Fe = function(e2, t2, r5, n2, o2) {
            const s2 = Pe(e2, t2, r5), i2 = s2.metrics;
            let l2;
            if (e2 = s2.value, i2) {
              let t3 = i2.italic;
              ("text" === r5 || n2 && "mathit" === n2.font) && (t3 = 0), l2 = new W(e2, i2.height, i2.depth, t3, i2.skew, i2.width, o2);
            } else "undefined" != typeof console && console.warn("No character metrics for '" + e2 + "' in style '" + t2 + "' and mode '" + r5 + "'"), l2 = new W(e2, 0, 0, 0, 0, 0, o2);
            if (n2) {
              l2.maxFontSize = n2.sizeMultiplier, n2.style.isTight() && l2.classes.push("mtight");
              const e3 = n2.getColor();
              e3 && (l2.style.color = e3);
            }
            return l2;
          }, Ve = function(e2, t2, r5, n2) {
            return void 0 === n2 && (n2 = []), "boldsymbol" === r5.font && Pe(e2, "Main-Bold", t2).metrics ? Fe(e2, "Main-Bold", t2, r5, n2.concat(["mathbf"])) : "\\" === e2 || "main" === ne[t2][e2].font ? Fe(e2, "Main-Regular", t2, r5, n2) : Fe(e2, "AMS-Regular", t2, r5, n2.concat(["amsrm"]));
          }, Ge = function(e2, t2, r5) {
            const o2 = e2.mode, s2 = e2.text, i2 = ["mord"], { font: l2, fontFamily: a2, fontWeight: c2, fontShape: h3 } = t2, m2 = "math" === o2 || "text" === o2 && !!l2, u2 = m2 ? l2 : a2;
            let p2 = "", d2 = "";
            if (55349 === s2.charCodeAt(0)) {
              const e3 = ((e4) => {
                const t3 = 1024 * (e4.charCodeAt(0) - 55296) + (e4.charCodeAt(1) - 56320) + 65536;
                if (119808 <= t3 && t3 < 120484) {
                  const e5 = Math.floor((t3 - 119808) / 26);
                  return De[e5];
                }
                if (120782 <= t3 && t3 <= 120831) {
                  const e5 = Math.floor((t3 - 120782) / 10);
                  return Le[e5];
                }
                if (120485 === t3 || 120486 === t3) return De[0];
                if (120486 < t3 && t3 < 120782) return Ce;
                throw new n("Unsupported character: " + e4);
              })(s2);
              p2 = e3.font, d2 = e3[o2 + "Class"];
            }
            if (p2) return Fe(s2, p2, o2, t2, i2.concat(d2));
            if (u2) {
              let e3, n2;
              if ("boldsymbol" === u2) {
                const t3 = function(e4, t4, r6) {
                  return "textord" !== r6 && Pe(e4, "Math-BoldItalic", t4).metrics ? { fontName: "Math-BoldItalic", fontClass: "boldsymbol" } : { fontName: "Main-Bold", fontClass: "mathbf" };
                }(s2, o2, r5);
                e3 = t3.fontName, n2 = [t3.fontClass];
              } else m2 ? (e3 = et[l2].fontName, n2 = [l2]) : (e3 = Qe(a2, c2, h3), n2 = [a2, c2, h3]);
              if (Pe(s2, e3, o2).metrics) return Fe(s2, e3, o2, t2, i2.concat(n2));
              if (we.hasOwnProperty(s2) && "Typewriter" === e3.slice(0, 10)) {
                const r6 = [];
                for (let l3 = 0; l3 < s2.length; l3++) r6.push(Fe(s2[l3], e3, o2, t2, i2.concat(n2)));
                return $e(r6);
              }
            }
            if ("mathord" === r5) return Fe(s2, "Math-Italic", o2, t2, i2.concat(["mathnormal"]));
            if ("textord" === r5) {
              const e3 = ne[o2][s2] && ne[o2][s2].font;
              if ("ams" === e3) {
                const e4 = Qe("amsrm", c2, h3);
                return Fe(s2, e4, o2, t2, i2.concat("amsrm", c2, h3));
              }
              if ("main" !== e3 && e3) {
                const r6 = Qe(e3, c2, h3);
                return Fe(s2, r6, o2, t2, i2.concat(r6, c2, h3));
              }
              {
                const e4 = Qe("textrm", c2, h3);
                return Fe(s2, e4, o2, t2, i2.concat(c2, h3));
              }
            }
            throw new Error("unexpected type: " + r5 + " in makeOrd");
          }, Ue = (e2, t2) => {
            if (D(e2.classes) !== D(t2.classes) || e2.skew !== t2.skew || e2.maxFontSize !== t2.maxFontSize || 0 !== e2.italic && e2.hasClass("mathnormal")) return false;
            if (1 === e2.classes.length) {
              const t3 = e2.classes[0];
              if ("mbin" === t3 || "mord" === t3) return false;
            }
            for (const r5 of Object.keys(e2.style)) if (e2.style[r5] !== t2.style[r5]) return false;
            for (const r5 of Object.keys(t2.style)) if (e2.style[r5] !== t2.style[r5]) return false;
            return true;
          }, Xe = (e2) => {
            for (let t2 = 0; t2 < e2.length - 1; t2++) {
              const r5 = e2[t2], n2 = e2[t2 + 1];
              r5 instanceof W && n2 instanceof W && Ue(r5, n2) && (r5.text += n2.text, r5.height = Math.max(r5.height, n2.height), r5.depth = Math.max(r5.depth, n2.depth), r5.italic = n2.italic, e2.splice(t2 + 1, 1), t2--);
            }
            return e2;
          }, Ye = function(e2) {
            let t2 = 0, r5 = 0, n2 = 0;
            for (let o2 = 0; o2 < e2.children.length; o2++) {
              const s2 = e2.children[o2];
              s2.height > t2 && (t2 = s2.height), s2.depth > r5 && (r5 = s2.depth), s2.maxFontSize > n2 && (n2 = s2.maxFontSize);
            }
            e2.height = t2, e2.depth = r5, e2.maxFontSize = n2;
          }, je = function(e2, t2, r5, n2) {
            const o2 = new U(e2, t2, r5, n2);
            return Ye(o2), o2;
          }, We = (e2, t2, r5, n2) => new U(e2, t2, r5, n2), _e = function(e2, t2, r5) {
            const n2 = je([e2], [], t2);
            return n2.height = Math.max(r5 || t2.fontMetrics().defaultRuleThickness, t2.minRuleThickness), n2.style.borderBottomWidth = O(n2.height), n2.maxFontSize = 1, n2;
          }, $e = function(e2) {
            const t2 = new I(e2);
            return Ye(t2), t2;
          }, Ze = function(e2, t2) {
            return e2 instanceof I ? je([], [e2], t2) : e2;
          }, Ke = function(e2, t2) {
            const { children: r5, depth: n2 } = function(e3) {
              if ("individualShift" === e3.positionType) {
                const t4 = e3.children, r6 = [t4[0]], n3 = -t4[0].shift - t4[0].elem.depth;
                let o3 = n3;
                for (let e4 = 1; e4 < t4.length; e4++) {
                  const n4 = -t4[e4].shift - o3 - t4[e4].elem.depth, s3 = n4 - (t4[e4 - 1].elem.height + t4[e4 - 1].elem.depth);
                  o3 += n4, r6.push({ type: "kern", size: s3 }), r6.push(t4[e4]);
                }
                return { children: r6, depth: n3 };
              }
              let t3;
              if ("top" === e3.positionType) {
                let r6 = e3.positionData;
                for (let t4 = 0; t4 < e3.children.length; t4++) {
                  const n3 = e3.children[t4];
                  r6 -= "kern" === n3.type ? n3.size : n3.elem.height + n3.elem.depth;
                }
                t3 = r6;
              } else if ("bottom" === e3.positionType) t3 = -e3.positionData;
              else {
                const r6 = e3.children[0];
                if ("elem" !== r6.type) throw new Error('First child must have type "elem".');
                if ("shift" === e3.positionType) t3 = -r6.elem.depth - e3.positionData;
                else {
                  if ("firstBaseline" !== e3.positionType) throw new Error("Invalid positionType " + e3.positionType + ".");
                  t3 = -r6.elem.depth;
                }
              }
              return { children: e3.children, depth: t3 };
            }(e2);
            let o2 = 0;
            for (let e3 = 0; e3 < r5.length; e3++) {
              const t3 = r5[e3];
              if ("elem" === t3.type) {
                const e4 = t3.elem;
                o2 = Math.max(o2, e4.maxFontSize, e4.height);
              }
            }
            o2 += 2;
            const s2 = je(["pstrut"], []);
            s2.style.height = O(o2);
            const i2 = [];
            let l2 = n2, a2 = n2, c2 = n2;
            for (let e3 = 0; e3 < r5.length; e3++) {
              const t3 = r5[e3];
              if ("kern" === t3.type) c2 += t3.size;
              else {
                const e4 = t3.elem, r6 = t3.wrapperClasses || [], n3 = t3.wrapperStyle || {}, l3 = je(r6, [s2, e4], void 0, n3);
                l3.style.top = O(-o2 - c2 - e4.depth), t3.marginLeft && (l3.style.marginLeft = t3.marginLeft), t3.marginRight && (l3.style.marginRight = t3.marginRight), i2.push(l3), c2 += e4.height + e4.depth;
              }
              l2 = Math.min(l2, c2), a2 = Math.max(a2, c2);
            }
            const h3 = je(["vlist"], i2);
            let m2;
            if (h3.style.height = O(a2), l2 < 0) {
              const e3 = je([], []), t3 = je(["vlist"], [e3]);
              t3.style.height = O(-l2);
              const r6 = je(["vlist-s"], [new W("​")]);
              m2 = [je(["vlist-r"], [h3, r6]), je(["vlist-r"], [t3])];
            } else m2 = [je(["vlist-r"], [h3])];
            const u2 = je(["vlist-t"], m2);
            return 2 === m2.length && u2.classes.push("vlist-t2"), u2.height = a2, u2.depth = -l2, u2;
          }, Je = (e2, t2) => {
            const r5 = je(["mspace"], [], t2), n2 = N(e2, t2);
            return r5.style.marginRight = O(n2), r5;
          }, Qe = (e2, t2, r5) => {
            let n2, o2;
            switch (e2) {
              case "amsrm":
                n2 = "AMS";
                break;
              case "textrm":
                n2 = "Main";
                break;
              case "textsf":
                n2 = "SansSerif";
                break;
              case "texttt":
                n2 = "Typewriter";
                break;
              default:
                n2 = e2;
            }
            return o2 = "textbf" === t2 && "textit" === r5 ? "BoldItalic" : "textbf" === t2 ? "Bold" : "textit" === r5 ? "Italic" : "Regular", n2 + "-" + o2;
          }, et = { mathbf: { variant: "bold", fontName: "Main-Bold" }, mathrm: { variant: "normal", fontName: "Main-Regular" }, textit: { variant: "italic", fontName: "Main-Italic" }, mathit: { variant: "italic", fontName: "Main-Italic" }, mathnormal: { variant: "italic", fontName: "Math-Italic" }, mathsfit: { variant: "sans-serif-italic", fontName: "SansSerif-Italic" }, mathbb: { variant: "double-struck", fontName: "AMS-Regular" }, mathcal: { variant: "script", fontName: "Caligraphic-Regular" }, mathfrak: { variant: "fraktur", fontName: "Fraktur-Regular" }, mathscr: { variant: "script", fontName: "Script-Regular" }, mathsf: { variant: "sans-serif", fontName: "SansSerif-Regular" }, mathtt: { variant: "monospace", fontName: "Typewriter-Regular" } }, tt = { vec: ["vec", 0.471, 0.714], oiintSize1: ["oiintSize1", 0.957, 0.499], oiintSize2: ["oiintSize2", 1.472, 0.659], oiiintSize1: ["oiiintSize1", 1.304, 0.499], oiiintSize2: ["oiiintSize2", 1.98, 0.659] }, rt = function(e2, t2) {
            const [r5, n2, o2] = tt[e2], s2 = new $(r5), i2 = new _([s2], { width: O(n2), height: O(o2), style: "width:" + O(n2), viewBox: "0 0 " + 1e3 * n2 + " " + 1e3 * o2, preserveAspectRatio: "xMinYMin" }), l2 = We(["overlay"], [i2], t2);
            return l2.height = o2, l2.style.height = O(o2), l2.style.width = O(n2), l2;
          }, nt = { number: 3, unit: "mu" }, ot = { number: 4, unit: "mu" }, st = { number: 5, unit: "mu" }, it = { mord: { mop: nt, mbin: ot, mrel: st, minner: nt }, mop: { mord: nt, mop: nt, mrel: st, minner: nt }, mbin: { mord: ot, mop: ot, mopen: ot, minner: ot }, mrel: { mord: st, mop: st, mopen: st, minner: st }, mopen: {}, mclose: { mop: nt, mbin: ot, mrel: st, minner: nt }, mpunct: { mord: nt, mop: nt, mrel: st, mopen: nt, mclose: nt, mpunct: nt, minner: nt }, minner: { mord: nt, mop: nt, mbin: ot, mrel: st, mopen: nt, mpunct: nt, minner: nt } }, lt = { mord: { mop: nt }, mop: { mord: nt, mop: nt }, mbin: {}, mrel: {}, mopen: {}, mclose: { mop: nt }, mpunct: {}, minner: { mop: nt } }, at = {}, ct = {}, ht = {};
          function mt(e2) {
            let { type: t2, names: r5, props: n2, handler: o2, htmlBuilder: s2, mathmlBuilder: i2 } = e2;
            const l2 = { type: t2, numArgs: n2.numArgs, argTypes: n2.argTypes, allowedInArgument: !!n2.allowedInArgument, allowedInText: !!n2.allowedInText, allowedInMath: void 0 === n2.allowedInMath || n2.allowedInMath, numOptionalArgs: n2.numOptionalArgs || 0, infix: !!n2.infix, primitive: !!n2.primitive, handler: o2 };
            for (let e3 = 0; e3 < r5.length; ++e3) at[r5[e3]] = l2;
            t2 && (s2 && (ct[t2] = s2), i2 && (ht[t2] = i2));
          }
          function ut(e2) {
            let { type: t2, htmlBuilder: r5, mathmlBuilder: n2 } = e2;
            mt({ type: t2, names: [], props: { numArgs: 0 }, handler() {
              throw new Error("Should never be called.");
            }, htmlBuilder: r5, mathmlBuilder: n2 });
          }
          const pt = function(e2) {
            return "ordgroup" === e2.type && 1 === e2.body.length ? e2.body[0] : e2;
          }, dt = function(e2) {
            return "ordgroup" === e2.type ? e2.body : [e2];
          }, gt = /* @__PURE__ */ new Set(["leftmost", "mbin", "mopen", "mrel", "mop", "mpunct"]), ft = /* @__PURE__ */ new Set(["rightmost", "mrel", "mclose", "mpunct"]), bt = { display: S3.DISPLAY, text: S3.TEXT, script: S3.SCRIPT, scriptscript: S3.SCRIPTSCRIPT }, yt = { mord: "mord", mop: "mop", mbin: "mbin", mrel: "mrel", mopen: "mopen", mclose: "mclose", mpunct: "mpunct", minner: "minner" }, xt = function(e2, t2, r5, n2) {
            void 0 === n2 && (n2 = [null, null]);
            const o2 = [];
            for (let r6 = 0; r6 < e2.length; r6++) {
              const n3 = Mt(e2[r6], t2);
              if (n3 instanceof I) {
                const e3 = n3.children;
                o2.push(...e3);
              } else o2.push(n3);
            }
            if (Xe(o2), !r5) return o2;
            let s2 = t2;
            if (1 === e2.length) {
              const r6 = e2[0];
              "sizing" === r6.type ? s2 = t2.havingSize(r6.size) : "styling" === r6.type && (s2 = t2.havingStyle(bt[r6.style]));
            }
            const i2 = je([n2[0] || "leftmost"], [], t2), l2 = je([n2[1] || "rightmost"], [], t2), a2 = "root" === r5;
            return wt(o2, (e3, t3) => {
              const r6 = t3.classes[0], n3 = e3.classes[0];
              "mbin" === r6 && ft.has(n3) ? t3.classes[0] = "mord" : "mbin" === n3 && gt.has(r6) && (e3.classes[0] = "mord");
            }, { node: i2 }, l2, a2), wt(o2, (e3, t3) => {
              var r6, n3;
              const o3 = zt(t3), i3 = zt(e3), l3 = o3 && i3 ? e3.hasClass("mtight") ? null == (r6 = lt[o3]) ? void 0 : r6[i3] : null == (n3 = it[o3]) ? void 0 : n3[i3] : null;
              if (l3) return Je(l3, s2);
            }, { node: i2 }, l2, a2), o2;
          }, wt = function(e2, t2, r5, n2, o2) {
            n2 && e2.push(n2);
            let s2 = 0;
            for (; s2 < e2.length; s2++) {
              const n3 = e2[s2], i2 = vt(n3);
              if (i2) {
                wt(i2.children, t2, r5, null, o2);
                continue;
              }
              const l2 = !n3.hasClass("mspace");
              if (l2) {
                const o3 = t2(n3, r5.node);
                o3 && (r5.insertAfter ? r5.insertAfter(o3) : (e2.unshift(o3), s2++));
              }
              l2 ? r5.node = n3 : o2 && n3.hasClass("newline") && (r5.node = je(["leftmost"])), r5.insertAfter = /* @__PURE__ */ ((t3) => (r6) => {
                e2.splice(t3 + 1, 0, r6), s2++;
              })(s2);
            }
            n2 && e2.pop();
          }, vt = function(e2) {
            return e2 instanceof I || e2 instanceof X || e2 instanceof U && e2.hasClass("enclosing") ? e2 : null;
          }, kt = function(e2, t2) {
            const r5 = vt(e2);
            if (r5) {
              const e3 = r5.children;
              if (e3.length) {
                if ("right" === t2) return kt(e3[e3.length - 1], "right");
                if ("left" === t2) return kt(e3[0], "left");
              }
            }
            return e2;
          }, zt = function(e2, t2) {
            if (!e2) return null;
            t2 && (e2 = kt(e2, t2));
            const r5 = e2.classes[0];
            return yt[r5] || null;
          }, St = function(e2, t2) {
            const r5 = ["nulldelimiter"].concat(e2.baseSizingClasses());
            return je(t2.concat(r5));
          }, Mt = function(e2, t2, r5) {
            if (!e2) return je();
            if (ct[e2.type]) {
              let n2 = ct[e2.type](e2, t2);
              if (r5 && t2.size !== r5.size) {
                n2 = je(t2.sizingClasses(r5), [n2], t2);
                const e3 = t2.sizeMultiplier / r5.sizeMultiplier;
                n2.height *= e3, n2.depth *= e3;
              }
              return n2;
            }
            throw new n("Got group of unknown type: '" + e2.type + "'");
          };
          function At(e2, t2) {
            const r5 = je(["base"], e2, t2), n2 = je(["strut"]);
            return n2.style.height = O(r5.height + r5.depth), r5.depth && (n2.style.verticalAlign = O(-r5.depth)), r5.children.unshift(n2), r5;
          }
          function Tt(e2, t2) {
            let r5 = null;
            1 === e2.length && "tag" === e2[0].type && (r5 = e2[0].tag, e2 = e2[0].body);
            const n2 = xt(e2, t2, "root");
            let o2;
            2 === n2.length && n2[1].hasClass("tag") && (o2 = n2.pop());
            const s2 = [];
            let i2, l2 = [];
            for (let e3 = 0; e3 < n2.length; e3++) if (l2.push(n2[e3]), n2[e3].hasClass("mbin") || n2[e3].hasClass("mrel") || n2[e3].hasClass("allowbreak")) {
              let r6 = false;
              for (; e3 < n2.length - 1 && n2[e3 + 1].hasClass("mspace") && !n2[e3 + 1].hasClass("newline"); ) e3++, l2.push(n2[e3]), n2[e3].hasClass("nobreak") && (r6 = true);
              r6 || (s2.push(At(l2, t2)), l2 = []);
            } else n2[e3].hasClass("newline") && (l2.pop(), l2.length > 0 && (s2.push(At(l2, t2)), l2 = []), s2.push(n2[e3]));
            l2.length > 0 && s2.push(At(l2, t2)), r5 ? (i2 = At(xt(r5, t2, true), t2), i2.classes = ["tag"], s2.push(i2)) : o2 && s2.push(o2);
            const a2 = je(["katex-html"], s2);
            if (a2.setAttribute("aria-hidden", "true"), i2) {
              const e3 = i2.children[0];
              e3.style.height = O(a2.height + a2.depth), a2.depth && (e3.style.verticalAlign = O(-a2.depth));
            }
            return a2;
          }
          function Bt(e2) {
            return new I(e2);
          }
          class Ct {
            constructor(e2, t2, r5) {
              this.type = void 0, this.attributes = void 0, this.children = void 0, this.classes = void 0, this.type = e2, this.attributes = {}, this.children = t2 || [], this.classes = r5 || [];
            }
            setAttribute(e2, t2) {
              this.attributes[e2] = t2;
            }
            getAttribute(e2) {
              return this.attributes[e2];
            }
            toNode() {
              const e2 = document.createElementNS("http://www.w3.org/1998/Math/MathML", this.type);
              for (const t2 in this.attributes) Object.prototype.hasOwnProperty.call(this.attributes, t2) && e2.setAttribute(t2, this.attributes[t2]);
              this.classes.length > 0 && (e2.className = D(this.classes));
              for (let t2 = 0; t2 < this.children.length; t2++) if (this.children[t2] instanceof qt && this.children[t2 + 1] instanceof qt) {
                let r5 = this.children[t2].toText() + this.children[++t2].toText();
                for (; this.children[t2 + 1] instanceof qt; ) r5 += this.children[++t2].toText();
                e2.appendChild(new qt(r5).toNode());
              } else e2.appendChild(this.children[t2].toNode());
              return e2;
            }
            toMarkup() {
              let e2 = "<" + this.type;
              for (const t2 in this.attributes) Object.prototype.hasOwnProperty.call(this.attributes, t2) && (e2 += " " + t2 + '="', e2 += a(this.attributes[t2]), e2 += '"');
              this.classes.length > 0 && (e2 += ' class ="' + a(D(this.classes)) + '"'), e2 += ">";
              for (let t2 = 0; t2 < this.children.length; t2++) e2 += this.children[t2].toMarkup();
              return e2 += "</" + this.type + ">", e2;
            }
            toText() {
              return this.children.map((e2) => e2.toText()).join("");
            }
          }
          class qt {
            constructor(e2) {
              this.text = void 0, this.text = e2;
            }
            toNode() {
              return document.createTextNode(this.text);
            }
            toMarkup() {
              return a(this.toText());
            }
            toText() {
              return this.text;
            }
          }
          class It {
            constructor(e2) {
              this.width = void 0, this.character = void 0, this.width = e2, this.character = e2 >= 0.05555 && e2 <= 0.05556 ? " " : e2 >= 0.1666 && e2 <= 0.1667 ? " " : e2 >= 0.2222 && e2 <= 0.2223 ? " " : e2 >= 0.2777 && e2 <= 0.2778 ? "  " : e2 >= -0.05556 && e2 <= -0.05555 ? " ⁣" : e2 >= -0.1667 && e2 <= -0.1666 ? " ⁣" : e2 >= -0.2223 && e2 <= -0.2222 ? " ⁣" : e2 >= -0.2778 && e2 <= -0.2777 ? " ⁣" : null;
            }
            toNode() {
              if (this.character) return document.createTextNode(this.character);
              {
                const e2 = document.createElementNS("http://www.w3.org/1998/Math/MathML", "mspace");
                return e2.setAttribute("width", O(this.width)), e2;
              }
            }
            toMarkup() {
              return this.character ? "<mtext>" + this.character + "</mtext>" : '<mspace width="' + O(this.width) + '"/>';
            }
            toText() {
              return this.character ? this.character : " ";
            }
          }
          const Rt = /* @__PURE__ */ new Set(["\\imath", "\\jmath"]), Et = /* @__PURE__ */ new Set(["mrow", "mtable"]), Ht = function(e2, t2, r5) {
            return !ne[t2][e2] || !ne[t2][e2].replace || 55349 === e2.charCodeAt(0) || we.hasOwnProperty(e2) && r5 && (r5.fontFamily && "tt" === r5.fontFamily.slice(4, 6) || r5.font && "tt" === r5.font.slice(4, 6)) || (e2 = ne[t2][e2].replace), new qt(e2);
          }, Nt = function(e2) {
            return 1 === e2.length ? e2[0] : new Ct("mrow", e2);
          }, Ot = { mathit: "italic", boldsymbol: (e2) => "textord" === e2.type ? "bold" : "bold-italic", mathbf: "bold", mathbb: "double-struck", mathsfit: "sans-serif-italic", mathfrak: "fraktur", mathscr: "script", mathcal: "script", mathsf: "sans-serif", mathtt: "monospace" }, Dt = (e2, t2) => {
            if ("text" === e2.mode) {
              if ("texttt" === t2.fontFamily) return "monospace";
              if ("textsf" === t2.fontFamily) return "textit" === t2.fontShape && "textbf" === t2.fontWeight ? "sans-serif-bold-italic" : "textit" === t2.fontShape ? "sans-serif-italic" : "textbf" === t2.fontWeight ? "bold-sans-serif" : "sans-serif";
              if ("textit" === t2.fontShape && "textbf" === t2.fontWeight) return "bold-italic";
              if ("textit" === t2.fontShape) return "italic";
              if ("textbf" === t2.fontWeight) return "bold";
            }
            const r5 = t2.font;
            if (!r5 || "mathnormal" === r5) return null;
            const n2 = e2.mode, o2 = Ot[r5];
            if (o2) return "function" == typeof o2 ? o2(e2) : o2;
            let s2 = e2.text;
            if (Rt.has(s2)) return null;
            if (ne[n2][s2]) {
              const e3 = ne[n2][s2].replace;
              e3 && (s2 = e3);
            }
            return ee(s2, et[r5].fontName, n2) ? et[r5].variant : null;
          };
          function Lt(e2) {
            if (!e2) return false;
            if ("mi" === e2.type && 1 === e2.children.length) {
              const t2 = e2.children[0];
              return t2 instanceof qt && "." === t2.text;
            }
            if ("mo" === e2.type && 1 === e2.children.length && "true" === e2.getAttribute("separator") && "0em" === e2.getAttribute("lspace") && "0em" === e2.getAttribute("rspace")) {
              const t2 = e2.children[0];
              return t2 instanceof qt && "," === t2.text;
            }
            return false;
          }
          const Pt = function(e2, t2, r5) {
            if (1 === e2.length) {
              const n3 = Vt(e2[0], t2);
              return r5 && n3 instanceof Ct && "mo" === n3.type && (n3.setAttribute("lspace", "0em"), n3.setAttribute("rspace", "0em")), [n3];
            }
            const n2 = [];
            let o2;
            for (let r6 = 0; r6 < e2.length; r6++) {
              const s2 = Vt(e2[r6], t2);
              if (s2 instanceof Ct && o2 instanceof Ct) {
                if ("mtext" === s2.type && "mtext" === o2.type && s2.getAttribute("mathvariant") === o2.getAttribute("mathvariant")) {
                  o2.children.push(...s2.children);
                  continue;
                }
                if ("mn" === s2.type && "mn" === o2.type) {
                  o2.children.push(...s2.children);
                  continue;
                }
                if (Lt(s2) && "mn" === o2.type) {
                  o2.children.push(...s2.children);
                  continue;
                }
                if ("mn" === s2.type && Lt(o2)) s2.children = [...o2.children, ...s2.children], n2.pop();
                else if (("msup" === s2.type || "msub" === s2.type) && s2.children.length >= 1 && ("mn" === o2.type || Lt(o2))) {
                  const e3 = s2.children[0];
                  e3 instanceof Ct && "mn" === e3.type && (e3.children = [...o2.children, ...e3.children], n2.pop());
                } else if ("mi" === o2.type && 1 === o2.children.length) {
                  const e3 = o2.children[0];
                  if (e3 instanceof qt && "̸" === e3.text && ("mo" === s2.type || "mi" === s2.type || "mn" === s2.type)) {
                    const e4 = s2.children[0];
                    e4 instanceof qt && e4.text.length > 0 && (e4.text = e4.text.slice(0, 1) + "̸" + e4.text.slice(1), n2.pop());
                  }
                }
              }
              n2.push(s2), o2 = s2;
            }
            return n2;
          }, Ft = function(e2, t2, r5) {
            return Nt(Pt(e2, t2, r5));
          }, Vt = function(e2, t2) {
            if (!e2) return new Ct("mrow");
            if (ht[e2.type]) return ht[e2.type](e2, t2);
            throw new n("Got group of unknown type: '" + e2.type + "'");
          };
          function Gt(e2, t2, r5, n2, o2) {
            const s2 = Pt(e2, r5);
            let i2;
            i2 = 1 === s2.length && s2[0] instanceof Ct && Et.has(s2[0].type) ? s2[0] : new Ct("mrow", s2);
            const l2 = new Ct("annotation", [new qt(t2)]);
            l2.setAttribute("encoding", "application/x-tex");
            const a2 = new Ct("semantics", [i2, l2]), c2 = new Ct("math", [a2]);
            c2.setAttribute("xmlns", "http://www.w3.org/1998/Math/MathML"), n2 && c2.setAttribute("display", "block");
            return je([o2 ? "katex" : "katex-mathml"], [c2]);
          }
          const Ut = [[1, 1, 1], [2, 1, 1], [3, 1, 1], [4, 2, 1], [5, 2, 1], [6, 3, 1], [7, 4, 2], [8, 6, 3], [9, 7, 6], [10, 8, 7], [11, 10, 9]], Xt = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.2, 1.44, 1.728, 2.074, 2.488], Yt = function(e2, t2) {
            return t2.size < 2 ? e2 : Ut[e2 - 1][t2.size - 1];
          };
          class jt {
            constructor(e2) {
              this.style = void 0, this.color = void 0, this.size = void 0, this.textSize = void 0, this.phantom = void 0, this.font = void 0, this.fontFamily = void 0, this.fontWeight = void 0, this.fontShape = void 0, this.sizeMultiplier = void 0, this.maxSize = void 0, this.minRuleThickness = void 0, this._fontMetrics = void 0, this.style = e2.style, this.color = e2.color, this.size = e2.size || jt.BASESIZE, this.textSize = e2.textSize || this.size, this.phantom = !!e2.phantom, this.font = e2.font || "", this.fontFamily = e2.fontFamily || "", this.fontWeight = e2.fontWeight || "", this.fontShape = e2.fontShape || "", this.sizeMultiplier = Xt[this.size - 1], this.maxSize = e2.maxSize, this.minRuleThickness = e2.minRuleThickness, this._fontMetrics = void 0;
            }
            extend(e2) {
              const t2 = { style: this.style, size: this.size, textSize: this.textSize, color: this.color, phantom: this.phantom, font: this.font, fontFamily: this.fontFamily, fontWeight: this.fontWeight, fontShape: this.fontShape, maxSize: this.maxSize, minRuleThickness: this.minRuleThickness };
              return Object.assign(t2, e2), new jt(t2);
            }
            havingStyle(e2) {
              return this.style === e2 ? this : this.extend({ style: e2, size: Yt(this.textSize, e2) });
            }
            havingCrampedStyle() {
              return this.havingStyle(this.style.cramp());
            }
            havingSize(e2) {
              return this.size === e2 && this.textSize === e2 ? this : this.extend({ style: this.style.text(), size: e2, textSize: e2, sizeMultiplier: Xt[e2 - 1] });
            }
            havingBaseStyle(e2) {
              e2 = e2 || this.style.text();
              const t2 = Yt(jt.BASESIZE, e2);
              return this.size === t2 && this.textSize === jt.BASESIZE && this.style === e2 ? this : this.extend({ style: e2, size: t2 });
            }
            havingBaseSizing() {
              let e2;
              switch (this.style.id) {
                case 4:
                case 5:
                  e2 = 3;
                  break;
                case 6:
                case 7:
                  e2 = 1;
                  break;
                default:
                  e2 = 6;
              }
              return this.extend({ style: this.style.text(), size: e2 });
            }
            withColor(e2) {
              return this.extend({ color: e2 });
            }
            withPhantom() {
              return this.extend({ phantom: true });
            }
            withFont(e2) {
              return this.extend({ font: e2 });
            }
            withTextFontFamily(e2) {
              return this.extend({ fontFamily: e2, font: "" });
            }
            withTextFontWeight(e2) {
              return this.extend({ fontWeight: e2, font: "" });
            }
            withTextFontShape(e2) {
              return this.extend({ fontShape: e2, font: "" });
            }
            sizingClasses(e2) {
              return e2.size !== this.size ? ["sizing", "reset-size" + e2.size, "size" + this.size] : [];
            }
            baseSizingClasses() {
              return this.size !== jt.BASESIZE ? ["sizing", "reset-size" + this.size, "size" + jt.BASESIZE] : [];
            }
            fontMetrics() {
              return this._fontMetrics || (this._fontMetrics = function(e2) {
                let t2;
                if (t2 = e2 >= 5 ? 0 : e2 >= 3 ? 1 : 2, !te[t2]) {
                  const e3 = te[t2] = { cssEmPerMu: J.quad[t2] / 18 };
                  for (const r5 in J) J.hasOwnProperty(r5) && (e3[r5] = J[r5][t2]);
                }
                return te[t2];
              }(this.size)), this._fontMetrics;
            }
            getColor() {
              return this.phantom ? "transparent" : this.color;
            }
          }
          jt.BASESIZE = 6;
          var Wt = jt;
          const _t = function(e2) {
            return new Wt({ style: e2.displayMode ? S3.DISPLAY : S3.TEXT, maxSize: e2.maxSize, minRuleThickness: e2.minRuleThickness });
          }, $t = function(e2, t2) {
            if (t2.displayMode) {
              const r5 = ["katex-display"];
              t2.leqno && r5.push("leqno"), t2.fleqn && r5.push("fleqn"), e2 = je(r5, [e2]);
            }
            return e2;
          }, Zt = function(e2, t2, r5) {
            const n2 = _t(r5);
            let o2;
            if ("mathml" === r5.output) return Gt(e2, t2, n2, r5.displayMode, true);
            if ("html" === r5.output) {
              const t3 = Tt(e2, n2);
              o2 = je(["katex"], [t3]);
            } else {
              const s2 = Gt(e2, t2, n2, r5.displayMode, false), i2 = Tt(e2, n2);
              o2 = je(["katex"], [s2, i2]);
            }
            return $t(o2, r5);
          };
          const Kt = { widehat: "^", widecheck: "ˇ", widetilde: "~", utilde: "~", overleftarrow: "←", underleftarrow: "←", xleftarrow: "←", overrightarrow: "→", underrightarrow: "→", xrightarrow: "→", underbrace: "⏟", overbrace: "⏞", underbracket: "⎵", overbracket: "⎴", overgroup: "⏠", undergroup: "⏡", overleftrightarrow: "↔", underleftrightarrow: "↔", xleftrightarrow: "↔", Overrightarrow: "⇒", xRightarrow: "⇒", overleftharpoon: "↼", xleftharpoonup: "↼", overrightharpoon: "⇀", xrightharpoonup: "⇀", xLeftarrow: "⇐", xLeftrightarrow: "⇔", xhookleftarrow: "↩", xhookrightarrow: "↪", xmapsto: "↦", xrightharpoondown: "⇁", xleftharpoondown: "↽", xrightleftharpoons: "⇌", xleftrightharpoons: "⇋", xtwoheadleftarrow: "↞", xtwoheadrightarrow: "↠", xlongequal: "=", xtofrom: "⇄", xrightleftarrows: "⇄", xrightequilibrium: "⇌", xleftequilibrium: "⇋", "\\cdrightarrow": "→", "\\cdleftarrow": "←", "\\cdlongequal": "=" }, Jt = function(e2) {
            const t2 = new Ct("mo", [new qt(Kt[e2.replace(/^\\/, "")])]);
            return t2.setAttribute("stretchy", "true"), t2;
          }, Qt = { overrightarrow: [["rightarrow"], 0.888, 522, "xMaxYMin"], overleftarrow: [["leftarrow"], 0.888, 522, "xMinYMin"], underrightarrow: [["rightarrow"], 0.888, 522, "xMaxYMin"], underleftarrow: [["leftarrow"], 0.888, 522, "xMinYMin"], xrightarrow: [["rightarrow"], 1.469, 522, "xMaxYMin"], "\\cdrightarrow": [["rightarrow"], 3, 522, "xMaxYMin"], xleftarrow: [["leftarrow"], 1.469, 522, "xMinYMin"], "\\cdleftarrow": [["leftarrow"], 3, 522, "xMinYMin"], Overrightarrow: [["doublerightarrow"], 0.888, 560, "xMaxYMin"], xRightarrow: [["doublerightarrow"], 1.526, 560, "xMaxYMin"], xLeftarrow: [["doubleleftarrow"], 1.526, 560, "xMinYMin"], overleftharpoon: [["leftharpoon"], 0.888, 522, "xMinYMin"], xleftharpoonup: [["leftharpoon"], 0.888, 522, "xMinYMin"], xleftharpoondown: [["leftharpoondown"], 0.888, 522, "xMinYMin"], overrightharpoon: [["rightharpoon"], 0.888, 522, "xMaxYMin"], xrightharpoonup: [["rightharpoon"], 0.888, 522, "xMaxYMin"], xrightharpoondown: [["rightharpoondown"], 0.888, 522, "xMaxYMin"], xlongequal: [["longequal"], 0.888, 334, "xMinYMin"], "\\cdlongequal": [["longequal"], 3, 334, "xMinYMin"], xtwoheadleftarrow: [["twoheadleftarrow"], 0.888, 334, "xMinYMin"], xtwoheadrightarrow: [["twoheadrightarrow"], 0.888, 334, "xMaxYMin"], overleftrightarrow: [["leftarrow", "rightarrow"], 0.888, 522], overbrace: [["leftbrace", "midbrace", "rightbrace"], 1.6, 548], underbrace: [["leftbraceunder", "midbraceunder", "rightbraceunder"], 1.6, 548], underleftrightarrow: [["leftarrow", "rightarrow"], 0.888, 522], xleftrightarrow: [["leftarrow", "rightarrow"], 1.75, 522], xLeftrightarrow: [["doubleleftarrow", "doublerightarrow"], 1.75, 560], xrightleftharpoons: [["leftharpoondownplus", "rightharpoonplus"], 1.75, 716], xleftrightharpoons: [["leftharpoonplus", "rightharpoondownplus"], 1.75, 716], xhookleftarrow: [["leftarrow", "righthook"], 1.08, 522], xhookrightarrow: [["lefthook", "rightarrow"], 1.08, 522], overlinesegment: [["leftlinesegment", "rightlinesegment"], 0.888, 522], underlinesegment: [["leftlinesegment", "rightlinesegment"], 0.888, 522], overbracket: [["leftbracketover", "rightbracketover"], 1.6, 440], underbracket: [["leftbracketunder", "rightbracketunder"], 1.6, 410], overgroup: [["leftgroup", "rightgroup"], 0.888, 342], undergroup: [["leftgroupunder", "rightgroupunder"], 0.888, 342], xmapsto: [["leftmapsto", "rightarrow"], 1.5, 522], xtofrom: [["leftToFrom", "rightToFrom"], 1.75, 528], xrightleftarrows: [["baraboveleftarrow", "rightarrowabovebar"], 1.75, 901], xrightequilibrium: [["baraboveshortleftharpoon", "rightharpoonaboveshortbar"], 1.75, 716], xleftequilibrium: [["shortbaraboveleftharpoon", "shortrightharpoonabovebar"], 1.75, 716] }, er = /* @__PURE__ */ new Set(["widehat", "widecheck", "widetilde", "utilde"]), tr2 = function(e2, t2) {
            const { span: r5, minWidth: n2, height: o2 } = function() {
              let r6 = 4e5;
              const n3 = e2.label.slice(1);
              if (er.has(n3) && "base" in e2) {
                const o3 = "ordgroup" === e2.base.type ? e2.base.body.length : 1;
                let s2, i2, l2;
                if (o3 > 5) "widehat" === n3 || "widecheck" === n3 ? (s2 = 420, r6 = 2364, l2 = 0.42, i2 = n3 + "4") : (s2 = 312, r6 = 2340, l2 = 0.34, i2 = "tilde4");
                else {
                  const e3 = [1, 1, 2, 2, 3, 3][o3];
                  "widehat" === n3 || "widecheck" === n3 ? (r6 = [0, 1062, 2364, 2364, 2364][e3], s2 = [0, 239, 300, 360, 420][e3], l2 = [0, 0.24, 0.3, 0.3, 0.36, 0.42][e3], i2 = n3 + e3) : (r6 = [0, 600, 1033, 2339, 2340][e3], s2 = [0, 260, 286, 306, 312][e3], l2 = [0, 0.26, 0.286, 0.3, 0.306, 0.34][e3], i2 = "tilde" + e3);
                }
                const a2 = new $(i2), c2 = new _([a2], { width: "100%", height: O(l2), viewBox: "0 0 " + r6 + " " + s2, preserveAspectRatio: "none" });
                return { span: We([], [c2], t2), minWidth: 0, height: l2 };
              }
              {
                const e3 = [], o3 = Qt[n3];
                if (!o3) throw new Error('No SVG data for "' + n3 + '".');
                const [s2, i2, l2] = o3, a2 = l2 / 1e3, c2 = s2.length;
                let h3, m2;
                if (1 === c2) {
                  if (4 !== o3.length) throw new Error('Expected 4-tuple for single-path SVG data "' + n3 + '".');
                  h3 = ["hide-tail"], m2 = [o3[3]];
                } else if (2 === c2) h3 = ["halfarrow-left", "halfarrow-right"], m2 = ["xMinYMin", "xMaxYMin"];
                else {
                  if (3 !== c2) throw new Error("Correct katexImagesData or update code here to support\n                    " + c2 + " children.");
                  h3 = ["brace-left", "brace-center", "brace-right"], m2 = ["xMinYMin", "xMidYMin", "xMaxYMin"];
                }
                for (let n4 = 0; n4 < c2; n4++) {
                  const o4 = new $(s2[n4]), u2 = new _([o4], { width: "400em", height: O(a2), viewBox: "0 0 " + r6 + " " + l2, preserveAspectRatio: m2[n4] + " slice" }), p2 = We([h3[n4]], [u2], t2);
                  if (1 === c2) return { span: p2, minWidth: i2, height: a2 };
                  p2.style.height = O(a2), e3.push(p2);
                }
                return { span: je(["stretchy"], e3, t2), minWidth: i2, height: a2 };
              }
            }();
            return r5.height = o2, r5.style.height = O(o2), n2 > 0 && (r5.style.minWidth = O(n2)), r5;
          }, rr = { bin: 1, close: 1, inner: 1, open: 1, punct: 1, rel: 1 }, nr = { "accent-token": 1, mathord: 1, "op-token": 1, spacing: 1, textord: 1 };
          function or(e2, t2) {
            if (!e2 || e2.type !== t2) throw new Error("Expected node of type " + t2 + ", but got " + (e2 ? "node of type " + e2.type : String(e2)));
            return e2;
          }
          function sr(e2) {
            const t2 = ir(e2);
            if (!t2) throw new Error("Expected node of symbol group type, but got " + (e2 ? "node of type " + e2.type : String(e2)));
            return t2;
          }
          function ir(e2) {
            return e2 && ("atom" === e2.type || nr.hasOwnProperty(e2.type)) ? e2 : null;
          }
          const lr = (e2) => {
            return e2 instanceof W ? e2 : ((t2 = e2) instanceof U || t2 instanceof X || t2 instanceof I) && 1 === e2.children.length ? lr(e2.children[0]) : void 0;
            var t2;
          }, ar = (e2, t2) => {
            let r5, n2, o2;
            e2 && "supsub" === e2.type ? (n2 = or(e2.base, "accent"), r5 = n2.base, e2.base = r5, o2 = function(e3) {
              if (e3 instanceof U) return e3;
              throw new Error("Expected span<HtmlDomNode> but got " + String(e3) + ".");
            }(Mt(e2, t2)), e2.base = n2) : (n2 = or(e2, "accent"), r5 = n2.base);
            const s2 = Mt(r5, t2.havingCrampedStyle());
            let i2 = 0;
            var l2, a2;
            n2.isShifty && m(r5) && (i2 = null != (l2 = null == (a2 = lr(s2)) ? void 0 : a2.skew) ? l2 : 0);
            const c2 = "\\c" === n2.label;
            let h3, u2 = c2 ? s2.height + s2.depth : Math.min(s2.height, t2.fontMetrics().xHeight);
            if (n2.isStretchy) h3 = tr2(n2, t2), h3 = Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: s2 }, { type: "elem", elem: h3, wrapperClasses: ["svg-align"], wrapperStyle: i2 > 0 ? { width: "calc(100% - " + O(2 * i2) + ")", marginLeft: O(2 * i2) } : void 0 }] });
            else {
              let e3, r6;
              "\\vec" === n2.label ? (e3 = rt("vec", t2), r6 = tt.vec[1]) : (e3 = Ge({ type: "textord", mode: n2.mode, text: n2.label }, t2, "textord"), e3 = function(e4) {
                if (e4 instanceof W) return e4;
                throw new Error("Expected symbolNode but got " + String(e4) + ".");
              }(e3), e3.italic = 0, r6 = e3.width, c2 && (u2 += e3.depth)), h3 = je(["accent-body"], [e3]);
              const o3 = "\\textcircled" === n2.label;
              o3 && (h3.classes.push("accent-full"), u2 = s2.height);
              let l3 = i2;
              o3 || (l3 -= r6 / 2), h3.style.left = O(l3), "\\textcircled" === n2.label && (h3.style.top = ".2em"), h3 = Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: s2 }, { type: "kern", size: -u2 }, { type: "elem", elem: h3 }] });
            }
            const p2 = je(["mord", "accent"], [h3], t2);
            return o2 ? (o2.children[0] = p2, o2.height = Math.max(p2.height, o2.height), o2.classes[0] = "mord", o2) : p2;
          }, cr = (e2, t2) => {
            const r5 = e2.isStretchy ? Jt(e2.label) : new Ct("mo", [Ht(e2.label, e2.mode)]), n2 = new Ct("mover", [Vt(e2.base, t2), r5]);
            return n2.setAttribute("accent", "true"), n2;
          }, hr = new RegExp(["\\acute", "\\grave", "\\ddot", "\\tilde", "\\bar", "\\breve", "\\check", "\\hat", "\\vec", "\\dot", "\\mathring"].map((e2) => "\\" + e2).join("|"));
          mt({ type: "accent", names: ["\\acute", "\\grave", "\\ddot", "\\tilde", "\\bar", "\\breve", "\\check", "\\hat", "\\vec", "\\dot", "\\mathring", "\\widecheck", "\\widehat", "\\widetilde", "\\overrightarrow", "\\overleftarrow", "\\Overrightarrow", "\\overleftrightarrow", "\\overgroup", "\\overlinesegment", "\\overleftharpoon", "\\overrightharpoon"], props: { numArgs: 1 }, handler: (e2, t2) => {
            const r5 = pt(t2[0]), n2 = !hr.test(e2.funcName), o2 = !n2 || "\\widehat" === e2.funcName || "\\widetilde" === e2.funcName || "\\widecheck" === e2.funcName;
            return { type: "accent", mode: e2.parser.mode, label: e2.funcName, isStretchy: n2, isShifty: o2, base: r5 };
          }, htmlBuilder: ar, mathmlBuilder: cr }), mt({ type: "accent", names: ["\\'", "\\`", "\\^", "\\~", "\\=", "\\u", "\\.", '\\"', "\\c", "\\r", "\\H", "\\v", "\\textcircled"], props: { numArgs: 1, allowedInText: true, allowedInMath: true, argTypes: ["primitive"] }, handler: (e2, t2) => {
            const r5 = t2[0];
            let n2 = e2.parser.mode;
            return "math" === n2 && (e2.parser.settings.reportNonstrict("mathVsTextAccents", "LaTeX's accent " + e2.funcName + " works only in text mode"), n2 = "text"), { type: "accent", mode: n2, label: e2.funcName, isStretchy: false, isShifty: true, base: r5 };
          }, htmlBuilder: ar, mathmlBuilder: cr }), mt({ type: "accentUnder", names: ["\\underleftarrow", "\\underrightarrow", "\\underleftrightarrow", "\\undergroup", "\\underlinesegment", "\\utilde"], props: { numArgs: 1 }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0];
            return { type: "accentUnder", mode: r5.mode, label: n2, base: o2 };
          }, htmlBuilder: (e2, t2) => {
            const r5 = Mt(e2.base, t2), n2 = tr2(e2, t2), o2 = "\\utilde" === e2.label ? 0.12 : 0, s2 = Ke({ positionType: "top", positionData: r5.height, children: [{ type: "elem", elem: n2, wrapperClasses: ["svg-align"] }, { type: "kern", size: o2 }, { type: "elem", elem: r5 }] });
            return je(["mord", "accentunder"], [s2], t2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = Jt(e2.label), n2 = new Ct("munder", [Vt(e2.base, t2), r5]);
            return n2.setAttribute("accentunder", "true"), n2;
          } });
          const mr = (e2) => {
            const t2 = new Ct("mpadded", e2 ? [e2] : []);
            return t2.setAttribute("width", "+0.6em"), t2.setAttribute("lspace", "0.3em"), t2;
          };
          function ur(e2, t2) {
            const r5 = xt(e2.body, t2, true);
            return je([e2.mclass], r5, t2);
          }
          function pr(e2, t2) {
            let r5;
            const n2 = Pt(e2.body, t2);
            return "minner" === e2.mclass ? r5 = new Ct("mpadded", n2) : "mord" === e2.mclass ? e2.isCharacterBox ? (r5 = n2[0], r5.type = "mi") : r5 = new Ct("mi", n2) : (e2.isCharacterBox ? (r5 = n2[0], r5.type = "mo") : r5 = new Ct("mo", n2), "mbin" === e2.mclass ? (r5.attributes.lspace = "0.22em", r5.attributes.rspace = "0.22em") : "mpunct" === e2.mclass ? (r5.attributes.lspace = "0em", r5.attributes.rspace = "0.17em") : "mopen" === e2.mclass || "mclose" === e2.mclass ? (r5.attributes.lspace = "0em", r5.attributes.rspace = "0em") : "minner" === e2.mclass && (r5.attributes.lspace = "0.0556em", r5.attributes.width = "+0.1111em")), r5;
          }
          mt({ type: "xArrow", names: ["\\xleftarrow", "\\xrightarrow", "\\xLeftarrow", "\\xRightarrow", "\\xleftrightarrow", "\\xLeftrightarrow", "\\xhookleftarrow", "\\xhookrightarrow", "\\xmapsto", "\\xrightharpoondown", "\\xrightharpoonup", "\\xleftharpoondown", "\\xleftharpoonup", "\\xrightleftharpoons", "\\xleftrightharpoons", "\\xlongequal", "\\xtwoheadrightarrow", "\\xtwoheadleftarrow", "\\xtofrom", "\\xrightleftarrows", "\\xrightequilibrium", "\\xleftequilibrium", "\\\\cdrightarrow", "\\\\cdleftarrow", "\\\\cdlongequal"], props: { numArgs: 1, numOptionalArgs: 1 }, handler(e2, t2, r5) {
            let { parser: n2, funcName: o2 } = e2;
            return { type: "xArrow", mode: n2.mode, label: o2, body: t2[0], below: r5[0] };
          }, htmlBuilder(e2, t2) {
            const r5 = t2.style;
            let n2 = t2.havingStyle(r5.sup());
            const o2 = Ze(Mt(e2.body, n2, t2), t2), s2 = "\\x" === e2.label.slice(0, 2) ? "x" : "cd";
            let i2;
            o2.classes.push(s2 + "-arrow-pad"), e2.below && (n2 = t2.havingStyle(r5.sub()), i2 = Ze(Mt(e2.below, n2, t2), t2), i2.classes.push(s2 + "-arrow-pad"));
            const l2 = tr2(e2, t2), a2 = -t2.fontMetrics().axisHeight + 0.5 * l2.height;
            let c2, h3 = -t2.fontMetrics().axisHeight - 0.5 * l2.height - 0.111;
            if ((o2.depth > 0.25 || "\\xleftequilibrium" === e2.label) && (h3 -= o2.depth), i2) {
              const e3 = -t2.fontMetrics().axisHeight + i2.height + 0.5 * l2.height + 0.111;
              c2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: o2, shift: h3 }, { type: "elem", elem: l2, shift: a2, wrapperClasses: ["svg-align"] }, { type: "elem", elem: i2, shift: e3 }] });
            } else c2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: o2, shift: h3 }, { type: "elem", elem: l2, shift: a2, wrapperClasses: ["svg-align"] }] });
            return je(["mrel", "x-arrow"], [c2], t2);
          }, mathmlBuilder(e2, t2) {
            const r5 = Jt(e2.label);
            let n2;
            if (r5.setAttribute("minsize", "x" === e2.label.charAt(0) ? "1.75em" : "3.0em"), e2.body) {
              const o2 = mr(Vt(e2.body, t2));
              if (e2.below) {
                const s2 = mr(Vt(e2.below, t2));
                n2 = new Ct("munderover", [r5, s2, o2]);
              } else n2 = new Ct("mover", [r5, o2]);
            } else if (e2.below) {
              const o2 = mr(Vt(e2.below, t2));
              n2 = new Ct("munder", [r5, o2]);
            } else n2 = mr(), n2 = new Ct("mover", [r5, n2]);
            return n2;
          } }), mt({ type: "mclass", names: ["\\mathord", "\\mathbin", "\\mathrel", "\\mathopen", "\\mathclose", "\\mathpunct", "\\mathinner"], props: { numArgs: 1, primitive: true }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0];
            return { type: "mclass", mode: r5.mode, mclass: "m" + n2.slice(5), body: dt(o2), isCharacterBox: m(o2) };
          }, htmlBuilder: ur, mathmlBuilder: pr });
          const dr = (e2) => {
            const t2 = "ordgroup" === e2.type && e2.body.length ? e2.body[0] : e2;
            return "atom" !== t2.type || "bin" !== t2.family && "rel" !== t2.family ? "mord" : "m" + t2.family;
          };
          mt({ type: "mclass", names: ["\\@binrel"], props: { numArgs: 2 }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "mclass", mode: r5.mode, mclass: dr(t2[0]), body: dt(t2[1]), isCharacterBox: m(t2[1]) };
          } }), mt({ type: "mclass", names: ["\\stackrel", "\\overset", "\\underset"], props: { numArgs: 2 }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[1], s2 = t2[0];
            let i2;
            i2 = "\\stackrel" !== n2 ? dr(o2) : "mrel";
            const l2 = { type: "op", mode: o2.mode, limits: true, alwaysHandleSupSub: true, parentIsSupSub: false, symbol: false, suppressBaseShift: "\\stackrel" !== n2, body: dt(o2) }, a2 = { type: "supsub", mode: s2.mode, base: l2, sup: "\\underset" === n2 ? null : s2, sub: "\\underset" === n2 ? s2 : null };
            return { type: "mclass", mode: r5.mode, mclass: i2, body: [a2], isCharacterBox: m(a2) };
          }, htmlBuilder: ur, mathmlBuilder: pr }), mt({ type: "pmb", names: ["\\pmb"], props: { numArgs: 1, allowedInText: true }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "pmb", mode: r5.mode, mclass: dr(t2[0]), body: dt(t2[0]) };
          }, htmlBuilder(e2, t2) {
            const r5 = xt(e2.body, t2, true), n2 = je([e2.mclass], r5, t2);
            return n2.style.textShadow = "0.02em 0.01em 0.04px", n2;
          }, mathmlBuilder(e2, t2) {
            const r5 = Pt(e2.body, t2), n2 = new Ct("mstyle", r5);
            return n2.setAttribute("style", "text-shadow: 0.02em 0.01em 0.04px"), n2;
          } });
          const gr = { ">": "\\\\cdrightarrow", "<": "\\\\cdleftarrow", "=": "\\\\cdlongequal", A: "\\uparrow", V: "\\downarrow", "|": "\\Vert", ".": "no arrow" }, fr = () => ({ type: "styling", body: [], mode: "math", style: "display", resetFont: true }), br = (e2) => "textord" === e2.type && "@" === e2.text, yr = (e2, t2) => ("mathord" === e2.type || "atom" === e2.type) && e2.text === t2;
          function xr(e2, t2, r5) {
            const n2 = gr[e2];
            switch (n2) {
              case "\\\\cdrightarrow":
              case "\\\\cdleftarrow":
                return r5.callFunction(n2, [t2[0]], [t2[1]]);
              case "\\uparrow":
              case "\\downarrow": {
                const e3 = { type: "atom", text: n2, mode: "math", family: "rel" }, o2 = { type: "ordgroup", mode: "math", body: [r5.callFunction("\\\\cdleft", [t2[0]], []), r5.callFunction("\\Big", [e3], []), r5.callFunction("\\\\cdright", [t2[1]], [])] };
                return r5.callFunction("\\\\cdparent", [o2], []);
              }
              case "\\\\cdlongequal":
                return r5.callFunction("\\\\cdlongequal", [], []);
              case "\\Vert": {
                const e3 = { type: "textord", text: "\\Vert", mode: "math" };
                return r5.callFunction("\\Big", [e3], []);
              }
              default:
                return { type: "textord", text: " ", mode: "math" };
            }
          }
          mt({ type: "cdlabel", names: ["\\\\cdleft", "\\\\cdright"], props: { numArgs: 1 }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            return { type: "cdlabel", mode: r5.mode, side: n2.slice(4), label: t2[0] };
          }, htmlBuilder(e2, t2) {
            const r5 = t2.havingStyle(t2.style.sup()), n2 = Ze(Mt(e2.label, r5, t2), t2);
            return n2.classes.push("cd-label-" + e2.side), n2.style.bottom = O(0.8 - n2.depth), n2.height = 0, n2.depth = 0, n2;
          }, mathmlBuilder(e2, t2) {
            let r5 = new Ct("mrow", [Vt(e2.label, t2)]);
            return r5 = new Ct("mpadded", [r5]), r5.setAttribute("width", "0"), "left" === e2.side && r5.setAttribute("lspace", "-1width"), r5.setAttribute("voffset", "0.7em"), r5 = new Ct("mstyle", [r5]), r5.setAttribute("displaystyle", "false"), r5.setAttribute("scriptlevel", "1"), r5;
          } }), mt({ type: "cdlabelparent", names: ["\\\\cdparent"], props: { numArgs: 1 }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "cdlabelparent", mode: r5.mode, fragment: t2[0] };
          }, htmlBuilder(e2, t2) {
            const r5 = Ze(Mt(e2.fragment, t2), t2);
            return r5.classes.push("cd-vert-arrow"), r5;
          }, mathmlBuilder(e2, t2) {
            return new Ct("mrow", [Vt(e2.fragment, t2)]);
          } }), mt({ type: "textord", names: ["\\@char"], props: { numArgs: 1, allowedInText: true }, handler(e2, t2) {
            let { parser: r5 } = e2;
            const o2 = or(t2[0], "ordgroup").body;
            let s2 = "";
            for (let e3 = 0; e3 < o2.length; e3++) {
              s2 += or(o2[e3], "textord").text;
            }
            let i2, l2 = parseInt(s2);
            if (isNaN(l2)) throw new n("\\@char has non-numeric argument " + s2);
            if (l2 < 0 || l2 >= 1114111) throw new n("\\@char with invalid code point " + s2);
            return l2 <= 65535 ? i2 = String.fromCharCode(l2) : (l2 -= 65536, i2 = String.fromCharCode(55296 + (l2 >> 10), 56320 + (1023 & l2))), { type: "textord", mode: r5.mode, text: i2 };
          } });
          const wr = (e2, t2) => {
            const r5 = xt(e2.body, t2.withColor(e2.color), false);
            return $e(r5);
          }, vr = (e2, t2) => {
            const r5 = Pt(e2.body, t2.withColor(e2.color)), n2 = new Ct("mstyle", r5);
            return n2.setAttribute("mathcolor", e2.color), n2;
          };
          mt({ type: "color", names: ["\\textcolor"], props: { numArgs: 2, allowedInText: true, argTypes: ["color", "original"] }, handler(e2, t2) {
            let { parser: r5 } = e2;
            const n2 = or(t2[0], "color-token").color, o2 = t2[1];
            return { type: "color", mode: r5.mode, color: n2, body: dt(o2) };
          }, htmlBuilder: wr, mathmlBuilder: vr }), mt({ type: "color", names: ["\\color"], props: { numArgs: 1, allowedInText: true, argTypes: ["color"] }, handler(e2, t2) {
            let { parser: r5, breakOnTokenText: n2 } = e2;
            const o2 = or(t2[0], "color-token").color;
            r5.gullet.macros.set("\\current@color", o2);
            const s2 = r5.parseExpression(true, n2);
            return { type: "color", mode: r5.mode, color: o2, body: s2 };
          }, htmlBuilder: wr, mathmlBuilder: vr }), mt({ type: "cr", names: ["\\\\"], props: { numArgs: 0, numOptionalArgs: 0, allowedInText: true }, handler(e2, t2, r5) {
            let { parser: n2 } = e2;
            const o2 = "[" === n2.gullet.future().text ? n2.parseSizeGroup(true) : null, s2 = !n2.settings.displayMode || !n2.settings.useStrictBehavior("newLineInDisplayMode", "In LaTeX, \\\\ or \\newline does nothing in display mode");
            return { type: "cr", mode: n2.mode, newLine: s2, size: o2 && or(o2, "size").value };
          }, htmlBuilder(e2, t2) {
            const r5 = je(["mspace"], [], t2);
            return e2.newLine && (r5.classes.push("newline"), e2.size && (r5.style.marginTop = O(N(e2.size, t2)))), r5;
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mspace");
            return e2.newLine && (r5.setAttribute("linebreak", "newline"), e2.size && r5.setAttribute("height", O(N(e2.size, t2)))), r5;
          } });
          const kr = { "\\global": "\\global", "\\long": "\\\\globallong", "\\\\globallong": "\\\\globallong", "\\def": "\\gdef", "\\gdef": "\\gdef", "\\edef": "\\xdef", "\\xdef": "\\xdef", "\\let": "\\\\globallet", "\\futurelet": "\\\\globalfuture" }, zr = (e2) => {
            const t2 = e2.text;
            if (/^(?:[\\{}$&#^_]|EOF)$/.test(t2)) throw new n("Expected a control sequence", e2);
            return t2;
          }, Sr = (e2, t2, r5, n2) => {
            let o2 = e2.gullet.macros.get(r5.text);
            null == o2 && (r5.noexpand = true, o2 = { tokens: [r5], numArgs: 0, unexpandable: !e2.gullet.isExpandable(r5.text) }), e2.gullet.macros.set(t2, o2, n2);
          };
          mt({ type: "internal", names: ["\\global", "\\long", "\\\\globallong"], props: { numArgs: 0, allowedInText: true }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2;
            t2.consumeSpaces();
            const o2 = t2.fetch();
            if (kr[o2.text]) return "\\global" !== r5 && "\\\\globallong" !== r5 || (o2.text = kr[o2.text]), or(t2.parseFunction(), "internal");
            throw new n("Invalid token after macro prefix", o2);
          } }), mt({ type: "internal", names: ["\\def", "\\gdef", "\\edef", "\\xdef"], props: { numArgs: 0, allowedInText: true, primitive: true }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2, o2 = t2.gullet.popToken();
            const s2 = o2.text;
            if (/^(?:[\\{}$&#^_]|EOF)$/.test(s2)) throw new n("Expected a control sequence", o2);
            let i2, l2 = 0;
            const a2 = [[]];
            for (; "{" !== t2.gullet.future().text; ) if (o2 = t2.gullet.popToken(), "#" === o2.text) {
              if ("{" === t2.gullet.future().text) {
                i2 = t2.gullet.future(), a2[l2].push("{");
                break;
              }
              if (o2 = t2.gullet.popToken(), !/^[1-9]$/.test(o2.text)) throw new n('Invalid argument number "' + o2.text + '"');
              if (parseInt(o2.text) !== l2 + 1) throw new n('Argument number "' + o2.text + '" out of order');
              l2++, a2.push([]);
            } else {
              if ("EOF" === o2.text) throw new n("Expected a macro definition");
              a2[l2].push(o2.text);
            }
            let { tokens: c2 } = t2.gullet.consumeArg();
            return i2 && c2.unshift(i2), "\\edef" !== r5 && "\\xdef" !== r5 || (c2 = t2.gullet.expandTokens(c2), c2.reverse()), t2.gullet.macros.set(s2, { tokens: c2, numArgs: l2, delimiters: a2 }, r5 === kr[r5]), { type: "internal", mode: t2.mode };
          } }), mt({ type: "internal", names: ["\\let", "\\\\globallet"], props: { numArgs: 0, allowedInText: true, primitive: true }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2;
            const n2 = zr(t2.gullet.popToken());
            t2.gullet.consumeSpaces();
            const o2 = ((e3) => {
              let t3 = e3.gullet.popToken();
              return "=" === t3.text && (t3 = e3.gullet.popToken(), " " === t3.text && (t3 = e3.gullet.popToken())), t3;
            })(t2);
            return Sr(t2, n2, o2, "\\\\globallet" === r5), { type: "internal", mode: t2.mode };
          } }), mt({ type: "internal", names: ["\\futurelet", "\\\\globalfuture"], props: { numArgs: 0, allowedInText: true, primitive: true }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2;
            const n2 = zr(t2.gullet.popToken()), o2 = t2.gullet.popToken(), s2 = t2.gullet.popToken();
            return Sr(t2, n2, s2, "\\\\globalfuture" === r5), t2.gullet.pushToken(s2), t2.gullet.pushToken(o2), { type: "internal", mode: t2.mode };
          } });
          const Mr = function(e2, t2, r5) {
            const n2 = ee(ne.math[e2] && ne.math[e2].replace || e2, t2, r5);
            if (!n2) throw new Error("Unsupported symbol " + e2 + " and font size " + t2 + ".");
            return n2;
          }, Ar = function(e2, t2, r5, n2) {
            const o2 = r5.havingBaseStyle(t2), s2 = je(n2.concat(o2.sizingClasses(r5)), [e2], r5), i2 = o2.sizeMultiplier / r5.sizeMultiplier;
            return s2.height *= i2, s2.depth *= i2, s2.maxFontSize = o2.sizeMultiplier, s2;
          }, Tr = function(e2, t2, r5) {
            const n2 = t2.havingBaseStyle(r5), o2 = (1 - t2.sizeMultiplier / n2.sizeMultiplier) * t2.fontMetrics().axisHeight;
            e2.classes.push("delimcenter"), e2.style.top = O(o2), e2.height -= o2, e2.depth += o2;
          }, Br = function(e2, t2, r5, n2, o2, s2) {
            const i2 = function(e3, t3, r6, n3) {
              return Fe(e3, "Size" + t3 + "-Regular", r6, n3);
            }(e2, t2, o2, n2), l2 = Ar(je(["delimsizing", "size" + t2], [i2], n2), S3.TEXT, n2, s2);
            return r5 && Tr(l2, n2, S3.TEXT), l2;
          }, Cr = function(e2, t2, r5) {
            let n2;
            n2 = "Size1-Regular" === t2 ? "delim-size1" : "delim-size4";
            return { type: "elem", elem: je(["delimsizinginner", n2], [je([], [Fe(e2, t2, r5)])]) };
          }, qr = function(e2, t2, r5) {
            const n2 = K["Size4-Regular"][e2.charCodeAt(0)] ? K["Size4-Regular"][e2.charCodeAt(0)][4] : K["Size1-Regular"][e2.charCodeAt(0)][4], o2 = new $("inner", function(e3, t3) {
              switch (e3) {
                case "⎜":
                  return B("M291 0 H417 V" + t3 + " H291z");
                case "∣":
                  return B("M145 0 H188 V" + t3 + " H145z");
                case "∥":
                  return B("M145 0 H188 V" + t3 + " H145z") + B("M367 0 H410 V" + t3 + " H367z");
                case "⎟":
                  return B("M457 0 H583 V" + t3 + " H457z");
                case "⎢":
                  return B("M319 0 H403 V" + t3 + " H319z");
                case "⎥":
                  return B("M263 0 H347 V" + t3 + " H263z");
                case "⎪":
                  return B("M384 0 H504 V" + t3 + " H384z");
                case "⏐":
                  return B("M312 0 H355 V" + t3 + " H312z");
                case "‖":
                  return B("M257 0 H300 V" + t3 + " H257z") + B("M478 0 H521 V" + t3 + " H478z");
                default:
                  return "";
              }
            }(e2, Math.round(1e3 * t2))), s2 = new _([o2], { width: O(n2), height: O(t2), style: "width:" + O(n2), viewBox: "0 0 " + 1e3 * n2 + " " + Math.round(1e3 * t2), preserveAspectRatio: "xMinYMin" }), i2 = We([], [s2], r5);
            return i2.height = t2, i2.style.height = O(t2), i2.style.width = O(n2), { type: "elem", elem: i2 };
          }, Ir = { type: "kern", size: -8e-3 }, Rr = /* @__PURE__ */ new Set(["|", "\\lvert", "\\rvert", "\\vert"]), Er = /* @__PURE__ */ new Set(["\\|", "\\lVert", "\\rVert", "\\Vert"]), Hr = function(e2, t2, r5, n2, o2, s2) {
            let i2, l2, a2, c2, h3 = "", m2 = 0;
            i2 = a2 = c2 = e2, l2 = null;
            let u2 = "Size1-Regular";
            "\\uparrow" === e2 ? a2 = c2 = "⏐" : "\\Uparrow" === e2 ? a2 = c2 = "‖" : "\\downarrow" === e2 ? i2 = a2 = "⏐" : "\\Downarrow" === e2 ? i2 = a2 = "‖" : "\\updownarrow" === e2 ? (i2 = "\\uparrow", a2 = "⏐", c2 = "\\downarrow") : "\\Updownarrow" === e2 ? (i2 = "\\Uparrow", a2 = "‖", c2 = "\\Downarrow") : Rr.has(e2) ? (a2 = "∣", h3 = "vert", m2 = 333) : Er.has(e2) ? (a2 = "∥", h3 = "doublevert", m2 = 556) : "[" === e2 || "\\lbrack" === e2 ? (i2 = "⎡", a2 = "⎢", c2 = "⎣", u2 = "Size4-Regular", h3 = "lbrack", m2 = 667) : "]" === e2 || "\\rbrack" === e2 ? (i2 = "⎤", a2 = "⎥", c2 = "⎦", u2 = "Size4-Regular", h3 = "rbrack", m2 = 667) : "\\lfloor" === e2 || "⌊" === e2 ? (a2 = i2 = "⎢", c2 = "⎣", u2 = "Size4-Regular", h3 = "lfloor", m2 = 667) : "\\lceil" === e2 || "⌈" === e2 ? (i2 = "⎡", a2 = c2 = "⎢", u2 = "Size4-Regular", h3 = "lceil", m2 = 667) : "\\rfloor" === e2 || "⌋" === e2 ? (a2 = i2 = "⎥", c2 = "⎦", u2 = "Size4-Regular", h3 = "rfloor", m2 = 667) : "\\rceil" === e2 || "⌉" === e2 ? (i2 = "⎤", a2 = c2 = "⎥", u2 = "Size4-Regular", h3 = "rceil", m2 = 667) : "(" === e2 || "\\lparen" === e2 ? (i2 = "⎛", a2 = "⎜", c2 = "⎝", u2 = "Size4-Regular", h3 = "lparen", m2 = 875) : ")" === e2 || "\\rparen" === e2 ? (i2 = "⎞", a2 = "⎟", c2 = "⎠", u2 = "Size4-Regular", h3 = "rparen", m2 = 875) : "\\{" === e2 || "\\lbrace" === e2 ? (i2 = "⎧", l2 = "⎨", c2 = "⎩", a2 = "⎪", u2 = "Size4-Regular") : "\\}" === e2 || "\\rbrace" === e2 ? (i2 = "⎫", l2 = "⎬", c2 = "⎭", a2 = "⎪", u2 = "Size4-Regular") : "\\lgroup" === e2 || "⟮" === e2 ? (i2 = "⎧", c2 = "⎩", a2 = "⎪", u2 = "Size4-Regular") : "\\rgroup" === e2 || "⟯" === e2 ? (i2 = "⎫", c2 = "⎭", a2 = "⎪", u2 = "Size4-Regular") : "\\lmoustache" === e2 || "⎰" === e2 ? (i2 = "⎧", c2 = "⎭", a2 = "⎪", u2 = "Size4-Regular") : "\\rmoustache" !== e2 && "⎱" !== e2 || (i2 = "⎫", c2 = "⎩", a2 = "⎪", u2 = "Size4-Regular");
            const p2 = Mr(i2, u2, o2), d2 = p2.height + p2.depth, g3 = Mr(a2, u2, o2), f3 = g3.height + g3.depth, b2 = Mr(c2, u2, o2), y2 = b2.height + b2.depth;
            let x2 = 0, w2 = 1;
            if (null !== l2) {
              const e3 = Mr(l2, u2, o2);
              x2 = e3.height + e3.depth, w2 = 2;
            }
            const v2 = d2 + y2 + x2, k2 = v2 + Math.max(0, Math.ceil((t2 - v2) / (w2 * f3))) * w2 * f3;
            let z2 = n2.fontMetrics().axisHeight;
            r5 && (z2 *= n2.sizeMultiplier);
            const M3 = k2 / 2 - z2, A2 = [];
            if (h3.length > 0) {
              const e3 = k2 - d2 - y2, t3 = Math.round(1e3 * k2), r6 = function(e4, t4) {
                switch (e4) {
                  case "lbrack":
                    return "M403 1759 V84 H666 V0 H319 V1759 v" + t4 + " v1759 v84 h347 v-84\nH403z M403 1759 V0 H319 V1759 v" + t4 + " v1759 v84 h84z";
                  case "rbrack":
                    return "M347 1759 V0 H0 V84 H263 V1759 v" + t4 + " v1759 H0 v84 H347z\nM347 1759 V0 H263 V1759 v" + t4 + " v1759 h84z";
                  case "vert":
                    return "M145 15 v585 v" + t4 + " v585 c2.667,10,9.667,15,21,15\nc10,0,16.667,-5,20,-15 v-585 v" + -t4 + " v-585 c-2.667,-10,-9.667,-15,-21,-15\nc-10,0,-16.667,5,-20,15z M188 15 H145 v585 v" + t4 + " v585 h43z";
                  case "doublevert":
                    return "M145 15 v585 v" + t4 + " v585 c2.667,10,9.667,15,21,15\nc10,0,16.667,-5,20,-15 v-585 v" + -t4 + " v-585 c-2.667,-10,-9.667,-15,-21,-15\nc-10,0,-16.667,5,-20,15z M188 15 H145 v585 v" + t4 + " v585 h43z\nM367 15 v585 v" + t4 + " v585 c2.667,10,9.667,15,21,15\nc10,0,16.667,-5,20,-15 v-585 v" + -t4 + " v-585 c-2.667,-10,-9.667,-15,-21,-15\nc-10,0,-16.667,5,-20,15z M410 15 H367 v585 v" + t4 + " v585 h43z";
                  case "lfloor":
                    return "M319 602 V0 H403 V602 v" + t4 + " v1715 h263 v84 H319z\nMM319 602 V0 H403 V602 v" + t4 + " v1715 H319z";
                  case "rfloor":
                    return "M319 602 V0 H403 V602 v" + t4 + " v1799 H0 v-84 H319z\nMM319 602 V0 H403 V602 v" + t4 + " v1715 H319z";
                  case "lceil":
                    return "M403 1759 V84 H666 V0 H319 V1759 v" + t4 + " v602 h84z\nM403 1759 V0 H319 V1759 v" + t4 + " v602 h84z";
                  case "rceil":
                    return "M347 1759 V0 H0 V84 H263 V1759 v" + t4 + " v602 h84z\nM347 1759 V0 h-84 V1759 v" + t4 + " v602 h84z";
                  case "lparen":
                    return "M863,9c0,-2,-2,-5,-6,-9c0,0,-17,0,-17,0c-12.7,0,-19.3,0.3,-20,1\nc-5.3,5.3,-10.3,11,-15,17c-242.7,294.7,-395.3,682,-458,1162c-21.3,163.3,-33.3,349,\n-36,557 l0," + (t4 + 84) + "c0.2,6,0,26,0,60c2,159.3,10,310.7,24,454c53.3,528,210,\n949.7,470,1265c4.7,6,9.7,11.7,15,17c0.7,0.7,7,1,19,1c0,0,18,0,18,0c4,-4,6,-7,6,-9\nc0,-2.7,-3.3,-8.7,-10,-18c-135.3,-192.7,-235.5,-414.3,-300.5,-665c-65,-250.7,-102.5,\n-544.7,-112.5,-882c-2,-104,-3,-167,-3,-189\nl0,-" + (t4 + 92) + "c0,-162.7,5.7,-314,17,-454c20.7,-272,63.7,-513,129,-723c65.3,\n-210,155.3,-396.3,270,-559c6.7,-9.3,10,-15.3,10,-18z";
                  case "rparen":
                    return "M76,0c-16.7,0,-25,3,-25,9c0,2,2,6.3,6,13c21.3,28.7,42.3,60.3,\n63,95c96.7,156.7,172.8,332.5,228.5,527.5c55.7,195,92.8,416.5,111.5,664.5\nc11.3,139.3,17,290.7,17,454c0,28,1.7,43,3.3,45l0," + (t4 + 9) + "\nc-3,4,-3.3,16.7,-3.3,38c0,162,-5.7,313.7,-17,455c-18.7,248,-55.8,469.3,-111.5,664\nc-55.7,194.7,-131.8,370.3,-228.5,527c-20.7,34.7,-41.7,66.3,-63,95c-2,3.3,-4,7,-6,11\nc0,7.3,5.7,11,17,11c0,0,11,0,11,0c9.3,0,14.3,-0.3,15,-1c5.3,-5.3,10.3,-11,15,-17\nc242.7,-294.7,395.3,-681.7,458,-1161c21.3,-164.7,33.3,-350.7,36,-558\nl0,-" + (t4 + 144) + "c-2,-159.3,-10,-310.7,-24,-454c-53.3,-528,-210,-949.7,\n-470,-1265c-4.7,-6,-9.7,-11.7,-15,-17c-0.7,-0.7,-6.7,-1,-18,-1z";
                  default:
                    throw new Error("Unknown stretchy delimiter.");
                }
              }(h3, Math.round(1e3 * e3)), o3 = new $(h3, r6), s3 = O(m2 / 1e3), i3 = O(t3 / 1e3), l3 = new _([o3], { width: s3, height: i3, viewBox: "0 0 " + m2 + " " + t3 }), a3 = We([], [l3], n2);
              a3.height = t3 / 1e3, a3.style.width = s3, a3.style.height = i3, A2.push({ type: "elem", elem: a3 });
            } else {
              if (A2.push(Cr(c2, u2, o2)), A2.push(Ir), null === l2) {
                const e3 = k2 - d2 - y2 + 0.016;
                A2.push(qr(a2, e3, n2));
              } else {
                const e3 = (k2 - d2 - y2 - x2) / 2 + 0.016;
                A2.push(qr(a2, e3, n2)), A2.push(Ir), A2.push(Cr(l2, u2, o2)), A2.push(Ir), A2.push(qr(a2, e3, n2));
              }
              A2.push(Ir), A2.push(Cr(i2, u2, o2));
            }
            const T2 = n2.havingBaseStyle(S3.TEXT), B2 = Ke({ positionType: "bottom", positionData: M3, children: A2 });
            return Ar(je(["delimsizing", "mult"], [B2], T2), S3.TEXT, n2, s2);
          }, Nr = 0.08, Or = function(e2, t2, r5, n2, o2) {
            const s2 = function(e3, t3, r6) {
              t3 *= 1e3;
              let n3 = "";
              switch (e3) {
                case "sqrtMain":
                  n3 = function(e4, t4) {
                    return "M95," + (622 + e4 + t4) + "\nc-2.7,0,-7.17,-2.7,-13.5,-8c-5.8,-5.3,-9.5,-10,-9.5,-14\nc0,-2,0.3,-3.3,1,-4c1.3,-2.7,23.83,-20.7,67.5,-54\nc44.2,-33.3,65.8,-50.3,66.5,-51c1.3,-1.3,3,-2,5,-2c4.7,0,8.7,3.3,12,10\ns173,378,173,378c0.7,0,35.3,-71,104,-213c68.7,-142,137.5,-285,206.5,-429\nc69,-144,104.5,-217.7,106.5,-221\nl" + e4 / 2.075 + " -" + e4 + "\nc5.3,-9.3,12,-14,20,-14\nH400000v" + (40 + e4) + "H845.2724\ns-225.272,467,-225.272,467s-235,486,-235,486c-2.7,4.7,-9,7,-19,7\nc-6,0,-10,-1,-12,-3s-194,-422,-194,-422s-65,47,-65,47z\nM" + (834 + e4) + " " + t4 + "h400000v" + (40 + e4) + "h-400000z";
                  }(t3, C2);
                  break;
                case "sqrtSize1":
                  n3 = function(e4, t4) {
                    return "M263," + (601 + e4 + t4) + "c0.7,0,18,39.7,52,119\nc34,79.3,68.167,158.7,102.5,238c34.3,79.3,51.8,119.3,52.5,120\nc340,-704.7,510.7,-1060.3,512,-1067\nl" + e4 / 2.084 + " -" + e4 + "\nc4.7,-7.3,11,-11,19,-11\nH40000v" + (40 + e4) + "H1012.3\ns-271.3,567,-271.3,567c-38.7,80.7,-84,175,-136,283c-52,108,-89.167,185.3,-111.5,232\nc-22.3,46.7,-33.8,70.3,-34.5,71c-4.7,4.7,-12.3,7,-23,7s-12,-1,-12,-1\ns-109,-253,-109,-253c-72.7,-168,-109.3,-252,-110,-252c-10.7,8,-22,16.7,-34,26\nc-22,17.3,-33.3,26,-34,26s-26,-26,-26,-26s76,-59,76,-59s76,-60,76,-60z\nM" + (1001 + e4) + " " + t4 + "h400000v" + (40 + e4) + "h-400000z";
                  }(t3, C2);
                  break;
                case "sqrtSize2":
                  n3 = function(e4, t4) {
                    return "M983 " + (10 + e4 + t4) + "\nl" + e4 / 3.13 + " -" + e4 + "\nc4,-6.7,10,-10,18,-10 H400000v" + (40 + e4) + "\nH1013.1s-83.4,268,-264.1,840c-180.7,572,-277,876.3,-289,913c-4.7,4.7,-12.7,7,-24,7\ns-12,0,-12,0c-1.3,-3.3,-3.7,-11.7,-7,-25c-35.3,-125.3,-106.7,-373.3,-214,-744\nc-10,12,-21,25,-33,39s-32,39,-32,39c-6,-5.3,-15,-14,-27,-26s25,-30,25,-30\nc26.7,-32.7,52,-63,76,-91s52,-60,52,-60s208,722,208,722\nc56,-175.3,126.3,-397.3,211,-666c84.7,-268.7,153.8,-488.2,207.5,-658.5\nc53.7,-170.3,84.5,-266.8,92.5,-289.5z\nM" + (1001 + e4) + " " + t4 + "h400000v" + (40 + e4) + "h-400000z";
                  }(t3, C2);
                  break;
                case "sqrtSize3":
                  n3 = function(e4, t4) {
                    return "M424," + (2398 + e4 + t4) + "\nc-1.3,-0.7,-38.5,-172,-111.5,-514c-73,-342,-109.8,-513.3,-110.5,-514\nc0,-2,-10.7,14.3,-32,49c-4.7,7.3,-9.8,15.7,-15.5,25c-5.7,9.3,-9.8,16,-12.5,20\ns-5,7,-5,7c-4,-3.3,-8.3,-7.7,-13,-13s-13,-13,-13,-13s76,-122,76,-122s77,-121,77,-121\ns209,968,209,968c0,-2,84.7,-361.7,254,-1079c169.3,-717.3,254.7,-1077.7,256,-1081\nl" + e4 / 4.223 + " -" + e4 + "c4,-6.7,10,-10,18,-10 H400000\nv" + (40 + e4) + "H1014.6\ns-87.3,378.7,-272.6,1166c-185.3,787.3,-279.3,1182.3,-282,1185\nc-2,6,-10,9,-24,9\nc-8,0,-12,-0.7,-12,-2z M" + (1001 + e4) + " " + t4 + "\nh400000v" + (40 + e4) + "h-400000z";
                  }(t3, C2);
                  break;
                case "sqrtSize4":
                  n3 = function(e4, t4) {
                    return "M473," + (2713 + e4 + t4) + "\nc339.3,-1799.3,509.3,-2700,510,-2702 l" + e4 / 5.298 + " -" + e4 + "\nc3.3,-7.3,9.3,-11,18,-11 H400000v" + (40 + e4) + "H1017.7\ns-90.5,478,-276.2,1466c-185.7,988,-279.5,1483,-281.5,1485c-2,6,-10,9,-24,9\nc-8,0,-12,-0.7,-12,-2c0,-1.3,-5.3,-32,-16,-92c-50.7,-293.3,-119.7,-693.3,-207,-1200\nc0,-1.3,-5.3,8.7,-16,30c-10.7,21.3,-21.3,42.7,-32,64s-16,33,-16,33s-26,-26,-26,-26\ns76,-153,76,-153s77,-151,77,-151c0.7,0.7,35.7,202,105,604c67.3,400.7,102,602.7,104,\n606zM" + (1001 + e4) + " " + t4 + "h400000v" + (40 + e4) + "H1017.7z";
                  }(t3, C2);
                  break;
                case "sqrtTall":
                  n3 = function(e4, t4, r7) {
                    return "M702 " + (e4 + t4) + "H400000" + (40 + e4) + "\nH742v" + (r7 - 54 - t4 - e4) + "l-4 4-4 4c-.667.7 -2 1.5-4 2.5s-4.167 1.833-6.5 2.5-5.5 1-9.5 1\nh-12l-28-84c-16.667-52-96.667 -294.333-240-727l-212 -643 -85 170\nc-4-3.333-8.333-7.667-13 -13l-13-13l77-155 77-156c66 199.333 139 419.667\n219 661 l218 661zM702 " + t4 + "H400000v" + (40 + e4) + "H742z";
                  }(t3, C2, r6);
              }
              return n3;
            }(e2, n2, r5), i2 = new $(e2, s2), l2 = new _([i2], { width: "400em", height: O(t2), viewBox: "0 0 400000 " + r5, preserveAspectRatio: "xMinYMin slice" });
            return We(["hide-tail"], [l2], o2);
          }, Dr = /* @__PURE__ */ new Set(["(", "\\lparen", ")", "\\rparen", "[", "\\lbrack", "]", "\\rbrack", "\\{", "\\lbrace", "\\}", "\\rbrace", "\\lfloor", "\\rfloor", "⌊", "⌋", "\\lceil", "\\rceil", "⌈", "⌉", "\\surd"]), Lr = /* @__PURE__ */ new Set(["\\uparrow", "\\downarrow", "\\updownarrow", "\\Uparrow", "\\Downarrow", "\\Updownarrow", "|", "\\|", "\\vert", "\\Vert", "\\lvert", "\\rvert", "\\lVert", "\\rVert", "\\lgroup", "\\rgroup", "⟮", "⟯", "\\lmoustache", "\\rmoustache", "⎰", "⎱"]), Pr = /* @__PURE__ */ new Set(["<", ">", "\\langle", "\\rangle", "/", "\\backslash", "\\lt", "\\gt"]), Fr = [0, 1.2, 1.8, 2.4, 3], Vr = function(e2, t2, r5, o2, s2) {
            if ("<" === e2 || "\\lt" === e2 || "⟨" === e2 ? e2 = "\\langle" : ">" !== e2 && "\\gt" !== e2 && "⟩" !== e2 || (e2 = "\\rangle"), Dr.has(e2) || Pr.has(e2)) return Br(e2, t2, false, r5, o2, s2);
            if (Lr.has(e2)) return Hr(e2, Fr[t2], false, r5, o2, s2);
            throw new n("Illegal delimiter: '" + e2 + "'");
          }, Gr = [{ type: "small", style: S3.SCRIPTSCRIPT }, { type: "small", style: S3.SCRIPT }, { type: "small", style: S3.TEXT }, { type: "large", size: 1 }, { type: "large", size: 2 }, { type: "large", size: 3 }, { type: "large", size: 4 }], Ur = [{ type: "small", style: S3.SCRIPTSCRIPT }, { type: "small", style: S3.SCRIPT }, { type: "small", style: S3.TEXT }, { type: "stack" }], Xr = [{ type: "small", style: S3.SCRIPTSCRIPT }, { type: "small", style: S3.SCRIPT }, { type: "small", style: S3.TEXT }, { type: "large", size: 1 }, { type: "large", size: 2 }, { type: "large", size: 3 }, { type: "large", size: 4 }, { type: "stack" }], Yr = function(e2) {
            if ("small" === e2.type) return "Main-Regular";
            if ("large" === e2.type) return "Size" + e2.size + "-Regular";
            if ("stack" === e2.type) return "Size4-Regular";
            {
              const t2 = e2.type;
              throw new Error("Add support for delim type '" + t2 + "' here.");
            }
          }, jr = function(e2, t2, r5, n2) {
            for (let o2 = Math.min(2, 3 - n2.style.size); o2 < r5.length; o2++) {
              const s2 = r5[o2];
              if ("stack" === s2.type) break;
              const i2 = Mr(e2, Yr(s2), "math");
              let l2 = i2.height + i2.depth;
              if ("small" === s2.type) {
                l2 *= n2.havingBaseStyle(s2.style).sizeMultiplier;
              }
              if (l2 > t2) return s2;
            }
            return r5[r5.length - 1];
          }, Wr = function(e2, t2, r5, n2, o2, s2) {
            let i2;
            "<" === e2 || "\\lt" === e2 || "⟨" === e2 ? e2 = "\\langle" : ">" !== e2 && "\\gt" !== e2 && "⟩" !== e2 || (e2 = "\\rangle"), i2 = Pr.has(e2) ? Gr : Dr.has(e2) ? Xr : Ur;
            const l2 = jr(e2, t2, i2, n2);
            return "small" === l2.type ? function(e3, t3, r6, n3, o3, s3) {
              const i3 = Fe(e3, "Main-Regular", o3, n3), l3 = Ar(i3, t3, n3, s3);
              return r6 && Tr(l3, n3, t3), l3;
            }(e2, l2.style, r5, n2, o2, s2) : "large" === l2.type ? Br(e2, l2.size, r5, n2, o2, s2) : Hr(e2, t2, r5, n2, o2, s2);
          }, _r = function(e2, t2, r5, n2, o2, s2) {
            const i2 = n2.fontMetrics().axisHeight * n2.sizeMultiplier, l2 = 5 / n2.fontMetrics().ptPerEm, a2 = Math.max(t2 - i2, r5 + i2), c2 = Math.max(a2 / 500 * 901, 2 * a2 - l2);
            return Wr(e2, c2, true, n2, o2, s2);
          }, $r = { "\\bigl": { mclass: "mopen", size: 1 }, "\\Bigl": { mclass: "mopen", size: 2 }, "\\biggl": { mclass: "mopen", size: 3 }, "\\Biggl": { mclass: "mopen", size: 4 }, "\\bigr": { mclass: "mclose", size: 1 }, "\\Bigr": { mclass: "mclose", size: 2 }, "\\biggr": { mclass: "mclose", size: 3 }, "\\Biggr": { mclass: "mclose", size: 4 }, "\\bigm": { mclass: "mrel", size: 1 }, "\\Bigm": { mclass: "mrel", size: 2 }, "\\biggm": { mclass: "mrel", size: 3 }, "\\Biggm": { mclass: "mrel", size: 4 }, "\\big": { mclass: "mord", size: 1 }, "\\Big": { mclass: "mord", size: 2 }, "\\bigg": { mclass: "mord", size: 3 }, "\\Bigg": { mclass: "mord", size: 4 } }, Zr = /* @__PURE__ */ new Set(["(", "\\lparen", ")", "\\rparen", "[", "\\lbrack", "]", "\\rbrack", "\\{", "\\lbrace", "\\}", "\\rbrace", "\\lfloor", "\\rfloor", "⌊", "⌋", "\\lceil", "\\rceil", "⌈", "⌉", "<", ">", "\\langle", "⟨", "\\rangle", "⟩", "\\lt", "\\gt", "\\lvert", "\\rvert", "\\lVert", "\\rVert", "\\lgroup", "\\rgroup", "⟮", "⟯", "\\lmoustache", "\\rmoustache", "⎰", "⎱", "/", "\\backslash", "|", "\\vert", "\\|", "\\Vert", "\\uparrow", "\\Uparrow", "\\downarrow", "\\Downarrow", "\\updownarrow", "\\Updownarrow", "."]);
          function Kr(e2) {
            return "isMiddle" in e2;
          }
          function Jr(e2, t2) {
            const r5 = ir(e2);
            if (r5 && Zr.has(r5.text)) return r5;
            throw new n(r5 ? "Invalid delimiter '" + r5.text + "' after '" + t2.funcName + "'" : "Invalid delimiter type '" + e2.type + "'", e2);
          }
          function Qr(e2) {
            if (!e2.body) throw new Error("Bug: The leftright ParseNode wasn't fully parsed.");
          }
          mt({ type: "delimsizing", names: ["\\bigl", "\\Bigl", "\\biggl", "\\Biggl", "\\bigr", "\\Bigr", "\\biggr", "\\Biggr", "\\bigm", "\\Bigm", "\\biggm", "\\Biggm", "\\big", "\\Big", "\\bigg", "\\Bigg"], props: { numArgs: 1, argTypes: ["primitive"] }, handler: (e2, t2) => {
            const r5 = Jr(t2[0], e2);
            return { type: "delimsizing", mode: e2.parser.mode, size: $r[e2.funcName].size, mclass: $r[e2.funcName].mclass, delim: r5.text };
          }, htmlBuilder: (e2, t2) => "." === e2.delim ? je([e2.mclass]) : Vr(e2.delim, e2.size, t2, e2.mode, [e2.mclass]), mathmlBuilder: (e2) => {
            const t2 = [];
            "." !== e2.delim && t2.push(Ht(e2.delim, e2.mode));
            const r5 = new Ct("mo", t2);
            "mopen" === e2.mclass || "mclose" === e2.mclass ? r5.setAttribute("fence", "true") : r5.setAttribute("fence", "false"), r5.setAttribute("stretchy", "true");
            const n2 = O(Fr[e2.size]);
            return r5.setAttribute("minsize", n2), r5.setAttribute("maxsize", n2), r5;
          } }), mt({ type: "leftright-right", names: ["\\right"], props: { numArgs: 1, primitive: true }, handler: (e2, t2) => {
            const r5 = e2.parser.gullet.macros.get("\\current@color");
            if (r5 && "string" != typeof r5) throw new n("\\current@color set to non-string in \\right");
            return { type: "leftright-right", mode: e2.parser.mode, delim: Jr(t2[0], e2).text, color: r5 };
          } }), mt({ type: "leftright", names: ["\\left"], props: { numArgs: 1, primitive: true }, handler: (e2, t2) => {
            const r5 = Jr(t2[0], e2), n2 = e2.parser;
            ++n2.leftrightDepth;
            const o2 = n2.parseExpression(false);
            --n2.leftrightDepth, n2.expect("\\right", false);
            const s2 = or(n2.parseFunction(), "leftright-right");
            return { type: "leftright", mode: n2.mode, body: o2, left: r5.text, right: s2.delim, rightColor: s2.color };
          }, htmlBuilder: (e2, t2) => {
            Qr(e2);
            const r5 = xt(e2.body, t2, true, ["mopen", "mclose"]);
            let n2, o2, s2 = 0, i2 = 0, l2 = false;
            for (let e3 = 0; e3 < r5.length; e3++) {
              Kr(r5[e3]) ? l2 = true : (s2 = Math.max(r5[e3].height, s2), i2 = Math.max(r5[e3].depth, i2));
            }
            if (s2 *= t2.sizeMultiplier, i2 *= t2.sizeMultiplier, n2 = "." === e2.left ? St(t2, ["mopen"]) : _r(e2.left, s2, i2, t2, e2.mode, ["mopen"]), r5.unshift(n2), l2) for (let t3 = 1; t3 < r5.length; t3++) {
              const n3 = r5[t3];
              if (Kr(n3)) {
                const o3 = n3.isMiddle;
                r5[t3] = _r(o3.delim, s2, i2, o3.options, e2.mode, []);
              }
            }
            if ("." === e2.right) o2 = St(t2, ["mclose"]);
            else {
              const r6 = e2.rightColor ? t2.withColor(e2.rightColor) : t2;
              o2 = _r(e2.right, s2, i2, r6, e2.mode, ["mclose"]);
            }
            return r5.push(o2), je(["minner"], r5, t2);
          }, mathmlBuilder: (e2, t2) => {
            Qr(e2);
            const r5 = Pt(e2.body, t2);
            if ("." !== e2.left) {
              const t3 = new Ct("mo", [Ht(e2.left, e2.mode)]);
              t3.setAttribute("fence", "true"), r5.unshift(t3);
            }
            if ("." !== e2.right) {
              const t3 = new Ct("mo", [Ht(e2.right, e2.mode)]);
              t3.setAttribute("fence", "true"), e2.rightColor && t3.setAttribute("mathcolor", e2.rightColor), r5.push(t3);
            }
            return Nt(r5);
          } }), mt({ type: "middle", names: ["\\middle"], props: { numArgs: 1, primitive: true }, handler: (e2, t2) => {
            const r5 = Jr(t2[0], e2);
            if (!e2.parser.leftrightDepth) throw new n("\\middle without preceding \\left", r5);
            return { type: "middle", mode: e2.parser.mode, delim: r5.text };
          }, htmlBuilder: (e2, t2) => {
            let r5;
            return "." === e2.delim ? r5 = St(t2, []) : (r5 = Vr(e2.delim, 1, t2, e2.mode, []), r5.isMiddle = { delim: e2.delim, options: t2 }), r5;
          }, mathmlBuilder: (e2, t2) => {
            const r5 = "\\vert" === e2.delim || "|" === e2.delim ? Ht("|", "text") : Ht(e2.delim, e2.mode), n2 = new Ct("mo", [r5]);
            return n2.setAttribute("fence", "true"), n2.setAttribute("lspace", "0.05em"), n2.setAttribute("rspace", "0.05em"), n2;
          } });
          const en = (e2, t2) => {
            const r5 = Ze(Mt(e2.body, t2), t2), n2 = e2.label.slice(1);
            let o2, s2, i2 = t2.sizeMultiplier;
            const l2 = m(e2.body);
            if ("sout" === n2) o2 = je(["stretchy", "sout"]), o2.height = t2.fontMetrics().defaultRuleThickness / i2, s2 = -0.5 * t2.fontMetrics().xHeight;
            else if ("phase" === n2) {
              const e3 = N({ number: 0.6, unit: "pt" }, t2), n3 = N({ number: 0.35, unit: "ex" }, t2);
              i2 /= t2.havingBaseSizing().sizeMultiplier;
              const l3 = r5.height + r5.depth + e3 + n3;
              r5.style.paddingLeft = O(l3 / 2 + e3);
              const c3 = Math.floor(1e3 * l3 * i2), h3 = "M400000 " + (a2 = c3) + " H0 L" + a2 / 2 + " 0 l65 45 L145 " + (a2 - 80) + " H400000z", m2 = new _([new $("phase", h3)], { width: "400em", height: O(c3 / 1e3), viewBox: "0 0 400000 " + c3, preserveAspectRatio: "xMinYMin slice" });
              o2 = We(["hide-tail"], [m2], t2), o2.style.height = O(l3), s2 = r5.depth + e3 + n3;
            } else {
              let i3, a3;
              /cancel/.test(n2) ? l2 || r5.classes.push("cancel-pad") : "angl" === n2 ? r5.classes.push("anglpad") : r5.classes.push("boxpad");
              let c3 = 0;
              /box/.test(n2) ? (c3 = Math.max(t2.fontMetrics().fboxrule, t2.minRuleThickness), i3 = t2.fontMetrics().fboxsep + ("colorbox" === n2 ? 0 : c3), a3 = i3) : "angl" === n2 ? (c3 = Math.max(t2.fontMetrics().defaultRuleThickness, t2.minRuleThickness), i3 = 4 * c3, a3 = Math.max(0, 0.25 - r5.depth)) : (i3 = l2 ? 0.2 : 0, a3 = i3), o2 = function(e3, t3, r6, n3, o3) {
                let s3;
                const i4 = e3.height + e3.depth + r6 + n3;
                if (/fbox|color|angl/.test(t3)) {
                  if (s3 = je(["stretchy", t3], [], o3), "fbox" === t3) {
                    const e4 = o3.color && o3.getColor();
                    e4 && (s3.style.borderColor = e4);
                  }
                } else {
                  const e4 = [];
                  /^[bx]cancel$/.test(t3) && e4.push(new Z({ x1: "0", y1: "0", x2: "100%", y2: "100%", "stroke-width": "0.046em" })), /^x?cancel$/.test(t3) && e4.push(new Z({ x1: "0", y1: "100%", x2: "100%", y2: "0", "stroke-width": "0.046em" }));
                  const r7 = new _(e4, { width: "100%", height: O(i4) });
                  s3 = We([], [r7], o3);
                }
                return s3.height = i4, s3.style.height = O(i4), s3;
              }(r5, n2, i3, a3, t2), /fbox|boxed|fcolorbox/.test(n2) ? (o2.style.borderStyle = "solid", o2.style.borderWidth = O(c3)) : "angl" === n2 && 0.049 !== c3 && (o2.style.borderTopWidth = O(c3), o2.style.borderRightWidth = O(c3)), s2 = r5.depth + a3, e2.backgroundColor && (o2.style.backgroundColor = e2.backgroundColor, e2.borderColor && (o2.style.borderColor = e2.borderColor));
            }
            var a2;
            let c2;
            if (e2.backgroundColor) c2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: o2, shift: s2 }, { type: "elem", elem: r5, shift: 0 }] });
            else {
              const e3 = /cancel|phase/.test(n2) ? ["svg-align"] : [];
              c2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: r5, shift: 0 }, { type: "elem", elem: o2, shift: s2, wrapperClasses: e3 }] });
            }
            return /cancel/.test(n2) && (c2.height = r5.height, c2.depth = r5.depth), /cancel/.test(n2) && !l2 ? je(["mord", "cancel-lap"], [c2], t2) : je(["mord"], [c2], t2);
          }, tn2 = (e2, t2) => {
            let r5;
            const n2 = new Ct(e2.label.includes("colorbox") ? "mpadded" : "menclose", [Vt(e2.body, t2)]);
            switch (e2.label) {
              case "\\cancel":
                n2.setAttribute("notation", "updiagonalstrike");
                break;
              case "\\bcancel":
                n2.setAttribute("notation", "downdiagonalstrike");
                break;
              case "\\phase":
                n2.setAttribute("notation", "phasorangle");
                break;
              case "\\sout":
                n2.setAttribute("notation", "horizontalstrike");
                break;
              case "\\fbox":
                n2.setAttribute("notation", "box");
                break;
              case "\\angl":
                n2.setAttribute("notation", "actuarial");
                break;
              case "\\fcolorbox":
              case "\\colorbox":
                if (r5 = t2.fontMetrics().fboxsep * t2.fontMetrics().ptPerEm, n2.setAttribute("width", "+" + 2 * r5 + "pt"), n2.setAttribute("height", "+" + 2 * r5 + "pt"), n2.setAttribute("lspace", r5 + "pt"), n2.setAttribute("voffset", r5 + "pt"), "\\fcolorbox" === e2.label) {
                  const r6 = Math.max(t2.fontMetrics().fboxrule, t2.minRuleThickness);
                  n2.setAttribute("style", "border: " + O(r6) + " solid " + e2.borderColor);
                }
                break;
              case "\\xcancel":
                n2.setAttribute("notation", "updiagonalstrike downdiagonalstrike");
            }
            return e2.backgroundColor && n2.setAttribute("mathbackground", e2.backgroundColor), n2;
          };
          mt({ type: "enclose", names: ["\\colorbox"], props: { numArgs: 2, allowedInText: true, argTypes: ["color", "hbox"] }, handler(e2, t2, r5) {
            let { parser: n2, funcName: o2 } = e2;
            const s2 = or(t2[0], "color-token").color, i2 = t2[1];
            return { type: "enclose", mode: n2.mode, label: o2, backgroundColor: s2, body: i2 };
          }, htmlBuilder: en, mathmlBuilder: tn2 }), mt({ type: "enclose", names: ["\\fcolorbox"], props: { numArgs: 3, allowedInText: true, argTypes: ["color", "color", "hbox"] }, handler(e2, t2, r5) {
            let { parser: n2, funcName: o2 } = e2;
            const s2 = or(t2[0], "color-token").color, i2 = or(t2[1], "color-token").color, l2 = t2[2];
            return { type: "enclose", mode: n2.mode, label: o2, backgroundColor: i2, borderColor: s2, body: l2 };
          }, htmlBuilder: en, mathmlBuilder: tn2 }), mt({ type: "enclose", names: ["\\fbox"], props: { numArgs: 1, argTypes: ["hbox"], allowedInText: true }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "enclose", mode: r5.mode, label: "\\fbox", body: t2[0] };
          } }), mt({ type: "enclose", names: ["\\cancel", "\\bcancel", "\\xcancel", "\\phase"], props: { numArgs: 1 }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0];
            return { type: "enclose", mode: r5.mode, label: n2, body: o2 };
          }, htmlBuilder: en, mathmlBuilder: tn2 }), mt({ type: "enclose", names: ["\\sout"], props: { numArgs: 1, allowedInText: true }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            "math" === r5.mode && r5.settings.reportNonstrict("mathVsSout", "LaTeX's \\sout works only in text mode");
            const o2 = t2[0];
            return { type: "enclose", mode: r5.mode, label: n2, body: o2 };
          }, htmlBuilder: en, mathmlBuilder: tn2 }), mt({ type: "enclose", names: ["\\angl"], props: { numArgs: 1, argTypes: ["hbox"], allowedInText: false }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "enclose", mode: r5.mode, label: "\\angl", body: t2[0] };
          } });
          const rn = {};
          function nn(e2) {
            let { type: t2, names: r5, props: n2, handler: o2, htmlBuilder: s2, mathmlBuilder: i2 } = e2;
            const l2 = { type: t2, numArgs: n2.numArgs || 0, allowedInText: false, numOptionalArgs: 0, handler: o2 };
            for (let e3 = 0; e3 < r5.length; ++e3) rn[r5[e3]] = l2;
            s2 && (ct[t2] = s2), i2 && (ht[t2] = i2);
          }
          const on = {};
          function sn(e2, t2) {
            on[e2] = t2;
          }
          class ln {
            constructor(e2, t2, r5) {
              this.lexer = void 0, this.start = void 0, this.end = void 0, this.lexer = e2, this.start = t2, this.end = r5;
            }
            static range(e2, t2) {
              return t2 ? e2 && e2.loc && t2.loc && e2.loc.lexer === t2.loc.lexer ? new ln(e2.loc.lexer, e2.loc.start, t2.loc.end) : null : e2 && e2.loc;
            }
          }
          class an {
            constructor(e2, t2) {
              this.text = void 0, this.loc = void 0, this.noexpand = void 0, this.treatAsRelax = void 0, this.text = e2, this.loc = t2;
            }
            range(e2, t2) {
              return new an(t2, ln.range(this, e2));
            }
          }
          function cn(e2) {
            const t2 = [];
            e2.consumeSpaces();
            let r5 = e2.fetch().text;
            for ("\\relax" === r5 && (e2.consume(), e2.consumeSpaces(), r5 = e2.fetch().text); "\\hline" === r5 || "\\hdashline" === r5; ) e2.consume(), t2.push("\\hdashline" === r5), e2.consumeSpaces(), r5 = e2.fetch().text;
            return t2;
          }
          const hn = (e2) => {
            if (!e2.parser.settings.displayMode) throw new n("{" + e2.envName + "} can be used only in display mode.");
          }, mn = /* @__PURE__ */ new Set(["gather", "gather*"]);
          function un(e2) {
            if (!e2.includes("ed")) return !e2.includes("*");
          }
          function pn(e2, t2, r5) {
            let { hskipBeforeAndAfter: o2, addJot: s2, cols: i2, arraystretch: l2, colSeparationType: a2, autoTag: c2, singleRow: h3, emptySingleRow: m2, maxNumCols: u2, leqno: p2 } = t2;
            if (e2.gullet.beginGroup(), h3 || e2.gullet.macros.set("\\cr", "\\\\\\relax"), !l2) {
              const t3 = e2.gullet.expandMacroAsText("\\arraystretch");
              if (null == t3) l2 = 1;
              else if (l2 = parseFloat(t3), !l2 || l2 < 0) throw new n("Invalid \\arraystretch: " + t3);
            }
            e2.gullet.beginGroup();
            let d2 = [];
            const g3 = [d2], f3 = [], b2 = [], y2 = null != c2 ? [] : void 0;
            function x2() {
              c2 && e2.gullet.macros.set("\\@eqnsw", "1", true);
            }
            function w2() {
              y2 && (e2.gullet.macros.get("\\df@tag") ? (y2.push(e2.subparse([new an("\\df@tag")])), e2.gullet.macros.set("\\df@tag", void 0, true)) : y2.push(Boolean(c2) && "1" === e2.gullet.macros.get("\\@eqnsw")));
            }
            for (x2(), b2.push(cn(e2)); ; ) {
              const t3 = e2.parseExpression(false, h3 ? "\\end" : "\\\\");
              e2.gullet.endGroup(), e2.gullet.beginGroup();
              let o3 = { type: "ordgroup", mode: e2.mode, body: t3 };
              r5 && (o3 = { type: "styling", mode: e2.mode, style: r5, resetFont: true, body: [o3] }), d2.push(o3);
              const s3 = e2.fetch().text;
              if ("&" === s3) {
                if (u2 && d2.length === u2) {
                  if (h3 || a2) throw new n("Too many tab characters: &", e2.nextToken);
                  e2.settings.reportNonstrict("textEnv", "Too few columns specified in the {array} column argument.");
                }
                e2.consume();
              } else {
                if ("\\end" === s3) {
                  w2(), 1 === d2.length && "styling" === o3.type && 1 === o3.body.length && "ordgroup" === o3.body[0].type && 0 === o3.body[0].body.length && (g3.length > 1 || !m2) && g3.pop(), b2.length < g3.length + 1 && b2.push([]);
                  break;
                }
                if ("\\\\" !== s3) throw new n("Expected & or \\\\ or \\cr or \\end", e2.nextToken);
                {
                  let t4;
                  e2.consume(), " " !== e2.gullet.future().text && (t4 = e2.parseSizeGroup(true)), f3.push(t4 ? t4.value : null), w2(), b2.push(cn(e2)), d2 = [], g3.push(d2), x2();
                }
              }
            }
            return e2.gullet.endGroup(), e2.gullet.endGroup(), { type: "array", mode: e2.mode, addJot: s2, arraystretch: l2, body: g3, cols: i2, rowGaps: f3, hskipBeforeAndAfter: o2, hLinesBeforeRow: b2, colSeparationType: a2, tags: y2, leqno: p2 };
          }
          function dn(e2) {
            return "d" === e2.slice(0, 1) ? "display" : "text";
          }
          const gn = function(e2, t2) {
            let r5, o2;
            const s2 = e2.body.length, i2 = e2.hLinesBeforeRow;
            let l2 = 0;
            const a2 = new Array(s2), c2 = [], h3 = Math.max(t2.fontMetrics().arrayRuleWidth, t2.minRuleThickness), m2 = 1 / t2.fontMetrics().ptPerEm;
            let u2 = 5 * m2;
            if (e2.colSeparationType && "small" === e2.colSeparationType) {
              u2 = t2.havingStyle(S3.SCRIPT).sizeMultiplier / t2.sizeMultiplier * 0.2778;
            }
            const p2 = "CD" === e2.colSeparationType ? N({ number: 3, unit: "ex" }, t2) : 12 * m2, d2 = 3 * m2, g3 = e2.arraystretch * p2, f3 = 0.7 * g3, b2 = 0.3 * g3;
            let y2 = 0;
            function x2(e3) {
              for (let t3 = 0; t3 < e3.length; ++t3) t3 > 0 && (y2 += 0.25), c2.push({ pos: y2, isDashed: e3[t3] });
            }
            for (x2(i2[0]), r5 = 0; r5 < e2.body.length; ++r5) {
              const n2 = e2.body[r5];
              let s3 = f3, c3 = b2;
              l2 < n2.length && (l2 = n2.length);
              const h4 = { cells: new Array(n2.length), height: 0, depth: 0, pos: 0 };
              for (o2 = 0; o2 < n2.length; ++o2) {
                const e3 = Mt(n2[o2], t2);
                c3 < e3.depth && (c3 = e3.depth), s3 < e3.height && (s3 = e3.height), h4.cells[o2] = e3;
              }
              const m3 = e2.rowGaps[r5];
              let u3 = 0;
              m3 && (u3 = N(m3, t2), u3 > 0 && (u3 += b2, c3 < u3 && (c3 = u3), u3 = 0)), e2.addJot && r5 < e2.body.length - 1 && (c3 += d2), h4.height = s3, h4.depth = c3, y2 += s3, h4.pos = y2, y2 += c3 + u3, a2[r5] = h4, x2(i2[r5 + 1]);
            }
            const w2 = y2 / 2 + t2.fontMetrics().axisHeight, v2 = e2.cols || [], k2 = [];
            let z2, M3;
            const A2 = [];
            if (e2.tags && e2.tags.some((e3) => e3)) for (r5 = 0; r5 < s2; ++r5) {
              const n2 = a2[r5], o3 = n2.pos - w2, s3 = e2.tags[r5];
              let i3;
              i3 = true === s3 ? je(["eqn-num"], [], t2) : je([], false === s3 ? [] : xt(s3, t2, true), t2), i3.depth = n2.depth, i3.height = n2.height, A2.push({ type: "elem", elem: i3, shift: o3 });
            }
            for (o2 = 0, M3 = 0; o2 < l2 || M3 < v2.length; ++o2, ++M3) {
              var T2;
              let i3, c3 = v2[M3], m3 = true;
              for (; "separator" === (null == (B2 = c3) ? void 0 : B2.type); ) {
                var B2;
                if (m3 || (z2 = je(["arraycolsep"], []), z2.style.width = O(t2.fontMetrics().doubleRuleSep), k2.push(z2)), "|" !== c3.separator && ":" !== c3.separator) throw new n("Invalid separator type: " + c3.separator);
                {
                  const e3 = "|" === c3.separator ? "solid" : "dashed", r6 = je(["vertical-separator"], [], t2);
                  r6.style.height = O(y2), r6.style.borderRightWidth = O(h3), r6.style.borderRightStyle = e3, r6.style.margin = "0 " + O(-h3 / 2);
                  const n2 = y2 - w2;
                  n2 && (r6.style.verticalAlign = O(-n2)), k2.push(r6);
                }
                M3++, c3 = v2[M3], m3 = false;
              }
              if (o2 >= l2) continue;
              var C3, q2;
              if (o2 > 0 || e2.hskipBeforeAndAfter) i3 = null != (C3 = null == (q2 = c3) ? void 0 : q2.pregap) ? C3 : u2, 0 !== i3 && (z2 = je(["arraycolsep"], []), z2.style.width = O(i3), k2.push(z2));
              const p3 = [];
              for (r5 = 0; r5 < s2; ++r5) {
                const e3 = a2[r5], t3 = e3.cells[o2];
                if (!t3) continue;
                const n2 = e3.pos - w2;
                t3.depth = e3.depth, t3.height = e3.height, p3.push({ type: "elem", elem: t3, shift: n2 });
              }
              const d3 = Ke({ positionType: "individualShift", children: p3 }), g4 = je(["col-align-" + ((null == (T2 = c3) ? void 0 : T2.align) || "c")], [d3]);
              var I2, R2;
              if (k2.push(g4), o2 < l2 - 1 || e2.hskipBeforeAndAfter) i3 = null != (I2 = null == (R2 = c3) ? void 0 : R2.postgap) ? I2 : u2, 0 !== i3 && (z2 = je(["arraycolsep"], []), z2.style.width = O(i3), k2.push(z2));
            }
            let E2 = je(["mtable"], k2);
            if (c2.length > 0) {
              const e3 = _e("hline", t2, h3), r6 = _e("hdashline", t2, h3), n2 = [{ type: "elem", elem: E2, shift: 0 }];
              for (; c2.length > 0; ) {
                const t3 = c2.pop(), o3 = t3.pos - w2;
                t3.isDashed ? n2.push({ type: "elem", elem: r6, shift: o3 }) : n2.push({ type: "elem", elem: e3, shift: o3 });
              }
              E2 = Ke({ positionType: "individualShift", children: n2 });
            }
            if (0 === A2.length) return je(["mord"], [E2], t2);
            {
              const e3 = Ke({ positionType: "individualShift", children: A2 }), r6 = je(["tag"], [e3], t2);
              return $e([E2, r6]);
            }
          }, fn = { c: "center ", l: "left ", r: "right " }, bn = function(e2, t2) {
            const r5 = [], n2 = new Ct("mtd", [], ["mtr-glue"]), o2 = new Ct("mtd", [], ["mml-eqn-num"]);
            for (let s3 = 0; s3 < e2.body.length; s3++) {
              const i3 = e2.body[s3], l3 = [];
              for (let e3 = 0; e3 < i3.length; e3++) l3.push(new Ct("mtd", [Vt(i3[e3], t2)]));
              e2.tags && e2.tags[s3] && (l3.unshift(n2), l3.push(n2), e2.leqno ? l3.unshift(o2) : l3.push(o2)), r5.push(new Ct("mtr", l3));
            }
            let s2 = new Ct("mtable", r5);
            const i2 = 0.5 === e2.arraystretch ? 0.1 : 0.16 + e2.arraystretch - 1 + (e2.addJot ? 0.09 : 0);
            s2.setAttribute("rowspacing", O(i2));
            let l2 = "", a2 = "";
            if (e2.cols && e2.cols.length > 0) {
              const t3 = e2.cols;
              let r6 = "", n3 = false, o3 = 0, i3 = t3.length;
              "separator" === t3[0].type && (l2 += "top ", o3 = 1), "separator" === t3[t3.length - 1].type && (l2 += "bottom ", i3 -= 1);
              for (let e3 = o3; e3 < i3; e3++) {
                const o4 = t3[e3];
                "align" === o4.type ? (a2 += fn[o4.align], n3 && (r6 += "none "), n3 = true) : "separator" === o4.type && n3 && (r6 += "|" === o4.separator ? "solid " : "dashed ", n3 = false);
              }
              s2.setAttribute("columnalign", a2.trim()), /[sd]/.test(r6) && s2.setAttribute("columnlines", r6.trim());
            }
            if ("align" === e2.colSeparationType) {
              const t3 = e2.cols || [];
              let r6 = "";
              for (let e3 = 1; e3 < t3.length; e3++) r6 += e3 % 2 ? "0em " : "1em ";
              s2.setAttribute("columnspacing", r6.trim());
            } else "alignat" === e2.colSeparationType || "gather" === e2.colSeparationType ? s2.setAttribute("columnspacing", "0em") : "small" === e2.colSeparationType ? s2.setAttribute("columnspacing", "0.2778em") : "CD" === e2.colSeparationType ? s2.setAttribute("columnspacing", "0.5em") : s2.setAttribute("columnspacing", "1em");
            let c2 = "";
            const h3 = e2.hLinesBeforeRow;
            l2 += h3[0].length > 0 ? "left " : "", l2 += h3[h3.length - 1].length > 0 ? "right " : "";
            for (let e3 = 1; e3 < h3.length - 1; e3++) c2 += 0 === h3[e3].length ? "none " : h3[e3][0] ? "dashed " : "solid ";
            return /[sd]/.test(c2) && s2.setAttribute("rowlines", c2.trim()), "" !== l2 && (s2 = new Ct("menclose", [s2]), s2.setAttribute("notation", l2.trim())), e2.arraystretch && e2.arraystretch < 1 && (s2 = new Ct("mstyle", [s2]), s2.setAttribute("scriptlevel", "1")), s2;
          }, yn = function(e2, t2) {
            e2.envName.includes("ed") || hn(e2);
            const r5 = [], o2 = e2.envName.includes("at") ? "alignat" : "align", s2 = "split" === e2.envName, i2 = pn(e2.parser, { cols: r5, addJot: true, autoTag: s2 ? void 0 : un(e2.envName), emptySingleRow: true, colSeparationType: o2, maxNumCols: s2 ? 2 : void 0, leqno: e2.parser.settings.leqno }, "display");
            let l2 = 0, a2 = 0;
            const c2 = { type: "ordgroup", mode: e2.mode, body: [] };
            if (t2[0] && "ordgroup" === t2[0].type) {
              let e3 = "";
              for (let r6 = 0; r6 < t2[0].body.length; r6++) {
                e3 += or(t2[0].body[r6], "textord").text;
              }
              l2 = Number(e3), a2 = 2 * l2;
            }
            const h3 = !a2;
            i2.body.forEach(function(e3) {
              for (let t3 = 1; t3 < e3.length; t3 += 2) {
                const r6 = or(e3[t3], "styling");
                or(r6.body[0], "ordgroup").body.unshift(c2);
              }
              if (h3) a2 < e3.length && (a2 = e3.length);
              else {
                const t3 = e3.length / 2;
                if (l2 < t3) throw new n("Too many math in a row: expected " + l2 + ", but got " + t3, e3[0]);
              }
            });
            for (let e3 = 0; e3 < a2; ++e3) {
              let t3 = "r", n2 = 0;
              e3 % 2 == 1 ? t3 = "l" : e3 > 0 && h3 && (n2 = 1), r5[e3] = { type: "align", align: t3, pregap: n2, postgap: 0 };
            }
            return i2.colSeparationType = h3 ? "align" : "alignat", i2;
          };
          nn({ type: "array", names: ["array", "darray"], props: { numArgs: 1 }, handler(e2, t2) {
            const r5 = (ir(t2[0]) ? [t2[0]] : or(t2[0], "ordgroup").body).map(function(e3) {
              const t3 = sr(e3).text;
              if ("lcr".includes(t3)) return { type: "align", align: t3 };
              if ("|" === t3) return { type: "separator", separator: "|" };
              if (":" === t3) return { type: "separator", separator: ":" };
              throw new n("Unknown column alignment: " + t3, e3);
            }), o2 = { cols: r5, hskipBeforeAndAfter: true, maxNumCols: r5.length };
            return pn(e2.parser, o2, dn(e2.envName));
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["matrix", "pmatrix", "bmatrix", "Bmatrix", "vmatrix", "Vmatrix", "matrix*", "pmatrix*", "bmatrix*", "Bmatrix*", "vmatrix*", "Vmatrix*"], props: { numArgs: 0 }, handler(e2) {
            const t2 = { matrix: null, pmatrix: ["(", ")"], bmatrix: ["[", "]"], Bmatrix: ["\\{", "\\}"], vmatrix: ["|", "|"], Vmatrix: ["\\Vert", "\\Vert"] }[e2.envName.replace("*", "")];
            let r5 = "c";
            const o2 = { hskipBeforeAndAfter: false, cols: [{ type: "align", align: r5 }] };
            if ("*" === e2.envName.charAt(e2.envName.length - 1)) {
              const t3 = e2.parser;
              if (t3.consumeSpaces(), "[" === t3.fetch().text) {
                if (t3.consume(), t3.consumeSpaces(), r5 = t3.fetch().text, !"lcr".includes(r5)) throw new n("Expected l or c or r", t3.nextToken);
                t3.consume(), t3.consumeSpaces(), t3.expect("]"), t3.consume(), o2.cols = [{ type: "align", align: r5 }];
              }
            }
            const s2 = pn(e2.parser, o2, dn(e2.envName)), i2 = Math.max(0, ...s2.body.map((e3) => e3.length));
            return s2.cols = new Array(i2).fill({ type: "align", align: r5 }), t2 ? { type: "leftright", mode: e2.mode, body: [s2], left: t2[0], right: t2[1], rightColor: void 0 } : s2;
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["smallmatrix"], props: { numArgs: 0 }, handler(e2) {
            const t2 = pn(e2.parser, { arraystretch: 0.5 }, "script");
            return t2.colSeparationType = "small", t2;
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["subarray"], props: { numArgs: 1 }, handler(e2, t2) {
            const r5 = (ir(t2[0]) ? [t2[0]] : or(t2[0], "ordgroup").body).map(function(e3) {
              const t3 = sr(e3).text;
              if ("lc".includes(t3)) return { type: "align", align: t3 };
              throw new n("Unknown column alignment: " + t3, e3);
            });
            if (r5.length > 1) throw new n("{subarray} can contain only one column");
            const o2 = { cols: r5, hskipBeforeAndAfter: false, arraystretch: 0.5 }, s2 = pn(e2.parser, o2, "script");
            if (s2.body.length > 0 && s2.body[0].length > 1) throw new n("{subarray} can contain only one column");
            return s2;
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["cases", "dcases", "rcases", "drcases"], props: { numArgs: 0 }, handler(e2) {
            const t2 = pn(e2.parser, { arraystretch: 1.2, cols: [{ type: "align", align: "l", pregap: 0, postgap: 1 }, { type: "align", align: "l", pregap: 0, postgap: 0 }] }, dn(e2.envName));
            return { type: "leftright", mode: e2.mode, body: [t2], left: e2.envName.includes("r") ? "." : "\\{", right: e2.envName.includes("r") ? "\\}" : ".", rightColor: void 0 };
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["align", "align*", "aligned", "split"], props: { numArgs: 0 }, handler: yn, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["gathered", "gather", "gather*"], props: { numArgs: 0 }, handler(e2) {
            mn.has(e2.envName) && hn(e2);
            const t2 = { cols: [{ type: "align", align: "c" }], addJot: true, colSeparationType: "gather", autoTag: un(e2.envName), emptySingleRow: true, leqno: e2.parser.settings.leqno };
            return pn(e2.parser, t2, "display");
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["alignat", "alignat*", "alignedat"], props: { numArgs: 1 }, handler: yn, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["equation", "equation*"], props: { numArgs: 0 }, handler(e2) {
            hn(e2);
            const t2 = { autoTag: un(e2.envName), emptySingleRow: true, singleRow: true, maxNumCols: 1, leqno: e2.parser.settings.leqno };
            return pn(e2.parser, t2, "display");
          }, htmlBuilder: gn, mathmlBuilder: bn }), nn({ type: "array", names: ["CD"], props: { numArgs: 0 }, handler(e2) {
            return hn(e2), function(e3) {
              const t2 = [];
              for (e3.gullet.beginGroup(), e3.gullet.macros.set("\\cr", "\\\\\\relax"), e3.gullet.beginGroup(); ; ) {
                t2.push(e3.parseExpression(false, "\\\\")), e3.gullet.endGroup(), e3.gullet.beginGroup();
                const r6 = e3.fetch().text;
                if ("&" !== r6 && "\\\\" !== r6) {
                  if ("\\end" === r6) {
                    0 === t2[t2.length - 1].length && t2.pop();
                    break;
                  }
                  throw new n("Expected \\\\ or \\cr or \\end", e3.nextToken);
                }
                e3.consume();
              }
              let r5 = [];
              const o2 = [r5];
              for (let s2 = 0; s2 < t2.length; s2++) {
                const i2 = t2[s2];
                let l2 = fr();
                for (let t3 = 0; t3 < i2.length; t3++) if (br(i2[t3])) {
                  r5.push(l2), t3 += 1;
                  const o3 = sr(i2[t3]).text, s3 = new Array(2);
                  if (s3[0] = { type: "ordgroup", mode: "math", body: [] }, s3[1] = { type: "ordgroup", mode: "math", body: [] }, "=|.".includes(o3)) ;
                  else {
                    if (!"<>AV".includes(o3)) throw new n('Expected one of "<>AV=|." after @', i2[t3]);
                    for (let e4 = 0; e4 < 2; e4++) {
                      let r6 = true;
                      for (let l3 = t3 + 1; l3 < i2.length; l3++) {
                        if (yr(i2[l3], o3)) {
                          r6 = false, t3 = l3;
                          break;
                        }
                        if (br(i2[l3])) throw new n("Missing a " + o3 + " character to complete a CD arrow.", i2[l3]);
                        s3[e4].body.push(i2[l3]);
                      }
                      if (r6) throw new n("Missing a " + o3 + " character to complete a CD arrow.", i2[t3]);
                    }
                  }
                  const a2 = { type: "styling", body: [xr(o3, s3, e3)], mode: "math", style: "display", resetFont: true };
                  r5.push(a2), l2 = fr();
                } else l2.body.push(i2[t3]);
                s2 % 2 == 0 ? r5.push(l2) : r5.shift(), r5 = [], o2.push(r5);
              }
              return e3.gullet.endGroup(), e3.gullet.endGroup(), { type: "array", mode: "math", body: o2, arraystretch: 1, addJot: true, rowGaps: [null], cols: new Array(o2[0].length).fill({ type: "align", align: "c", pregap: 0.25, postgap: 0.25 }), colSeparationType: "CD", hLinesBeforeRow: new Array(o2.length + 1).fill([]) };
            }(e2.parser);
          }, htmlBuilder: gn, mathmlBuilder: bn }), sn("\\nonumber", "\\gdef\\@eqnsw{0}"), sn("\\notag", "\\nonumber"), mt({ type: "text", names: ["\\hline", "\\hdashline"], props: { numArgs: 0, allowedInText: true, allowedInMath: true }, handler(e2, t2) {
            throw new n(e2.funcName + " valid only within array environment");
          } });
          var xn = rn;
          mt({ type: "environment", names: ["\\begin", "\\end"], props: { numArgs: 1, argTypes: ["text"] }, handler(e2, t2) {
            let { parser: r5, funcName: o2 } = e2;
            const s2 = t2[0];
            if ("ordgroup" !== s2.type) throw new n("Invalid environment name", s2);
            let i2 = "";
            for (let e3 = 0; e3 < s2.body.length; ++e3) i2 += or(s2.body[e3], "textord").text;
            if ("\\begin" === o2) {
              if (!xn.hasOwnProperty(i2)) throw new n("No such environment: " + i2, s2);
              const e3 = xn[i2], { args: t3, optArgs: o3 } = r5.parseArguments("\\begin{" + i2 + "}", e3), l2 = { mode: r5.mode, envName: i2, parser: r5 }, a2 = e3.handler(l2, t3, o3);
              r5.expect("\\end", false);
              const c2 = r5.nextToken, h3 = or(r5.parseFunction(), "environment");
              if (h3.name !== i2) throw new n("Mismatch: \\begin{" + i2 + "} matched by \\end{" + h3.name + "}", c2);
              return a2;
            }
            return { type: "environment", mode: r5.mode, name: i2, nameGroup: s2 };
          } });
          const wn = (e2, t2) => {
            const r5 = e2.font, n2 = t2.withFont(r5);
            return Mt(e2.body, n2);
          }, vn = (e2, t2) => {
            const r5 = e2.font, n2 = t2.withFont(r5);
            return Vt(e2.body, n2);
          }, kn = { "\\Bbb": "\\mathbb", "\\bold": "\\mathbf", "\\frak": "\\mathfrak" };
          mt({ type: "font", names: ["\\mathrm", "\\mathit", "\\mathbf", "\\mathnormal", "\\mathsfit", "\\mathbb", "\\mathcal", "\\mathfrak", "\\mathscr", "\\mathsf", "\\mathtt", "\\Bbb", "\\bold", "\\frak"], props: { numArgs: 1, allowedInArgument: true }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = pt(t2[0]);
            let s2 = n2;
            return s2 in kn && (s2 = kn[s2]), { type: "font", mode: r5.mode, font: s2.slice(1), body: o2 };
          }, htmlBuilder: wn, mathmlBuilder: vn }), mt({ type: "mclass", names: ["\\boldsymbol", "\\bm"], props: { numArgs: 1 }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            const n2 = t2[0];
            return { type: "mclass", mode: r5.mode, mclass: dr(n2), body: [{ type: "font", mode: r5.mode, font: "boldsymbol", body: n2 }], isCharacterBox: m(n2) };
          } }), mt({ type: "font", names: ["\\rm", "\\sf", "\\tt", "\\bf", "\\it", "\\cal"], props: { numArgs: 0, allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2, breakOnTokenText: o2 } = e2;
            const { mode: s2 } = r5, i2 = r5.parseExpression(true, o2);
            return { type: "font", mode: s2, font: "math" + n2.slice(1), body: { type: "ordgroup", mode: r5.mode, body: i2 } };
          }, htmlBuilder: wn, mathmlBuilder: vn });
          const zn = (e2, t2) => {
            if (!t2) return e2;
            return { type: "styling", mode: e2.mode, style: t2, body: [e2] };
          };
          mt({ type: "genfrac", names: ["\\cfrac", "\\dfrac", "\\frac", "\\tfrac", "\\dbinom", "\\binom", "\\tbinom", "\\\\atopfrac", "\\\\bracefrac", "\\\\brackfrac"], props: { numArgs: 2, allowedInArgument: true }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0], s2 = t2[1];
            let i2, l2 = null, a2 = null;
            switch (n2) {
              case "\\cfrac":
              case "\\dfrac":
              case "\\frac":
              case "\\tfrac":
                i2 = true;
                break;
              case "\\\\atopfrac":
                i2 = false;
                break;
              case "\\dbinom":
              case "\\binom":
              case "\\tbinom":
                i2 = false, l2 = "(", a2 = ")";
                break;
              case "\\\\bracefrac":
                i2 = false, l2 = "\\{", a2 = "\\}";
                break;
              case "\\\\brackfrac":
                i2 = false, l2 = "[", a2 = "]";
                break;
              default:
                throw new Error("Unrecognized genfrac command");
            }
            const c2 = "\\cfrac" === n2;
            let h3 = null;
            return c2 || n2.startsWith("\\d") ? h3 = "display" : n2.startsWith("\\t") && (h3 = "text"), zn({ type: "genfrac", mode: r5.mode, numer: o2, denom: s2, continued: c2, hasBarLine: i2, leftDelim: l2, rightDelim: a2, barSize: null }, h3);
          }, htmlBuilder: (e2, t2) => {
            const r5 = t2.style, n2 = r5.fracNum(), o2 = r5.fracDen();
            let s2;
            s2 = t2.havingStyle(n2);
            const i2 = Mt(e2.numer, s2, t2);
            if (e2.continued) {
              const e3 = 8.5 / t2.fontMetrics().ptPerEm, r6 = 3.5 / t2.fontMetrics().ptPerEm;
              i2.height = i2.height < e3 ? e3 : i2.height, i2.depth = i2.depth < r6 ? r6 : i2.depth;
            }
            s2 = t2.havingStyle(o2);
            const l2 = Mt(e2.denom, s2, t2);
            let a2, c2, h3, m2, u2, p2, d2, g3, f3, b2;
            if (e2.hasBarLine ? (e2.barSize ? (c2 = N(e2.barSize, t2), a2 = _e("frac-line", t2, c2)) : a2 = _e("frac-line", t2), c2 = a2.height, h3 = a2.height) : (a2 = null, c2 = 0, h3 = t2.fontMetrics().defaultRuleThickness), r5.size === S3.DISPLAY.size ? (m2 = t2.fontMetrics().num1, u2 = c2 > 0 ? 3 * h3 : 7 * h3, p2 = t2.fontMetrics().denom1) : (c2 > 0 ? (m2 = t2.fontMetrics().num2, u2 = h3) : (m2 = t2.fontMetrics().num3, u2 = 3 * h3), p2 = t2.fontMetrics().denom2), a2) {
              const e3 = t2.fontMetrics().axisHeight;
              m2 - i2.depth - (e3 + 0.5 * c2) < u2 && (m2 += u2 - (m2 - i2.depth - (e3 + 0.5 * c2))), e3 - 0.5 * c2 - (l2.height - p2) < u2 && (p2 += u2 - (e3 - 0.5 * c2 - (l2.height - p2)));
              d2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: l2, shift: p2 }, { type: "elem", elem: a2, shift: -(e3 - 0.5 * c2) }, { type: "elem", elem: i2, shift: -m2 }] });
            } else {
              const e3 = m2 - i2.depth - (l2.height - p2);
              e3 < u2 && (m2 += 0.5 * (u2 - e3), p2 += 0.5 * (u2 - e3)), d2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: l2, shift: p2 }, { type: "elem", elem: i2, shift: -m2 }] });
            }
            return s2 = t2.havingStyle(r5), d2.height *= s2.sizeMultiplier / t2.sizeMultiplier, d2.depth *= s2.sizeMultiplier / t2.sizeMultiplier, g3 = r5.size === S3.DISPLAY.size ? t2.fontMetrics().delim1 : r5.size === S3.SCRIPTSCRIPT.size ? t2.havingStyle(S3.SCRIPT).fontMetrics().delim2 : t2.fontMetrics().delim2, f3 = null == e2.leftDelim ? St(t2, ["mopen"]) : Wr(e2.leftDelim, g3, true, t2.havingStyle(r5), e2.mode, ["mopen"]), b2 = e2.continued ? je([]) : null == e2.rightDelim ? St(t2, ["mclose"]) : Wr(e2.rightDelim, g3, true, t2.havingStyle(r5), e2.mode, ["mclose"]), je(["mord"].concat(s2.sizingClasses(t2)), [f3, je(["mfrac"], [d2]), b2], t2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = new Ct("mfrac", [Vt(e2.numer, t2), Vt(e2.denom, t2)]);
            if (e2.hasBarLine) {
              if (e2.barSize) {
                const n2 = N(e2.barSize, t2);
                r5.setAttribute("linethickness", O(n2));
              }
            } else r5.setAttribute("linethickness", "0px");
            if (null != e2.leftDelim || null != e2.rightDelim) {
              const t3 = [];
              if (null != e2.leftDelim) {
                const r6 = new Ct("mo", [new qt(e2.leftDelim.replace("\\", ""))]);
                r6.setAttribute("fence", "true"), t3.push(r6);
              }
              if (t3.push(r5), null != e2.rightDelim) {
                const r6 = new Ct("mo", [new qt(e2.rightDelim.replace("\\", ""))]);
                r6.setAttribute("fence", "true"), t3.push(r6);
              }
              return Nt(t3);
            }
            return r5;
          } }), mt({ type: "infix", names: ["\\over", "\\choose", "\\atop", "\\brace", "\\brack"], props: { numArgs: 0, infix: true }, handler(e2) {
            let t2, { parser: r5, funcName: n2, token: o2 } = e2;
            switch (n2) {
              case "\\over":
                t2 = "\\frac";
                break;
              case "\\choose":
                t2 = "\\binom";
                break;
              case "\\atop":
                t2 = "\\\\atopfrac";
                break;
              case "\\brace":
                t2 = "\\\\bracefrac";
                break;
              case "\\brack":
                t2 = "\\\\brackfrac";
                break;
              default:
                throw new Error("Unrecognized infix genfrac command");
            }
            return { type: "infix", mode: r5.mode, replaceWith: t2, token: o2 };
          } });
          const Sn = ["display", "text", "script", "scriptscript"], Mn = function(e2) {
            let t2 = null;
            return e2.length > 0 && (t2 = e2, t2 = "." === t2 ? null : t2), t2;
          };
          mt({ type: "genfrac", names: ["\\genfrac"], props: { numArgs: 6, allowedInArgument: true, argTypes: ["math", "math", "size", "text", "math", "math"] }, handler(e2, t2) {
            let { parser: r5 } = e2;
            const n2 = t2[4], o2 = t2[5], s2 = pt(t2[0]), i2 = "atom" === s2.type && "open" === s2.family ? Mn(s2.text) : null, l2 = pt(t2[1]), a2 = "atom" === l2.type && "close" === l2.family ? Mn(l2.text) : null, c2 = or(t2[2], "size");
            let h3, m2 = null;
            c2.isBlank ? h3 = true : (m2 = c2.value, h3 = m2.number > 0);
            let u2 = null, p2 = t2[3];
            if ("ordgroup" === p2.type) {
              if (p2.body.length > 0) {
                const e3 = or(p2.body[0], "textord");
                u2 = Sn[Number(e3.text)];
              }
            } else p2 = or(p2, "textord"), u2 = Sn[Number(p2.text)];
            return zn({ type: "genfrac", mode: r5.mode, numer: n2, denom: o2, continued: false, hasBarLine: h3, barSize: m2, leftDelim: i2, rightDelim: a2 }, u2);
          } }), mt({ type: "infix", names: ["\\above"], props: { numArgs: 1, argTypes: ["size"], infix: true }, handler(e2, t2) {
            let { parser: r5, funcName: n2, token: o2 } = e2;
            return { type: "infix", mode: r5.mode, replaceWith: "\\\\abovefrac", size: or(t2[0], "size").value, token: o2 };
          } }), mt({ type: "genfrac", names: ["\\\\abovefrac"], props: { numArgs: 3, argTypes: ["math", "size", "math"] }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0], s2 = or(t2[1], "infix").size;
            if (!s2) throw new Error("\\\\abovefrac expected size, but got " + String(s2));
            const i2 = t2[2], l2 = s2.number > 0;
            return { type: "genfrac", mode: r5.mode, numer: o2, denom: i2, continued: false, hasBarLine: l2, barSize: s2, leftDelim: null, rightDelim: null };
          } });
          const An = (e2, t2) => {
            const r5 = t2.style;
            let n2, o2;
            "supsub" === e2.type ? (n2 = e2.sup ? Mt(e2.sup, t2.havingStyle(r5.sup()), t2) : Mt(e2.sub, t2.havingStyle(r5.sub()), t2), o2 = or(e2.base, "horizBrace")) : o2 = or(e2, "horizBrace");
            const s2 = Mt(o2.base, t2.havingBaseStyle(S3.DISPLAY)), i2 = tr2(o2, t2);
            let l2;
            if (l2 = o2.isOver ? Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: s2 }, { type: "kern", size: 0.1 }, { type: "elem", elem: i2, wrapperClasses: ["svg-align"] }] }) : Ke({ positionType: "bottom", positionData: s2.depth + 0.1 + i2.height, children: [{ type: "elem", elem: i2, wrapperClasses: ["svg-align"] }, { type: "kern", size: 0.1 }, { type: "elem", elem: s2 }] }), n2) {
              const e3 = je(["minner", o2.isOver ? "mover" : "munder"], [l2], t2);
              l2 = o2.isOver ? Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: e3 }, { type: "kern", size: 0.2 }, { type: "elem", elem: n2 }] }) : Ke({ positionType: "bottom", positionData: e3.depth + 0.2 + n2.height + n2.depth, children: [{ type: "elem", elem: n2 }, { type: "kern", size: 0.2 }, { type: "elem", elem: e3 }] });
            }
            return je(["minner", o2.isOver ? "mover" : "munder"], [l2], t2);
          };
          mt({ type: "horizBrace", names: ["\\overbrace", "\\underbrace", "\\overbracket", "\\underbracket"], props: { numArgs: 1 }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            return { type: "horizBrace", mode: r5.mode, label: n2, isOver: n2.includes("\\over"), base: t2[0] };
          }, htmlBuilder: An, mathmlBuilder: (e2, t2) => {
            const r5 = Jt(e2.label);
            return new Ct(e2.isOver ? "mover" : "munder", [Vt(e2.base, t2), r5]);
          } }), mt({ type: "href", names: ["\\href"], props: { numArgs: 2, argTypes: ["url", "original"], allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            const n2 = t2[1], o2 = or(t2[0], "url").url;
            return r5.settings.isTrusted({ command: "\\href", url: o2 }) ? { type: "href", mode: r5.mode, href: o2, body: dt(n2) } : r5.formatUnsupportedCmd("\\href");
          }, htmlBuilder: (e2, t2) => {
            const r5 = xt(e2.body, t2, false);
            return function(e3, t3, r6, n2) {
              const o2 = new X(e3, t3, r6, n2);
              return Ye(o2), o2;
            }(e2.href, [], r5, t2);
          }, mathmlBuilder: (e2, t2) => {
            let r5 = Ft(e2.body, t2);
            return r5 instanceof Ct || (r5 = new Ct("mrow", [r5])), r5.setAttribute("href", e2.href), r5;
          } }), mt({ type: "href", names: ["\\url"], props: { numArgs: 1, argTypes: ["url"], allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            const n2 = or(t2[0], "url").url;
            if (!r5.settings.isTrusted({ command: "\\url", url: n2 })) return r5.formatUnsupportedCmd("\\url");
            const o2 = [];
            for (let e3 = 0; e3 < n2.length; e3++) {
              let t3 = n2[e3];
              "~" === t3 && (t3 = "\\textasciitilde"), o2.push({ type: "textord", mode: "text", text: t3 });
            }
            const s2 = { type: "text", mode: r5.mode, font: "\\texttt", body: o2 };
            return { type: "href", mode: r5.mode, href: n2, body: dt(s2) };
          } }), mt({ type: "hbox", names: ["\\hbox"], props: { numArgs: 1, argTypes: ["text"], allowedInText: true, primitive: true }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "hbox", mode: r5.mode, body: dt(t2[0]) };
          }, htmlBuilder(e2, t2) {
            const r5 = xt(e2.body, t2.withFont(""), false);
            return $e(r5);
          }, mathmlBuilder(e2, t2) {
            return new Ct("mrow", Pt(e2.body, t2.withFont("")));
          } }), mt({ type: "html", names: ["\\htmlClass", "\\htmlId", "\\htmlStyle", "\\htmlData"], props: { numArgs: 2, argTypes: ["raw", "original"], allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5, funcName: o2, token: s2 } = e2;
            const i2 = or(t2[0], "raw").string, l2 = t2[1];
            let a2;
            r5.settings.strict && r5.settings.reportNonstrict("htmlExtension", "HTML extension is disabled on strict mode");
            const c2 = {};
            switch (o2) {
              case "\\htmlClass":
                c2.class = i2, a2 = { command: "\\htmlClass", class: i2 };
                break;
              case "\\htmlId":
                c2.id = i2, a2 = { command: "\\htmlId", id: i2 };
                break;
              case "\\htmlStyle":
                c2.style = i2, a2 = { command: "\\htmlStyle", style: i2 };
                break;
              case "\\htmlData": {
                const e3 = i2.split(",");
                for (let t3 = 0; t3 < e3.length; t3++) {
                  const r6 = e3[t3], o3 = r6.indexOf("=");
                  if (o3 < 0) throw new n("\\htmlData key/value '" + r6 + "' missing equals sign");
                  const s3 = r6.slice(0, o3), i3 = r6.slice(o3 + 1);
                  c2["data-" + s3.trim()] = i3;
                }
                a2 = { command: "\\htmlData", attributes: c2 };
                break;
              }
              default:
                throw new Error("Unrecognized html command");
            }
            return r5.settings.isTrusted(a2) ? { type: "html", mode: r5.mode, attributes: c2, body: dt(l2) } : r5.formatUnsupportedCmd(o2);
          }, htmlBuilder: (e2, t2) => {
            const r5 = xt(e2.body, t2, false), n2 = ["enclosing"];
            e2.attributes.class && n2.push(...e2.attributes.class.trim().split(/\s+/));
            const o2 = je(n2, r5, t2);
            for (const t3 in e2.attributes) "class" !== t3 && e2.attributes.hasOwnProperty(t3) && o2.setAttribute(t3, e2.attributes[t3]);
            return o2;
          }, mathmlBuilder: (e2, t2) => Ft(e2.body, t2) }), mt({ type: "htmlmathml", names: ["\\html@mathml"], props: { numArgs: 2, allowedInArgument: true, allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            return { type: "htmlmathml", mode: r5.mode, html: dt(t2[0]), mathml: dt(t2[1]) };
          }, htmlBuilder: (e2, t2) => {
            const r5 = xt(e2.html, t2, false);
            return $e(r5);
          }, mathmlBuilder: (e2, t2) => Ft(e2.mathml, t2) });
          const Tn = function(e2) {
            if (/^[-+]? *(\d+(\.\d*)?|\.\d+)$/.test(e2)) return { number: +e2, unit: "bp" };
            {
              const t2 = /([-+]?) *(\d+(?:\.\d*)?|\.\d+) *([a-z]{2})/.exec(e2);
              if (!t2) throw new n("Invalid size: '" + e2 + "' in \\includegraphics");
              const r5 = { number: +(t2[1] + t2[2]), unit: t2[3] };
              if (!H(r5)) throw new n("Invalid unit: '" + r5.unit + "' in \\includegraphics.");
              return r5;
            }
          };
          mt({ type: "includegraphics", names: ["\\includegraphics"], props: { numArgs: 1, numOptionalArgs: 1, argTypes: ["raw", "url"], allowedInText: false }, handler: (e2, t2, r5) => {
            let { parser: o2 } = e2, s2 = { number: 0, unit: "em" }, i2 = { number: 0.9, unit: "em" }, l2 = { number: 0, unit: "em" }, a2 = "";
            if (r5[0]) {
              const e3 = or(r5[0], "raw").string.split(",");
              for (let t3 = 0; t3 < e3.length; t3++) {
                const r6 = e3[t3].split("=");
                if (2 === r6.length) {
                  const e4 = r6[1].trim();
                  switch (r6[0].trim()) {
                    case "alt":
                      a2 = e4;
                      break;
                    case "width":
                      s2 = Tn(e4);
                      break;
                    case "height":
                      i2 = Tn(e4);
                      break;
                    case "totalheight":
                      l2 = Tn(e4);
                      break;
                    default:
                      throw new n("Invalid key: '" + r6[0] + "' in \\includegraphics.");
                  }
                }
              }
            }
            const c2 = or(t2[0], "url").url;
            return "" === a2 && (a2 = c2, a2 = a2.replace(/^.*[\\/]/, ""), a2 = a2.substring(0, a2.lastIndexOf("."))), o2.settings.isTrusted({ command: "\\includegraphics", url: c2 }) ? { type: "includegraphics", mode: o2.mode, alt: a2, width: s2, height: i2, totalheight: l2, src: c2 } : o2.formatUnsupportedCmd("\\includegraphics");
          }, htmlBuilder: (e2, t2) => {
            const r5 = N(e2.height, t2);
            let n2 = 0;
            e2.totalheight.number > 0 && (n2 = N(e2.totalheight, t2) - r5);
            let o2 = 0;
            e2.width.number > 0 && (o2 = N(e2.width, t2));
            const s2 = { height: O(r5 + n2) };
            o2 > 0 && (s2.width = O(o2)), n2 > 0 && (s2.verticalAlign = O(-n2));
            const i2 = new Y(e2.src, e2.alt, s2);
            return i2.height = r5, i2.depth = n2, i2;
          }, mathmlBuilder: (e2, t2) => {
            const r5 = new Ct("mglyph", []);
            r5.setAttribute("alt", e2.alt);
            const n2 = N(e2.height, t2);
            let o2 = 0;
            if (e2.totalheight.number > 0 && (o2 = N(e2.totalheight, t2) - n2, r5.setAttribute("valign", O(-o2))), r5.setAttribute("height", O(n2 + o2)), e2.width.number > 0) {
              const n3 = N(e2.width, t2);
              r5.setAttribute("width", O(n3));
            }
            return r5.setAttribute("src", e2.src), r5;
          } }), mt({ type: "kern", names: ["\\kern", "\\mkern", "\\hskip", "\\mskip"], props: { numArgs: 1, argTypes: ["size"], primitive: true, allowedInText: true }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = or(t2[0], "size");
            if (r5.settings.strict) {
              const e3 = "m" === n2[1], t3 = "mu" === o2.value.unit;
              e3 ? (t3 || r5.settings.reportNonstrict("mathVsTextUnits", "LaTeX's " + n2 + " supports only mu units, not " + o2.value.unit + " units"), "math" !== r5.mode && r5.settings.reportNonstrict("mathVsTextUnits", "LaTeX's " + n2 + " works only in math mode")) : t3 && r5.settings.reportNonstrict("mathVsTextUnits", "LaTeX's " + n2 + " doesn't support mu units");
            }
            return { type: "kern", mode: r5.mode, dimension: o2.value };
          }, htmlBuilder(e2, t2) {
            return Je(e2.dimension, t2);
          }, mathmlBuilder(e2, t2) {
            const r5 = N(e2.dimension, t2);
            return new It(r5);
          } }), mt({ type: "lap", names: ["\\mathllap", "\\mathrlap", "\\mathclap"], props: { numArgs: 1, allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0];
            return { type: "lap", mode: r5.mode, alignment: n2.slice(5), body: o2 };
          }, htmlBuilder: (e2, t2) => {
            let r5;
            "clap" === e2.alignment ? (r5 = je([], [Mt(e2.body, t2)]), r5 = je(["inner"], [r5], t2)) : r5 = je(["inner"], [Mt(e2.body, t2)]);
            const n2 = je(["fix"], []);
            let o2 = je([e2.alignment], [r5, n2], t2);
            const s2 = je(["strut"]);
            return s2.style.height = O(o2.height + o2.depth), o2.depth && (s2.style.verticalAlign = O(-o2.depth)), o2.children.unshift(s2), o2 = je(["thinbox"], [o2], t2), je(["mord", "vbox"], [o2], t2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = new Ct("mpadded", [Vt(e2.body, t2)]);
            if ("rlap" !== e2.alignment) {
              const t3 = "llap" === e2.alignment ? "-1" : "-0.5";
              r5.setAttribute("lspace", t3 + "width");
            }
            return r5.setAttribute("width", "0px"), r5;
          } }), mt({ type: "styling", names: ["\\(", "$"], props: { numArgs: 0, allowedInText: true, allowedInMath: false }, handler(e2, t2) {
            let { funcName: r5, parser: n2 } = e2;
            const o2 = n2.mode;
            n2.switchMode("math");
            const s2 = "\\(" === r5 ? "\\)" : "$", i2 = n2.parseExpression(false, s2);
            return n2.expect(s2), n2.switchMode(o2), { type: "styling", mode: n2.mode, style: "text", resetFont: true, body: i2 };
          } }), mt({ type: "text", names: ["\\)", "\\]"], props: { numArgs: 0, allowedInText: true, allowedInMath: false }, handler(e2, t2) {
            throw new n("Mismatched " + e2.funcName);
          } });
          const Bn = (e2, t2) => {
            switch (t2.style.size) {
              case S3.DISPLAY.size:
                return e2.display;
              case S3.TEXT.size:
                return e2.text;
              case S3.SCRIPT.size:
                return e2.script;
              case S3.SCRIPTSCRIPT.size:
                return e2.scriptscript;
              default:
                return e2.text;
            }
          };
          mt({ type: "mathchoice", names: ["\\mathchoice"], props: { numArgs: 4, primitive: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            return { type: "mathchoice", mode: r5.mode, display: dt(t2[0]), text: dt(t2[1]), script: dt(t2[2]), scriptscript: dt(t2[3]) };
          }, htmlBuilder: (e2, t2) => {
            const r5 = Bn(e2, t2), n2 = xt(r5, t2, false);
            return $e(n2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = Bn(e2, t2);
            return Ft(r5, t2);
          } });
          const Cn = (e2, t2, r5, n2, o2, s2, i2) => {
            e2 = je([], [e2]);
            const l2 = r5 && m(r5);
            let a2, c2, h3;
            if (t2) {
              const e3 = Mt(t2, n2.havingStyle(o2.sup()), n2);
              c2 = { elem: e3, kern: Math.max(n2.fontMetrics().bigOpSpacing1, n2.fontMetrics().bigOpSpacing3 - e3.depth) };
            }
            if (r5) {
              const e3 = Mt(r5, n2.havingStyle(o2.sub()), n2);
              a2 = { elem: e3, kern: Math.max(n2.fontMetrics().bigOpSpacing2, n2.fontMetrics().bigOpSpacing4 - e3.height) };
            }
            if (c2 && a2) {
              const t3 = n2.fontMetrics().bigOpSpacing5 + a2.elem.height + a2.elem.depth + a2.kern + e2.depth + i2;
              h3 = Ke({ positionType: "bottom", positionData: t3, children: [{ type: "kern", size: n2.fontMetrics().bigOpSpacing5 }, { type: "elem", elem: a2.elem, marginLeft: O(-s2) }, { type: "kern", size: a2.kern }, { type: "elem", elem: e2 }, { type: "kern", size: c2.kern }, { type: "elem", elem: c2.elem, marginLeft: O(s2) }, { type: "kern", size: n2.fontMetrics().bigOpSpacing5 }] });
            } else if (a2) {
              const t3 = e2.height - i2;
              h3 = Ke({ positionType: "top", positionData: t3, children: [{ type: "kern", size: n2.fontMetrics().bigOpSpacing5 }, { type: "elem", elem: a2.elem, marginLeft: O(-s2) }, { type: "kern", size: a2.kern }, { type: "elem", elem: e2 }] });
            } else {
              if (!c2) return e2;
              {
                const t3 = e2.depth + i2;
                h3 = Ke({ positionType: "bottom", positionData: t3, children: [{ type: "elem", elem: e2 }, { type: "kern", size: c2.kern }, { type: "elem", elem: c2.elem, marginLeft: O(s2) }, { type: "kern", size: n2.fontMetrics().bigOpSpacing5 }] });
              }
            }
            const u2 = [h3];
            if (a2 && 0 !== s2 && !l2) {
              const e3 = je(["mspace"], [], n2);
              e3.style.marginRight = O(s2), u2.unshift(e3);
            }
            return je(["mop", "op-limits"], u2, n2);
          }, qn = /* @__PURE__ */ new Set(["\\smallint"]), In = (e2, t2) => {
            let r5, n2, o2, s2 = false;
            "supsub" === e2.type ? (r5 = e2.sup, n2 = e2.sub, o2 = or(e2.base, "op"), s2 = true) : o2 = or(e2, "op");
            const i2 = t2.style;
            let l2, a2, c2 = false;
            if (i2.size === S3.DISPLAY.size && o2.symbol && !qn.has(o2.name) && (c2 = true), o2.symbol) {
              const e3 = c2 ? "Size2-Regular" : "Size1-Regular";
              let r6 = "";
              if ("\\oiint" !== o2.name && "\\oiiint" !== o2.name || (r6 = o2.name.slice(1), o2.name = "oiint" === r6 ? "\\iint" : "\\iiint"), l2 = Fe(o2.name, e3, "math", t2, ["mop", "op-symbol", c2 ? "large-op" : "small-op"]), a2 = l2.italic, r6.length > 0) {
                const e4 = rt(r6 + "Size" + (c2 ? "2" : "1"), t2);
                l2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: l2, shift: 0 }, { type: "elem", elem: e4, shift: c2 ? 0.08 : 0 }] }), o2.name = "\\" + r6, l2.classes.unshift("mop"), l2.italic = a2;
              }
            } else if (o2.body) {
              const e3 = xt(o2.body, t2, true);
              1 === e3.length && e3[0] instanceof W ? (l2 = e3[0], l2.classes[0] = "mop") : l2 = je(["mop"], e3, t2);
            } else {
              const e3 = [];
              for (let r6 = 1; r6 < o2.name.length; r6++) e3.push(Ve(o2.name[r6], o2.mode, t2));
              l2 = je(["mop"], e3, t2);
            }
            let h3 = 0, m2 = 0;
            var u2;
            (l2 instanceof W || "\\oiint" === o2.name || "\\oiiint" === o2.name) && !o2.suppressBaseShift && (h3 = (l2.height - l2.depth) / 2 - t2.fontMetrics().axisHeight, m2 = null != (u2 = l2.italic) ? u2 : 0);
            return s2 ? Cn(l2, r5, n2, t2, i2, m2, h3) : (h3 && (l2.style.position = "relative", l2.style.top = O(h3)), l2);
          }, Rn = (e2, t2) => {
            let r5;
            if (e2.symbol) r5 = new Ct("mo", [Ht(e2.name, e2.mode)]), qn.has(e2.name) && r5.setAttribute("largeop", "false");
            else if (e2.body) r5 = new Ct("mo", Pt(e2.body, t2));
            else {
              r5 = new Ct("mi", [new qt(e2.name.slice(1))]);
              const t3 = new Ct("mo", [Ht("⁡", "text")]);
              r5 = e2.parentIsSupSub ? new Ct("mrow", [r5, t3]) : Bt([r5, t3]);
            }
            return r5;
          }, En = { "∏": "\\prod", "∐": "\\coprod", "∑": "\\sum", "⋀": "\\bigwedge", "⋁": "\\bigvee", "⋂": "\\bigcap", "⋃": "\\bigcup", "⨀": "\\bigodot", "⨁": "\\bigoplus", "⨂": "\\bigotimes", "⨄": "\\biguplus", "⨆": "\\bigsqcup" };
          mt({ type: "op", names: ["\\coprod", "\\bigvee", "\\bigwedge", "\\biguplus", "\\bigcap", "\\bigcup", "\\intop", "\\prod", "\\sum", "\\bigotimes", "\\bigoplus", "\\bigodot", "\\bigsqcup", "\\smallint", "∏", "∐", "∑", "⋀", "⋁", "⋂", "⋃", "⨀", "⨁", "⨂", "⨄", "⨆"], props: { numArgs: 0 }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2, o2 = n2;
            return 1 === o2.length && (o2 = En[o2]), { type: "op", mode: r5.mode, limits: true, parentIsSupSub: false, symbol: true, name: o2 };
          }, htmlBuilder: In, mathmlBuilder: Rn }), mt({ type: "op", names: ["\\mathop"], props: { numArgs: 1, primitive: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            const n2 = t2[0];
            return { type: "op", mode: r5.mode, limits: false, parentIsSupSub: false, symbol: false, body: dt(n2) };
          }, htmlBuilder: In, mathmlBuilder: Rn });
          const Hn = { "∫": "\\int", "∬": "\\iint", "∭": "\\iiint", "∮": "\\oint", "∯": "\\oiint", "∰": "\\oiiint" };
          mt({ type: "op", names: ["\\arcsin", "\\arccos", "\\arctan", "\\arctg", "\\arcctg", "\\arg", "\\ch", "\\cos", "\\cosec", "\\cosh", "\\cot", "\\cotg", "\\coth", "\\csc", "\\ctg", "\\cth", "\\deg", "\\dim", "\\exp", "\\hom", "\\ker", "\\lg", "\\ln", "\\log", "\\sec", "\\sin", "\\sinh", "\\sh", "\\tan", "\\tanh", "\\tg", "\\th"], props: { numArgs: 0 }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2;
            return { type: "op", mode: t2.mode, limits: false, parentIsSupSub: false, symbol: false, name: r5 };
          }, htmlBuilder: In, mathmlBuilder: Rn }), mt({ type: "op", names: ["\\det", "\\gcd", "\\inf", "\\lim", "\\max", "\\min", "\\Pr", "\\sup"], props: { numArgs: 0 }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2;
            return { type: "op", mode: t2.mode, limits: true, parentIsSupSub: false, symbol: false, name: r5 };
          }, htmlBuilder: In, mathmlBuilder: Rn }), mt({ type: "op", names: ["\\int", "\\iint", "\\iiint", "\\oint", "\\oiint", "\\oiiint", "∫", "∬", "∭", "∮", "∯", "∰"], props: { numArgs: 0, allowedInArgument: true }, handler(e2) {
            let { parser: t2, funcName: r5 } = e2, n2 = r5;
            return 1 === n2.length && (n2 = Hn[n2]), { type: "op", mode: t2.mode, limits: false, parentIsSupSub: false, symbol: true, name: n2 };
          }, htmlBuilder: In, mathmlBuilder: Rn });
          const Nn = (e2, t2) => {
            let r5, n2, o2, s2, i2 = false;
            if ("supsub" === e2.type ? (r5 = e2.sup, n2 = e2.sub, o2 = or(e2.base, "operatorname"), i2 = true) : o2 = or(e2, "operatorname"), o2.body.length > 0) {
              const e3 = o2.body.map((e4) => {
                const t3 = "text" in e4 ? e4.text : void 0;
                return "string" == typeof t3 ? { type: "textord", mode: e4.mode, text: t3 } : e4;
              }), r6 = xt(e3, t2.withFont("mathrm"), true);
              for (let e4 = 0; e4 < r6.length; e4++) {
                const t3 = r6[e4];
                t3 instanceof W && (t3.text = t3.text.replace(/\u2212/, "-").replace(/\u2217/, "*"));
              }
              s2 = je(["mop"], r6, t2);
            } else s2 = je(["mop"], [], t2);
            return i2 ? Cn(s2, r5, n2, t2, t2.style, 0, 0) : s2;
          };
          function On(e2, t2, r5) {
            const n2 = xt(e2, t2, false), o2 = t2.sizeMultiplier / r5.sizeMultiplier;
            for (let e3 = 0; e3 < n2.length; e3++) {
              const s2 = n2[e3].classes.indexOf("sizing");
              s2 < 0 ? Array.prototype.push.apply(n2[e3].classes, t2.sizingClasses(r5)) : n2[e3].classes[s2 + 1] === "reset-size" + t2.size && (n2[e3].classes[s2 + 1] = "reset-size" + r5.size), n2[e3].height *= o2, n2[e3].depth *= o2;
            }
            return $e(n2);
          }
          mt({ type: "operatorname", names: ["\\operatorname@", "\\operatornamewithlimits"], props: { numArgs: 1 }, handler: (e2, t2) => {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0];
            return { type: "operatorname", mode: r5.mode, body: dt(o2), alwaysHandleSupSub: "\\operatornamewithlimits" === n2, limits: false, parentIsSupSub: false };
          }, htmlBuilder: Nn, mathmlBuilder: (e2, t2) => {
            let r5 = Pt(e2.body, t2.withFont("mathrm")), n2 = true;
            for (let e3 = 0; e3 < r5.length; e3++) {
              const t3 = r5[e3];
              if (t3 instanceof It) ;
              else if (t3 instanceof Ct) switch (t3.type) {
                case "mi":
                case "mn":
                case "mspace":
                case "mtext":
                  break;
                case "mo": {
                  const e4 = t3.children[0];
                  1 === t3.children.length && e4 instanceof qt ? e4.text = e4.text.replace(/\u2212/, "-").replace(/\u2217/, "*") : n2 = false;
                  break;
                }
                default:
                  n2 = false;
              }
              else n2 = false;
            }
            if (n2) {
              const e3 = r5.map((e4) => e4.toText()).join("");
              r5 = [new qt(e3)];
            }
            const o2 = new Ct("mi", r5);
            o2.setAttribute("mathvariant", "normal");
            const s2 = new Ct("mo", [Ht("⁡", "text")]);
            return e2.parentIsSupSub ? new Ct("mrow", [o2, s2]) : Bt([o2, s2]);
          } }), sn("\\operatorname", "\\@ifstar\\operatornamewithlimits\\operatorname@"), ut({ type: "ordgroup", htmlBuilder(e2, t2) {
            return e2.semisimple ? $e(xt(e2.body, t2, false)) : je(["mord"], xt(e2.body, t2, true), t2);
          }, mathmlBuilder(e2, t2) {
            return Ft(e2.body, t2, true);
          } }), mt({ type: "overline", names: ["\\overline"], props: { numArgs: 1 }, handler(e2, t2) {
            let { parser: r5 } = e2;
            const n2 = t2[0];
            return { type: "overline", mode: r5.mode, body: n2 };
          }, htmlBuilder(e2, t2) {
            const r5 = Mt(e2.body, t2.havingCrampedStyle()), n2 = _e("overline-line", t2), o2 = t2.fontMetrics().defaultRuleThickness, s2 = Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: r5 }, { type: "kern", size: 3 * o2 }, { type: "elem", elem: n2 }, { type: "kern", size: o2 }] });
            return je(["mord", "overline"], [s2], t2);
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mo", [new qt("‾")]);
            r5.setAttribute("stretchy", "true");
            const n2 = new Ct("mover", [Vt(e2.body, t2), r5]);
            return n2.setAttribute("accent", "true"), n2;
          } }), mt({ type: "phantom", names: ["\\phantom"], props: { numArgs: 1, allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            const n2 = t2[0];
            return { type: "phantom", mode: r5.mode, body: dt(n2) };
          }, htmlBuilder: (e2, t2) => {
            const r5 = xt(e2.body, t2.withPhantom(), false);
            return $e(r5);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = Pt(e2.body, t2);
            return new Ct("mphantom", r5);
          } }), sn("\\hphantom", "\\smash{\\phantom{#1}}"), mt({ type: "vphantom", names: ["\\vphantom"], props: { numArgs: 1, allowedInText: true }, handler: (e2, t2) => {
            let { parser: r5 } = e2;
            const n2 = t2[0];
            return { type: "vphantom", mode: r5.mode, body: n2 };
          }, htmlBuilder: (e2, t2) => {
            const r5 = je(["inner"], [Mt(e2.body, t2.withPhantom())]), n2 = je(["fix"], []);
            return je(["mord", "rlap"], [r5, n2], t2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = Pt(dt(e2.body), t2), n2 = new Ct("mphantom", r5), o2 = new Ct("mpadded", [n2]);
            return o2.setAttribute("width", "0px"), o2;
          } }), mt({ type: "raisebox", names: ["\\raisebox"], props: { numArgs: 2, argTypes: ["size", "hbox"], allowedInText: true }, handler(e2, t2) {
            let { parser: r5 } = e2;
            const n2 = or(t2[0], "size").value, o2 = t2[1];
            return { type: "raisebox", mode: r5.mode, dy: n2, body: o2 };
          }, htmlBuilder(e2, t2) {
            const r5 = Mt(e2.body, t2), n2 = N(e2.dy, t2);
            return Ke({ positionType: "shift", positionData: -n2, children: [{ type: "elem", elem: r5 }] });
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mpadded", [Vt(e2.body, t2)]), n2 = e2.dy.number + e2.dy.unit;
            return r5.setAttribute("voffset", n2), r5;
          } }), mt({ type: "internal", names: ["\\relax"], props: { numArgs: 0, allowedInText: true, allowedInArgument: true }, handler(e2) {
            let { parser: t2 } = e2;
            return { type: "internal", mode: t2.mode };
          } }), mt({ type: "rule", names: ["\\rule"], props: { numArgs: 2, numOptionalArgs: 1, allowedInText: true, allowedInMath: true, argTypes: ["size", "size", "size"] }, handler(e2, t2, r5) {
            let { parser: n2 } = e2;
            const o2 = r5[0], s2 = or(t2[0], "size"), i2 = or(t2[1], "size");
            return { type: "rule", mode: n2.mode, shift: o2 && or(o2, "size").value, width: s2.value, height: i2.value };
          }, htmlBuilder(e2, t2) {
            const r5 = je(["mord", "rule"], [], t2), n2 = N(e2.width, t2), o2 = N(e2.height, t2), s2 = e2.shift ? N(e2.shift, t2) : 0;
            return r5.style.borderRightWidth = O(n2), r5.style.borderTopWidth = O(o2), r5.style.bottom = O(s2), r5.width = n2, r5.height = o2 + s2, r5.depth = -s2, r5.maxFontSize = 1.125 * o2 * t2.sizeMultiplier, r5;
          }, mathmlBuilder(e2, t2) {
            const r5 = N(e2.width, t2), n2 = N(e2.height, t2), o2 = e2.shift ? N(e2.shift, t2) : 0, s2 = t2.color && t2.getColor() || "black", i2 = new Ct("mspace");
            i2.setAttribute("mathbackground", s2), i2.setAttribute("width", O(r5)), i2.setAttribute("height", O(n2));
            const l2 = new Ct("mpadded", [i2]);
            return o2 >= 0 ? l2.setAttribute("height", O(o2)) : (l2.setAttribute("height", O(o2)), l2.setAttribute("depth", O(-o2))), l2.setAttribute("voffset", O(o2)), l2;
          } });
          const Dn = ["\\tiny", "\\sixptsize", "\\scriptsize", "\\footnotesize", "\\small", "\\normalsize", "\\large", "\\Large", "\\LARGE", "\\huge", "\\Huge"];
          mt({ type: "sizing", names: Dn, props: { numArgs: 0, allowedInText: true }, handler: (e2, t2) => {
            let { breakOnTokenText: r5, funcName: n2, parser: o2 } = e2;
            const s2 = o2.parseExpression(false, r5);
            return { type: "sizing", mode: o2.mode, size: Dn.indexOf(n2) + 1, body: s2 };
          }, htmlBuilder: (e2, t2) => {
            const r5 = t2.havingSize(e2.size);
            return On(e2.body, r5, t2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = t2.havingSize(e2.size), n2 = Pt(e2.body, r5), o2 = new Ct("mstyle", n2);
            return o2.setAttribute("mathsize", O(r5.sizeMultiplier)), o2;
          } }), mt({ type: "smash", names: ["\\smash"], props: { numArgs: 1, numOptionalArgs: 1, allowedInText: true }, handler: (e2, t2, r5) => {
            let { parser: n2 } = e2, o2 = false, s2 = false;
            const i2 = r5[0] && or(r5[0], "ordgroup");
            if (i2) {
              let e3;
              for (let t3 = 0; t3 < i2.body.length; ++t3) {
                if (e3 = sr(i2.body[t3]).text, "t" === e3) o2 = true;
                else {
                  if ("b" !== e3) {
                    o2 = false, s2 = false;
                    break;
                  }
                  s2 = true;
                }
              }
            } else o2 = true, s2 = true;
            const l2 = t2[0];
            return { type: "smash", mode: n2.mode, body: l2, smashHeight: o2, smashDepth: s2 };
          }, htmlBuilder: (e2, t2) => {
            const r5 = je([], [Mt(e2.body, t2)]);
            if (!e2.smashHeight && !e2.smashDepth) return r5;
            if (e2.smashHeight && (r5.height = 0), e2.smashDepth && (r5.depth = 0), e2.smashHeight && e2.smashDepth) return je(["mord", "smash"], [r5], t2);
            if (r5.children) for (let t3 = 0; t3 < r5.children.length; t3++) e2.smashHeight && (r5.children[t3].height = 0), e2.smashDepth && (r5.children[t3].depth = 0);
            const n2 = Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: r5 }] });
            return je(["mord"], [n2], t2);
          }, mathmlBuilder: (e2, t2) => {
            const r5 = new Ct("mpadded", [Vt(e2.body, t2)]);
            return e2.smashHeight && r5.setAttribute("height", "0px"), e2.smashDepth && r5.setAttribute("depth", "0px"), r5;
          } }), mt({ type: "sqrt", names: ["\\sqrt"], props: { numArgs: 1, numOptionalArgs: 1 }, handler(e2, t2, r5) {
            let { parser: n2 } = e2;
            const o2 = r5[0], s2 = t2[0];
            return { type: "sqrt", mode: n2.mode, body: s2, index: o2 };
          }, htmlBuilder(e2, t2) {
            let r5 = Mt(e2.body, t2.havingCrampedStyle());
            0 === r5.height && (r5.height = t2.fontMetrics().xHeight), r5 = Ze(r5, t2);
            const n2 = t2.fontMetrics().defaultRuleThickness;
            let o2 = n2;
            t2.style.id < S3.TEXT.id && (o2 = t2.fontMetrics().xHeight);
            let s2 = n2 + o2 / 4;
            const i2 = r5.height + r5.depth + s2 + n2, { span: l2, ruleWidth: a2, advanceWidth: c2 } = function(e3, t3) {
              const r6 = t3.havingBaseSizing(), n3 = jr("\\surd", e3 * r6.sizeMultiplier, Xr, r6);
              let o3 = r6.sizeMultiplier;
              const s3 = Math.max(0, t3.minRuleThickness - t3.fontMetrics().sqrtRuleThickness);
              let i3, l3, a3, c3, h4;
              return "small" === n3.type ? (c3 = 1e3 + 1e3 * s3 + 80, e3 < 1 ? o3 = 1 : e3 < 1.4 && (o3 = 0.7), l3 = (1 + s3 + Nr) / o3, a3 = (1 + s3) / o3, i3 = Or("sqrtMain", l3, c3, s3, t3), i3.style.minWidth = "0.853em", h4 = 0.833 / o3) : "large" === n3.type ? (c3 = 1080 * Fr[n3.size], a3 = (Fr[n3.size] + s3) / o3, l3 = (Fr[n3.size] + s3 + Nr) / o3, i3 = Or("sqrtSize" + n3.size, l3, c3, s3, t3), i3.style.minWidth = "1.02em", h4 = 1 / o3) : (l3 = e3 + s3 + Nr, a3 = e3 + s3, c3 = Math.floor(1e3 * e3 + s3) + 80, i3 = Or("sqrtTall", l3, c3, s3, t3), i3.style.minWidth = "0.742em", h4 = 1.056), i3.height = a3, i3.style.height = O(l3), { span: i3, advanceWidth: h4, ruleWidth: (t3.fontMetrics().sqrtRuleThickness + s3) * o3 };
            }(i2, t2), h3 = l2.height - a2;
            h3 > r5.height + r5.depth + s2 && (s2 = (s2 + h3 - r5.height - r5.depth) / 2);
            const m2 = l2.height - r5.height - s2 - a2;
            r5.style.paddingLeft = O(c2);
            const u2 = Ke({ positionType: "firstBaseline", children: [{ type: "elem", elem: r5, wrapperClasses: ["svg-align"] }, { type: "kern", size: -(r5.height + m2) }, { type: "elem", elem: l2 }, { type: "kern", size: a2 }] });
            if (e2.index) {
              const r6 = t2.havingStyle(S3.SCRIPTSCRIPT), n3 = Mt(e2.index, r6, t2), o3 = 0.6 * (u2.height - u2.depth), s3 = Ke({ positionType: "shift", positionData: -o3, children: [{ type: "elem", elem: n3 }] }), i3 = je(["root"], [s3]);
              return je(["mord", "sqrt"], [i3, u2], t2);
            }
            return je(["mord", "sqrt"], [u2], t2);
          }, mathmlBuilder(e2, t2) {
            const { body: r5, index: n2 } = e2;
            return n2 ? new Ct("mroot", [Vt(r5, t2), Vt(n2, t2)]) : new Ct("msqrt", [Vt(r5, t2)]);
          } });
          const Ln = { display: S3.DISPLAY, text: S3.TEXT, script: S3.SCRIPT, scriptscript: S3.SCRIPTSCRIPT };
          mt({ type: "styling", names: ["\\displaystyle", "\\textstyle", "\\scriptstyle", "\\scriptscriptstyle"], props: { numArgs: 0, allowedInText: true, primitive: true }, handler(e2, t2) {
            let { breakOnTokenText: r5, funcName: n2, parser: o2 } = e2;
            const s2 = o2.parseExpression(true, r5), i2 = n2.slice(1, n2.length - 5);
            if (!(i2 in Ln)) throw new Error("Unknown style: " + i2);
            return { type: "styling", mode: o2.mode, style: i2, body: s2 };
          }, htmlBuilder(e2, t2) {
            const r5 = Ln[e2.style];
            let n2 = t2.havingStyle(r5);
            return e2.resetFont && (n2 = n2.withFont("")), On(e2.body, n2, t2);
          }, mathmlBuilder(e2, t2) {
            const r5 = Ln[e2.style];
            let n2 = t2.havingStyle(r5);
            e2.resetFont && (n2 = n2.withFont(""));
            const o2 = Pt(e2.body, n2), s2 = new Ct("mstyle", o2), i2 = { display: ["0", "true"], text: ["0", "false"], script: ["1", "false"], scriptscript: ["2", "false"] }[e2.style];
            return s2.setAttribute("scriptlevel", i2[0]), s2.setAttribute("displaystyle", i2[1]), s2;
          } });
          ut({ type: "supsub", htmlBuilder(e2, t2) {
            const r5 = function(e3, t3) {
              const r6 = e3.base;
              if (r6) return "op" === r6.type ? r6.limits && (t3.style.size === S3.DISPLAY.size || r6.alwaysHandleSupSub) ? In : null : "operatorname" === r6.type ? r6.alwaysHandleSupSub && (t3.style.size === S3.DISPLAY.size || r6.limits) ? Nn : null : "accent" === r6.type ? m(r6.base) ? ar : null : "horizBrace" === r6.type && !e3.sub === r6.isOver ? An : null;
              return null;
            }(e2, t2);
            if (r5) return r5(e2, t2);
            const { base: n2, sup: o2, sub: s2 } = e2, i2 = Mt(n2, t2);
            let l2, a2;
            const c2 = t2.fontMetrics();
            let h3 = 0, u2 = 0;
            const p2 = n2 && m(n2);
            if (o2) {
              const e3 = t2.havingStyle(t2.style.sup());
              l2 = Mt(o2, e3, t2), p2 || (h3 = i2.height - e3.fontMetrics().supDrop * e3.sizeMultiplier / t2.sizeMultiplier);
            }
            if (s2) {
              const e3 = t2.havingStyle(t2.style.sub());
              a2 = Mt(s2, e3, t2), p2 || (u2 = i2.depth + e3.fontMetrics().subDrop * e3.sizeMultiplier / t2.sizeMultiplier);
            }
            let d2;
            d2 = t2.style === S3.DISPLAY ? c2.sup1 : t2.style.cramped ? c2.sup3 : c2.sup2;
            const g3 = t2.sizeMultiplier, f3 = O(0.5 / c2.ptPerEm / g3);
            let b2, y2 = null;
            if (a2) {
              const t3 = e2.base && "op" === e2.base.type && e2.base.name && ("\\oiint" === e2.base.name || "\\oiiint" === e2.base.name);
              var x2;
              if (i2 instanceof W || t3) y2 = O(-(null != (x2 = i2.italic) ? x2 : 0));
            }
            if (l2 && a2) {
              h3 = Math.max(h3, d2, l2.depth + 0.25 * c2.xHeight), u2 = Math.max(u2, c2.sub2);
              const e3 = 4 * c2.defaultRuleThickness;
              if (h3 - l2.depth - (a2.height - u2) < e3) {
                u2 = e3 - (h3 - l2.depth) + a2.height;
                const t3 = 0.8 * c2.xHeight - (h3 - l2.depth);
                t3 > 0 && (h3 += t3, u2 -= t3);
              }
              b2 = Ke({ positionType: "individualShift", children: [{ type: "elem", elem: a2, shift: u2, marginRight: f3, marginLeft: y2 }, { type: "elem", elem: l2, shift: -h3, marginRight: f3 }] });
            } else if (a2) {
              u2 = Math.max(u2, c2.sub1, a2.height - 0.8 * c2.xHeight);
              b2 = Ke({ positionType: "shift", positionData: u2, children: [{ type: "elem", elem: a2, marginLeft: y2, marginRight: f3 }] });
            } else {
              if (!l2) throw new Error("supsub must have either sup or sub.");
              h3 = Math.max(h3, d2, l2.depth + 0.25 * c2.xHeight), b2 = Ke({ positionType: "shift", positionData: -h3, children: [{ type: "elem", elem: l2, marginRight: f3 }] });
            }
            const w2 = zt(i2, "right") || "mord";
            return je([w2], [i2, je(["msupsub"], [b2])], t2);
          }, mathmlBuilder(e2, t2) {
            let r5, n2, o2 = false;
            e2.base && "horizBrace" === e2.base.type && (n2 = !!e2.sup, n2 === e2.base.isOver && (o2 = true, r5 = e2.base.isOver)), !e2.base || "op" !== e2.base.type && "operatorname" !== e2.base.type || (e2.base.parentIsSupSub = true);
            const s2 = [Vt(e2.base, t2)];
            let i2;
            if (e2.sub && s2.push(Vt(e2.sub, t2)), e2.sup && s2.push(Vt(e2.sup, t2)), o2) i2 = r5 ? "mover" : "munder";
            else if (e2.sub) if (e2.sup) {
              const r6 = e2.base;
              i2 = r6 && "op" === r6.type && r6.limits && t2.style === S3.DISPLAY || r6 && "operatorname" === r6.type && r6.alwaysHandleSupSub && (t2.style === S3.DISPLAY || r6.limits) ? "munderover" : "msubsup";
            } else {
              const r6 = e2.base;
              i2 = r6 && "op" === r6.type && r6.limits && (t2.style === S3.DISPLAY || r6.alwaysHandleSupSub) || r6 && "operatorname" === r6.type && r6.alwaysHandleSupSub && (r6.limits || t2.style === S3.DISPLAY) ? "munder" : "msub";
            }
            else {
              const r6 = e2.base;
              i2 = r6 && "op" === r6.type && r6.limits && (t2.style === S3.DISPLAY || r6.alwaysHandleSupSub) || r6 && "operatorname" === r6.type && r6.alwaysHandleSupSub && (r6.limits || t2.style === S3.DISPLAY) ? "mover" : "msup";
            }
            return new Ct(i2, s2);
          } }), ut({ type: "atom", htmlBuilder(e2, t2) {
            return Ve(e2.text, e2.mode, t2, ["m" + e2.family]);
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mo", [Ht(e2.text, e2.mode)]);
            if ("bin" === e2.family) {
              const n2 = Dt(e2, t2);
              "bold-italic" === n2 && r5.setAttribute("mathvariant", n2);
            } else "punct" === e2.family ? r5.setAttribute("separator", "true") : "open" !== e2.family && "close" !== e2.family || r5.setAttribute("stretchy", "false");
            return r5;
          } });
          const Pn = { mi: "italic", mn: "normal", mtext: "normal" };
          ut({ type: "mathord", htmlBuilder(e2, t2) {
            return Ge(e2, t2, "mathord");
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mi", [Ht(e2.text, e2.mode, t2)]), n2 = Dt(e2, t2) || "italic";
            return n2 !== Pn[r5.type] && r5.setAttribute("mathvariant", n2), r5;
          } }), ut({ type: "textord", htmlBuilder(e2, t2) {
            return Ge(e2, t2, "textord");
          }, mathmlBuilder(e2, t2) {
            const r5 = Ht(e2.text, e2.mode, t2), n2 = Dt(e2, t2) || "normal";
            let o2;
            return o2 = "text" === e2.mode ? new Ct("mtext", [r5]) : /[0-9]/.test(e2.text) ? new Ct("mn", [r5]) : "\\prime" === e2.text ? new Ct("mo", [r5]) : new Ct("mi", [r5]), n2 !== Pn[o2.type] && o2.setAttribute("mathvariant", n2), o2;
          } });
          const Fn = { "\\nobreak": "nobreak", "\\allowbreak": "allowbreak" }, Vn = { " ": {}, "\\ ": {}, "~": { className: "nobreak" }, "\\space": {}, "\\nobreakspace": { className: "nobreak" } };
          ut({ type: "spacing", htmlBuilder(e2, t2) {
            if (Vn.hasOwnProperty(e2.text)) {
              const r5 = Vn[e2.text].className || "";
              if ("text" === e2.mode) {
                const n2 = Ge(e2, t2, "textord");
                return n2.classes.push(r5), n2;
              }
              return je(["mspace", r5], [Ve(e2.text, e2.mode, t2)], t2);
            }
            if (Fn.hasOwnProperty(e2.text)) return je(["mspace", Fn[e2.text]], [], t2);
            throw new n('Unknown type of space "' + e2.text + '"');
          }, mathmlBuilder(e2, t2) {
            let r5;
            if (!Vn.hasOwnProperty(e2.text)) {
              if (Fn.hasOwnProperty(e2.text)) return new Ct("mspace");
              throw new n('Unknown type of space "' + e2.text + '"');
            }
            return r5 = new Ct("mtext", [new qt(" ")]), r5;
          } });
          const Gn = () => {
            const e2 = new Ct("mtd", []);
            return e2.setAttribute("width", "50%"), e2;
          };
          ut({ type: "tag", mathmlBuilder(e2, t2) {
            const r5 = new Ct("mtable", [new Ct("mtr", [Gn(), new Ct("mtd", [Ft(e2.body, t2)]), Gn(), new Ct("mtd", [Ft(e2.tag, t2)])])]);
            return r5.setAttribute("width", "100%"), r5;
          } });
          const Un = { "\\text": void 0, "\\textrm": "textrm", "\\textsf": "textsf", "\\texttt": "texttt", "\\textnormal": "textrm" }, Xn = { "\\textbf": "textbf", "\\textmd": "textmd" }, Yn = { "\\textit": "textit", "\\textup": "textup" }, jn = (e2, t2) => {
            const r5 = e2.font;
            return r5 ? Un[r5] ? t2.withTextFontFamily(Un[r5]) : Xn[r5] ? t2.withTextFontWeight(Xn[r5]) : "\\emph" === r5 ? "textit" === t2.fontShape ? t2.withTextFontShape("textup") : t2.withTextFontShape("textit") : t2.withTextFontShape(Yn[r5]) : t2;
          };
          mt({ type: "text", names: ["\\text", "\\textrm", "\\textsf", "\\texttt", "\\textnormal", "\\textbf", "\\textmd", "\\textit", "\\textup", "\\emph"], props: { numArgs: 1, argTypes: ["text"], allowedInArgument: true, allowedInText: true }, handler(e2, t2) {
            let { parser: r5, funcName: n2 } = e2;
            const o2 = t2[0];
            return { type: "text", mode: r5.mode, body: dt(o2), font: n2 };
          }, htmlBuilder(e2, t2) {
            const r5 = jn(e2, t2), n2 = xt(e2.body, r5, true);
            return je(["mord", "text"], n2, r5);
          }, mathmlBuilder(e2, t2) {
            const r5 = jn(e2, t2);
            return Ft(e2.body, r5);
          } }), mt({ type: "underline", names: ["\\underline"], props: { numArgs: 1, allowedInText: true }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "underline", mode: r5.mode, body: t2[0] };
          }, htmlBuilder(e2, t2) {
            const r5 = Mt(e2.body, t2), n2 = _e("underline-line", t2), o2 = t2.fontMetrics().defaultRuleThickness, s2 = Ke({ positionType: "top", positionData: r5.height, children: [{ type: "kern", size: o2 }, { type: "elem", elem: n2 }, { type: "kern", size: 3 * o2 }, { type: "elem", elem: r5 }] });
            return je(["mord", "underline"], [s2], t2);
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mo", [new qt("‾")]);
            r5.setAttribute("stretchy", "true");
            const n2 = new Ct("munder", [Vt(e2.body, t2), r5]);
            return n2.setAttribute("accentunder", "true"), n2;
          } }), mt({ type: "vcenter", names: ["\\vcenter"], props: { numArgs: 1, argTypes: ["original"], allowedInText: false }, handler(e2, t2) {
            let { parser: r5 } = e2;
            return { type: "vcenter", mode: r5.mode, body: t2[0] };
          }, htmlBuilder(e2, t2) {
            const r5 = Mt(e2.body, t2), n2 = t2.fontMetrics().axisHeight, o2 = 0.5 * (r5.height - n2 - (r5.depth + n2));
            return Ke({ positionType: "shift", positionData: o2, children: [{ type: "elem", elem: r5 }] });
          }, mathmlBuilder(e2, t2) {
            const r5 = new Ct("mpadded", [Vt(e2.body, t2)], ["vcenter"]);
            return new Ct("mrow", [r5]);
          } }), mt({ type: "verb", names: ["\\verb"], props: { numArgs: 0, allowedInText: true }, handler(e2, t2, r5) {
            throw new n("\\verb ended by end of line instead of matching delimiter");
          }, htmlBuilder(e2, t2) {
            const r5 = Wn(e2), n2 = [], o2 = t2.havingStyle(t2.style.text());
            for (let t3 = 0; t3 < r5.length; t3++) {
              let s2 = r5[t3];
              "~" === s2 && (s2 = "\\textasciitilde"), n2.push(Fe(s2, "Typewriter-Regular", e2.mode, o2, ["mord", "texttt"]));
            }
            return je(["mord", "text"].concat(o2.sizingClasses(t2)), Xe(n2), o2);
          }, mathmlBuilder(e2, t2) {
            const r5 = new qt(Wn(e2)), n2 = new Ct("mtext", [r5]);
            return n2.setAttribute("mathvariant", "monospace"), n2;
          } });
          const Wn = (e2) => e2.body.replace(/ /g, e2.star ? "␣" : " ");
          var _n = at;
          const $n = "[ \r\n	]", Zn = "(\\\\[a-zA-Z@]+)" + $n + "*", Kn = "[̀-ͯ]", Jn = new RegExp(Kn + "+$"), Qn = "(" + $n + "+)|\\\\(\n|[ \r	]+\n?)[ \r	]*|([!-\\[\\]-‧‪-퟿豈-￿]" + Kn + "*|[\uD800-\uDBFF][\uDC00-\uDFFF]" + Kn + "*|\\\\verb\\*([^]).*?\\4|\\\\verb([^*a-zA-Z]).*?\\5|" + Zn + "|\\\\[^\uD800-\uDFFF])";
          class eo {
            constructor(e2, t2) {
              this.input = void 0, this.settings = void 0, this.tokenRegex = void 0, this.catcodes = void 0, this.input = e2, this.settings = t2, this.tokenRegex = new RegExp(Qn, "g"), this.catcodes = { "%": 14, "~": 13 };
            }
            setCatcode(e2, t2) {
              this.catcodes[e2] = t2;
            }
            lex() {
              const e2 = this.input, t2 = this.tokenRegex.lastIndex;
              if (t2 === e2.length) return new an("EOF", new ln(this, t2, t2));
              const r5 = this.tokenRegex.exec(e2);
              if (null === r5 || r5.index !== t2) throw new n("Unexpected character: '" + e2[t2] + "'", new an(e2[t2], new ln(this, t2, t2 + 1)));
              const o2 = r5[6] || r5[3] || (r5[2] ? "\\ " : " ");
              if (14 === this.catcodes[o2]) {
                const t3 = e2.indexOf("\n", this.tokenRegex.lastIndex);
                return -1 === t3 ? (this.tokenRegex.lastIndex = e2.length, this.settings.reportNonstrict("commentAtEnd", "% comment has no terminating newline; LaTeX would fail because of commenting the end of math mode (e.g. $)")) : this.tokenRegex.lastIndex = t3 + 1, this.lex();
              }
              return new an(o2, new ln(this, t2, this.tokenRegex.lastIndex));
            }
          }
          class to {
            constructor(e2, t2) {
              void 0 === e2 && (e2 = {}), void 0 === t2 && (t2 = {}), this.current = void 0, this.builtins = void 0, this.undefStack = void 0, this.current = t2, this.builtins = e2, this.undefStack = [];
            }
            beginGroup() {
              this.undefStack.push({});
            }
            endGroup() {
              if (0 === this.undefStack.length) throw new n("Unbalanced namespace destruction: attempt to pop global namespace; please report this as a bug");
              const e2 = this.undefStack.pop();
              for (const t2 in e2) e2.hasOwnProperty(t2) && (null == e2[t2] ? delete this.current[t2] : this.current[t2] = e2[t2]);
            }
            endGroups() {
              for (; this.undefStack.length > 0; ) this.endGroup();
            }
            has(e2) {
              return this.current.hasOwnProperty(e2) || this.builtins.hasOwnProperty(e2);
            }
            get(e2) {
              return this.current.hasOwnProperty(e2) ? this.current[e2] : this.builtins[e2];
            }
            set(e2, t2, r5) {
              if (void 0 === r5 && (r5 = false), r5) {
                for (let t3 = 0; t3 < this.undefStack.length; t3++) delete this.undefStack[t3][e2];
                this.undefStack.length > 0 && (this.undefStack[this.undefStack.length - 1][e2] = t2);
              } else {
                const t3 = this.undefStack[this.undefStack.length - 1];
                t3 && !t3.hasOwnProperty(e2) && (t3[e2] = this.current[e2]);
              }
              null == t2 ? delete this.current[e2] : this.current[e2] = t2;
            }
          }
          var ro = on;
          sn("\\noexpand", function(e2) {
            const t2 = e2.popToken();
            return e2.isExpandable(t2.text) && (t2.noexpand = true, t2.treatAsRelax = true), { tokens: [t2], numArgs: 0 };
          }), sn("\\expandafter", function(e2) {
            const t2 = e2.popToken();
            return e2.expandOnce(true), { tokens: [t2], numArgs: 0 };
          }), sn("\\@firstoftwo", function(e2) {
            return { tokens: e2.consumeArgs(2)[0], numArgs: 0 };
          }), sn("\\@secondoftwo", function(e2) {
            return { tokens: e2.consumeArgs(2)[1], numArgs: 0 };
          }), sn("\\@ifnextchar", function(e2) {
            const t2 = e2.consumeArgs(3);
            e2.consumeSpaces();
            const r5 = e2.future();
            return 1 === t2[0].length && t2[0][0].text === r5.text ? { tokens: t2[1], numArgs: 0 } : { tokens: t2[2], numArgs: 0 };
          }), sn("\\@ifstar", "\\@ifnextchar *{\\@firstoftwo{#1}}"), sn("\\TextOrMath", function(e2) {
            const t2 = e2.consumeArgs(2);
            return "text" === e2.mode ? { tokens: t2[0], numArgs: 0 } : { tokens: t2[1], numArgs: 0 };
          });
          const no = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8, 9: 9, a: 10, A: 10, b: 11, B: 11, c: 12, C: 12, d: 13, D: 13, e: 14, E: 14, f: 15, F: 15 };
          sn("\\char", function(e2) {
            let t2, r5 = e2.popToken(), o2 = 0;
            if ("'" === r5.text) t2 = 8, r5 = e2.popToken();
            else if ('"' === r5.text) t2 = 16, r5 = e2.popToken();
            else if ("`" === r5.text) if (r5 = e2.popToken(), "\\" === r5.text[0]) o2 = r5.text.charCodeAt(1);
            else {
              if ("EOF" === r5.text) throw new n("\\char` missing argument");
              o2 = r5.text.charCodeAt(0);
            }
            else t2 = 10;
            if (t2) {
              if (o2 = no[r5.text], null == o2 || o2 >= t2) throw new n("Invalid base-" + t2 + " digit " + r5.text);
              let s2;
              for (; null != (s2 = no[e2.future().text]) && s2 < t2; ) o2 *= t2, o2 += s2, e2.popToken();
            }
            return "\\@char{" + o2 + "}";
          });
          const oo = (e2, t2, r5, o2) => {
            let s2 = e2.consumeArg().tokens;
            if (1 !== s2.length) throw new n("\\newcommand's first argument must be a macro name");
            const i2 = s2[0].text, l2 = e2.isDefined(i2);
            if (l2 && !t2) throw new n("\\newcommand{" + i2 + "} attempting to redefine " + i2 + "; use \\renewcommand");
            if (!l2 && !r5) throw new n("\\renewcommand{" + i2 + "} when command " + i2 + " does not yet exist; use \\newcommand");
            let a2 = 0;
            if (s2 = e2.consumeArg().tokens, 1 === s2.length && "[" === s2[0].text) {
              let t3 = "", r6 = e2.expandNextToken();
              for (; "]" !== r6.text && "EOF" !== r6.text; ) t3 += r6.text, r6 = e2.expandNextToken();
              if (!t3.match(/^\s*[0-9]+\s*$/)) throw new n("Invalid number of arguments: " + t3);
              a2 = parseInt(t3), s2 = e2.consumeArg().tokens;
            }
            return l2 && o2 || e2.macros.set(i2, { tokens: s2, numArgs: a2 }), "";
          };
          sn("\\newcommand", (e2) => oo(e2, false, true, false)), sn("\\renewcommand", (e2) => oo(e2, true, false, false)), sn("\\providecommand", (e2) => oo(e2, true, true, true)), sn("\\message", (e2) => {
            const t2 = e2.consumeArgs(1)[0];
            return console.log(t2.reverse().map((e3) => e3.text).join("")), "";
          }), sn("\\errmessage", (e2) => {
            const t2 = e2.consumeArgs(1)[0];
            return console.error(t2.reverse().map((e3) => e3.text).join("")), "";
          }), sn("\\show", (e2) => {
            const t2 = e2.popToken(), r5 = t2.text;
            return console.log(t2, e2.macros.get(r5), _n[r5], ne.math[r5], ne.text[r5]), "";
          }), sn("\\bgroup", "{"), sn("\\egroup", "}"), sn("~", "\\nobreakspace"), sn("\\lq", "`"), sn("\\rq", "'"), sn("\\aa", "\\r a"), sn("\\AA", "\\r A"), sn("\\textcopyright", "\\html@mathml{\\textcircled{c}}{\\char`©}"), sn("\\copyright", "\\TextOrMath{\\textcopyright}{\\text{\\textcopyright}}"), sn("\\textregistered", "\\html@mathml{\\textcircled{\\scriptsize R}}{\\char`®}"), sn("ℬ", "\\mathscr{B}"), sn("ℰ", "\\mathscr{E}"), sn("ℱ", "\\mathscr{F}"), sn("ℋ", "\\mathscr{H}"), sn("ℐ", "\\mathscr{I}"), sn("ℒ", "\\mathscr{L}"), sn("ℳ", "\\mathscr{M}"), sn("ℛ", "\\mathscr{R}"), sn("ℭ", "\\mathfrak{C}"), sn("ℌ", "\\mathfrak{H}"), sn("ℨ", "\\mathfrak{Z}"), sn("\\Bbbk", "\\Bbb{k}"), sn("\\llap", "\\mathllap{\\textrm{#1}}"), sn("\\rlap", "\\mathrlap{\\textrm{#1}}"), sn("\\clap", "\\mathclap{\\textrm{#1}}"), sn("\\mathstrut", "\\vphantom{(}"), sn("\\underbar", "\\underline{\\text{#1}}"), sn("\\not", '\\html@mathml{\\mathrel{\\mathrlap\\@not}\\nobreak}{\\char"338}'), sn("\\neq", "\\html@mathml{\\mathrel{\\not=}}{\\mathrel{\\char`≠}}"), sn("\\ne", "\\neq"), sn("≠", "\\neq"), sn("\\notin", "\\html@mathml{\\mathrel{{\\in}\\mathllap{/\\mskip1mu}}}{\\mathrel{\\char`∉}}"), sn("∉", "\\notin"), sn("≘", "\\html@mathml{\\mathrel{=\\kern{-1em}\\raisebox{0.4em}{$\\scriptsize\\frown$}}}{\\mathrel{\\char`≘}}"), sn("≙", "\\html@mathml{\\stackrel{\\tiny\\wedge}{=}}{\\mathrel{\\char`≘}}"), sn("≚", "\\html@mathml{\\stackrel{\\tiny\\vee}{=}}{\\mathrel{\\char`≚}}"), sn("≛", "\\html@mathml{\\stackrel{\\scriptsize\\star}{=}}{\\mathrel{\\char`≛}}"), sn("≝", "\\html@mathml{\\stackrel{\\tiny\\mathrm{def}}{=}}{\\mathrel{\\char`≝}}"), sn("≞", "\\html@mathml{\\stackrel{\\tiny\\mathrm{m}}{=}}{\\mathrel{\\char`≞}}"), sn("≟", "\\html@mathml{\\stackrel{\\tiny?}{=}}{\\mathrel{\\char`≟}}"), sn("⟂", "\\perp"), sn("‼", "\\mathclose{!\\mkern-0.8mu!}"), sn("∌", "\\notni"), sn("⌜", "\\ulcorner"), sn("⌝", "\\urcorner"), sn("⌞", "\\llcorner"), sn("⌟", "\\lrcorner"), sn("©", "\\copyright"), sn("®", "\\textregistered"), sn("\\ulcorner", '\\html@mathml{\\@ulcorner}{\\mathop{\\char"231c}}'), sn("\\urcorner", '\\html@mathml{\\@urcorner}{\\mathop{\\char"231d}}'), sn("\\llcorner", '\\html@mathml{\\@llcorner}{\\mathop{\\char"231e}}'), sn("\\lrcorner", '\\html@mathml{\\@lrcorner}{\\mathop{\\char"231f}}'), sn("\\vdots", "{\\varvdots\\rule{0pt}{15pt}}"), sn("⋮", "\\vdots"), sn("\\varGamma", "\\mathit{\\Gamma}"), sn("\\varDelta", "\\mathit{\\Delta}"), sn("\\varTheta", "\\mathit{\\Theta}"), sn("\\varLambda", "\\mathit{\\Lambda}"), sn("\\varXi", "\\mathit{\\Xi}"), sn("\\varPi", "\\mathit{\\Pi}"), sn("\\varSigma", "\\mathit{\\Sigma}"), sn("\\varUpsilon", "\\mathit{\\Upsilon}"), sn("\\varPhi", "\\mathit{\\Phi}"), sn("\\varPsi", "\\mathit{\\Psi}"), sn("\\varOmega", "\\mathit{\\Omega}"), sn("\\substack", "\\begin{subarray}{c}#1\\end{subarray}"), sn("\\colon", "\\nobreak\\mskip2mu\\mathpunct{}\\mathchoice{\\mkern-3mu}{\\mkern-3mu}{}{}{:}\\mskip6mu\\relax"), sn("\\boxed", "\\fbox{$\\displaystyle{#1}$}"), sn("\\iff", "\\DOTSB\\;\\Longleftrightarrow\\;"), sn("\\implies", "\\DOTSB\\;\\Longrightarrow\\;"), sn("\\impliedby", "\\DOTSB\\;\\Longleftarrow\\;"), sn("\\dddot", "{\\overset{\\raisebox{-0.1ex}{\\normalsize ...}}{#1}}"), sn("\\ddddot", "{\\overset{\\raisebox{-0.1ex}{\\normalsize ....}}{#1}}");
          const so = { ",": "\\dotsc", "\\not": "\\dotsb", "+": "\\dotsb", "=": "\\dotsb", "<": "\\dotsb", ">": "\\dotsb", "-": "\\dotsb", "*": "\\dotsb", ":": "\\dotsb", "\\DOTSB": "\\dotsb", "\\coprod": "\\dotsb", "\\bigvee": "\\dotsb", "\\bigwedge": "\\dotsb", "\\biguplus": "\\dotsb", "\\bigcap": "\\dotsb", "\\bigcup": "\\dotsb", "\\prod": "\\dotsb", "\\sum": "\\dotsb", "\\bigotimes": "\\dotsb", "\\bigoplus": "\\dotsb", "\\bigodot": "\\dotsb", "\\bigsqcup": "\\dotsb", "\\And": "\\dotsb", "\\longrightarrow": "\\dotsb", "\\Longrightarrow": "\\dotsb", "\\longleftarrow": "\\dotsb", "\\Longleftarrow": "\\dotsb", "\\longleftrightarrow": "\\dotsb", "\\Longleftrightarrow": "\\dotsb", "\\mapsto": "\\dotsb", "\\longmapsto": "\\dotsb", "\\hookrightarrow": "\\dotsb", "\\doteq": "\\dotsb", "\\mathbin": "\\dotsb", "\\mathrel": "\\dotsb", "\\relbar": "\\dotsb", "\\Relbar": "\\dotsb", "\\xrightarrow": "\\dotsb", "\\xleftarrow": "\\dotsb", "\\DOTSI": "\\dotsi", "\\int": "\\dotsi", "\\oint": "\\dotsi", "\\iint": "\\dotsi", "\\iiint": "\\dotsi", "\\iiiint": "\\dotsi", "\\idotsint": "\\dotsi", "\\DOTSX": "\\dotsx" }, io = /* @__PURE__ */ new Set(["bin", "rel"]);
          sn("\\dots", function(e2) {
            let t2 = "\\dotso";
            const r5 = e2.expandAfterFuture().text;
            return r5 in so ? t2 = so[r5] : ("\\not" === r5.slice(0, 4) || r5 in ne.math && io.has(ne.math[r5].group)) && (t2 = "\\dotsb"), t2;
          });
          const lo = { ")": true, "]": true, "\\rbrack": true, "\\}": true, "\\rbrace": true, "\\rangle": true, "\\rceil": true, "\\rfloor": true, "\\rgroup": true, "\\rmoustache": true, "\\right": true, "\\bigr": true, "\\biggr": true, "\\Bigr": true, "\\Biggr": true, $: true, ";": true, ".": true, ",": true };
          sn("\\dotso", function(e2) {
            return e2.future().text in lo ? "\\ldots\\," : "\\ldots";
          }), sn("\\dotsc", function(e2) {
            const t2 = e2.future().text;
            return t2 in lo && "," !== t2 ? "\\ldots\\," : "\\ldots";
          }), sn("\\cdots", function(e2) {
            return e2.future().text in lo ? "\\@cdots\\," : "\\@cdots";
          }), sn("\\dotsb", "\\cdots"), sn("\\dotsm", "\\cdots"), sn("\\dotsi", "\\!\\cdots"), sn("\\dotsx", "\\ldots\\,"), sn("\\DOTSI", "\\relax"), sn("\\DOTSB", "\\relax"), sn("\\DOTSX", "\\relax"), sn("\\tmspace", "\\TextOrMath{\\kern#1#3}{\\mskip#1#2}\\relax"), sn("\\,", "\\tmspace+{3mu}{.1667em}"), sn("\\thinspace", "\\,"), sn("\\>", "\\mskip{4mu}"), sn("\\:", "\\tmspace+{4mu}{.2222em}"), sn("\\medspace", "\\:"), sn("\\;", "\\tmspace+{5mu}{.2777em}"), sn("\\thickspace", "\\;"), sn("\\!", "\\tmspace-{3mu}{.1667em}"), sn("\\negthinspace", "\\!"), sn("\\negmedspace", "\\tmspace-{4mu}{.2222em}"), sn("\\negthickspace", "\\tmspace-{5mu}{.277em}"), sn("\\enspace", "\\kern.5em "), sn("\\enskip", "\\hskip.5em\\relax"), sn("\\quad", "\\hskip1em\\relax"), sn("\\qquad", "\\hskip2em\\relax"), sn("\\tag", "\\@ifstar\\tag@literal\\tag@paren"), sn("\\tag@paren", "\\tag@literal{({#1})}"), sn("\\tag@literal", (e2) => {
            if (e2.macros.get("\\df@tag")) throw new n("Multiple \\tag");
            return "\\gdef\\df@tag{\\text{#1}}";
          }), sn("\\bmod", "\\mathchoice{\\mskip1mu}{\\mskip1mu}{\\mskip5mu}{\\mskip5mu}\\mathbin{\\rm mod}\\mathchoice{\\mskip1mu}{\\mskip1mu}{\\mskip5mu}{\\mskip5mu}"), sn("\\pod", "\\allowbreak\\mathchoice{\\mkern18mu}{\\mkern8mu}{\\mkern8mu}{\\mkern8mu}(#1)"), sn("\\pmod", "\\pod{{\\rm mod}\\mkern6mu#1}"), sn("\\mod", "\\allowbreak\\mathchoice{\\mkern18mu}{\\mkern12mu}{\\mkern12mu}{\\mkern12mu}{\\rm mod}\\,\\,#1"), sn("\\newline", "\\\\\\relax"), sn("\\TeX", "\\textrm{\\html@mathml{T\\kern-.1667em\\raisebox{-.5ex}{E}\\kern-.125emX}{TeX}}");
          const ao = O(K["Main-Regular"]["T".charCodeAt(0)][1] - 0.7 * K["Main-Regular"]["A".charCodeAt(0)][1]);
          sn("\\LaTeX", "\\textrm{\\html@mathml{L\\kern-.36em\\raisebox{" + ao + "}{\\scriptstyle A}\\kern-.15em\\TeX}{LaTeX}}"), sn("\\KaTeX", "\\textrm{\\html@mathml{K\\kern-.17em\\raisebox{" + ao + "}{\\scriptstyle A}\\kern-.15em\\TeX}{KaTeX}}"), sn("\\hspace", "\\@ifstar\\@hspacer\\@hspace"), sn("\\@hspace", "\\hskip #1\\relax"), sn("\\@hspacer", "\\rule{0pt}{0pt}\\hskip #1\\relax"), sn("\\ordinarycolon", ":"), sn("\\vcentcolon", "\\mathrel{\\mathop\\ordinarycolon}"), sn("\\dblcolon", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-.9mu}\\vcentcolon}}{\\mathop{\\char"2237}}'), sn("\\coloneqq", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}=}}{\\mathop{\\char"2254}}'), sn("\\Coloneqq", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}=}}{\\mathop{\\char"2237\\char"3d}}'), sn("\\coloneq", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}\\mathrel{-}}}{\\mathop{\\char"3a\\char"2212}}'), sn("\\Coloneq", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}\\mathrel{-}}}{\\mathop{\\char"2237\\char"2212}}'), sn("\\eqqcolon", '\\html@mathml{\\mathrel{=\\mathrel{\\mkern-1.2mu}\\vcentcolon}}{\\mathop{\\char"2255}}'), sn("\\Eqqcolon", '\\html@mathml{\\mathrel{=\\mathrel{\\mkern-1.2mu}\\dblcolon}}{\\mathop{\\char"3d\\char"2237}}'), sn("\\eqcolon", '\\html@mathml{\\mathrel{\\mathrel{-}\\mathrel{\\mkern-1.2mu}\\vcentcolon}}{\\mathop{\\char"2239}}'), sn("\\Eqcolon", '\\html@mathml{\\mathrel{\\mathrel{-}\\mathrel{\\mkern-1.2mu}\\dblcolon}}{\\mathop{\\char"2212\\char"2237}}'), sn("\\colonapprox", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}\\approx}}{\\mathop{\\char"3a\\char"2248}}'), sn("\\Colonapprox", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}\\approx}}{\\mathop{\\char"2237\\char"2248}}'), sn("\\colonsim", '\\html@mathml{\\mathrel{\\vcentcolon\\mathrel{\\mkern-1.2mu}\\sim}}{\\mathop{\\char"3a\\char"223c}}'), sn("\\Colonsim", '\\html@mathml{\\mathrel{\\dblcolon\\mathrel{\\mkern-1.2mu}\\sim}}{\\mathop{\\char"2237\\char"223c}}'), sn("∷", "\\dblcolon"), sn("∹", "\\eqcolon"), sn("≔", "\\coloneqq"), sn("≕", "\\eqqcolon"), sn("⩴", "\\Coloneqq"), sn("\\ratio", "\\vcentcolon"), sn("\\coloncolon", "\\dblcolon"), sn("\\colonequals", "\\coloneqq"), sn("\\coloncolonequals", "\\Coloneqq"), sn("\\equalscolon", "\\eqqcolon"), sn("\\equalscoloncolon", "\\Eqqcolon"), sn("\\colonminus", "\\coloneq"), sn("\\coloncolonminus", "\\Coloneq"), sn("\\minuscolon", "\\eqcolon"), sn("\\minuscoloncolon", "\\Eqcolon"), sn("\\coloncolonapprox", "\\Colonapprox"), sn("\\coloncolonsim", "\\Colonsim"), sn("\\simcolon", "\\mathrel{\\sim\\mathrel{\\mkern-1.2mu}\\vcentcolon}"), sn("\\simcoloncolon", "\\mathrel{\\sim\\mathrel{\\mkern-1.2mu}\\dblcolon}"), sn("\\approxcolon", "\\mathrel{\\approx\\mathrel{\\mkern-1.2mu}\\vcentcolon}"), sn("\\approxcoloncolon", "\\mathrel{\\approx\\mathrel{\\mkern-1.2mu}\\dblcolon}"), sn("\\notni", "\\html@mathml{\\not\\ni}{\\mathrel{\\char`∌}}"), sn("\\limsup", "\\DOTSB\\operatorname*{lim\\,sup}"), sn("\\liminf", "\\DOTSB\\operatorname*{lim\\,inf}"), sn("\\injlim", "\\DOTSB\\operatorname*{inj\\,lim}"), sn("\\projlim", "\\DOTSB\\operatorname*{proj\\,lim}"), sn("\\varlimsup", "\\DOTSB\\operatorname*{\\overline{lim}}"), sn("\\varliminf", "\\DOTSB\\operatorname*{\\underline{lim}}"), sn("\\varinjlim", "\\DOTSB\\operatorname*{\\underrightarrow{lim}}"), sn("\\varprojlim", "\\DOTSB\\operatorname*{\\underleftarrow{lim}}"), sn("\\gvertneqq", "\\html@mathml{\\@gvertneqq}{≩}"), sn("\\lvertneqq", "\\html@mathml{\\@lvertneqq}{≨}"), sn("\\ngeqq", "\\html@mathml{\\@ngeqq}{≱}"), sn("\\ngeqslant", "\\html@mathml{\\@ngeqslant}{≱}"), sn("\\nleqq", "\\html@mathml{\\@nleqq}{≰}"), sn("\\nleqslant", "\\html@mathml{\\@nleqslant}{≰}"), sn("\\nshortmid", "\\html@mathml{\\@nshortmid}{∤}"), sn("\\nshortparallel", "\\html@mathml{\\@nshortparallel}{∦}"), sn("\\nsubseteqq", "\\html@mathml{\\@nsubseteqq}{⊈}"), sn("\\nsupseteqq", "\\html@mathml{\\@nsupseteqq}{⊉}"), sn("\\varsubsetneq", "\\html@mathml{\\@varsubsetneq}{⊊}"), sn("\\varsubsetneqq", "\\html@mathml{\\@varsubsetneqq}{⫋}"), sn("\\varsupsetneq", "\\html@mathml{\\@varsupsetneq}{⊋}"), sn("\\varsupsetneqq", "\\html@mathml{\\@varsupsetneqq}{⫌}"), sn("\\imath", "\\html@mathml{\\@imath}{ı}"), sn("\\jmath", "\\html@mathml{\\@jmath}{ȷ}"), sn("\\llbracket", "\\html@mathml{\\mathopen{[\\mkern-3.2mu[}}{\\mathopen{\\char`⟦}}"), sn("\\rrbracket", "\\html@mathml{\\mathclose{]\\mkern-3.2mu]}}{\\mathclose{\\char`⟧}}"), sn("⟦", "\\llbracket"), sn("⟧", "\\rrbracket"), sn("\\lBrace", "\\html@mathml{\\mathopen{\\{\\mkern-3.2mu[}}{\\mathopen{\\char`⦃}}"), sn("\\rBrace", "\\html@mathml{\\mathclose{]\\mkern-3.2mu\\}}}{\\mathclose{\\char`⦄}}"), sn("⦃", "\\lBrace"), sn("⦄", "\\rBrace"), sn("\\minuso", "\\mathbin{\\html@mathml{{\\mathrlap{\\mathchoice{\\kern{0.145em}}{\\kern{0.145em}}{\\kern{0.1015em}}{\\kern{0.0725em}}\\circ}{-}}}{\\char`⦵}}"), sn("⦵", "\\minuso"), sn("\\darr", "\\downarrow"), sn("\\dArr", "\\Downarrow"), sn("\\Darr", "\\Downarrow"), sn("\\lang", "\\langle"), sn("\\rang", "\\rangle"), sn("\\uarr", "\\uparrow"), sn("\\uArr", "\\Uparrow"), sn("\\Uarr", "\\Uparrow"), sn("\\N", "\\mathbb{N}"), sn("\\R", "\\mathbb{R}"), sn("\\Z", "\\mathbb{Z}"), sn("\\alef", "\\aleph"), sn("\\alefsym", "\\aleph"), sn("\\Alpha", "\\mathrm{A}"), sn("\\Beta", "\\mathrm{B}"), sn("\\bull", "\\bullet"), sn("\\Chi", "\\mathrm{X}"), sn("\\clubs", "\\clubsuit"), sn("\\cnums", "\\mathbb{C}"), sn("\\Complex", "\\mathbb{C}"), sn("\\Dagger", "\\ddagger"), sn("\\diamonds", "\\diamondsuit"), sn("\\empty", "\\emptyset"), sn("\\Epsilon", "\\mathrm{E}"), sn("\\Eta", "\\mathrm{H}"), sn("\\exist", "\\exists"), sn("\\harr", "\\leftrightarrow"), sn("\\hArr", "\\Leftrightarrow"), sn("\\Harr", "\\Leftrightarrow"), sn("\\hearts", "\\heartsuit"), sn("\\image", "\\Im"), sn("\\infin", "\\infty"), sn("\\Iota", "\\mathrm{I}"), sn("\\isin", "\\in"), sn("\\Kappa", "\\mathrm{K}"), sn("\\larr", "\\leftarrow"), sn("\\lArr", "\\Leftarrow"), sn("\\Larr", "\\Leftarrow"), sn("\\lrarr", "\\leftrightarrow"), sn("\\lrArr", "\\Leftrightarrow"), sn("\\Lrarr", "\\Leftrightarrow"), sn("\\Mu", "\\mathrm{M}"), sn("\\natnums", "\\mathbb{N}"), sn("\\Nu", "\\mathrm{N}"), sn("\\Omicron", "\\mathrm{O}"), sn("\\plusmn", "\\pm"), sn("\\rarr", "\\rightarrow"), sn("\\rArr", "\\Rightarrow"), sn("\\Rarr", "\\Rightarrow"), sn("\\real", "\\Re"), sn("\\reals", "\\mathbb{R}"), sn("\\Reals", "\\mathbb{R}"), sn("\\Rho", "\\mathrm{P}"), sn("\\sdot", "\\cdot"), sn("\\sect", "\\S"), sn("\\spades", "\\spadesuit"), sn("\\sub", "\\subset"), sn("\\sube", "\\subseteq"), sn("\\supe", "\\supseteq"), sn("\\Tau", "\\mathrm{T}"), sn("\\thetasym", "\\vartheta"), sn("\\weierp", "\\wp"), sn("\\Zeta", "\\mathrm{Z}"), sn("\\argmin", "\\DOTSB\\operatorname*{arg\\,min}"), sn("\\argmax", "\\DOTSB\\operatorname*{arg\\,max}"), sn("\\plim", "\\DOTSB\\mathop{\\operatorname{plim}}\\limits"), sn("\\bra", "\\mathinner{\\langle{#1}|}"), sn("\\ket", "\\mathinner{|{#1}\\rangle}"), sn("\\braket", "\\mathinner{\\langle{#1}\\rangle}"), sn("\\Bra", "\\left\\langle#1\\right|"), sn("\\Ket", "\\left|#1\\right\\rangle");
          const co = (e2) => (t2) => {
            const r5 = t2.consumeArg().tokens, n2 = t2.consumeArg().tokens, o2 = t2.consumeArg().tokens, s2 = t2.consumeArg().tokens, i2 = t2.macros.get("|"), l2 = t2.macros.get("\\|");
            t2.macros.beginGroup();
            const a2 = (t3) => (r6) => {
              e2 && (r6.macros.set("|", i2), o2.length && r6.macros.set("\\|", l2));
              let s3 = t3;
              if (!t3 && o2.length) {
                "|" === r6.future().text && (r6.popToken(), s3 = true);
              }
              return { tokens: s3 ? o2 : n2, numArgs: 0 };
            };
            t2.macros.set("|", a2(false)), o2.length && t2.macros.set("\\|", a2(true));
            const c2 = t2.consumeArg().tokens, h3 = t2.expandTokens([...s2, ...c2, ...r5]);
            return t2.macros.endGroup(), { tokens: h3.reverse(), numArgs: 0 };
          };
          sn("\\bra@ket", co(false)), sn("\\bra@set", co(true)), sn("\\Braket", "\\bra@ket{\\left\\langle}{\\,\\middle\\vert\\,}{\\,\\middle\\vert\\,}{\\right\\rangle}"), sn("\\Set", "\\bra@set{\\left\\{\\:}{\\;\\middle\\vert\\;}{\\;\\middle\\Vert\\;}{\\:\\right\\}}"), sn("\\set", "\\bra@set{\\{\\,}{\\mid}{}{\\,\\}}"), sn("\\angln", "{\\angl n}"), sn("\\blue", "\\textcolor{##6495ed}{#1}"), sn("\\orange", "\\textcolor{##ffa500}{#1}"), sn("\\pink", "\\textcolor{##ff00af}{#1}"), sn("\\red", "\\textcolor{##df0030}{#1}"), sn("\\green", "\\textcolor{##28ae7b}{#1}"), sn("\\gray", "\\textcolor{gray}{#1}"), sn("\\purple", "\\textcolor{##9d38bd}{#1}"), sn("\\blueA", "\\textcolor{##ccfaff}{#1}"), sn("\\blueB", "\\textcolor{##80f6ff}{#1}"), sn("\\blueC", "\\textcolor{##63d9ea}{#1}"), sn("\\blueD", "\\textcolor{##11accd}{#1}"), sn("\\blueE", "\\textcolor{##0c7f99}{#1}"), sn("\\tealA", "\\textcolor{##94fff5}{#1}"), sn("\\tealB", "\\textcolor{##26edd5}{#1}"), sn("\\tealC", "\\textcolor{##01d1c1}{#1}"), sn("\\tealD", "\\textcolor{##01a995}{#1}"), sn("\\tealE", "\\textcolor{##208170}{#1}"), sn("\\greenA", "\\textcolor{##b6ffb0}{#1}"), sn("\\greenB", "\\textcolor{##8af281}{#1}"), sn("\\greenC", "\\textcolor{##74cf70}{#1}"), sn("\\greenD", "\\textcolor{##1fab54}{#1}"), sn("\\greenE", "\\textcolor{##0d923f}{#1}"), sn("\\goldA", "\\textcolor{##ffd0a9}{#1}"), sn("\\goldB", "\\textcolor{##ffbb71}{#1}"), sn("\\goldC", "\\textcolor{##ff9c39}{#1}"), sn("\\goldD", "\\textcolor{##e07d10}{#1}"), sn("\\goldE", "\\textcolor{##a75a05}{#1}"), sn("\\redA", "\\textcolor{##fca9a9}{#1}"), sn("\\redB", "\\textcolor{##ff8482}{#1}"), sn("\\redC", "\\textcolor{##f9685d}{#1}"), sn("\\redD", "\\textcolor{##e84d39}{#1}"), sn("\\redE", "\\textcolor{##bc2612}{#1}"), sn("\\maroonA", "\\textcolor{##ffbde0}{#1}"), sn("\\maroonB", "\\textcolor{##ff92c6}{#1}"), sn("\\maroonC", "\\textcolor{##ed5fa6}{#1}"), sn("\\maroonD", "\\textcolor{##ca337c}{#1}"), sn("\\maroonE", "\\textcolor{##9e034e}{#1}"), sn("\\purpleA", "\\textcolor{##ddd7ff}{#1}"), sn("\\purpleB", "\\textcolor{##c6b9fc}{#1}"), sn("\\purpleC", "\\textcolor{##aa87ff}{#1}"), sn("\\purpleD", "\\textcolor{##7854ab}{#1}"), sn("\\purpleE", "\\textcolor{##543b78}{#1}"), sn("\\mintA", "\\textcolor{##f5f9e8}{#1}"), sn("\\mintB", "\\textcolor{##edf2df}{#1}"), sn("\\mintC", "\\textcolor{##e0e5cc}{#1}"), sn("\\grayA", "\\textcolor{##f6f7f7}{#1}"), sn("\\grayB", "\\textcolor{##f0f1f2}{#1}"), sn("\\grayC", "\\textcolor{##e3e5e6}{#1}"), sn("\\grayD", "\\textcolor{##d6d8da}{#1}"), sn("\\grayE", "\\textcolor{##babec2}{#1}"), sn("\\grayF", "\\textcolor{##888d93}{#1}"), sn("\\grayG", "\\textcolor{##626569}{#1}"), sn("\\grayH", "\\textcolor{##3b3e40}{#1}"), sn("\\grayI", "\\textcolor{##21242c}{#1}"), sn("\\kaBlue", "\\textcolor{##314453}{#1}"), sn("\\kaGreen", "\\textcolor{##71B307}{#1}");
          const ho = { "^": true, _: true, "\\limits": true, "\\nolimits": true };
          class mo {
            constructor(e2, t2, r5) {
              this.settings = void 0, this.expansionCount = void 0, this.lexer = void 0, this.macros = void 0, this.stack = void 0, this.mode = void 0, this.settings = t2, this.expansionCount = 0, this.feed(e2), this.macros = new to(ro, t2.macros), this.mode = r5, this.stack = [];
            }
            feed(e2) {
              this.lexer = new eo(e2, this.settings);
            }
            switchMode(e2) {
              this.mode = e2;
            }
            beginGroup() {
              this.macros.beginGroup();
            }
            endGroup() {
              this.macros.endGroup();
            }
            endGroups() {
              this.macros.endGroups();
            }
            future() {
              return 0 === this.stack.length && this.pushToken(this.lexer.lex()), this.stack[this.stack.length - 1];
            }
            popToken() {
              return this.future(), this.stack.pop();
            }
            pushToken(e2) {
              this.stack.push(e2);
            }
            pushTokens(e2) {
              this.stack.push(...e2);
            }
            scanArgument(e2) {
              let t2, r5, n2;
              if (e2) {
                if (this.consumeSpaces(), "[" !== this.future().text) return null;
                t2 = this.popToken(), { tokens: n2, end: r5 } = this.consumeArg(["]"]);
              } else ({ tokens: n2, start: t2, end: r5 } = this.consumeArg());
              return this.pushToken(new an("EOF", r5.loc)), this.pushTokens(n2), new an("", ln.range(t2, r5));
            }
            consumeSpaces() {
              for (; ; ) {
                if (" " !== this.future().text) break;
                this.stack.pop();
              }
            }
            consumeArg(e2) {
              const t2 = [], r5 = e2 && e2.length > 0;
              r5 || this.consumeSpaces();
              const o2 = this.future();
              let s2, i2 = 0, l2 = 0;
              do {
                if (s2 = this.popToken(), t2.push(s2), "{" === s2.text) ++i2;
                else if ("}" === s2.text) {
                  if (--i2, -1 === i2) throw new n("Extra }", s2);
                } else if ("EOF" === s2.text) throw new n("Unexpected end of input in a macro argument, expected '" + (e2 && r5 ? e2[l2] : "}") + "'", s2);
                if (e2 && r5) if ((0 === i2 || 1 === i2 && "{" === e2[l2]) && s2.text === e2[l2]) {
                  if (++l2, l2 === e2.length) {
                    t2.splice(-l2, l2);
                    break;
                  }
                } else l2 = 0;
              } while (0 !== i2 || r5);
              return "{" === o2.text && "}" === t2[t2.length - 1].text && (t2.pop(), t2.shift()), t2.reverse(), { tokens: t2, start: o2, end: s2 };
            }
            consumeArgs(e2, t2) {
              if (t2) {
                if (t2.length !== e2 + 1) throw new n("The length of delimiters doesn't match the number of args!");
                const r6 = t2[0];
                for (let e3 = 0; e3 < r6.length; e3++) {
                  const t3 = this.popToken();
                  if (r6[e3] !== t3.text) throw new n("Use of the macro doesn't match its definition", t3);
                }
              }
              const r5 = [];
              for (let n2 = 0; n2 < e2; n2++) r5.push(this.consumeArg(t2 && t2[n2 + 1]).tokens);
              return r5;
            }
            countExpansion(e2) {
              if (this.expansionCount += e2, this.expansionCount > this.settings.maxExpand) throw new n("Too many expansions: infinite loop or need to increase maxExpand setting");
            }
            expandOnce(e2) {
              const t2 = this.popToken(), r5 = t2.text, o2 = t2.noexpand ? null : this._getExpansion(r5);
              if (null == o2 || e2 && o2.unexpandable) {
                if (e2 && null == o2 && "\\" === r5[0] && !this.isDefined(r5)) throw new n("Undefined control sequence: " + r5);
                return this.pushToken(t2), false;
              }
              this.countExpansion(1);
              let s2 = o2.tokens;
              const i2 = this.consumeArgs(o2.numArgs, o2.delimiters);
              if (o2.numArgs) {
                s2 = s2.slice();
                for (let e3 = s2.length - 1; e3 >= 0; --e3) {
                  let t3 = s2[e3];
                  if ("#" === t3.text) {
                    if (0 === e3) throw new n("Incomplete placeholder at end of macro body", t3);
                    if (t3 = s2[--e3], "#" === t3.text) s2.splice(e3 + 1, 1);
                    else {
                      if (!/^[1-9]$/.test(t3.text)) throw new n("Not a valid argument number", t3);
                      s2.splice(e3, 2, ...i2[+t3.text - 1]);
                    }
                  }
                }
              }
              return this.pushTokens(s2), s2.length;
            }
            expandAfterFuture() {
              return this.expandOnce(), this.future();
            }
            expandNextToken() {
              for (; ; ) if (false === this.expandOnce()) {
                const e2 = this.stack.pop();
                return e2.treatAsRelax && (e2.text = "\\relax"), e2;
              }
            }
            expandMacro(e2) {
              return this.macros.has(e2) ? this.expandTokens([new an(e2)]) : void 0;
            }
            expandTokens(e2) {
              const t2 = [], r5 = this.stack.length;
              for (this.pushTokens(e2); this.stack.length > r5; ) if (false === this.expandOnce(true)) {
                const e3 = this.stack.pop();
                e3.treatAsRelax && (e3.noexpand = false, e3.treatAsRelax = false), t2.push(e3);
              }
              return this.countExpansion(t2.length), t2;
            }
            expandMacroAsText(e2) {
              const t2 = this.expandMacro(e2);
              return t2 ? t2.map((e3) => e3.text).join("") : t2;
            }
            _getExpansion(e2) {
              const t2 = this.macros.get(e2);
              if (null == t2) return t2;
              if (1 === e2.length) {
                const t3 = this.lexer.catcodes[e2];
                if (null != t3 && 13 !== t3) return;
              }
              const r5 = "function" == typeof t2 ? t2(this) : t2;
              if ("string" == typeof r5) {
                let e3 = 0;
                if (r5.includes("#")) {
                  const t4 = r5.replace(/##/g, "");
                  for (; t4.includes("#" + (e3 + 1)); ) ++e3;
                }
                const t3 = new eo(r5, this.settings), n2 = [];
                let o2 = t3.lex();
                for (; "EOF" !== o2.text; ) n2.push(o2), o2 = t3.lex();
                n2.reverse();
                return { tokens: n2, numArgs: e3 };
              }
              return r5;
            }
            isDefined(e2) {
              return this.macros.has(e2) || _n.hasOwnProperty(e2) || ne.math.hasOwnProperty(e2) || ne.text.hasOwnProperty(e2) || ho.hasOwnProperty(e2);
            }
            isExpandable(e2) {
              const t2 = this.macros.get(e2);
              return null != t2 ? "string" == typeof t2 || "function" == typeof t2 || !t2.unexpandable : _n.hasOwnProperty(e2) && !_n[e2].primitive;
            }
          }
          const uo = /^[\u208a\u208b\u208c\u208d\u208e\u2080\u2081\u2082\u2083\u2084\u2085\u2086\u2087\u2088\u2089\u2090\u2091\u2095\u1d62\u2c7c\u2096\u2097\u2098\u2099\u2092\u209a\u1d63\u209b\u209c\u1d64\u1d65\u2093\u1d66\u1d67\u1d68\u1d69\u1d6a]/, po = Object.freeze({ "₊": "+", "₋": "-", "₌": "=", "₍": "(", "₎": ")", "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9", "ₐ": "a", "ₑ": "e", "ₕ": "h", "ᵢ": "i", "ⱼ": "j", "ₖ": "k", "ₗ": "l", "ₘ": "m", "ₙ": "n", "ₒ": "o", "ₚ": "p", "ᵣ": "r", "ₛ": "s", "ₜ": "t", "ᵤ": "u", "ᵥ": "v", "ₓ": "x", "ᵦ": "β", "ᵧ": "γ", "ᵨ": "ρ", "ᵩ": "ϕ", "ᵪ": "χ", "⁺": "+", "⁻": "-", "⁼": "=", "⁽": "(", "⁾": ")", "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "ᴬ": "A", "ᴮ": "B", "ᴰ": "D", "ᴱ": "E", "ᴳ": "G", "ᴴ": "H", "ᴵ": "I", "ᴶ": "J", "ᴷ": "K", "ᴸ": "L", "ᴹ": "M", "ᴺ": "N", "ᴼ": "O", "ᴾ": "P", "ᴿ": "R", "ᵀ": "T", "ᵁ": "U", "ⱽ": "V", "ᵂ": "W", "ᵃ": "a", "ᵇ": "b", "ᶜ": "c", "ᵈ": "d", "ᵉ": "e", "ᶠ": "f", "ᵍ": "g", "ʰ": "h", "ⁱ": "i", "ʲ": "j", "ᵏ": "k", "ˡ": "l", "ᵐ": "m", "ⁿ": "n", "ᵒ": "o", "ᵖ": "p", "ʳ": "r", "ˢ": "s", "ᵗ": "t", "ᵘ": "u", "ᵛ": "v", "ʷ": "w", "ˣ": "x", "ʸ": "y", "ᶻ": "z", "ᵝ": "β", "ᵞ": "γ", "ᵟ": "δ", "ᵠ": "ϕ", "ᵡ": "χ", "ᶿ": "θ" }), go2 = { "́": { text: "\\'", math: "\\acute" }, "̀": { text: "\\`", math: "\\grave" }, "̈": { text: '\\"', math: "\\ddot" }, "̃": { text: "\\~", math: "\\tilde" }, "̄": { text: "\\=", math: "\\bar" }, "̆": { text: "\\u", math: "\\breve" }, "̌": { text: "\\v", math: "\\check" }, "̂": { text: "\\^", math: "\\hat" }, "̇": { text: "\\.", math: "\\dot" }, "̊": { text: "\\r", math: "\\mathring" }, "̋": { text: "\\H" }, "̧": { text: "\\c" } }, fo = { "á": "á", "à": "à", "ä": "ä", "ǟ": "ǟ", "ã": "ã", "ā": "ā", "ă": "ă", "ắ": "ắ", "ằ": "ằ", "ẵ": "ẵ", "ǎ": "ǎ", "â": "â", "ấ": "ấ", "ầ": "ầ", "ẫ": "ẫ", "ȧ": "ȧ", "ǡ": "ǡ", "å": "å", "ǻ": "ǻ", "ḃ": "ḃ", "ć": "ć", "ḉ": "ḉ", "č": "č", "ĉ": "ĉ", "ċ": "ċ", "ç": "ç", "ď": "ď", "ḋ": "ḋ", "ḑ": "ḑ", "é": "é", "è": "è", "ë": "ë", "ẽ": "ẽ", "ē": "ē", "ḗ": "ḗ", "ḕ": "ḕ", "ĕ": "ĕ", "ḝ": "ḝ", "ě": "ě", "ê": "ê", "ế": "ế", "ề": "ề", "ễ": "ễ", "ė": "ė", "ȩ": "ȩ", "ḟ": "ḟ", "ǵ": "ǵ", "ḡ": "ḡ", "ğ": "ğ", "ǧ": "ǧ", "ĝ": "ĝ", "ġ": "ġ", "ģ": "ģ", "ḧ": "ḧ", "ȟ": "ȟ", "ĥ": "ĥ", "ḣ": "ḣ", "ḩ": "ḩ", "í": "í", "ì": "ì", "ï": "ï", "ḯ": "ḯ", "ĩ": "ĩ", "ī": "ī", "ĭ": "ĭ", "ǐ": "ǐ", "î": "î", "ǰ": "ǰ", "ĵ": "ĵ", "ḱ": "ḱ", "ǩ": "ǩ", "ķ": "ķ", "ĺ": "ĺ", "ľ": "ľ", "ļ": "ļ", "ḿ": "ḿ", "ṁ": "ṁ", "ń": "ń", "ǹ": "ǹ", "ñ": "ñ", "ň": "ň", "ṅ": "ṅ", "ņ": "ņ", "ó": "ó", "ò": "ò", "ö": "ö", "ȫ": "ȫ", "õ": "õ", "ṍ": "ṍ", "ṏ": "ṏ", "ȭ": "ȭ", "ō": "ō", "ṓ": "ṓ", "ṑ": "ṑ", "ŏ": "ŏ", "ǒ": "ǒ", "ô": "ô", "ố": "ố", "ồ": "ồ", "ỗ": "ỗ", "ȯ": "ȯ", "ȱ": "ȱ", "ő": "ő", "ṕ": "ṕ", "ṗ": "ṗ", "ŕ": "ŕ", "ř": "ř", "ṙ": "ṙ", "ŗ": "ŗ", "ś": "ś", "ṥ": "ṥ", "š": "š", "ṧ": "ṧ", "ŝ": "ŝ", "ṡ": "ṡ", "ş": "ş", "ẗ": "ẗ", "ť": "ť", "ṫ": "ṫ", "ţ": "ţ", "ú": "ú", "ù": "ù", "ü": "ü", "ǘ": "ǘ", "ǜ": "ǜ", "ǖ": "ǖ", "ǚ": "ǚ", "ũ": "ũ", "ṹ": "ṹ", "ū": "ū", "ṻ": "ṻ", "ŭ": "ŭ", "ǔ": "ǔ", "û": "û", "ů": "ů", "ű": "ű", "ṽ": "ṽ", "ẃ": "ẃ", "ẁ": "ẁ", "ẅ": "ẅ", "ŵ": "ŵ", "ẇ": "ẇ", "ẘ": "ẘ", "ẍ": "ẍ", "ẋ": "ẋ", "ý": "ý", "ỳ": "ỳ", "ÿ": "ÿ", "ỹ": "ỹ", "ȳ": "ȳ", "ŷ": "ŷ", "ẏ": "ẏ", "ẙ": "ẙ", "ź": "ź", "ž": "ž", "ẑ": "ẑ", "ż": "ż", "Á": "Á", "À": "À", "Ä": "Ä", "Ǟ": "Ǟ", "Ã": "Ã", "Ā": "Ā", "Ă": "Ă", "Ắ": "Ắ", "Ằ": "Ằ", "Ẵ": "Ẵ", "Ǎ": "Ǎ", "Â": "Â", "Ấ": "Ấ", "Ầ": "Ầ", "Ẫ": "Ẫ", "Ȧ": "Ȧ", "Ǡ": "Ǡ", "Å": "Å", "Ǻ": "Ǻ", "Ḃ": "Ḃ", "Ć": "Ć", "Ḉ": "Ḉ", "Č": "Č", "Ĉ": "Ĉ", "Ċ": "Ċ", "Ç": "Ç", "Ď": "Ď", "Ḋ": "Ḋ", "Ḑ": "Ḑ", "É": "É", "È": "È", "Ë": "Ë", "Ẽ": "Ẽ", "Ē": "Ē", "Ḗ": "Ḗ", "Ḕ": "Ḕ", "Ĕ": "Ĕ", "Ḝ": "Ḝ", "Ě": "Ě", "Ê": "Ê", "Ế": "Ế", "Ề": "Ề", "Ễ": "Ễ", "Ė": "Ė", "Ȩ": "Ȩ", "Ḟ": "Ḟ", "Ǵ": "Ǵ", "Ḡ": "Ḡ", "Ğ": "Ğ", "Ǧ": "Ǧ", "Ĝ": "Ĝ", "Ġ": "Ġ", "Ģ": "Ģ", "Ḧ": "Ḧ", "Ȟ": "Ȟ", "Ĥ": "Ĥ", "Ḣ": "Ḣ", "Ḩ": "Ḩ", "Í": "Í", "Ì": "Ì", "Ï": "Ï", "Ḯ": "Ḯ", "Ĩ": "Ĩ", "Ī": "Ī", "Ĭ": "Ĭ", "Ǐ": "Ǐ", "Î": "Î", "İ": "İ", "Ĵ": "Ĵ", "Ḱ": "Ḱ", "Ǩ": "Ǩ", "Ķ": "Ķ", "Ĺ": "Ĺ", "Ľ": "Ľ", "Ļ": "Ļ", "Ḿ": "Ḿ", "Ṁ": "Ṁ", "Ń": "Ń", "Ǹ": "Ǹ", "Ñ": "Ñ", "Ň": "Ň", "Ṅ": "Ṅ", "Ņ": "Ņ", "Ó": "Ó", "Ò": "Ò", "Ö": "Ö", "Ȫ": "Ȫ", "Õ": "Õ", "Ṍ": "Ṍ", "Ṏ": "Ṏ", "Ȭ": "Ȭ", "Ō": "Ō", "Ṓ": "Ṓ", "Ṑ": "Ṑ", "Ŏ": "Ŏ", "Ǒ": "Ǒ", "Ô": "Ô", "Ố": "Ố", "Ồ": "Ồ", "Ỗ": "Ỗ", "Ȯ": "Ȯ", "Ȱ": "Ȱ", "Ő": "Ő", "Ṕ": "Ṕ", "Ṗ": "Ṗ", "Ŕ": "Ŕ", "Ř": "Ř", "Ṙ": "Ṙ", "Ŗ": "Ŗ", "Ś": "Ś", "Ṥ": "Ṥ", "Š": "Š", "Ṧ": "Ṧ", "Ŝ": "Ŝ", "Ṡ": "Ṡ", "Ş": "Ş", "Ť": "Ť", "Ṫ": "Ṫ", "Ţ": "Ţ", "Ú": "Ú", "Ù": "Ù", "Ü": "Ü", "Ǘ": "Ǘ", "Ǜ": "Ǜ", "Ǖ": "Ǖ", "Ǚ": "Ǚ", "Ũ": "Ũ", "Ṹ": "Ṹ", "Ū": "Ū", "Ṻ": "Ṻ", "Ŭ": "Ŭ", "Ǔ": "Ǔ", "Û": "Û", "Ů": "Ů", "Ű": "Ű", "Ṽ": "Ṽ", "Ẃ": "Ẃ", "Ẁ": "Ẁ", "Ẅ": "Ẅ", "Ŵ": "Ŵ", "Ẇ": "Ẇ", "Ẍ": "Ẍ", "Ẋ": "Ẋ", "Ý": "Ý", "Ỳ": "Ỳ", "Ÿ": "Ÿ", "Ỹ": "Ỹ", "Ȳ": "Ȳ", "Ŷ": "Ŷ", "Ẏ": "Ẏ", "Ź": "Ź", "Ž": "Ž", "Ẑ": "Ẑ", "Ż": "Ż", "ά": "ά", "ὰ": "ὰ", "ᾱ": "ᾱ", "ᾰ": "ᾰ", "έ": "έ", "ὲ": "ὲ", "ή": "ή", "ὴ": "ὴ", "ί": "ί", "ὶ": "ὶ", "ϊ": "ϊ", "ΐ": "ΐ", "ῒ": "ῒ", "ῑ": "ῑ", "ῐ": "ῐ", "ό": "ό", "ὸ": "ὸ", "ύ": "ύ", "ὺ": "ὺ", "ϋ": "ϋ", "ΰ": "ΰ", "ῢ": "ῢ", "ῡ": "ῡ", "ῠ": "ῠ", "ώ": "ώ", "ὼ": "ὼ", "Ύ": "Ύ", "Ὺ": "Ὺ", "Ϋ": "Ϋ", "Ῡ": "Ῡ", "Ῠ": "Ῠ", "Ώ": "Ώ", "Ὼ": "Ὼ" };
          class bo {
            constructor(e2, t2) {
              this.mode = void 0, this.gullet = void 0, this.settings = void 0, this.leftrightDepth = void 0, this.nextToken = void 0, this.mode = "math", this.gullet = new mo(e2, t2, this.mode), this.settings = t2, this.leftrightDepth = 0, this.nextToken = null;
            }
            expect(e2, t2) {
              if (void 0 === t2 && (t2 = true), this.fetch().text !== e2) throw new n("Expected '" + e2 + "', got '" + this.fetch().text + "'", this.fetch());
              t2 && this.consume();
            }
            consume() {
              this.nextToken = null;
            }
            fetch() {
              return null == this.nextToken && (this.nextToken = this.gullet.expandNextToken()), this.nextToken;
            }
            switchMode(e2) {
              this.mode = e2, this.gullet.switchMode(e2);
            }
            parse() {
              this.settings.globalGroup || this.gullet.beginGroup(), this.settings.colorIsTextColor && this.gullet.macros.set("\\color", "\\textcolor");
              try {
                const e2 = this.parseExpression(false);
                return this.expect("EOF"), this.settings.globalGroup || this.gullet.endGroup(), e2;
              } finally {
                this.gullet.endGroups();
              }
            }
            subparse(e2) {
              const t2 = this.nextToken;
              this.consume(), this.gullet.pushToken(new an("}")), this.gullet.pushTokens(e2);
              const r5 = this.parseExpression(false);
              return this.expect("}"), this.nextToken = t2, r5;
            }
            parseExpression(e2, t2) {
              const r5 = [];
              for (; ; ) {
                "math" === this.mode && this.consumeSpaces();
                const n2 = this.fetch();
                if (bo.endOfExpression.has(n2.text)) break;
                if (t2 && n2.text === t2) break;
                if (e2 && _n[n2.text] && _n[n2.text].infix) break;
                const o2 = this.parseAtom(t2);
                if (!o2) break;
                "internal" !== o2.type && r5.push(o2);
              }
              return "text" === this.mode && this.formLigatures(r5), this.handleInfixNodes(r5);
            }
            handleInfixNodes(e2) {
              let t2, r5 = -1;
              for (let o2 = 0; o2 < e2.length; o2++) {
                const s2 = e2[o2];
                if ("infix" === s2.type) {
                  if (-1 !== r5) throw new n("only one infix operator per group", s2.token);
                  r5 = o2, t2 = s2.replaceWith;
                }
              }
              if (-1 !== r5 && t2) {
                let n2, o2;
                const s2 = e2.slice(0, r5), i2 = e2.slice(r5 + 1);
                let l2;
                return n2 = 1 === s2.length && "ordgroup" === s2[0].type ? s2[0] : { type: "ordgroup", mode: this.mode, body: s2 }, o2 = 1 === i2.length && "ordgroup" === i2[0].type ? i2[0] : { type: "ordgroup", mode: this.mode, body: i2 }, l2 = "\\\\abovefrac" === t2 ? this.callFunction(t2, [n2, e2[r5], o2], []) : this.callFunction(t2, [n2, o2], []), [l2];
              }
              return e2;
            }
            handleSupSubscript(e2) {
              const t2 = this.fetch(), r5 = t2.text;
              let o2;
              this.consume(), this.consumeSpaces();
              do {
                var s2;
                o2 = this.parseGroup(e2);
              } while ("internal" === (null == (s2 = o2) ? void 0 : s2.type));
              if (!o2) throw new n("Expected group after '" + r5 + "'", t2);
              return o2;
            }
            formatUnsupportedCmd(e2) {
              const t2 = [];
              for (let r6 = 0; r6 < e2.length; r6++) t2.push({ type: "textord", mode: "text", text: e2[r6] });
              const r5 = { type: "text", mode: this.mode, body: t2 };
              return { type: "color", mode: this.mode, color: this.settings.errorColor, body: [r5] };
            }
            parseAtom(e2) {
              const t2 = this.parseGroup("atom", e2);
              if ("internal" === (null == t2 ? void 0 : t2.type)) return t2;
              if ("text" === this.mode) return t2;
              let r5, o2;
              for (; ; ) {
                this.consumeSpaces();
                const e3 = this.fetch();
                if ("\\limits" === e3.text || "\\nolimits" === e3.text) {
                  if (t2 && "op" === t2.type) {
                    const r6 = "\\limits" === e3.text;
                    t2.limits = r6, t2.alwaysHandleSupSub = true;
                  } else {
                    if (!t2 || "operatorname" !== t2.type) throw new n("Limit controls must follow a math operator", e3);
                    t2.alwaysHandleSupSub && (t2.limits = "\\limits" === e3.text);
                  }
                  this.consume();
                } else if ("^" === e3.text) {
                  if (r5) throw new n("Double superscript", e3);
                  r5 = this.handleSupSubscript("superscript");
                } else if ("_" === e3.text) {
                  if (o2) throw new n("Double subscript", e3);
                  o2 = this.handleSupSubscript("subscript");
                } else if ("'" === e3.text) {
                  if (r5) throw new n("Double superscript", e3);
                  const t3 = { type: "textord", mode: this.mode, text: "\\prime" }, o3 = [t3];
                  for (this.consume(); "'" === this.fetch().text; ) o3.push(t3), this.consume();
                  "^" === this.fetch().text && o3.push(this.handleSupSubscript("superscript")), r5 = { type: "ordgroup", mode: this.mode, body: o3 };
                } else {
                  if (!po[e3.text]) break;
                  {
                    const t3 = uo.test(e3.text), n2 = [];
                    for (n2.push(new an(po[e3.text])), this.consume(); ; ) {
                      const e4 = this.fetch().text;
                      if (!po[e4]) break;
                      if (uo.test(e4) !== t3) break;
                      n2.unshift(new an(po[e4])), this.consume();
                    }
                    const s2 = this.subparse(n2);
                    t3 ? o2 = { type: "ordgroup", mode: "math", body: s2 } : r5 = { type: "ordgroup", mode: "math", body: s2 };
                  }
                }
              }
              return r5 || o2 ? { type: "supsub", mode: this.mode, base: t2, sup: r5, sub: o2 } : t2;
            }
            parseFunction(e2, t2) {
              const r5 = this.fetch(), o2 = r5.text, s2 = _n[o2];
              if (!s2) return null;
              if (this.consume(), t2 && "atom" !== t2 && !s2.allowedInArgument) throw new n("Got function '" + o2 + "' with no arguments" + (t2 ? " as " + t2 : ""), r5);
              if ("text" === this.mode && !s2.allowedInText) throw new n("Can't use function '" + o2 + "' in text mode", r5);
              if ("math" === this.mode && false === s2.allowedInMath) throw new n("Can't use function '" + o2 + "' in math mode", r5);
              const { args: i2, optArgs: l2 } = this.parseArguments(o2, s2);
              return this.callFunction(o2, i2, l2, r5, e2);
            }
            callFunction(e2, t2, r5, o2, s2) {
              const i2 = { funcName: e2, parser: this, token: o2, breakOnTokenText: s2 }, l2 = _n[e2];
              if (l2 && l2.handler) return l2.handler(i2, t2, r5);
              throw new n("No function handler for " + e2);
            }
            parseArguments(e2, t2) {
              const r5 = t2.numArgs + t2.numOptionalArgs;
              if (0 === r5) return { args: [], optArgs: [] };
              const o2 = [], s2 = [];
              for (let i2 = 0; i2 < r5; i2++) {
                let r6 = t2.argTypes && t2.argTypes[i2];
                const l2 = i2 < t2.numOptionalArgs;
                ("primitive" in t2 && t2.primitive && null == r6 || "sqrt" === t2.type && 1 === i2 && null == s2[0]) && (r6 = "primitive");
                const a2 = this.parseGroupOfType("argument to '" + e2 + "'", r6, l2);
                if (l2) s2.push(a2);
                else {
                  if (null == a2) throw new n("Null argument, please report this as a bug");
                  o2.push(a2);
                }
              }
              return { args: o2, optArgs: s2 };
            }
            parseGroupOfType(e2, t2, r5) {
              switch (t2) {
                case "color":
                  return this.parseColorGroup(r5);
                case "size":
                  return this.parseSizeGroup(r5);
                case "url":
                  return this.parseUrlGroup(r5);
                case "math":
                case "text":
                  return this.parseArgumentGroup(r5, t2);
                case "hbox": {
                  const e3 = this.parseArgumentGroup(r5, "text");
                  return null != e3 ? { type: "styling", mode: e3.mode, body: [e3], style: "text", resetFont: true } : null;
                }
                case "raw": {
                  const e3 = this.parseStringGroup("raw", r5);
                  return null != e3 ? { type: "raw", mode: "text", string: e3.text } : null;
                }
                case "primitive": {
                  if (r5) throw new n("A primitive argument cannot be optional");
                  const t3 = this.parseGroup(e2);
                  if (null == t3) throw new n("Expected group as " + e2, this.fetch());
                  return t3;
                }
                case "original":
                case null:
                case void 0:
                  return this.parseArgumentGroup(r5);
                default:
                  throw new n("Unknown group type as " + e2, this.fetch());
              }
            }
            consumeSpaces() {
              for (; " " === this.fetch().text; ) this.consume();
            }
            parseStringGroup(e2, t2) {
              const r5 = this.gullet.scanArgument(t2);
              if (null == r5) return null;
              let n2, o2 = "";
              for (; "EOF" !== (n2 = this.fetch()).text; ) o2 += n2.text, this.consume();
              return this.consume(), r5.text = o2, r5;
            }
            parseRegexGroup(e2, t2) {
              const r5 = this.fetch();
              let o2, s2 = r5, i2 = "";
              for (; "EOF" !== (o2 = this.fetch()).text && e2.test(i2 + o2.text); ) s2 = o2, i2 += s2.text, this.consume();
              if ("" === i2) throw new n("Invalid " + t2 + ": '" + r5.text + "'", r5);
              return r5.range(s2, i2);
            }
            parseColorGroup(e2) {
              const t2 = this.parseStringGroup("color", e2);
              if (null == t2) return null;
              const r5 = /^(#[a-f0-9]{3,4}|#[a-f0-9]{6}|#[a-f0-9]{8}|[a-f0-9]{6}|[a-z]+)$/i.exec(t2.text);
              if (!r5) throw new n("Invalid color: '" + t2.text + "'", t2);
              let o2 = r5[0];
              return /^[0-9a-f]{6}$/i.test(o2) && (o2 = "#" + o2), { type: "color-token", mode: this.mode, color: o2 };
            }
            parseSizeGroup(e2) {
              let t2, r5 = false;
              if (this.gullet.consumeSpaces(), t2 = e2 || "{" === this.gullet.future().text ? this.parseStringGroup("size", e2) : this.parseRegexGroup(/^[-+]? *(?:$|\d+|\d+\.\d*|\.\d*) *[a-z]{0,2} *$/, "size"), !t2) return null;
              e2 || 0 !== t2.text.length || (t2.text = "0pt", r5 = true);
              const o2 = /([-+]?) *(\d+(?:\.\d*)?|\.\d+) *([a-z]{2})/.exec(t2.text);
              if (!o2) throw new n("Invalid size: '" + t2.text + "'", t2);
              const s2 = { number: +(o2[1] + o2[2]), unit: o2[3] };
              if (!H(s2)) throw new n("Invalid unit: '" + s2.unit + "'", t2);
              return { type: "size", mode: this.mode, value: s2, isBlank: r5 };
            }
            parseUrlGroup(e2) {
              this.gullet.lexer.setCatcode("%", 13), this.gullet.lexer.setCatcode("~", 12);
              const t2 = this.parseStringGroup("url", e2);
              if (this.gullet.lexer.setCatcode("%", 14), this.gullet.lexer.setCatcode("~", 13), null == t2) return null;
              const r5 = t2.text.replace(/\\([#$%&~_^{}])/g, "$1");
              return { type: "url", mode: this.mode, url: r5 };
            }
            parseArgumentGroup(e2, t2) {
              const r5 = this.gullet.scanArgument(e2);
              if (null == r5) return null;
              const n2 = this.mode;
              t2 && this.switchMode(t2), this.gullet.beginGroup();
              const o2 = this.parseExpression(false, "EOF");
              this.expect("EOF"), this.gullet.endGroup();
              const s2 = { type: "ordgroup", mode: this.mode, loc: r5.loc, body: o2 };
              return t2 && this.switchMode(n2), s2;
            }
            parseGroup(e2, t2) {
              const r5 = this.fetch(), o2 = r5.text;
              let s2;
              if ("{" === o2 || "\\begingroup" === o2) {
                this.consume();
                const e3 = "{" === o2 ? "}" : "\\endgroup";
                this.gullet.beginGroup();
                const t3 = this.parseExpression(false, e3), n2 = this.fetch();
                this.expect(e3), this.gullet.endGroup(), s2 = { type: "ordgroup", mode: this.mode, loc: ln.range(r5, n2), body: t3, semisimple: "\\begingroup" === o2 || void 0 };
              } else if (s2 = this.parseFunction(t2, e2) || this.parseSymbol(), null == s2 && "\\" === o2[0] && !ho.hasOwnProperty(o2)) {
                if (this.settings.throwOnError) throw new n("Undefined control sequence: " + o2, r5);
                s2 = this.formatUnsupportedCmd(o2), this.consume();
              }
              return s2;
            }
            formLigatures(e2) {
              let t2 = e2.length - 1;
              for (let r5 = 0; r5 < t2; ++r5) {
                const n2 = e2[r5];
                if ("textord" !== n2.type) continue;
                const o2 = n2.text, s2 = e2[r5 + 1];
                if (s2 && "textord" === s2.type) {
                  if ("-" === o2 && "-" === s2.text) {
                    const o3 = e2[r5 + 2];
                    r5 + 1 < t2 && o3 && "textord" === o3.type && "-" === o3.text ? (e2.splice(r5, 3, { type: "textord", mode: "text", loc: ln.range(n2, o3), text: "---" }), t2 -= 2) : (e2.splice(r5, 2, { type: "textord", mode: "text", loc: ln.range(n2, s2), text: "--" }), t2 -= 1);
                  }
                  "'" !== o2 && "`" !== o2 || s2.text !== o2 || (e2.splice(r5, 2, { type: "textord", mode: "text", loc: ln.range(n2, s2), text: o2 + o2 }), t2 -= 1);
                }
              }
            }
            parseSymbol() {
              const e2 = this.fetch();
              let t2 = e2.text;
              if (/^\\verb[^a-zA-Z]/.test(t2)) {
                this.consume();
                let e3 = t2.slice(5);
                const r6 = "*" === e3.charAt(0);
                if (r6 && (e3 = e3.slice(1)), e3.length < 2 || e3.charAt(0) !== e3.slice(-1)) throw new n("\\verb assertion failed --\n                    please report what input caused this bug");
                return e3 = e3.slice(1, -1), { type: "verb", mode: "text", body: e3, star: r6 };
              }
              fo.hasOwnProperty(t2[0]) && !ne[this.mode][t2[0]] && (this.settings.strict && "math" === this.mode && this.settings.reportNonstrict("unicodeTextInMathMode", 'Accented Unicode text character "' + t2[0] + '" used in math mode', e2), t2 = fo[t2[0]] + t2.slice(1));
              const r5 = Jn.exec(t2);
              let o2;
              if (r5 && (t2 = t2.substring(0, r5.index), "i" === t2 ? t2 = "ı" : "j" === t2 && (t2 = "ȷ")), ne[this.mode][t2]) {
                this.settings.strict && "math" === this.mode && Me.includes(t2) && this.settings.reportNonstrict("unicodeTextInMathMode", 'Latin-1/Unicode text character "' + t2[0] + '" used in math mode', e2);
                const r6 = ne[this.mode][t2].group, n2 = ln.range(e2);
                let s2;
                s2 = r6 in rr ? { type: "atom", mode: this.mode, family: r6, loc: n2, text: t2 } : { type: r6, mode: this.mode, loc: n2, text: t2 }, o2 = s2;
              } else {
                if (!(t2.charCodeAt(0) >= 128)) return null;
                this.settings.strict && (T(t2.charCodeAt(0)) ? "math" === this.mode && this.settings.reportNonstrict("unicodeTextInMathMode", 'Unicode text character "' + t2[0] + '" used in math mode', e2) : this.settings.reportNonstrict("unknownSymbol", 'Unrecognized Unicode character "' + t2[0] + '" (' + t2.charCodeAt(0) + ")", e2)), o2 = { type: "textord", mode: "text", loc: ln.range(e2), text: t2 };
              }
              if (this.consume(), r5) for (let t3 = 0; t3 < r5[0].length; t3++) {
                const s2 = r5[0][t3];
                if (!go2[s2]) throw new n("Unknown accent ' " + s2 + "'", e2);
                const i2 = go2[s2][this.mode] || go2[s2].text;
                if (!i2) throw new n("Accent " + s2 + " unsupported in " + this.mode + " mode", e2);
                o2 = { type: "accent", mode: this.mode, loc: ln.range(e2), label: i2, isStretchy: false, isShifty: true, base: o2 };
              }
              return o2;
            }
          }
          bo.endOfExpression = /* @__PURE__ */ new Set(["}", "\\endgroup", "\\end", "\\right", "&"]);
          var yo = function(e2, t2) {
            if (!("string" == typeof e2 || e2 instanceof String)) throw new TypeError("KaTeX can only parse string typed expression");
            const r5 = new bo(e2, t2);
            delete r5.gullet.macros.current["\\df@tag"];
            let o2 = r5.parse();
            if (delete r5.gullet.macros.current["\\current@color"], delete r5.gullet.macros.current["\\color"], r5.gullet.macros.get("\\df@tag")) {
              if (!t2.displayMode) throw new n("\\tag works only in display equations");
              o2 = [{ type: "tag", mode: "text", body: o2, tag: r5.subparse([new an("\\df@tag")]) }];
            }
            return o2;
          };
          let xo = function(e2, t2, r5) {
            t2.textContent = "";
            const n2 = vo(e2, r5).toNode();
            t2.appendChild(n2);
          };
          "undefined" != typeof document && "CSS1Compat" !== document.compatMode && ("undefined" != typeof console && console.warn("Warning: KaTeX doesn't work in quirks mode. Make sure your website has a suitable doctype."), xo = function() {
            throw new n("KaTeX doesn't work in quirks mode.");
          });
          const wo = function(e2, t2, r5) {
            if (r5.throwOnError || !(e2 instanceof n)) throw e2;
            const o2 = je(["katex-error"], [new W(t2)]);
            return o2.setAttribute("title", e2.toString()), o2.setAttribute("style", "color:" + r5.errorColor), o2;
          }, vo = function(e2, t2) {
            const r5 = new g2(t2);
            try {
              const t3 = yo(e2, r5);
              return Zt(t3, e2, r5);
            } catch (t3) {
              return wo(t3, e2, r5);
            }
          };
          var ko = { version: "0.16.47", render: xo, renderToString: function(e2, t2) {
            return vo(e2, t2).toMarkup();
          }, ParseError: n, SETTINGS_SCHEMA: u, __parse: function(e2, t2) {
            const r5 = new g2(t2);
            return yo(e2, r5);
          }, __renderToDomTree: vo, __renderToHTMLTree: function(e2, t2) {
            const r5 = new g2(t2);
            try {
              return function(e3, t3, r6) {
                const n2 = Tt(e3, _t(r6)), o2 = je(["katex"], [n2]);
                return $t(o2, r6);
              }(yo(e2, r5), 0, r5);
            } catch (t3) {
              return wo(t3, e2, r5);
            }
          }, __setFontMetrics: function(e2, t2) {
            K[e2] = t2;
          }, __defineSymbol: oe, __defineFunction: mt, __defineMacro: sn, __domTree: { Span: U, Anchor: X, SymbolNode: W, SvgNode: _, PathNode: $, LineNode: Z } };
          return t = t.default;
        }();
      });
    }
  });

  // src/ui/tex.js
  var import_katex_min = __toESM(require_katex_min(), 1);
  var cache = /* @__PURE__ */ new Map();
  function render(src, display) {
    const key = (display ? "D" : "I") + src;
    let html = cache.get(key);
    if (html === void 0) {
      html = import_katex_min.default.renderToString(src, { displayMode: display, throwOnError: false, strict: "ignore", output: "html" });
      if (cache.size > 4e3) cache.clear();
      cache.set(key, html);
    }
    return html;
  }
  function tex(src) {
    const s = document.createElement("span");
    s.className = "tex";
    s.innerHTML = render(src, false);
    return s;
  }
  function fx(...lines) {
    const d = document.createElement("div");
    d.className = "formula tex-block";
    d.innerHTML = lines.map((l) => render(l, true)).join("");
    return d;
  }
  function md(text) {
    const parts = String(text).split("$");
    if (parts.length < 3) return document.createTextNode(String(text));
    const f2 = document.createDocumentFragment();
    parts.forEach((p, i) => {
      if (!p) return;
      if (i % 2) f2.append(tex(p));
      else f2.append(document.createTextNode(p));
    });
    return f2;
  }
  var hasTex = (s) => typeof s === "string" && s.indexOf("$") >= 0 && s.indexOf("$") !== s.lastIndexOf("$");
  function tn(x, d = 3) {
    if (x === Infinity) return "\\infty";
    if (x === -Infinity) return "-\\infty";
    const a = Math.abs(x);
    if (a < 1e-9) return "0";
    let s = x.toFixed(d);
    if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    return s.replace(".", "{,}");
  }

  // src/ui/dom.js
  for (const proto of [Element.prototype, DocumentFragment.prototype]) {
    for (const name of ["append", "prepend", "replaceChildren"]) {
      const native = proto[name];
      if (!native) continue;
      proto[name] = function(...kids) {
        return native.apply(this, kids.filter((k) => k !== null && k !== void 0 && k !== false));
      };
    }
  }
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === void 0 || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "html") el.innerHTML = v;
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
    for (const c of kids.flat(Infinity)) {
      if (c === null || c === void 0 || c === false) continue;
      el.append(c instanceof Node ? c : hasTex(c) ? md(c) : document.createTextNode(String(c)));
    }
    return el;
  }
  function fmt(x, d = 3) {
    if (x === Infinity) return "∞";
    if (x === -Infinity) return "−∞";
    if (Number.isNaN(x)) return "—";
    const a = Math.abs(x);
    if (a < 1e-9) return "0";
    let s;
    if (a !== 0 && (a >= 1e5 || a < 1e-3)) s = x.toExponential(2).replace("e", "·10^").replace("+", "");
    else {
      s = x.toFixed(d);
      if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
    }
    if (s === "-0") s = "0";
    return s.replace(".", ",").replace(/^-/, "−");
  }
  var deg = (rad, d = 1) => fmt(rad * 180 / Math.PI, d) + "°";
  function slider({ label: label2, min, max, step: step3, value, show, onInput, hint }) {
    const val = h("b", null, show(value));
    const inp = h("input", { type: "range", min, max, step: step3, value });
    inp.addEventListener("input", () => {
      const v = parseFloat(inp.value);
      val.textContent = show(v);
      onInput(v);
    });
    const el = h("div", { class: "ctl" }, h("label", null, h("span", null, label2), val), inp, hint ? h("div", { class: "hint" }, hint) : null);
    el.set = (v) => {
      inp.value = v;
      val.textContent = show(v);
    };
    return el;
  }
  function seg(options, value, onPick) {
    const el = h("div", { class: "seg" });
    const btns = options.map(([v, label2]) => {
      const b = h("button", { "aria-pressed": String(v === value), onclick: () => {
        el.set(v);
        onPick(v);
      } }, label2);
      b.dataset.v = v;
      return b;
    });
    el.append(...btns);
    el.set = (v) => btns.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === String(v))));
    return el;
  }
  function check(label2, value, onToggle) {
    const inp = h("input", { type: "checkbox" });
    inp.checked = !!value;
    inp.addEventListener("change", () => onToggle(inp.checked));
    const el = h("label", { class: "check" }, inp, label2);
    el.set = (v) => {
      inp.checked = !!v;
    };
    return el;
  }
  function facts(rows) {
    const dl = h("dl", { class: "facts" });
    for (const row of rows) {
      if (!row) continue;
      const [k, v, cls] = row;
      dl.append(h("dt", null, k), h("dd", { class: cls || null }, v));
    }
    return dl;
  }
  function dial(angle, kind, size = 22) {
    const c = h("canvas", { class: "dial", width: size * 2, height: size * 2, style: { width: size + "px", height: size + "px" } });
    const g2 = c.getContext("2d");
    const st = getComputedStyle(document.body);
    const r = size - 3;
    g2.translate(size, size);
    g2.strokeStyle = st.getPropertyValue("--line");
    g2.lineWidth = 2;
    g2.beginPath();
    g2.arc(0, 0, r, 0, 2 * Math.PI);
    g2.stroke();
    g2.strokeStyle = st.getPropertyValue("--dim");
    g2.beginPath();
    g2.moveTo(0, r);
    g2.lineTo(0, -r);
    g2.stroke();
    g2.strokeStyle = kind === "reversed" ? st.getPropertyValue("--warn") : st.getPropertyValue("--ortho");
    g2.lineWidth = 3;
    g2.beginPath();
    g2.moveTo(0, 0);
    g2.lineTo(r * Math.sin(angle), -r * Math.cos(angle));
    g2.stroke();
    return c;
  }
  function toast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toast.tm);
    toast.tm = setTimeout(() => t.hidden = true, 1800);
  }

  // src/ui/state.js
  function encodeState(mode, st) {
    const p = new URLSearchParams();
    p.set("m", mode);
    for (const [k0, v] of Object.entries(st || {})) {
      if (v === void 0 || v === null) continue;
      const k = k0 === "m" ? "mm" : k0;
      if (typeof v === "number") p.set(k, String(Math.round(v * 1e5) / 1e5));
      else if (typeof v === "boolean") p.set(k, v ? "1" : "0");
      else p.set(k, String(v));
    }
    return "#" + p.toString();
  }
  function decodeState(hash) {
    const p = new URLSearchParams((hash || "").replace(/^#/, ""));
    const mode = p.get("m");
    const st = {};
    for (const [k, v] of p.entries()) {
      if (k === "m") continue;
      st[k === "mm" ? "m" : k] = v !== "" && !isNaN(Number(v)) ? Number(v) : v;
    }
    return { mode, st };
  }
  function merge(defaults, st) {
    const out = { ...defaults };
    for (const k of Object.keys(defaults)) {
      if (!(k in st)) continue;
      const d = defaults[k], v = st[k];
      if (typeof d === "number" && typeof v === "number" && isFinite(v)) out[k] = v;
      else if (typeof d === "boolean") out[k] = v === 1 || v === "1" || v === true;
      else if (typeof d === "string") out[k] = String(v);
    }
    return out;
  }

  // src/ui/modes/about.js
  var ROWS = [
    ["Смена системы отсчёта", "гиперболический поворот (буст)", "обычный поворот на угол $\\theta$; скорость $v = \\operatorname{tg} \\theta$"],
    ["Предельная скорость", "есть: c", "нет; при $\\theta = 90^\\circ$ скорость бесконечна, за $90^\\circ$ тело идёт назад по нашему времени"],
    ["Сложение скоростей", "$(v_{1} + v_{2})/(1 + v_{1}v_{2})$", "$(v_{1} + v_{2})/(1 - v_{1}v_{2})$: при $v_{1}v_{2} = 1$ — бесконечность"],
    ["Движущиеся часы", "отстают: $\\tau = \\sqrt{\\Delta t^{2} - \\Delta x^{2}} \\le  \\Delta t$", "спешат: $\\tau = \\sqrt{\\Delta t^{2} + \\Delta x^{2}} \\ge  \\Delta t$"],
    ["Близнец-путешественник", "моложе домоседа", "старше: 5 св. лет за 4 года — 6,4 года на борту"],
    ["Движущийся стержень", "короче: $L\\sqrt{1 - v^{2}}$", "длиннее: $L\\sqrt{1 + v^{2}}$"],
    ["Энергия", "$E = m/\\sqrt{1 - v^{2}}$, растёт без предела", "$E = m/\\sqrt{1 + v^{2}} = m \\cos \\theta$: падает с ростом скорости; $K = m - E \\le  m$"],
    ["Свет", "одна скорость для всех длин волн", "$v = \\operatorname{tg} \\varphi$ на окружности $\\kappa^{2} + \\nu^{2} = \\nu^{2}_{\\text{max}}$: красный медленнее фиолетового"],
    ["Распад $M \\to  m_{1} + m_{2}$", "если $M \\ge  m_{1} + m_{2}$", "если $m_{1} + m_{2} \\ge  M$ (неравенство треугольника)"],
    ["Связанная система", "легче частей", "тяжелее частей"],
    ["Испускание света", "тормозит излучателя", "разгоняет излучателя: создание света порождает энергию"],
    ["Тяготение", "горизонт $r = 2M$; часы у массы отстают", "горизонта нет; часы у массы спешат; связанная частица энергичнее свободной"],
    ["Свет у звезды", "отклоняется к массе на $4M/b$", "красный — к массе, фиолетовый — от неё: гравитационная радуга"],
    ["Температура", "растёт с энергией, всегда $> 0$", "медленное вещество — при $T < 0$; на скорости 1 T проходит через $\\pm \\infty$"],
    ["Обращённая звезда", "нет", "стрела времени обратная; видна провалом, связь — через наше будущее"],
    ["Космос", "Большой взрыв в прошлом", "вероятно, без взрыва: $a = 0$ — полюс выбранной оси; при большой $\\Lambda$ мир — четырёхсфера"],
    ["Одноимённые заряды", "отталкиваются: $q^{2}/(4\\pi r)$", "вблизи притягиваются: $-q^{2}\\cos(\\omega_{m} r)/(4\\pi r)$"],
    ["Устойчивость вещества", "основное состояние — дно: ниже излучать некуда", "держит зазор уровней больше $m_{\\text{ph}}$: фотон не может унести порцию"],
    ["Поляризации света", "две поперечные", "три: две поперечные и продольная; скрещённые поляроиды пропускают треть"],
    ["Античастица", "отдельная ветвь: буст её не даёт", "частица, повёрнутая за $90^\\circ$: кто частица, а кто античастица — зависит от наблюдателя"],
    ["Спин", "SL(2, ℂ): буст не поворачивает спинор", "$SU(2) \\times  SU(2)$: поворот мировой линии на $360^\\circ$ меняет знак спинора"],
    ["Условия в прошлом и будущем", "некорректны для волнового уравнения", "естественны: уравнение эллиптическое, резонансов конечное число"]
  ];
  function createAbout(ctx2) {
    const go2 = (id) => h("a", { href: "#m=" + id, onclick: (e) => {
      e.preventDefault();
      ctx2.go(id);
    } }, "→");
    const tbl = h(
      "table",
      { class: "compare" },
      h("tr", null, h("th", null, ""), h("th", null, "наш мир $(\\sigma = -1)$"), h("th", null, "ортогональный $(\\sigma = +1)$")),
      ...ROWS.map(([a, b, c]) => h("tr", null, h("th", { style: { textAlign: "left" } }, a), h("td", { class: "ours" }, b), h("td", { class: "ortho" }, c)))
    );
    const body = h(
      "div",
      { class: "doc-body" },
      h("h2", null, "Mundus Orthogonalis"),
      h("p", null, "В нашем мире квадрат интервала между событиями — $dt^{2} - dx^{2} - dy^{2} - dz^{2}$. Время отличается от пространства одним знаком, и из этого минуса растёт вся теория относительности: предельная скорость, сокращение длин, отставание часов. Здесь минус заменён плюсом:"),
      (() => {
        const d = fx(String.raw`ds^2 = dt^2 + dx^2 + dy^2 + dz^2`);
        d.classList.add("center");
        d.style.fontSize = "16px";
        return d;
      })(),
      h("p", null, "Время становится таким же направлением, как три пространственных. Пространство-время — обычное четырёхмерное евклидово пространство, и всё, что в нём можно делать с линейкой и транспортиром, становится физикой. Эта страница — не повесть, а прибор: одна перемена знака доведена до видимых следствий, и каждое следствие можно потрогать."),
      h("p", null, "Посылка взята у Грега Игана — трилогия «Orthogonal» («The Clockwork Rocket», «The Eternal Flame», «The Arrows of Time», 2011–2013) и подробные физические заметки к ней на gregegan.net. Термины на странице свои; иганские даны в скобках при первом упоминании."),
      h("h3", null, "Окружность вместо гиперболы"),
      h("p", null, "Главный образ этого мира — окружность. У нас всё, что сохраняется при смене отсчёта, лежит на гиперболах: событие, отстоящее на год собственного времени, точка на массовой оболочке, частота и длина волны света. У них те же величины лежат на окружностях. Отсюда:"),
      tbl,
      h("h3", null, "Режимы"),
      h(
        "ul",
        null,
        h("li", null, h("b", null, "Знак "), go2("sign"), " — слайдер знака метрики: гипербола через пару прямых (мир Галилея) переходит в окружность."),
        h("li", null, h("b", null, "Линии "), go2("lines"), " — мировые линии тел, переход в отсчёт тела (поворот), сложение скоростей до бесконечности, удлинение стержня, спорная одновременность."),
        h("li", null, h("b", null, "Путь "), go2("path"), " — маршрут на плоскости (t, x), часы дома и на борту, близнецы, «ракета вечности» с участком бесконечной скорости."),
        h("li", null, h("b", null, "Свет "), go2("light"), " — окружность дисперсии, плоская волна, расплывающийся пакет, доплер как поворот по окружности."),
        h("li", null, h("b", null, "Волна "), go2("wave"), " — двумерный бассейн: импульс расслаивается в радугу; снятие отсечки показывает некорректность задачи Коши."),
        h("li", null, h("b", null, "Небо "), go2("sky"), " — звёзды с цветовыми следами, ортогональные тела (Hurtlers) с тёмной серединой, обращённые звёзды, разгон наблюдателя."),
        h("li", null, h("b", null, "Удары "), go2("collide"), " — законы сохранения как многоугольники: испускание разгоняет, распады наоборот, свет освобождает связанную пару, рассеяние, яма."),
        h("li", null, h("b", null, "Тяготение "), go2("gravity"), " — орбиты у массы (без горизонта, с отталкиванием близких пролётов), гравитационная радуга, ход часов у массы."),
        h("li", null, h("b", null, "Тепло "), go2("heat"), " — температура одной частицы и газа, контакт двух газов, свечение нагретого тела."),
        h("li", null, h("b", null, "Космос "), go2("cosmos"), " — форма четырёхмерия, «начало времени» как полюс оси, пыль и особенность, рост комков, нелинейные «блины», трёхмерная сеть, приливы и фокусировка у полюсов."),
        h("li", null, h("b", null, "Вещество "), go2("matter"), " — потенциал заряда, кристалл с резонансным шагом, квантовая лестница, которая запирает испускание, и макромолекулы: почему лист держит больше вещества, чем цепь."),
        h("li", null, h("b", null, "Поляризация "), go2("polar"), " — три моды света, поляроиды в трёх измерениях, поля E и B."),
        h("li", null, h("b", null, "Частицы "), go2("particles"), " — одна вершина «частица + фотон» в рассказах разных наблюдателей; распад фотона в пару; спин и $SO(4)$."),
        h("li", null, h("b", null, "Две стрелы "), go2("arrows"), " — вещество с противоположными стрелами времени: кольца Каца, поле с условиями в прошлом и будущем, газ в хаотическом бильярде и карта, где история с двумя стрелами находится."),
        h("li", null, h("b", null, "Жизнь "), go2("life"), " — лист, который кормится собственным свечением в тёмное небо, и отпечаток события: в какую сторону времени может помнить живое."),
        h("li", null, h("b", null, "Загадки "), go2("riddles"), " — посчитать самому.")
      ),
      h("h3", null, "Единицы и условности"),
      h("p", null, "Время и длина измеряются одинаково; скорость синего света равна 1 (у Игана — так же). Частота света нормирована: $\\nu_{\\text{max}} = 1$. Видимая полоса — дуга окружности дисперсии вокруг синего (угол $45^\\circ$); по умолчанию $\\pm 10^\\circ$, так что красный край идёт со скоростью $\\approx  0{,}70$, фиолетовый $\\approx  1{,}43$. Ширину полосы можно менять в «Свете», «Волне» и «Небе»."),
      h("p", null, "Цвета привязаны к нашей шкале нанометров условно: красный край — 700 нм, фиолетовый — 400. Это соглашение о показе, а не физика ортогонального мира."),
      h("p", null, "Вычислено: положения, углы, скорости, цвета, времена, импульсы, число изображений, орбиты, столкновения в газе. Модели: спектр излучения звёзд $(\\sin ^{2} 2\\varphi)$, их яркость (якобиан $/ r^{2}$), «радиационное» трение в яме, температура газа в «контакте» по средней энергии. Модели помечены там, где используются."),
      h("h3", null, "Одно неудобство"),
      h("p", null, "Волновое уравнение этого мира, $\\partial ^{2}_{x}A + \\partial ^{2}_{y}A + \\partial ^{2}_{z}A + \\partial ^{2}_{t}A + \\omega^{2}_{m}A = 0$, — эллиптическое. Гармоники с длиной волны короче $1/\\nu_{\\text{max}}$ не колеблются, а растут экспоненциально, и задача «по начальным данным» некорректна. В «Волне» бассейн считается в спектре с отсечкой таких гармоник; её можно снять и посмотреть на взрыв. У Игана исправление этой беды входит в сюжет."),
      h("h3", null, "Обращённые источники"),
      h("p", null, "Тело, чья мировая линия повёрнута больше чем на $90^\\circ$, живёт со стрелой времени, обратной нашей: оно испускает свет в своё будущее — в наше прошлое. Поэтому с нами его связывают события на нашем будущем световом конусе. По нашей стреле не оно светит нам, а наш приёмник испускает свет, который оно поглотит. На «Небе» такие звёзды видны провалами на подсвеченном фоне, а их цветовой след показывает не прошлое, а будущее звезды. На этом у Игана построена связь с будущим."),
      h("h3", null, "Что пока не вошло"),
      h(
        "ul",
        null,
        h("li", null, "Живое как таковое. У Игана биология — правдоподобный вымысел поверх физики, разбора её в его заметках нет; «Жизнь» и «макромолекула» — наши модели на его физике, а сознание прибором не считается. Об этом — в эссе."),
        h("li", null, "Петлевые поправки в «Частицах»: темп распада фотона в пару посчитан на древесном уровне — с абсолютной нормировкой, но без поправок порядка $\\alpha^2$; для них нужна перенормировка римановой электродинамики."),
        h("li", null, "Доказательство, что истории с двумя стрелами нет: поиск последовательными приближениями может только не сойтись. Карта сходимости показывает, где это происходит, но не больше."),
        h("li", null, "Формулы на холстах (подписи графиков и сцен) — обычным текстом. Перенести туда KaTeX можно только через картинку из разметки, а она «заражает» холст и ломает снимок PNG."),
        h("li", null, "Небо, бассейн «Волны», пакет «Света» и трёхмерная модель «Космоса» идут на видеокарте (WebGL2), если она есть и не программная; если она откажет на ходу, счёт сам вернётся на процессор. «?cpu» в адресе запрещает видеокарту, «?gpu» включает принудительно. Карту сходимости газа видеокарта посчитать не может — нужна точность float64; её клетки считаются параллельно в рабочих потоках.")
      ),
      h("h3", null, "Словарь"),
      h(
        "ul",
        null,
        h("li", null, h("b", null, "Отсчёт"), " (frame) — система координат наблюдателя; здесь переход между отсчётами — поворот."),
        h("li", null, h("b", null, "Ортогональное тело"), " (Hurtler) — тело, чья мировая линия перпендикулярна нашей оси времени: бесконечная скорость относительно нас."),
        h("li", null, h("b", null, "Обращённое"), " (time-reversed) — тело или луч, чья мировая линия наклонена больше чем на $90^\\circ$: идёт назад по нашему времени."),
        h("li", null, h("b", null, "Частица вещества"), " (luxagen) — частица, из которой состоит обычное вещество и которая испускает свет."),
        h("li", null, h("b", null, "Цветовой след"), " — спектр, в который растягивается изображение движущейся звезды."),
        h("li", null, h("b", null, "Продольная мода"), " (longitudinal polarisation) — свет, поле которого колеблется вдоль луча."),
        h("li", null, h("b", null, "Пыль"), " (dust) — вещество, мировые линии которого смотрят в одну сторону; изотропное вещество — во все.")
      ),
      h("h3", null, "Источники"),
      h(
        "ul",
        null,
        h("li", null, "Greg Egan, «Plus, Minus: A Gentle Introduction to the Physics of Orthogonal» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/00/PM.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Geometry and Motion» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/02/Motion.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Geometry and Waves» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/03/Waves.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian Electromagnetism» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/04/EM.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian Thermodynamics» и «[Extra]» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/05/Thermodynamics.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian General Relativity» и «[Extra]» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/06/GR.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "Greg Egan, «Riemannian Quantum Mechanics» и «[Extra]» — ", h("a", { href: "https://gregegan.net/ORTHOGONAL/07/QM.html", target: "_blank", rel: "noopener" }, "gregegan.net")),
        h("li", null, "L. S. Schulman, «Opposite thermodynamic arrows of time», Physical Review Letters 83 (1999)."),
        h("li", null, "M. Wildon, «Collisions in Greg Egan’s Orthogonal physics» (2021)."),
        h("li", null, "Цвета спектра: Wyman, Sloan, Shirley, «Simple Analytic Approximations to the CIE XYZ Color Matching Functions», JCGT, 2013.")
      ),
      h("h3", null, "Читать дальше"),
      h("p", null, "Сопроводительное эссе с философской частью и полным техническим изложением — ", h("a", { href: "https://github.com/Ranatar/Synthesises-of-concepts/blob/main/essays/mundus-orthogonalis.md", target: "_blank", rel: "noopener" }, "«Mundus Orthogonalis»"), " в Synthesises-of-concepts."),
      h("p", null, "Сам мир — в трилогии Грега Игана «Orthogonal». Страница не пересказывает романы: в них то же устройство мира прожито героями — с ракетой-горой, «световой недостаточностью», делением вместо рождения и посланиями из будущего."),
      h(
        "ul",
        null,
        h("li", null, h("i", null, "The Clockwork Rocket"), " (2011) — по-русски «Заводная ракета» (2017): Ялда открывает, что время её мира — такое же направление, как пространство, и что родине грозит ортогональное скопление."),
        h("li", null, h("i", null, "The Eternal Flame"), " (2012, «Вечное пламя» — перевод названия): шесть поколений спустя, квантовая механика, свет как двигатель и биология деления."),
        h("li", null, h("i", null, "The Arrows of Time"), " (2013, «Стрелы времени» — перевод названия): возвращение домой и послания из будущего.")
      ),
      h("p", null, "Отрывки из всех трёх романов и полные физические заметки — на ", h("a", { href: "https://gregegan.net/ORTHOGONAL/ORTHOGONAL.html", target: "_blank", rel: "noopener" }, "странице трилогии у Игана"), "; по-русски о цикле — на ", h("a", { href: "https://fantlab.ru/work268319", target: "_blank", rel: "noopener" }, "Фантлабе"), " (там же — ", h("a", { href: "https://fantlab.ru/work268315", target: "_blank", rel: "noopener" }, "«Заводная ракета»"), ").")
    );
    const el = h("main", { class: "mode doc", id: "mode-about" }, body);
    return { id: "about", title: "О мире", hint: "Введение", el, getState: () => ({}) };
  }

  // src/ui/layout.js
  function instrument(id) {
    const left = h("aside", { class: "left" });
    const right = h("aside", { class: "right" });
    const bar = h("div", { class: "stage-bar" });
    const stage = h("div", { class: "stage" });
    const note = h("p", { class: "stage-note" });
    Object.defineProperty(note, "textContent", { configurable: true, get() {
      return this.innerText;
    }, set(v) {
      this.replaceChildren(md(v || ""));
    } });
    const center = h("section", { class: "center" }, bar, stage, note);
    const el = h("main", { class: "mode instrument", id: "mode-" + id }, left, center, right);
    return { el, left, right, bar, stage, note, center };
  }
  function canvasIn(parent) {
    const c = h("canvas");
    parent.append(c);
    return c;
  }
  function rafThrottle(fn) {
    let q = false;
    return () => {
      if (q) return;
      q = true;
      requestAnimationFrame(() => {
        q = false;
        fn();
      });
    };
  }

  // src/render/svgctx.js
  var esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  var r3 = (x) => Math.round(x * 100) / 100;
  var SvgContext = class {
    constructor(W, H) {
      this.W = W;
      this.H = H;
      this.out = [];
      this.m = [1, 0, 0, 1, 0, 0];
      this.stack = [];
      this.path = [];
      this.strokeStyle = "#000";
      this.fillStyle = "#000";
      this.lineWidth = 1;
      this.font = "13px serif";
      this.textAlign = "left";
      this.globalAlpha = 1;
      this.dash = [];
      this.imageSmoothingEnabled = true;
      this._probe = null;
    }
    // ── состояние ──
    save() {
      this.stack.push({ m: this.m.slice(), s: this.strokeStyle, f: this.fillStyle, w: this.lineWidth, font: this.font, ta: this.textAlign, ga: this.globalAlpha, d: this.dash.slice() });
    }
    restore() {
      const s = this.stack.pop();
      if (!s) return;
      this.m = s.m;
      this.strokeStyle = s.s;
      this.fillStyle = s.f;
      this.lineWidth = s.w;
      this.font = s.font;
      this.textAlign = s.ta;
      this.globalAlpha = s.ga;
      this.dash = s.d;
    }
    setTransform(a, b, c, d, e, f2) {
      this.m = [a, b, c, d, e, f2];
    }
    translate(x, y) {
      const m = this.m;
      m[4] += m[0] * x + m[2] * y;
      m[5] += m[1] * x + m[3] * y;
    }
    scale(x, y) {
      const m = this.m;
      m[0] *= x;
      m[1] *= x;
      m[2] *= y;
      m[3] *= y;
    }
    setLineDash(d) {
      this.dash = (d || []).slice();
    }
    tp(x, y) {
      const m = this.m;
      return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    }
    get k() {
      return Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])) || 1;
    }
    // ── пути ──
    beginPath() {
      this.path = [];
    }
    moveTo(x, y) {
      const [X, Y] = this.tp(x, y);
      this.path.push("M" + r3(X) + " " + r3(Y));
    }
    lineTo(x, y) {
      const [X, Y] = this.tp(x, y);
      this.path.push((this.path.length ? "L" : "M") + r3(X) + " " + r3(Y));
    }
    closePath() {
      this.path.push("Z");
    }
    // Эллипс — ломаной (64 звена хватает для экранных размеров).
    ellipse(cx, cy, rx, ry, rot, a0, a1) {
      const n = 64, c = Math.cos(rot), sn = Math.sin(rot);
      for (let i = 0; i <= n; i++) {
        const a = a0 + (a1 - a0) * i / n, x = rx * Math.cos(a), y = ry * Math.sin(a);
        const px = cx + x * c - y * sn, py = cy + x * sn + y * c;
        if (i === 0 && !this.path.length) this.moveTo(px, py);
        else this.lineTo(px, py);
      }
    }
    arc(cx, cy, r, a0, a1, ccw = false) {
      let da = a1 - a0;
      if (ccw) {
        while (da > 0) da -= 2 * Math.PI;
      } else {
        while (da < 0) da += 2 * Math.PI;
      }
      if (Math.abs(a1 - a0) >= 2 * Math.PI - 1e-9) da = ccw ? -2 * Math.PI : 2 * Math.PI;
      const n = Math.max(8, Math.ceil(Math.abs(da) / (Math.PI / 48)));
      for (let i = 0; i <= n; i++) {
        const a = a0 + da * i / n, x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
        if (i === 0 && this.path.length) this.lineTo(x, y);
        else if (i === 0) this.moveTo(x, y);
        else this.lineTo(x, y);
      }
    }
    common() {
      const a = this.globalAlpha < 1 ? ` opacity="${r3(this.globalAlpha)}"` : "";
      return a;
    }
    stroke() {
      if (!this.path.length) return;
      const dash = this.dash.length ? ` stroke-dasharray="${this.dash.map((x) => r3(x * this.k)).join(" ")}"` : "";
      this.out.push(`<path d="${this.path.join("")}" fill="none" stroke="${esc(this.strokeStyle)}" stroke-width="${r3(this.lineWidth * this.k)}"${dash}${this.common()}/>`);
    }
    fill() {
      if (!this.path.length) return;
      this.out.push(`<path d="${this.path.join("")}" fill="${esc(this.fillStyle)}"${this.common()}/>`);
    }
    rectPath(x, y, w, h2) {
      const p = [this.tp(x, y), this.tp(x + w, y), this.tp(x + w, y + h2), this.tp(x, y + h2)];
      return "M" + p.map(([X, Y]) => r3(X) + " " + r3(Y)).join("L") + "Z";
    }
    fillRect(x, y, w, h2) {
      this.out.push(`<path d="${this.rectPath(x, y, w, h2)}" fill="${esc(this.fillStyle)}"${this.common()}/>`);
    }
    strokeRect(x, y, w, h2) {
      this.out.push(`<path d="${this.rectPath(x, y, w, h2)}" fill="none" stroke="${esc(this.strokeStyle)}" stroke-width="${r3(this.lineWidth * this.k)}"${this.common()}/>`);
    }
    // ── текст ──
    fontParts() {
      const m = /^\s*(italic\s+)?(bold\s+)?(\d+(?:\.\d+)?)px\s+(.+)$/.exec(this.font) || [];
      return { italic: !!m[1], bold: !!m[2], size: parseFloat(m[3] || 13), family: (m[4] || "serif").replace(/"/g, "'") };
    }
    measureText(s) {
      if (!this._probe) this._probe = document.createElement("canvas").getContext("2d");
      this._probe.font = this.font;
      return this._probe.measureText(s);
    }
    fillText(s, x, y) {
      const [X, Y] = this.tp(x, y), f2 = this.fontParts();
      const anchor = this.textAlign === "right" || this.textAlign === "end" ? "end" : this.textAlign === "center" ? "middle" : "start";
      this.out.push(`<text x="${r3(X)}" y="${r3(Y)}" font-family="${esc(f2.family)}" font-size="${r3(f2.size * this.k)}"${f2.italic ? ' font-style="italic"' : ""}${f2.bold ? ' font-weight="bold"' : ""} text-anchor="${anchor}" fill="${esc(this.fillStyle)}"${this.common()}>${esc(s)}</text>`);
    }
    // ── растровые вставки ──
    drawImage(img, x, y, w, h2) {
      const W = w ?? img.width, H = h2 ?? img.height;
      const [X, Y] = this.tp(x, y), k = this.k;
      let url = "";
      try {
        url = img.toDataURL("image/png");
      } catch (e) {
        return;
      }
      this.out.push(`<image x="${r3(X)}" y="${r3(Y)}" width="${r3(W * k)}" height="${r3(H * k)}" href="${url}" preserveAspectRatio="none"${this.common()}/>`);
    }
    putImageData() {
    }
    inner() {
      return this.out.join("\n");
    }
    toString() {
      return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${this.W}" height="${this.H}" viewBox="0 0 ${this.W} ${this.H}">
${this.out.join("\n")}
</svg>
`;
    }
  };
  function planeSvg(plane, draw) {
    const g0 = plane.g;
    const s = new SvgContext(plane.c.width, plane.c.height);
    plane.g = s;
    try {
      draw();
    } finally {
      plane.g = g0;
    }
    draw();
    return s.toString();
  }
  function joinSvg(parts) {
    let x = 0;
    const H = Math.max(...parts.map((p) => p.H));
    const body = parts.map((p) => {
      const g2 = `<g transform="translate(${x},0)">${p.inner()}</g>`;
      x += p.W;
      return g2;
    }).join("\n");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${x}" height="${H}" viewBox="0 0 ${x} ${H}">
${body}
</svg>
`;
  }

  // src/render/plane.js
  function themeColors() {
    const st = getComputedStyle(document.body);
    const g2 = (n) => st.getPropertyValue(n).trim();
    return {
      bg: g2("--board"),
      ink: g2("--ink"),
      dim: g2("--dim"),
      line: g2("--line"),
      grid: g2("--grid"),
      axis: g2("--axis"),
      ortho: g2("--ortho"),
      ours: g2("--ours"),
      accent: g2("--accent"),
      warn: g2("--warn"),
      ok: g2("--ok"),
      tick: g2("--tick"),
      draft: document.body.classList.contains("theme-draft")
    };
  }
  var Plane = class {
    constructor(canvas, opts = {}) {
      this.c = canvas;
      this.g = canvas.getContext("2d");
      this.scale = opts.scale || 60;
      this.ox = 0.5;
      this.oy = opts.oy ?? 0.8;
      this.dpr = 1;
      this.W = 0;
      this.H = 0;
    }
    fit() {
      const r = this.c.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (W !== this.W || H !== this.H || dpr !== this.dpr) {
        this.W = W;
        this.H = H;
        this.dpr = dpr;
        this.c.width = Math.round(W * dpr);
        this.c.height = Math.round(H * dpr);
      }
      this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      return this;
    }
    sx(x) {
      return this.W * this.ox + x * this.scale;
    }
    sy(t) {
      return this.H * this.oy - t * this.scale;
    }
    toWorld(px, py) {
      return { x: (px - this.W * this.ox) / this.scale, t: (this.H * this.oy - py) / this.scale };
    }
    bounds() {
      const a = this.toWorld(0, this.H), b = this.toWorld(this.W, 0);
      return { x0: a.x, x1: b.x, t0: a.t, t1: b.t };
    }
    clear(col) {
      const g2 = this.g;
      g2.save();
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.fillStyle = col;
      g2.fillRect(0, 0, this.c.width, this.c.height);
      g2.restore();
    }
    grid(col, step3 = 1) {
      const g2 = this.g, b = this.bounds();
      g2.strokeStyle = col;
      g2.lineWidth = 1;
      g2.beginPath();
      for (let x = Math.ceil(b.x0 / step3) * step3; x <= b.x1; x += step3) {
        g2.moveTo(this.sx(x), 0);
        g2.lineTo(this.sx(x), this.H);
      }
      for (let t = Math.ceil(b.t0 / step3) * step3; t <= b.t1; t += step3) {
        g2.moveTo(0, this.sy(t));
        g2.lineTo(this.W, this.sy(t));
      }
      g2.stroke();
    }
    axes(col, labelCol, tLabel = "t", xLabel = "x") {
      const g2 = this.g;
      g2.strokeStyle = col;
      g2.lineWidth = 1.2;
      g2.beginPath();
      g2.moveTo(0, this.sy(0));
      g2.lineTo(this.W, this.sy(0));
      g2.moveTo(this.sx(0), 0);
      g2.lineTo(this.sx(0), this.H);
      g2.stroke();
      g2.fillStyle = labelCol;
      g2.font = "italic 14px Spectral, Georgia, serif";
      g2.fillText(tLabel, this.sx(0) + 6, 16);
      g2.fillText(xLabel, this.W - 14, this.sy(0) - 6);
    }
    line(t1, x1, t2, x2, col, w = 1.5, dash = null) {
      const g2 = this.g;
      g2.strokeStyle = col;
      g2.lineWidth = w;
      g2.setLineDash(dash || []);
      g2.beginPath();
      g2.moveTo(this.sx(x1), this.sy(t1));
      g2.lineTo(this.sx(x2), this.sy(t2));
      g2.stroke();
      g2.setLineDash([]);
    }
    // Прямая через событие (t, x) в направлении (dt, dx) во весь кадр.
    infLine(t, x, dt, dx, col, w = 1, dash = null) {
      const L = 4 * Math.max(this.W, this.H) / this.scale, n = Math.hypot(dt, dx) || 1;
      this.line(t - dt / n * L, x - dx / n * L, t + dt / n * L, x + dx / n * L, col, w, dash);
    }
    poly(pts, col, w = 1.5, dash = null) {
      if (!pts.length) return;
      const g2 = this.g;
      g2.strokeStyle = col;
      g2.lineWidth = w;
      g2.setLineDash(dash || []);
      g2.beginPath();
      let pen = false;
      for (const p of pts) {
        if (!p || !isFinite(p.t) || !isFinite(p.x)) {
          pen = false;
          continue;
        }
        const X = this.sx(p.x), Y = this.sy(p.t);
        if (pen) g2.lineTo(X, Y);
        else {
          g2.moveTo(X, Y);
          pen = true;
        }
      }
      g2.stroke();
      g2.setLineDash([]);
    }
    dot(t, x, col, r = 4, ring = false) {
      const g2 = this.g;
      g2.beginPath();
      g2.arc(this.sx(x), this.sy(t), r, 0, 2 * Math.PI);
      if (ring) {
        g2.strokeStyle = col;
        g2.lineWidth = 2;
        g2.stroke();
      } else {
        g2.fillStyle = col;
        g2.fill();
      }
    }
    tick(t, x, dt, dx, col, len = 5) {
      const g2 = this.g, X = this.sx(x), Y = this.sy(t);
      const n = Math.hypot(dt, dx) || 1;
      const ux = -dt / n, uy = -dx / n;
      g2.strokeStyle = col;
      g2.lineWidth = 1.4;
      g2.beginPath();
      g2.moveTo(X - ux * len, Y - uy * len);
      g2.lineTo(X + ux * len, Y + uy * len);
      g2.stroke();
    }
    text(s, t, x, col, dx = 6, dy = -6, font = "13px Spectral, Georgia, serif") {
      const g2 = this.g;
      g2.fillStyle = col;
      g2.font = font;
      g2.fillText(s, this.sx(x) + dx, this.sy(t) + dy);
    }
  };
  function attachDrag(plane, { hit, drag, end, wheel }) {
    const c = plane.c;
    let cur = null;
    const pos = (e) => {
      const r = c.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    c.addEventListener("pointerdown", (e) => {
      const [px, py] = pos(e);
      const id = hit(px, py);
      if (id !== null && id !== void 0) {
        cur = id;
        c.setPointerCapture(e.pointerId);
        drag(cur, plane.toWorld(px, py), e);
        e.preventDefault();
      }
    });
    c.addEventListener("pointermove", (e) => {
      const [px, py] = pos(e);
      if (cur !== null) {
        drag(cur, plane.toWorld(px, py), e);
        return;
      }
      c.style.cursor = hit(px, py) !== null && hit(px, py) !== void 0 ? "grab" : "default";
    });
    const up = () => {
      if (cur !== null) {
        cur = null;
        end && end();
      }
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    if (wheel) c.addEventListener("wheel", (e) => {
      e.preventDefault();
      wheel(e.deltaY < 0 ? 1.15 : 1 / 1.15);
    }, { passive: false });
  }

  // src/core/metric.js
  var HALF_PI = Math.PI / 2;
  function C(sigma, a) {
    if (sigma > 0) return Math.cos(Math.sqrt(sigma) * a);
    if (sigma < 0) return Math.cosh(Math.sqrt(-sigma) * a);
    return 1;
  }
  function S(sigma, a) {
    if (sigma > 0) {
      const r = Math.sqrt(sigma);
      return Math.sin(r * a) / r;
    }
    if (sigma < 0) {
      const r = Math.sqrt(-sigma);
      return Math.sinh(r * a) / r;
    }
    return a;
  }
  function angleFromV(sigma, v) {
    if (sigma > 0) {
      if (v === Infinity) return HALF_PI;
      if (v === -Infinity) return -HALF_PI;
      return Math.atan(v * Math.sqrt(sigma)) / Math.sqrt(sigma);
    }
    if (sigma < 0) {
      const r = Math.sqrt(-sigma);
      const u = Math.max(-0.999999999, Math.min(0.999999999, v * r));
      return Math.atanh(u) / r;
    }
    return v;
  }
  function vFromAngle(sigma, a) {
    const c = C(sigma, a);
    if (sigma > 0 && Math.abs(c) < 1e-12) return a > 0 ? Infinity : -Infinity;
    return S(sigma, a) / c;
  }
  function toFrame(sigma, a, t, x) {
    const c = C(sigma, a), s = S(sigma, a);
    return [c * t + sigma * s * x, -s * t + c * x];
  }
  function addVelocities(sigma, v1, v2) {
    if (sigma > 0) return vFromAngle(sigma, angleFromV(sigma, v1) + angleFromV(sigma, v2));
    return (v1 + v2) / (1 - sigma * v1 * v2);
  }
  function motionKind(sigma, a) {
    if (sigma <= 0) return "normal";
    const d = Math.abs(a) - HALF_PI;
    if (Math.abs(d) < 1e-9) return "infinite";
    return d > 0 ? "reversed" : "normal";
  }
  function rotationTN(a, n) {
    const c = Math.cos(a), s = Math.sin(a);
    return (v) => {
      const xn = v[1] * n[0] + v[2] * n[1] + v[3] * n[2];
      const t2 = c * v[0] + s * xn;
      const xn2 = -s * v[0] + c * xn;
      const d = xn2 - xn;
      return [t2, v[1] + d * n[0], v[2] + d * n[1], v[3] + d * n[2]];
    };
  }

  // src/ui/modes/sign.js
  var DEF = { sg: 1, a: 0.5 };
  function createSign(ctx2) {
    const L = instrument("sign");
    let st = { ...DEF };
    const plane = new Plane(canvasIn(L.stage), { scale: 55, oy: 0.55 });
    const redraw = rafThrottle(draw);
    const sSigma = slider({
      label: "Знак метрики $\\sigma$",
      min: -1,
      max: 1,
      step: 0.01,
      value: st.sg,
      show: (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v), 2),
      onInput: (v) => {
        st.sg = Math.abs(v) < 0.015 ? 0 : v;
        fixAngle();
        changed();
      },
      hint: "ds² = dt² + σ·dx². Слева наш мир (σ = −1), справа ортогональный (σ = +1)."
    });
    L.left.append(
      h("h2", null, "Один знак"),
      h("p", { class: "lede" }, "Весь этот мир получается из нашего переменой одного знака в формуле интервала. Тяните ползунок и следите за кривой «единица собственного времени»: у нас это гипербола, у них — окружность."),
      sSigma,
      h(
        "div",
        { class: "row" },
        h("button", { class: "btn small", onclick: () => {
          st.sg = -1;
          sSigma.set(-1);
          fixAngle();
          changed();
        } }, "наш мир"),
        h("button", { class: "btn small", onclick: () => {
          st.sg = 0;
          sSigma.set(0);
          changed();
        } }, "Галилей"),
        h("button", { class: "btn small", onclick: () => {
          st.sg = 1;
          sSigma.set(1);
          changed();
        } }, "ортогональный")
      ),
      h("p", { class: "lede" }, "Тело (золотая или серебряная линия) можно поворачивать за ручку. Засечки на нём — годы его собственных часов: они всегда лежат на калибровочных кривых.")
    );
    L.note.textContent = "Пунктир — линия одновременности тела. При σ < 0 тонкие диагонали — предел скорости (у нас это свет).";
    function fixAngle() {
      if (st.sg < 0) {
        const vmax = 1 / Math.sqrt(-st.sg);
        const v = vFromAngle(st.sg, st.a);
        if (!(Math.abs(v) < vmax * 0.98)) st.a = angleFromV(st.sg, Math.sign(v || 1) * vmax * 0.9);
      }
    }
    function changed() {
      redraw();
      passport();
      ctx2.onState();
    }
    attachDrag(plane, {
      hit: (px, py) => {
        const a = st.a;
        const tip = [C(st.sg, a) * 3, S(st.sg, a) * 3];
        return Math.hypot(plane.sx(tip[1]) - px, plane.sy(tip[0]) - py) < 14 ? "tip" : null;
      },
      drag: (_, w) => {
        if (st.sg > 0) st.a = Math.atan2(Math.sqrt(st.sg) * w.x, w.t) / Math.sqrt(st.sg);
        else if (st.sg < 0) {
          if (w.t > 0.05) st.a = angleFromV(st.sg, w.x / w.t);
          fixAngle();
        } else if (w.t > 0.05) st.a = w.x / w.t;
        changed();
      },
      wheel: (k) => {
        plane.scale = Math.max(15, Math.min(200, plane.scale * k));
        redraw();
      }
    });
    function curve2(sg, R) {
      const pts = [];
      if (sg > 0) {
        const r = Math.sqrt(sg);
        for (let i = 0; i <= 240; i++) {
          const u = i / 240 * 2 * Math.PI;
          pts.push({ t: R * Math.cos(u), x: R * Math.sin(u) / r });
        }
        return [pts];
      }
      if (sg < 0) {
        const r = Math.sqrt(-sg), up = [], dn = [];
        for (let i = -120; i <= 120; i++) {
          const u = i / 30;
          up.push({ t: R * Math.cosh(u), x: R * Math.sinh(u) / r });
          dn.push({ t: -R * Math.cosh(u), x: R * Math.sinh(u) / r });
        }
        return [up, dn];
      }
      return [[{ t: R, x: -100 }, { t: R, x: 100 }], [{ t: -R, x: -100 }, { t: -R, x: 100 }]];
    }
    function draw() {
      const T = themeColors();
      plane.fit();
      plane.clear(T.bg);
      plane.grid(T.grid, 1);
      plane.axes(T.axis, T.dim);
      const sg = st.sg;
      const col = sg > 0 ? T.ortho : sg < 0 ? T.ours : T.dim;
      for (let R = 1; R <= 6; R++) for (const c2 of curve2(sg, R)) plane.poly(c2, col, R === 1 ? 2 : 1, R === 1 ? null : [3, 4]);
      if (sg < 0) {
        const r = Math.sqrt(-sg);
        plane.infLine(0, 0, r, 1, T.dim, 0.8, [2, 5]);
        plane.infLine(0, 0, r, -1, T.dim, 0.8, [2, 5]);
      }
      const a = st.a, c = C(sg, a), s = S(sg, a);
      plane.infLine(0, 0, c, s, col, 2.2);
      const sd = [-sg * s, c];
      plane.infLine(0, 0, sd[0], sd[1], col, 1, [6, 5]);
      for (let k = -8; k <= 8; k++) if (k) {
        plane.dot(c * k, s * k, col, 3);
        plane.tick(c * k, s * k, c, s, col, 6);
      }
      plane.dot(c * 3, s * 3, T.accent, 7, true);
      plane.text("1 год тела", c, s, col);
    }
    function passport() {
      const sg = st.sg, a = st.a, kind = motionKind(sg, a), v = vFromAngle(sg, a);
      const world = sg > 0.99 ? "ортогональный" : sg < -0.99 ? "наш" : sg === 0 ? "галилеев (вырожденный)" : "промежуточный";
      const curveName = sg > 0 ? "окружность (эллипс)" : sg < 0 ? "гипербола" : "пара прямых";
      L.right.replaceChildren(
        h("h2", null, "Паспорт"),
        facts([
          ["мир", world, sg > 0 ? "ortho" : sg < 0 ? "ours" : ""],
          ["единица времени", curveName],
          ["скорость тела", h("span", null, fmt(Math.abs(v), 3), " ", dial(sg > 0 ? a * Math.sqrt(sg) : Math.atan(v), kind))],
          ["угол / быстрота", sg > 0 ? deg(a * Math.sqrt(sg)) : fmt(a, 3)],
          ["часы тела: дома за его год", fmt(C(sg, a), 3) + " г."],
          ["стержень 1 в движении", fmt(1 / C(sg, a), 3)],
          ["предел скорости", sg < 0 ? fmt(1 / Math.sqrt(-sg), 3) : "нет"]
        ]),
        kind !== "normal" ? h("p", null, h("span", { class: "tag " + (kind === "infinite" ? "inf" : "rev") }, kind === "infinite" ? "бесконечная скорость" : "обращённое: идёт назад по нашему времени")) : null,
        fx(String.raw`ds^2 = dt^2 ${sg >= 0 ? "+" : "-"} ${tn(Math.abs(sg), 2)}\,dx^2`),
        h(
          "div",
          { class: "explain" },
          h("p", null, sg > 0 ? "При $\\sigma > 0$ пространство-время евклидово: смена отсчёта — обычный поворот, скорость — тангенс угла. Повернуть мировую линию на $90^\\circ$ можно — это бесконечная скорость; дальше линия идёт назад по нашему времени." : sg < 0 ? "При σ < 0 смена отсчёта — гиперболический поворот, буст. Мировая линия не может наклониться за диагональ: есть предельная скорость, и все наблюдатели с ней согласны." : "При σ = 0 время абсолютно: единица собственного времени — горизонталь, любые скорости допустимы, но одновременность у всех одна. Это мир Галилея — граница между двумя геометриями."),
          h(
            "table",
            { class: "compare" },
            h("tr", null, h("th", null, ""), h("th", null, "наш $(\\sigma < 0)$"), h("th", null, "Галилей $(\\sigma = 0)$"), h("th", null, "ортогональный $(\\sigma > 0)$")),
            h("tr", null, h("th", null, "отсчёт"), h("td", { class: "ours" }, "буст: гиперболический поворот"), h("td", null, "сдвиг: $t' = t, x' = x - vt$"), h("td", { class: "ortho" }, "поворот")),
            h("tr", null, h("th", null, "скорость"), h("td", { class: "ours" }, "th быстроты"), h("td", null, "наклон линии"), h("td", { class: "ortho" }, "tg угла")),
            h("tr", null, h("th", null, "предел"), h("td", { class: "ours" }, "$1/\\sqrt{}|\\sigma|$, общий для всех"), h("td", null, "нет; время абсолютно"), h("td", { class: "ortho" }, "нет; за $90^\\circ$ — обращение"))
          ),
          h("p", null, "Засечки собственного времени ложатся на калибровочные кривые. У нас засечки движущихся часов уходят выше по нашей оси времени, чем засечки домашних, — часы отстают. У них засечки ниже — движущиеся часы спешат.")
        )
      );
    }
    return {
      id: "sign",
      title: "Знак",
      hint: "Один знак в формуле интервала",
      el: L.el,
      activate() {
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF, s);
        sSigma.set(st.sg);
      },
      exportCanvas: () => plane.c,
      exportSvg: () => planeSvg(plane, draw)
    };
  }

  // src/ui/modes/lines.js
  var DEF2 = { sg: 1, n: 2, a1: 0.6, a2: -0.4, a3: 1.2, f: 0, rod: false, ev: true, pr: "" };
  var NAMES = ["дом", "А", "Б", "В"];
  function createLines(ctx2) {
    const L = instrument("lines");
    let st = { ...DEF2 };
    let frameA = 0;
    let anim = null;
    const plane = new Plane(canvasIn(L.stage), { scale: 48, oy: 0.55 });
    const redraw = rafThrottle(draw);
    const ang = (i) => i === 0 ? 0 : st["a" + i];
    const targetFrame = () => ang(st.f);
    const world = seg([[1, "ортогональный"], [-1, "наш"]], st.sg, (v) => {
      switchWorld(v);
    });
    const nSeg = seg([[1, "одно тело"], [2, "два"], [3, "три"]], st.n, (v) => {
      st.n = v;
      if (st.f > v) st.f = 0;
      changed();
    });
    const frameBox = h("div", { class: "row" });
    const rodChk = check("стержень длины 2, покоящийся в отсчёте А", st.rod, (v) => {
      st.rod = v;
      changed();
    });
    const evChk = check("события P и Q", st.ev, (v) => {
      st.ev = v;
      changed();
    });
    const presetBox = h("div", { class: "presets" });
    const PRESETS = [
      ["add", "Сложение до бесконечности", () => {
        st.n = 2;
        st.a1 = angleFromV(st.sg, st.sg > 0 ? 1 : 0.6);
        st.a2 = 2 * st.a1;
        st.f = 0;
        st.rod = false;
      }],
      ["rod", "Стержень в движении длиннее", () => {
        st.n = 1;
        st.a1 = angleFromV(st.sg, 0.75);
        st.rod = true;
        st.f = 0;
      }],
      ["beyond", "Тело за девяносто градусов", () => {
        st.n = 2;
        st.a1 = st.sg > 0 ? 2.1 : angleFromV(-1, 0.95);
        st.a2 = st.sg > 0 ? Math.PI / 2 : angleFromV(-1, 0.6);
        st.f = 0;
        st.rod = false;
      }],
      ["simult", "Спорная одновременность", () => {
        st.n = 2;
        st.a1 = angleFromV(st.sg, 0.5);
        st.a2 = -angleFromV(st.sg, 0.5);
        st.ev = true;
        st.f = 0;
        st.rod = false;
      }]
    ];
    for (const [id, title, fn] of PRESETS) presetBox.append(h("button", { "data-p": id, onclick: () => {
      fn();
      st.pr = id;
      frameA = targetFrame();
      syncUi();
      changed();
    } }, title));
    L.left.append(
      h("h2", null, "Мировые линии"),
      h("p", { class: "lede" }, "Каждое тело — прямая на плоскости (t, x). Тяните ручки на концах; засечки — годы собственных часов, пунктир — линия одновременности тела."),
      world,
      h("div", { class: "ctl" }, nSeg),
      h("h3", null, "Смотреть из отсчёта"),
      frameBox,
      rodChk,
      evChk,
      h("h3", null, "Опыты"),
      presetBox
    );
    L.note.textContent = "Переход в отсчёт тела у них — поворот всей картинки, у нас — буст: гиперболы остаются на месте, прямые скользят по ним.";
    function syncUi() {
      world.set(st.sg);
      nSeg.set(st.n);
      rodChk.set(st.rod);
      evChk.set(st.ev);
      frameBox.replaceChildren(...[0, 1, 2, 3].slice(0, st.n + 1).map((i) => h("button", { class: "btn small" + (st.f === i ? " primary" : ""), onclick: () => goFrame(i) }, NAMES[i])));
      for (const b of presetBox.children) b.classList.toggle("on", b.dataset.p === st.pr);
    }
    function switchWorld(v) {
      for (const i of [1, 2, 3]) {
        let vel = vFromAngle(st.sg, st["a" + i]);
        if (v < 0) {
          if (!(Math.abs(vel) < 1) || motionKind(st.sg, st["a" + i]) !== "normal") vel = Math.sign(vel || 1) * 0.9;
        }
        st["a" + i] = angleFromV(v, vel);
      }
      st.sg = v;
      frameA = targetFrame();
      st.pr = "";
      syncUi();
      changed();
    }
    function goFrame(i) {
      st.f = i;
      syncUi();
      const from = frameA, to = targetFrame(), t0 = performance.now();
      cancelAnimationFrame(anim);
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / 700), e = u * u * (3 - 2 * u);
        frameA = from + (to - from) * e;
        draw();
        if (u < 1) anim = requestAnimationFrame(tick);
        else {
          passport();
          ctx2.onState();
        }
      };
      anim = requestAnimationFrame(tick);
    }
    function changed() {
      syncUi();
      redraw();
      passport();
      ctx2.onState();
    }
    const tipT = 4;
    const rel = (i) => ang(i) - frameA;
    attachDrag(plane, {
      hit: (px, py) => {
        for (let i = 1; i <= st.n; i++) {
          const r = rel(i);
          if (Math.hypot(plane.sx(S(st.sg, r) * tipT) - px, plane.sy(C(st.sg, r) * tipT) - py) < 14) return i;
        }
        return null;
      },
      drag: (i, w) => {
        let r;
        if (st.sg > 0) r = Math.atan2(w.x, w.t);
        else {
          if (w.t < 0.1) return;
          r = angleFromV(-1, Math.max(-0.97, Math.min(0.97, w.x / w.t)));
        }
        st["a" + i] = r + frameA;
        st.pr = "";
        if (st.f === i) frameA = st["a" + i];
        syncUi();
        redraw();
        passport();
        ctx2.onState();
      },
      wheel: (k) => {
        plane.scale = Math.max(15, Math.min(160, plane.scale * k));
        redraw();
      }
    });
    const EV = [{ id: "P", t: 1.5, x: -2.5 }, { id: "Q", t: 1.5, x: 2.5 }];
    function draw() {
      const T = themeColors(), sg = st.sg, col = sg > 0 ? T.ortho : T.ours;
      plane.fit();
      plane.clear(T.bg);
      plane.grid(T.grid, 1);
      plane.axes(T.axis, T.dim, "t′", "x′");
      for (let R = 1; R <= 8; R++) {
        const pts = [];
        if (sg > 0) for (let k = 0; k <= 200; k++) {
          const u = k / 200 * 2 * Math.PI;
          pts.push({ t: R * Math.cos(u), x: R * Math.sin(u) });
        }
        else for (let k = -100; k <= 100; k++) {
          const u = k / 25;
          pts.push({ t: R * Math.cosh(u), x: R * Math.sinh(u) });
        }
        plane.poly(pts, T.grid === T.line ? T.dim : col, 0.6, [2, 6]);
      }
      if (sg < 0) {
        plane.infLine(0, 0, 1, 1, T.dim, 0.8, [2, 5]);
        plane.infLine(0, 0, 1, -1, T.dim, 0.8, [2, 5]);
      }
      const palette = [T.dim, col, T.accent, T.ok];
      for (let i = 0; i <= st.n; i++) {
        const r = rel(i), c = C(sg, r), s = S(sg, r);
        const ccol = palette[i];
        plane.infLine(0, 0, c, s, ccol, i === 0 ? 1.4 : 2.2);
        for (let k = -10; k <= 10; k++) if (k) plane.tick(c * k, s * k, c, s, ccol, 5);
        if (i === st.f) plane.infLine(0, 0, -sg * s, c, ccol, 1, [6, 5]);
        if (i > 0) {
          plane.dot(c * tipT, s * tipT, ccol, 7, true);
          plane.text(NAMES[i], c * tipT, s * tipT, ccol, 10, -4, "bold 14px Spectral, serif");
        } else plane.text("дом", c * 6.5, s * 6.5, ccol, 6, 0);
      }
      if (st.rod && st.n >= 1) {
        const r = rel(1), c = C(sg, r), s = S(sg, r);
        const [t2, x2] = toFrame(sg, -r, 0, 2);
        plane.infLine(t2, x2, c, s, T.accent, 1.6, [8, 3]);
        const xr = 2 / c;
        plane.line(0, 0, 0, xr, T.warn, 4);
        plane.text("длина сейчас " + fmt(Math.abs(xr), 3), 0, xr / 2, T.warn, -40, 22);
      }
      if (st.ev) for (const e of EV) {
        const [t, x] = toFrame(sg, frameA, e.t, e.x);
        plane.dot(t, x, T.ink, 4);
        plane.text(e.id, t, x, T.ink, 6, -6, "bold 13px Spectral, serif");
      }
    }
    function passport() {
      const sg = st.sg, rows = [];
      for (let i = 1; i <= st.n; i++) {
        const a = ang(i) - ang(st.f), kind = motionKind(sg, a), v = vFromAngle(sg, a);
        rows.push([
          "скорость " + NAMES[i] + " от " + (st.f ? NAMES[st.f] : "дома"),
          h("span", null, i === st.f ? "покоится" : fmt(v, 3), " ", dial(sg > 0 ? a : Math.atan(Math.tanh(a)), kind)),
          sg > 0 ? "ortho" : "ours"
        ]);
      }
      if (st.f !== 0) {
        const a = -ang(st.f);
        rows.push(["скорость дома", fmt(vFromAngle(sg, a), 3)]);
      }
      const kids = [h("h2", null, "Паспорт"), facts(rows)];
      if (st.n >= 2) {
        const v1 = vFromAngle(sg, ang(1)), v2r = vFromAngle(sg, ang(2) - ang(1)), v2 = vFromAngle(sg, ang(2));
        kids.push(
          h("h3", null, "Сложение скоростей"),
          fx(String.raw`v_{\text{Б от дома}} = \frac{v_1 + v_2}{1 ${sg > 0 ? "-" : "+"} v_1v_2}`, String.raw`= \frac{${tn(v1)} + ${tn(v2r)}}{1 ${sg > 0 ? "-" : "+"} ${tn(Math.abs(v1 * v2r))}} = ${tn(v2)}`),
          h("p", { class: "explain" }, sg > 0 ? "Углы просто складываются. Если произведение скоростей равно 1 (два раза по $45^\\circ$), сумма бесконечна; больше 1 — тело уже обращено." : "Складываются быстроты; сумма никогда не достигает 1 — предела скорости.")
        );
      }
      if (st.ev) {
        const tt = EV.map((e) => toFrame(sg, frameA, e.t, e.x)[0]);
        kids.push(h("h3", null, "События P и Q"), facts([
          ["время P", fmt(tt[0], 3)],
          ["время Q", fmt(tt[1], 3)],
          ["одновременны?", Math.abs(tt[0] - tt[1]) < 1e-6 ? "да" : "нет: " + (tt[0] < tt[1] ? "P раньше" : "Q раньше")]
        ]));
      }
      if (st.rod && st.n >= 1) {
        const a = ang(1) - frameA;
        kids.push(
          h("h3", null, "Стержень"),
          facts([["собственная длина", "2"], ["в этом отсчёте", fmt(2 / Math.abs(C(sg, a)), 3)]]),
          h("p", { class: "explain" }, sg > 0 ? "Сечение наклонённой полосы горизонталью длиннее её ширины: $L' = L/\\cos \\theta = L\\cdot \\sqrt{1 + v^{2}}$. В движении предметы удлиняются." : "У нас сечение полосы короче: $L' = L\\cdot \\sqrt{1 - v^{2}}$ — лоренцево сокращение.")
        );
      }
      kids.push(h("div", { class: "explain" }, h("p", null, sg > 0 ? "Ортогональный мир: отсчёт — поворот. Угол тела можно довести до 90° (бесконечная скорость) и дальше — тогда его линия идёт вниз, в наше прошлое, а засечки его часов отсчитываются против нашего времени." : "Наш мир: отсчёт — буст. Линии тел зажаты между диагоналями света.")));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "lines",
      title: "Линии",
      hint: "Мировые линии и отсчёты",
      el: L.el,
      activate() {
        frameA = targetFrame();
        syncUi();
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF2, s);
        st.sg = st.sg < 0 ? -1 : 1;
        st.n = Math.max(1, Math.min(3, Math.round(st.n)));
        st.f = Math.max(0, Math.min(st.n, Math.round(st.f)));
      },
      exportCanvas: () => plane.c,
      exportSvg: () => planeSvg(plane, draw)
    };
  }

  // src/core/kinematics.js
  function tracePath(sigma, legs, opts = {}) {
    const step3 = opts.step || 0.02;
    let t = 0, x = 0, a = opts.angle0 || 0, tau = 0;
    const pts = [{ t, x, a, tau }];
    const ticks = [];
    let nextTick = opts.tick || 1;
    const tickEvery = opts.tick || 1;
    let valid = true;
    const addTicksUntil = (tauEnd, at) => {
      while (nextTick <= tauEnd + 1e-12) {
        ticks.push(at(nextTick));
        nextTick += tickEvery;
      }
    };
    for (const leg of legs) {
      if (leg.kind === "set") {
        a = leg.angle;
        pts.push({ t, x, a, tau });
        continue;
      }
      if (leg.kind === "coast") {
        const c = C(sigma, a), s = S(sigma, a);
        const t0 = t, x0 = x, tau0 = tau;
        addTicksUntil(tau0 + leg.tau, (q) => {
          const d = q - tau0;
          return { t: t0 + c * d, x: x0 + s * d, tau: q };
        });
        t += c * leg.tau;
        x += s * leg.tau;
        tau += leg.tau;
        pts.push({ t, x, a, tau });
        if (sigma < 0 && !isFinite(c)) valid = false;
        continue;
      }
      if (leg.kind === "turn") {
        const n = Math.max(2, Math.ceil(leg.tau / step3));
        const a0 = a, t0 = t, x0 = x, tau0 = tau;
        const at = (q) => {
          const d = q - tau0;
          if (Math.abs(leg.acc) < 1e-12) return { t: t0 + C(sigma, a0) * d, x: x0 + S(sigma, a0) * d, a: a0, tau: q };
          const a1 = a0 + leg.acc * d;
          return { t: t0 + (S(sigma, a1) - S(sigma, a0)) / leg.acc, x: x0 - sigma * (C(sigma, a1) - C(sigma, a0)) / leg.acc, a: a1, tau: q };
        };
        for (let i = 1; i <= n; i++) pts.push(at(tau0 + leg.tau * i / n));
        addTicksUntil(tau0 + leg.tau, at);
        const e = at(tau0 + leg.tau);
        t = e.t;
        x = e.x;
        a = e.a;
        tau = e.tau;
        continue;
      }
    }
    return { pts, ticks, end: { t, x, a, tau }, valid };
  }
  function presetJourneys(sigma) {
    const tri = (v) => sigma > 0 ? Math.atan(v) : Math.atanh(Math.min(0.999, v));
    return {
      // 5 св. лет туда за 4 года по домашним часам (v = 1,25): на борту √(4² + 5²) ≈ 6,4 года.
      five: { title: "Пять световых лет за четыре года", legs: [{ kind: "set", angle: tri(1.25) }, { kind: "coast", tau: sigma > 0 ? Math.hypot(4, 5) : 4 / Math.cosh(tri(1.25)) }] },
      // Близнецы: туда и обратно с v = 0,6 по 5 лет домашнего времени.
      twins: {
        title: "Близнецы: туда и обратно",
        legs: [
          { kind: "set", angle: tri(0.6) },
          { kind: "coast", tau: 5 / C(sigma, tri(0.6)) },
          { kind: "set", angle: -tri(0.6) },
          { kind: "coast", tau: 5 / C(sigma, tri(0.6)) }
        ]
      },
      // Плавный разгон до бесконечной скорости, полёт поперёк времени, плавный возврат.
      eternity: {
        title: "Ракета вечности",
        legs: sigma > 0 ? [
          { kind: "coast", tau: 1 },
          { kind: "turn", acc: 1, tau: HALF_PI },
          { kind: "coast", tau: 6 },
          { kind: "turn", acc: -2, tau: HALF_PI },
          { kind: "coast", tau: 6 },
          { kind: "turn", acc: 1, tau: HALF_PI },
          { kind: "coast", tau: 1 }
        ] : [
          { kind: "coast", tau: 1 },
          { kind: "turn", acc: 1, tau: 2 },
          { kind: "coast", tau: 2 },
          { kind: "turn", acc: -2, tau: 2 },
          { kind: "coast", tau: 2 },
          { kind: "turn", acc: 1, tau: 2 },
          { kind: "coast", tau: 1 }
        ]
      },
      // Разворот за 90°: мировая линия уходит в прошлое по домашнему времени.
      beyond: {
        title: "Поворот за девяносто градусов",
        legs: sigma > 0 ? [{ kind: "coast", tau: 1.5 }, { kind: "turn", acc: 0.8, tau: 2.6 }, { kind: "coast", tau: 3 }] : [{ kind: "coast", tau: 1.5 }, { kind: "turn", acc: 0.8, tau: 2.6 }, { kind: "coast", tau: 3 }]
      }
    };
  }

  // src/ui/modes/path.js
  var DEF3 = { sg: 1, pr: "five", legs: "", u: 1, fr: "home" };
  function encodeLegs(legs, sg) {
    return legs.map((l) => l.kind === "coast" ? "c" + r4(l.tau) : l.kind === "turn" ? "t" + r4(l.acc) + ":" + r4(l.tau) : "s" + r4(sg > 0 ? l.angle * 180 / Math.PI : vFromAngle(-1, l.angle))).join("_");
  }
  var r4 = (x) => Math.round(x * 1e4) / 1e4;
  function decodeLegs(s, sg) {
    const out = [];
    for (const p of String(s || "").split("_")) {
      if (!p) continue;
      const k = p[0], a = p.slice(1).split(":").map(Number);
      if (k === "c" && isFinite(a[0])) out.push({ kind: "coast", tau: Math.max(0, a[0]) });
      else if (k === "t" && isFinite(a[0]) && isFinite(a[1])) out.push({ kind: "turn", acc: a[0], tau: Math.max(0, a[1]) });
      else if (k === "s" && isFinite(a[0])) out.push({ kind: "set", angle: sg > 0 ? a[0] * Math.PI / 180 : angleFromV(-1, Math.max(-0.999, Math.min(0.999, a[0]))) });
    }
    return out;
  }
  function createPath(ctx2) {
    const L = instrument("path");
    let st = { ...DEF3 };
    let legs = presetJourneys(1).five.legs;
    let res = null;
    const plane = new Plane(canvasIn(L.stage), { scale: 32, oy: 0.9 });
    plane.ox = 0.35;
    const redraw = rafThrottle(draw);
    const world = seg([[1, "ортогональный"], [-1, "наш"]], st.sg, (v) => {
      st.sg = v;
      loadPreset(st.pr || "twins");
    });
    const presetBox = h("div", { class: "presets" });
    const legBox = h("div");
    const frSeg = seg([["home", "дом"], ["ship", "корабль в этой точке"]], st.fr, (v) => goFrame(v));
    const uSl = slider({ label: "Где корабль", min: 0, max: 1, step: 1e-3, value: st.u, show: (v) => fmt(v * 100, 0) + " % пути", onInput: (v) => {
      st.u = v;
      redraw();
      passport();
      ctx2.onState();
    } });
    L.left.append(
      h("h2", null, "Путешествия"),
      h("p", { class: "lede" }, "Собственное время — длина мировой линии. В ортогональном мире длина ломаной всегда больше её тени на оси времени: путешественник стареет быстрее домоседа."),
      world,
      h("h3", null, "Маршруты"),
      presetBox,
      h("h3", null, "Участки"),
      legBox,
      uSl,
      h("h3", null, "Смотреть из отсчёта"),
      frSeg,
      h("p", { class: "lede" }, "Мгновенный отсчёт корабля: вся картина поворачивается (у нас — бустится) вокруг выбранной точки пути. Линия одновременности корабля становится горизонталью.")
    );
    L.note.textContent = "Засечки — годы: на корабле золотые, дома серые. Пунктир — линия одновременности корабля в выбранной точке пути.";
    function loadPreset(id) {
      const P2 = presetJourneys(st.sg);
      st.pr = P2[id] ? id : "twins";
      legs = P2[st.pr].legs.map((l) => ({ ...l }));
      changed();
    }
    function changed() {
      res = tracePath(st.sg, legs, { tick: 1 });
      st.legs = encodeLegs(legs, st.sg);
      syncUi();
      redraw();
      passport();
      ctx2.onState();
    }
    function syncUi() {
      world.set(st.sg);
      const P2 = presetJourneys(st.sg);
      presetBox.replaceChildren(...Object.entries(P2).map(([id, p]) => h("button", { class: st.pr === id ? "on" : "", onclick: () => loadPreset(id) }, p.title)));
      const rows = legs.map((l, i) => {
        const num = (val, on, w = "64px") => {
          const inp = h("input", { type: "number", step: "0.1", value: r4(val), style: { width: w } });
          inp.addEventListener("change", () => {
            const v = parseFloat(inp.value);
            if (isFinite(v)) {
              on(v);
              st.pr = "";
              changed();
            }
          });
          return inp;
        };
        const kindSel = h("select", null, ...[["coast", "идти"], ["turn", "поворот"], ["set", "удар"]].map(([k, t]) => h("option", { value: k, selected: l.kind === k }, t)));
        kindSel.addEventListener("change", () => {
          const k = kindSel.value;
          legs[i] = k === "coast" ? { kind: k, tau: 1 } : k === "turn" ? { kind: k, acc: 0.5, tau: 1 } : { kind: k, angle: 0 };
          st.pr = "";
          changed();
        });
        let params;
        if (l.kind === "coast") params = [h("span", null, "τ "), num(l.tau, (v) => l.tau = Math.max(0, v))];
        else if (l.kind === "turn") params = [h("span", null, "g "), num(l.acc, (v) => l.acc = v, "52px"), h("span", null, " τ "), num(l.tau, (v) => l.tau = Math.max(0, v), "52px")];
        else params = st.sg > 0 ? [h("span", null, "угол° "), num(l.angle * 180 / Math.PI, (v) => l.angle = v * Math.PI / 180)] : [h("span", null, "v "), num(vFromAngle(-1, l.angle), (v) => l.angle = angleFromV(-1, Math.max(-0.999, Math.min(0.999, v))))];
        return h("tr", null, h("td", null, kindSel), h("td", null, ...params), h("td", null, h("button", { class: "x", title: "убрать", onclick: () => {
          legs.splice(i, 1);
          st.pr = "";
          changed();
        } }, "×")));
      });
      legBox.replaceChildren(
        h("table", { class: "legs" }, ...rows),
        h("div", { class: "row" }, h("button", { class: "btn small", onclick: () => {
          legs.push({ kind: "coast", tau: 1 });
          st.pr = "";
          changed();
        } }, "+ участок")),
        h("div", { class: "hint lede" }, "«Идти» — $\\tau$ лет по часам корабля без ускорения; «поворот» — ускорение g (радиан угла в год собственного времени) в течение $\\tau$; «удар» — мгновенно задать " + (st.sg > 0 ? "угол мировой линии к оси времени дома." : "скорость."))
      );
    }
    function at(u) {
      const tau = u * res.end.tau, pts = res.pts;
      for (let i = 1; i < pts.length; i++) if (pts[i].tau >= tau - 1e-12 && pts[i].tau > pts[i - 1].tau) {
        const a = pts[i - 1], b = pts[i], k = (tau - a.tau) / (b.tau - a.tau);
        return { t: a.t + (b.t - a.t) * k, x: a.x + (b.x - a.x) * k, a: a.a + (b.a - a.a) * k, tau };
      }
      return pts[pts.length - 1];
    }
    let fk = 0, animRaf = 0;
    function frameXf() {
      const P2 = at(st.u), A = P2.a * fk, T0 = P2.t * fk, X0 = P2.x * fk, sg = st.sg;
      const pt = (t, x) => {
        const [a, b] = toFrame(sg, A, t - T0, x - X0);
        return { t: a, x: b };
      };
      const dir = (dt, dx) => toFrame(sg, A, dt, dx);
      return { pt, dir };
    }
    function goFrame(f2) {
      st.fr = f2;
      frSeg.set(f2);
      ctx2.onState();
      const from = fk, to = f2 === "ship" ? 1 : 0, t0 = performance.now();
      cancelAnimationFrame(animRaf);
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / 700), e = u * u * (3 - 2 * u);
        fk = from + (to - from) * e;
        draw();
        if (u < 1) animRaf = requestAnimationFrame(tick);
        else passport();
      };
      animRaf = requestAnimationFrame(tick);
    }
    function fitView(pts) {
      const b = { t0: 0, t1: 1, x0: -1, x1: 1 };
      for (const p of pts) {
        b.t0 = Math.min(b.t0, p.t);
        b.t1 = Math.max(b.t1, p.t);
        b.x0 = Math.min(b.x0, p.x);
        b.x1 = Math.max(b.x1, p.x);
      }
      plane.fit();
      const sc = Math.min((plane.W - 80) / (b.x1 - b.x0 + 2), (plane.H - 60) / (b.t1 - b.t0 + 2));
      plane.scale = Math.max(6, Math.min(80, sc));
      plane.ox = (40 + (1 - b.x0) * plane.scale) / plane.W;
      plane.oy = (plane.H - 30 - (1 - b.t0) * plane.scale) / plane.H;
    }
    function draw() {
      if (!res) res = tracePath(st.sg, legs, { tick: 1 });
      const T = themeColors(), sg = st.sg, col = sg > 0 ? T.ortho : T.ours;
      const F = frameXf();
      const pts = res.pts.map((q) => F.pt(q.t, q.x));
      const homeTop = Math.max(res.end.t, ...res.pts.map((q) => q.t)) + 1, homeBot = Math.min(0, ...res.pts.map((q) => q.t)) - 1;
      const homeLine = [F.pt(homeBot, 0), F.pt(homeTop, 0)];
      fitView(pts.concat(homeLine));
      plane.clear(T.bg);
      plane.grid(T.grid, 1);
      plane.axes(T.axis, T.dim, fk > 0.5 ? "t′ (корабль)" : "t (дом)", fk > 0.5 ? "x′" : "x");
      const hd = F.dir(1, 0);
      plane.infLine(homeLine[0].t, homeLine[0].x, hd[0], hd[1], T.dim, 1.4);
      for (let k = Math.ceil(homeBot); k <= homeTop; k++) {
        const q = F.pt(k, 0);
        plane.tick(q.t, q.x, hd[0], hd[1], T.dim, 4);
        if (k && k % 5 === 0) plane.text(String(k), q.t, q.x, T.dim, -22, 4);
      }
      if (sg < 0) {
        const o = F.pt(0, 0), d1 = F.dir(1, 1), d2 = F.dir(1, -1);
        plane.infLine(o.t, o.x, d1[0], d1[1], T.dim, 0.7, [2, 5]);
        plane.infLine(o.t, o.x, d2[0], d2[1], T.dim, 0.7, [2, 5]);
      }
      plane.poly(pts, col, 2.4);
      for (const tk of res.ticks) {
        const p2 = at(tk.tau / res.end.tau), q = F.pt(tk.t, tk.x), d = F.dir(C(sg, p2.a), S(sg, p2.a));
        plane.tick(q.t, q.x, d[0], d[1], col, 6);
      }
      const p = at(st.u);
      const c = C(sg, p.a), s = S(sg, p.a);
      const pq = F.pt(p.t, p.x), sd = F.dir(-sg * s, c);
      plane.infLine(pq.t, pq.x, sd[0], sd[1], col, 1, [6, 5]);
      const lam = Math.abs(c) > 1e-9 ? -p.x / c : NaN;
      const tHome = p.t + lam * (-sg * s);
      if (isFinite(tHome)) {
        const q = F.pt(tHome, 0);
        plane.dot(q.t, q.x, T.dim, 4, true);
      }
      plane.dot(pq.t, pq.x, T.accent, 6);
      const e = F.pt(res.end.t, res.end.x);
      plane.dot(e.t, e.x, col, 4);
    }
    function passport() {
      if (!res) return;
      const sg = st.sg, p = at(st.u), kind = motionKind(sg, p.a), v = vFromAngle(sg, p.a);
      const back = Math.abs(res.end.x) < 1e-6;
      const c = C(sg, p.a), s = S(sg, p.a);
      const tHome = Math.abs(c) > 1e-9 ? p.t + -p.x / c * (-sg * s) : NaN;
      const kids = [
        h("h2", null, "Паспорт"),
        facts([
          ["на борту прошло", fmt(p.tau, 2) + " г.", sg > 0 ? "ortho" : "ours"],
          ["время дома (координатное)", fmt(p.t, 2) + " г."],
          ["дома «сейчас» по кораблю", fmt(tHome, 2) + " г."],
          ["расстояние от дома", fmt(p.x, 2) + " св. г."],
          ["скорость", h("span", null, fmt(Math.abs(v), 3), " ", dial(sg > 0 ? p.a : Math.atan(Math.tanh(p.a)), kind))]
        ]),
        kind !== "normal" ? h("p", null, h("span", { class: "tag " + (kind === "infinite" ? "inf" : "rev") }, kind === "infinite" ? "бесконечная скорость: дома время стоит" : "обращённое движение: корабль идёт в прошлое дома")) : null,
        h("h3", null, "Итог маршрута"),
        facts([
          ["на борту", fmt(res.end.tau, 2) + " г.", sg > 0 ? "ortho" : "ours"],
          ["дома", fmt(res.end.t, 2) + " г."],
          ["конец пути", back ? "дома" : fmt(res.end.x, 2) + " св. г. от дома"]
        ]),
        back && res.end.t > 0 ? h("p", { class: "explain" }, sg > 0 ? `Путешественник вернулся старше домоседа на ${fmt(res.end.tau - res.end.t, 2)} г. В евклидовой геометрии прямая — кратчайший путь, так что домосед, стоявший на месте, прожил меньше всех.` : `Путешественник вернулся моложе домоседа на ${fmt(res.end.t - res.end.tau, 2)} г.: у нас прямая мировая линия — самая долгая.`) : null,
        res.end.t < -1e-9 ? h("p", { class: "explain" }, "Конец маршрута — в прошлом дома. Что значит «вернуться» туда, откуда ты ещё не уходил? В ортогональном мире ответ даёт стрела времени: у обращённого тела энтропия растёт навстречу нашей.") : null,
        st.pr === "five" && sg < 0 ? h("p", { class: "model" }, "У нас пять световых лет за четыре года пройти нельзя: скорость 1,25 выше предела. Маршрут сжат до почти световой скорости.") : null,
        st.pr === "eternity" ? h("p", { class: "explain" }, sg > 0 ? "На участке поперёк времени корабль летит с бесконечной скоростью относительно дома: на борту идут годы, а дома не проходит ничего. Так у Игана беглецы выигрывают поколения, чтобы успеть до катастрофы." : "У нас та же схема даёт обратное: чем быстрее летишь, тем меньше стареешь.") : null
      ];
      L.right.replaceChildren(...kids);
    }
    return {
      id: "path",
      title: "Путь",
      hint: "Близнецы и ракета вечности",
      el: L.el,
      activate() {
        if (!res) changed();
        else {
          syncUi();
          draw();
          passport();
        }
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ sg: st.sg, pr: st.pr, legs: st.pr ? "" : st.legs, u: st.u, fr: st.fr }),
      setState(s) {
        st = merge(DEF3, s);
        st.sg = st.sg < 0 ? -1 : 1;
        const P2 = presetJourneys(st.sg);
        if (st.legs) {
          legs = decodeLegs(st.legs, st.sg);
          st.pr = "";
        } else legs = (P2[st.pr] || P2.twins).legs.map((l) => ({ ...l }));
        uSl.set(st.u);
        res = null;
        if (st.fr !== "ship") st.fr = "home";
        frSeg.set(st.fr);
        fk = st.fr === "ship" ? 1 : 0;
        res = tracePath(st.sg, legs, { tick: 1 });
      },
      exportCanvas: () => plane.c,
      exportSvg: () => planeSvg(plane, draw)
    };
  }

  // src/core/light.js
  var DEG = Math.PI / 180;
  var BLUE_PHI = Math.PI / 4;
  var DEFAULT_HALF_WIDTH = 10 * DEG;
  function band(halfWidth = DEFAULT_HALF_WIDTH) {
    const w = Math.max(0.5 * DEG, Math.min(44 * DEG, halfWidth));
    return { red: BLUE_PHI - w, violet: BLUE_PHI + w, w };
  }
  function ray(phi) {
    const k = Math.sin(phi), nu = Math.cos(phi);
    return {
      phi,
      kappa: k,
      nu,
      v: nu < 1e-12 ? Infinity : k / nu,
      lambda: k < 1e-12 ? Infinity : 1 / k,
      // длина волны в единицах 1/ν_max
      period: nu < 1e-12 ? Infinity : 1 / nu,
      E: nu,
      // энергия ∝ временно́й частоте (в долях массы фотона)
      p: k
      // импульс ∝ пространственной
    };
  }
  function bandPos(phi, b) {
    return (phi - b.red) / (b.violet - b.red);
  }
  function isVisible(phi, b) {
    const u = bandPos(phi, b);
    return u >= 0 && u <= 1;
  }
  function nmOfPhi(phi, b) {
    return 700 - 300 * bandPos(phi, b);
  }
  function dopplerRay(psi, a) {
    let q = psi - a;
    while (q > Math.PI) q -= 2 * Math.PI;
    while (q <= -Math.PI) q += 2 * Math.PI;
    const c = Math.cos(q);
    const kind = Math.abs(c) < 1e-9 ? "infinite" : c < 0 ? "reversed" : "normal";
    const phiEff = Math.min(Math.abs(q), Math.PI - Math.abs(q));
    return { psi: q, dir: Math.sign(Math.sin(q)) || 0, kind, phi: phiEff, v: kind === "infinite" ? Infinity : Math.abs(Math.tan(q)) };
  }
  function emissionWeight(phi) {
    if (phi <= 0 || phi >= HALF_PI) return 0;
    const s = Math.sin(2 * phi);
    return s * s;
  }

  // src/core/color.js
  var g = (x, mu, s1, s2) => {
    const t = (x - mu) / (x < mu ? s1 : s2);
    return Math.exp(-0.5 * t * t);
  };
  function xyzOfNm(nm) {
    const X = 1.056 * g(nm, 599.8, 37.9, 31) + 0.362 * g(nm, 442, 16, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2);
    const Y = 0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1);
    const Z = 1.217 * g(nm, 437, 11.8, 36) + 0.681 * g(nm, 459, 26, 13.8);
    return [X, Y, Z];
  }
  function linRgbOfXyz([X, Y, Z]) {
    return [
      3.2406 * X - 1.5372 * Y - 0.4986 * Z,
      -0.9689 * X + 1.8758 * Y + 0.0415 * Z,
      0.0557 * X - 0.204 * Y + 1.057 * Z
    ];
  }
  var gamma = (u) => u <= 31308e-7 ? 12.92 * u : 1.055 * Math.pow(u, 1 / 2.4) - 0.055;
  function displayRgbOfNm(nm) {
    let [r, gg, b] = linRgbOfXyz(xyzOfNm(nm));
    const m = Math.min(r, gg, b);
    if (m < 0) {
      r -= m;
      gg -= m;
      b -= m;
    }
    const M2 = Math.max(r, gg, b) || 1;
    return [r / M2, gg / M2, b / M2];
  }
  function linearLightOfNm(nm) {
    let [r, gg, b] = linRgbOfXyz(xyzOfNm(nm));
    const m = Math.min(r, gg, b);
    if (m < 0) {
      r -= m;
      gg -= m;
      b -= m;
    }
    return [r, gg, b];
  }
  function toByte(u) {
    return Math.max(0, Math.min(255, Math.round(255 * gamma(Math.max(0, Math.min(1, u))))));
  }
  function cssOfNm(nm, alpha = 1) {
    const [r, gg, b] = displayRgbOfNm(nm);
    return alpha === 1 ? `rgb(${toByte(r)},${toByte(gg)},${toByte(b)})` : `rgba(${toByte(r)},${toByte(gg)},${toByte(b)},${alpha})`;
  }

  // src/render/gl.js
  var probe = null;
  function glSupport() {
    if (probe) return probe;
    try {
      const c = document.createElement("canvas"), g2 = c.getContext("webgl2");
      let renderer = "";
      if (g2) {
        const d = g2.getExtension("WEBGL_debug_renderer_info");
        renderer = d ? g2.getParameter(d.UNMASKED_RENDERER_WEBGL) : g2.getParameter(g2.RENDERER);
      }
      const software = /swiftshader|llvmpipe|software|basic render/i.test(renderer);
      probe = { ok: !!(g2 && g2.getExtension("EXT_color_buffer_float")), renderer, software };
    } catch (e) {
      probe = { ok: false, renderer: "", software: false };
    }
    return probe;
  }
  var broken = "";
  var brokenListeners = /* @__PURE__ */ new Set();
  function markGpuBroken(reason) {
    if (broken) return;
    broken = String(reason && reason.message ? reason.message : reason || "отказ").slice(0, 160);
    try {
      console.warn("WebGL2 выключен, счёт переходит на процессор:", broken);
    } catch (e) {
    }
    for (const f2 of brokenListeners) {
      try {
        f2(broken);
      } catch (e) {
      }
    }
  }
  function gpuBrokenReason() {
    return broken;
  }
  function gpuAllowed() {
    const q = location.search;
    if (broken) return false;
    if (/[?&]cpu\b/.test(q)) return false;
    const s = glSupport();
    if (!s.ok) return false;
    return /[?&]gpu\b/.test(q) || !s.software;
  }
  var contexts = [];
  if (typeof window !== "undefined") window.MO_loseGL = () => {
    for (const g2 of contexts) {
      const x = g2.getExtension("WEBGL_lose_context");
      if (x) x.loseContext();
    }
    return contexts.length;
  };
  function getGL(canvas, opts = {}) {
    const g2 = canvas.getContext("webgl2", { antialias: false, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: true, ...opts });
    if (!g2 || !g2.getExtension("EXT_color_buffer_float")) return null;
    g2.floatBlend = !!g2.getExtension("EXT_float_blend");
    contexts.push(g2);
    canvas.addEventListener("webglcontextlost", (e) => {
      e.preventDefault();
      markGpuBroken("контекст WebGL2 потерян");
    });
    return g2;
  }
  function program(g2, vs, fs) {
    if (g2.isContextLost()) throw new Error("контекст WebGL2 потерян");
    const sh = (type, src) => {
      const s = g2.createShader(type);
      g2.shaderSource(s, src);
      g2.compileShader(s);
      if (!g2.getShaderParameter(s, g2.COMPILE_STATUS)) throw new Error("шейдер: " + g2.getShaderInfoLog(s) + "\n" + src);
      return s;
    };
    const p = g2.createProgram();
    g2.attachShader(p, sh(g2.VERTEX_SHADER, vs));
    g2.attachShader(p, sh(g2.FRAGMENT_SHADER, fs));
    g2.linkProgram(p);
    if (!g2.getProgramParameter(p, g2.LINK_STATUS)) throw new Error("программа: " + g2.getProgramInfoLog(p));
    const u = {}, n = g2.getProgramParameter(p, g2.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const info = g2.getActiveUniform(p, i);
      const name = info.name.replace(/\[0\]$/, "");
      u[name] = g2.getUniformLocation(p, info.name);
    }
    return { p, u };
  }
  var FULL_VS = `#version 300 es
out vec2 vUv;
void main() { vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); vUv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`;
  function texture(g2, w, h2, internal = "RGBA32F", data = null) {
    const t = g2.createTexture();
    g2.bindTexture(g2.TEXTURE_2D, t);
    const fmt2 = { RGBA32F: [g2.RGBA32F, g2.RGBA, g2.FLOAT], RGBA16F: [g2.RGBA16F, g2.RGBA, g2.HALF_FLOAT], R32F: [g2.R32F, g2.RED, g2.FLOAT] }[internal];
    g2.texImage2D(g2.TEXTURE_2D, 0, fmt2[0], w, h2, 0, fmt2[1], fmt2[2], data);
    g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_MIN_FILTER, g2.NEAREST);
    g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_MAG_FILTER, g2.NEAREST);
    g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_WRAP_S, g2.REPEAT);
    g2.texParameteri(g2.TEXTURE_2D, g2.TEXTURE_WRAP_T, g2.REPEAT);
    return { t, w, h: h2, internal };
  }
  function target(g2, w, h2, internal = "RGBA32F") {
    const tex2 = texture(g2, w, h2, internal), fb = g2.createFramebuffer();
    g2.bindFramebuffer(g2.FRAMEBUFFER, fb);
    g2.framebufferTexture2D(g2.FRAMEBUFFER, g2.COLOR_ATTACHMENT0, g2.TEXTURE_2D, tex2.t, 0);
    const okFb = g2.checkFramebufferStatus(g2.FRAMEBUFFER) === g2.FRAMEBUFFER_COMPLETE;
    g2.bindFramebuffer(g2.FRAMEBUFFER, null);
    if (!okFb) throw new Error("кадровый буфер " + internal + " недоступен");
    return { ...tex2, fb };
  }
  function bindTex(g2, prog, name, tex2, unit) {
    g2.activeTexture(g2.TEXTURE0 + unit);
    g2.bindTexture(g2.TEXTURE_2D, tex2.t);
    g2.uniform1i(prog.u[name], unit);
  }
  function pass(g2, prog, tgt, setup) {
    g2.bindFramebuffer(g2.FRAMEBUFFER, tgt ? tgt.fb : null);
    g2.viewport(0, 0, tgt ? tgt.w : g2.drawingBufferWidth, tgt ? tgt.h : g2.drawingBufferHeight);
    g2.useProgram(prog.p);
    setup && setup(prog);
    g2.drawArrays(g2.TRIANGLES, 0, 3);
  }

  // src/render/packetgl.js
  var MAXC = 64;
  var FS = `#version 300 es
precision highp float;
uniform vec4 uC[${MAXC}];   // κ', ν', вес, —
uniform vec3 uRgb[${MAXC}];
uniform int uN, uPacket, uDraft;
uniform float uSum, uDpr, uOx, uOy, uS, uH;
uniform vec3 uBg;
out vec4 o;
vec3 srgb(vec3 u) { u = clamp(u, 0.0, 1.0); return mix(12.92 * u, 1.055 * pow(u, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), u)); }
void main() {
  vec2 css = vec2(gl_FragCoord.x, uH - gl_FragCoord.y) / uDpr;   // CSS-пиксели, y вниз
  float t = (uOy - css.y) / uS, x = (css.x - uOx) / uS;
  vec3 c;
  if (uPacket == 1) {
    vec3 re = vec3(0.0), im = vec3(0.0); float wr = 0.0;
    for (int j = 0; j < ${MAXC}; j++) {
      if (j >= uN) break;
      float ph = uC[j].x * x + uC[j].y * t, co = cos(ph), si = sin(ph), g = uC[j].z;
      re += g * uRgb[j] * co; im += g * uRgb[j] * si; wr += g * co;
    }
    float crest = 0.6 + 0.4 * sign(wr) * min(1.0, abs(wr) / uSum * 3.0);
    float dimPast = t < 0.0 ? 0.35 : 1.0;
    c = sqrt(re * re + im * im) / uSum * 1.3 * crest * dimPast;
  } else {
    float v = 0.5 + 0.5 * cos(uC[0].x * x + uC[0].y * t);
    c = uRgb[0] * v * 0.6;
  }
  c = min(vec3(1.0), c);
  vec3 outc;
  if (uDraft == 1) outc = vec3(1.0) - srgb(min(vec3(1.0), vec3(c.g + c.b, c.r + c.b, c.r + c.g) * 0.5));
  else outc = max(uBg, srgb(c));
  o = vec4(outc, 1.0);
}`;
  function createPacketGL(g2) {
    const prog = program(g2, FULL_VS, FS), vao = g2.createVertexArray();
    const C2 = new Float32Array(4 * MAXC), RGB = new Float32Array(3 * MAXC);
    return {
      // p: {Wd, Hd (пиксели устройства), dpr, ox, oy, s (CSS-пиксели), comps [{k, n, g, rgb}], packet, draft, bg [0..1]}
      render(p) {
        const cv = g2.canvas;
        if (cv.width !== p.Wd || cv.height !== p.Hd) {
          cv.width = p.Wd;
          cv.height = p.Hd;
        }
        const n = Math.min(MAXC, p.comps.length);
        C2.fill(0);
        RGB.fill(0);
        let sum = 0;
        for (let j = 0; j < n; j++) {
          const c = p.comps[j];
          C2.set([c.k, c.n, c.g, 0], 4 * j);
          RGB.set(c.rgb, 3 * j);
          sum += c.g;
        }
        g2.bindFramebuffer(g2.FRAMEBUFFER, null);
        g2.viewport(0, 0, p.Wd, p.Hd);
        g2.useProgram(prog.p);
        g2.bindVertexArray(vao);
        g2.uniform4fv(prog.u.uC, C2);
        g2.uniform3fv(prog.u.uRgb, RGB);
        g2.uniform1i(prog.u.uN, n);
        g2.uniform1i(prog.u.uPacket, p.packet ? 1 : 0);
        g2.uniform1i(prog.u.uDraft, p.draft ? 1 : 0);
        g2.uniform1f(prog.u.uSum, sum || 1);
        g2.uniform1f(prog.u.uDpr, p.dpr);
        g2.uniform1f(prog.u.uOx, p.ox);
        g2.uniform1f(prog.u.uOy, p.oy);
        g2.uniform1f(prog.u.uS, p.s);
        g2.uniform1f(prog.u.uH, p.Hd);
        g2.uniform3fv(prog.u.uBg, p.bg);
        g2.drawArrays(g2.TRIANGLES, 0, 3);
        return cv;
      }
    };
  }

  // src/ui/modes/light.js
  var DEF4 = { sub: "ray", ph: 45, w: 10, a: 0, sp: 1 };
  function createLight(ctx2) {
    const L = instrument("light");
    let st = { ...DEF4 };
    const split = h("div", { class: "split" });
    const cc = h("canvas"), wc = h("canvas");
    split.append(h("div", null, cc), h("div", null, wc));
    L.stage.append(split);
    const redraw = rafThrottle(draw);
    let dragging = false;
    const over = /* @__PURE__ */ new Map();
    const subSeg = seg([["ray", "луч"], ["packet", "пакет"], ["doppler", "доплер"]], st.sub, (v) => {
      st.sub = v;
      changed();
    });
    const phSl = slider({ label: "Угол луча $\\varphi$ на окружности", min: 0.5, max: 89.5, step: 0.1, value: st.ph, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.ph = v;
      changed();
    } });
    const wSl = slider({
      label: "Ширина видимой полосы ±",
      min: 2,
      max: 30,
      step: 0.5,
      value: st.w,
      show: (v) => fmt(v, 1) + "°",
      onInput: (v) => {
        st.w = v;
        changed();
      },
      hint: "Видимый свет — дуга вокруг синего (45°, скорость 1). По умолчанию ±10°: красный v ≈ 0,70, фиолетовый v ≈ 1,43."
    });
    const aSl = slider({ label: "Наблюдатель: угол мировой линии", min: -120, max: 120, step: 0.5, value: st.a, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.a = v;
      changed();
    } });
    const spSl = slider({ label: "Пакет: ширина спектра", min: 0.2, max: 3, step: 0.05, value: st.sp, show: (v) => "×" + fmt(v, 2), onInput: (v) => {
      st.sp = v;
      changed();
    } });
    L.left.append(
      h("h2", null, "Свет без единой скорости"),
      h("p", { class: "lede" }, "Плоская волна этого мира задаётся точкой на окружности $\\kappa^{2} + \\nu^{2} = 1$: $\\kappa$ — пространственная частота, $\\nu$ — временна́я. Скорость пакета — тангенс угла точки: $v = \\kappa/\\nu$. Свет идёт вдоль своего волнового вектора, как тело вдоль мировой линии."),
      subSeg,
      phSl,
      wSl,
      aSl,
      spSl
    );
    function changed() {
      aSl.hidden = st.sub !== "doppler";
      spSl.hidden = st.sub !== "packet";
      subSeg.set(st.sub);
      redraw();
      passport();
      if (!dragging) ctx2.onState();
    }
    function fitCanvas2(c) {
      const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (c.width !== Math.round(W * dpr) || c.height !== Math.round(H * dpr)) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      const g2 = over.get(c) || c.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H, dpr };
    }
    const geo = () => {
      const r = cc.getBoundingClientRect();
      const full = st.sub === "doppler";
      const R = full ? Math.min(r.width * 0.36, r.height * 0.36) : Math.min(r.width * 0.66, r.height * 0.62);
      return full ? { cx: r.width * 0.5, cy: r.height * 0.5, R } : { cx: r.width * 0.16, cy: r.height * 0.5 + R * 0.5, R };
    };
    function drawCircle() {
      const { g: g2, W, H } = fitCanvas2(cc), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const { cx, cy, R } = geo(), b = band(st.w * DEG);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx - R * 1.15, cy);
      g2.lineTo(cx + R * 1.2, cy);
      g2.moveTo(cx, cy + R * 1.15);
      g2.lineTo(cx, cy - R * 1.2);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "italic 14px Spectral, serif";
      g2.fillText("κ — простр. частота", cx + R * 0.45, cy + 18);
      g2.fillText("ν — врем. частота", cx + 8, cy - R * 1.12 - 14);
      g2.lineWidth = 2;
      g2.strokeStyle = T.dim;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.arc(cx, cy, R, 0, 2 * Math.PI);
      g2.stroke();
      g2.setLineDash([]);
      for (let i = 0; i < 300; i++) {
        const p0 = i / 300 * Math.PI / 2, p1 = (i + 1) / 300 * Math.PI / 2;
        const mid = (p0 + p1) / 2;
        g2.strokeStyle = isVisible(mid, b) ? cssOfNm(nmOfPhi(mid, b)) : T.ortho;
        g2.lineWidth = isVisible(mid, b) ? 7 : 2.5;
        g2.beginPath();
        g2.arc(cx, cy, R, -Math.PI / 2 + p0, -Math.PI / 2 + p1);
        g2.stroke();
      }
      g2.fillStyle = T.dim;
      g2.font = "12.5px Spectral, serif";
      g2.fillText("инфракрасный предел: v = 0", cx + 6, cy - R - 8);
      g2.textAlign = "right";
      g2.fillText("фиолетовый предел: v = ∞", cx + R - 6, cy - 8);
      g2.textAlign = "left";
      const point = (phi2, col2, big) => {
        const x = cx + R * Math.sin(phi2), y = cy - R * Math.cos(phi2);
        g2.strokeStyle = col2;
        g2.lineWidth = big ? 2 : 1.4;
        g2.beginPath();
        g2.moveTo(cx, cy);
        g2.lineTo(x, y);
        g2.stroke();
        g2.beginPath();
        g2.arc(x, y, big ? 7 : 5, 0, 2 * Math.PI);
        g2.fillStyle = col2;
        g2.fill();
        return [x, y];
      };
      const phi = st.ph * DEG;
      const col = isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : T.ink;
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx, cy - R);
      g2.lineTo(cx + R * 2, cy - R);
      g2.stroke();
      const tv = Math.tan(phi);
      if (tv < 2) {
        g2.setLineDash([2, 3]);
        g2.strokeStyle = col;
        g2.beginPath();
        g2.moveTo(cx + R * Math.sin(phi), cy - R * Math.cos(phi));
        g2.lineTo(cx + R * tv, cy - R);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillStyle = col;
        g2.fillText("v = " + fmt(tv, 2), cx + R * tv + 4, cy - R - 4);
      }
      point(phi, col, true);
      if (st.sub === "doppler") {
        const d = dopplerRay(phi, st.a * DEG);
        const q = d.psi;
        const x = cx + R * Math.sin(q), y = cy - R * Math.cos(q);
        const c2 = d.kind === "normal" && isVisible(d.phi, b) ? cssOfNm(nmOfPhi(d.phi, b)) : d.kind === "reversed" ? T.warn : T.ink;
        g2.strokeStyle = c2;
        g2.lineWidth = 2;
        g2.setLineDash([5, 4]);
        g2.beginPath();
        g2.moveTo(cx, cy);
        g2.lineTo(x, y);
        g2.stroke();
        g2.setLineDash([]);
        g2.beginPath();
        g2.arc(x, y, 7, 0, 2 * Math.PI);
        g2.strokeStyle = c2;
        g2.lineWidth = 2.5;
        g2.stroke();
        g2.fillStyle = c2;
        g2.fillText("у наблюдателя", x + 10, y + 4);
        g2.strokeStyle = T.accent;
        g2.lineWidth = 1.2;
        g2.beginPath();
        g2.arc(cx, cy, R * 0.28, -Math.PI / 2 + phi, -Math.PI / 2 + q, q < phi);
        g2.stroke();
      }
    }
    let img = null, pgl = null, pglTried = false, pglError = "";
    function getPgl() {
      if (pgl && !gpuAllowed()) pgl = null;
      if (pglTried) return pgl;
      pglTried = true;
      if (!gpuAllowed()) return null;
      try {
        const g2 = getGL(document.createElement("canvas"));
        if (g2) pgl = createPacketGL(g2);
      } catch (e) {
        pgl = null;
        pglError = String(e.message || e).slice(0, 120);
      }
      return pgl;
    }
    function drawWave() {
      const { g: g2, W, H, dpr } = fitCanvas2(wc), T = themeColors();
      const b = band(st.w * DEG);
      const s = Math.min(W, H) / 9;
      const ox = st.sub === "doppler" ? W * 0.5 : W * 0.12, oy = st.sub === "doppler" ? H * 0.55 : H * 0.88;
      const lw = Math.max(1, Math.round(W / 2)), lh = Math.max(1, Math.round(H / 2));
      if (!img || img.width !== lw || img.height !== lh) img = new ImageData(lw, lh);
      const data = img.data;
      const bg = T.draft ? [251, 249, 242] : [7, 9, 20];
      const phi0 = st.ph * DEG;
      let comps;
      if (st.sub === "packet") {
        comps = [];
        const n = 61, half = 10 * DEG * st.sp;
        for (let j = 0; j < n; j++) {
          const ph2 = phi0 + (j / (n - 1) - 0.5) * 2 * half;
          if (ph2 <= 1e-3 || ph2 >= Math.PI / 2 - 1e-3) continue;
          const r = ray(ph2), gw = Math.exp(-0.5 * ((ph2 - phi0) / (half / 2.2)) ** 2);
          const rgb = isVisible(ph2, b) ? displayRgbOfNm(nmOfPhi(ph2, b)) : [0.55, 0.55, 0.55];
          comps.push({ k: 2 * Math.PI * r.kappa * 2.5, n: 2 * Math.PI * r.nu * 2.5, g: gw, rgb });
        }
      } else {
        let ph2 = phi0;
        if (st.sub === "doppler") {
          const d = dopplerRay(phi0, st.a * DEG);
          ph2 = d.psi;
        }
        const rgb0 = (() => {
          const p = Math.min(Math.abs(ph2), Math.PI - Math.abs(ph2));
          return isVisible(p, b) ? displayRgbOfNm(nmOfPhi(p, b)) : [0.6, 0.6, 0.6];
        })();
        comps = [{ k: 2 * Math.PI * Math.sin(ph2) * 1.2, n: 2 * Math.PI * Math.cos(ph2) * 1.2, g: 1, rgb: rgb0 }];
      }
      const sum = comps.reduce((a, c) => a + c.g, 0) || 1;
      const gp = over.has(wc) ? null : getPgl();
      let onGpu = false;
      if (gp) {
        try {
          const cv = gp.render({ Wd: Math.round(W * dpr), Hd: Math.round(H * dpr), dpr, ox, oy, s, comps, packet: st.sub === "packet", draft: T.draft, bg: bg.map((v) => v / 255) });
          if (cv.getContext("webgl2").isContextLost()) throw new Error("контекст WebGL2 потерян");
          g2.save();
          g2.setTransform(1, 0, 0, 1, 0, 0);
          g2.drawImage(cv, 0, 0, W * dpr, H * dpr);
          g2.restore();
          onGpu = true;
        } catch (e) {
          markGpuBroken(e);
          pgl = null;
          pglError = gpuBrokenReason();
        }
      }
      if (!onGpu) {
        for (let py = 0; py < lh; py++) {
          const t = (oy - (py + 0.5) * 2) / s;
          for (let px = 0; px < lw; px++) {
            const x = ((px + 0.5) * 2 - ox) / s;
            let r = 0, gg = 0, bb = 0;
            if (st.sub === "packet") {
              let rr = 0, ri = 0, gr = 0, gi = 0, br = 0, bi = 0, wr = 0;
              for (const c of comps) {
                const ph2 = c.k * x + c.n * t, co = Math.cos(ph2), si = Math.sin(ph2);
                rr += c.g * c.rgb[0] * co;
                ri += c.g * c.rgb[0] * si;
                gr += c.g * c.rgb[1] * co;
                gi += c.g * c.rgb[1] * si;
                br += c.g * c.rgb[2] * co;
                bi += c.g * c.rgb[2] * si;
                wr += c.g * co;
              }
              const crest = 0.6 + 0.4 * Math.sign(wr) * Math.min(1, Math.abs(wr) / sum * 3);
              const dimPast = t < 0 ? 0.35 : 1;
              r = Math.hypot(rr, ri) / sum * 1.3 * crest * dimPast;
              gg = Math.hypot(gr, gi) / sum * 1.3 * crest * dimPast;
              bb = Math.hypot(br, bi) / sum * 1.3 * crest * dimPast;
            } else {
              const c = comps[0], v = 0.5 + 0.5 * Math.cos(c.k * x + c.n * t);
              r = c.rgb[0] * v * 0.6;
              gg = c.rgb[1] * v * 0.6;
              bb = c.rgb[2] * v * 0.6;
            }
            const k = (py * lw + px) * 4;
            if (T.draft) {
              data[k] = 255 - toByte(Math.min(1, gg * 0.5 + bb * 0.5));
              data[k + 1] = 255 - toByte(Math.min(1, r * 0.5 + bb * 0.5));
              data[k + 2] = 255 - toByte(Math.min(1, r * 0.5 + gg * 0.5));
            } else {
              data[k] = Math.max(bg[0], toByte(Math.min(1, r)));
              data[k + 1] = Math.max(bg[1], toByte(Math.min(1, gg)));
              data[k + 2] = Math.max(bg[2], toByte(Math.min(1, bb)));
            }
            data[k + 3] = 255;
          }
        }
        g2.save();
        g2.setTransform(1, 0, 0, 1, 0, 0);
        const tmp = document.createElement("canvas");
        tmp.width = lw;
        tmp.height = lh;
        tmp.getContext("2d").putImageData(img, 0, 0);
        g2.imageSmoothingEnabled = true;
        g2.drawImage(tmp, 0, 0, W * dpr, H * dpr);
        g2.restore();
      }
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(0, oy);
      g2.lineTo(W, oy);
      g2.moveTo(ox, 0);
      g2.lineTo(ox, H);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "italic 14px Spectral, serif";
      g2.fillText(st.sub === "doppler" ? "t′ наблюдателя" : "t", ox + 6, 16);
      g2.fillText(st.sub === "doppler" ? "x′" : "x", W - 16, oy - 6);
      let ph = phi0;
      if (st.sub === "doppler") ph = dopplerRay(phi0, st.a * DEG).psi;
      g2.strokeStyle = T.accent;
      g2.lineWidth = 1.6;
      g2.setLineDash([7, 5]);
      g2.beginPath();
      g2.moveTo(ox, oy);
      g2.lineTo(ox + Math.sin(ph) * s * 20, oy - Math.cos(ph) * s * 20);
      g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = T.accent;
      g2.font = "13px Spectral, serif";
      g2.fillText("мировая линия пакета", ox + Math.sin(ph) * s * 3.2 + 8, oy - Math.cos(ph) * s * 3.2);
    }
    function draw() {
      drawCircle();
      drawWave();
    }
    cc.addEventListener("pointerdown", (e) => {
      dragging = true;
      cc.setPointerCapture(e.pointerId);
      moveTo(e);
    });
    cc.addEventListener("pointermove", (e) => {
      if (dragging) moveTo(e);
    });
    const up = () => {
      if (dragging) {
        dragging = false;
        ctx2.onState();
      }
    };
    cc.addEventListener("pointerup", up);
    cc.addEventListener("pointercancel", up);
    function moveTo(e) {
      const r = cc.getBoundingClientRect(), { cx, cy } = geo();
      const x = e.clientX - r.left - cx, y = cy - (e.clientY - r.top);
      let phi = Math.atan2(x, y) / DEG;
      phi = Math.max(0.5, Math.min(89.5, phi));
      st.ph = phi;
      phSl.set(phi);
      changed();
    }
    function passport() {
      const b = band(st.w * DEG), phi = st.ph * DEG, r = ray(phi);
      const vis = isVisible(phi, b);
      const kids = [
        h("h2", null, "Паспорт луча"),
        facts([
          ["угол $\\varphi$", deg(phi)],
          ["скорость пакета $v = \\operatorname{tg} \\varphi$", fmt(r.v, 3), "ortho"],
          ["длина волны $\\lambda = 1/\\kappa$", fmt(r.lambda, 3)],
          ["период $1/\\nu$", fmt(r.period, 3)],
          ["энергия (доля массы фотона)", fmt(r.E, 3)],
          ["цвет", vis ? h("span", { style: { color: cssOfNm(nmOfPhi(phi, b)) } }, "■ " + fmt(nmOfPhi(phi, b), 0) + " нм нашей шкалы") : phi < b.red ? "инфракрасный (медленнее красного)" : "ультрафиолет (быстрее фиолетового)"]
        ])
      ];
      if (st.sub === "doppler") {
        const d = dopplerRay(phi, st.a * DEG);
        kids.push(
          h("h3", null, "У наблюдателя"),
          facts([
            ["угол наблюдателя", deg(st.a * DEG)],
            ["угол луча", deg(d.psi)],
            ["скорость луча", h("span", null, fmt(d.v, 3), " ", d.dir < 0 ? "(навстречу)" : "(вдогонку)")],
            ["цвет", d.kind === "normal" && isVisible(d.phi, b) ? h("span", { style: { color: cssOfNm(nmOfPhi(d.phi, b)) } }, "■ " + fmt(nmOfPhi(d.phi, b), 0) + " нм") : d.kind === "normal" ? "вне видимой полосы" : "—"]
          ]),
          d.kind !== "normal" ? h("p", null, h("span", { class: "tag " + (d.kind === "infinite" ? "inf" : "rev") }, d.kind === "infinite" ? "для этого наблюдателя луч бесконечно быстр" : "луч идёт из будущего наблюдателя: испускание и поглощение поменялись ролями")) : null,
          h("p", { class: "explain" }, "Смена отсчёта поворачивает волновой вектор: точка едет по той же окружности. Поэтому доплер меняет у света сразу и цвет, и скорость. Догоняющий наблюдатель видит свет медленнее и краснее, встречный — быстрее и синее.")
        );
      }
      if (st.sub === "packet") kids.push(facts([["счёт", getPgl() ? "видеокарта (WebGL2), полное разрешение" : "процессор, половинное разрешение" + (pglError ? " (WebGL2: " + pglError + ")" : "")]]));
      if (st.sub === "packet") kids.push(h("p", { class: "explain" }, "Пакет из 61 плоской волны. Каждая доля спектра идёт со своей скоростью: красная медленнее, фиолетовая быстрее, и пакет расплывается веером. В евклидовом пространстве-времени расплывание пакета — то же, что дифракция пучка: пакет — это луч в плоскости (t, x), и чем уже его спектр, тем дольше он держится узким. Гребни внутри бегут назад, навстречу пакету: фазовая скорость противоположна групповой. Прошлое (t < 0) притемнено."));
      else kids.push(h("p", { class: "explain" }, "Гребни волны в плоскости (t, x) перпендикулярны мировой линии пакета: в евклидовой геометрии волновой вектор и направление распространения — одна прямая. Сами гребни смещаются назад, со скоростью $\\nu/\\kappa = 1/v$."));
      const tbl = h("table", { class: "compare" }, h("tr", null, h("th", null, "цвет"), h("th", null, "φ"), h("th", null, "v"), h("th", null, "λ")));
      for (const nm of [700, 620, 580, 530, 470, 420, 400]) {
        const p = b.red + (700 - nm) / 300 * (b.violet - b.red), rr = ray(p);
        tbl.append(h("tr", null, h("td", { style: { color: cssOfNm(nm) } }, "■ " + nm), h("td", null, deg(p)), h("td", null, fmt(rr.v, 3)), h("td", null, fmt(rr.lambda, 3))));
      }
      kids.push(h("h3", null, "Пределы окружности"), h(
        "table",
        { class: "compare" },
        h("tr", null, h("th", null, ""), h("th", null, "$\\varphi \\to  0^\\circ$"), h("th", null, "$\\varphi = 45^\\circ$"), h("th", null, "$\\varphi \\to  90^\\circ$")),
        h("tr", null, h("th", null, "скорость"), h("td", null, "0"), h("td", null, "1"), h("td", null, "∞")),
        h("tr", null, h("th", null, "длина волны"), h("td", null, "∞"), h("td", null, "√2"), h("td", null, "1 (наименьшая)")),
        h("tr", null, h("th", null, "временна́я частота"), h("td", null, "1 (наибольшая)"), h("td", null, "1/√2"), h("td", null, "0")),
        h("tr", null, h("th", null, "энергия"), h("td", null, "вся масса"), h("td", null, "0,707"), h("td", null, "0")),
        h("tr", null, h("th", null, "название"), h("td", null, "инфракрасный предел"), h("td", null, "синий"), h("td", null, "фиолетовый предел"))
      ));
      kids.push(
        h("h3", null, "Видимая полоса"),
        tbl,
        h("p", { class: "model" }, "Нанометры — условная привязка к нашей шкале цветов: у ортогонального мира свои единицы. Спектр излучения в других режимах — модель.")
      );
      L.right.replaceChildren(...kids);
    }
    return {
      id: "light",
      title: "Свет",
      hint: "Окружность дисперсии, пакет, доплер",
      el: L.el,
      activate() {
        changed();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF4, s);
        if (!["ray", "packet", "doppler"].includes(st.sub)) st.sub = "ray";
        phSl.set(st.ph);
        wSl.set(st.w);
        aSl.set(st.a);
        spSl.set(st.sp);
      },
      exportSvg: () => {
        const a = new SvgContext(cc.width, cc.height), b = new SvgContext(wc.width, wc.height);
        over.set(cc, a);
        over.set(wc, b);
        try {
          draw();
        } finally {
          over.clear();
        }
        draw();
        return joinSvg([a, b]);
      },
      exportCanvas: () => {
        const c = document.createElement("canvas");
        c.width = cc.width + wc.width;
        c.height = Math.max(cc.height, wc.height);
        const g2 = c.getContext("2d");
        g2.drawImage(cc, 0, 0);
        g2.drawImage(wc, cc.width, 0);
        return c;
      }
    };
  }

  // src/core/waves.js
  function fft1(re, im, inverse) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i];
        re[i] = re[j];
        re[j] = t;
        t = im[i];
        im[i] = im[j];
        im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (inverse ? 2 : -2) * Math.PI / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr;
          im[b] = im[a] - xi;
          re[a] += xr;
          im[a] += xi;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr;
          cr = ncr;
        }
      }
    }
    if (inverse) for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
  }
  function fft2(re, im, N, inverse, rowRe, rowIm) {
    const r = rowRe || new Float64Array(N), m = rowIm || new Float64Array(N);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        r[x] = re[y * N + x];
        m[x] = im[y * N + x];
      }
      fft1(r, m, inverse);
      for (let x = 0; x < N; x++) {
        re[y * N + x] = r[x];
        im[y * N + x] = m[x];
      }
    }
    for (let x = 0; x < N; x++) {
      for (let y = 0; y < N; y++) {
        r[y] = re[y * N + x];
        m[y] = im[y * N + x];
      }
      fft1(r, m, inverse);
      for (let y = 0; y < N; y++) {
        re[y * N + x] = r[y];
        im[y * N + x] = m[y];
      }
    }
  }
  function makePool(N, L, wm, world = "ortho") {
    const M2 = N * N;
    const pool = {
      N,
      L,
      wm,
      world,
      cutoff: true,
      t: 0,
      aRe: new Float64Array(M2),
      aIm: new Float64Array(M2),
      // гармоники поля
      bRe: new Float64Array(M2),
      bIm: new Float64Array(M2),
      // гармоники ∂A/∂t
      k: new Float64Array(M2),
      omega: new Float64Array(M2),
      grow: new Uint8Array(M2),
      phi: new Float64Array(M2),
      // угол на окружности дисперсии (для окраски): sin φ = k/ω_m
      rowRe: new Float64Array(N),
      rowIm: new Float64Array(N)
    };
    setWorld(pool, world, wm);
    return pool;
  }
  function kOfIndex(i, N, L) {
    const n = i < N / 2 ? i : i - N;
    return 2 * Math.PI * n / L;
  }
  function setWorld(pool, world, wm = pool.wm) {
    const { N, L } = pool;
    pool.world = world;
    pool.wm = wm;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      const kk = Math.hypot(kOfIndex(x, N, L), kOfIndex(y, N, L));
      pool.k[i] = kk;
      if (world === "ortho") {
        if (kk < wm) {
          pool.omega[i] = Math.sqrt(wm * wm - kk * kk);
          pool.grow[i] = 0;
          pool.phi[i] = Math.asin(kk / wm);
        } else {
          pool.omega[i] = Math.sqrt(kk * kk - wm * wm);
          pool.grow[i] = 1;
          pool.phi[i] = Math.PI / 2;
        }
      } else {
        pool.omega[i] = kk;
        pool.grow[i] = 0;
        pool.phi[i] = kk < wm ? Math.asin(kk / wm) : Math.PI / 2;
      }
    }
  }
  function clear(pool) {
    for (const a of [pool.aRe, pool.aIm, pool.bRe, pool.bIm]) a.fill(0);
    pool.t = 0;
  }
  function step(pool, dt) {
    const { aRe, aIm, bRe, bIm, omega, grow } = pool;
    const ortho = pool.world === "ortho";
    for (let i = 0; i < aRe.length; i++) {
      const w = omega[i];
      if (ortho && grow[i]) {
        if (pool.cutoff) {
          aRe[i] = aIm[i] = bRe[i] = bIm[i] = 0;
          continue;
        }
        const ch = Math.cosh(w * dt), sh = Math.sinh(w * dt);
        const ar2 = aRe[i], ai2 = aIm[i], br2 = bRe[i], bi2 = bIm[i];
        aRe[i] = ar2 * ch + br2 * sh / w;
        aIm[i] = ai2 * ch + bi2 * sh / w;
        bRe[i] = ar2 * w * sh + br2 * ch;
        bIm[i] = ai2 * w * sh + bi2 * ch;
        continue;
      }
      if (w < 1e-12) {
        aRe[i] += bRe[i] * dt;
        aIm[i] += bIm[i] * dt;
        continue;
      }
      const c = Math.cos(w * dt), s = Math.sin(w * dt);
      const ar = aRe[i], ai = aIm[i], br = bRe[i], bi = bIm[i];
      aRe[i] = ar * c + br * s / w;
      aIm[i] = ai * c + bi * s / w;
      bRe[i] = -ar * w * s + br * c;
      bIm[i] = -ai * w * s + bi * c;
    }
    pool.t += dt;
  }
  function energy(pool) {
    let e = 0;
    for (let i = 0; i < pool.aRe.length; i++) {
      if (pool.world === "ortho" && pool.grow[i]) continue;
      const w = pool.omega[i];
      e += pool.bRe[i] ** 2 + pool.bIm[i] ** 2 + w * w * (pool.aRe[i] ** 2 + pool.aIm[i] ** 2);
    }
    return e;
  }
  function growingNorm(pool) {
    let e = 0;
    for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) e += pool.aRe[i] ** 2 + pool.aIm[i] ** 2;
    return Math.sqrt(e);
  }
  function kick(pool, x0, y0, amp, weightOfPhi) {
    const { N, L } = pool;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (pool.world === "ortho" && pool.grow[i]) continue;
      const kx = kOfIndex(x, N, L), ky = kOfIndex(y, N, L);
      const w = weightOfPhi ? weightOfPhi(pool.phi[i], pool.k[i]) : 1;
      if (!w) continue;
      const ph = -(kx * x0 + ky * y0);
      pool.bRe[i] += amp * w * Math.cos(ph);
      pool.bIm[i] += amp * w * Math.sin(ph);
    }
  }
  function drive(pool, x0, y0, amp, w0, bandWidth, dt) {
    const { N, L } = pool;
    const f2 = amp * Math.cos(w0 * pool.t) * dt;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x;
      if (pool.world === "ortho" && pool.grow[i]) continue;
      const dw = (pool.omega[i] - w0) / bandWidth;
      if (dw * dw > 16) continue;
      const g2 = Math.exp(-0.5 * dw * dw);
      const kx = kOfIndex(x, N, L), ky = kOfIndex(y, N, L);
      const ph = -(kx * x0 + ky * y0);
      pool.bRe[i] += f2 * g2 * Math.cos(ph);
      pool.bIm[i] += f2 * g2 * Math.sin(ph);
    }
  }
  function seedNoise(pool, level = 1e-12, seed = 7) {
    let s = seed >>> 0;
    const R = () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return s / 4294967296 - 0.5;
    };
    for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) {
      pool.aRe[i] += level * R();
      pool.aIm[i] += level * R();
    }
  }
  function fieldChannels(pool, weights, out, scratchRe, scratchIm) {
    const { N } = pool;
    const M2 = N * N;
    for (let c = 0; c < weights.length; c++) {
      const w = weights[c];
      for (let i = 0; i < M2; i++) {
        const om = pool.omega[i], wi = w[i];
        if (!wi) {
          scratchRe[i] = 0;
          scratchIm[i] = 0;
          continue;
        }
        const q = om > 1e-9 ? 1 / om : 0;
        scratchRe[i] = (pool.aRe[i] + pool.bIm[i] * q) * wi;
        scratchIm[i] = (pool.aIm[i] - pool.bRe[i] * q) * wi;
      }
      fft2(scratchRe, scratchIm, N, true, pool.rowRe, pool.rowIm);
      const o = out[c];
      for (let i = 0; i < M2; i++) o[i] = Math.hypot(scratchRe[i], scratchIm[i]);
    }
    return out;
  }

  // src/render/wavegl.js
  var COMMON = `#version 300 es
precision highp float;
uniform float uN, uL, uWm, uOrtho;
const float PI = 3.14159265358979;
vec2 kvec(vec2 frag) {
  vec2 i = floor(frag);
  vec2 n = vec2(i.x < uN * 0.5 ? i.x : i.x - uN, i.y < uN * 0.5 ? i.y : i.y - uN);
  return 2.0 * PI * n / uL;
}
// ω, признак роста и угол φ на окружности дисперсии — как в setWorld()
void disp(float k, out float om, out float grow, out float phi) {
  if (uOrtho > 0.5) {
    if (k < uWm) { om = sqrt(uWm * uWm - k * k); grow = 0.0; phi = asin(k / uWm); }
    else { om = sqrt(k * k - uWm * uWm); grow = 1.0; phi = PI * 0.5; }
  } else { om = k; grow = 0.0; phi = k < uWm ? asin(k / uWm) : PI * 0.5; }
}
`;
  var STEP_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS; uniform float uDt; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  float k = length(kvec(gl_FragCoord.xy)), w, gr, ph; disp(k, w, gr, ph);
  if (uOrtho > 0.5 && gr > 0.5) { o = vec4(0.0); return; }          // отсечка
  if (w < 1e-12) { o = vec4(s.xy + s.zw * uDt, s.zw); return; }
  float c = cos(w * uDt), sn = sin(w * uDt);
  o = vec4(s.xy * c + s.zw * sn / w, -s.xy * w * sn + s.zw * c);
}`;
  var KICK_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS; uniform vec2 uX0; uniform float uAmp, uMid, uSig; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  vec2 kv = kvec(gl_FragCoord.xy); float k = length(kv), w, gr, ph; disp(k, w, gr, ph);
  o = s;
  if (uOrtho > 0.5 && gr > 0.5) return;
  float u = (ph - uMid) / uSig;
  if (k >= uWm * 0.995 || abs(u) > 4.5) return;
  float a = -dot(kv, uX0), wt = exp(-0.5 * u * u);
  o.zw += uAmp * wt * vec2(cos(a), sin(a));
}`;
  var DRIVE_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS; uniform vec2 uX0; uniform float uF, uW0, uBw; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  vec2 kv = kvec(gl_FragCoord.xy); float k = length(kv), w, gr, ph; disp(k, w, gr, ph);
  o = s;
  if (uOrtho > 0.5 && gr > 0.5) return;
  float dw = (w - uW0) / uBw;
  if (dw * dw > 16.0) return;
  float a = -dot(kv, uX0);
  o.zw += uF * exp(-0.5 * dw * dw) * vec2(cos(a), sin(a));
}`;
  var COMPOSE_FS = COMMON + `
in vec2 vUv; uniform sampler2D uS, uLut; uniform float uPart; out vec4 o;
void main() {
  vec4 s = texelFetch(uS, ivec2(gl_FragCoord.xy), 0);
  float k = length(kvec(gl_FragCoord.xy)), w, gr, ph; disp(k, w, gr, ph);
  float q = w > 1e-9 ? 1.0 / w : 0.0;
  vec2 c = vec2(s.x + s.w * q, s.y - s.z * q);
  vec4 wt = texelFetch(uLut, ivec2(int(min(1023.0, floor(ph / (PI * 0.5) * 1023.0))), 0), 0);
  o = uPart < 0.5 ? vec4(c * wt.r, c * wt.g) : vec4(c * wt.b, 0.0, 0.0);
}`;
  var FFT_FS = `#version 300 es
precision highp float;
uniform sampler2D uIn; uniform float uN, uSub; uniform int uAxis; out vec4 o;
vec2 cm(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float idx = float(uAxis == 0 ? p.x : p.y);
  float half_ = uSub * 0.5;
  float even = floor(idx / uSub) * half_ + mod(idx, half_);
  ivec2 pe = p, po = p;
  if (uAxis == 0) { pe.x = int(even); po.x = int(even + uN * 0.5); } else { pe.y = int(even); po.y = int(even + uN * 0.5); }
  vec4 e = texelFetch(uIn, pe, 0), d = texelFetch(uIn, po, 0);
  float ang = 2.0 * 3.14159265358979 * idx / uSub;
  vec2 tw = vec2(cos(ang), sin(ang));
  o = vec4(e.xy + cm(tw, d.xy), e.zw + cm(tw, d.zw));
}`;
  var MAG_FS = `#version 300 es
precision highp float;
uniform sampler2D uA, uB; uniform float uScale; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); vec4 a = texelFetch(uA, p, 0), b = texelFetch(uB, p, 0); o = vec4(length(a.xy), length(a.zw), length(b.xy), 1.0) * uScale; }`;
  var MAX_FS = `#version 300 es
precision highp float;
uniform sampler2D uIn; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy) * 2; vec4 a = texelFetch(uIn, p, 0), b = texelFetch(uIn, p + ivec2(1, 0), 0), c = texelFetch(uIn, p + ivec2(0, 1), 0), d = texelFetch(uIn, p + ivec2(1, 1), 0);
  vec4 m = max(max(a, b), max(c, d)); float v = max(m.r, max(m.g, m.b)); o = vec4(v, v, v, 1.0); }`;
  var GAIN_FS = `#version 300 es
precision highp float;
uniform sampler2D uOld, uMax; uniform float uReset; out vec4 o;
void main() { float g = texelFetch(uOld, ivec2(0), 0).r, m = texelFetch(uMax, ivec2(0), 0).r; o = vec4(uReset > 0.5 ? max(m, 1e-30) : max(g * 0.97, max(m, 1e-30)), 0.0, 0.0, 1.0); }`;
  var SHOW_FS = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uM, uG; uniform float uDraft; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); p.y = textureSize(uM, 0).y - 1 - p.y; // строки сверху вниз, как на процессоре
  vec3 m = texelFetch(uM, p, 0).rgb / texelFetch(uG, ivec2(0), 0).r;
  vec3 c = pow(min(vec3(1.0), m * 1.6), vec3(0.8));
  if (uDraft > 0.5) {
    float mx = max(c.r, max(c.g, c.b)), q = min(1.0, mx * 1.2);
    vec3 paper = vec3(251.0, 249.0, 242.0) / 255.0;
    o = vec4(mx <= 0.0 ? paper : paper * (1.0 - q) + 204.0 / 255.0 * c / mx * q, 1.0);
  } else o = vec4((vec3(7.0, 9.0, 20.0) + vec3(248.0, 246.0, 235.0) * c) / 255.0, 1.0);
}`;
  function createWaveGL(g2, N, L, wm, world) {
    const P2 = {
      step: program(g2, FULL_VS, STEP_FS),
      kick: program(g2, FULL_VS, KICK_FS),
      drive: program(g2, FULL_VS, DRIVE_FS),
      compose: program(g2, FULL_VS, COMPOSE_FS),
      fft: program(g2, FULL_VS, FFT_FS),
      mag: program(g2, FULL_VS, MAG_FS),
      max: program(g2, FULL_VS, MAX_FS),
      gain: program(g2, FULL_VS, GAIN_FS),
      show: program(g2, FULL_VS, SHOW_FS)
    };
    const vao = g2.createVertexArray();
    let S3 = [target(g2, N, N), target(g2, N, N)], cur = 0;
    const C2 = [target(g2, N, N), target(g2, N, N)], F = [target(g2, N, N), target(g2, N, N)], Mg = target(g2, N, N);
    const red = [];
    for (let s = N / 2; s >= 1; s /= 2) red.push(target(g2, s, s));
    const G = [target(g2, 1, 1), target(g2, 1, 1)];
    let gcur = 0, resetGain = true;
    let lut = texture(g2, 1024, 1, "RGBA32F", new Float32Array(4096));
    const self2 = { N, L, wm, world, t: 0 };
    const common = (pr) => {
      g2.uniform1f(pr.u.uN, N);
      g2.uniform1f(pr.u.uL, L);
      g2.uniform1f(pr.u.uWm, wm);
      g2.uniform1f(pr.u.uOrtho, self2.world === "ortho" ? 1 : 0);
    };
    const run2 = (prog, setup) => {
      g2.bindVertexArray(vao);
      const nx = 1 - cur;
      pass(g2, prog, S3[nx], (pr) => {
        bindTex(g2, pr, "uS", S3[cur], 0);
        if (pr.u.uN) common(pr);
        setup && setup(pr);
      });
      cur = nx;
    };
    self2.setLut = (fn) => {
      const d = new Float32Array(4096);
      for (let i = 0; i < 1024; i++) {
        const rgb = fn(i / 1023 * Math.PI / 2);
        d.set([rgb[0], rgb[1], rgb[2], 0], i * 4);
      }
      g2.deleteTexture(lut.t);
      lut = texture(g2, 1024, 1, "RGBA32F", d);
    };
    self2.clear = () => {
      for (const s of S3) {
        g2.bindFramebuffer(g2.FRAMEBUFFER, s.fb);
        g2.clearColor(0, 0, 0, 0);
        g2.clear(g2.COLOR_BUFFER_BIT);
      }
      self2.t = 0;
      resetGain = true;
    };
    self2.step = (dt) => {
      run2(P2.step, (pr) => g2.uniform1f(pr.u.uDt, dt));
      self2.t += dt;
    };
    self2.kick = (x0, y0, amp, mid, sig) => run2(P2.kick, (pr) => {
      g2.uniform2f(pr.u.uX0, x0, y0);
      g2.uniform1f(pr.u.uAmp, amp);
      g2.uniform1f(pr.u.uMid, mid);
      g2.uniform1f(pr.u.uSig, sig);
    });
    self2.drive = (x0, y0, amp, w0, bw, dt) => run2(P2.drive, (pr) => {
      g2.uniform2f(pr.u.uX0, x0, y0);
      g2.uniform1f(pr.u.uF, amp * Math.cos(w0 * self2.t) * dt);
      g2.uniform1f(pr.u.uW0, w0);
      g2.uniform1f(pr.u.uBw, bw);
    });
    function fft22(src, tmp) {
      let a = src, b = tmp;
      for (const axis of [0, 1]) for (let sub = 2; sub <= N; sub *= 2) {
        pass(g2, P2.fft, b, (pr) => {
          bindTex(g2, pr, "uIn", a, 0);
          g2.uniform1f(pr.u.uN, N);
          g2.uniform1f(pr.u.uSub, sub);
          g2.uniform1i(pr.u.uAxis, axis);
        });
        [a, b] = [b, a];
      }
      return a;
    }
    self2.render = (draft) => {
      g2.bindVertexArray(vao);
      for (let part = 0; part < 2; part++) pass(g2, P2.compose, C2[part], (pr) => {
        bindTex(g2, pr, "uS", S3[cur], 0);
        bindTex(g2, pr, "uLut", lut, 1);
        common(pr);
        g2.uniform1f(pr.u.uPart, part);
      });
      const A = fft22(C2[0], F[0]), B = fft22(C2[1], F[1]);
      pass(g2, P2.mag, Mg, (pr) => {
        bindTex(g2, pr, "uA", A, 0);
        bindTex(g2, pr, "uB", B, 1);
        g2.uniform1f(pr.u.uScale, 1 / (N * N));
      });
      let src = Mg;
      for (const r of red) {
        pass(g2, P2.max, r, (pr) => bindTex(g2, pr, "uIn", src, 0));
        src = r;
      }
      const ng = 1 - gcur;
      pass(g2, P2.gain, G[ng], (pr) => {
        bindTex(g2, pr, "uOld", G[gcur], 0);
        bindTex(g2, pr, "uMax", src, 1);
        g2.uniform1f(pr.u.uReset, resetGain ? 1 : 0);
      });
      gcur = ng;
      resetGain = false;
      const cv = g2.canvas;
      if (cv.width !== N || cv.height !== N) {
        cv.width = N;
        cv.height = N;
      }
      pass(g2, P2.show, null, (pr) => {
        bindTex(g2, pr, "uM", Mg, 0);
        bindTex(g2, pr, "uG", G[gcur], 1);
        g2.uniform1f(pr.u.uDraft, draft ? 1 : 0);
      });
      return cv;
    };
    self2.read = () => {
      const out = new Float32Array(N * N * 4);
      g2.bindFramebuffer(g2.FRAMEBUFFER, S3[cur].fb);
      g2.readPixels(0, 0, N, N, g2.RGBA, g2.FLOAT, out);
      g2.bindFramebuffer(g2.FRAMEBUFFER, null);
      return out;
    };
    self2.readMag = () => {
      const out = new Float32Array(N * N * 4);
      g2.bindFramebuffer(g2.FRAMEBUFFER, Mg.fb);
      g2.readPixels(0, 0, N, N, g2.RGBA, g2.FLOAT, out);
      g2.bindFramebuffer(g2.FRAMEBUFFER, null);
      return out;
    };
    self2.write = (data) => {
      g2.bindTexture(g2.TEXTURE_2D, S3[cur].t);
      g2.texSubImage2D(g2.TEXTURE_2D, 0, 0, 0, N, N, g2.RGBA, g2.FLOAT, data);
    };
    self2.stats = () => {
      const d = self2.read();
      let e = 0;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const kx = 2 * Math.PI * (x < N / 2 ? x : x - N) / L, ky = 2 * Math.PI * (y < N / 2 ? y : y - N) / L, k = Math.hypot(kx, ky);
        if (self2.world === "ortho" && k >= wm) continue;
        const w = self2.world === "ortho" ? Math.sqrt(wm * wm - k * k) : k, i = 4 * (y * N + x);
        e += d[i + 2] ** 2 + d[i + 3] ** 2 + w * w * (d[i] ** 2 + d[i + 1] ** 2);
      }
      return { energy: e, growing: 0 };
    };
    self2.dispose = () => {
      for (const p of Object.values(P2)) g2.deleteProgram(p.p);
    };
    return self2;
  }

  // src/ui/modes/wave.js
  var WM = 0.42 * Math.PI;
  var N_CPU = 256;
  var N_GPU = 512;
  var DEF5 = { wd: "ortho", src: "kick", w: 10, cut: true, sp: 1, col: "true", ph: 45, mv: 0.5 };
  function createWave(ctx2) {
    const L = instrument("wave");
    let st = { ...DEF5 };
    const canvas = canvasIn(L.stage);
    let N = N_CPU, LEN = N_CPU, gw = null, glc = null, gpuError = "";
    let pool = null, chans = null, wts = null, scrRe = null, scrIm = null, img = null, tmp = null;
    let running = false, raf = 0, gain = 1, lastE = 0, frame2 = 0, srcPos = { x: N / 2, y: N / 2 };
    const worldSeg = seg([["ortho", "ортогональный"], ["ours", "наш"]], st.wd, (v) => {
      st.wd = v;
      rebuild();
    });
    const srcSeg = seg([["kick", "импульс"], ["emit", "излучатель"], ["move", "бегущий излучатель"]], st.src, (v) => {
      st.src = v;
      restart();
    });
    const wSl = slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.w = v;
      weights();
      ctx2.onState();
    } });
    const phSl = slider({ label: "Цвет излучателя $\\varphi$", min: 20, max: 70, step: 0.5, value: st.ph, show: (v) => fmt(v, 1) + "° · v = " + fmt(Math.tan(v * DEG), 2), onInput: (v) => {
      st.ph = v;
      ctx2.onState();
    } });
    const mvSl = slider({ label: "Скорость излучателя", min: 0, max: 1.5, step: 0.05, value: st.mv, show: (v) => fmt(v, 2), onInput: (v) => {
      st.mv = v;
      ctx2.onState();
    } });
    const spSl = slider({ label: "Темп", min: 0.25, max: 3, step: 0.05, value: st.sp, show: (v) => "×" + fmt(v, 2), onInput: (v) => {
      st.sp = v;
      ctx2.onState();
    } });
    const colSeg = seg([["true", "видимое"], ["all", "весь диапазон (условно)"]], st.col, (v) => {
      st.col = v;
      weights();
      ctx2.onState();
    });
    const cutChk = check("отсечка высоких частот (k > ωₘ)", st.cut, (v) => {
      st.cut = v;
      if (!!gw !== wantGpu()) {
        rebuild();
        ctx2.onState();
        return;
      }
      if (pool) {
        pool.cutoff = v;
        if (!v) seedNoise(pool, 1e-13);
        else for (let i = 0; i < pool.aRe.length; i++) if (pool.grow[i]) pool.aRe[i] = pool.aIm[i] = pool.bRe[i] = pool.bIm[i] = 0;
      }
      ctx2.onState();
    });
    const playBtn = h("button", { class: "btn", onclick: () => running ? stop() : start() }, "❚❚ пауза");
    L.left.append(
      h("h2", null, "Бассейн"),
      h("p", { class: "lede" }, "Поле на плоскости, уравнение ортогонального мира. Каждая гармоника считается точно: поворот фазы с частотой $\\omega = \\sqrt{\\omega^{2}_{m} - k^{2}}$. Щелчок по бассейну — новый импульс в этом месте."),
      worldSeg,
      h("div", { class: "ctl" }, srcSeg),
      phSl,
      mvSl,
      wSl,
      spSl,
      h("h3", null, "Окраска"),
      colSeg,
      cutChk,
      h("div", { class: "row" }, playBtn, h("button", { class: "btn", onclick: () => restart() }, "↺ заново"))
    );
    L.note.textContent = "Цвет — длина волны: красное — длинные медленные волны, фиолетовое — короткие быстрые. В нашем мире все длины идут вместе, и кольцо белое.";
    let gwCache = null;
    function wantGpu() {
      return (st.cut || st.wd === "ours") && gpuAllowed();
    }
    function rebuild() {
      gw = null;
      if (wantGpu() && !gpuError) {
        try {
          if (!gwCache) {
            glc = document.createElement("canvas");
            const g2 = getGL(glc);
            if (g2) gwCache = createWaveGL(g2, N_GPU, N_GPU, WM, st.wd);
            else gpuError = "нет WebGL2 с плавающими текстурами";
          }
          if (gwCache) {
            gw = gwCache;
            gw.world = st.wd;
          }
        } catch (e) {
          gw = null;
          gpuError = String(e.message || e).slice(0, 120);
        }
      }
      N = gw ? N_GPU : N_CPU;
      LEN = N;
      img = null;
      pool = makePool(N, LEN, WM, st.wd);
      pool.cutoff = st.cut;
      chans = [0, 1, 2].map(() => new Float64Array(N * N));
      scrRe = new Float64Array(N * N);
      scrIm = new Float64Array(N * N);
      weights();
      restart();
    }
    function weights() {
      if (!pool) return;
      const b = band(st.w * DEG);
      const colorOf = (phi) => {
        if (st.col === "all") return phi >= Math.PI / 2 - 1e-9 ? [0, 0, 0] : displayRgbOfNm(700 - 300 * phi / (Math.PI / 2));
        return isVisible(phi, b) ? displayRgbOfNm(nmOfPhi(phi, b)) : phi < Math.PI / 2 - 1e-9 ? [0.12, 0.12, 0.12] : [0, 0, 0];
      };
      if (gw) {
        gw.setLut(colorOf);
        return;
      }
      wts = [0, 1, 2].map(() => new Float64Array(N * N));
      for (let i = 0; i < N * N; i++) {
        const rgb = colorOf(pool.phi[i]);
        for (let c = 0; c < 3; c++) wts[c][i] = rgb[c];
      }
    }
    function whiteKick(x, y) {
      const b = band(st.w * DEG);
      const mid = (b.red + b.violet) / 2, sig = (b.violet - b.red) * 0.35;
      if (gw) {
        gw.kick(x, y, 30, mid, sig);
        return;
      }
      kick(pool, x, y, 30, (phi, k) => {
        const u = (phi - mid) / sig;
        if (k >= WM * 0.995 || Math.abs(u) > 4.5) return 0;
        return Math.exp(-0.5 * u * u);
      });
    }
    function restart() {
      if (!pool) return;
      clear(pool);
      if (gw) gw.clear();
      gain = 1;
      frame2 = 0;
      srcPos = { x: st.src === "move" ? N * 0.2 : N / 2, y: N / 2 };
      if (st.src === "kick") whiteKick(N / 2, N / 2);
      if (!st.cut) seedNoise(pool, 1e-13);
      lastE = gw ? gw.stats().energy : energy(pool);
      phSl.hidden = st.src === "kick";
      mvSl.hidden = st.src !== "move";
      srcSeg.set(st.src);
      worldSeg.set(st.wd);
      cutChk.set(st.cut);
      colSeg.set(st.col);
      render2();
      passport();
      ctx2.onState();
    }
    const curT = () => gw ? gw.t : pool.t;
    function stepFrame() {
      const dt = 0.6 * st.sp;
      if (st.src !== "kick") {
        const sub = 3, dd = dt / sub;
        for (let k = 0; k < sub; k++) {
          if (st.src === "move") srcPos.x = N * 0.2 + st.mv * curT();
          if (srcPos.x > N * 0.95) srcPos.x = N * 0.95;
          const w0 = st.wd === "ortho" ? WM * Math.cos(st.ph * DEG) : WM * Math.sin(st.ph * DEG);
          if (gw) {
            gw.drive(srcPos.x, srcPos.y, 4, w0, WM * 0.025, dd);
            gw.step(dd);
          } else {
            drive(pool, srcPos.x, srcPos.y, 4, w0, WM * 0.025, dd);
            step(pool, dd);
          }
        }
      } else {
        if (gw) gw.step(dt);
        else step(pool, dt);
        const vv = Math.tan(band(st.w * DEG).violet) * (st.wd === "ortho" ? 1 : 0) || 1;
        if (curT() * vv > N * 0.46) {
          clear(pool);
          if (gw) gw.clear();
          if (!st.cut) seedNoise(pool, 1e-13);
          whiteKick(N / 2, N / 2);
          gain = 1;
        }
      }
      frame2++;
    }
    function render2() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = canvas.getContext("2d");
      const T = themeColors();
      if (gw) {
        const cv = gw.render(T.draft);
        g2.setTransform(1, 0, 0, 1, 0, 0);
        g2.fillStyle = T.bg;
        g2.fillRect(0, 0, canvas.width, canvas.height);
        const side2 = Math.min(canvas.width, canvas.height), ox2 = (canvas.width - side2) / 2, oy2 = (canvas.height - side2) / 2;
        g2.imageSmoothingEnabled = true;
        g2.drawImage(cv, ox2, oy2, side2, side2);
        canvas._map = { ox: ox2 / dpr, oy: oy2 / dpr, side: side2 / dpr };
        if (st.src !== "kick") {
          g2.strokeStyle = T.accent;
          g2.lineWidth = 2 * dpr;
          g2.beginPath();
          g2.arc(ox2 + srcPos.x / N * side2, oy2 + srcPos.y / N * side2, 5 * dpr, 0, 2 * Math.PI);
          g2.stroke();
        }
        return;
      }
      fieldChannels(pool, wts, chans, scrRe, scrIm);
      let mx = 1e-30;
      for (let c = 0; c < 3; c++) {
        const a = chans[c];
        for (let i = 0; i < a.length; i += 7) {
          const v = Math.abs(a[i]);
          if (v > mx) mx = v;
        }
      }
      gain = Math.max(gain * 0.97, mx);
      if (!img) {
        img = new ImageData(N, N);
        tmp = document.createElement("canvas");
        tmp.width = N;
        tmp.height = N;
      }
      const d = img.data, inv = 1 / gain;
      const draft = T.draft;
      for (let i = 0; i < N * N; i++) {
        let rr = Math.min(1, chans[0][i] * inv * 1.6), gg = Math.min(1, chans[1][i] * inv * 1.6), bb = Math.min(1, chans[2][i] * inv * 1.6);
        rr = Math.pow(rr, 0.8);
        gg = Math.pow(gg, 0.8);
        bb = Math.pow(bb, 0.8);
        const k = i * 4;
        if (draft) {
          const m = Math.max(rr, gg, bb), q = Math.min(1, m * 1.2);
          if (m <= 0) {
            d[k] = 251;
            d[k + 1] = 249;
            d[k + 2] = 242;
          } else {
            d[k] = 251 * (1 - q) + 204 * rr / m * q;
            d[k + 1] = 249 * (1 - q) + 204 * gg / m * q;
            d[k + 2] = 242 * (1 - q) + 204 * bb / m * q;
          }
        } else {
          d[k] = 7 + 248 * rr;
          d[k + 1] = 9 + 246 * gg;
          d[k + 2] = 20 + 235 * bb;
        }
        d[k + 3] = 255;
      }
      tmp.getContext("2d").putImageData(img, 0, 0);
      g2.setTransform(1, 0, 0, 1, 0, 0);
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, canvas.width, canvas.height);
      const side = Math.min(canvas.width, canvas.height);
      const ox = (canvas.width - side) / 2, oy = (canvas.height - side) / 2;
      g2.imageSmoothingEnabled = true;
      g2.drawImage(tmp, ox, oy, side, side);
      canvas._map = { ox: ox / dpr, oy: oy / dpr, side: side / dpr };
      if (st.src !== "kick") {
        g2.strokeStyle = T.accent;
        g2.lineWidth = 2 * dpr;
        g2.beginPath();
        g2.arc(ox + srcPos.x / N * side, oy + srcPos.y / N * side, 5 * dpr, 0, 2 * Math.PI);
        g2.stroke();
      }
    }
    function gpuFailed(e) {
      markGpuBroken(e);
      gwCache = null;
      gw = null;
      gpuError = gpuBrokenReason();
      rebuild();
    }
    function loop() {
      if (!running) return;
      if (gw && (!gpuAllowed() || glc.getContext("webgl2").isContextLost())) gpuFailed("контекст WebGL2 потерян");
      try {
        stepFrame();
        render2();
      } catch (e) {
        if (gw) gpuFailed(e);
        else throw e;
      }
      if (frame2 % 10 === 0) passport();
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      running = true;
      playBtn.textContent = "❚❚ пауза";
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ пуск";
    }
    canvas.addEventListener("pointerdown", (e) => {
      const m = canvas._map;
      if (!m) return;
      const r = canvas.getBoundingClientRect();
      const x = (e.clientX - r.left - m.ox) / m.side * N, y = (e.clientY - r.top - m.oy) / m.side * N;
      if (x < 0 || y < 0 || x > N || y > N) return;
      whiteKick(x, y);
      render2();
    });
    function passport() {
      if (!pool) return;
      const st2 = gw ? gw.stats() : null;
      const E = gw ? st2.energy : energy(pool), gr = gw ? 0 : growingNorm(pool);
      const b = band(st.w * DEG);
      const kids = [
        h("h2", null, "Паспорт"),
        facts([
          ["мир", st.wd === "ortho" ? "ортогональный" : "наш", st.wd === "ortho" ? "ortho" : "ours"],
          ["время", fmt(curT(), 1)],
          ["счёт", gw ? "видеокарта (WebGL2), " + N + "²" : "процессор, " + N + "²" + (gpuError ? " (WebGL2: " + gpuError + ")" : "")],
          ["энергия колебаний", fmt(E, 4)],
          st.wd === "ortho" ? ["растущие гармоники", fmt(gr, 3)] : null
        ].filter(Boolean))
      ];
      if (st.wd === "ortho") {
        kids.push(fx(String.raw`\ddot a = (k^2 - \omega_m^2)\,a`, String.raw`k < \omega_m:\ \ \omega = \sqrt{\omega_m^2 - k^2}\ \ \text{— свет}`, String.raw`k > \omega_m:\ \ \text{рост} \sim e^{\sqrt{k^2-\omega_m^2}\,t}`));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Скорость кольца данного цвета — $\\operatorname{tg} \\varphi$: красное ($v \\approx$ " + fmt(ray(b.red).v, 2) + ") отстаёт, фиолетовое ($v \\approx$ " + fmt(ray(b.violet).v, 2) + ") убегает. Импульс расслаивается в радугу, а не расходится одним фронтом."),
          h("p", null, st.cut ? "Отсечка включена: гармоники с $k > \\omega _{m}$ выброшены. Это не уловка, а следствие самой физики: уравнение эллиптическое, и задача «по начальным данным» корректна только для света." : "Отсечка снята. Гармоники с k > ωₘ не колеблются, а растут экспоненциально; их запускает шум округления порядка 10⁻¹³ — и через десяток единиц времени он затопляет бассейн. У Игана исправление этой беды входит в сюжет; здесь его заменяет отсечка.")
        ));
        if (st.src === "move") kids.push(h("p", { class: "explain" }, "Бегущий излучатель: впереди волны сжаты (короче, быстрее, синее), позади растянуты (длиннее, медленнее, краснее). Излучатель может обогнать собственный красный свет."));
      } else kids.push(h("p", { class: "explain" }, "Наш мир: $\\ddot a  = -k^{2}a$, все длины волн идут со скоростью 1, импульс расходится одним белым фронтом. Экспоненциальных гармоник нет."));
      L.right.replaceChildren(...kids);
      lastE = E;
    }
    return {
      id: "wave",
      title: "Волна",
      hint: "Бассейн и отсечка высоких частот",
      el: L.el,
      activate() {
        if (!pool) rebuild();
        else {
          render2();
          passport();
        }
        start();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden && pool) {
          render2();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF5, s);
        if (!["ortho", "ours"].includes(st.wd)) st.wd = "ortho";
        if (!["kick", "emit", "move"].includes(st.src)) st.src = "kick";
        wSl.set(st.w);
        phSl.set(st.ph);
        mvSl.set(st.mv);
        spSl.set(st.sp);
        pool = null;
      },
      exportCanvas: () => canvas
    };
  }

  // src/core/optics.js
  var EPS = 1e-12;
  function emissionEvents(X0, U, v, future = false) {
    const [t0, x0, y0, z0] = X0, [ut, ux, uy, uz] = U;
    const v2 = v * v;
    const A = ux * ux + uy * uy + uz * uz - v2 * ut * ut;
    const B = 2 * (x0 * ux + y0 * uy + z0 * uz - v2 * t0 * ut);
    const Cc = x0 * x0 + y0 * y0 + z0 * z0 - v2 * t0 * t0;
    const roots = [];
    if (Math.abs(A) < EPS * (1 + Math.abs(B) + Math.abs(Cc))) {
      if (Math.abs(B) > EPS) roots.push(-Cc / B);
    } else {
      const D = B * B - 4 * A * Cc;
      if (D >= 0) {
        const sq = Math.sqrt(D);
        const q = -0.5 * (B + (B >= 0 ? sq : -sq));
        const r1 = q / A, r22 = Math.abs(q) > EPS ? Cc / q : r1;
        roots.push(r1);
        if (D > 0 && Math.abs(r22 - r1) > 1e-12) roots.push(r22);
      }
    }
    const out = [];
    for (const s of roots.sort((a, b) => a - b)) {
      const t = t0 + ut * s;
      if (future ? t <= 1e-12 : t >= -1e-12) continue;
      const x = x0 + ux * s, y = y0 + uy * s, z = z0 + uz * s;
      const r = Math.hypot(x, y, z);
      if (r < 1e-12) continue;
      const den = x * ux + y * uy + z * uz + v * r * ut;
      const j = Math.abs(den) > 1e-12 ? Math.abs(v * r / den) : Infinity;
      out.push({ s, t, x, y, z, r, j, dir: [x / r, y / r, z / r] });
    }
    return out;
  }
  function transverseSpeedFromTrail(alpha, vRed, vViolet) {
    return alpha / (1 / vRed - 1 / vViolet);
  }

  // src/core/sky.js
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function randUnit(R) {
    const z = 2 * R() - 1, f2 = 2 * Math.PI * R(), r = Math.sqrt(1 - z * z);
    return [r * Math.cos(f2), r * Math.sin(f2), z];
  }
  function perp(n, R) {
    const a = randUnit(R);
    const d = a[0] * n[0] + a[1] * n[1] + a[2] * n[2];
    const p = [a[0] - d * n[0], a[1] - d * n[1], a[2] - d * n[2]];
    const l = Math.hypot(...p) || 1;
    return [p[0] / l, p[1] / l, p[2] / l];
  }
  function makeSky(p) {
    const R = rng(p.seed || 1);
    const sources = [];
    for (let i = 0; i < p.stars; i++) {
      const n = randUnit(R);
      const r = p.rMin + (p.rMax - p.rMin) * Math.pow(R(), 0.6);
      const vt = p.vSpread * Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 0.7;
      const m = perp(n, R);
      const vr = p.vSpread * 0.3 * (2 * R() - 1);
      const th = Math.atan(Math.hypot(vt, vr));
      const vx = vt * m[0] + vr * n[0], vy = vt * m[1] + vr * n[1], vz = vt * m[2] + vr * n[2];
      const sp = Math.hypot(vx, vy, vz) || 1;
      const U = [Math.cos(th), Math.sin(th) * vx / sp, Math.sin(th) * vy / sp, Math.sin(th) * vz / sp];
      const lum = 0.4 + 1.6 * Math.pow(R(), 3);
      sources.push({ kind: "star", id: i, X0: [0, n[0] * r, n[1] * r, n[2] * r], U, lum, vTrue: Math.tan(th), vt, r });
    }
    const dir0 = randUnit(R);
    for (let j = 0; j < (p.bodies || 0); j++) {
      const d = p.parallel ? dir0 : randUnit(R);
      const off = perp(d, R);
      const dist = 2 + 6 * R();
      const t0 = -(dist / 0.6) * (1.2 + 2.5 * R());
      const s0 = (R() - 0.5) * 4;
      const X0 = [t0, off[0] * dist + d[0] * s0, off[1] * dist + d[1] * s0, off[2] * dist + d[2] * s0];
      const th = p.exact ? HALF_PI : HALF_PI - 2e-3;
      const U = [Math.cos(th), Math.sin(th) * d[0], Math.sin(th) * d[1], Math.sin(th) * d[2]];
      sources.push({ kind: "body", id: 1e4 + j, X0, U, lum: 3, dist, t0, dir: d });
    }
    for (let k = 0; k < (p.reversed || 0); k++) {
      const n = randUnit(R);
      const r = p.rMin + (p.rMax - p.rMin) * Math.pow(R(), 0.6);
      const vt = p.vSpread * Math.sqrt(-2 * Math.log(1 - R() * 0.999)) * 0.7;
      const m = perp(n, R);
      const th = Math.atan(vt);
      const U = [-Math.cos(th), -Math.sin(th) * m[0], -Math.sin(th) * m[1], -Math.sin(th) * m[2]];
      const lum = 0.6 + 1.6 * Math.pow(R(), 3);
      sources.push({ kind: "rev", id: 2e4 + k, X0: [0, n[0] * r, n[1] * r, n[2] * r], U, lum, vTrue: Math.tan(th), vt, r, moveDir: m });
    }
    return sources;
  }
  function boostSources(sources, a, n = [0, 0, 1]) {
    if (!a) return sources;
    const rot = rotationTN(a, n);
    return sources.map((s) => ({ ...s, X0: rot(s.X0), U: rot(s.U) }));
  }
  function samples(halfWidth, n) {
    const b = band(halfWidth);
    const out = [];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const phi = b.red + u * (b.violet - b.red);
      const r = ray(phi);
      const nm = nmOfPhi(phi, b);
      out.push({ phi, v: r.v, nm, rgb: linearLightOfNm(nm), w: emissionWeight(phi) });
    }
    return { band: b, list: out };
  }
  function project(dir, proj2, W, H, fov) {
    const [x, y, z] = dir;
    if (proj2 === "persp") {
      if (z <= 1e-6) return null;
      const f2 = W / 2 / Math.tan(fov / 2);
      return [W / 2 + f2 * x / z, H / 2 - f2 * y / z];
    }
    const lon = Math.atan2(x, z), lat = Math.asin(Math.max(-1, Math.min(1, y)));
    return [W / 2 + lon / Math.PI * (W / 2), H / 2 - lat / HALF_PI * (H / 2)];
  }
  function traceSky(sources, smp, opts = {}) {
    const threads = [];
    for (const src of sources) {
      let branches = [[], []];
      for (let i = 0; i < smp.list.length; i++) {
        const s = smp.list[i];
        const ev = emissionEvents(src.X0, src.U, s.v, src.kind === "rev");
        const hits = ev.map((e) => ({ e, sm: s, i }));
        if (hits.length === 2) {
          branches[0].push(hits[0]);
          branches[1].push(hits[1]);
        } else if (hits.length === 1) {
          const h2 = hits[0];
          const near = (br) => br.length ? Math.abs(br[br.length - 1].e.s - h2.e.s) : Infinity;
          (near(branches[0]) <= near(branches[1]) ? branches[0] : branches[1]).push(h2);
        }
      }
      for (const br of branches) if (br.length) threads.push({ src, pts: br });
      if (opts.limit && threads.length > opts.limit) break;
    }
    return threads;
  }
  var J_MAX = 30;
  function rasterize(threads, W, H, proj2, fov, exposure = 1, buf = null, only = null) {
    const img = buf || new Float32Array(W * H * 3);
    img.fill(0);
    const splat = (x, y, r, g2, b) => {
      const xi = Math.floor(x), yi = Math.floor(y);
      const fx2 = x - xi, fy = y - yi;
      const put = (X, Y, w) => {
        if (X < 0 || Y < 0 || X >= W || Y >= H || w <= 0) return;
        const k = (Y * W + X) * 3;
        img[k] += r * w;
        img[k + 1] += g2 * w;
        img[k + 2] += b * w;
      };
      put(xi, yi, (1 - fx2) * (1 - fy));
      put(xi + 1, yi, fx2 * (1 - fy));
      put(xi, yi + 1, (1 - fx2) * fy);
      put(xi + 1, yi + 1, fx2 * fy);
    };
    for (const th of threads) {
      if (only && !only(th.src)) continue;
      let prev = null;
      for (const h2 of th.pts) {
        const P2 = project(h2.e.dir, proj2, W, H, fov);
        const amp = exposure * th.src.lum * h2.sm.w * Math.min(J_MAX, h2.e.j) / (h2.e.r * h2.e.r);
        const col = [h2.sm.rgb[0] * amp, h2.sm.rgb[1] * amp, h2.sm.rgb[2] * amp];
        if (!P2) {
          prev = null;
          continue;
        }
        if (prev && Math.abs(prev.P[0] - P2[0]) < W / 3 && Math.abs(prev.P[1] - P2[1]) < H / 3) {
          const dx = P2[0] - prev.P[0], dy = P2[1] - prev.P[1];
          const n = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
          for (let k = 0; k < n; k++) {
            const u = (k + 0.5) / n;
            splat(
              prev.P[0] + dx * u,
              prev.P[1] + dy * u,
              (prev.col[0] * (1 - u) + col[0] * u) / n,
              (prev.col[1] * (1 - u) + col[1] * u) / n,
              (prev.col[2] * (1 - u) + col[2] * u) / n
            );
          }
        } else splat(P2[0], P2[1], col[0], col[1], col[2]);
        prev = { P: P2, col };
      }
    }
    return img;
  }
  function tonemap(img, out, gain = 1, neg = null, bg = 0) {
    const n = img.length / 3;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) {
        let L = gain * img[i * 3 + c];
        if (neg) L += bg * Math.exp(-20 * gain * neg[i * 3 + c]);
        const u = 1 - Math.exp(-L);
        out[i * 4 + c] = u <= 31308e-7 ? 255 * 12.92 * u : 255 * (1.055 * Math.pow(u, 1 / 2.4) - 0.055);
      }
      out[i * 4 + 3] = 255;
    }
    return out;
  }
  function renderSky(p, cache2 = {}) {
    const key = [p.n, p.vs, p.hb, p.par, p.seed, p.rev || 0].join("|");
    if (cache2.key !== key) {
      cache2.sources = makeSky({ stars: p.n, rMin: 3, rMax: 60, vSpread: p.vs, bodies: p.hb, parallel: p.par, seed: p.seed, reversed: p.rev || 0 });
      cache2.key = key;
    }
    const smp = samples(p.halfWidth, p.fast ? 20 : 48);
    const boosted = boostSources(cache2.sources, p.a, [0, 0, 1]);
    const threads = traceSky(boosted, smp);
    const img = rasterize(threads, p.w, p.h, p.pj, p.fov, 40, null, (s) => s.kind !== "rev");
    const neg = p.rev ? rasterize(threads, p.w, p.h, p.pj, p.fov, 40, null, (s) => s.kind === "rev") : null;
    const xy = [], ids = [];
    const seen = /* @__PURE__ */ new Map();
    for (const th of threads) {
      seen.set(th.src.id, (seen.get(th.src.id) || 0) + 1);
      const n = th.pts.length;
      for (let i = 0; i < n; i++) {
        if (i % 5 && i !== n - 1) continue;
        const P2 = project(th.pts[i].e.dir, p.pj, p.w, p.h, p.fov);
        if (!P2) continue;
        xy.push(P2[0], P2[1]);
        ids.push(th.src.id);
      }
    }
    let doubles = 0;
    for (const c of seen.values()) if (c > 1) doubles++;
    return {
      img,
      neg,
      pickXY: new Float32Array(xy),
      pickId: new Int32Array(ids),
      stats: { sources: cache2.sources.length, threads: threads.length, doubles, reversed: threads.filter((t) => t.src.kind === "rev").length, vRed: smp.list[0].v, vViolet: smp.list[smp.list.length - 1].v }
    };
  }

  // src/render/skygl.js
  var MAXS = 96;
  var SEG_VS = `#version 300 es
precision highp float;
layout(location = 0) in vec3 aSeg;      // (номер отрезка, конец 0/1, корень 0/1)
layout(location = 1) in vec4 aX0;       // экземпляр: начальное событие
layout(location = 2) in vec4 aU;        // экземпляр: направление мировой линии
layout(location = 3) in vec2 aLumRev;   // светимость, обращённость
uniform mat4 uRot;
uniform float uV[${MAXS}];
uniform vec4 uSmp[${MAXS}];             // rgb линейного света и вес спектра
uniform int uN;
uniform float uW, uH, uFov, uExposure, uOnlyRev, uPoints;
uniform int uProj;
out vec3 vCol;
out float vOk;

// событие испускания для отсчёта i и корня r; ok = 0, если его нет
bool event(vec4 X0, vec4 U, float v, float root, float rev, out vec3 pos, out float r, out float j) {
  float v2 = v * v;
  float A = dot(U.yzw, U.yzw) - v2 * U.x * U.x;
  float B = 2.0 * (dot(X0.yzw, U.yzw) - v2 * X0.x * U.x);
  float C = dot(X0.yzw, X0.yzw) - v2 * X0.x * X0.x;
  float s;
  if (abs(A) < 1e-9 * (1.0 + abs(B) + abs(C))) {
    if (root > 0.5 || abs(B) < 1e-12) return false;
    s = -C / B;
  } else {
    float D = B * B - 4.0 * A * C;
    if (D < 0.0) return false;
    float sq = sqrt(D);
    float q = -0.5 * (B + (B >= 0.0 ? sq : -sq));
    float r1 = q / A, r2 = abs(q) > 1e-12 ? C / q : r1;
    float lo = min(r1, r2), hi = max(r1, r2);
    if (root > 0.5 && hi - lo < 1e-9) return false;
    s = root > 0.5 ? hi : lo;
  }
  float t = X0.x + U.x * s;
  if (rev > 0.5 ? t <= 1e-9 : t >= -1e-9) return false;
  pos = X0.yzw + U.yzw * s;
  r = length(pos);
  if (r < 1e-9) return false;
  float den = dot(pos, U.yzw) + v * r * U.x;
  j = abs(den) > 1e-12 ? abs(v * r / den) : 1e9;
  return true;
}
bool proj(vec3 d, out vec2 P) {
  if (uProj == 0) {
    if (d.z <= 1e-6) return false;
    float f = (uW * 0.5) / tan(uFov * 0.5);
    P = vec2(uW * 0.5 + f * d.x / d.z, uH * 0.5 - f * d.y / d.z);
    return true;
  }
  float lon = atan(d.x, d.z), lat = asin(clamp(d.y, -1.0, 1.0));
  P = vec2(uW * 0.5 + lon / 3.14159265 * (uW * 0.5), uH * 0.5 - lat / 1.5707963 * (uH * 0.5));
  return true;
}
bool sampleAt(int i, vec4 X0, vec4 U, float lum, float rev, out vec2 P, out vec3 col) {
  vec3 pos; float r, j;
  if (!event(X0, U, uV[i], aSeg.z, rev, pos, r, j)) return false;
  if (!proj(pos / r, P)) return false;
  float amp = uExposure * lum * uSmp[i].w * min(${J_MAX.toFixed(1)}, j) / (r * r);
  col = uSmp[i].rgb * amp;
  return true;
}
void main() {
  vOk = 0.0; vCol = vec3(0.0);
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = 1.0;
  if (abs(aLumRev.y - uOnlyRev) > 0.5) return;
  int i = int(aSeg.x);
  if (i + 1 >= uN) return;
  vec4 X0 = uRot * aX0, U = uRot * aU;
  vec2 P0, P1; vec3 c0, c1;
  if (!sampleAt(i, X0, U, aLumRev.x, aLumRev.y, P0, c0)) return;
  if (!sampleAt(i + 1, X0, U, aLumRev.x, aLumRev.y, P1, c1)) return;
  vec2 d = P1 - P0;
  if (abs(d.x) > uW / 3.0 || abs(d.y) > uH / 3.0) return;
  float len = length(d);
  float pix = max(abs(d.x), abs(d.y)); // столько пикселей закрашивает линия: свет делится на них
  vec2 P;
  if (uPoints > 0.5) {
    // короткий отрезок — точкой в середине с полным светом отрезка
    if (len >= 1.5 || aSeg.y > 0.5) return;
    P = 0.5 * (P0 + P1); vCol = 0.5 * (c0 + c1);
  } else {
    if (len < 1.5) return;
    P = aSeg.y > 0.5 ? P1 : P0; vCol = (aSeg.y > 0.5 ? c1 : c0) / max(pix, 1.0);
  }
  vOk = 1.0;
  gl_Position = vec4(P.x / uW * 2.0 - 1.0, 1.0 - P.y / uH * 2.0, 0.0, 1.0);
}`;
  var SEG_FS = `#version 300 es
precision highp float;
in vec3 vCol; in float vOk;
out vec4 o;
void main() { if (vOk < 0.999) discard; o = vec4(vCol, 1.0); }`;
  var TONE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uImg, uNeg;
uniform float uGain, uBg, uHasNeg, uDraft;
out vec4 o;
float srgb(float u) { return u <= 0.0031308 ? 12.92 * u : 1.055 * pow(u, 1.0 / 2.4) - 0.055; }
void main() {
  vec2 uv = vUv;
  vec3 L = uGain * texture(uImg, uv).rgb;
  if (uHasNeg > 0.5) L += uBg * exp(-20.0 * uGain * texture(uNeg, uv).rgb);
  vec3 u = 1.0 - exp(-L);
  vec3 c = vec3(srgb(u.r), srgb(u.g), srgb(u.b));
  if (uDraft > 0.5) {
    float m = max(c.r, max(c.g, c.b));
    vec3 paper = vec3(251.0, 249.0, 242.0) / 255.0;
    c = m <= 0.0 ? paper : mix(paper, c / m * 0.8, min(1.0, m * 1.3));
  }
  o = vec4(c, 1.0);
}`;
  function createSkyGL(g2) {
    const seg2 = program(g2, SEG_VS, SEG_FS), tone = program(g2, FULL_VS, TONE_FS);
    const vao = g2.createVertexArray(), geo = g2.createBuffer(), inst = g2.createBuffer();
    let nSeg = 0, nInst = 0, acc = null, neg = null, accW = 0, accH = 0, srcKey = null;
    function geometry(n) {
      const a = [];
      for (let r = 0; r < 2; r++) for (let i = 0; i < n - 1; i++) {
        a.push(i, 0, r, i, 1, r);
      }
      g2.bindVertexArray(vao);
      g2.bindBuffer(g2.ARRAY_BUFFER, geo);
      g2.bufferData(g2.ARRAY_BUFFER, new Float32Array(a), g2.STATIC_DRAW);
      g2.enableVertexAttribArray(0);
      g2.vertexAttribPointer(0, 3, g2.FLOAT, false, 12, 0);
      g2.vertexAttribDivisor(0, 0);
      nSeg = n;
    }
    function setSources(sources, key) {
      if (key === srcKey) return;
      srcKey = key;
      const d = new Float32Array(sources.length * 10);
      sources.forEach((s, k) => {
        d.set(s.X0, k * 10);
        d.set(s.U, k * 10 + 4);
        d[k * 10 + 8] = s.lum;
        d[k * 10 + 9] = s.kind === "rev" ? 1 : 0;
      });
      g2.bindVertexArray(vao);
      g2.bindBuffer(g2.ARRAY_BUFFER, inst);
      g2.bufferData(g2.ARRAY_BUFFER, d, g2.STATIC_DRAW);
      g2.enableVertexAttribArray(1);
      g2.vertexAttribPointer(1, 4, g2.FLOAT, false, 40, 0);
      g2.vertexAttribDivisor(1, 1);
      g2.enableVertexAttribArray(2);
      g2.vertexAttribPointer(2, 4, g2.FLOAT, false, 40, 16);
      g2.vertexAttribDivisor(2, 1);
      g2.enableVertexAttribArray(3);
      g2.vertexAttribPointer(3, 2, g2.FLOAT, false, 40, 32);
      g2.vertexAttribDivisor(3, 1);
      nInst = sources.length;
    }
    function render2(p) {
      const n = Math.min(MAXS, p.smp.list.length);
      if (n !== nSeg) geometry(n);
      if (!acc || accW !== p.W || accH !== p.H) {
        acc = target(g2, p.W, p.H, "RGBA16F");
        neg = target(g2, p.W, p.H, "RGBA16F");
        accW = p.W;
        accH = p.H;
      }
      const rot = rotationTN(p.a, [0, 0, 1]), M2 = new Float32Array(16);
      for (let c = 0; c < 4; c++) {
        const e = [0, 0, 0, 0];
        e[c] = 1;
        const v = rot(e);
        for (let r = 0; r < 4; r++) M2[c * 4 + r] = v[r];
      }
      const V = new Float32Array(MAXS), S3 = new Float32Array(MAXS * 4);
      p.smp.list.slice(0, n).forEach((s, i) => {
        V[i] = s.v;
        S3.set([s.rgb[0], s.rgb[1], s.rgb[2], s.w], i * 4);
      });
      g2.useProgram(seg2.p);
      g2.uniformMatrix4fv(seg2.u.uRot, false, M2);
      g2.uniform1fv(seg2.u.uV, V);
      g2.uniform4fv(seg2.u.uSmp, S3);
      g2.uniform1i(seg2.u.uN, n);
      g2.uniform1f(seg2.u.uW, p.W);
      g2.uniform1f(seg2.u.uH, p.H);
      g2.uniform1f(seg2.u.uFov, p.fov);
      g2.uniform1f(seg2.u.uExposure, p.exposure);
      g2.uniform1i(seg2.u.uProj, p.proj === "persp" ? 0 : 1);
      g2.bindVertexArray(vao);
      g2.enable(g2.BLEND);
      g2.blendFunc(g2.ONE, g2.ONE);
      for (const [tg, rev] of [[acc, 0], [neg, 1]]) {
        g2.bindFramebuffer(g2.FRAMEBUFFER, tg.fb);
        g2.viewport(0, 0, p.W, p.H);
        g2.clearColor(0, 0, 0, 0);
        g2.clear(g2.COLOR_BUFFER_BIT);
        if (rev && !p.rev) continue;
        g2.uniform1f(seg2.u.uOnlyRev, rev);
        g2.uniform1f(seg2.u.uPoints, 0);
        g2.drawArraysInstanced(g2.LINES, 0, 4 * (n - 1), nInst);
        g2.uniform1f(seg2.u.uPoints, 1);
        g2.drawArraysInstanced(g2.POINTS, 0, 4 * (n - 1), nInst);
      }
      g2.disable(g2.BLEND);
      g2.bindVertexArray(null);
      const cv = g2.canvas;
      if (cv.width !== p.W || cv.height !== p.H) {
        cv.width = p.W;
        cv.height = p.H;
      }
      pass(g2, tone, null, (pr) => {
        bindTex(g2, pr, "uImg", acc, 0);
        bindTex(g2, pr, "uNeg", neg, 1);
        g2.uniform1f(pr.u.uGain, p.gain);
        g2.uniform1f(pr.u.uBg, p.bg);
        g2.uniform1f(pr.u.uHasNeg, p.rev ? 1 : 0);
        g2.uniform1f(pr.u.uDraft, p.draft ? 1 : 0);
      });
      return g2.canvas;
    }
    function readLinear() {
      const out = new Float32Array(accW * accH * 4);
      g2.bindFramebuffer(g2.FRAMEBUFFER, acc.fb);
      g2.readPixels(0, 0, accW, accH, g2.RGBA, g2.FLOAT, out);
      g2.bindFramebuffer(g2.FRAMEBUFFER, null);
      return { w: accW, h: accH, data: out };
    }
    return { setSources, render: render2, readLinear };
  }

  // src/ui/modes/sky.js
  var DEF6 = { n: 1500, vs: 0.15, hb: 0, rv: 0, bg: 0.45, par: true, a: 0, w: 10, ex: 0, pj: "eq", fov: 100, seed: 7, pr: "calm" };
  var RIDDLE_DT = 20;
  function createSky(ctx2) {
    const L = instrument("sky");
    let st = { ...DEF6 };
    const canvas = canvasIn(L.stage);
    let frame2 = null, view = null, picked = null, img = null, fast = false, fineTimer = 0;
    let localCache = {}, localSources = null, localKey = "";
    let riddle = null;
    let gpu = null, gpuTried = false, gpuError = "";
    function getGpu() {
      if (gpu && !gpuAllowed()) {
        gpu = null;
        gpuError = gpuBrokenReason();
      }
      if (gpuTried) return gpu;
      gpuTried = true;
      if (!gpuAllowed() || st.gpu === false) return null;
      try {
        const c = document.createElement("canvas");
        const g2 = getGL(c);
        if (g2) gpu = createSkyGL(g2);
      } catch (e) {
        gpu = null;
        gpuError = String(e.message || e).slice(0, 120);
      }
      return gpu;
    }
    let worker = null, workerFailed = false, seq = 0, busy = false, pending = null;
    function getWorker() {
      if (worker || workerFailed) return worker;
      try {
        const src = true ? '(()=>{function E(t,n,o,s=!1){let[r,e,i,f]=t,[h,u,M,c]=n,a=o*o,x=u*u+M*M+c*c-a*h*h,p=2*(e*u+i*M+f*c-a*r*h),l=e*e+i*i+f*f-a*r*r,y=[];if(Math.abs(x)<1e-12*(1+Math.abs(p)+Math.abs(l)))Math.abs(p)>1e-12&&y.push(-l/p);else{let m=p*p-4*x*l;if(m>=0){let b=Math.sqrt(m),d=-.5*(p+(p>=0?b:-b)),v=d/x,P=Math.abs(d)>1e-12?l/d:v;y.push(v),m>0&&Math.abs(P-v)>1e-12&&y.push(P)}}let g=[];for(let m of y.sort((b,d)=>b-d)){let b=r+h*m;if(s?b<=1e-12:b>=-1e-12)continue;let d=e+u*m,v=i+M*m,P=f+c*m,I=Math.hypot(d,v,P);if(I<1e-12)continue;let O=d*u+v*M+P*c+o*I*h,U=Math.abs(O)>1e-12?Math.abs(o*I/O):1/0;g.push({s:m,t:b,x:d,y:v,z:P,r:I,j:U,dir:[d/I,v/I,P/I]})}return g}var q=Math.PI/2;function N(t,n){let o=Math.cos(t),s=Math.sin(t);return r=>{let e=r[1]*n[0]+r[2]*n[1]+r[3]*n[2],i=o*r[0]+s*e,h=-s*r[0]+o*e-e;return[i,r[1]+h*n[0],r[2]+h*n[1],r[3]+h*n[2]]}}var w=Math.PI/180,A=Math.PI/4,R=10*w;function L(t=R){let n=Math.max(.5*w,Math.min(44*w,t));return{red:A-n,violet:A+n,w:n}}function T(t){let n=Math.sin(t),o=Math.cos(t);return{phi:t,kappa:n,nu:o,v:o<1e-12?1/0:n/o,lambda:n<1e-12?1/0:1/n,period:o<1e-12?1/0:1/o,E:o,p:n}}function V(t,n){return(t-n.red)/(n.violet-n.red)}function j(t,n){return 700-300*V(t,n)}function z(t){if(t<=0||t>=q)return 0;let n=Math.sin(2*t);return n*n}var k=(t,n,o,s)=>{let r=(t-n)/(t<n?o:s);return Math.exp(-.5*r*r)};function X(t){let n=1.056*k(t,599.8,37.9,31)+.362*k(t,442,16,26.7)-.065*k(t,501.1,20.4,26.2),o=.821*k(t,568.8,46.9,40.5)+.286*k(t,530.9,16.3,31.1),s=1.217*k(t,437,11.8,36)+.681*k(t,459,26,13.8);return[n,o,s]}function C([t,n,o]){return[3.2406*t-1.5372*n-.4986*o,-.9689*t+1.8758*n+.0415*o,.0557*t-.204*n+1.057*o]}function D(t){let[n,o,s]=C(X(t)),r=Math.min(n,o,s);return r<0&&(n-=r,o-=r,s-=r),[n,o,s]}function H(t){let n=t>>>0;return()=>{n|=0,n=n+1831565813|0;let o=Math.imul(n^n>>>15,1|n);return o=o+Math.imul(o^o>>>7,61|o)^o,((o^o>>>14)>>>0)/4294967296}}function S(t){let n=2*t()-1,o=2*Math.PI*t(),s=Math.sqrt(1-n*n);return[s*Math.cos(o),s*Math.sin(o),n]}function F(t,n){let o=S(n),s=o[0]*t[0]+o[1]*t[1]+o[2]*t[2],r=[o[0]-s*t[0],o[1]-s*t[1],o[2]-s*t[2]],e=Math.hypot(...r)||1;return[r[0]/e,r[1]/e,r[2]/e]}function G(t){let n=H(t.seed||1),o=[];for(let r=0;r<t.stars;r++){let e=S(n),i=t.rMin+(t.rMax-t.rMin)*Math.pow(n(),.6),f=t.vSpread*Math.sqrt(-2*Math.log(1-n()*.999))*.7,h=F(e,n),u=t.vSpread*.3*(2*n()-1),M=Math.atan(Math.hypot(f,u)),c=f*h[0]+u*e[0],a=f*h[1]+u*e[1],x=f*h[2]+u*e[2],p=Math.hypot(c,a,x)||1,l=[Math.cos(M),Math.sin(M)*c/p,Math.sin(M)*a/p,Math.sin(M)*x/p],y=.4+1.6*Math.pow(n(),3);o.push({kind:"star",id:r,X0:[0,e[0]*i,e[1]*i,e[2]*i],U:l,lum:y,vTrue:Math.tan(M),vt:f,r:i})}let s=S(n);for(let r=0;r<(t.bodies||0);r++){let e=t.parallel?s:S(n),i=F(e,n),f=2+6*n(),h=-(f/.6)*(1.2+2.5*n()),u=(n()-.5)*4,M=[h,i[0]*f+e[0]*u,i[1]*f+e[1]*u,i[2]*f+e[2]*u],c=t.exact?q:q-.002,a=[Math.cos(c),Math.sin(c)*e[0],Math.sin(c)*e[1],Math.sin(c)*e[2]];o.push({kind:"body",id:1e4+r,X0:M,U:a,lum:3,dist:f,t0:h,dir:e})}for(let r=0;r<(t.reversed||0);r++){let e=S(n),i=t.rMin+(t.rMax-t.rMin)*Math.pow(n(),.6),f=t.vSpread*Math.sqrt(-2*Math.log(1-n()*.999))*.7,h=F(e,n),u=Math.atan(f),M=[-Math.cos(u),-Math.sin(u)*h[0],-Math.sin(u)*h[1],-Math.sin(u)*h[2]],c=.6+1.6*Math.pow(n(),3);o.push({kind:"rev",id:2e4+r,X0:[0,e[0]*i,e[1]*i,e[2]*i],U:M,lum:c,vTrue:Math.tan(u),vt:f,r:i,moveDir:h})}return o}function J(t,n,o=[0,0,1]){if(!n)return t;let s=N(n,o);return t.map(r=>({...r,X0:s(r.X0),U:s(r.U)}))}function K(t,n){let o=L(t),s=[];for(let r=0;r<n;r++){let e=(r+.5)/n,i=o.red+e*(o.violet-o.red),f=T(i),h=j(i,o);s.push({phi:i,v:f.v,nm:h,rgb:D(h),w:z(i)})}return{band:o,list:s}}function $(t,n,o,s,r){let[e,i,f]=t;if(n==="persp"){if(f<=1e-6)return null;let M=o/2/Math.tan(r/2);return[o/2+M*e/f,s/2-M*i/f]}let h=Math.atan2(e,f),u=Math.asin(Math.max(-1,Math.min(1,i)));return[o/2+h/Math.PI*(o/2),s/2-u/q*(s/2)]}function Q(t,n,o={}){let s=[];for(let r of t){let e=[[],[]];for(let i=0;i<n.list.length;i++){let f=n.list[i],u=E(r.X0,r.U,f.v,r.kind==="rev").map(M=>({e:M,sm:f,i}));if(u.length===2)e[0].push(u[0]),e[1].push(u[1]);else if(u.length===1){let M=u[0],c=a=>a.length?Math.abs(a[a.length-1].e.s-M.e.s):1/0;(c(e[0])<=c(e[1])?e[0]:e[1]).push(M)}}for(let i of e)i.length&&s.push({src:r,pts:i});if(o.limit&&s.length>o.limit)break}return s}var Y=30;function _(t,n,o,s,r,e=1,i=null,f=null){let h=i||new Float32Array(n*o*3);h.fill(0);let u=(M,c,a,x,p)=>{let l=Math.floor(M),y=Math.floor(c),g=M-l,m=c-y,b=(d,v,P)=>{if(d<0||v<0||d>=n||v>=o||P<=0)return;let I=(v*n+d)*3;h[I]+=a*P,h[I+1]+=x*P,h[I+2]+=p*P};b(l,y,(1-g)*(1-m)),b(l+1,y,g*(1-m)),b(l,y+1,(1-g)*m),b(l+1,y+1,g*m)};for(let M of t){if(f&&!f(M.src))continue;let c=null;for(let a of M.pts){let x=$(a.e.dir,s,n,o,r),p=e*M.src.lum*a.sm.w*Math.min(Y,a.e.j)/(a.e.r*a.e.r),l=[a.sm.rgb[0]*p,a.sm.rgb[1]*p,a.sm.rgb[2]*p];if(!x){c=null;continue}if(c&&Math.abs(c.P[0]-x[0])<n/3&&Math.abs(c.P[1]-x[1])<o/3){let y=x[0]-c.P[0],g=x[1]-c.P[1],m=Math.max(1,Math.ceil(Math.hypot(y,g)));for(let b=0;b<m;b++){let d=(b+.5)/m;u(c.P[0]+y*d,c.P[1]+g*d,(c.col[0]*(1-d)+l[0]*d)/m,(c.col[1]*(1-d)+l[1]*d)/m,(c.col[2]*(1-d)+l[2]*d)/m)}}else u(x[0],x[1],l[0],l[1],l[2]);c={P:x,col:l}}}return h}function B(t,n={}){let o=[t.n,t.vs,t.hb,t.par,t.seed,t.rev||0].join("|");n.key!==o&&(n.sources=G({stars:t.n,rMin:3,rMax:60,vSpread:t.vs,bodies:t.hb,parallel:t.par,seed:t.seed,reversed:t.rev||0}),n.key=o);let s=K(t.halfWidth,t.fast?20:48),r=J(n.sources,t.a,[0,0,1]),e=Q(r,s),i=_(e,t.w,t.h,t.pj,t.fov,40,null,a=>a.kind!=="rev"),f=t.rev?_(e,t.w,t.h,t.pj,t.fov,40,null,a=>a.kind==="rev"):null,h=[],u=[],M=new Map;for(let a of e){M.set(a.src.id,(M.get(a.src.id)||0)+1);let x=a.pts.length;for(let p=0;p<x;p++){if(p%5&&p!==x-1)continue;let l=$(a.pts[p].e.dir,t.pj,t.w,t.h,t.fov);l&&(h.push(l[0],l[1]),u.push(a.src.id))}}let c=0;for(let a of M.values())a>1&&c++;return{img:i,neg:f,pickXY:new Float32Array(h),pickId:new Int32Array(u),stats:{sources:n.sources.length,threads:e.length,doubles:c,reversed:e.filter(a=>a.src.kind==="rev").length,vRed:s.list[0].v,vViolet:s.list[s.list.length-1].v}}}var Z={};self.onmessage=t=>{let{seq:n,p:o}=t.data,s=B(o,Z);self.postMessage({seq:n,...s},[s.img.buffer,s.pickXY.buffer,s.pickId.buffer].concat(s.neg?[s.neg.buffer]:[]))};})();\n' : "";
        if (!src || typeof Worker === "undefined") {
          workerFailed = true;
          return null;
        }
        worker = new Worker(URL.createObjectURL(new Blob([src], { type: "text/javascript" })));
        worker.onmessage = (e) => {
          busy = false;
          if (e.data.seq >= seq - 0) accept(e.data);
          if (pending) {
            const p = pending;
            pending = null;
            send(p);
          }
        };
        worker.onerror = () => {
          workerFailed = true;
          worker = null;
          busy = false;
          request();
        };
      } catch (e) {
        workerFailed = true;
        worker = null;
      }
      return worker;
    }
    function params() {
      view = geometry();
      return {
        n: st.n,
        vs: st.vs,
        hb: st.hb,
        rev: st.rv,
        par: st.par,
        seed: st.seed,
        a: st.a * DEG,
        halfWidth: st.w * DEG,
        fast,
        w: view.w,
        h: view.h,
        pj: st.pj,
        fov: st.fov * DEG
      };
    }
    function send(p) {
      const w = getWorker();
      if (!w) {
        accept({ seq: ++seq, ...renderSky(p, localCache) });
        return;
      }
      if (busy) {
        pending = p;
        return;
      }
      busy = true;
      w.postMessage({ seq: ++seq, p });
    }
    function request() {
      send(params());
    }
    function accept(r) {
      frame2 = { ...r, w: view.w, h: view.h, pj: st.pj, fov: st.fov };
      paint();
      passport();
    }
    let workerTimer = 0;
    const redraw = rafThrottle(() => {
      if (getGpu()) {
        view = geometry();
        paint();
        clearTimeout(workerTimer);
        workerTimer = setTimeout(() => {
          fast = true;
          request();
        }, 250);
      } else request();
    });
    const quick = () => {
      if (getGpu()) {
        redraw();
        return;
      }
      fast = true;
      redraw();
      clearTimeout(fineTimer);
      fineTimer = setTimeout(() => {
        fast = false;
        request();
      }, 220);
    };
    const PRESETS = {
      calm: ["Спокойное небо", { n: 1500, vs: 0.15, hb: 0, rv: 0, a: 0 }],
      fast: ["Быстрые звёзды", { n: 1200, vs: 0.6, hb: 0, rv: 0, a: 0 }],
      swarm: ["Рой ортогональных тел", { n: 900, vs: 0.12, hb: 7, rv: 0, par: true, a: 0 }],
      accel: ["Наблюдатель разгоняется", { n: 1500, vs: 0.12, hb: 0, rv: 0, a: 55 }],
      rev: ["Обращённые звёзды", { n: 600, vs: 0.25, hb: 0, rv: 250, a: 0 }]
    };
    const presetBox = h("div", { class: "presets" });
    for (const [id, [title, p]] of Object.entries(PRESETS)) presetBox.append(h("button", { "data-p": id, onclick: () => {
      Object.assign(st, p);
      st.pr = id;
      riddle = null;
      syncUi();
      redraw();
      ctx2.onState();
    } }, title));
    const nSl = slider({ label: "Звёзд", min: 100, max: 4e3, step: 50, value: st.n, show: (v) => String(v), onInput: (v) => {
      st.n = v;
      st.pr = "";
      riddle = null;
      quick();
      ctx2.onState();
    } });
    const vsSl = slider({ label: "Разброс поперечных скоростей", min: 0, max: 1.5, step: 0.01, value: st.vs, show: (v) => fmt(v, 2), onInput: (v) => {
      st.vs = v;
      st.pr = "";
      riddle = null;
      quick();
      ctx2.onState();
    } });
    const hbSl = slider({ label: "Ортогональных тел", min: 0, max: 12, step: 1, value: st.hb, show: (v) => String(v), onInput: (v) => {
      st.hb = v;
      st.pr = "";
      quick();
      ctx2.onState();
    } });
    const rvSl = slider({
      label: "Обращённых звёзд",
      min: 0,
      max: 800,
      step: 10,
      value: st.rv,
      show: (v) => String(v),
      onInput: (v) => {
        st.rv = v;
        st.pr = "";
        riddle = null;
        quick();
        ctx2.onState();
      },
      hint: "Их стрела времени противоположна нашей: на подсвеченном небе они видны провалами."
    });
    const bgSl = slider({ label: "Подсветка неба (для провалов)", min: 0, max: 1, step: 0.01, value: st.bg, show: (v) => fmt(v, 2), onInput: (v) => {
      st.bg = v;
      paint();
      ctx2.onState();
    } });
    const parChk = check("летят одним направлением", st.par, (v) => {
      st.par = v;
      redraw();
      ctx2.onState();
    });
    const aSl = slider({ label: "Наблюдатель: угол мировой линии (вперёд — центр кадра)", min: 0, max: 89.9, step: 0.1, value: st.a, show: (v) => fmt(v, 1) + "° · v = " + fmt(Math.tan(v * DEG), 2), onInput: (v) => {
      st.a = v;
      st.pr = "";
      if (v) riddle = null;
      quick();
      ctx2.onState();
    } });
    const wSl = slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
      st.w = v;
      quick();
      ctx2.onState();
    } });
    const exSl = slider({ label: "Выдержка", min: -3, max: 3, step: 0.05, value: st.ex, show: (v) => "×" + fmt(Math.pow(10, v), 2), onInput: (v) => {
      st.ex = v;
      paint();
      ctx2.onState();
    } });
    const fovSl = slider({ label: "Поле зрения", min: 30, max: 160, step: 1, value: st.fov, show: (v) => fmt(v, 0) + "°", onInput: (v) => {
      st.fov = v;
      quick();
      ctx2.onState();
    } });
    const pjSeg = seg([["eq", "всё небо"], ["persp", "вперёд"]], st.pj, (v) => {
      st.pj = v;
      fovSl.hidden = v !== "persp";
      redraw();
      ctx2.onState();
    });
    const seedBtn = h("button", { class: "btn small", onclick: () => {
      st.seed = (st.seed * 7919 + 13) % 1e5;
      riddle = null;
      redraw();
      ctx2.onState();
    } }, "⟳ другое небо");
    const riddleBtn = h("button", { class: "btn", onclick: () => newRiddle() }, "? Загадка: скорость и расстояние");
    L.left.append(
      h("h2", null, "Небо"),
      h("p", { class: "lede" }, "Красный свет медленнее фиолетового и приходит от более раннего положения звезды. Движущаяся вбок звезда растягивается в спектр — цветовой след; его угол измеряет её скорость."),
      presetBox,
      nSl,
      vsSl,
      hbSl,
      parChk,
      rvSl,
      bgSl,
      aSl,
      wSl,
      exSl,
      h("div", { class: "row" }, pjSeg, seedBtn),
      fovSl,
      h("h3", null, "Загадка"),
      riddleBtn
    );
    L.note.textContent = "Щёлкните по звезде или полосе — справа её паспорт. Положения и цвета вычислены; яркости — модель (спектр × якобиан / r²).";
    function syncUi() {
      nSl.set(st.n);
      vsSl.set(st.vs);
      hbSl.set(st.hb);
      rvSl.set(st.rv);
      bgSl.set(st.bg);
      bgSl.hidden = !st.rv;
      parChk.set(st.par);
      aSl.set(st.a);
      wSl.set(st.w);
      exSl.set(st.ex);
      pjSeg.set(st.pj);
      fovSl.set(st.fov);
      fovSl.hidden = st.pj !== "persp";
      for (const b of presetBox.children) b.classList.toggle("on", b.dataset.p === st.pr);
    }
    function geometry() {
      const r = canvas.getBoundingClientRect();
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      let w = W, hgt = H;
      if (st.pj === "eq") {
        if (W / H > 2) w = H * 2;
        else hgt = W / 2;
      }
      return { W, H, w: Math.round(w), h: Math.round(hgt), ox: Math.round((W - w) / 2), oy: Math.round((H - hgt) / 2) };
    }
    function sourcesHere() {
      const key = [st.n, st.vs, st.hb, st.par, st.seed, st.rv].join("|");
      if (key !== localKey) {
        localSources = makeSky({ stars: st.n, rMin: 3, rMax: 60, vSpread: st.vs, bodies: st.hb, parallel: st.par, seed: st.seed, reversed: st.rv });
        localKey = key;
      }
      return localSources;
    }
    function threadsOf(src, shiftT = 0, nSamples = 48) {
      let s = boostSources([src], st.a * DEG, [0, 0, 1])[0];
      if (shiftT) s = { ...s, X0: [s.X0[0] - shiftT, s.X0[1], s.X0[2], s.X0[3]] };
      return traceSky([s], samples(st.w * DEG, nSamples));
    }
    function paint() {
      if (getGpu()) {
        view = geometry();
        const { W: W2, H: H3, ox: ox2, oy: oy2, w: w2, h: hh2 } = view;
        if (canvas.width !== W2 || canvas.height !== H3) {
          canvas.width = W2;
          canvas.height = H3;
        }
        drawSky(canvas.getContext("2d"), W2, H3, ox2, oy2, w2, hh2);
        return;
      }
      if (!frame2 || !view) return;
      const { W, H, ox, oy } = view, w = frame2.w, hh = frame2.h;
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W;
        canvas.height = H;
      }
      const g2 = canvas.getContext("2d");
      drawSky(g2, W, H, ox, oy, w, hh);
    }
    function drawSky(g2, W, H, ox, oy, w, hh) {
      const T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const gp = getGpu();
      let done = false;
      if (gp) {
        try {
          const srcs = sourcesHere();
          gp.setSources(srcs, localKey);
          const glc = gp.render({
            W: w,
            H: hh,
            a: st.a * DEG,
            smp: samples(st.w * DEG, 48),
            proj: st.pj,
            fov: st.fov * DEG,
            exposure: 40,
            gain: Math.pow(10, st.ex),
            bg: st.bg,
            rev: st.rv > 0,
            draft: T.draft
          });
          if (glc.getContext("webgl2").isContextLost()) throw new Error("контекст WebGL2 потерян");
          g2.drawImage(glc, ox, oy, w, hh);
          done = true;
        } catch (e) {
          markGpuBroken(e);
          gpu = null;
          gpuError = gpuBrokenReason();
          fast = false;
          request();
          return;
        }
      }
      if (!done) {
        if (!img || img.width !== w || img.height !== hh) img = new ImageData(w, hh);
        tonemap(frame2.img, img.data, Math.pow(10, st.ex), frame2.neg, frame2.neg ? st.bg : 0);
        if (T.draft) {
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            const m = Math.max(d[i], d[i + 1], d[i + 2]) / 255;
            if (m <= 0) {
              d[i] = 251;
              d[i + 1] = 249;
              d[i + 2] = 242;
              continue;
            }
            const k = Math.min(1, m * 1.3);
            for (let c = 0; c < 3; c++) d[i + c] = [251, 249, 242][c] * (1 - k) + d[i + c] / m * 0.8 * k;
          }
        }
        if (g2.putImageData && !g2.out) g2.putImageData(img, ox, oy);
        else {
          const tmp = document.createElement("canvas");
          tmp.width = w;
          tmp.height = hh;
          tmp.getContext("2d").putImageData(img, 0, 0);
          g2.drawImage(tmp, ox, oy, w, hh);
        }
      }
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.globalAlpha = 0.35;
      if (st.pj === "eq") {
        g2.beginPath();
        for (let k = 0; k <= 12; k++) {
          const x = ox + w * k / 12;
          g2.moveTo(x, oy);
          g2.lineTo(x, oy + hh);
        }
        for (let k = 0; k <= 6; k++) {
          const y = oy + hh * k / 6;
          g2.moveTo(ox, y);
          g2.lineTo(ox + w, y);
        }
        g2.stroke();
        g2.globalAlpha = 1;
        g2.fillStyle = T.dim;
        g2.font = "12px Spectral, serif";
        g2.fillText("вперёд", ox + w / 2 + 4, oy + hh / 2 - 4);
        g2.fillText("назад", ox + 4, oy + hh / 2 - 4);
      }
      g2.globalAlpha = 1;
      const ring = (src, col, shift = 0) => {
        for (const th of threadsOf(src, shift)) {
          const pts = th.pts.map((p) => project(p.e.dir, st.pj, w, hh, st.fov * DEG)).filter(Boolean);
          if (!pts.length) continue;
          let cx = 0, cy = 0;
          for (const P2 of pts) {
            cx += P2[0];
            cy += P2[1];
          }
          cx /= pts.length;
          cy /= pts.length;
          let rad = 9;
          for (const P2 of pts) rad = Math.max(rad, Math.hypot(P2[0] - cx, P2[1] - cy) + 6);
          g2.strokeStyle = col;
          g2.lineWidth = 1.5;
          g2.beginPath();
          g2.arc(ox + cx, oy + cy, Math.min(rad, 60), 0, 2 * Math.PI);
          g2.stroke();
        }
      };
      if (picked) ring(picked, T.accent);
      if (riddle) {
        ring(riddle.src, T.accent);
        for (const th of threadsOf(riddle.src, RIDDLE_DT)) {
          g2.strokeStyle = T.ok;
          g2.lineWidth = 2;
          g2.beginPath();
          th.pts.forEach((p, i) => {
            const P2 = project(p.e.dir, st.pj, w, hh, st.fov * DEG);
            if (!P2) return;
            if (i) g2.lineTo(ox + P2[0], oy + P2[1]);
            else g2.moveTo(ox + P2[0], oy + P2[1]);
          });
          g2.stroke();
        }
      }
    }
    canvas.addEventListener("pointerdown", (e) => {
      if (!frame2 || !view) return;
      const r = canvas.getBoundingClientRect();
      const px = e.clientX - r.left - view.ox, py = e.clientY - r.top - view.oy;
      let best = -1, bd = 12;
      const xy = frame2.pickXY;
      for (let i = 0; i < frame2.pickId.length; i++) {
        const d = Math.hypot(xy[2 * i] - px, xy[2 * i + 1] - py);
        if (d < bd) {
          bd = d;
          best = frame2.pickId[i];
        }
      }
      picked = best >= 0 ? sourcesHere().find((s) => s.id === best) || null : null;
      paint();
      passport();
    });
    function trailStats(src, shift = 0) {
      const th = threadsOf(src, shift)[0];
      if (!th || th.pts.length < 2) return null;
      const a = th.pts[0], b = th.pts[th.pts.length - 1];
      const ang = Math.acos(Math.max(-1, Math.min(1, a.e.dir[0] * b.e.dir[0] + a.e.dir[1] * b.e.dir[1] + a.e.dir[2] * b.e.dir[2])));
      const mid = th.pts[Math.floor(th.pts.length / 2)].e.dir;
      return { ang, mid, vr: a.sm.v, vv: b.sm.v };
    }
    function newRiddle() {
      if (st.a) {
        st.a = 0;
        aSl.set(0);
      }
      const R = rng((Date.now() & 65535) + st.seed);
      const cands = sourcesHere().filter((s) => s.kind === "star" && s.r < 30 && s.vt > 0.05 && s.vt < 0.6);
      if (!cands.length) {
        toast("На этом небе нет подходящей звезды — возьмите другое небо");
        return;
      }
      const src = cands[Math.floor(R() * cands.length)];
      const now = trailStats(src), later = trailStats(src, RIDDLE_DT);
      if (!now || !later) {
        newRiddle();
        return;
      }
      const shift = Math.acos(Math.max(-1, Math.min(1, now.mid[0] * later.mid[0] + now.mid[1] * later.mid[1] + now.mid[2] * later.mid[2])));
      riddle = { src, now, shift, answered: null };
      picked = null;
      paint();
      passport();
      request();
    }
    function riddlePanel() {
      const r = riddle, vEst = transverseSpeedFromTrail(r.now.ang, r.now.vr, r.now.vv);
      const inV = h("input", { type: "text", placeholder: "v⊥", style: { width: "90px" } }), inR = h("input", { type: "text", placeholder: "r", style: { width: "90px" } });
      const verdict = h("p", { class: "explain" }), how = h(
        "div",
        { class: "explain", hidden: true },
        h("p", null, `$v\\perp  = \\alpha/(1/v_{\\text{кр}} - 1/v_{\\text{фиол}}) = ${tn(r.now.ang, 5)}/(${tn(1 / r.now.vr, 3)} - ${tn(1 / r.now.vv, 3)}) = ${tn(vEst, 3)}$.`),
        h("p", null, `За ${RIDDLE_DT} лет звезда сместилась на угол $\\delta \\approx  v\\perp \\cdot \\Delta t/r$, откуда $r \\approx  v\\perp \\cdot \\Delta t/\\delta = ${tn(vEst, 3)}\\cdot ${RIDDLE_DT}/${tn(r.shift, 4)} = ${tn(vEst * RIDDLE_DT / r.shift, 2)}$.`),
        h("p", null, `Истинные значения: $v\\perp  = ${tn(r.src.vt, 3)}, r = ${tn(r.src.r, 2)}$ (малые расхождения — от лучевой скорости звезды и малых углов).`)
      );
      const num = (inp) => parseFloat(inp.value.replace(",", "."));
      const check2 = () => {
        const v = num(inV), rr = num(inR);
        const okV = Math.abs(v - r.src.vt) <= 0.06 * r.src.vt, okR = Math.abs(rr - r.src.r) <= 0.1 * r.src.r;
        verdict.textContent = (okV ? "Скорость верна. " : "Скорость неверна. ") + (isFinite(rr) ? okR ? "Расстояние верно." : "Расстояние неверно." : "");
        verdict.style.color = okV && (!isFinite(rr) || okR) ? "var(--ok)" : "var(--warn)";
      };
      return [
        h("h3", null, "Загадка"),
        h("p", { class: "explain" }, "Обведённая звезда оставила цветовой след; зелёная линия — тот же след через " + RIDDLE_DT + " лет. Найдите её поперечную скорость и расстояние."),
        facts([
          ["длина следа $\\alpha$", fmt(r.now.ang / DEG, 3) + "°"],
          ["красный край", "$v =$ " + fmt(r.now.vr, 3)],
          ["фиолетовый край", "$v =$ " + fmt(r.now.vv, 3)],
          ["смещение за " + RIDDLE_DT + " лет $\\delta$", fmt(r.shift / DEG, 3) + "°"]
        ]),
        h("div", { class: "row" }, inV, inR, h("button", { class: "btn small", onclick: check2 }, "проверить")),
        verdict,
        h("button", { class: "btn small", onclick: () => {
          how.hidden = !how.hidden;
        } }, "решение"),
        how,
        h("p", { class: "model" }, "Допуск: 6 % для скорости, 10 % для расстояния.")
      ];
    }
    function srcPassport(src) {
      const th = threadsOf(src);
      const imgs = th.length;
      const kids = [h("h3", null, src.kind === "body" ? "Ортогональное тело (Hurtler)" : src.kind === "rev" ? "Обращённая звезда №" + (src.id - 19999) : "Звезда №" + (src.id + 1))];
      const rows = [["изображений", String(imgs)]];
      if (src.kind === "rev") {
        rows.push(["расстояние", fmt(src.r, 2) + " св. г."], ["поперечная скорость", fmt(src.vt, 3), "ortho"], ["стрела времени", "обратная нашей"]);
      } else if (src.kind === "star") {
        rows.push(["расстояние", fmt(src.r, 2) + " св. г."], ["поперечная скорость", fmt(src.vt, 3), "ortho"]);
        if (th[0] && th[0].pts.length > 1 && st.a === 0) {
          const p0 = th[0].pts[0], p1 = th[0].pts[th[0].pts.length - 1];
          const ang = Math.acos(Math.max(-1, Math.min(1, p0.e.dir[0] * p1.e.dir[0] + p0.e.dir[1] * p1.e.dir[1] + p0.e.dir[2] * p1.e.dir[2])));
          rows.push(["длина следа", fmt(ang / DEG, 3) + "°"], ["скорость по следу", fmt(transverseSpeedFromTrail(ang, p0.sm.v, p1.sm.v), 3)]);
        }
      } else {
        rows.push(
          ["ближайшее расстояние", fmt(src.dist, 2)],
          ["наше время его жизни", "t₀ = " + fmt(src.t0, 2)],
          ["тёмный центр: не доходят $v <$", fmt(src.dist / Math.abs(src.t0), 3)]
        );
      }
      kids.push(facts(rows));
      for (const [k, t] of th.entries()) {
        const a = t.pts[0], b = t.pts[t.pts.length - 1];
        kids.push(h(
          "p",
          { class: "explain" },
          imgs > 1 ? `Изображение ${k + 1}: ` : "",
          h("span", { style: { color: cssOfNm(a.sm.nm) } }, "■"),
          src.kind === "rev" ? ` свет будет поглощён при t = +${fmt(a.e.t, 2)}, ` : ` свет испущен при t = ${fmt(a.e.t, 2)}, `,
          h("span", { style: { color: cssOfNm(b.sm.nm) } }, "■"),
          ` при t = ${src.kind === "rev" ? "+" : ""}${fmt(b.e.t, 2)}`
        ));
      }
      kids.push(miniDiagram(src, th));
      if (src.kind === "rev") kids.push(
        h("p", { class: "explain" }, "Стрела времени этой звезды противоположна нашей: свет она испускает в своё будущее — в наше прошлое. Поэтому с нами её связывают события на нашем будущем конусе. По нашей стреле не она светит нам, а наш приёмник испускает свет, который она поглотит: на подсвеченном небе она видна провалом в том цвете, который отдаёт приёмник."),
        h("p", { class: "explain" }, "Её цветовой след показывает не прошлое, а будущее: красный (медленный) конец — место, где звезда будет позже всего, и след вытянут вперёд по её движению. У Игана на этом построена связь с будущим: камеры, глядящие на обращённые звёзды, принимают свет из будущего.")
      );
      if (src.kind === "body") kids.push(h("p", { class: "explain" }, "Его мировая линия перпендикулярна нашей оси времени: вся его история уместилась в одно наше мгновение t₀. До нас доходят только цвета, достаточно быстрые, чтобы покрыть расстояние за |t₀|; медленные застревают — отсюда тёмная середина. Справа и слева от неё изображения зеркальны."));
      else if (st.a === 0) kids.push(h("p", { class: "explain" }, "Угол между красным и фиолетовым концами $\\alpha \\approx  v\\perp \\cdot (1/v_{\\text{кр}} - 1/v_{\\text{фиол}})$ — от расстояния не зависит. Так в ортогональном мире меряют скорости звёзд, не зная расстояний."));
      return kids;
    }
    function miniDiagram(src0, th) {
      const src = boostSources([src0], st.a * DEG, [0, 0, 1])[0];
      const c = h("canvas", { width: 600, height: 360, style: { width: "100%", height: "180px", border: "1px solid var(--line)", borderRadius: "8px", background: "var(--board)" } });
      const g2 = c.getContext("2d"), T = themeColors();
      const U = src.U, sp = Math.hypot(U[1], U[2], U[3]) || 1, n = [U[1] / sp, U[2] / sp, U[3] / sp];
      const evs = th.flatMap((t) => t.pts);
      let t0 = -1, t1 = 1, u0 = -1, u1 = 1;
      const pr = (X2) => [X2[0], X2[1] * n[0] + X2[2] * n[1] + X2[3] * n[2]];
      for (const p of evs) {
        const [t, u] = pr([p.e.t, p.e.x, p.e.y, p.e.z]);
        t0 = Math.min(t0, t);
        t1 = Math.max(t1, t);
        u0 = Math.min(u0, u);
        u1 = Math.max(u1, u);
      }
      const [ts, us] = pr(src.X0);
      t0 = Math.min(t0, ts);
      t1 = Math.max(t1, ts);
      u0 = Math.min(u0, us);
      u1 = Math.max(u1, us);
      const pad = 0.15, sx = 600 / ((u1 - u0) * (1 + 2 * pad) || 1), sy = 360 / ((t1 - t0) * (1 + 2 * pad) || 1), s = Math.min(sx, sy);
      const cxp = 300 - (u0 + u1) / 2 * s, cyp = 180 + (t0 + t1) / 2 * s;
      const X = (u) => cxp + u * s, Y = (t) => cyp - t * s;
      g2.strokeStyle = T.axis;
      g2.beginPath();
      g2.moveTo(0, Y(0));
      g2.lineTo(600, Y(0));
      g2.moveTo(X(0), 0);
      g2.lineTo(X(0), 360);
      g2.stroke();
      g2.strokeStyle = T.ortho;
      g2.lineWidth = 3;
      g2.beginPath();
      for (let k = -1; k <= 1; k += 2) {
        const L2 = 1e4;
        const a = pr([src.X0[0] + U[0] * L2 * k, src.X0[1] + U[1] * L2 * k, src.X0[2] + U[2] * L2 * k, src.X0[3] + U[3] * L2 * k]);
        if (k < 0) g2.moveTo(X(a[1]), Y(a[0]));
        else g2.lineTo(X(a[1]), Y(a[0]));
      }
      g2.stroke();
      for (const p of evs) {
        const [t, u] = pr([p.e.t, p.e.x, p.e.y, p.e.z]);
        g2.fillStyle = cssOfNm(p.sm.nm);
        g2.beginPath();
        g2.arc(X(u), Y(t), 5, 0, 2 * Math.PI);
        g2.fill();
        g2.strokeStyle = cssOfNm(p.sm.nm, 0.25);
        g2.lineWidth = 1;
        g2.beginPath();
        g2.moveTo(X(u), Y(t));
        g2.lineTo(X(0), Y(0));
        g2.stroke();
      }
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(X(0), Y(0), 6, 0, 2 * Math.PI);
      g2.fill();
      g2.font = "22px Spectral, serif";
      g2.fillText("наблюдатель", X(0) + 10, Y(0) - 10);
      return h("div", null, c, h("div", { class: "lede" }, "Мировая линия источника в проекции на плоскость (t, направление его движения): цветные точки — события испускания, лучи к наблюдателю."));
    }
    function passport() {
      const S3 = frame2 ? frame2.stats : { sources: 0, threads: 0, doubles: 0, vRed: 0, vViolet: 0 };
      const kids = [
        h("h2", null, "Паспорт неба"),
        facts([
          ["источников", String(S3.sources)],
          ["нитей-изображений", String(S3.threads)],
          ["источников с двумя изображениями", String(S3.doubles)],
          S3.reversed ? ["изображений обращённых", String(S3.reversed)] : null,
          ["скорость наблюдателя", fmt(Math.tan(st.a * DEG), 3), "ortho"],
          ["красный край", "$v =$ " + fmt(S3.vRed, 3)],
          ["фиолетовый край", "$v =$ " + fmt(S3.vViolet, 3)],
          ["счёт", getGpu() ? "видеокарта (WebGL2); выбор щелчком — в рабочем потоке" : (workerFailed ? "на странице" : "в рабочем потоке") + (gpuError ? " (WebGL2: " + gpuError + ")" : "")]
        ])
      ];
      if (riddle) kids.push(...riddlePanel());
      else if (picked) kids.push(...srcPassport(picked));
      else kids.push(h(
        "div",
        { class: "explain" },
        h("p", null, st.a > 0 ? "Наблюдатель летит вперёд (к центру кадра). Переход в его отсчёт — поворот всей сцены в четырёхмерном евклидовом пространстве: аберрация и доплер получаются сами, без отдельных формул. При большой скорости источники позади начинают давать второе изображение, а цвета перестраиваются." : "Каждая звезда — не точка, а короткий спектр: красный конец там, где звезда была давно, фиолетовый — где недавно."),
        st.rv ? h("p", null, "Тёмные провалы на подсвеченном небе — обращённые звёзды: их стрела времени противоположна нашей, и связь с ними идёт через наше будущее. Цвет провала — дополнительный к тому, что они поглощают.") : null,
        st.hb ? h("p", null, "Яркие зеркальные полосы — ортогональные тела. У Игана это Hurtlers: камни, летящие относительно нас с бесконечной скоростью.") : null,
        h("p", { class: "model" }, "Модель яркости: спектр излучения $\\sin ^{2}2\\varphi \\times$ якобиан $ds/dT$ (сколько собственного времени источника приходит в единицу нашего: приближающиеся ярче, на слиянии изображений — каустика) / r². Положения, цвета и число изображений — расчёт.")
      ));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "sky",
      title: "Небо",
      hint: "Цветовые следы и ортогональные тела",
      el: L.el,
      activate() {
        syncUi();
        redraw();
      },
      redraw() {
        if (!L.el.hidden) redraw();
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF6, s);
        if (!["eq", "persp"].includes(st.pj)) st.pj = "eq";
        picked = null;
        riddle = null;
        syncUi();
      },
      exportCanvas: () => canvas,
      exportSvg(SvgContext2) {
        if (!frame2 || !view) return null;
        const s = new SvgContext2(view.W, view.H);
        drawSky(s, view.W, view.H, view.ox, view.oy, frame2.w, frame2.h);
        return s.toString();
      },
      _debug: { riddle: () => riddle, newRiddle }
    };
  }

  // src/core/momentum.js
  function decay(sigma, M2, m1, m2) {
    const E1 = (M2 * M2 + m1 * m1 - m2 * m2) / (2 * M2);
    const E2 = M2 - E1;
    const p2 = sigma > 0 ? m1 * m1 - E1 * E1 : E1 * E1 - m1 * m1;
    let reason = null;
    if (sigma > 0) {
      if (m1 + m2 < M2 - 1e-12) reason = "sum";
      else if (Math.abs(m1 - m2) > M2 + 1e-12) reason = "diff";
      else if (E1 <= 0 || E2 <= 0) reason = "reversed";
    } else if (M2 < m1 + m2 - 1e-12) reason = "sum";
    const possible = !reason && p2 >= -1e-12;
    const p = possible ? Math.sqrt(Math.max(0, p2)) : NaN;
    const v1 = possible ? p / E1 : NaN, v2 = possible ? p / E2 : NaN;
    return {
      possible,
      reason,
      E1,
      E2,
      p,
      v1,
      v2,
      P1: possible ? [p, E1] : null,
      P2: possible ? [-p, E2] : null
    };
  }
  function emission(sigma, M2, m, mu) {
    const d = decay(sigma, M2, m, mu);
    if (!d.possible) return { ...d };
    const phiGamma = sigma > 0 ? Math.acos(Math.max(-1, Math.min(1, d.E2 / mu))) : NaN;
    const K = sigma > 0 ? m - d.E1 : d.E1 - m;
    return { ...d, phiGamma, emitterSpeed: d.v1, emitterK: K };
  }
  function decayWithPhoton(M2, m1, m2, mu, phiG) {
    const Pg = [-mu * Math.sin(phiG), mu * Math.cos(phiG)];
    const Rv = [0 - Pg[0], M2 - Pg[1]];
    const Mr = Math.hypot(Rv[0], Rv[1]);
    if (Rv[1] <= 0) return { possible: false, reason: "reversed", Pg, Mr };
    const d = decay(1, Mr, m1, m2);
    if (!d.possible) return { possible: false, reason: d.reason, Pg, Mr };
    const ang = Math.atan2(Rv[0], Rv[1]);
    const rot = ([p, E]) => [p * Math.cos(ang) + E * Math.sin(ang), -p * Math.sin(ang) + E * Math.cos(ang)];
    return { possible: true, Pg, Mr, P1: rot(d.P1), P2: rot(d.P2) };
  }
  function scatter(mu, m, phi, chi) {
    const A = mu * (mu * Math.cos(phi) + m), B = mu * mu * Math.sin(phi) * Math.cos(chi), K = mu * (mu + m * Math.cos(phi));
    const R = Math.hypot(A, B), del = Math.atan2(B, A);
    const sols = [];
    if (Math.abs(K) <= R) {
      const c = Math.acos(Math.max(-1, Math.min(1, K / R)));
      for (const ph of [del + c, del - c]) {
        if (ph <= 1e-9 || ph >= Math.PI / 2 - 1e-9) continue;
        const Pg = [mu * Math.cos(ph), mu * Math.sin(ph) * Math.cos(chi), mu * Math.sin(ph) * Math.sin(chi)];
        const Pm = [mu * Math.cos(phi) + m - Pg[0], mu * Math.sin(phi) - Pg[1], -Pg[2]];
        if (Pm[0] <= 0) continue;
        if (sols.some((s) => Math.abs(s.phi - ph) < 1e-9)) continue;
        sols.push({ phi: ph, Pg, Pm, vm: Math.hypot(Pm[1], Pm[2]) / Pm[0] });
      }
    }
    return sols;
  }
  function wellTrajectory(sigma, { V0 = 1, w = 1, gamma: gamma2 = 0.1, x0 = 0.3, v0 = 0, T = 60, dt = 0.01 } = {}) {
    const acc = (x2, v2) => -(V0 * x2 / (w * w)) * Math.exp(-x2 * x2 / (2 * w * w)) + (sigma > 0 ? 1 : -1) * gamma2 * v2;
    const xs = [], vs = [], ts = [];
    let x = x0, v = v0;
    let escaped = -1;
    for (let i = 0, n = Math.round(T / dt); i <= n; i++) {
      ts.push(i * dt);
      xs.push(x);
      vs.push(v);
      const E = 0.5 * v * v - V0 * Math.exp(-x * x / (2 * w * w));
      if (escaped < 0 && E > 0) escaped = i * dt;
      const k1x = v, k1v = acc(x, v);
      const k2x = v + k1v * dt / 2, k2v = acc(x + k1x * dt / 2, v + k1v * dt / 2);
      const k3x = v + k2v * dt / 2, k3v = acc(x + k2x * dt / 2, v + k2v * dt / 2);
      const k4x = v + k3v * dt, k4v = acc(x + k3x * dt, v + k3v * dt);
      x += dt * (k1x + 2 * k2x + 2 * k3x + k4x) / 6;
      v += dt * (k1v + 2 * k2v + 2 * k3v + k4v) / 6;
      if (Math.abs(x) > 50) break;
    }
    return { ts, xs, vs, escaped };
  }

  // src/ui/modes/collide.js
  var DEF7 = { sub: "emit", M: 1.15, m: 1, m1: 0.6, m2: 0.7, mu: 0.8, pg: 40, ph: 50, chi: 60, sm: 0.6, wg: 0.1, wx: 0.3, wv: 0 };
  function createCollide(ctx2) {
    const L = instrument("collide");
    let st = { ...DEF7 };
    const canvas = canvasIn(L.stage);
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    let svgOver = null;
    let sceneRaf = 0;
    const subSeg = seg([["emit", "испускание"], ["decay", "распад"], ["bound", "пара и фотон"], ["scatter", "рассеяние"], ["well", "яма"]], st.sub, (v) => {
      st.sub = v;
      const k = { emit: 0, decay: 0, bound: 1, scatter: 0, well: 0 }[v];
      if (k !== void 0) Object.assign(st, PRE[v][k][1]);
      sync();
      redraw();
      ctx2.onState();
    });
    const mk = (key, label2, min, max, stp, show) => slider({ label: label2, min, max, step: stp, value: st[key], show: show || ((v) => fmt(v, 2)), onInput: (v) => {
      st[key] = v;
      redraw();
      ctx2.onState();
    } });
    const sl = {
      M: mk("M", "Масса до (M)", 0.2, 2.5, 0.01),
      m: mk("m", "Масса излучателя после (m)", 0.2, 2.5, 0.01),
      m1: mk("m1", "Масса продукта 1 (m₁)", 0.05, 2, 0.01),
      m2: mk("m2", "Масса продукта 2 (m₂)", 0.05, 2, 0.01),
      mu: mk("mu", "Масса фотона (μ)", 0.05, 2, 0.01),
      pg: mk("pg", "Угол фотона φ_γ", 1, 89, 0.5, (v) => fmt(v, 1) + "°"),
      ph: mk("ph", "Угол налетающего фотона φ", 1, 89, 0.5, (v) => fmt(v, 1) + "°"),
      chi: mk("chi", "Отклонение фотона χ", 0, 180, 0.5, (v) => fmt(v, 1) + "°"),
      sm: mk("sm", "Масса частицы вещества (m)", 0.1, 3, 0.01),
      wg: mk("wg", "Яма: сила излучения γ", 5e-3, 0.4, 5e-3, (v) => fmt(v, 3)),
      wx: mk("wx", "Яма: начальное отклонение x₀ (в ширинах ямы)", 0, 2.5, 0.01),
      wv: mk("wv", "Яма: начальная скорость v₀", 0, 1.2, 0.01)
    };
    const USE = { emit: ["M", "m", "mu"], decay: ["M", "m1", "m2"], bound: ["M", "m1", "m2", "mu", "pg"], scatter: ["mu", "sm", "ph", "chi"], well: ["wg", "wx", "wv"] };
    const presetBox = h("div", { class: "presets" });
    L.left.append(
      h("h2", null, "Удары и распады"),
      h("p", { class: "lede" }, "Вектор энергии-импульса тела — стрелка длины m вдоль его мировой линии: $E = m \\cos \\theta, p = m \\sin \\theta$. Законы сохранения — замыкание многоугольника стрелок. В евклидовой геометрии это обычные треугольники."),
      subSeg,
      ...Object.values(sl),
      h("h3", null, "Готовые случаи"),
      presetBox
    );
    const PRE = {
      emit: [["Излучение разгоняет", { M: 1, m: 1, mu: 0.8 }], ["Возбуждённая частица", { M: 1.2, m: 1, mu: 0.6 }]],
      decay: [["Возможен у них, невозможен у нас", { M: 1, m1: 0.6, m2: 0.7 }], ["Возможен у нас, невозможен у них", { M: 1, m1: 0.3, m2: 0.4 }], ["На грани", { M: 1, m1: 0.5, m2: 0.5 }]],
      bound: [["Слишком лёгкий фотон не помогает", { M: 1.15, m1: 0.5, m2: 0.5, mu: 0.1, pg: 40 }], ["Свет освобождает", { M: 1.15, m1: 0.5, m2: 0.5, mu: 0.6, pg: 40 }]],
      scatter: [["Фотон тяжелее частицы", { mu: 1, sm: 0.6, ph: 50 }], ["Фотон легче частицы", { mu: 0.5, sm: 2, ph: 50 }]],
      well: [
        ["Слабое излучение: раскачка долгая", { wg: 0.03, wx: 0.3, wv: 0 }],
        ["Сильное излучение: вылет за пару качаний", { wg: 0.25, wx: 0.3, wv: 0 }],
        ["Почти покой на дне", { wg: 0.1, wx: 0.02, wv: 0 }],
        ["Покой точно на дне: ничего", { wg: 0.1, wx: 0, wv: 0 }],
        ["Толчок со дна", { wg: 0.1, wx: 0, wv: 0.6 }]
      ]
    };
    function sync() {
      subSeg.set(st.sub);
      for (const [k, el] of Object.entries(sl)) {
        el.hidden = !USE[st.sub].includes(k);
        el.set(st[k]);
      }
      presetBox.replaceChildren(...PRE[st.sub].map(([t, p]) => h("button", { onclick: () => {
        Object.assign(st, p);
        sync();
        redraw();
        ctx2.onState();
      } }, t)));
    }
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = svgOver || canvas.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H };
    }
    function arrow2(g2, x0, y0, x1, y1, col, w = 2.5, label2 = "") {
      g2.strokeStyle = col;
      g2.fillStyle = col;
      g2.lineWidth = w;
      g2.beginPath();
      g2.moveTo(x0, y0);
      g2.lineTo(x1, y1);
      g2.stroke();
      const a = Math.atan2(y1 - y0, x1 - x0), L2 = 10;
      g2.beginPath();
      g2.moveTo(x1, y1);
      g2.lineTo(x1 - L2 * Math.cos(a - 0.35), y1 - L2 * Math.sin(a - 0.35));
      g2.lineTo(x1 - L2 * Math.cos(a + 0.35), y1 - L2 * Math.sin(a + 0.35));
      g2.closePath();
      g2.fill();
      if (label2) {
        g2.font = "14px Spectral, serif";
        g2.fillText(label2, (x0 + x1) / 2 + 8, (y0 + y1) / 2);
      }
    }
    function polygon(g2, box, vecs, total, T, world, title) {
      const { x, y, w, h: hh } = box;
      let maxE = total[1], minP = 0, maxP = 0, cur = [0, 0];
      for (const v of vecs) {
        cur = [cur[0] + v.P[0], cur[1] + v.P[1]];
        minP = Math.min(minP, cur[0]);
        maxP = Math.max(maxP, cur[0]);
        maxE = Math.max(maxE, cur[1]);
      }
      const s = Math.min((hh - 60) / (maxE * 1.15 || 1), (w - 40) / ((maxP - minP) * 1.4 + 0.6));
      const ox = x + w / 2 - (minP + maxP) / 2 * s, oy = y + hh - 30;
      const X = (p) => ox + p * s, Y = (e) => oy - e * s;
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText(title, x + 8, y + 18);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(x + 10, oy);
      g2.lineTo(x + w - 10, oy);
      g2.moveTo(ox, oy + 10);
      g2.lineTo(ox, y + 26);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "italic 13px Spectral, serif";
      g2.fillText("p", x + w - 20, oy - 4);
      g2.fillText("E", ox + 4, y + 34);
      const col = world > 0 ? T.ortho : T.ours;
      arrow2(g2, X(0), Y(0), X(total[0]), Y(total[1]), T.dim, 1.6, "M");
      cur = [0, 0];
      for (const v of vecs) {
        const a = [cur[0], cur[1]], b = [cur[0] + v.P[0], cur[1] + v.P[1]];
        g2.setLineDash([2, 4]);
        g2.strokeStyle = v.col || col;
        g2.lineWidth = 0.8;
        g2.beginPath();
        if (world > 0) g2.arc(X(a[0]), Y(a[1]), v.m * s, -Math.PI, 0);
        else for (let k = -40; k <= 40; k++) {
          const u = k / 20, px = X(a[0] + v.m * Math.sinh(u)), py = Y(a[1] + v.m * Math.cosh(u));
          if (k === -40) g2.moveTo(px, py);
          else g2.lineTo(px, py);
        }
        g2.stroke();
        g2.setLineDash([]);
        arrow2(g2, X(a[0]), Y(a[1]), X(b[0]), Y(b[1]), v.col || col, 3, v.label);
        cur = b;
      }
    }
    const STRIP = 110;
    function draw() {
      const { g: g2, W, H: Hfull } = fit(), T = themeColors();
      const H = st.sub === "well" ? Hfull : Hfull - STRIP;
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, Hfull);
      const b = band(10 * DEG);
      const photonCol = (phi) => isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : T.ink;
      if (st.sub === "emit") {
        const e = emission(1, st.M, st.m, st.mu);
        if (e.possible) polygon(g2, { x: 0, y: 0, w: W * 0.55, h: H }, [{ P: e.P1, m: st.m, label: "излучатель" }, { P: e.P2, m: st.mu, label: "фотон", col: photonCol(e.phiGamma) }], [0, st.M], T, 1, "Ортогональный мир");
        else msg(g2, 0, 0, W * 0.55, H, T, "Испускание невозможно: " + reasonText(e.reason, 1));
        const o = emission(-1, st.M, st.m, st.mu);
        if (o.possible) polygon(g2, { x: W * 0.55, y: 0, w: W * 0.45, h: H }, [{ P: o.P1, m: st.m, label: "излучатель" }, { P: o.P2, m: st.mu, label: "частица $\\mu$" }], [0, st.M], T, -1, "Наш мир (для сравнения)");
        else msg(g2, W * 0.55, 0, W * 0.45, H, T, "У нас невозможно: " + reasonText(o.reason, -1));
      } else if (st.sub === "decay") {
        for (const [k, wd] of [[0, 1], [1, -1]]) {
          const d = decay(wd, st.M, st.m1, st.m2), box = { x: k * W / 2, y: 0, w: W / 2, h: H };
          if (d.possible) polygon(g2, box, [{ P: d.P1, m: st.m1, label: "m₁" }, { P: d.P2, m: st.m2, label: "m₂" }], [0, st.M], T, wd, wd > 0 ? "Ортогональный мир" : "Наш мир");
          else msg(g2, box.x, 0, box.w, H, T, (wd > 0 ? "Ортогональный: " : "Наш: ") + reasonText(d.reason, wd));
        }
        g2.strokeStyle = T.line;
        g2.beginPath();
        g2.moveTo(W / 2, 10);
        g2.lineTo(W / 2, H - 10);
        g2.stroke();
      } else if (st.sub === "bound") {
        const two = decay(1, st.M, st.m1, st.m2);
        const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
        const box1 = { x: 0, y: 0, w: W / 2, h: H }, box2 = { x: W / 2, y: 0, w: W / 2, h: H };
        if (two.possible) polygon(g2, box1, [{ P: two.P1, m: st.m1, label: "m₁" }, { P: two.P2, m: st.m2, label: "m₂" }], [0, st.M], T, 1, "Распад на две части");
        else msg(g2, 0, 0, W / 2, H, T, "На две части не распадается: " + reasonText(two.reason, 1));
        if (t.possible) polygon(g2, box2, [{ P: t.Pg, m: st.mu, label: "фотон", col: photonCol(st.pg * DEG) }, { P: t.P1, m: st.m1, label: "m₁" }, { P: t.P2, m: st.m2, label: "m₂" }], [0, st.M], T, 1, "С испусканием фотона");
        else msg(g2, W / 2, 0, W / 2, H, T, "С фотоном такого цвета невозможно: " + reasonText(t.reason, 1));
        g2.strokeStyle = T.line;
        g2.beginPath();
        g2.moveTo(W / 2, 10);
        g2.lineTo(W / 2, H - 10);
        g2.stroke();
      } else if (st.sub === "scatter") drawScatter(g2, W, H, T, photonCol);
      else drawWell(g2, W, H, T);
      if (st.sub !== "well") drawScene(g2, 0, H, W, Hfull - H, T, photonCol);
    }
    const vel = (P2) => P2.length === 2 ? [P2[0] / P2[1], 0] : [P2[1] / P2[0], P2[2] / P2[0]];
    function sceneObjects(photonCol, T) {
      const b = { before: [], after: [], note: "" };
      const body = (P2, m, col, label2) => ({ v: vel(P2), m, col, label: label2 });
      if (st.sub === "emit") {
        const e = emission(1, st.M, st.m, st.mu);
        b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: "M" });
        if (e.possible) b.after.push(body(e.P1, st.m, T.ortho, "излучатель"), { ...body(e.P2, st.mu, photonCol(e.phiGamma), "фотон"), photon: true });
        else b.note = "испускания нет";
      } else if (st.sub === "decay") {
        const d = decay(1, st.M, st.m1, st.m2);
        b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: "M" });
        if (d.possible) b.after.push(body(d.P1, st.m1, T.ortho, "m₁"), body(d.P2, st.m2, T.accent, "m₂"));
        else b.note = "у них не распадается";
      } else if (st.sub === "bound") {
        const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
        b.before.push({ v: [0, 0], m: st.M, col: T.ortho, label: "пара" });
        if (t.possible) b.after.push(body(t.P1, st.m1, T.ortho, "m₁"), body(t.P2, st.m2, T.accent, "m₂"), { ...body(t.Pg, st.mu, photonCol(st.pg * DEG), "фотон"), photon: true });
        else b.note = "пара держится";
      } else if (st.sub === "scatter") {
        const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
        b.before.push({ v: [Math.tan(st.ph * DEG), 0], m: st.mu, col: photonCol(st.ph * DEG), label: "фотон", photon: true }, { v: [0, 0], m: st.sm, col: T.ortho, label: "частица" });
        if (sols.length) {
          const so = sols[0];
          b.after.push({ ...body(so.Pg, st.mu, photonCol(so.phi), "фотон"), photon: true }, body(so.Pm, st.sm, T.ortho, "частица"));
        } else {
          b.after.push(...b.before);
          b.note = "такого отклонения нет — фотон летит мимо";
        }
      }
      return b;
    }
    let phaseT = 0;
    function drawScene(g2, x, y, w, hh, T, photonCol) {
      const sc = sceneObjects(photonCol, T);
      g2.strokeStyle = T.line;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(x + 8, y + 4);
      g2.lineTo(x + w - 8, y + 4);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText("В пространстве: до и после", x + 10, y + 22);
      const u = phaseT % 4 / 2 - 1;
      const all = sc.before.concat(sc.after);
      let vmax = 1;
      for (const o of all) vmax = Math.max(vmax, Math.hypot(o.v[0], o.v[1]));
      const k = w * 0.42 / vmax, cx = x + w / 2, cy = y + hh / 2 + 8;
      const list = u < 0 ? sc.before : sc.after;
      for (const o of list) {
        const px = cx + o.v[0] * u * k, py = cy - o.v[1] * u * k * 0.6;
        const r = o.photon ? 4 : 4 + 6 * Math.sqrt(o.m);
        if (o.photon) {
          g2.globalAlpha = 0.35;
          g2.fillStyle = o.col;
          g2.beginPath();
          g2.arc(px, py, r * 2.6, 0, 2 * Math.PI);
          g2.fill();
          g2.globalAlpha = 1;
        }
        g2.fillStyle = o.col;
        g2.beginPath();
        g2.arc(px, py, r, 0, 2 * Math.PI);
        g2.fill();
        g2.fillStyle = T.dim;
        g2.font = "12px Spectral, serif";
        g2.fillText(o.label, px + r + 3, py - r);
      }
      g2.fillStyle = T.dim;
      g2.font = "12px Spectral, serif";
      g2.fillText(u < 0 ? "до" : "после" + (sc.note ? ": " + sc.note : ""), x + w - 220, y + 22);
    }
    function msg(g2, x, y, w, hh, T, text) {
      g2.fillStyle = T.warn;
      g2.font = "15px Spectral, serif";
      const words = text.split(" ");
      let line = "", yy = y + hh / 2 - 20;
      for (const wd of words) {
        const t2 = line ? line + " " + wd : wd;
        if (g2.measureText(t2).width > w - 40) {
          g2.fillText(line, x + 20, yy);
          line = wd;
          yy += 20;
        } else line = t2;
      }
      g2.fillText(line, x + 20, yy);
    }
    function reasonText(r, wd) {
      if (r === "sum") return wd > 0 ? "продукты в сумме легче целого — треугольник не замыкается (m₁ + m₂ < M)." : "продукты в сумме тяжелее целого (m₁ + m₂ > M).";
      if (r === "diff") return "одна часть слишком тяжела: |m₁ − m₂| > M.";
      if (r === "reversed") return "один из продуктов ушёл бы назад во времени (E < 0).";
      return "законы сохранения не выполняются.";
    }
    function drawScatter(g2, W, H, T, photonCol) {
      const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
      const box = { x: 0, y: 0, w: W * 0.5, h: H };
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText("Импульсы (pₓ, p_y)", 10, 18);
      const s = Math.min(box.w, H) / (3.2 * Math.max(st.mu, 0.3));
      const ox = box.w * 0.25, oy = H * 0.55;
      const pin = [st.mu * Math.sin(st.ph * DEG), 0];
      arrow2(g2, ox, oy, ox + pin[0] * s, oy, photonCol(st.ph * DEG), 3, "фотон до");
      for (const so of sols) {
        const pg = [so.Pg[1], so.Pg[2]], pm = [so.Pm[1], so.Pm[2]];
        arrow2(g2, ox, oy, ox + pg[0] * s, oy - pg[1] * s, photonCol(so.phi), 2.5, "фотон после");
        arrow2(g2, ox + pg[0] * s, oy - pg[1] * s, ox + (pg[0] + pm[0]) * s, oy - (pg[1] + pm[1]) * s, T.ortho, 2.5, "частица");
      }
      if (!sols.length) msg(g2, 0, 0, box.w, H * 0.6, T, "Отклонение на " + fmt(st.chi, 1) + "° невозможно при этих массах.");
      const bx = W * 0.52, bw = W * 0.45, by = 30, bh = H - 80;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(bx, by, bw, bh);
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral SC, Spectral, serif";
      g2.fillText("Цвет рассеянного фотона φ′ от угла χ", bx, by - 10);
      g2.font = "12px Spectral, serif";
      g2.fillText("χ: 0° … 180°", bx + bw - 80, by + bh + 16);
      g2.fillText("φ′: 0° … 90°", bx + 4, by + 14);
      for (let k = 0; k <= 360; k++) {
        const chi = k / 2;
        for (const so of scatter(st.mu, st.sm, st.ph * DEG, chi * DEG)) {
          g2.fillStyle = photonCol(so.phi);
          g2.fillRect(bx + chi / 180 * bw - 1, by + bh - so.phi / (Math.PI / 2) * bh - 1, 2.5, 2.5);
        }
      }
      g2.strokeStyle = T.accent;
      g2.beginPath();
      g2.moveTo(bx + st.chi / 180 * bw, by);
      g2.lineTo(bx + st.chi / 180 * bw, by + bh);
      g2.stroke();
    }
    let wellCache = null;
    const WELL_T = 120;
    function wells() {
      const key = [st.wg, st.wx, st.wv].join();
      if (!wellCache || wellCache.key !== key) {
        const o = { gamma: st.wg, x0: st.wx, v0: st.wv, T: WELL_T, dt: 0.02 };
        wellCache = { key, a: wellTrajectory(1, o), o: wellTrajectory(-1, o) };
      }
      return wellCache;
    }
    const wellU2 = (x) => -Math.exp(-x * x / 2);
    function drawWell(g2, W, H, T) {
      const { a, o } = wells();
      const split = W * 0.68, bx = 50, bw = split - 70, by = 30, bh = H - 70;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(bx, by + bh / 2);
      g2.lineTo(bx + bw, by + bh / 2);
      g2.moveTo(bx, by);
      g2.lineTo(bx, by + bh);
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("x (положение)", bx + 4, by + 12);
      g2.fillText("время → " + WELL_T, bx + bw - 90, by + bh / 2 - 6);
      const xr = 3.5, X = (t) => bx + t / WELL_T * bw, Yx = (x) => by + bh / 2 - Math.max(-xr, Math.min(xr, x)) / xr * bh / 2;
      g2.setLineDash([3, 5]);
      g2.strokeStyle = T.line;
      for (const yy of [1, -1]) {
        g2.beginPath();
        g2.moveTo(bx, Yx(yy));
        g2.lineTo(bx + bw, Yx(yy));
        g2.stroke();
      }
      g2.setLineDash([]);
      const plot = (tr2, col) => {
        g2.strokeStyle = col;
        g2.lineWidth = 1.8;
        g2.beginPath();
        for (let i = 0; i < tr2.xs.length; i++) {
          const x = tr2.xs[i], Xp = X(tr2.ts[i]), Yp = Yx(x);
          if (i === 0) g2.moveTo(Xp, Yp);
          else g2.lineTo(Xp, Yp);
          if (Math.abs(x) > xr) break;
        }
        g2.stroke();
      };
      plot(o, T.ours);
      plot(a, T.ortho);
      if (a.escaped > 0) {
        const Xe = X(a.escaped);
        g2.strokeStyle = T.ortho;
        g2.setLineDash([2, 4]);
        g2.beginPath();
        g2.moveTo(Xe, by);
        g2.lineTo(Xe, by + bh);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillStyle = T.ortho;
        g2.textAlign = Xe > bx + 160 ? "right" : "left";
        g2.fillText("энергия > 0: вылет", Xe + (Xe > bx + 160 ? -6 : 6), by + 30);
        g2.textAlign = "left";
      }
      const tEnd = Math.max(a.ts[a.ts.length - 1], o.ts[o.ts.length - 1]), tNow = phaseT * 8 % (tEnd + 8);
      const at = (tr2) => {
        const i = Math.min(tr2.ts.length - 1, Math.max(0, Math.round(tNow / (tr2.ts[1] - tr2.ts[0] || 1))));
        return { x: tr2.xs[i], gone: tNow > tr2.ts[tr2.ts.length - 1] };
      };
      g2.strokeStyle = T.accent;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(X(Math.min(WELL_T, tNow)), by);
      g2.lineTo(X(Math.min(WELL_T, tNow)), by + bh);
      g2.stroke();
      g2.font = "14px Spectral, serif";
      g2.fillStyle = T.ortho;
      g2.fillText("— ортогональный мир: излучение раскачивает", bx + 12, by + bh - 28);
      g2.fillStyle = T.ours;
      g2.fillText("— наш мир: излучение успокаивает", bx + 12, by + bh - 8);
      const wx0 = split + 10, ww = W - split - 30, wy0 = by + 30, wh = bh * 0.55, xs = 4;
      const PX = (x) => wx0 + (x + xs) / (2 * xs) * ww, PY = (u) => wy0 + 12 + -u / 1.05 * (wh - 12);
      g2.strokeStyle = T.line;
      g2.lineWidth = 2;
      g2.beginPath();
      for (let i = 0; i <= 200; i++) {
        const x = -xs + 2 * xs * i / 200;
        const px = PX(x), py = PY(wellU2(x));
        if (i) g2.lineTo(px, py);
        else g2.moveTo(px, py);
      }
      g2.stroke();
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("яма U = −D·e^(−x²/2)", wx0, wy0 - 12);
      for (const [tr2, col, dy] of [[a, T.ortho, -9], [o, T.ours, -9]]) {
        const q = at(tr2);
        if (q.gone && Math.abs(q.x) > xs) continue;
        const xx = Math.max(-xs, Math.min(xs, q.x));
        g2.fillStyle = col;
        g2.beginPath();
        g2.arc(PX(xx), PY(wellU2(xx)) + dy, 7, 0, 2 * Math.PI);
        g2.fill();
      }
      const E = (tr2) => {
        const i = Math.min(tr2.ts.length - 1, Math.round(tNow / (tr2.ts[1] - tr2.ts[0] || 1)));
        return 0.5 * tr2.vs[i] ** 2 + wellU2(tr2.xs[i]);
      };
      const ey = wy0 + wh + 40, ebh = bh - wh - 70;
      g2.strokeStyle = T.axis;
      g2.strokeRect(wx0, ey, ww, ebh);
      g2.fillStyle = T.dim;
      g2.fillText("полная энергия (0 — край ямы)", wx0, ey - 8);
      const EY = (e) => ey + ebh - (e + 1) / 1.4 * ebh;
      g2.setLineDash([3, 4]);
      g2.strokeStyle = T.warn;
      g2.beginPath();
      g2.moveTo(wx0, EY(0));
      g2.lineTo(wx0 + ww, EY(0));
      g2.stroke();
      g2.setLineDash([]);
      [[a, T.ortho, 0.3], [o, T.ours, 0.7]].forEach(([tr2, col, fx2]) => {
        const e = Math.max(-1, Math.min(0.4, E(tr2)));
        g2.fillStyle = col;
        g2.fillRect(wx0 + ww * fx2 - 14, Math.min(EY(e), EY(-1)), 28, Math.abs(EY(-1) - EY(e)));
      });
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "emit") {
        const e = emission(1, st.M, st.m, st.mu);
        kids.push(
          e.possible ? facts([
            ["энергия излучателя после", fmt(e.E1, 3), "ortho"],
            ["его скорость", fmt(e.emitterSpeed, 3)],
            ["его кинетическая энергия $K = m - E$", fmt(e.emitterK, 3)],
            ["энергия фотона", fmt(e.E2, 3)],
            ["угол фотона $\\varphi_{\\gamma}$", deg(e.phiGamma)],
            ["скорость фотона", fmt(ray(e.phiGamma).v, 3)]
          ]) : h("p", { class: "model" }, "Невозможно: " + reasonText(e.reason, 1)),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Покоящаяся частица массы M испускает фотон массы $\\mu$ и остаётся частицей массы m. Её энергия падает — а в этом мире энергия падает с ростом скорости. Излучатель не тормозит отдачей, а разгоняется: создание света порождает энергию движения."),
            h("p", null, "Цвет фотона здесь не выбирается: его задаёт кинематика $(\\cos \\varphi_{\\gamma} = E_{\\gamma}/\\mu)$. У нас частица из покоя ничего испустить без потери массы не может.")
          )
        );
      } else if (st.sub === "decay") {
        const o = decay(1, st.M, st.m1, st.m2), u = decay(-1, st.M, st.m1, st.m2);
        kids.push(
          facts([
            ["$m_{1} + m_{2}$", fmt(st.m1 + st.m2, 3)],
            ["M", fmt(st.M, 3)],
            ["у них", o.possible ? "возможен, $v_{1} =$ " + fmt(o.v1, 3) : "невозможен", "ortho"],
            ["у нас", u.possible ? "возможен, $v_{1} =$ " + fmt(u.v1, 3) : "невозможен", "ours"]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Энергии продуктов в обоих мирах одни и те же: $E_{1} = (M^{2} + m_{1}^{2} - m_{2}^{2})/2M$. Разница — в импульсе: у них $p^{2} = m_{1}^{2} - E_{1}^{2}$, у нас $p^{2} = E_{1}^{2} - m_{1}^{2}$. Поэтому у них распад требует, чтобы продукты были в сумме тяжелее целого, а у нас — легче."),
            h("p", null, "Следствие: связанная система в ортогональном мире тяжелее своих частей, дефект массы работает наоборот.")
          )
        );
      } else if (st.sub === "bound") {
        const t = decayWithPhoton(st.M, st.m1, st.m2, st.mu, st.pg * DEG);
        kids.push(
          facts([["M", fmt(st.M, 3)], ["$m_{1} + m_{2}$", fmt(st.m1 + st.m2, 3)], ["масса остатка после фотона", fmt(t.Mr, 3)], ["распад с фотоном", t.possible ? "возможен" : "невозможен", "ortho"]]),
          h("div", { class: "explain" }, h("p", null, "Пара тяжелее суммы частей, и на две части сама не распадётся: треугольник не замыкается. Но если она испустит фотон, многоугольник из трёх сторон может замкнуться — свет освобождает связанные части. Так в этом мире вещество, способное светиться, рискует развалиться."))
        );
      } else if (st.sub === "scatter") {
        const sols = scatter(st.mu, st.sm, st.ph * DEG, st.chi * DEG);
        kids.push(
          facts([["решений при этом $\\chi$", String(sols.length)], ...sols.map((s2, i) => ["$\\varphi'$ решения " + (i + 1), deg(s2.phi) + " $\\cdot  v =$ " + fmt(ray(s2.phi).v, 2)]), ...sols.map((s2, i) => ["скорость частицы " + (i + 1), fmt(s2.vm, 3)])]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Фотон (масса $\\mu$) налетает на покоящуюся частицу вещества (у Игана — luxagen, масса m) и отклоняется на угол $\\chi$. Векторы $(E, p_{x}, p_{y})$ евклидовы, и условие сохранения сводится к $A \\cos \\varphi' + B \\sin \\varphi' = K$. Справа — какие отклонения возможны и какого цвета будет рассеянный свет."),
            h("p", null, "Если фотон тяжелее частицы, у отклонения есть предел — как у тяжёлого шара, налетевшего на лёгкий, — и под малыми углами два решения. Если легче, возможен любой угол, вплоть до отражения назад. В романах Игана наблюдаемый предел отклонения означает, что фотон тяжелее частицы вещества (разбор — у М. Уилдона, 2021).")
          )
        );
      } else {
        const { a, o } = wells(), e0 = 0.5 * st.wv * st.wv + wellU2(st.wx);
        const amp = (tr2) => {
          let m = 0;
          const i0 = Math.floor(tr2.xs.length * 0.9);
          for (let i = i0; i < tr2.xs.length; i++) m = Math.max(m, Math.abs(tr2.xs[i]));
          return m;
        };
        kids.push(
          facts([
            ["начальная энергия", fmt(e0, 3) + (e0 >= 0 ? " — уже не связана" : "")],
            ["у них частица вылетела при t", a.escaped > 0 ? fmt(a.escaped, 1) : e0 < 0 && st.wx === 0 && st.wv === 0 ? "никогда: покой на дне — равновесие" : "не за " + WELL_T, "ortho"],
            ["у них: оценка $t \\approx  (2/\\gamma)\\ln(1{,}8/x_{0})$", st.wx > 0 && st.wv === 0 && st.wx < 1.8 ? fmt(Math.log(1.8 / st.wx) * 2 / st.wg, 1) : "—"],
            ["у нас: размах к концу", fmt(amp(o), 4), "ours"]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Классическая частица качается в потенциальной яме и излучает. У нас излучение уносит энергию — колебания затухают. У них испускание света увеличивает кинетическую энергию — размах растёт, и частица вылетает из ямы."),
            h("p", null, "Размах у них растёт как $e^{\\gamma t/2}$ — как и затухает у нас; частица уходит, когда размах дорастает примерно до 1,8 ширины ямы. Поэтому чем сильнее излучение, тем быстрее вылет; а частица, покоящаяся точно на дне, не излучает и остаётся — но это неустойчивое равновесие: любое отклонение растёт. Справа — шарики в яме и их полная энергия: у них она поднимается к краю ямы, у нас опускается ко дну."),
            h("p", { class: "model" }, "Модель: «радиационный» член $\\pm \\gamma\\cdot \\dot x$ вместо настоящей теории излучения, яма гауссова глубины 1 и ширины 1. У Игана твёрдое вещество спасает квантовая механика (вкладка «Вещество»); классика этого не исправляет.")
          )
        );
      }
      L.right.replaceChildren(...kids);
    }
    return {
      id: "collide",
      title: "Удары",
      hint: "Законы сохранения как многоугольники",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
        cancelAnimationFrame(sceneRaf);
        const loop = (now) => {
          phaseT = now / 1e3;
          draw();
          sceneRaf = requestAnimationFrame(loop);
        };
        sceneRaf = requestAnimationFrame(loop);
      },
      deactivate() {
        cancelAnimationFrame(sceneRaf);
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF7, s);
        if (!USE[st.sub]) st.sub = "emit";
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/gravity.js
  var f = (sigma, M2, r) => sigma > 0 ? 1 + 2 * M2 / r : 1 - 2 * M2 / r;
  function accelR(sigma, M2, L, r) {
    if (sigma > 0) return L * L * (r + 3 * M2) / r ** 4 - M2 / (r * r);
    return L * L / r ** 3 - 3 * M2 * L * L / r ** 4 - M2 / (r * r);
  }
  function initial(sigma, M2, r, v, alpha) {
    const F = f(sigma, M2, r);
    if (sigma > 0) {
      const th = Math.atan(v), c2 = Math.cos(th), s2 = Math.sin(th);
      return { r, phi: 0, t: 0, rd: Math.sqrt(F) * s2 * Math.cos(alpha), E: Math.sqrt(F) * c2, L: r * s2 * Math.sin(alpha) };
    }
    const eta = Math.atanh(Math.min(0.999999, v)), c = Math.cosh(eta), s = Math.sinh(eta);
    return { r, phi: 0, t: 0, rd: Math.sqrt(Math.max(F, 0)) * s * Math.cos(alpha), E: Math.sqrt(Math.max(F, 0)) * c, L: r * s * Math.sin(alpha) };
  }
  function orbit(sigma, M2, st0, opts = {}) {
    const maxTau = opts.maxTau || 400, rMax = opts.rMax || 200, maxSteps = opts.maxSteps || 6e4;
    let { r, phi, t, rd } = st0;
    const { E, L } = st0;
    const pts = [{ r, phi, t, tau: 0 }];
    let tau = 0, end = "time", minR = r, steps = 0;
    const deriv = (r_, rd_) => ({ dr: rd_, drd: accelR(sigma, M2, L, r_), dphi: L / (r_ * r_), dt: E / f(sigma, M2, r_) });
    while (tau < maxTau && steps < maxSteps) {
      const h2 = Math.min(opts.step || 0.05, 0.02 * r * r / (Math.abs(L) + 1e-9 + r * Math.abs(rd) + r), 0.05 * r);
      const k1 = deriv(r, rd);
      const k2 = deriv(r + k1.dr * h2 / 2, rd + k1.drd * h2 / 2);
      const k3 = deriv(r + k2.dr * h2 / 2, rd + k2.drd * h2 / 2);
      const k4 = deriv(r + k3.dr * h2, rd + k3.drd * h2);
      r += h2 * (k1.dr + 2 * k2.dr + 2 * k3.dr + k4.dr) / 6;
      rd += h2 * (k1.drd + 2 * k2.drd + 2 * k3.drd + k4.drd) / 6;
      phi += h2 * (k1.dphi + 2 * k2.dphi + 2 * k3.dphi + k4.dphi) / 6;
      t += h2 * (k1.dt + 2 * k2.dt + 2 * k3.dt + k4.dt) / 6;
      tau += h2;
      steps++;
      minR = Math.min(minR, r);
      if (sigma < 0 && r <= 2 * M2 * 1.0005) {
        end = "horizon";
        pts.push({ r: 2 * M2, phi, t, tau });
        break;
      }
      if (r > rMax) {
        end = "escape";
        pts.push({ r, phi, t, tau });
        break;
      }
      if (r < 1e-3) {
        end = "center";
        break;
      }
      if (steps % (opts.every || 4) === 0) pts.push({ r, phi, t, tau });
    }
    return { pts, end, minR, tau, t, E, L };
  }
  function circularSpeed(sigma, M2, R) {
    if (sigma > 0) return Math.sqrt(M2 / (R + 2 * M2));
    return R > 3 * M2 ? Math.sqrt(M2 / (R - 2 * M2)) : NaN;
  }
  var escapeSpeed = (M2, r) => Math.sqrt(2 * M2 / r);
  var clockRate = (sigma, M2, r) => Math.sqrt(Math.max(0, f(sigma, M2, r)));
  function flyby(sigma, M2, vInf, b, r0 = 120) {
    let E, L;
    if (sigma > 0) {
      const th = Math.atan(vInf);
      E = Math.cos(th);
      L = b * Math.sin(th);
    } else {
      const eta = Math.atanh(Math.min(0.999999, vInf));
      E = Math.cosh(eta);
      L = b * Math.sinh(eta);
    }
    const F = f(sigma, M2, r0);
    const q = sigma > 0 ? (1 - L * L / (r0 * r0)) * F - E * E : E * E - (1 + L * L / (r0 * r0)) * F;
    const rd = -Math.sqrt(Math.max(0, q));
    const phi0 = Math.PI + Math.asin(Math.min(1, b / r0));
    const res = orbit(sigma, M2, { r: r0, phi: phi0, t: 0, rd, E, L }, { maxTau: 4e3, rMax: r0 * 1.05, every: 2, step: 0.2 });
    const n = res.pts.length;
    let defl = NaN;
    if (res.end === "escape" && n > 2) {
      const a = res.pts[n - 2], z = res.pts[n - 1];
      const dx = z.r * Math.cos(z.phi) - a.r * Math.cos(a.phi), dy = z.r * Math.sin(z.phi) - a.r * Math.sin(a.phi);
      defl = Math.atan2(dy, dx);
    }
    return { ...res, deflection: defl, E, L };
  }

  // src/core/thermo.js
  function particleT(sigma, E, m = 1) {
    if (sigma > 0) return E * (m * m - E * E) / (m * m - 2 * E * E);
    return E * (E * E - m * m) / (2 * E * E - m * m);
  }
  var NQ = 400;
  function gasMeanEnergy(beta, m = 1) {
    let num = 0, den = 0, mx = -Infinity;
    const vals = [];
    for (let i = 0; i < NQ; i++) {
      const u = (i + 0.5) / NQ * Math.PI / 2, s = Math.sin(u), c = Math.cos(u);
      const lw = -beta * m * c;
      vals.push([s, c, lw]);
      if (lw > mx) mx = lw;
    }
    for (const [s, c, lw] of vals) {
      const w = s * s * c * Math.exp(lw - mx);
      num += w * c;
      den += w;
    }
    return m * num / den;
  }
  function betaOfEnergy(e, m = 1) {
    const x = e / m;
    if (x <= 0) return Infinity;
    if (x >= 1) return -Infinity;
    let lo = -2e3, hi = 2e3;
    for (let k = 0; k < 200; k++) {
      const mid = (lo + hi) / 2;
      if (gasMeanEnergy(mid, m) > e) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  var ZERO_BETA_ENERGY = 3 * Math.PI / 16;
  function planckI(omega, T, wm = 1) {
    if (omega <= 0 || omega >= wm || T <= 0) return 0;
    return omega * (wm * wm - omega * omega) / Math.expm1(omega / T);
  }
  function classicalI(omega, T, wm = 1) {
    return omega >= wm || T <= 0 ? 0 : T * (wm * wm - omega * omega);
  }
  function gaussRand(R) {
    let u = 0, v = 0;
    while (u === 0) u = R();
    while (v === 0) v = R();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  function makeGas(n, speed, R, spread = 0.15) {
    const g2 = new Float64Array(n * 4);
    for (let i = 0; i < n; i++) {
      const v = Math.max(0, speed * (1 + spread * gaussRand(R)));
      const th = Math.atan(v);
      let x = gaussRand(R), y = gaussRand(R), z = gaussRand(R);
      const l = Math.hypot(x, y, z) || 1;
      g2[4 * i] = Math.cos(th);
      g2[4 * i + 1] = Math.sin(th) * x / l;
      g2[4 * i + 2] = Math.sin(th) * y / l;
      g2[4 * i + 3] = Math.sin(th) * z / l;
    }
    return g2;
  }
  function collide(a, i, b, j, R) {
    if (a === b && i === j) return false;
    const P2 = [a[4 * i] + b[4 * j], a[4 * i + 1] + b[4 * j + 1], a[4 * i + 2] + b[4 * j + 2], a[4 * i + 3] + b[4 * j + 3]];
    const D = [(a[4 * i] - b[4 * j]) / 2, (a[4 * i + 1] - b[4 * j + 1]) / 2, (a[4 * i + 2] - b[4 * j + 2]) / 2, (a[4 * i + 3] - b[4 * j + 3]) / 2];
    const dl = Math.hypot(...D);
    const pl = Math.hypot(...P2);
    if (pl < 1e-12 || dl < 1e-15) return false;
    const ph = P2.map((x) => x / pl);
    for (let tries = 0; tries < 6; tries++) {
      const w = [gaussRand(R), gaussRand(R), gaussRand(R), gaussRand(R)];
      const d = w[0] * ph[0] + w[1] * ph[1] + w[2] * ph[2] + w[3] * ph[3];
      for (let k = 0; k < 4; k++) w[k] -= d * ph[k];
      const wl = Math.hypot(...w);
      if (wl < 1e-12) continue;
      const Dn = w.map((x) => x / wl * dl);
      const e1 = P2[0] / 2 + Dn[0], e2 = P2[0] / 2 - Dn[0];
      if (e1 <= 0 || e2 <= 0) continue;
      for (let k = 0; k < 4; k++) {
        a[4 * i + k] = P2[k] / 2 + Dn[k];
        b[4 * j + k] = P2[k] / 2 - Dn[k];
      }
      return true;
    }
    return false;
  }
  function meanEnergy(g2) {
    let s = 0;
    const n = g2.length / 4;
    for (let i = 0; i < n; i++) s += g2[4 * i];
    return s / n;
  }
  function stepGases(A, B, R, nIn, nX) {
    const na = A.length / 4, nb = B.length / 4;
    for (let k = 0; k < nIn; k++) {
      collide(A, Math.floor(R() * na), A, Math.floor(R() * na), R);
      collide(B, Math.floor(R() * nb), B, Math.floor(R() * nb), R);
    }
    for (let k = 0; k < nX; k++) collide(A, Math.floor(R() * na), B, Math.floor(R() * nb), R);
  }

  // src/core/solids.js
  var TWO_PI = 2 * Math.PI;
  var BEST_SPACING = Math.sqrt(1.5);
  function pairU(sigma, r) {
    return sigma > 0 ? -Math.cos(TWO_PI * r) / r / TWO_PI : 1 / r / TWO_PI;
  }
  var EDGE = 0.35;
  function fccRadii(d, R) {
    const a = d * Math.SQRT2, half = a / 2, n = Math.ceil(R / half) + 1, out = [];
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (let k = -n; k <= n; k++) {
      if ((i + j + k & 1) !== 0) continue;
      if (!i && !j && !k) continue;
      const r = half * Math.sqrt(i * i + j * j + k * k);
      if (r <= R + 8 * EDGE) out.push(r);
    }
    return out;
  }
  function clusterDepth(d, R, sigma = 1) {
    let s = 0;
    for (const r of fccRadii(d, R)) s += pairU(sigma, r) / (1 + Math.exp((r - R) / EDGE));
    return -s;
  }
  function scanSpacing(R, d02 = 0.7, d1 = 2, n = 120) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const d = d02 + (d1 - d02) * i / n;
      out.push([d, clusterDepth(d, R)]);
    }
    return out;
  }
  var CREST_X = 4.493409;
  var WELL_TOP = -Math.sin(CREST_X) / CREST_X;
  var omegaOsc = (D, m) => Math.sqrt(D / (3 * m));
  var wellU = (D, r) => r < CREST_X ? r < 1e-9 ? -D : -D * Math.sin(r) / r : WELL_TOP * D;
  function radial(D, m, l, n, rmax) {
    const h2 = rmax / (n + 1), d = new Float64Array(n), off = -1 / (2 * m * h2 * h2);
    for (let i = 0; i < n; i++) {
      const r = (i + 1) * h2;
      d[i] = 1 / (m * h2 * h2) + l * (l + 1) / (2 * m * r * r) + wellU(D, r);
    }
    return { d, off, off2: off * off, h: h2 };
  }
  function countBelow(T, x) {
    let c = 0, q = T.d[0] - x;
    if (q < 0) c++;
    for (let i = 1; i < T.d.length; i++) {
      q = T.d[i] - x - T.off2 / (Math.abs(q) < 1e-300 ? 1e-300 : q);
      if (q < 0) c++;
    }
    return c;
  }
  function kth(T, k, lo, hi) {
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      if (countBelow(T, m) > k) hi = m;
      else lo = m;
    }
    return (lo + hi) / 2;
  }
  var RMAX = (D, m) => CREST_X + 8 / Math.sqrt(Math.max(1e-3, 2 * m * 0.05 * D));
  function levelsL(D, m, l, n = 360) {
    const T = radial(D, m, l, n, RMAX(D, m)), top = WELL_TOP * D;
    const c = countBelow(T, top), out = [];
    for (let k = 0; k < c; k++) out.push(kth(T, k, -D - 1, top));
    return out;
  }
  function groundWindow(D, m) {
    const top = WELL_TOP * D, l0 = levelsL(D, m, 0), l1 = levelsL(D, m, 1);
    if (!l0.length) return { top, l0, l1, E0: null };
    const E0 = l0[0], up = l1.find((E) => E > E0);
    return { top, l0, l1, E0, gap: up === void 0 ? null : up - E0, toCrest: top - E0 };
  }
  function classify(D, m, n = 160) {
    const rmax = RMAX(D, m), top = WELL_TOP * D;
    const T0 = radial(D, m, 0, n, rmax);
    if (countBelow(T0, top) === 0) return 0;
    const E0 = kth(T0, 0, -D - 1, top);
    if (top - E0 <= 1) return 1;
    const T1 = radial(D, m, 1, n, rmax);
    const c = countBelow(T1, Math.min(top, E0 + 1)) - countBelow(T1, E0);
    return c > 0 ? 1 : 2;
  }
  function eigvec(T, E) {
    const n = T.d.length, off = T.off, sh = E + 1e-9 * Math.max(1, Math.abs(E));
    let x = new Float64Array(n).fill(1), y = new Float64Array(n);
    const c = new Float64Array(n), dd = new Float64Array(n);
    for (let it = 0; it < 3; it++) {
      let b = T.d[0] - sh;
      if (Math.abs(b) < 1e-300) b = 1e-300;
      c[0] = off / b;
      dd[0] = x[0] / b;
      for (let i = 1; i < n; i++) {
        let bi = T.d[i] - sh - off * c[i - 1];
        if (Math.abs(bi) < 1e-300) bi = 1e-300;
        c[i] = off / bi;
        dd[i] = (x[i] - off * dd[i - 1]) / bi;
      }
      y[n - 1] = dd[n - 1];
      for (let i = n - 2; i >= 0; i--) y[i] = dd[i] - c[i] * y[i + 1];
      let nr = 0;
      for (let i = 0; i < n; i++) nr += y[i] * y[i];
      nr = Math.sqrt(nr * T.h) || 1;
      for (let i = 0; i < n; i++) x[i] = y[i] / nr;
    }
    return x;
  }
  function spectrumFull(D, m, lMax = 80, n = 640) {
    const rmax = Math.max(RMAX(D, m), 24), top = WELL_TOP * D, out = [];
    let h2 = 0;
    for (let l = 0; l <= lMax; l++) {
      const T = radial(D, m, l, n, rmax);
      h2 = T.h;
      const cb = countBelow(T, top), cc = countBelow(T, top + 1);
      if (!cb) break;
      for (let k = 0; k < cc; k++) {
        const E = kth(T, k, -D - 1, top + 1);
        out.push({ n: k, l, E, free: k >= cb, u: eigvec(T, E) });
      }
    }
    out.sort((a, b) => a.E - b.E);
    return { states: out, h: h2, top, D, m };
  }
  var photonFactor = (eps) => eps <= 0 || eps > 1 ? 0 : Math.sqrt(1 - eps * eps) * (2 * eps * eps + 1) / 3;
  var angular = (l, l2) => l2 === l + 1 ? (l + 1) / (2 * l + 1) : l / (2 * l + 1);
  function radialDipole(a, b, h2) {
    let s = 0;
    const ua = a.u, ub = b.u;
    for (let i = 0; i < ua.length; i++) s += ua[i] * ub[i] * (i + 1) * h2;
    return s * h2;
  }
  function transitionRates(full) {
    const S3 = full.states, out = /* @__PURE__ */ new Map();
    for (let i = 0; i < S3.length; i++) {
      const a = S3[i];
      if (a.free) continue;
      const list = [];
      for (let j = i + 1; j < S3.length; j++) {
        const b = S3[j], eps = b.E - a.E;
        if (eps > 1) break;
        if (eps <= 0 || b.l !== a.l + 1 && b.l !== a.l - 1) continue;
        const d = radialDipole(a, b, full.h), g2 = d * d * angular(a.l, b.l) * photonFactor(eps);
        if (g2 > 0) list.push({ j, rate: g2, eps });
      }
      out.set(i, list);
    }
    return out;
  }
  function escapeStats(full, rates) {
    const S3 = full.states, P2 = new Float64Array(S3.length), Nph = new Float64Array(S3.length), tot = new Float64Array(S3.length);
    for (let i = S3.length - 1; i >= 0; i--) {
      if (S3[i].free) {
        P2[i] = 1;
        continue;
      }
      const list = rates.get(i) || [];
      let G = 0;
      for (const t of list) G += t.rate;
      tot[i] = G;
      if (G <= 0) {
        P2[i] = 0;
        continue;
      }
      let p = 0, nn = 0;
      for (const t of list) {
        p += t.rate / G * P2[t.j];
        nn += t.rate / G * (1 + Nph[t.j]);
      }
      P2[i] = p;
      Nph[i] = nn;
    }
    return { P: P2, Nph, total: tot };
  }
  function climbWeighted(full, rates, R, start = 0) {
    const S3 = full.states;
    let i = Math.min(start, S3.length - 1);
    while (i > 0 && S3[i].free) i--;
    const path = [i], photons = [];
    for (let k = 0; k < 4e3; k++) {
      const list = rates.get(i) || [];
      let G = 0;
      for (const t of list) G += t.rate;
      if (G <= 0) return { path, end: "stuck", photons };
      let r = R() * G, pick = list[list.length - 1];
      for (const t of list) {
        r -= t.rate;
        if (r <= 0) {
          pick = t;
          break;
        }
      }
      photons.push(pick.eps);
      i = pick.j;
      path.push(i);
      if (S3[i].free) return { path, end: "free", photons };
    }
    return { path, end: "stuck", photons };
  }

  // src/core/arrows.js
  function makeRings(N, mu, g2, R) {
    const mA = new Uint8Array(N), mB = new Uint8Array(N), br = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      mA[i] = R() < mu ? 1 : 0;
      mB[i] = R() < mu ? 1 : 0;
      br[i] = R() < g2 ? 1 : 0;
    }
    return { N, mA, mB, br };
  }
  function stepBall(rg, ring, site) {
    const flip = (ring ? rg.mB : rg.mA)[site];
    const r22 = rg.br[site] ? 1 - ring : ring;
    return { ring: r22, site: (site + 1) % rg.N, flip };
  }
  function trajectories(rg, T) {
    const n = 2 * rg.N, ring = [], site = [], par = [];
    let r = new Uint8Array(n), s = new Int32Array(n), p = new Uint8Array(n);
    for (let b = 0; b < n; b++) {
      r[b] = b < rg.N ? 0 : 1;
      s[b] = b % rg.N;
    }
    ring.push(r);
    site.push(s);
    par.push(p);
    for (let t = 0; t < T; t++) {
      const r22 = new Uint8Array(n), s2 = new Int32Array(n), p2 = new Uint8Array(n);
      for (let b = 0; b < n; b++) {
        const o = stepBall(rg, r[b], s[b]);
        r22[b] = o.ring;
        s2[b] = o.site;
        p2[b] = p[b] ^ o.flip;
      }
      ring.push(r22);
      site.push(s2);
      par.push(p2);
      r = r22;
      s = s2;
      p = p2;
    }
    return { ring, site, par, T };
  }
  function solve(tr2, N, cond, R) {
    const n = 2 * N, c0 = new Uint8Array(n), T = tr2.T;
    let conflicts = 0, both = 0;
    for (let b = 0; b < n; b++) {
      const wantA = (cond === "A" || cond === "AB") && tr2.ring[0][b] === 0;
      const wantB = (cond === "B" || cond === "AB") && tr2.ring[T][b] === 1;
      const pB = tr2.par[T][b];
      if (wantA && wantB) {
        both++;
        if (pB) {
          conflicts++;
          c0[b] = R() < 0.5 ? 0 : 1;
        } else c0[b] = 0;
      } else if (wantA) c0[b] = 0;
      else if (wantB) c0[b] = pB;
      else c0[b] = R() < 0.5 ? 1 : 0;
    }
    return { c0, conflicts, both };
  }
  var H2 = (w) => w <= 0 || w >= 1 ? 0 : -(w * Math.log2(w) + (1 - w) * Math.log2(1 - w));
  function series(tr2, c0, N) {
    const out = [];
    for (let t = 0; t <= tr2.T; t++) {
      let wa = 0, na = 0, wb = 0, nb = 0;
      const r = tr2.ring[t], p = tr2.par[t];
      for (let b = 0; b < 2 * N; b++) {
        const white = (c0[b] ^ p[b]) === 0;
        if (r[b]) {
          nb++;
          if (white) wb++;
        } else {
          na++;
          if (white) wa++;
        }
      }
      const A = na ? wa / na : 0.5, B = nb ? wb / nb : 0.5;
      out.push({ t, A, B, HA: H2(A), HB: H2(B), nA: na });
    }
    return out;
  }
  var kacWhite = (mu, t) => (1 + Math.pow(1 - 2 * mu, t)) / 2;
  var expectedConflicts = (g2, T) => 0.25 * (1 - Math.pow(1 - 2 * g2, T));

  // src/core/bvp.js
  function modeLaw(sigma, k, T) {
    const q = sigma > 0 ? 1 - k * k : -(k * k + 1);
    if (q > 1e-12) {
      const nu = Math.sqrt(q), d = Math.sin(nu * T);
      return { kind: "osc", nu, div: d, f: (s) => Math.sin(nu * s) / d, amp: 1 / Math.abs(d) };
    }
    if (q < -1e-12) {
      const ka = Math.sqrt(-q), d = Math.sinh(ka * T);
      return { kind: "exp", nu: ka, div: d, f: (s) => ka * T > 700 ? Math.exp(ka * (s - T)) : Math.sinh(ka * s) / d, amp: 1 };
    }
    return { kind: "lin", nu: 0, div: T, f: (s) => s / T, amp: 1 };
  }
  function modeLawOurs(k, T) {
    const nu = Math.sqrt(k * k + 1), d = Math.sin(nu * T);
    return { kind: "osc", nu, div: d, f: (s) => Math.sin(nu * s) / d, amp: 1 / Math.abs(d) };
  }
  var law = (sigma, k, T) => sigma > 0 ? modeLaw(1, k, T) : modeLawOurs(k, T);
  function solve2(sigma, a0, aT, L, T, nt) {
    const N = a0.length;
    const r0 = Float64Array.from(a0), i0 = new Float64Array(N), rT = Float64Array.from(aT), iT = new Float64Array(N);
    fft1(r0, i0, false);
    fft1(rT, iT, false);
    const laws = [];
    for (let j = 0; j < N; j++) {
      const n = j < N / 2 ? j : j - N;
      laws.push(law(sigma, 2 * Math.PI * n / L, T));
    }
    const rows = [], re = new Float64Array(N), im = new Float64Array(N);
    for (let it = 0; it <= nt; it++) {
      const t = T * it / nt;
      for (let j = 0; j < N; j++) {
        const a = laws[j].f(T - t), b = laws[j].f(t);
        re[j] = r0[j] * a + rT[j] * b;
        im[j] = i0[j] * a + iT[j] * b;
      }
      fft1(re, im, true);
      rows.push(Float64Array.from(re));
    }
    let ampMax = 0;
    for (const l of laws) ampMax = Math.max(ampMax, l.amp);
    return { rows, laws, ampMax };
  }
  function packet(N, L, x0, w, k0, amp = 1) {
    const out = new Float64Array(N);
    for (let i = 0; i < N; i++) {
      let d = i * L / N - x0;
      d -= L * Math.round(d / L);
      out[i] = amp * Math.exp(-d * d / (2 * w * w)) * Math.cos(k0 * d);
    }
    return out;
  }
  function noise(N, R, amp = 1) {
    const out = new Float64Array(N);
    for (let i = 0; i < N; i++) out[i] = amp * (2 * R() - 1);
    return out;
  }
  function maxAmp(sigma, N, L, T) {
    let m = 0;
    for (let j = 0; j <= N / 2; j++) {
      const k = 2 * Math.PI * j / L;
      m = Math.max(m, (sigma > 0 ? modeLaw(1, k, T) : modeLawOurs(k, T)).amp);
    }
    return m;
  }

  // src/core/life.js
  function modeDensity(sigma, eps) {
    if (!(eps > 0)) return 0;
    if (sigma > 0) return eps >= 1 ? 0 : 2 * eps * Math.sqrt(1 - eps * eps);
    return eps * eps;
  }
  function occupation(eps, T) {
    if (!(T > 0)) return 0;
    const x = eps / T;
    return x > 700 ? 0 : 1 / Math.expm1(x);
  }
  function dfdt(sigma, f2, eps, n, A0 = 1, gamma2 = 0) {
    const A = A0 * modeDensity(sigma, eps);
    const up = sigma > 0 ? A * (n + 1) : A * n, down = sigma > 0 ? A * n : A * (n + 1);
    return up * (1 - f2) - down * f2 - gamma2 * f2;
  }
  function steady(sigma, eps, n, A0 = 1, gamma2 = 0) {
    const A = A0 * modeDensity(sigma, eps);
    const up = sigma > 0 ? A * (n + 1) : A * n, down = sigma > 0 ? A * n : A * (n + 1);
    const s = up + down + gamma2;
    return s > 0 ? up / s : 0;
  }
  function skyT(t, o) {
    const P2 = o.P || 10, ph = (t % P2 + P2) % P2 / P2, d = o.dayFrac ?? 0.5, w = 0.04;
    const s = (x) => 1 / (1 + Math.exp(-x / w));
    const day = s(ph) * s(d - ph) + s(ph - 1);
    return { T: o.Tnight + (o.Tday - o.Tnight) * day, day };
  }
  function leafHistory(sigma, o) {
    const days = o.days || 4, P2 = o.P || 10, dt = o.dt || 0.02, n = Math.round(days * P2 / dt);
    const ts = new Float64Array(n + 1), fs = new Float64Array(n + 1), food = new Float64Array(n + 1), dayA = new Float64Array(n + 1);
    let f2 = o.f0 ?? 0, acc = 0;
    const rhs2 = (t, x) => dfdt(sigma, x, o.eps, occupation(o.eps, skyT(t, o).T), o.A0 ?? 1, o.gamma ?? 0);
    for (let i = 0; i <= n; i++) {
      const t = i * dt;
      ts[i] = t;
      fs[i] = f2;
      food[i] = acc;
      dayA[i] = skyT(t, o).day;
      if (i === n) break;
      const k1 = rhs2(t, f2), k2 = rhs2(t + dt / 2, f2 + dt / 2 * k1), k3 = rhs2(t + dt / 2, f2 + dt / 2 * k2), k4 = rhs2(t + dt, f2 + dt * k3);
      const f22 = Math.min(1, Math.max(0, f2 + dt / 6 * (k1 + 2 * k2 + 2 * k3 + k4)));
      acc += (o.gamma ?? 0) * 0.5 * (f2 + f22) * o.eps * dt;
      f2 = f22;
    }
    return { ts, f: fs, food, day: dayA };
  }
  function dailyFood(sigma, o) {
    const h2 = leafHistory(sigma, { ...o, days: o.days || 5 });
    const P2 = o.P || 10, n = h2.ts.length - 1, dt = h2.ts[1] - h2.ts[0], k = Math.round(P2 / dt);
    return h2.food[n] - h2.food[n - k];
  }
  function bestEps(sigma, o) {
    let best = 0, be = 0.5;
    for (let i = 1; i < 40; i++) {
      const e = i / 40;
      const v = dailyFood(sigma, { ...o, eps: e, days: 3 });
      if (v > best) {
        best = v;
        be = e;
      }
    }
    let lo = Math.max(0.01, be - 0.03), hi = Math.min(0.999, be + 0.03);
    for (let it = 0; it < 30; it++) {
      const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
      if (dailyFood(sigma, { ...o, eps: m1, days: 3 }) < dailyFood(sigma, { ...o, eps: m2, days: 3 })) lo = m1;
      else hi = m2;
    }
    return 0.5 * (lo + hi);
  }

  // src/core/molecule.js
  function eigSym(Ain, n) {
    const A = Float64Array.from(Ain), V = new Float64Array(n * n);
    for (let i = 0; i < n; i++) V[i * n + i] = 1;
    for (let sweep = 0; sweep < 60; sweep++) {
      let off = 0;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += A[p * n + q] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        const apq = A[p * n + q];
        if (Math.abs(apq) < 1e-300) continue;
        const th = (A[q * n + q] - A[p * n + p]) / (2 * apq), t = Math.sign(th || 1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) {
          const akp = A[k * n + p], akq = A[k * n + q];
          A[k * n + p] = c * akp - s * akq;
          A[k * n + q] = s * akp + c * akq;
        }
        for (let k = 0; k < n; k++) {
          const apk = A[p * n + k], aqk = A[q * n + k];
          A[p * n + k] = c * apk - s * aqk;
          A[q * n + k] = s * apk + c * aqk;
        }
        for (let k = 0; k < n; k++) {
          const vkp = V[k * n + p], vkq = V[k * n + q];
          V[k * n + p] = c * vkp - s * vkq;
          V[k * n + q] = s * vkp + c * vkq;
        }
      }
    }
    const vals = Array.from({ length: n }, (_, i) => A[i * n + i]);
    const order = vals.map((_, i) => i).sort((a, b) => vals[a] - vals[b]);
    return { vals: order.map((i) => vals[i]), vecs: order.map((i) => Float64Array.from({ length: n }, (_, k) => V[k * n + i])) };
  }
  function graph(kind, size) {
    const nodes = [], bonds = [];
    if (kind === "sheet") {
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) nodes.push([x / Math.max(1, size - 1), y / Math.max(1, size - 1)]);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const i = y * size + x;
        if (x + 1 < size) bonds.push([i, i + 1]);
        if (y + 1 < size) bonds.push([i, i + size]);
      }
    } else {
      for (let i = 0; i < size; i++) nodes.push(kind === "ring" ? [0.5 + 0.5 * Math.cos(2 * Math.PI * i / size), 0.5 + 0.5 * Math.sin(2 * Math.PI * i / size)] : [i / Math.max(1, size - 1), 0.5]);
      for (let i = 0; i + 1 < size; i++) bonds.push([i, i + 1]);
      if (kind === "ring" && size > 2) bonds.push([size - 1, 0]);
    }
    return { nodes, bonds };
  }
  function normalModes(kind, size, wb, disorder = 0, seed = 1) {
    const { nodes, bonds } = graph(kind, size), n = nodes.length, R = rng(seed);
    const mass = Float64Array.from({ length: n }, () => 1 + disorder * (2 * R() - 1));
    const K = new Float64Array(n * n);
    for (const [a, b] of bonds) {
      K[a * n + a] += 1;
      K[b * n + b] += 1;
      K[a * n + b] -= 1;
      K[b * n + a] -= 1;
    }
    const D = new Float64Array(n * n);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) D[i * n + j] = wb * wb * K[i * n + j] / Math.sqrt(mass[i] * mass[j]);
    const { vals, vecs } = eigSym(D, n);
    const omega = [], modes = [];
    vals.forEach((v, i) => {
      if (v > 1e-9 * wb * wb) {
        omega.push(Math.sqrt(v));
        modes.push(vecs[i].map((x, k) => x / Math.sqrt(mass[k])));
      }
    });
    return { omega, modes, n, nodes, bonds, mass };
  }
  function assess(m, tol = 1e-6) {
    const w = m.omega, soft = w.length ? w[0] : Infinity;
    let channels = 0, minGap = Infinity;
    const distinct = [];
    for (const x of w) if (!distinct.length || x - distinct[distinct.length - 1] > tol) distinct.push(x);
    for (let i = 0; i < distinct.length; i++) for (let j = 0; j < i; j++) {
      const d = distinct[i] - distinct[j];
      if (d <= 1) channels++;
    }
    for (let i = 1; i < distinct.length; i++) minGap = Math.min(minGap, distinct[i] - distinct[i - 1]);
    return { soft, groundStable: soft > 1, channels, distinct: distinct.length, minGap, modes: w.length };
  }
  function maxSize(kind, wb) {
    if (wb <= 0.5) return 1;
    const a = Math.asin(Math.min(1, 1 / (2 * wb)));
    if (kind === "ring") return Math.floor(Math.PI / a - 1e-9);
    return Math.floor(Math.PI / (2 * a) - 1e-9);
  }
  function atomsAtMax(kind, wb) {
    const s = maxSize(kind, wb);
    return kind === "sheet" ? s * s : s;
  }

  // src/ui/modes/riddles.js
  var r2 = (x) => Math.round(x * 100) / 100;
  function makeRiddles(seed) {
    const R = rng(seed);
    const pick = (a, b2) => r2(a + (b2 - a) * R());
    const b = band();
    const vr = ray(b.red).v, vv = ray(b.violet).v;
    const list = [];
    {
      const vt = pick(0.05, 0.4), alpha = vt * (1 / vr - 1 / vv);
      list.push({
        id: "trail",
        mode: "Небо",
        q: `Звезда оставила на небе цветовой след длиной $${tn(alpha / DEG, 2)}^\\circ$. Красный край полосы идёт со скоростью ${fmt(vr, 3)}, фиолетовый — ${fmt(vv, 3)}. Какова поперечная скорость звезды?`,
        ans: vt,
        tol: 0.02,
        how: `$\\alpha \\approx  v\\perp \\cdot (1/v_{\\text{кр}} - 1/v_{\\text{фиол}})$, откуда $v\\perp  = ${tn(alpha, 4)}/(${tn(1 / vr, 3)} - ${tn(1 / vv, 3)}) = ${tn(vt, 3)}$. Расстояние не нужно.`,
        trail: { alpha, vr, vv }
      });
    }
    {
      const v1 = pick(0.3, 0.9), v2 = pick(0.3, 0.9), v = addVelocities(1, v1, v2);
      list.push({
        id: "add",
        mode: "Линии",
        q: `Корабль А летит от дома со скоростью ${fmt(v1, 2)}. С него вперёд запускают зонд Б со скоростью ${fmt(v2, 2)} относительно А. С какой скоростью Б удаляется от дома? (Если бесконечно — введите 0; если обращён — отрицательное число.)`,
        ans: v === Infinity ? 0 : v,
        tol: 0.02,
        how: `$v = (v_{1} + v_{2})/(1 - v_{1}v_{2}) = ${tn(v1 + v2, 3)}/${tn(1 - v1 * v2, 3)} = ${tn(v, 3)}$. Углы мировых линий складываются: $\\operatorname{arctg} ${tn(v1, 2)} + \\operatorname{arctg} ${tn(v2, 2)} = ${tn((Math.atan(v1) + Math.atan(v2)) / DEG, 1)}^\\circ$.`
      });
    }
    {
      const v = pick(0.4, 2), T = Math.round(4 + 8 * R()), tau = T * Math.sqrt(1 + v * v);
      list.push({
        id: "twins",
        mode: "Путь",
        q: `Близнец улетает со скоростью ${fmt(v, 2)} и тут же возвращается с той же скоростью; дома за это проходит ${T} лет. Сколько лет прошло на борту?`,
        ans: tau,
        tol: 0.02,
        how: `Каждый участок — гипотенуза: на борту $T\\cdot \\sqrt{1 + v^{2}} = ${T}\\cdot ${tn(Math.sqrt(1 + v * v), 3)} = ${tn(tau, 2)}$ г. Путешественник старше домоседа.`
      });
    }
    {
      const Lr = pick(1, 5), v = pick(0.3, 3), L2 = Lr * Math.sqrt(1 + v * v);
      list.push({
        id: "rod",
        mode: "Линии",
        q: `Стержень собственной длины ${fmt(Lr, 2)} летит вдоль себя со скоростью ${fmt(v, 2)}. Какой длины он в нашем отсчёте?`,
        ans: L2,
        tol: 0.02,
        how: `Сечение наклонённой полосы: $L/\\cos \\theta = L\\cdot \\sqrt{1 + v^{2}} = ${tn(L2, 3)}$. В движении предметы длиннее.`
      });
    }
    {
      const d = pick(1, 4), t0 = -pick(3, 8), vmin = d / Math.abs(t0);
      list.push({
        id: "dark",
        mode: "Небо",
        q: `Ортогональное тело пролетело в наше мгновение $t_{0} = ${tn(t0, 2)}$ на ближайшем расстоянии ${fmt(d, 2)}. Свет со скоростью ниже какой не дойдёт до нас вовсе (тёмный центр полосы)?`,
        ans: vmin,
        tol: 0.02,
        how: `Изображения стоят в $x = \\pm \\sqrt{v^{2}t_{0}^{2} - d^{2}}$; при $v < d/|t_{0}| = ${tn(vmin, 3)}$ корня нет. ${vmin > vr ? "Это быстрее красного края: часть видимых цветов пропадёт." : "Это медленнее красного края: видимы все цвета."}`
      });
    }
    {
      const M2 = 1, m1 = pick(0.2, 0.8), m2 = pick(0.2, 0.8), ok = decay(1, M2, m1, m2).possible;
      list.push({
        id: "decay",
        mode: "Удары",
        q: `Покоящаяся частица массы 1 в ортогональном мире хочет распасться на частицы масс ${fmt(m1, 2)} и ${fmt(m2, 2)}. Возможно ли это?`,
        yesno: true,
        ans: ok,
        how: `Векторы энергии-импульса должны составить треугольник со сторонами 1, ${fmt(m1, 2)}, ${fmt(m2, 2)}: нужно $m_{1} + m_{2} \\ge  M. ${tn(m1 + m2, 2)}$ ${ok ? "≥" : "<"} 1 — ${ok ? "возможно" : "невозможно"}. У нас условие обратное: $M \\ge  m_{1} + m_{2}$ — распад идёт, только если продукты легче целого.`
      });
    }
    {
      const mu = pick(0.2, 1.4), e = emission(1, 1, 1, mu);
      list.push({
        id: "emit",
        mode: "Удары",
        q: `Покоящаяся частица массы 1 испускает фотон массы ${fmt(mu, 2)} и остаётся частицей массы 1. С какой скоростью она отлетит?`,
        ans: e.emitterSpeed,
        tol: 0.02,
        how: `$E_{1} = (M^{2} + m^{2} - \\mu^{2})/2M = 1 - \\mu^{2}/2 = ${tn(e.E1, 3)}, p = \\sqrt{1 - E_{1}^{2}} = ${tn(e.p, 3)}, v = p/E = ${tn(e.emitterSpeed, 3)}$. Энергия упала — скорость выросла.`
      });
    }
    {
      const dt = pick(1, 6), dx = pick(1, 6), tau = Math.hypot(dt, dx);
      list.push({
        id: "sign",
        mode: "Знак",
        q: `Между двумя событиями на мировой линии тела прошло $\\Delta t = ${tn(dt, 2)}$ года по нашим часам, тело сместилось на $\\Delta x = ${tn(dx, 2)}$ св. г. Сколько лет прошло по часам тела в ортогональном мире?`,
        ans: tau,
        tol: 0.02,
        how: `Собственное время — длина отрезка: $\\sqrt{\\Delta t^{2} + \\Delta x^{2}} = ${tn(tau, 3)}$. У нас было бы $\\sqrt{\\Delta t^{2} - \\Delta x^{2}}$${dx < dt ? " = " + fmt(Math.sqrt(dt * dt - dx * dx), 3) : " — а здесь такой отрезок у нас вообще пространственноподобен"}.`
      });
    }
    {
      const lam = pick(1.15, 2.2), v = 1 / Math.sqrt(lam * lam - 1);
      list.push({
        id: "lambda",
        mode: "Свет",
        q: `Свет имеет длину волны $\\lambda = ${tn(lam, 2)}$ (в единицах $1/\\nu_{\\text{max}}$). С какой скоростью он летит?`,
        ans: v,
        tol: 0.02,
        how: `$\\kappa = 1/\\lambda = ${tn(1 / lam, 3)}, \\nu = \\sqrt{1 - \\kappa^{2}} = ${tn(Math.sqrt(1 - 1 / lam / lam), 3)}, v = \\kappa/\\nu = 1/\\sqrt{\\lambda^{2} - 1} = ${tn(v, 3)}$. Чем короче волна, тем быстрее свет.`
      });
    }
    {
      const ph = Math.round(pick(35, 55)), a = Math.round(pick(5, 25)), v = Math.tan((ph - a) * DEG);
      list.push({
        id: "doppler",
        mode: "Свет",
        q: `Луч с углом $${ph}^\\circ$ на окружности дисперсии летит по +x. Наблюдатель догоняет его, двигаясь по +x с углом мировой линии $${a}^\\circ$. Какую скорость луча он измерит?`,
        ans: v,
        tol: 0.02,
        how: `Смена отсчёта поворачивает волновой вектор: угол становится $${ph}^\\circ  - ${a}^\\circ  = ${ph - a}^\\circ$, скорость $\\operatorname{tg} ${ph - a}^\\circ  = ${tn(v, 3)}$. Свет стал медленнее и краснее.`
      });
    }
    {
      const ph = Math.round(pick(36, 54)), T = Math.round(10 + 40 * R()), r = T * Math.tan(ph * DEG);
      list.push({
        id: "ring",
        mode: "Волна",
        q: `В бассейне вспыхнул импульс. Где будет кольцо цвета с углом $${ph}^\\circ$ через ${T} единиц времени (радиус)?`,
        ans: r,
        tol: 0.02,
        how: `Кольцо каждого цвета расходится со своей скоростью $\\operatorname{tg} \\varphi$: $r = T\\cdot \\operatorname{tg} ${ph}^\\circ  = ${tn(r, 2)}$.`
      });
    }
    {
      const kk = pick(1.1, 2.5), tauE = 1 / Math.sqrt(kk * kk - 1);
      list.push({
        id: "grow",
        mode: "Волна",
        q: `Отсечку сняли. Гармоника с волновым числом $k = ${tn(kk, 2)}\\cdot \\omega _{m}$ растёт экспоненциально. За какое время (в единицах $1/\\omega _{m}$) она вырастает в e раз?`,
        ans: tauE,
        tol: 0.02,
        how: `Показатель роста $\\sqrt{k^{2} - \\omega^{2}_{m}} = \\omega _{m}\\cdot \\sqrt{${tn(kk, 2)}^{2} - 1} = ${tn(1 / tauE, 3)}\\cdot \\omega _{m}$; время e-кратного роста $${tn(tauE, 3)}/\\omega _{m}$.`
      });
    }
    {
      const R0 = Math.round(pick(3, 30)), v = circularSpeed(1, 1, R0);
      list.push({
        id: "circ",
        mode: "Тяготение",
        q: `Какова скорость круговой орбиты на радиусе $r = ${R0}M$ вокруг массы M (её измеряет неподвижный наблюдатель на этом радиусе)?`,
        ans: v,
        tol: 0.02,
        how: `$v^{2} = M/(r + 2M) = 1/${R0 + 2}, v = ${tn(v, 4)}$. Ни на каком радиусе не быстрее $1/\\sqrt{2} \\approx  0{,}707$; у нас было бы $M/(r - 2M)$.`
      });
    }
    {
      const rr = pick(0.5, 6), T = Math.round(pick(5, 40)), far = T / clockRate(1, 1, rr);
      list.push({
        id: "clock",
        mode: "Тяготение",
        q: `Путешественник прожил ${T} лет, неподвижно вися на радиусе $r = ${tn(rr, 2)}M$ у массы M. Сколько лет за это время прошло вдали от массы?`,
        ans: far,
        tol: 0.02,
        how: `Часы у массы идут в $\\sqrt{1 + 2M/r} = ${tn(clockRate(1, 1, rr), 4)}$ раза быстрее: вдали прошло $${T}/${tn(clockRate(1, 1, rr), 4)} = ${tn(far, 3)}$ г. — меньше, чем у путешественника.`
      });
    }
    {
      const v = pick(0.1, 3), E = 1 / Math.sqrt(1 + v * v), T = particleT(1, E);
      list.push({
        id: "ptemp",
        mode: "Тепло",
        q: `Частица массы 1 летит со скоростью ${fmt(v, 2)}. Какова температура её оболочки энергии $T = \\Omega/(d\\Omega/dE)$? (Со знаком.)`,
        ans: T,
        tol: 0.03,
        how: `$E = 1/\\sqrt{1 + v^{2}} = ${tn(E, 4)}, T = E(1 - E^{2})/(1 - 2E^{2}) = ${tn(T, 4)}$. ${v < 1 ? "Медленнее 1 — температура отрицательна." : "Быстрее 1 — температура положительна."}`
      });
    }
    {
      const slowFirst = R() < 0.5;
      list.push({
        id: "flow",
        mode: "Тепло",
        yesno: true,
        yes: "разгоняется",
        no: "тормозится",
        q: `Газ медленных частиц (скорость около 0,2) привели в контакт с газом очень быстрых (около 3). Что будет с частицами ${slowFirst ? "медленного" : "быстрого"} газа?`,
        ans: slowFirst,
        how: "Медленный газ имеет отрицательную температуру, быстрый — положительную. Отрицательная «горячее»: полная энергия течёт от медленного газа к быстрому. Полная энергия противоположна кинетической, поэтому частицы медленного газа разгоняются, а быстрого — тормозятся. Проверьте во вкладке «Тепло → контакт двух газов»."
      });
    }
    {
      const lam = pick(0.05, 0.8), Rr = 1 / Math.sqrt(lam), life = Math.PI * Rr;
      list.push({
        id: "sphere",
        mode: "Космос",
        q: `Мир без пыли, с космологической постоянной $\\lambda = \\Lambda/3 = ${tn(lam, 2)}$ и без изотропного вещества. Какое время $\\tau$ отделяет «начало времени» от «конца» вдоль выбранной оси?`,
        ans: life,
        tol: 0.02,
        how: `$a'^{2} = 1 - \\lambda a^{2}$: четырёхсфера радиуса $R = 1/\\sqrt{\\lambda} = ${tn(Rr, 3)}, a = R\\cdot \\sin(\\tau/R)$. От полюса до полюса $\\pi R = ${tn(life, 3)}$. Оба «конца» — полюса выбранной оси, а не особенности.`
      });
    }
    {
      const Dd = Math.round(pick(3, 60)), mm = pick(0.3, 3), w = omegaOsc(Dd, mm);
      list.push({
        id: "osc",
        mode: "Вещество",
        q: `Частица массы $${tn(mm, 2)}\\cdot m_{\\text{ph}}$ сидит на дне ямы глубины $D = ${Dd}\\cdot m_{\\text{ph}}$ формы $-D\\cdot \\sin(\\omega_{m} r)/(\\omega_{m} r)$. Каков шаг уровней $\\hbar \\omega$ у дна в единицах $m_{\\text{ph}}$?`,
        ans: w,
        tol: 0.02,
        how: `У дна $U \\approx  D[(\\omega_{m} r)^{2}/6 - 1]$, жёсткость $D\\omega^{2}_{m}/3, \\hbar \\omega/m_{\\text{ph}} = \\sqrt{D/(3m)} = \\sqrt{${Dd}/${tn(3 * mm, 2)}} = ${tn(w, 3)}$. ${w > 1 ? "Больше 1: фотон не может унести такую порцию — основное состояние заперто." : "Меньше 1: основное состояние может излучить и подняться — вещество неустойчиво."}`
      });
    }
    {
      const chi = Math.round(pick(10, 80)), c2 = Math.cos(chi * DEG) ** 2, f2 = (1 + c2) / 3;
      list.push({
        id: "malus3",
        mode: "Поляризация",
        q: `Неполяризованный свет проходит два поперечных поляроида, проволоки которых повёрнуты друг относительно друга на $${chi}^\\circ$. Какая доля фотонов пройдёт в ортогональном мире?`,
        ans: f2,
        tol: 0.02,
        how: `Неполяризованный свет — три моды поровну, $\\rho = I/3$. Первый поляроид оставляет $2/3$, второй гасит ещё долю: $(1 + \\cos ^{2}\\chi)/3 = (1 + ${tn(c2, 3)})/3 = ${tn(f2, 3)}$. У нас было бы $\\tfrac12 \\cdot \\cos ^{2}\\chi = ${tn(c2 / 2, 3)}$: продольная мода у них проходит всегда.`
      });
    }
    {
      const mu = pick(0.02, 0.2), t = Math.round(pick(2, 12)), w = kacWhite(mu, t);
      list.push({
        id: "kac",
        mode: "Две стрелы",
        q: `Кольцо Каца без мостов: все шары белые, доля меток $\\mu = ${tn(mu, 2)}$. Какая доля шаров будет белой через ${t} тактов (ожидаемая)?`,
        ans: w,
        tol: 0.02,
        how: `За такт шар перекрашивается с вероятностью $\\mu$; после t тактов белых в среднем $\\tfrac12 (1 + (1 - 2\\mu)^t) = \\tfrac12 (1 + ${tn(Math.pow(1 - 2 * mu, t), 4)}) = ${tn(w, 4)}$. Порядок забывается за $\\sim 1/(2\\mu)$ тактов — в любую сторону времени.`
      });
    }
    {
      const M2 = pick(0.8, 2.4), mmin = M2 / 2;
      list.push({
        id: "pair",
        mode: "Частицы",
        q: `Фотон массы $M = ${tn(M2, 2)}$ (в единицах $m_{\\text{ph}}$) в ортогональном мире превращается в пару заряженных частиц одной массы m. При какой наименьшей m это возможно?`,
        ans: mmin,
        tol: 0.02,
        how: `Четырёхвекторы $k = p_{\\text{out}} - p_{\\text{in}}$ образуют евклидов треугольник со сторонами m, m, M: нужно $M \\le  2m, m \\ge  M/2 = ${tn(mmin, 3)}$. У нас наоборот: пара из одного массивного фотона рождается при $M \\ge  2m$ — продукты должны быть легче.`
      });
    }
    {
      list.push({
        id: "spinor",
        mode: "Частицы",
        q: "Мировую линию частицы поворачивают в плоскости (t, x): она разгоняется до бесконечной скорости, обращается и возвращается. На какой наименьший угол (в градусах) надо повернуть, чтобы спинор частицы вернулся к себе без смены знака?",
        ans: 720,
        tol: 1e-3,
        how: "Поворот на $\\alpha$ в (t, x) поворачивает левый и правый спиноры на $\\pm \\alpha/2$. При $\\alpha = 360^\\circ$ вектор возвращается, а спинор умножается на $e^{i\\pi} = -1$. Без смены знака — только при $720^\\circ$. У нас «смена скорости» — буст, его не довести до полного круга."
      });
    }
    {
      const kk = Math.round(pick(1, 9)) * 2 * Math.PI / 64, nu = Math.sqrt(1 - kk * kk), n = Math.round(pick(1, 4)), Tn = n * Math.PI / nu;
      list.push({
        id: "resonance",
        mode: "Две стрелы",
        q: `Поле ортогонального мира задано в моменты 0 и T. Гармоника с $k = ${tn(kk, 4)}\\cdot \\omega_{m}$ колеблется. При какой длине истории T (ближайшей к ${fmt(Tn * 1.03, 2)}) условия в прошлом и будущем для неё противоречат друг другу?`,
        ans: Tn,
        tol: 0.01,
        how: `Решение гармоники делится на sin(νT), ν = √(ω²ₘ − k²) = ${fmt(nu, 4)}. Резонанс при νT = nπ: T = ${n}π/${fmt(nu, 4)} = ${fmt(Tn, 3)}. Гармоники с k > ω_m резонансов не имеют — они затухают от концов внутрь (${modeLaw(1, 2, 5).kind === "exp" ? "sh" : ""}).`
      });
    }
    {
      const eps = r2(0.3 + 0.6 * R()), T = r2(0.3 + 2 * R()), n = occupation(eps, T), f2 = steady(1, eps, n);
      list.push({
        id: "leaf",
        mode: "Жизнь",
        q: `Лист ортогонального мира кормится испусканием света с $\\varepsilon = ${tn(eps, 2)}\\,m_{\\text{ph}}$. Небо светит на этой частоте как фотонный газ при $T = ${tn(T, 2)}$. Какая доля насосов листа будет «сыта» в равновесии с небом, если пищу не тратить?`,
        ans: f2,
        tol: 0.02,
        how: `Испускание поднимает насос с темпом $\\propto n + 1$, поглощение опускает с темпом $\\propto n$: $f/(1 - f) = (n + 1)/n = e^{\\varepsilon/T} = ${tn(Math.exp(eps / T), 3)}$, откуда $f = ${tn(f2, 3)}$. Чем темнее небо, тем ближе к 1; у нас при тех же условиях было бы $1 - f = ${tn(1 - f2, 3)}$.`
      });
    }
    {
      const wb = r2(3 + 12 * R()), N = maxSize("chain", wb);
      list.push({
        id: "chain",
        mode: "Вещество",
        q: `Молекула — цепь одинаковых частиц на одинаковых связях с частотой $\\omega_{b} = ${tn(wb, 2)}\\,m_{\\text{ph}}$. Из скольких частиц наибольшая цепь, основное состояние которой не излучает?`,
        ans: N,
        tol: 1e-3,
        how: `Нижняя мода свободной цепи из N: $\\omega_{1} = 2\\omega_{b}\\sin(\\pi/2N)$. Нужно $\\omega_{1} > m_{\\text{ph}}$: $\\sin(\\pi/2N) > ${tn(1 / (2 * wb), 4)}$, $N < ${tn(Math.PI / (2 * Math.asin(1 / (2 * wb))), 3)}$, то есть $N = ${N}$ (оценка $\\pi\\omega_{b} \\approx ${tn(Math.PI * wb, 1)}$). Лист со стороной ${N} держит уже ${N * N} частиц.`
      });
    }
    {
      const t0 = Math.round(20 + 40 * R());
      list.push({
        id: "memory",
        mode: "Жизнь",
        q: `В мире B порядок задан в конце истории. В момент $t = ${t0}$ по нашим часам в нём сделали малое вмешательство. Останется ли его след в моменты раньше ${t0}?`,
        yesno: true,
        ans: true,
        how: "Историю мира B определяет его упорядоченный конец: её считают оттуда назад, и изменение в момент вмешательства расходится к меньшим t. След лежит со стороны большей энтропии мира — для B это наше «раньше». Существо мира B помнит то, что для нас ещё не случилось."
      });
    }
    return list;
  }
  function createRiddles() {
    const body = h("div", { class: "doc-body" });
    const el = h("main", { class: "mode doc", id: "mode-riddles" }, body);
    let seed = 1;
    function drawTrail(c, tr2) {
      const r = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      c.width = Math.round(r.width * dpr) || 600;
      c.height = Math.round(220 * dpr);
      const g2 = c.getContext("2d"), T = themeColors();
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      const W = c.width / dpr, H = 220;
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const b = band(), len = Math.min(W * 0.7, Math.max(40, tr2.alpha / DEG * 60));
      for (let i = 0; i <= 100; i++) {
        const u = i / 100, phi = b.red + u * (b.violet - b.red);
        g2.fillStyle = cssOfNm(nmOfPhi(phi, b));
        g2.fillRect(W / 2 - len / 2 + u * len, H / 2 - 3, len / 100 + 1, 6);
      }
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("красный край", W / 2 - len / 2 - 20, H / 2 + 24);
      g2.fillText("фиолетовый край", W / 2 + len / 2 - 70, H / 2 - 14);
      g2.fillText("(масштаб условный)", 10, H - 10);
    }
    function render2() {
      const list = makeRiddles(seed);
      body.replaceChildren(
        h("h2", null, "Загадки"),
        h("p", null, "По одной-две задачи на каждый прибор. Числа подставляются случайно; ответ проверяется тем же расчётом, что и в приборах (допуск 2 %). Единицы: скорость синего света — 1."),
        h("div", { class: "row" }, h("button", { class: "btn", onclick: () => {
          seed = seed * 48271 % 2147483647;
          render2();
        } }, "⟳ новые числа")),
        ...list.map((r, i) => {
          const verdict = h("div", { class: "verdict" });
          const how = h("p", { class: "explain", hidden: true }, r.how);
          let ctl;
          const judge = (ok) => {
            verdict.className = "verdict " + (ok ? "ok" : "bad");
            verdict.textContent = ok ? "Верно." : "Неверно — попробуйте ещё или посмотрите решение.";
          };
          if (r.yesno) ctl = h("div", { class: "row" }, h("button", { class: "btn", onclick: () => judge(r.ans === true) }, r.yes || "возможно"), h("button", { class: "btn", onclick: () => judge(r.ans === false) }, r.no || "невозможно"));
          else {
            const inp = h("input", { type: "text", inputmode: "decimal", placeholder: "ответ" });
            const go2 = () => {
              const v = parseFloat(inp.value.replace(",", ".").replace("−", "-"));
              if (!isFinite(v)) {
                verdict.textContent = "Нужно число.";
                return;
              }
              judge(Math.abs(v - r.ans) <= r.tol * Math.max(1, Math.abs(r.ans)));
            };
            inp.addEventListener("keydown", (e) => {
              if (e.key === "Enter") go2();
            });
            ctl = h("div", { class: "row" }, inp, h("button", { class: "btn", onclick: go2 }, "проверить"));
          }
          const card = h("div", { class: "riddle" }, h("div", { class: "q" }, h("b", null, i + 1 + ". "), r.mode ? h("span", { class: "tag" }, r.mode) : null, " ", r.q));
          if (r.trail) {
            const c = h("canvas");
            card.append(c);
            requestAnimationFrame(() => drawTrail(c, r.trail));
          }
          card.append(ctl, verdict, h("button", { class: "btn small", onclick: () => {
            how.hidden = !how.hidden;
          } }, "решение"), how);
          return card;
        })
      );
    }
    return {
      id: "riddles",
      title: "Загадки",
      hint: "Посчитать самому",
      el,
      activate() {
        render2();
      },
      redraw() {
        if (!el.hidden) render2();
      },
      getState: () => ({ s: seed }),
      setState(s) {
        if (s && typeof s.s === "number" && s.s > 0) seed = s.s;
      }
    };
  }

  // src/ui/modes/gravity.js
  var M = 1;
  var DEF8 = { sub: "orbit", r0: 10, v: 0.25, al: 90, cmp: true, b: 12, w: 10, cr: 3, cy: 10, view: 30, pr: "ellipse" };
  function createGravity(ctx2) {
    const L = instrument("gravity");
    let st = { ...DEF8 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, cache2 = null;
    const redraw = rafThrottle(() => {
      compute();
      draw();
      passport();
    });
    const subSeg = seg([["orbit", "орбиты"], ["rays", "гравитационная радуга"], ["clocks", "часы у массы"]], st.sub, (v) => {
      st.sub = v;
      sync();
      redraw();
      ctx2.onState();
    });
    const sl = {
      r0: slider({ label: "Начальный радиус $r_{0}$ (в M)", min: 0.3, max: 40, step: 0.1, value: st.r0, show: (v) => fmt(v, 1), onInput: (v) => {
        st.r0 = v;
        st.pr = "";
        redraw();
        ctx2.onState();
      } }),
      v: slider({
        label: "Местная скорость v",
        min: 0,
        max: 3,
        step: 5e-3,
        value: st.v,
        show: (v) => fmt(v, 3),
        onInput: (v) => {
          st.v = v;
          st.pr = "";
          redraw();
          ctx2.onState();
        },
        hint: "Скорость, которую измеряет неподвижный наблюдатель на радиусе r₀. В нашем мире она обрезается до 0,999."
      }),
      al: slider({ label: "Направление от радиуса наружу", min: 0, max: 180, step: 1, value: st.al, show: (v) => fmt(v, 0) + "°", onInput: (v) => {
        st.al = v;
        st.pr = "";
        redraw();
        ctx2.onState();
      } }),
      b: slider({ label: "Прицельный параметр b (в M)", min: 1, max: 40, step: 0.1, value: st.b, show: (v) => fmt(v, 1), onInput: (v) => {
        st.b = v;
        redraw();
        ctx2.onState();
      } }),
      w: slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
        st.w = v;
        redraw();
        ctx2.onState();
      } }),
      cr: slider({ label: "Радиус часов r (в M)", min: 0.2, max: 30, step: 0.1, value: st.cr, show: (v) => fmt(v, 1), onInput: (v) => {
        st.cr = v;
        redraw();
        ctx2.onState();
      } }),
      cy: slider({ label: "Сколько прожить у массы (лет по своим часам)", min: 0.5, max: 50, step: 0.5, value: st.cy, show: (v) => fmt(v, 1), onInput: (v) => {
        st.cy = v;
        redraw();
        ctx2.onState();
      } }),
      view: slider({ label: "Поле зрения (радиус, в M)", min: 5, max: 120, step: 1, value: st.view, show: (v) => fmt(v, 0), onInput: (v) => {
        st.view = v;
        redraw();
        ctx2.onState();
      } })
    };
    const cmpChk = check("показать наш мир рядом (серебром)", st.cmp, (v) => {
      st.cmp = v;
      redraw();
      ctx2.onState();
    });
    const presetBox = h("div", { class: "presets" });
    const PRE = {
      circle: ["Круговая орбита", () => ({ r0: 10, v: circularSpeed(1, M, 10), al: 90, view: 16 })],
      ellipse: ["Связанная, не круговая", () => ({ r0: 10, v: 0.25, al: 90, view: 30 })],
      flyby: ["Быстрый близкий пролёт", () => ({ r0: 20, v: 1, al: 172, view: 30 })],
      escape: ["На скорости убегания", () => ({ r0: 6, v: escapeSpeed(M, 6), al: 60, view: 60 })],
      nohole: ["Нет чёрных дыр: старт у самой массы", () => ({ r0: 0.4, v: 2.4, al: 10, view: 20 })]
    };
    for (const [id, [t, fn]] of Object.entries(PRE)) presetBox.append(h("button", { "data-p": id, onclick: () => {
      Object.assign(st, fn());
      st.pr = id;
      sync();
      redraw();
      ctx2.onState();
    } }, t));
    L.left.append(
      h("h2", null, "Тяготение"),
      h("p", { class: "lede" }, "Риманово решение Шварцшильда: $g = (1 + 2M/r)dt^{2} + dr^{2}/(1 + 2M/r) + r^{2}d\\Omega^{2}$. От нашего оно отличается знаком при $2M/r$ и тем, что предела скорости нет — а значит, нет и горизонта."),
      subSeg,
      h("div", { class: "presets-wrap" }, presetBox),
      ...Object.values(sl),
      cmpChk
    );
    L.note.textContent = "Плоскость орбиты, масса в центре. Расстояния — в единицах M (G = 1). У нашего мира пунктиром — горизонт r = 2M.";
    function sync() {
      subSeg.set(st.sub);
      const use = { orbit: ["r0", "v", "al", "view"], rays: ["b", "w", "view"], clocks: ["cr", "cy"] }[st.sub];
      for (const [k, el] of Object.entries(sl)) {
        el.hidden = !use.includes(k);
        el.set(st[k]);
      }
      L.note.textContent = st.sub === "clocks" ? "Неподвижные часы на расстоянии r от массы M (в единицах M, G = 1). Циферблаты идут в темпе своих часов: один оборот дальних — 4 секунды. У нашего мира пунктиром — горизонт r = 2M." : "Плоскость орбиты, масса в центре. Расстояния — в единицах M (G = 1). У нашего мира пунктиром — горизонт r = 2M.";
      presetBox.hidden = st.sub !== "orbit";
      cmpChk.hidden = st.sub !== "orbit";
      cmpChk.set(st.cmp);
      for (const b of presetBox.children) b.classList.toggle("on", b.dataset.p === st.pr);
    }
    function compute() {
      if (st.sub === "orbit") {
        const ia = initial(1, M, st.r0, st.v, st.al * DEG);
        const a = orbit(1, M, ia, ia.E > 1 ? { maxTau: 600, rMax: 400 } : { maxTau: 3e3, rMax: 400, maxSteps: 12e4 });
        const vo = Math.min(0.999, st.v);
        const ok = st.r0 > 2 * M;
        const o = st.cmp && ok ? orbit(-1, M, initial(-1, M, st.r0, vo, st.al * DEG), { maxTau: 3e3, rMax: 400, maxSteps: 12e4 }) : null;
        cache2 = { a, o };
      } else if (st.sub === "rays") {
        const b = band(st.w * DEG), rays = [];
        const n = 9;
        for (let i = 0; i < n; i++) {
          const phi = b.red + (b.violet - b.red) * i / (n - 1);
          const v = ray(phi).v;
          rays.push({ v, nm: nmOfPhi(phi, b), res: flyby(1, M, v, st.b, Math.max(60, st.view * 1.5)) });
        }
        const slow = [0.3, 0.5].map((v) => ({ v, nm: null, res: flyby(1, M, v, st.b, Math.max(60, st.view * 1.5)) }));
        cache2 = { rays, slow };
      } else cache2 = null;
    }
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = svgOver || canvas.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H };
    }
    function draw() {
      const { g: g2, W, H } = fit(), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "clocks") return drawClocks(g2, W, H, T);
      const R = st.view, s = Math.min(W, H) / (2.1 * R), cx = W / 2, cy = H / 2;
      const X = (x) => cx + x * s, Y = (y) => cy - y * s;
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      for (let k = 5; k <= R * 1.5; k += k < 20 ? 5 : 10) {
        g2.beginPath();
        g2.arc(cx, cy, k * s, 0, 2 * Math.PI);
        g2.stroke();
      }
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(cx, cy, Math.max(3, 0.25 * s), 0, 2 * Math.PI);
      g2.fill();
      if (st.sub === "orbit" && st.cmp) {
        g2.strokeStyle = T.ours;
        g2.setLineDash([4, 4]);
        g2.beginPath();
        g2.arc(cx, cy, 2 * M * s, 0, 2 * Math.PI);
        g2.stroke();
        g2.setLineDash([]);
      }
      const path = (pts, col, w = 2) => {
        g2.strokeStyle = col;
        g2.lineWidth = w;
        g2.beginPath();
        pts.forEach((p, i) => {
          const x = X(p.r * Math.cos(p.phi)), y = Y(p.r * Math.sin(p.phi));
          if (i) g2.lineTo(x, y);
          else g2.moveTo(x, y);
        });
        g2.stroke();
      };
      if (st.sub === "orbit" && cache2) {
        if (cache2.o) path(cache2.o.pts, T.ours, 1.6);
        path(cache2.a.pts, T.ortho, 2.2);
        const p0 = cache2.a.pts[0];
        g2.fillStyle = T.accent;
        g2.beginPath();
        g2.arc(X(p0.r * Math.cos(p0.phi)), Y(p0.r * Math.sin(p0.phi)), 5, 0, 2 * Math.PI);
        g2.fill();
        if (cache2.o && cache2.o.end === "horizon") {
          const z = cache2.o.pts[cache2.o.pts.length - 1];
          g2.fillStyle = T.ours;
          g2.font = "13px Spectral, serif";
          g2.fillText("под горизонт", X(z.r * Math.cos(z.phi)) + 6, Y(z.r * Math.sin(z.phi)) - 6);
        }
      } else if (st.sub === "rays" && cache2) {
        g2.strokeStyle = T.axis;
        g2.setLineDash([3, 5]);
        g2.beginPath();
        g2.moveTo(X(-R * 1.2), Y(-st.b));
        g2.lineTo(X(R * 1.2), Y(-st.b));
        g2.stroke();
        g2.setLineDash([]);
        for (const r of cache2.slow) path(r.res.pts, T.dim, 1.2);
        for (const r of cache2.rays) path(r.res.pts, cssOfNm(r.nm), 2);
        g2.fillStyle = T.dim;
        g2.font = "13px Spectral, serif";
        g2.fillText("пунктир — путь без тяготения; серые — медленные тела v = 0,3 и 0,5", 12, H - 12);
      }
    }
    let clockRaf = 0, clockT0 = 0;
    function clockLoop(now) {
      cancelAnimationFrame(clockRaf);
      if (L.el.hidden || st.sub !== "clocks") {
        clockRaf = 0;
        return;
      }
      if (!clockT0) clockT0 = now;
      draw();
      clockRaf = requestAnimationFrame(clockLoop);
    }
    function dial2(g2, T, cx, cy, R, turns, col, title, sub) {
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1.2;
      g2.beginPath();
      g2.arc(cx, cy, R, 0, 2 * Math.PI);
      g2.stroke();
      for (let k = 0; k < 12; k++) {
        const a2 = k / 12 * 2 * Math.PI;
        g2.beginPath();
        g2.moveTo(cx + Math.sin(a2) * R * 0.86, cy - Math.cos(a2) * R * 0.86);
        g2.lineTo(cx + Math.sin(a2) * R, cy - Math.cos(a2) * R);
        g2.stroke();
      }
      const a = turns * 2 * Math.PI;
      g2.strokeStyle = col;
      g2.lineWidth = 3;
      g2.beginPath();
      g2.moveTo(cx, cy);
      g2.lineTo(cx + Math.sin(a) * R * 0.8, cy - Math.cos(a) * R * 0.8);
      g2.stroke();
      g2.fillStyle = col;
      g2.beginPath();
      g2.arc(cx, cy, 3.5, 0, 2 * Math.PI);
      g2.fill();
      g2.font = "13px Spectral, serif";
      g2.textAlign = "center";
      g2.fillText(title, cx, cy + R + 18);
      g2.fillStyle = T.dim;
      g2.fillText(sub, cx, cy + R + 34);
      g2.textAlign = "left";
    }
    function drawClocks(g2, W, H, T) {
      const top = H * 0.58;
      const bx = 60, bw = W - 90, by = 30, bh = top - 60, rMax = 30, yMax = 2.2;
      const X = (r) => bx + r / rMax * bw, Y = (q) => by + bh - q / yMax * bh;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(bx, by, bw, bh);
      g2.fillStyle = T.dim;
      g2.font = "13px Spectral, serif";
      g2.fillText("r (в M)", bx + bw - 50, by + bh + 18);
      g2.fillText("ход часов на радиусе r относительно часов вдали", bx, by - 10);
      for (let q = 0; q <= 2; q += 0.5) {
        g2.fillText(fmt(q, 1), bx - 30, Y(q) + 4);
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(bx, Y(q));
        g2.lineTo(bx + bw, Y(q));
        g2.stroke();
      }
      for (let r = 0; r <= rMax; r += 5) g2.fillText(String(r), X(r) - 4, by + bh + 18);
      const curve2 = (sg, col) => {
        g2.strokeStyle = col;
        g2.lineWidth = 2.2;
        g2.beginPath();
        let pen = false;
        for (let i = 1; i <= 600; i++) {
          const r = i / 600 * rMax;
          const q = clockRate(sg, M, r);
          if (sg < 0 && r < 2) {
            pen = false;
            continue;
          }
          if (q > yMax) {
            pen = false;
            continue;
          }
          const x = X(r), y = Y(q);
          if (pen) g2.lineTo(x, y);
          else {
            g2.moveTo(x, y);
            pen = true;
          }
        }
        g2.stroke();
      };
      curve2(1, T.ortho);
      curve2(-1, T.ours);
      g2.strokeStyle = T.ours;
      g2.setLineDash([4, 4]);
      g2.beginPath();
      g2.moveTo(X(2), by);
      g2.lineTo(X(2), by + bh);
      g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = T.ours;
      g2.fillText("горизонт (наш мир)", X(2) + 4, by + 16);
      g2.strokeStyle = T.accent;
      g2.beginPath();
      g2.moveTo(X(st.cr), by);
      g2.lineTo(X(st.cr), by + bh);
      g2.stroke();
      const qo = clockRate(1, M, st.cr), qu = st.cr > 2 ? clockRate(-1, M, st.cr) : 0;
      for (const [q, col] of [[qo, T.ortho], [qu, T.ours]]) if (q <= yMax && q > 0) {
        g2.fillStyle = col;
        g2.beginPath();
        g2.arc(X(st.cr), Y(q), 5, 0, 2 * Math.PI);
        g2.fill();
        g2.fillText("×" + fmt(q, 3), X(st.cr) + 8, Y(q) - 6);
      }
      g2.fillStyle = T.ortho;
      g2.fillText("√(1 + 2M/r) — у них", X(14), Y(clockRate(1, M, 14)) - 8);
      g2.fillStyle = T.ours;
      g2.fillText("√(1 − 2M/r) — у нас", X(14), Y(clockRate(-1, M, 14)) + 18);
      const tSec = clockT0 ? (performance.now() - clockT0) / 1e3 : 0, far = tSec / 4;
      const R = Math.min(60, (H - top) * 0.3), cy = top + 30 + R;
      dial2(g2, T, W * 0.18, cy, R, far * qo, T.ortho, "у массы, у них", "идут ×" + fmt(qo, 3));
      dial2(g2, T, W * 0.42, cy, R, far * qu, T.ours, "у массы, у нас", st.cr > 2 ? "идут ×" + fmt(qu, 3) : "под горизонтом");
      dial2(g2, T, W * 0.66, cy, R, far, T.ink, "вдали", "идут ×1");
      const home = st.cy / qo, homeU = st.cr > 2 ? st.cy / qu : Infinity;
      const tx = W * 0.8, ty = top + 40;
      g2.font = "14px Spectral, serif";
      g2.fillStyle = T.ink;
      g2.fillText("Пожить " + fmt(st.cy, 1) + " г. у массы", tx, ty);
      g2.fillStyle = T.ortho;
      g2.fillText("у них дома пройдёт " + fmt(home, 2) + " г.", tx, ty + 22);
      g2.fillStyle = T.ours;
      g2.fillText("у нас дома — " + (isFinite(homeU) ? fmt(homeU, 2) + " г." : "∞"), tx, ty + 44);
      g2.fillStyle = T.dim;
      g2.font = "12.5px Spectral, serif";
      g2.fillText("(без дороги туда и обратно)", tx, ty + 64);
      if (!svgOver && !clockRaf) clockRaf = requestAnimationFrame(clockLoop);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "orbit" && cache2) {
        const a = cache2.a, o = cache2.o;
        const name = (r, sg) => r.end === "escape" ? "уходит на бесконечность" : r.end === "horizon" ? "падает под горизонт" : sg > 0 ? r.E > 1 ? "связана (E > 1)" : "свободна" : r.E < 1 ? "связана (E < 1)" : "свободна";
        kids.push(facts([
          ["E (энергия на массу)", fmt(a.E, 4), "ortho"],
          ["L (момент на массу)", fmt(a.L, 3), "ortho"],
          ["судьба", name(a, 1), "ortho"],
          ["ближе всего к массе", fmt(a.minR, 3)],
          ["круговая скорость на $r_{0}$", fmt(circularSpeed(1, M, st.r0), 4)],
          ["скорость убегания на $r_{0}$", fmt(escapeSpeed(M, st.r0), 4)],
          ["часы на $r_{0}$ относительно дали", "×" + fmt(clockRate(1, M, st.r0), 4)],
          o ? ["у нас", name(o, -1), "ours"] : st.cmp ? ["у нас", "r₀ ≤ 2M — внутри горизонта", "ours"] : null
        ]));
        kids.push(fx(String.raw`\dot r^2 = \Bigl(1 - \frac{L^2}{r^2}\Bigr)\Bigl(1 + \frac{2M}{r}\Bigr) - E^2`, String.raw`\ddot r = \frac{L^2(r + 3M)}{r^4} - \frac{M}{r^2}`, String.raw`\text{у нас: } \ddot r = \frac{L^2}{r^3} - \frac{3ML^2}{r^4} - \frac{M}{r^2}`));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Связанная частица в ортогональном мире имеет большую энергию, чем свободная $(E > 1)$: энергия падает с ростом скорости, и чтобы уйти на бесконечность, нужно её отдать. У нас наоборот."),
          h("p", null, "Член $3ML^{2}/r^{4}$ у нас притягивает, и близкий пролёт кончается под горизонтом. У них тот же член отталкивает: быстрая частица, пролетая близко, отбрасывается прочь. Скорость убегания $\\sqrt{2M/r}$ конечна на любом радиусе, а предела скорости нет — из любой ямы можно вылететь, и горизонта не бывает. (Наивный ньютонов счёт с кинетической энергией, не превышающей m, обещал бы ловушку при $r < M$; точное уравнение её не даёт.)"),
          h("p", null, "Круговые орбиты не бывают быстрее $1/\\sqrt{2}$: $v^{2} = M/(r + 2M)$. Гравитационных волн нет, поэтому орбиты не тают: вечные часы.")
        ));
      } else if (st.sub === "rays" && cache2) {
        const rows = cache2.rays.map((r) => [h("span", { style: { color: cssOfNm(r.nm) } }, "■ $v =$ " + fmt(r.v, 2)), isFinite(r.res.deflection) ? fmt(r.res.deflection / DEG, 3) + "°" : "не вылетел"]);
        for (const r of cache2.slow) rows.push(["тело v = " + fmt(r.v, 1), fmt(r.res.deflection / DEG, 2) + "°"]);
        kids.push(h("h3", null, "Отклонение (+ к массе, − от массы)"), facts(rows));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Свет здесь — массивные пакеты разных скоростей, и каждый цвет идёт своей геодезической. Медленный красный свет масса притягивает, быстрый фиолетовый — отталкивает: член, который у нас усиливает отклонение света вдвое, у них его гасит и переворачивает. Пучок белого света, прошедший мимо звезды, расходится радугой."),
          h("p", null, "В слабом поле приближённо $\\delta \\approx  2M(1 - v^{2})/(b\\cdot v^{2})$: ноль — у синего света $(v = 1)$, у нас для сравнения $\\delta = 2M(1 + v^{2})/(b\\cdot v^{2})$, у света $4M/b$.")
        ));
      } else {
        const r = st.cr;
        kids.push(facts([
          ["у них: часы на r", "×" + fmt(clockRate(1, M, r), 4), "ortho"],
          ["у нас", r > 2 ? "×" + fmt(clockRate(-1, M, r), 4) : "внутри горизонта", "ours"],
          [fmt(st.cy, 1) + " г. у массы — дома у них проходит", fmt(st.cy / clockRate(1, M, r), 3) + " г.", "ortho"],
          ["…у нас", r > 2 ? fmt(st.cy / clockRate(-1, M, r), 3) + " г." : "вернуться нельзя", "ours"],
          ["у них за год у массы дома проходит меньше на", fmt((1 - 1 / clockRate(1, M, r)) * 365.25, 1) + " сут.", "ortho"]
        ]));
        kids.push(h(
          "div",
          { class: "explain" },
          h("p", null, "Неподвижные часы на радиусе r идут в $\\sqrt{1 + 2M/r}$ раз быстрее часов вдали. Кто пожил у массы и вернулся, прожил больше домоседа — как и в любом путешествии этого мира. У нас часы у массы отстают и на горизонте останавливаются."),
          h("p", null, "Свет, упавший к массе, становится быстрее и короче, а его период растёт: $\\tau(r) = \\tau\\infty \\cdot \\sqrt{1 + 2M/r}$.")
        ));
      }
      kids.push(h("p", { class: "model" }, "Метрика и уравнения — из заметок Игана «Riemannian General Relativity»; интегрирование — RK4 по собственному времени."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "gravity",
      title: "Тяготение",
      hint: "Орбиты, радуга, часы у массы",
      el: L.el,
      activate() {
        sync();
        compute();
        draw();
        passport();
        if (st.sub === "clocks") {
          clockT0 = 0;
          clockRaf = 0;
          clockRaf = requestAnimationFrame(clockLoop);
        }
      },
      deactivate() {
        cancelAnimationFrame(clockRaf);
        clockRaf = 0;
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF8, s);
        if (!["orbit", "rays", "clocks"].includes(st.sub)) st.sub = "orbit";
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/modes/heat.js
  var DEF9 = { sub: "particle", va: 0.15, vb: 2.5, rate: 1, T: 0.15, w: 10, seed: 3, th: 30, be: -3 };
  function createHeat(ctx2) {
    const L = instrument("heat");
    let st = { ...DEF9 };
    const canvas = canvasIn(L.stage);
    let svgOver = null;
    let gas = null, hist = [], running = false, raf = 0;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const subSeg = seg([["particle", "одна частица"], ["gas", "газ"], ["contact", "контакт двух газов"], ["glow", "свечение"]], st.sub, (v) => {
      st.sub = v;
      sync();
      if (v === "contact") restartGas();
      redraw();
      ctx2.onState();
    });
    const sl = {
      va: slider({ label: "Газ А: средняя скорость частиц", min: 0.02, max: 4, step: 0.01, value: st.va, show: (v) => fmt(v, 2), onInput: (v) => {
        st.va = v;
        restartGas();
        ctx2.onState();
      } }),
      vb: slider({ label: "Газ Б: средняя скорость частиц", min: 0.02, max: 4, step: 0.01, value: st.vb, show: (v) => fmt(v, 2), onInput: (v) => {
        st.vb = v;
        restartGas();
        ctx2.onState();
      } }),
      rate: slider({ label: "Темп обмена между газами", min: 0.1, max: 3, step: 0.05, value: st.rate, show: (v) => "×" + fmt(v, 2), onInput: (v) => {
        st.rate = v;
        ctx2.onState();
      } }),
      T: slider({ label: "Температура тела T (в $\\hbar \\omega_{m}/k$)", min: 0.02, max: 3, step: 5e-3, value: st.T, show: (v) => fmt(v, 3), onInput: (v) => {
        st.T = v;
        redraw();
        ctx2.onState();
      } }),
      th: slider({ label: "Частица: угол мировой линии θ", min: 1, max: 89, step: 0.5, value: st.th, show: (v) => fmt(v, 1) + "° (v = " + fmt(Math.tan(v * DEG), 2) + ")", onInput: (v) => {
        st.th = v;
        redraw();
        ctx2.onState();
      } }),
      be: slider({ label: "Газ: обратная температура β = 1/T", min: -10, max: 10, step: 0.05, value: st.be, show: (v) => fmt(v, 2) + (Math.abs(v) < 0.025 ? " (T = ±∞)" : " (T = " + fmt(1 / v, 3) + ")"), onInput: (v) => {
        st.be = v;
        redraw();
        ctx2.onState();
      } }),
      w: slider({ label: "Ширина видимой полосы ±", min: 2, max: 30, step: 0.5, value: st.w, show: (v) => fmt(v, 1) + "°", onInput: (v) => {
        st.w = v;
        redraw();
        ctx2.onState();
      } })
    };
    const playBtn = h("button", { class: "btn", onclick: () => running ? stop() : start() }, "❚❚ пауза");
    const againBtn = h("button", { class: "btn", onclick: () => restartGas() }, "↺ заново");
    const ctlRow = h("div", { class: "row" }, playBtn, againBtn);
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Медленный и быстрый", { va: 0.15, vb: 2.5 }],
      ["Оба медленные (оба $T < 0$)", { va: 0.1, vb: 0.5 }],
      ["Оба быстрые (оба $T > 0$)", { va: 2, vb: 3.5 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      Object.assign(st, p);
      sl.va.set(st.va);
      sl.vb.set(st.vb);
      restartGas();
      ctx2.onState();
    } }, t));
    L.left.append(
      h("h2", null, "Тепло"),
      h("p", { class: "lede" }, "Температура — это то, как быстро растёт число доступных состояний с энергией: $T = \\Omega/(d\\Omega/dE)$. Энергия частицы $E = m \\cos \\theta$ падает с ростом скорости, и у числа состояний есть максимум — при скорости 1. За ним температура меняет знак."),
      subSeg,
      sl.th,
      sl.be,
      sl.va,
      sl.vb,
      sl.rate,
      ctlRow,
      presetBox,
      sl.T,
      sl.w
    );
    function sync() {
      subSeg.set(st.sub);
      const c = st.sub === "contact";
      sl.va.hidden = sl.vb.hidden = sl.rate.hidden = !c;
      ctlRow.hidden = !c;
      presetBox.hidden = !c;
      sl.T.hidden = sl.w.hidden = st.sub !== "glow";
      sl.th.hidden = st.sub !== "particle";
      sl.be.hidden = st.sub !== "gas";
      L.note.textContent = {
        particle: "Одна частица массы 1: температура оболочки энергии как функция скорости. Золото — ортогональный мир, серебро — наш.",
        gas: "Разреженный идеальный газ: средняя энергия частицы при температуре T. Ось — обратная температура $\\beta = 1/T$, чтобы уместить и плюс, и минус бесконечность.",
        contact: "Два газа по 400 частиц сталкиваются внутри себя и друг с другом. Столкновение сохраняет вектор энергии-импульса пары и массы; новое направление выбирается случайно и равновероятно.",
        glow: "Излучение нагретого тела по формулам Игана. Ось — угол $\\varphi$ на окружности дисперсии: слева медленный свет, справа бесконечно быстрый."
      }[st.sub];
      if (c && !running) start();
      else if (!c) stop();
    }
    function restartGas() {
      const R = rng(st.seed + Math.round(st.va * 100) * 7 + Math.round(st.vb * 100) * 13);
      gas = { A: makeGas(400, st.va, R), B: makeGas(400, st.vb, R), R, step: 0 };
      hist = [{ a: meanEnergy(gas.A), b: meanEnergy(gas.B) }];
      draw();
      passport();
    }
    function loop() {
      if (!running) return;
      if (gas && hist.length < 400) {
        stepGases(gas.A, gas.B, gas.R, 150, Math.round(25 * st.rate));
        gas.step++;
        hist.push({ a: meanEnergy(gas.A), b: meanEnergy(gas.B) });
        draw();
        if (gas.step % 8 === 0) passport();
      }
      raf = requestAnimationFrame(loop);
    }
    function start() {
      if (running) return;
      running = true;
      playBtn.textContent = "❚❚ пауза";
      if (!gas) restartGas();
      raf = requestAnimationFrame(loop);
    }
    function stop() {
      running = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ пуск";
    }
    function fit() {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
      if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
      }
      const g2 = svgOver || canvas.getContext("2d");
      g2.setTransform(dpr, 0, 0, dpr, 0, 0);
      return { g: g2, W, H };
    }
    function frame2(g2, T, box, xr, yr, xl, yl, xt, yt) {
      const { x, y, w, h: hh } = box;
      const X = (v) => x + (v - xr[0]) / (xr[1] - xr[0]) * w, Y = (v) => y + hh - (v - yr[0]) / (yr[1] - yr[0]) * hh;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(x, y, w, hh);
      g2.fillStyle = T.dim;
      g2.font = "12.5px Spectral, serif";
      for (const v of xt) {
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(X(v[0]), y);
        g2.lineTo(X(v[0]), y + hh);
        g2.stroke();
        g2.fillText(v[1], X(v[0]) - 8, y + hh + 16);
      }
      for (const v of yt) {
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(x, Y(v[0]));
        g2.lineTo(x + w, Y(v[0]));
        g2.stroke();
        g2.fillText(v[1], x - 36, Y(v[0]) + 4);
      }
      g2.fillText(xl, x + w - g2.measureText(xl).width, y + hh + 32);
      g2.fillText(yl, x, y - 8);
      return { X, Y };
    }
    function curve2(g2, pts, col, w = 2.2) {
      g2.strokeStyle = col;
      g2.lineWidth = w;
      g2.beginPath();
      let pen = false;
      for (const p of pts) {
        if (!p || !isFinite(p[0]) || !isFinite(p[1])) {
          pen = false;
          continue;
        }
        if (pen) g2.lineTo(p[0], p[1]);
        else {
          g2.moveTo(p[0], p[1]);
          pen = true;
        }
      }
      g2.stroke();
    }
    function draw() {
      const { g: g2, W, H } = fit(), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const box = { x: 70, y: 36, w: W - 100, h: H - 100 };
      if (st.sub === "particle") {
        const { X, Y } = frame2(
          g2,
          T,
          box,
          [0, 90],
          [-3, 3],
          "угол мировой линии θ (скорость v = tg θ)",
          "температура T (в долях m)",
          [[0, "0"], [30, "30° v=0,58"], [45, "45° v=1"], [60, "60° v=1,73"], [90, "90° v=∞"]],
          [[-3, "−3"], [-2, "−2"], [-1, "−1"], [0, "0"], [1, "1"], [2, "2"], [3, "3"]]
        );
        const pts = [], ours = [];
        for (let i = 1; i < 900; i++) {
          const th = i / 900 * 90 * DEG, E = Math.cos(th);
          const t = particleT(1, E);
          pts.push(Math.abs(t) < 3.2 && Math.abs(th / DEG - 45) > 0.15 ? [X(th / DEG), Y(t)] : null);
          const v = Math.tan(th);
          if (v < 0.999) {
            const Eo = 1 / Math.sqrt(1 - v * v);
            const to = particleT(-1, Eo);
            ours.push(to < 3.2 ? [X(th / DEG), Y(to)] : null);
          }
        }
        curve2(g2, ours, T.ours, 1.8);
        curve2(g2, pts, T.ortho);
        g2.strokeStyle = T.accent;
        g2.setLineDash([4, 4]);
        g2.beginPath();
        g2.moveTo(X(45), box.y);
        g2.lineTo(X(45), box.y + box.h);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillStyle = T.ortho;
        g2.fillText("медленные: T чуть ниже нуля", X(4), Y(-0.35));
        g2.fillText("быстрые: T > 0", X(62), Y(0.6));
        g2.fillStyle = T.ours;
        g2.fillText("наш мир: T растёт со скоростью", X(18), Y(1.6));
        const tp = particleT(1, Math.cos(st.th * DEG));
        g2.strokeStyle = T.accent;
        g2.lineWidth = 1;
        g2.beginPath();
        g2.moveTo(X(st.th), box.y);
        g2.lineTo(X(st.th), box.y + box.h);
        g2.stroke();
        if (Math.abs(tp) < 3) {
          g2.fillStyle = T.ortho;
          g2.beginPath();
          g2.arc(X(st.th), Y(tp), 6, 0, 2 * Math.PI);
          g2.fill();
        }
        const vv = Math.tan(st.th * DEG);
        if (vv < 0.999) {
          const to = particleT(-1, 1 / Math.sqrt(1 - vv * vv));
          if (to < 3) {
            g2.fillStyle = T.ours;
            g2.beginPath();
            g2.arc(X(st.th), Y(to), 5, 0, 2 * Math.PI);
            g2.fill();
          }
        }
        const ib = { x: box.x + box.w - 230, y: box.y + box.h - 150, w: 210, h: 120 };
        g2.fillStyle = T.bg;
        g2.fillRect(ib.x - 6, ib.y - 22, ib.w + 12, ib.h + 40);
        g2.strokeStyle = T.axis;
        g2.strokeRect(ib.x, ib.y, ib.w, ib.h);
        g2.fillStyle = T.dim;
        g2.font = "12.5px Spectral, serif";
        g2.fillText("число состояний Ω ∝ E·|p| (у них)", ib.x, ib.y - 8);
        const om = [];
        for (let i = 0; i <= 90; i++) om.push([ib.x + i / 90 * ib.w, ib.y + ib.h - Math.sin(2 * i * DEG) * ib.h * 0.9]);
        curve2(g2, om, T.ortho, 1.8);
        g2.fillStyle = T.ortho;
        g2.beginPath();
        g2.arc(ib.x + st.th / 90 * ib.w, ib.y + ib.h - Math.sin(2 * st.th * DEG) * ib.h * 0.9, 4.5, 0, 2 * Math.PI);
        g2.fill();
        g2.fillStyle = T.dim;
        g2.fillText(st.th < 45 ? "разгон: E ↓, Ω ↑ → dΩ/dE < 0 → T < 0" : "разгон: E ↓, Ω ↓ → dΩ/dE > 0 → T > 0", ib.x, ib.y + ib.h + 16);
      } else if (st.sub === "gas") {
        const { X, Y } = frame2(
          g2,
          T,
          box,
          [-10, 10],
          [0, 1],
          "β = 1/T",
          "средняя энергия частицы ⟨E⟩ (в долях m)",
          [[-10, "−10"], [-5, "−5"], [0, "0 (T = ±∞)"], [5, "5"], [10, "10"]],
          [[0, "0"], [0.25, "0,25"], [0.5, "0,5"], [ZERO_BETA_ENERGY, "0,589"], [0.75, "0,75"], [1, "1"]]
        );
        const pts = [];
        for (let i = 0; i <= 400; i++) {
          const b = -10 + 20 * i / 400;
          pts.push([X(b), Y(gasMeanEnergy(b))]);
        }
        curve2(g2, pts, T.ortho);
        g2.fillStyle = T.dim;
        g2.fillText("T < 0: медленное вещество", X(-9.5), Y(0.95) + 18);
        g2.fillText("T > 0: быстрый газ", X(4), Y(0.15));
        g2.fillText("T → 0⁻: всё покоится, ⟨E⟩ → m", X(-9.5), Y(0.95) + 36);
        g2.fillText("T → 0⁺: всё бесконечно быстро, ⟨E⟩ → 0", X(1.5), Y(0.03) - 4);
        const eb = gasMeanEnergy(st.be);
        g2.strokeStyle = T.accent;
        g2.lineWidth = 1;
        g2.beginPath();
        g2.moveTo(X(st.be), box.y);
        g2.lineTo(X(st.be), box.y + box.h);
        g2.stroke();
        g2.fillStyle = T.ortho;
        g2.beginPath();
        g2.arc(X(st.be), Y(eb), 6, 0, 2 * Math.PI);
        g2.fill();
        const ib = { x: box.x + box.w - 260, y: box.y + 30, w: 240, h: 120 };
        g2.fillStyle = T.bg;
        g2.fillRect(ib.x - 6, ib.y - 22, ib.w + 12, ib.h + 44);
        g2.strokeStyle = T.axis;
        g2.strokeRect(ib.x, ib.y, ib.w, ib.h);
        g2.fillStyle = T.dim;
        g2.font = "12.5px Spectral, serif";
        g2.fillText("доля частиц по углу θ (0° … 90°)", ib.x, ib.y - 8);
        const dens = [];
        let mx = 0;
        for (let i = 1; i < 180; i++) {
          const th = i / 2 * DEG, w = Math.exp(-st.be * Math.cos(th) + Math.abs(st.be)) * Math.sin(th) ** 2 * Math.cos(th);
          dens.push([i / 2, w]);
          mx = Math.max(mx, w);
        }
        curve2(g2, dens.map(([d, w]) => [ib.x + d / 90 * ib.w, ib.y + ib.h - w / (mx || 1) * ib.h * 0.92]), T.ortho, 1.8);
        const x45 = ib.x + ib.w / 2;
        g2.setLineDash([3, 3]);
        g2.strokeStyle = T.dim;
        g2.beginPath();
        g2.moveTo(x45, ib.y);
        g2.lineTo(x45, ib.y + ib.h);
        g2.stroke();
        g2.setLineDash([]);
        g2.fillText("v = 1", x45 + 3, ib.y + 14);
        g2.fillText("медленные", ib.x + 4, ib.y + ib.h + 16);
        g2.fillText("быстрые", ib.x + ib.w - 50, ib.y + ib.h + 16);
      } else if (st.sub === "contact") {
        const half = { x: box.x, y: box.y, w: box.w * 0.62, h: box.h };
        const n = Math.max(2, hist.length);
        const { X, Y } = frame2(g2, T, half, [0, Math.max(60, n)], [0, 1], "шаги обмена", "⟨E⟩ частицы (в долях m)", [[0, "0"]], [[0, "0"], [ZERO_BETA_ENERGY, "0,589 (T = ±∞)"], [1, "1"]]);
        g2.strokeStyle = T.accent;
        g2.setLineDash([3, 4]);
        g2.beginPath();
        g2.moveTo(half.x, Y(ZERO_BETA_ENERGY));
        g2.lineTo(half.x + half.w, Y(ZERO_BETA_ENERGY));
        g2.stroke();
        g2.setLineDash([]);
        curve2(g2, hist.map((p, i) => [X(i), Y(p.a)]), T.ortho);
        curve2(g2, hist.map((p, i) => [X(i), Y(p.b)]), T.ok);
        g2.fillStyle = T.ortho;
        g2.fillText("газ А", X(1) + 4, Y(hist[0].a) - 6);
        g2.fillStyle = T.ok;
        g2.fillText("газ Б", X(1) + 4, Y(hist[0].b) - 6);
        const hb = { x: box.x + box.w * 0.7, y: box.y, w: box.w * 0.3, h: box.h };
        g2.strokeStyle = T.axis;
        g2.strokeRect(hb.x, hb.y, hb.w, hb.h);
        g2.fillStyle = T.dim;
        g2.fillText("угол θ частиц (0° … 90°)", hb.x, hb.y - 8);
        if (gas) for (const [arr, col, k] of [[gas.A, T.ortho, 0], [gas.B, T.ok, 1]]) {
          const bins = new Array(30).fill(0);
          for (let i = 0; i < arr.length / 4; i++) {
            const th = Math.acos(Math.max(-1, Math.min(1, arr[4 * i])));
            bins[Math.min(29, Math.floor(th / (Math.PI / 2) * 30))]++;
          }
          const mx = Math.max(...bins) || 1;
          g2.fillStyle = col;
          g2.globalAlpha = 0.6;
          bins.forEach((c, i) => {
            const bw = hb.w / 30;
            const hh2 = c / mx * (hb.h / 2 - 8);
            g2.fillRect(hb.x + i * bw, hb.y + (k + 1) * hb.h / 2 - hh2, bw - 1, hh2);
          });
          g2.globalAlpha = 1;
        }
      } else {
        const b = band(st.w * DEG);
        const { X, Y } = frame2(
          g2,
          T,
          box,
          [0, 90],
          [0, 1.05],
          "угол φ на окружности дисперсии: 0° — медленный свет, 90° — бесконечно быстрый",
          "мощность излучения (норм.)",
          [[0, "0°"], [b.red / DEG, "кр."], [45, "45°"], [b.violet / DEG, "фиол."], [90, "90°"]],
          [[0, "0"], [0.5, "0,5"], [1, "1"]]
        );
        for (let i = 0; i < 300; i++) {
          const ph = (i + 0.5) / 300 * Math.PI / 2;
          if (isVisible(ph, b)) {
            g2.fillStyle = cssOfNm(nmOfPhi(ph, b), 0.18);
            g2.fillRect(X(ph / DEG), box.y, box.w / 300 + 1, box.h);
          }
        }
        const spec = (fn) => {
          const arr = [];
          let mx = 0;
          for (let i = 1; i < 600; i++) {
            const ph = i / 600 * Math.PI / 2;
            const v = fn(Math.cos(ph), st.T) * Math.sin(ph);
            arr.push([ph, v]);
            mx = Math.max(mx, v);
          }
          return arr.map(([ph, v]) => [X(ph / DEG), Y(v / (mx || 1))]);
        };
        curve2(g2, spec(classicalI), T.dim, 1.4);
        curve2(g2, spec(planckI), T.ortho, 2.4);
        g2.fillStyle = T.dim;
        g2.fillText("классический предел (серый)", box.x + 10, box.y + 18);
        const c = glowColor();
        g2.fillStyle = c.css;
        g2.beginPath();
        g2.arc(box.x + box.w - 40, box.y + 40, 26, 0, 2 * Math.PI);
        g2.fill();
        g2.strokeStyle = T.line;
        g2.stroke();
        g2.fillStyle = T.dim;
        g2.fillText("цвет тела", box.x + box.w - 70, box.y + 84);
      }
    }
    function glowColor() {
      const b = band(st.w * DEG);
      let r = 0, gg = 0, bb = 0, vis = 0, tot = 0;
      for (let i = 1; i < 600; i++) {
        const ph = i / 600 * Math.PI / 2, p = planckI(Math.cos(ph), st.T) * Math.sin(ph);
        tot += p;
        if (isVisible(ph, b)) {
          const c = linearLightOfNm(nmOfPhi(ph, b));
          r += c[0] * p;
          gg += c[1] * p;
          bb += c[2] * p;
          vis += p;
        }
      }
      const M2 = Math.max(r, gg, bb) || 1;
      const k = Math.min(1, vis / (tot || 1) * 6);
      return { css: `rgb(${toByte(r / M2 * k)},${toByte(gg / M2 * k)},${toByte(bb / M2 * k)})`, visFrac: vis / (tot || 1) };
    }
    function tempText(e) {
      const b = betaOfEnergy(e);
      if (!isFinite(b)) return b > 0 ? "0⁺" : "0⁻";
      if (Math.abs(b) < 1e-3) return "±∞";
      return fmt(1 / b, 3);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "particle") {
        const th = st.th * DEG, E = Math.cos(th), tp = particleT(1, E), vv = Math.tan(th);
        kids.push(facts([
          ["выбранная частица: $v = \\operatorname{tg} \\theta$", fmt(vv, 3)],
          ["её энергия $E = m \\cos \\theta$", fmt(E, 4), "ortho"],
          ["её температура T у них", Math.abs(st.th - 45) < 0.3 ? "±∞" : fmt(tp, 4), "ortho"],
          ["у нас при той же скорости", vv < 0.999 ? "E = " + fmt(1 / Math.sqrt(1 - vv * vv), 3) + ", T = " + fmt(particleT(-1, 1 / Math.sqrt(1 - vv * vv)), 4) : "быстрее света — нельзя", "ours"]
        ]));
        kids.push(
          facts([["$\\Omega(E)$ у них", "$\\propto  E\\cdot \\sqrt{m^{2} - E^{2}}$"], ["$\\Omega(E)$ у нас", "$\\propto  E\\cdot \\sqrt{E^{2} - m^{2}}$"], ["максимум $\\Omega$ у них", "$E = m/\\sqrt{2}, v = 1$"], ["T у них", "$E(m^{2} - E^{2})/(m^{2} - 2E^{2})$"]]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "У нас с ростом энергии число состояний растёт всегда, и температура положительна. У них оболочка энергии — окружность радиуса $\\sqrt{m^{2} - E^{2}}$ в импульсном пространстве: она растёт, пока частица медленнее 1, и сжимается, когда быстрее."),
            h("p", null, "Поэтому медленная частица имеет температуру чуть ниже нуля, на скорости 1 температура проходит через $\\pm \\infty$, а очень быстрая — к нулю сверху. Отрицательная температура «горячее бесконечной»: энергия всегда течёт от $T < 0$ к $T > 0$.")
          )
        );
      } else if (st.sub === "gas") {
        const eb = gasMeanEnergy(st.be);
        kids.push(facts([["$\\beta$", fmt(st.be, 2)], ["T", Math.abs(st.be) < 0.025 ? "±∞" : fmt(1 / st.be, 3)], ["$\\langle E\\rangle$ при этой $\\beta$", fmt(eb, 4), "ortho"], ["средний угол мировой линии", "≈ " + fmt(Math.acos(Math.min(1, eb)) / DEG, 1) + "° по $\\langle E\\rangle$"]]));
        kids.push(
          facts([["$\\langle E\\rangle$ при $T = \\pm \\infty$", "$3\\pi/16\\cdot m \\approx  0{,}589m$"], ["$T \\to  0^{-}$", "$\\langle E\\rangle  \\to  m$ (покой)"], ["$T \\to  0^{+}$", "$\\langle E\\rangle  \\to  0$ (бесконечные скорости)"]]),
          fx(String.raw`Z \propto \int_0^1 e^{-\beta m\sqrt{1-s^2}}\,s^2\,ds,\qquad s = p/m`, String.raw`\langle E\rangle = m\,\bigl\langle\sqrt{1-s^2}\bigr\rangle`),
          h("div", { class: "explain" }, h("p", null, "Обычное, медленное вещество ортогонального мира живёт при небольшой отрицательной температуре. Нагреть его — значит разогнать частицы, то есть отнять у него энергию: $\\beta$ растёт от $-\\infty$ к 0 и дальше, а энергия падает."))
        );
      } else if (st.sub === "contact" && hist.length) {
        const a = hist[hist.length - 1].a, b = hist[hist.length - 1].b, a0 = hist[0].a, b0 = hist[0].b;
        kids.push(
          facts([
            ["газ А: $\\langle E\\rangle$", fmt(a, 4) + " (было " + fmt(a0, 3) + ")", "ortho"],
            ["газ А: T (по $\\langle E\\rangle$)", tempText(a), "ortho"],
            ["газ Б: $\\langle E\\rangle$", fmt(b, 4) + " (было " + fmt(b0, 3) + ")"],
            ["газ Б: T (по $\\langle E\\rangle$)", tempText(b)],
            ["сумма энергий", fmt(a + b, 6)],
            ["шагов", String(gas ? gas.step : 0)]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, a0 > b0 + 0.02 ? "Полная энергия течёт от А к Б: " + (betaOfEnergy(a0) < 0 && betaOfEnergy(b0) > 0 ? "от отрицательной температуры к положительной — отрицательная горячее." : "от горячего к холодному в смысле $T = \\Omega/\\Omega'$.") + " Но полная энергия здесь противоположна кинетической: у А она падает — его частицы разгоняются; у Б растёт — частицы тормозятся." : b0 > a0 + 0.02 ? "Полная энергия течёт от Б к А, кинетическая — наоборот: частицы Б разгоняются, частицы А тормозятся." : "Газы почти в равновесии."),
            h("p", null, "У Игана это сказано так: система с отрицательной температурой получает кинетическую энергию от системы с положительной. Температуры — оценка по средней энергии, как если бы каждый газ был в равновесии.")
          )
        );
      } else if (st.sub === "glow") {
        const c = glowColor();
        kids.push(
          facts([["T", fmt(st.T, 3)], ["доля видимого света", fmt(c.visFrac * 100, 2) + " %"], ["цвет", h("span", { style: { color: c.css } }, "■■■")]]),
          fx(String.raw`u(\omega) \propto \frac{\omega^2\sqrt{\omega_m^2 - \omega^2}}{e^{\omega/T} - 1}`, String.raw`I(\omega) \propto \frac{\omega\,(\omega_m^2 - \omega^2)}{e^{\omega/T} - 1}`, String.raw`\omega = \omega_m\cos\varphi`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Испускаемая мощность сильнее всего у $\\omega \\to  0$, то есть у бесконечно быстрого света за фиолетовым краем. Классический предел — перевёрнутая парабола с пиком там же. Ультрафиолетовой катастрофы нет: частоты ограничены сверху $\\omega_{m}$."),
            h("p", null, "Газ фотонов всегда имеет положительную температуру: свет, рождаясь, открывает новые состояния. Обычное вещество при $T < 0$ «горячее» любого света — энергия течёт от вещества к свету, вещество теряет полную энергию и разгоняется. Если рождение света не сдержано, оно кончается разлётом вещества в релятивистский газ; у Игана от этого спасают квантовые законы твёрдого тела и управляемое, неравновесное свечение — так светятся растения его мира.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Формулы — из заметок Игана «Riemannian Thermodynamics» и «[Extra]». Газ в «контакте» — расчёт столкновений; «температура» по средней энергии — оценка."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "heat",
      title: "Тепло",
      hint: "Температура, газ, свечение",
      el: L.el,
      activate() {
        sync();
        if (st.sub === "contact" && !gas) restartGas();
        draw();
        passport();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF9, s);
        if (!["particle", "gas", "contact", "glow"].includes(st.sub)) st.sub = "particle";
        for (const k of Object.keys(sl)) sl[k].set(st[k]);
        gas = null;
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/chart.js
  function fitCanvas(canvas, over) {
    const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    const W = Math.max(10, Math.round(r.width)), H = Math.max(10, Math.round(r.height));
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const g2 = over || canvas.getContext("2d");
    g2.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g: g2, W, H };
  }
  function frame(g2, T, box, xr, yr, xl, yl, xt, yt, log = {}) {
    const { x, y, w, h: h2 } = box;
    const tx = log.x ? Math.log10 : (v) => v, ty = log.y ? Math.log10 : (v) => v;
    const X = (v) => x + (tx(v) - tx(xr[0])) / (tx(xr[1]) - tx(xr[0])) * w;
    const Y = (v) => y + h2 - (ty(v) - ty(yr[0])) / (ty(yr[1]) - ty(yr[0])) * h2;
    g2.strokeStyle = T.axis;
    g2.lineWidth = 1;
    g2.strokeRect(x, y, w, h2);
    g2.fillStyle = T.dim;
    g2.font = "12.5px Spectral, serif";
    for (const v of xt || []) {
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(X(v[0]), y);
      g2.lineTo(X(v[0]), y + h2);
      g2.stroke();
      g2.fillText(v[1], X(v[0]) - 8, y + h2 + 16);
    }
    for (const v of yt || []) {
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(x, Y(v[0]));
      g2.lineTo(x + w, Y(v[0]));
      g2.stroke();
      g2.fillText(v[1], x - 6 - g2.measureText(v[1]).width, Y(v[0]) + 4);
    }
    if (xl) g2.fillText(xl, x + w - g2.measureText(xl).width, y + h2 + 32);
    if (yl) g2.fillText(yl, x, y - 8);
    return { X, Y };
  }
  function curve(g2, pts, col, w = 2.2, dash) {
    g2.strokeStyle = col;
    g2.lineWidth = w;
    if (dash) g2.setLineDash(dash);
    g2.beginPath();
    let pen = false;
    for (const p of pts) {
      if (!p || !isFinite(p[0]) || !isFinite(p[1])) {
        pen = false;
        continue;
      }
      if (pen) g2.lineTo(p[0], p[1]);
      else {
        g2.moveTo(p[0], p[1]);
        pen = true;
      }
    }
    g2.stroke();
    if (dash) g2.setLineDash([]);
  }
  function arrow(g2, x0, y0, x1, y1, col, w = 2, head = 8) {
    g2.strokeStyle = col;
    g2.fillStyle = col;
    g2.lineWidth = w;
    g2.beginPath();
    g2.moveTo(x0, y0);
    g2.lineTo(x1, y1);
    g2.stroke();
    const a = Math.atan2(y1 - y0, x1 - x0), L = Math.hypot(x1 - x0, y1 - y0);
    if (L < 2) return;
    const hh = Math.min(head, L * 0.5);
    g2.beginPath();
    g2.moveTo(x1, y1);
    g2.lineTo(x1 - hh * Math.cos(a - 0.4), y1 - hh * Math.sin(a - 0.4));
    g2.lineTo(x1 - hh * Math.cos(a + 0.4), y1 - hh * Math.sin(a + 0.4));
    g2.closePath();
    g2.fill();
  }
  function label(g2, T, s, x, y, col) {
    g2.fillStyle = col || T.dim;
    g2.font = "12.5px Spectral, serif";
    g2.fillText(s, x, y);
  }

  // src/core/cosmos.js
  function rhs(sigma, p, a) {
    const k = p.k, mu = p.mu || 0, L = p.lam || 0, rh = p.rh || 0;
    if (sigma > 0) return k + 2 * mu / a + (rh - L) * a * a;
    return -k + 2 * mu / a + (rh + L) * a * a;
  }
  var dF = (sigma, p, a) => {
    const h2 = 1e-6 * Math.max(1e-3, a);
    return (rhs(sigma, p, a + h2) - rhs(sigma, p, a - h2)) / (2 * h2);
  };
  function vacuumShape(p) {
    const s = (p.rh || 0) - (p.lam || 0);
    if (Math.abs(s) < 1e-9) return "R4";
    return s < 0 ? "S4" : "H4";
  }
  function history2(sigma, p, opts = {}) {
    const tauMax = opts.tauMax || 12, aCap = opts.aCap || 8, maxSteps = opts.maxSteps || 2e4;
    let a = opts.a0 || ((p.mu || 0) > 0 ? 1e-4 : 1e-6);
    let F0 = rhs(sigma, p, a), v, tau, pts, bounce = false;
    if (F0 > 0) {
      v = Math.sqrt(F0);
      tau = (p.mu || 0) > 0 ? Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * p.mu)) : a;
      pts = [[0, 0], [tau, a]];
    } else {
      let x = a;
      while (x < aCap && rhs(sigma, p, x) <= 0) x *= 1.02;
      if (x >= aCap) return { pts: [[0, a]], end: "none" };
      let lo = x / 1.02;
      for (let i = 0; i < 80; i++) {
        const m = (lo + x) / 2;
        if (rhs(sigma, p, m) > 0) x = m;
        else lo = m;
      }
      a = x;
      v = 1e-9;
      tau = 0;
      pts = [[0, a]];
      bounce = true;
    }
    let end = "time", apex = null;
    const acc = (x) => dF(sigma, p, x) / 2;
    for (let i = 0; i < maxSteps && tau < tauMax; i++) {
      const dt = Math.min(0.01, 0.02 * a / (Math.abs(v) + 1e-9));
      const k1a = v, k1v = acc(a);
      const k2a = v + 0.5 * dt * k1v, k2v = acc(Math.max(1e-9, a + 0.5 * dt * k1a));
      const k3a = v + 0.5 * dt * k2v, k3v = acc(Math.max(1e-9, a + 0.5 * dt * k2a));
      const k4a = v + dt * k3v, k4v = acc(Math.max(1e-9, a + dt * k3a));
      const an = a + dt / 6 * (k1a + 2 * k2a + 2 * k3a + k4a), vn = v + dt / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
      if (v > 0 && vn <= 0 && !apex) apex = [tau + dt, an];
      tau += dt;
      a = an;
      v = vn;
      const F = rhs(sigma, p, Math.max(a, 1e-9));
      if (F > 0 && Math.abs(v) > 1e-3) v = Math.sign(v) * Math.sqrt(F);
      if (v < 0 && a <= 1e-4 || !isFinite(a)) {
        pts.push([tau, 0]);
        end = "crunch";
        break;
      }
      pts.push([tau, a]);
      if (a > aCap) {
        end = "open";
        break;
      }
    }
    return { pts, end, apex, bounce };
  }
  function aMax(sigma, p) {
    let lo = (p.mu || 0) > 0 ? 1e-6 : 1e-9, hi = lo;
    if (!(rhs(sigma, p, lo) > 0)) return 0;
    for (let i = 0; i < 200; i++) {
      hi *= 1.5;
      if (hi > 1e7) return Infinity;
      if (rhs(sigma, p, hi) <= 0) break;
    }
    if (rhs(sigma, p, hi) > 0) return Infinity;
    for (let i = 0; i < 100; i++) {
      const m = (lo + hi) / 2;
      if (rhs(sigma, p, m) > 0) lo = m;
      else hi = m;
    }
    return (lo + hi) / 2;
  }
  function lifetime(sigma, p) {
    const A = aMax(sigma, p);
    if (!isFinite(A) || A <= 0) return Infinity;
    const n = 4e3;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n * Math.PI / 2, a = A * Math.sin(u) ** 2, da = A * 2 * Math.sin(u) * Math.cos(u) * (Math.PI / 2 / n);
      const F = rhs(sigma, p, a);
      if (F > 0) s += da / Math.sqrt(F);
    }
    return 2 * s;
  }
  function sphereRadius(p) {
    const s = (p.lam || 0) - (p.rh || 0);
    return s > 0 ? 1 / Math.sqrt(s) : Infinity;
  }
  function growth(sigma, p, opts = {}) {
    const tauMax = opts.tauMax || 14, aCap = opts.aCap || 6, mu = p.mu || 0;
    const acc = (a2) => dF(sigma, p, a2) / 2;
    let a = 1e-3, v = Math.sqrt(rhs(sigma, p, a)), tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu));
    let d = a, dv = v;
    const pts = [[tau, a, d]];
    const f2 = (y) => {
      const [A, V, Dd, DV] = y;
      return [V, acc(A), DV, -2 * V / A * DV + 3 * mu / (A * A * A) * Dd];
    };
    let end = "time";
    for (let i = 0; i < 4e4 && tau < tauMax; i++) {
      const dt = Math.min(5e-3, 0.01 * a / (Math.abs(v) + 1e-9));
      const y = [a, v, d, dv];
      const k1 = f2(y), k2 = f2(y.map((q, j) => q + 0.5 * dt * k1[j])), k3 = f2(y.map((q, j) => q + 0.5 * dt * k2[j])), k4 = f2(y.map((q, j) => q + dt * k3[j]));
      [a, v, d, dv] = y.map((q, j) => q + dt / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
      tau += dt;
      if (!(a > 2e-3) && v < 0) {
        end = "crunch";
        break;
      }
      if (a > aCap) {
        end = "open";
        break;
      }
      pts.push([tau, a, d]);
    }
    return { pts, end };
  }
  function topHat(sigma, p, deltaI, aI = 0.02) {
    const mu = p.mu || 0, muL = mu * (1 + deltaI);
    const v2 = rhs(sigma, p, aI);
    const kL = sigma > 0 ? v2 - 2 * muL / aI + (p.lam || 0) * aI * aI : -(v2 - 2 * muL / aI - (p.lam || 0) * aI * aI);
    const pl = { k: kL, mu: muL, lam: p.lam || 0, rh: 0 };
    const lump = history2(sigma, pl, { tauMax: 60, aCap: 60 });
    const bg = history2(sigma, { ...p, rh: 0 }, { tauMax: 60, aCap: 60 });
    const tEnd = (h2) => h2.end === "crunch" ? h2.pts[h2.pts.length - 1][0] : Infinity;
    return { lump: lump.pts, bg: bg.pts, tLump: tEnd(lump), tBg: tEnd(bg), kL };
  }
  function tides(p, a) {
    const F = rhs(1, p, a), app = dF(1, p, a) / 2;
    return { Kt: -app / a, Ks: (p.k - F) / (a * a) };
  }
  var tideAt = (t, theta) => Math.cos(theta) ** 2 * t.Kt + Math.sin(theta) ** 2 * t.Ks;
  function sheets(sigma, p, opts = {}) {
    const n = opts.n || 1e3, amp = opts.amp || 0.5, seed = opts.seed || 1, aI = 0.02, snaps = opts.snaps || 60;
    const mu = p.mu || 0, acc = (a2) => dF(sigma, p, a2) / 2;
    let rs = seed >>> 0;
    const rnd = () => {
      rs = rs * 1664525 + 1013904223 >>> 0;
      return rs / 4294967296;
    };
    const modes = [];
    for (let k = 1; k <= 6; k++) modes.push({ k, A: amp / (k * 2 * Math.PI) / Math.sqrt(k), ph: 2 * Math.PI * rnd() });
    let a = aI, va = Math.sqrt(rhs(sigma, p, a)), tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu));
    const x = new Float64Array(n), v = new Float64Array(n), idx = new Int32Array(n);
    for (let i = 0; i < n; i++) idx[i] = i;
    for (let i = 0; i < n; i++) {
      const q = (i + 0.5) / n;
      let psi = 0;
      for (const md2 of modes) psi += md2.A * Math.sin(2 * Math.PI * md2.k * q + md2.ph);
      x[i] = q + psi * aI;
      v[i] = psi * va;
    }
    const out = [];
    let apex = false, step3 = 0;
    const tauMax = opts.tauMax || 14, every = opts.every || 40;
    while (tau < tauMax && step3 < 4e4) {
      const H = va / a, dt = Math.min(4e-3, 0.01 * a / Math.abs(va || 1e-9));
      const xs = idx;
      for (let r = 1; r < n; r++) {
        const i = xs[r], xi = x[i];
        let q = r - 1;
        while (q >= 0 && x[xs[q]] > xi) {
          xs[q + 1] = xs[q];
          q--;
        }
        xs[q + 1] = i;
      }
      let mean = 0;
      for (let i = 0; i < n; i++) mean += x[i];
      mean /= n;
      const g2 = 3 * mu / (a * a * a), c = mean - 0.5;
      for (let r = 0; r < n; r++) {
        const i = xs[r];
        const f2 = g2 * (x[i] - (c + (r + 0.5) / n));
        v[i] += dt * (f2 - 2 * H * v[i]);
      }
      for (let i = 0; i < n; i++) x[i] += dt * v[i];
      const am = a + 0.5 * dt * va, vm = va + 0.5 * dt * acc(a);
      a += dt * vm;
      va += dt * acc(am);
      tau += dt;
      step3++;
      if (va < 0) apex = true;
      if (apex && a < 0.08 || a > (opts.aCap || 6)) break;
      if (step3 % every === 0) out.push({ tau, a, x: Float64Array.from(x, (q) => q - Math.floor(q)), v: Float64Array.from(v) });
      if (out.length > snaps * 20) break;
    }
    return out;
  }

  // src/core/pm3d.js
  function fft3(re, im, N, inverse) {
    const r = new Float64Array(N), m = new Float64Array(N);
    for (let ax = 0; ax < 3; ax++) {
      const stride = ax === 0 ? 1 : ax === 1 ? N : N * N;
      for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
        let base;
        if (ax === 0) base = a * N * N + b * N;
        else if (ax === 1) base = a * N * N + b;
        else base = a * N + b;
        for (let i = 0; i < N; i++) {
          r[i] = re[base + i * stride];
          m[i] = im[base + i * stride];
        }
        fft1(r, m, inverse);
        for (let i = 0; i < N; i++) {
          re[base + i * stride] = r[i];
          im[base + i * stride] = m[i];
        }
      }
    }
  }
  var kOf = (i, N) => 2 * Math.PI * (i < N / 2 ? i : i - N);
  function deposit(pos, N, rho) {
    rho.fill(0);
    const n = pos.length / 3, w0 = N * N * N / n;
    for (let p = 0; p < n; p++) {
      const gx = pos[3 * p] * N - 0.5, gy = pos[3 * p + 1] * N - 0.5, gz = pos[3 * p + 2] * N - 0.5;
      const ix = Math.floor(gx), iy = Math.floor(gy), iz = Math.floor(gz), fx2 = gx - ix, fy = gy - iy, fz = gz - iz;
      for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
        const w = (dx ? fx2 : 1 - fx2) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
        const X = (ix + dx + N) % N, Y = (iy + dy + N) % N, Z = (iz + dz + N) % N;
        rho[(Z * N + Y) * N + X] += w * w0;
      }
    }
    for (let i = 0; i < rho.length; i++) rho[i] -= 1;
  }
  function interp(field, N, x, y, z) {
    const gx = x * N - 0.5, gy = y * N - 0.5, gz = z * N - 0.5;
    const ix = Math.floor(gx), iy = Math.floor(gy), iz = Math.floor(gz), fx2 = gx - ix, fy = gy - iy, fz = gz - iz;
    let s = 0;
    for (let dz = 0; dz < 2; dz++) for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) {
      const w = (dx ? fx2 : 1 - fx2) * (dy ? fy : 1 - fy) * (dz ? fz : 1 - fz);
      s += w * field[((iz + dz + N) % N * N + (iy + dy + N) % N) * N + (ix + dx + N) % N];
    }
    return s;
  }
  function accel(rho, N, G) {
    const re = Float64Array.from(rho), im = new Float64Array(rho.length);
    fft3(re, im, N, false);
    const gs = [0, 1, 2].map(() => ({ re: new Float64Array(rho.length), im: new Float64Array(rho.length) }));
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (z * N + y) * N + x, kx = kOf(x, N), ky = kOf(y, N), kz = kOf(z, N), k2 = kx * kx + ky * ky + kz * kz;
      if (!k2) continue;
      const ar = -G * re[i] / k2, ai = -G * im[i] / k2;
      const ks = [kx, ky, kz];
      for (let c = 0; c < 3; c++) {
        gs[c].re[i] = ks[c] * ai;
        gs[c].im[i] = -ks[c] * ar;
      }
    }
    for (const g2 of gs) fft3(g2.re, g2.im, N, true);
    return gs.map((g2) => g2.re);
  }
  function initial2(N, amp, seed, n = -1, aI = 0.03) {
    let s = seed >>> 0;
    const R = () => {
      s = s * 1664525 + 1013904223 >>> 0;
      return (s + 0.5) / 4294967296;
    };
    const gauss = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(2 * Math.PI * R());
    const M2 = N * N * N, dre = new Float64Array(M2), dim = new Float64Array(M2);
    const kc = 2 * Math.PI * N / 8;
    for (let i = 0; i < M2; i++) dre[i] = gauss();
    fft3(dre, dim, N, false);
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (z * N + y) * N + x, k = Math.hypot(kOf(x, N), kOf(y, N), kOf(z, N));
      const f2 = k ? Math.sqrt(Math.pow(k, n) * Math.exp(-(k / kc) * (k / kc))) : 0;
      dre[i] *= f2;
      dim[i] *= f2;
    }
    const tr2 = Float64Array.from(dre), ti = Float64Array.from(dim);
    fft3(tr2, ti, N, true);
    let ss = 0;
    for (let i = 0; i < M2; i++) ss += tr2[i] * tr2[i];
    const norm = amp / Math.sqrt(ss / M2);
    const ps = [0, 1, 2].map(() => ({ re: new Float64Array(M2), im: new Float64Array(M2) }));
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (z * N + y) * N + x, ks = [kOf(x, N), kOf(y, N), kOf(z, N)], k2 = ks[0] ** 2 + ks[1] ** 2 + ks[2] ** 2;
      if (!k2) continue;
      for (let c = 0; c < 3; c++) {
        ps[c].re[i] = -ks[c] * dim[i] * norm / k2;
        ps[c].im[i] = ks[c] * dre[i] * norm / k2;
      }
    }
    for (const p of ps) fft3(p.re, p.im, N, true);
    const pos = new Float64Array(3 * M2), psi = new Float64Array(3 * M2);
    for (let z = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = (z * N + y) * N + x;
      const q = [(x + 0.5) / N, (y + 0.5) / N, (z + 0.5) / N];
      for (let c = 0; c < 3; c++) {
        psi[3 * i + c] = ps[c].re[i];
        pos[3 * i + c] = q[c] + aI * ps[c].re[i];
      }
    }
    return { pos, psi, aI };
  }
  function* runPM(sigma, p, opts) {
    const N = opts.N || 32, img = opts.img || 96, mu = p.mu;
    const ini = initial2(N, opts.amp || 1, opts.seed || 1, opts.n ?? -1);
    const pos = ini.pos, M2 = pos.length / 3, vel = new Float64Array(3 * M2), rho = new Float64Array(N * N * N);
    let a = ini.aI, va = Math.sqrt(rhs(sigma, p, a));
    for (let i = 0; i < 3 * M2; i++) vel[i] = ini.psi[i] * va;
    const acc = (x) => {
      const h2 = 1e-6 * Math.max(1e-3, x);
      return (rhs(sigma, p, x + h2) - rhs(sigma, p, x - h2)) / (4 * h2);
    };
    let tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu)), apex = false, step3 = 0;
    const snap = () => {
      const im = new Float32Array(img * img);
      for (let q = 0; q < M2; q++) {
        const ix = Math.floor(pos[3 * q] * img) % img, iy = Math.floor(pos[3 * q + 1] * img) % img;
        im[iy * img + ix]++;
      }
      let s2 = 0;
      for (let i = 0; i < rho.length; i++) s2 += rho[i] * rho[i];
      return { tau, a, img: im, rms: Math.sqrt(s2 / rho.length), size: img, perCell: M2 / (img * img) };
    };
    while (step3 < (opts.maxSteps || 600)) {
      const dt = Math.min(opts.dtMax || 0.05, 0.03 * a / Math.abs(va || 1e-9));
      deposit(pos, N, rho);
      const g2 = accel(rho, N, 3 * mu / (a * a * a));
      const H = va / a;
      for (let q = 0; q < M2; q++) for (let c = 0; c < 3; c++) {
        const gi = interp(g2[c], N, pos[3 * q], pos[3 * q + 1], pos[3 * q + 2]);
        const k = 3 * q + c;
        vel[k] += dt * (gi - 2 * H * vel[k]);
      }
      for (let k = 0; k < 3 * M2; k++) {
        pos[k] += dt * vel[k];
        pos[k] -= Math.floor(pos[k]);
      }
      const am = a + 0.5 * dt * va, vm = va + 0.5 * dt * acc(a);
      a += dt * vm;
      va += dt * acc(am);
      tau += dt;
      step3++;
      if (va < 0) apex = true;
      if (step3 % (opts.every || 4) === 0) yield snap();
      if (apex && a < (opts.aStop || 0.12) || a > (opts.aCap || 4) || tau > (opts.tauMax || 14)) break;
    }
    yield snap();
  }

  // src/render/pmgl.js
  var ATLAS = `
uniform float uN;
ivec3 cellOf(ivec2 p) { int N = int(uN); return ivec3(p.x % N, p.y % N, (p.y / N) * 8 + p.x / N); }
ivec2 pixOf(ivec3 c) { int N = int(uN); return ivec2(c.x + (c.z % 8) * N, c.y + (c.z / 8) * N); }
`;
  var HEAD = "#version 300 es\nprecision highp float;\nprecision highp int;\n";
  var FFT_FS2 = HEAD + ATLAS + `
uniform sampler2D uIn; uniform float uSub, uSign; uniform int uAxis; out vec4 o;
vec2 cm(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec3 c = cellOf(p);
  int idx = uAxis == 0 ? c.x : (uAxis == 1 ? c.y : c.z);
  float half_ = uSub * 0.5, fi = float(idx);
  int even = int(floor(fi / uSub) * half_ + mod(fi, half_)), odd = even + int(uN * 0.5);
  ivec3 ce = c, co = c;
  if (uAxis == 0) { ce.x = even; co.x = odd; } else if (uAxis == 1) { ce.y = even; co.y = odd; } else { ce.z = even; co.z = odd; }
  vec4 e = texelFetch(uIn, pixOf(ce), 0), d = texelFetch(uIn, pixOf(co), 0);
  float ang = uSign * 6.283185307179586 * fi / uSub;
  vec2 tw = vec2(cos(ang), sin(ang));
  o = vec4(e.xy + cm(tw, d.xy), e.zw + cm(tw, d.zw));
}`;
  var DEP_VS = HEAD + ATLAS + `
uniform sampler2D uPos; uniform vec2 uA; out float vW;
void main() {
  int id = gl_VertexID, pid = id >> 3, k = id & 7, W = int(uA.x);
  vec3 x = texelFetch(uPos, ivec2(pid % W, pid / W), 0).xyz;
  vec3 gp = x * uN - 0.5, i0 = floor(gp), f = gp - i0;
  ivec3 d = ivec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
  vec3 w3 = mix(1.0 - f, f, vec3(d));
  vW = w3.x * w3.y * w3.z;
  int N = int(uN);
  ivec3 c = (ivec3(i0) + d + N) % N;
  gl_Position = vec4((vec2(pixOf(c)) + 0.5) / uA * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
  var ONE_FS = HEAD + "in float vW; out vec4 o; void main() { o = vec4(vW, 0.0, 0.0, 0.0); }";
  var POISSON_FS = HEAD + ATLAS + `
uniform sampler2D uF; uniform float uG; uniform int uPart; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy); ivec3 c = cellOf(p); int N = int(uN);
  vec3 k = 6.283185307179586 * vec3(c.x < N / 2 ? c.x : c.x - N, c.y < N / 2 ? c.y : c.y - N, c.z < N / 2 ? c.z : c.z - N);
  float k2 = dot(k, k);
  if (k2 == 0.0) { o = vec4(0.0); return; }
  vec2 dk = texelFetch(uF, p, 0).xy;
  float ar = -uG * dk.x / k2, ai = -uG * dk.y / k2;
  o = uPart == 0 ? vec4(k.x * ai, -k.x * ar, k.y * ai, -k.y * ar) : vec4(k.z * ai, -k.z * ar, 0.0, 0.0);
}`;
  var VEL_FS = HEAD + ATLAS + `
uniform sampler2D uPos, uVel, uG1, uG2; uniform float uDt, uH, uScale; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec3 x = texelFetch(uPos, p, 0).xyz, v = texelFetch(uVel, p, 0).xyz;
  vec3 gp = x * uN - 0.5, i0 = floor(gp), f = gp - i0, acc = vec3(0.0);
  int N = int(uN);
  for (int k = 0; k < 8; k++) {
    ivec3 d = ivec3(k & 1, (k >> 1) & 1, (k >> 2) & 1);
    vec3 w3 = mix(1.0 - f, f, vec3(d));
    ivec2 q = pixOf((ivec3(i0) + d + N) % N);
    vec4 a = texelFetch(uG1, q, 0), b = texelFetch(uG2, q, 0);
    acc += w3.x * w3.y * w3.z * vec3(a.x, a.z, b.x);
  }
  o = vec4(v + uDt * (acc * uScale - 2.0 * uH * v), 0.0);
}`;
  var POS_FS = HEAD + `
uniform sampler2D uPos, uVel; uniform float uDt; out vec4 o;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); o = vec4(fract(texelFetch(uPos, p, 0).xyz + uDt * texelFetch(uVel, p, 0).xyz), 0.0); }`;
  var PROJ_VS = HEAD + `
uniform sampler2D uPos; uniform float uImg, uW;
void main() {
  int id = gl_VertexID, W = int(uW);
  vec3 x = texelFetch(uPos, ivec2(id % W, id / W), 0).xyz;
  vec2 ij = mod(floor(x.xy * uImg), uImg);
  gl_Position = vec4((ij + 0.5) / uImg * 2.0 - 1.0, 0.0, 1.0);
  gl_PointSize = 1.0;
}`;
  var PROJ_FS = HEAD + "out vec4 o; void main() { o = vec4(1.0, 0.0, 0.0, 0.0); }";
  var SQ_FS = HEAD + "uniform sampler2D uIn; out vec4 o; void main() { float r = texelFetch(uIn, ivec2(gl_FragCoord.xy), 0).x - 1.0; o = vec4(r * r, 0.0, 0.0, 0.0); }";
  var SUM_FS = HEAD + `
uniform sampler2D uIn; out vec4 o;
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy) * 2, s = textureSize(uIn, 0); float a = 0.0;
  for (int j = 0; j < 2; j++) for (int i = 0; i < 2; i++) { ivec2 q = p + ivec2(i, j); if (q.x < s.x && q.y < s.y) a += texelFetch(uIn, q, 0).x; }
  o = vec4(a, 0.0, 0.0, 0.0);
}`;
  function createPMGL(g2, N) {
    if (N < 8 || N & N - 1) throw new Error("N — степень двойки ≥ 8");
    const AW = N * 8, AH = N * N / 8, M2 = N * N * N;
    const P2 = {
      fft: program(g2, FULL_VS, FFT_FS2),
      dep: program(g2, DEP_VS, ONE_FS),
      poisson: program(g2, FULL_VS, POISSON_FS),
      vel: program(g2, FULL_VS, VEL_FS),
      pos: program(g2, FULL_VS, POS_FS),
      proj: program(g2, PROJ_VS, PROJ_FS),
      sq: program(g2, FULL_VS, SQ_FS),
      sum: program(g2, FULL_VS, SUM_FS)
    };
    const vao = g2.createVertexArray();
    const blendFmt = g2.floatBlend ? "RGBA32F" : "RGBA16F";
    const rho = target(g2, AW, AH, blendFmt);
    const A = [target(g2, AW, AH), target(g2, AW, AH)];
    const G1 = [target(g2, AW, AH), target(g2, AW, AH)], G2 = [target(g2, AW, AH), target(g2, AW, AH)];
    const red = [];
    {
      let w = AW, h2 = AH;
      while (w > 1 || h2 > 1) {
        w = Math.max(1, Math.ceil(w / 2));
        h2 = Math.max(1, Math.ceil(h2 / 2));
        red.push(target(g2, w, h2));
      }
    }
    const sq = target(g2, AW, AH);
    const projs = /* @__PURE__ */ new Map();
    const at = (pr) => g2.uniform1f(pr.u.uN, N);
    function fft32(src, bufs, sign) {
      let a = src, b = src === bufs[0] ? bufs[1] : bufs[0];
      for (const axis of [0, 1, 2]) for (let sub = 2; sub <= N; sub *= 2) {
        pass(g2, P2.fft, b, (pr) => {
          bindTex(g2, pr, "uIn", a, 0);
          at(pr);
          g2.uniform1f(pr.u.uSub, sub);
          g2.uniform1f(pr.u.uSign, sign);
          g2.uniform1i(pr.u.uAxis, axis);
        });
        a = b;
        b = a === bufs[0] ? bufs[1] : bufs[0];
      }
      return a;
    }
    function deposit2(posT) {
      g2.bindFramebuffer(g2.FRAMEBUFFER, rho.fb);
      g2.viewport(0, 0, AW, AH);
      g2.clearColor(0, 0, 0, 0);
      g2.clear(g2.COLOR_BUFFER_BIT);
      g2.useProgram(P2.dep.p);
      bindTex(g2, P2.dep, "uPos", posT, 0);
      at(P2.dep);
      g2.uniform2f(P2.dep.u.uA, AW, AH);
      g2.enable(g2.BLEND);
      g2.blendFunc(g2.ONE, g2.ONE);
      g2.blendEquation(g2.FUNC_ADD);
      g2.drawArrays(g2.POINTS, 0, 8 * M2);
      g2.disable(g2.BLEND);
    }
    function readOne(t) {
      const out = new Float32Array(4);
      g2.bindFramebuffer(g2.FRAMEBUFFER, t.fb);
      g2.readPixels(0, 0, 1, 1, g2.RGBA, g2.FLOAT, out);
      return out[0];
    }
    function rms() {
      pass(g2, P2.sq, sq, (pr) => bindTex(g2, pr, "uIn", rho, 0));
      let src = sq;
      for (const r of red) {
        pass(g2, P2.sum, r, (pr) => bindTex(g2, pr, "uIn", src, 0));
        src = r;
      }
      return Math.sqrt(readOne(src) / M2);
    }
    function projection(posT, img) {
      let t = projs.get(img);
      if (!t) {
        t = target(g2, img, img, blendFmt);
        projs.set(img, t);
      }
      g2.bindFramebuffer(g2.FRAMEBUFFER, t.fb);
      g2.viewport(0, 0, img, img);
      g2.clearColor(0, 0, 0, 0);
      g2.clear(g2.COLOR_BUFFER_BIT);
      g2.useProgram(P2.proj.p);
      bindTex(g2, P2.proj, "uPos", posT, 0);
      g2.uniform1f(P2.proj.u.uImg, img);
      g2.uniform1f(P2.proj.u.uW, AW);
      g2.enable(g2.BLEND);
      g2.blendFunc(g2.ONE, g2.ONE);
      g2.drawArrays(g2.POINTS, 0, M2);
      g2.disable(g2.BLEND);
      const raw = new Float32Array(4 * img * img);
      g2.readPixels(0, 0, img, img, g2.RGBA, g2.FLOAT, raw);
      const out = new Float32Array(img * img);
      for (let i = 0; i < out.length; i++) out[i] = raw[4 * i];
      return out;
    }
    function upload(t, data3) {
      const d = new Float32Array(4 * M2);
      for (let i = 0; i < M2; i++) {
        d[4 * i] = data3[3 * i];
        d[4 * i + 1] = data3[3 * i + 1];
        d[4 * i + 2] = data3[3 * i + 2];
      }
      g2.bindTexture(g2.TEXTURE_2D, t.t);
      g2.texSubImage2D(g2.TEXTURE_2D, 0, 0, 0, AW, AH, g2.RGBA, g2.FLOAT, d);
    }
    function download(t) {
      const raw = new Float32Array(4 * M2);
      g2.bindFramebuffer(g2.FRAMEBUFFER, t.fb);
      g2.readPixels(0, 0, AW, AH, g2.RGBA, g2.FLOAT, raw);
      const out = new Float64Array(3 * M2);
      for (let i = 0; i < M2; i++) {
        out[3 * i] = raw[4 * i];
        out[3 * i + 1] = raw[4 * i + 1];
        out[3 * i + 2] = raw[4 * i + 2];
      }
      return out;
    }
    function stepParticles(S3, dt, Gc, H) {
      deposit2(S3.pos[S3.c]);
      const F = fft32(rho, A, -1);
      pass(g2, P2.poisson, G1[0], (pr) => {
        bindTex(g2, pr, "uF", F, 0);
        at(pr);
        g2.uniform1f(pr.u.uG, Gc);
        g2.uniform1i(pr.u.uPart, 0);
      });
      pass(g2, P2.poisson, G2[0], (pr) => {
        bindTex(g2, pr, "uF", F, 0);
        at(pr);
        g2.uniform1f(pr.u.uG, Gc);
        g2.uniform1i(pr.u.uPart, 1);
      });
      const g1 = fft32(G1[0], G1, 1), g22 = fft32(G2[0], G2, 1);
      const nc = 1 - S3.c;
      pass(g2, P2.vel, S3.vel[nc], (pr) => {
        bindTex(g2, pr, "uPos", S3.pos[S3.c], 0);
        bindTex(g2, pr, "uVel", S3.vel[S3.c], 1);
        bindTex(g2, pr, "uG1", g1, 2);
        bindTex(g2, pr, "uG2", g22, 3);
        at(pr);
        g2.uniform1f(pr.u.uDt, dt);
        g2.uniform1f(pr.u.uH, H);
        g2.uniform1f(pr.u.uScale, 1 / M2);
      });
      pass(g2, P2.pos, S3.pos[nc], (pr) => {
        bindTex(g2, pr, "uPos", S3.pos[S3.c], 0);
        bindTex(g2, pr, "uVel", S3.vel[nc], 1);
        g2.uniform1f(pr.u.uDt, dt);
      });
      S3.c = nc;
    }
    g2.bindVertexArray(vao);
    const self2 = { N, M: M2, blendFmt };
    self2.state = (ini, va) => {
      const S3 = { pos: [target(g2, AW, AH), target(g2, AW, AH)], vel: [target(g2, AW, AH), target(g2, AW, AH)], c: 0 };
      upload(S3.pos[0], ini.pos);
      const v = new Float64Array(3 * M2);
      for (let i = 0; i < 3 * M2; i++) v[i] = ini.psi[i] * va;
      upload(S3.vel[0], v);
      return S3;
    };
    self2.free = (S3) => {
      for (const t of [...S3.pos, ...S3.vel]) {
        g2.deleteTexture(t.t);
        g2.deleteFramebuffer(t.fb);
      }
    };
    self2.positions = (S3) => download(S3.pos[S3.c]);
    self2.stepParticles = (S3, dt, Gc, H) => {
      g2.bindVertexArray(vao);
      stepParticles(S3, dt, Gc, H);
    };
    self2.rms = (S3) => {
      g2.bindVertexArray(vao);
      deposit2(S3.pos[S3.c]);
      return rms();
    };
    self2.projection = (S3, img) => {
      g2.bindVertexArray(vao);
      return projection(S3.pos[S3.c], img);
    };
    self2.run = function* (sigma, p, opts = {}) {
      const img = opts.img || 192, mu = p.mu;
      const ini = opts.ini || initial2(N, opts.amp || 1, opts.seed || 1, opts.n ?? -1);
      let a = ini.aI, va = Math.sqrt(rhs(sigma, p, a));
      const S3 = self2.state(ini, va);
      try {
        const acc = (x) => {
          const h2 = 1e-6 * Math.max(1e-3, x);
          return (rhs(sigma, p, x + h2) - rhs(sigma, p, x - h2)) / (4 * h2);
        };
        let tau = Math.pow(a, 1.5) / (1.5 * Math.sqrt(2 * mu)), apex = false, step3 = 0;
        const snap = () => ({ tau, a, img: self2.projection(S3, img), rms: self2.rms(S3), size: img, perCell: M2 / (img * img) });
        while (step3 < (opts.maxSteps || 600)) {
          const dt = Math.min(opts.dtMax || 0.05, 0.03 * a / Math.abs(va || 1e-9));
          self2.stepParticles(S3, dt, 3 * mu / (a * a * a), va / a);
          const am = a + 0.5 * dt * va, vm = va + 0.5 * dt * acc(a);
          a += dt * vm;
          va += dt * acc(am);
          tau += dt;
          step3++;
          if (va < 0) apex = true;
          if (step3 % (opts.every || 4) === 0) yield snap();
          if (apex && a < (opts.aStop || 0.12) || a > (opts.aCap || 4) || tau > (opts.tauMax || 14)) break;
        }
        yield snap();
      } finally {
        self2.free(S3);
      }
    };
    return self2;
  }

  // src/ui/modes/cosmos.js
  var DEF10 = { sub: "shape", k: 1, mu: 0.3, lam: 0.25, rh: 0, pole: 0, d0: 0.5, when: 0.15 };
  var SUBS = ["shape", "dust", "growth", "sheets", "pm", "tides"];
  var SHAPE = { S4: "четырёхсфера S⁴", R4: "плоское четырёхмерие R⁴", H4: "гиперболическое четырёхмерие H⁴" };
  function createCosmos(ctx2) {
    const L = instrument("cosmos");
    let st = { ...DEF10 };
    const canvas = canvasIn(L.stage);
    let svgOver = null;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["shape", "форма и ось времени"], ["dust", "пыль и Большой взрыв"], ["growth", "рост комков"], ["sheets", "нелинейные комки"], ["pm", "трёхмерные структуры"], ["tides", "приливы и полюса"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const kSeg = seg([["1", "$k = +1$"], ["0", "$k = 0$"], ["-1", "$k = -1$"]], String(st.k), (v) => {
      st.k = Number(v);
      changed();
    });
    const sl = {
      lam: slider({ label: "Космологическая постоянная $\\lambda = \\Lambda/3$", min: -0.5, max: 1, step: 5e-3, value: st.lam, show: (v) => fmt(v, 3), onInput: (v) => {
        st.lam = v;
        changed();
      } }),
      rh: slider({ label: "Изотропное вещество $(8\\pi/3)\\rho_{h}$", min: 0, max: 1, step: 5e-3, value: st.rh, show: (v) => fmt(v, 3), onInput: (v) => {
        st.rh = v;
        changed();
      } }),
      mu: slider({ label: "Выстроенная пыль $\\mu = (4\\pi/3)\\rho_{0}$", min: 0, max: 1.5, step: 5e-3, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => {
        st.mu = v;
        changed();
      } }),
      d0: slider({ label: "Начальный контраст комка $\\delta_{0}$ (линейно при $a = 1$)", min: 0.02, max: 3, step: 0.01, value: st.d0, show: (v) => fmt(v, 2), onInput: (v) => {
        st.d0 = v;
        changed();
      } }),
      when: slider({ label: "Момент истории (доля пути)", min: 0.02, max: 0.98, step: 0.01, value: st.when, show: (v) => fmt(v * 100, 0) + " %", onInput: (v) => {
        st.when = v;
        changed();
      } }),
      pole: slider({ label: "Где выбран «полюс» — ось времени", min: -90, max: 90, step: 1, value: st.pole, show: (v) => fmt(v, 0) + "°", onInput: (v) => {
        st.pole = v;
        changed();
      } })
    };
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Четырёхсфера", { sub: "shape", lam: 0.25, rh: 0 }],
      ["Вещество гасит $\\lambda$: плоско", { sub: "shape", lam: 0.25, rh: 0.25 }],
      ["Гиперболический мир", { sub: "shape", lam: 0, rh: 0.2 }],
      ["Пыль: взрыв и сжатие", { sub: "dust", k: 1, mu: 0.3, lam: 0.25 }],
      ["Пыль без $\\lambda$: вечный разлёт", { sub: "dust", k: 1, mu: 0.3, lam: 0 }],
      ["Комки в мире с пылью", { sub: "growth", k: 1, mu: 0.3, lam: 0.25, d0: 0.5 }],
      ["Нелинейные комки", { sub: "sheets", k: 1, mu: 0.3, lam: 0.25, d0: 0.6, when: 0.8 }],
      ["Трёхмерная сеть", { sub: "pm", k: 1, mu: 0.3, lam: 0.25, d0: 0.8, when: 0.85 }],
      ["Приливы: пыль и $\\lambda$", { sub: "tides", k: 1, mu: 0.3, lam: 0.25, when: 0.15 }],
      ["Приливы в четырёхсфере", { sub: "tides", k: 1, mu: 0, lam: 0.25, when: 0.5 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      st = { ...st, ...p };
      pushControls();
      sync();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Космос"),
      h("p", { class: "lede" }, "Однородный мир: $ds^{2} = d\\tau^{2} + a(\\tau)^{2}\\cdot d\\Sigma^{2}$. У Игана уравнение Фридмана то же, что у нас, но знаки при кривизне k и при $\\Lambda$ обратные: $a'^{2} = k + (8\\pi/3)\\rho a^{2} - (\\Lambda/3)a^{2}$."),
      subSeg,
      presetBox,
      kSeg,
      sl.lam,
      sl.rh,
      sl.mu,
      sl.d0,
      sl.when,
      sl.pole
    );
    function pushControls() {
      subSeg.set(st.sub);
      kSeg.set(String(st.k));
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    const params = () => st.sub === "shape" ? { k: 1, mu: 0, lam: st.lam, rh: st.rh } : { k: st.k, mu: st.mu, lam: st.lam, rh: 0 };
    const needDust = () => st.sub === "growth" && !(st.mu > 0);
    function sync() {
      subSeg.set(st.sub);
      const shape = st.sub === "shape";
      kSeg.hidden = shape;
      sl.mu.hidden = shape;
      sl.rh.hidden = !shape;
      sl.pole.hidden = !shape;
      sl.d0.hidden = !["growth", "sheets", "pm"].includes(st.sub);
      sl.when.hidden = !["tides", "sheets", "pm"].includes(st.sub);
      if (st.sub === "pm") {
        L.note.textContent = "Трёхмерная модель «сетка — частицы»: $" + pmN() + "^3$ частиц пыли в периодическом кубе, тяготение через уравнение Пуассона на сетке $" + pmN() + "^3$" + (pmGpu() ? " (на видеокарте)" : "") + ". Картинки — плотность, спроецированная на плоскость $(x, y)$, в логарифмической шкале; слева — у них, справа — у нас при тех же числах и той же начальной реализации.";
        startPM();
        return;
      }
      if (st.sub === "sheets") {
        L.note.textContent = "Одномерная модель: четыре тысячи плоских слоёв пыли («листов»). Вверху — фазовая картина (положение x и скорость) в выбранный момент, внизу — плотность. Слева — у них, справа — у нас при тех же числах. Пересечения листов учтены точно: видно, как комки складываются в «блины» и многопотоковые области.";
        return;
      }
      if (st.sub === "growth") {
        L.note.textContent = "Вверху — линейный рост малого контраста плотности δ (логарифмически) на фоне a(τ): золото — у них, серебро — у нас. Внизу — сферический комок с начальным контрастом δ₀: его радиус R(τ) (сплошная) и размер мира a(τ) (пунктир). Комок схлопывается раньше мира — так рождается структура.";
        return;
      }
      if (st.sub === "tides") {
        L.note.textContent = "Приливная кривизна K для частицы, летящей под углом θ к пыли: K > 0 — соседи сближаются (фокусировка), K < 0 — расходятся. Слева — K(θ) в выбранный момент, справа — K для покоящихся (θ = 0) и бесконечно быстрых (θ = 90°) частиц по всей истории мира у них.";
        return;
      }
      L.note.textContent = shape ? "Без выстроенной пыли. Золото — график a(τ) и его зеркало; для четырёхсферы это большой круг, и «начало времени» — просто полюс выбранной оси. Поверните ось ползунком: сечения «пространство в момент τ» поворачиваются вместе с ней. Серебро — наш мир при тех же числах." : "Пыль — вещество, мировые линии которого смотрят в одну сторону. Тогда ось времени выделена, и у a = 0 плотность бесконечна: настоящая особенность. Золото — у них, серебро — у нас при тех же k, μ, λ.";
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      const p = params();
      const isSphere = st.sub === "shape" && vacuumShape(p) === "S4";
      if (isSphere) {
        drawSphere(g2, T, W, H, p);
        return;
      }
      if (st.sub === "growth") {
        if (needDust()) {
          label(g2, T, "Для комков нужна пыль: поставьте μ > 0.", 30, 40, T.warn);
          return;
        }
        drawGrowth(g2, T, W, H, p);
        return;
      }
      if (st.sub === "tides") {
        drawTides(g2, T, W, H, p);
        return;
      }
      if (st.sub === "pm") {
        drawPM(g2, T, W, H);
        return;
      }
      if (st.sub === "sheets") {
        if (!(st.mu > 0)) {
          label(g2, T, "Для комков нужна пыль: поставьте μ > 0.", 30, 40, T.warn);
          return;
        }
        drawSheets(g2, T, W, H, p);
        return;
      }
      const ho = history2(1, p, { tauMax: 14, aCap: 6 }), hu = history2(-1, p, { tauMax: 14, aCap: 6 });
      let tmax = 0;
      for (const q of ho.pts) tmax = Math.max(tmax, q[0]);
      tmax = Math.min(14, Math.max(4, tmax * 1.08));
      let amax = 1;
      for (const q of ho.pts) amax = Math.max(amax, q[1]);
      for (const q of hu.pts) if (q[0] <= tmax) amax = Math.max(amax, q[1]);
      amax = Math.min(6, amax * 1.15);
      const bw = W - 110, bh = H - 90, s = Math.min(bw / tmax, bh / (2 * amax));
      const box = { x: 70, y: 40 + (bh - 2 * amax * s) / 2, w: tmax * s, h: 2 * amax * s };
      const ticks = [];
      for (let t = 0; t <= tmax + 1e-9; t += tmax > 8 ? 2 : 1) ticks.push([t, fmt(t, 0)]);
      const { X, Y } = frame(
        g2,
        T,
        box,
        [0, tmax],
        [-amax, amax],
        "τ — время вдоль выбранной оси",
        "a — размер пространства (и зеркально −a)",
        ticks,
        [[-amax, fmt(-amax, 1)], [0, "0"], [amax, fmt(amax, 1)]]
      );
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      for (let t = 0.5; t < tmax; t += 0.5) {
        let a = null;
        for (const q of ho.pts) if (q[0] >= t) {
          a = q[1];
          break;
        }
        if (a === null || a <= 0) continue;
        g2.beginPath();
        g2.moveTo(X(t), Y(-a));
        g2.lineTo(X(t), Y(a));
        g2.stroke();
      }
      if (st.sub === "dust" && st.mu > 0) {
        g2.strokeStyle = T.dim;
        g2.lineWidth = 1;
        for (let j = -4; j <= 4; j++) {
          if (!j) continue;
          curve(g2, ho.pts.map((q) => [X(q[0]), Y(q[1] * j / 4.5)]), T.dim, 0.8);
        }
      }
      curve(g2, hu.pts.filter((q) => q[0] <= tmax).map((q) => [X(q[0]), Y(q[1])]), T.ours, 1.8);
      curve(g2, hu.pts.filter((q) => q[0] <= tmax).map((q) => [X(q[0]), Y(-q[1])]), T.ours, 1.8);
      curve(g2, ho.pts.map((q) => [X(q[0]), Y(q[1])]), T.ortho, 2.6);
      curve(g2, ho.pts.map((q) => [X(q[0]), Y(-q[1])]), T.ortho, 2.6);
      if (st.sub === "dust" && st.mu > 0) {
        g2.fillStyle = T.warn;
        g2.beginPath();
        g2.arc(X(0), Y(0), 5, 0, 2 * Math.PI);
        g2.fill();
        if (ho.end === "crunch") {
          const q = ho.pts[ho.pts.length - 1];
          g2.beginPath();
          g2.arc(X(q[0]), Y(0), 5, 0, 2 * Math.PI);
          g2.fill();
        }
        label(g2, T, "особенность: ρ = ∞", X(0) + 8, Y(0) - 10, T.warn);
      }
      label(g2, T, "у них", box.x + box.w - 60, box.y + 16, T.ortho);
      label(g2, T, "у нас", box.x + box.w - 60, box.y + 32, T.ours);
      if (hu.bounce) label(g2, T, "наш мир начинается не с точки: отскок", box.x + 8, box.y + box.h - 10, T.ours);
    }
    function drawSphere(g2, T, W, H, p) {
      const R = sphereRadius(p);
      const s = Math.min((W - 140) / (2.2 * R), (H - 110) / (2.2 * R));
      const cx = W / 2, cy = H / 2 + 10, rr = R * s, ang = st.pole * Math.PI / 180;
      g2.strokeStyle = T.ortho;
      g2.lineWidth = 2.6;
      g2.beginPath();
      g2.arc(cx, cy, rr, 0, 2 * Math.PI);
      g2.stroke();
      const ux = Math.cos(ang), uy = -Math.sin(ang);
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      for (let i = 1; i < 12; i++) {
        const d = -rr + 2 * rr * i / 12, half = Math.sqrt(Math.max(0, rr * rr - d * d));
        const mx = cx + ux * d, my = cy + uy * d;
        g2.beginPath();
        g2.moveTo(mx - uy * half, my + ux * half);
        g2.lineTo(mx + uy * half, my - ux * half);
        g2.stroke();
      }
      g2.strokeStyle = T.accent;
      g2.setLineDash([5, 4]);
      g2.beginPath();
      g2.moveTo(cx - ux * rr * 1.12, cy - uy * rr * 1.12);
      g2.lineTo(cx + ux * rr * 1.12, cy + uy * rr * 1.12);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "ось времени", cx + ux * rr * 1.12 + 6, cy + uy * rr * 1.12, T.accent);
      g2.fillStyle = T.warn;
      for (const sg of [-1, 1]) {
        g2.beginPath();
        g2.arc(cx + sg * ux * rr, cy + sg * uy * rr, 5, 0, 2 * Math.PI);
        g2.fill();
      }
      label(g2, T, "a = 0: полюс, а не начало мира", cx - ux * rr + 8, cy - uy * rr - 10, T.warn);
      const Rn = mulberry(7);
      g2.strokeStyle = T.dim;
      g2.lineWidth = 1;
      for (let i = 0; i < 110; i++) {
        const rad = Math.sqrt(Rn()) * rr * 0.93, th = Rn() * 2 * Math.PI, dir = Rn() * Math.PI;
        const px = cx + rad * Math.cos(th), py = cy + rad * Math.sin(th);
        g2.beginPath();
        g2.moveTo(px - 6 * Math.cos(dir), py - 6 * Math.sin(dir));
        g2.lineTo(px + 6 * Math.cos(dir), py + 6 * Math.sin(dir));
        g2.stroke();
      }
      label(g2, T, "Сечение четырёхсферы радиуса R = " + fmt(R, 3) + " плоскостью через ось времени.", 20, 24);
      label(g2, T, "Серые линии — «пространство в момент τ»; чёрточки — мировые линии изотропного вещества.", 20, 42);
      label(g2, T, "τ — длина дуги от полюса: a = R·sin(τ/R); от полюса до полюса πR = " + fmt(Math.PI * R, 3) + ".", 20, 60);
    }
    function drawGrowth(g2, T, W, H, p) {
      const go2 = growth(1, p, { tauMax: 14, aCap: 8 }), gu = growth(-1, p, { tauMax: 14, aCap: 8 });
      let tmax = 1;
      for (const q of go2.pts) tmax = Math.max(tmax, q[0]);
      for (const q of gu.pts) tmax = Math.max(tmax, q[0]);
      tmax = Math.min(14, tmax * 1.05);
      const top = { x: 70, y: 34, w: W - 100, h: (H - 120) * 0.45 };
      const { X, Y } = frame(
        g2,
        T,
        top,
        [0, tmax],
        [1e-3, 1e4],
        "τ",
        "линейный контраст δ (растущая мода, δ = a у начала)",
        [[0, "0"], [tmax, fmt(tmax, 1)]],
        [[1e-3, "0,001"], [1, "1"], [1e4, "10⁴"]],
        { y: true }
      );
      const clipY = (v) => Y(Math.min(1e4, Math.max(1e-3, v)));
      curve(g2, gu.pts.map((q) => [X(q[0]), clipY(q[2])]), T.ours, 1.8);
      curve(g2, go2.pts.map((q) => [X(q[0]), clipY(q[2])]), T.ortho, 2.4);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(top.x, Y(1));
      g2.lineTo(top.x + top.w, Y(1));
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "δ = 1: линейная теория кончается", top.x + 6, Y(1) - 5, T.accent);
      const th = { o: topHat(1, p, st.d0 * 0.02), u: topHat(-1, p, st.d0 * 0.02) };
      const bot = { x: 70, y: top.y + top.h + 60, w: W - 100, h: (H - 120) * 0.45 };
      let am = 0.5;
      for (const q of th.o.bg) if (q[0] <= tmax) am = Math.max(am, q[1]);
      for (const q of th.u.bg) if (q[0] <= tmax) am = Math.max(am, q[1]);
      am = Math.min(8, am * 1.1);
      const fr = frame(g2, T, bot, [0, tmax], [0, am], "τ", "размер: комок R (сплошная) и мир a (пунктир); радиус комка в тех же единицах", [[0, "0"], [tmax, fmt(tmax, 1)]], [[0, "0"], [am, fmt(am, 1)]]);
      const cut = (pts) => pts.filter((q) => q[0] <= tmax).map((q) => [fr.X(q[0]), fr.Y(Math.min(am, q[1]))]);
      curve(g2, cut(th.u.bg), T.ours, 1.4, [5, 4]);
      curve(g2, cut(th.o.bg), T.ortho, 1.4, [5, 4]);
      curve(g2, cut(th.u.lump), T.ours, 2);
      curve(g2, cut(th.o.lump), T.ortho, 2.4);
      for (const [t, col] of [[th.o.tLump, T.ortho], [th.u.tLump, T.ours]]) if (isFinite(t) && t <= tmax) {
        g2.fillStyle = col;
        g2.beginPath();
        g2.arc(fr.X(t), fr.Y(0), 5, 0, 2 * Math.PI);
        g2.fill();
      }
    }
    let sheetCache = null;
    function getSheets(p) {
      const key = [p.k, p.mu, p.lam, st.d0].join();
      if (!sheetCache || sheetCache.key !== key) sheetCache = { key, o: sheets(1, p, { n: 4e3, amp: st.d0 }), u: sheets(-1, p, { n: 4e3, amp: st.d0 }) };
      return sheetCache;
    }
    const pickSnap = (arr) => arr[Math.min(arr.length - 1, Math.floor(st.when * arr.length))];
    function drawSheets(g2, T, W, H, p) {
      const S3 = getSheets(p);
      const cols = [[S3.o, T.ortho, "у них"], [S3.u, T.ours, "у нас"]];
      const pw = (W - 130) / 2;
      cols.forEach(([arr, col, name], c) => {
        if (!arr.length) return;
        const sn = pickSnap(arr), x0 = 60 + c * (pw + 50);
        let vm = 1e-6;
        for (const v of sn.v) vm = Math.max(vm, Math.abs(v));
        const top = { x: x0, y: 40, w: pw, h: (H - 120) * 0.55 };
        const fr = frame(g2, T, top, [0, 1], [-vm * 1.1, vm * 1.1], "x (сопутствующее)", name + ": τ = " + fmt(sn.tau, 2) + ", a = " + fmt(sn.a, 2), [[0, "0"], [1, "1"]], [[0, "0"]]);
        g2.fillStyle = col;
        for (let i = 0; i < sn.x.length; i++) g2.fillRect(fr.X(sn.x[i]) - 1, fr.Y(sn.v[i]) - 1, 2, 2);
        const bot = { x: x0, y: top.y + top.h + 46, w: pw, h: (H - 120) * 0.35 };
        const nb = 100, hist = new Float64Array(nb);
        for (const q of sn.x) hist[Math.min(nb - 1, Math.floor(q * nb))]++;
        let hm = 1;
        for (const q of hist) hm = Math.max(hm, q / (sn.x.length / nb));
        const fb = frame(g2, T, bot, [0, 1], [0, hm * 1.05], "", "плотность / средняя", [], [[0, "0"], [1, "1"], [hm, fmt(hm, 1)]]);
        g2.fillStyle = col;
        g2.globalAlpha = 0.7;
        for (let i = 0; i < nb; i++) {
          const v = hist[i] / (sn.x.length / nb);
          g2.fillRect(fb.X(i / nb), fb.Y(v), bot.w / nb, fb.Y(0) - fb.Y(v));
        }
        g2.globalAlpha = 1;
      });
    }
    let pmState = null;
    function pmKey() {
      return [st.k, st.mu, st.lam, st.d0].join();
    }
    let pmgl = null, pmglTried = false, pmglError = "";
    function pmGpu() {
      if (pmgl && !gpuAllowed()) pmgl = null;
      if (pmglTried) return pmgl;
      pmglTried = true;
      if (!gpuAllowed()) return null;
      try {
        const g2 = getGL(document.createElement("canvas"));
        if (g2) pmgl = createPMGL(g2, 64);
      } catch (e) {
        pmgl = null;
        pmglError = String(e.message || e).slice(0, 120);
      }
      return pmgl;
    }
    const pmN = () => pmGpu() ? 64 : 32;
    function startPM() {
      if (!(st.mu > 0)) return;
      if (pmState && pmState.key === pmKey()) return;
      const p = params(), gp = pmGpu();
      let go2, gu;
      if (gp) {
        const ini = initial2(64, st.d0, 7);
        go2 = gp.run(1, p, { ini, img: 192 });
        gu = gp.run(-1, p, { ini, img: 192 });
      } else {
        go2 = runPM(1, p, { N: 32, amp: st.d0, seed: 7 });
        gu = runPM(-1, p, { N: 32, amp: st.d0, seed: 7 });
      }
      pmState = { key: pmKey(), o: [], u: [], go: go2, gu, done: false, gpu: !!gp };
      const my = pmState;
      const pump = () => {
        if (pmState !== my || L.el.hidden || st.sub !== "pm") {
          if (pmState === my && !my.done) my.paused = true;
          return;
        }
        const t0 = performance.now();
        while (performance.now() - t0 < 35 && !my.done) {
          let a, b;
          try {
            a = my.go && my.go.next();
            b = my.gu && my.gu.next();
          } catch (e) {
            if (!my.gpu) throw e;
            markGpuBroken(e);
            pmgl = null;
            pmglError = gpuBrokenReason();
            pmState = null;
            startPM();
            return;
          }
          if (a) {
            if (a.done) my.go = null;
            else my.o.push(a.value);
          }
          if (b) {
            if (b.done) my.gu = null;
            else my.u.push(b.value);
          }
          if (!my.go && !my.gu) my.done = true;
        }
        draw();
        passport();
        if (!my.done) requestAnimationFrame(pump);
      };
      my.pump = pump;
      requestAnimationFrame(pump);
    }
    function resumePM() {
      if (pmState && pmState.paused && !pmState.done) {
        pmState.paused = false;
        requestAnimationFrame(pmState.pump);
      }
    }
    function rgbOf(css) {
      const m = /#([0-9a-f]{6})/i.exec(css);
      if (m) {
        const n = parseInt(m[1], 16);
        return [n >> 16, n >> 8 & 255, n & 255];
      }
      const r = /rgba?\(([^)]+)\)/.exec(css);
      if (r) return r[1].split(",").slice(0, 3).map(Number);
      return [200, 200, 200];
    }
    function drawPM(g2, T, W, H) {
      if (!(st.mu > 0)) {
        label(g2, T, "Для структур нужна пыль: поставьте μ > 0.", 30, 40, T.warn);
        return;
      }
      startPM();
      resumePM();
      const S3 = pmState;
      if (!S3) return;
      const side = Math.min((W - 90) / 2, H - 90);
      [[S3.o, T.ortho, "у них"], [S3.u, T.ours, "у нас"]].forEach(([arr, col, name], c) => {
        const x0 = 30 + c * (side + 30), y0 = 50;
        g2.strokeStyle = T.axis;
        g2.strokeRect(x0, y0, side, side);
        if (!arr.length) {
          label(g2, T, name + ": считаю…", x0, y0 - 10, col);
          return;
        }
        const sn = arr[Math.min(arr.length - 1, Math.floor(st.when * arr.length))];
        const n = sn.size, cv = document.createElement("canvas");
        cv.width = n;
        cv.height = n;
        const cg = cv.getContext("2d"), im = cg.createImageData(n, n), bg = rgbOf(T.bg), fg = rgbOf(col);
        for (let i = 0; i < n * n; i++) {
          const v = Math.min(1, Math.log1p(sn.img[i] / sn.perCell) / Math.log1p(12));
          im.data[4 * i] = bg[0] + (fg[0] - bg[0]) * v;
          im.data[4 * i + 1] = bg[1] + (fg[1] - bg[1]) * v;
          im.data[4 * i + 2] = bg[2] + (fg[2] - bg[2]) * v;
          im.data[4 * i + 3] = 255;
        }
        cg.putImageData(im, 0, 0);
        g2.drawImage(cv, x0, y0, side, side);
        label(g2, T, name + ": τ = " + fmt(sn.tau, 2) + ", a = " + fmt(sn.a, 2) + (S3.done ? "" : " (считаю…)"), x0, y0 - 10, col);
      });
    }
    function tideSeries(p) {
      const h2 = history2(1, p, { tauMax: 14, aCap: 6 }), out = [];
      for (const [t, a] of h2.pts) if (a > 0.15) {
        const k = tides(p, a);
        out.push([t, k.Kt, k.Ks, a]);
      }
      return { h: h2, out };
    }
    function drawTides(g2, T, W, H, p) {
      const { h: h2, out } = tideSeries(p);
      if (!out.length) {
        label(g2, T, "У них такой мир не существует при этих числах.", 30, 40, T.warn);
        return;
      }
      const pick = out[Math.min(out.length - 1, Math.floor(st.when * out.length))];
      const t = { Kt: pick[1], Ks: pick[2] };
      const mags = out.map((q) => Math.max(Math.abs(q[1]), Math.abs(q[2]))).sort((x, y) => x - y);
      const km = Math.max(0.3, 3 * mags[Math.floor(mags.length / 2)]);
      const kl = Math.max(0.05, 1.6 * Math.max(Math.abs(t.Kt), Math.abs(t.Ks)));
      const left = { x: 70, y: 40, w: (W - 140) * 0.42, h: H - 110 };
      const { X, Y } = frame(
        g2,
        T,
        left,
        [0, 90],
        [-kl, kl],
        "угол θ к пыли (90° — бесконечная скорость)",
        "K(θ) в момент τ = " + fmt(pick[0], 2) + ", a = " + fmt(pick[3], 2),
        [[0, "0°"], [45, "45°"], [90, "90°"]],
        [[-kl, fmt(-kl, 2)], [0, "0"], [kl, fmt(kl, 2)]]
      );
      g2.strokeStyle = T.axis;
      g2.beginPath();
      g2.moveTo(left.x, Y(0));
      g2.lineTo(left.x + left.w, Y(0));
      g2.stroke();
      const pts = [];
      for (let i = 0; i <= 90; i++) pts.push([X(i), Y(tideAt(t, i * Math.PI / 180))]);
      curve(g2, pts, T.ortho, 2.4);
      if (t.Kt * t.Ks < 0) {
        const th = Math.atan(Math.sqrt(-t.Kt / t.Ks)) * 180 / Math.PI;
        g2.fillStyle = T.accent;
        g2.beginPath();
        g2.arc(X(th), Y(0), 5, 0, 2 * Math.PI);
        g2.fill();
        label(g2, T, "прилива нет: v = " + fmt(Math.tan(th * Math.PI / 180), 2), X(th) + 8, Y(0) - 8, T.accent);
      }
      label(g2, T, "сжимает", left.x + 6, Y(kl) + 16, T.ok);
      label(g2, T, "растягивает", left.x + 6, Y(-kl) - 6, T.warn);
      const right = { x: left.x + left.w + 70, y: 40, w: (W - 140) * 0.5, h: H - 110 };
      let tm = 0;
      for (const q of h2.pts) tm = Math.max(tm, q[0]);
      const fr = frame(g2, T, right, [0, tm], [-km, km], "τ", "K по истории мира", [[0, "0"], [tm, fmt(tm, 1)]], [[-km, fmt(-km, 2)], [0, "0"], [km, fmt(km, 2)]]);
      g2.strokeStyle = T.axis;
      g2.beginPath();
      g2.moveTo(right.x, fr.Y(0));
      g2.lineTo(right.x + right.w, fr.Y(0));
      g2.stroke();
      curve(g2, out.map((q) => [fr.X(q[0]), fr.Y(Math.max(-km, Math.min(km, q[1])))]), T.ortho, 2.2);
      curve(g2, out.map((q) => [fr.X(q[0]), fr.Y(Math.max(-km, Math.min(km, q[2])))]), T.ok, 2.2, [6, 4]);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(fr.X(pick[0]), right.y);
      g2.lineTo(fr.X(pick[0]), right.y + right.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "θ = 0 (с пылью)", right.x + 6, right.y + 16, T.ortho);
      label(g2, T, "θ = 90° (бесконечно быстрые)", right.x + 6, right.y + 32, T.ok);
    }
    function mulberry(a) {
      return () => {
        a |= 0;
        a = a + 1831565813 | 0;
        let t = Math.imul(a ^ a >>> 15, 1 | a);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
    }
    function passport() {
      const p = params(), kids = [h("h2", null, "Паспорт")];
      const ho = history2(1, p, { tauMax: 40, aCap: 50 }), hu = history2(-1, p, { tauMax: 40, aCap: 50 });
      const endTxt = (e) => ({ crunch: "сжимается обратно в точку", open: "расширяется без предела", time: "не кончается за 40 единиц τ", none: "не существует при таких числах" })[e];
      if (st.sub === "shape") {
        const sh = vacuumShape(p), R = sphereRadius(p);
        kids.push(
          facts([
            ["$8\\pi/3\\cdot \\rho_{h} - \\lambda$", fmt(st.rh - st.lam, 3)],
            ["форма четырёхмерия", SHAPE[sh], "ortho"],
            sh === "S4" ? ["радиус R", fmt(R, 3)] : null,
            sh === "S4" ? ["от полюса до полюса", "πR = " + fmt(Math.PI * R, 3)] : null,
            ["наш мир при тех же числах", endTxt(hu.end) + (hu.bounce ? " (после отскока)" : "")]
          ]),
          fx(String.raw`a'^2 = 1 - K^2a^2,\qquad K^2 = \lambda - \tfrac{8\pi}{3}\rho_h`, String.raw`S^4:\ a = R\sin\tfrac{\tau}{R}\qquad R^4:\ a = \tau\qquad H^4:\ a = R\operatorname{sh}\tfrac{\tau}{R}`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Если мировые линии вещества смотрят во все стороны (вещество с высокой энтропией), оно не выделяет никакого направления, а его плотность постоянна — оно действует как космологическая постоянная с обратным знаком. Тогда весь мир — однородное четырёхмерие: сфера, плоскость или гиперболическое пространство."),
            h("p", null, "Точка $a = 0$ — не событие творения, а полюс системы координат: так сходятся к полюсу круги широты. Поверните ось ползунком — «начало времени» переедет в другую точку, а мир останется тем же. Иган поэтому пишет, что Большого взрыва, вероятно, нет."),
            sh === "S4" ? h("p", null, "Четырёхсфера получается только при достаточно большой положительной Λ (у Игана это большая отрицательная энергия вакуума). Мир конечен во всех четырёх направлениях: у него нет ни края, ни первого мгновения.") : null
          )
        );
      } else if (st.sub === "growth") {
        if (needDust()) kids.push(h("p", null, "Для комков нужна пыль: поставьте $\\mu > 0$."));
        else {
          const th = { o: topHat(1, p, st.d0 * 0.02), u: topHat(-1, p, st.d0 * 0.02) };
          const tt = (x) => isFinite(x) ? fmt(x, 3) : "не сжимается";
          kids.push(
            facts([
              ["комок у них схлопывается при $\\tau$", tt(th.o.tLump), "ortho"],
              ["мир у них сжимается при $\\tau$", tt(th.o.tBg)],
              ["комок у нас", tt(th.u.tLump)],
              ["мир у нас", tt(th.u.tBg)]
            ]),
            fx(String.raw`\delta'' + 2\frac{a'}{a}\delta' - 4\pi\rho\,\delta = 0,\qquad 4\pi\rho = \frac{3\mu}{a^3}`, String.raw`\text{комок: } R'' = -\frac{\mu(1+\delta_i)}{R^2} - \lambda R\quad(\text{у нас } +\lambda R)`),
            h(
              "div",
              { class: "explain" },
              h("p", null, "В медленном пределе тяготение у Игана ньютоново, поэтому уравнение роста малых комков то же, что у нас. Разница — в фоне: у них $\\lambda$ при положительном знаке тормозит расширение, у нас ускоряет. Где у нас $\\Lambda$ замораживает рост структур, у них мир с пылью сам поворачивает к сжатию, и комки продолжают расти до конца."),
              h("p", null, "Сферический комок живёт как отдельный маленький мир с той же начальной скоростью расширения, но с большей плотностью. Он раньше доходит до наибольшего размера и раньше схлопывается — это и есть рождение структуры. Схлопывание здесь условно: в настоящем веществе комок остановится, превратив падение в движение частиц.")
            )
          );
        }
      } else if (st.sub === "sheets") {
        if (!(st.mu > 0)) kids.push(h("p", null, "Для комков нужна пыль: поставьте $\\mu > 0$."));
        else {
          const S3 = getSheets(p), so = S3.o.length ? pickSnap(S3.o) : null, su = S3.u.length ? pickSnap(S3.u) : null;
          const maxDens = (sn) => {
            if (!sn) return 0;
            const nb = 100, hh = new Float64Array(nb);
            for (const q of sn.x) hh[Math.min(nb - 1, Math.floor(q * nb))]++;
            let m = 0;
            for (const q of hh) m = Math.max(m, q / (sn.x.length / nb));
            return m;
          };
          const streams = (sn) => {
            if (!sn) return 0;
            const nb = 200, cnt = new Int32Array(nb);
            const order = Array.from(sn.x.keys());
            for (let i = 1; i < sn.x.length; i++) {
              const a = sn.x[order[i - 1]], b = sn.x[order[i]];
              if (Math.abs(b - a) > 0.5) continue;
              const lo = Math.min(a, b), hi = Math.max(a, b);
              for (let k = Math.floor(lo * nb); k <= Math.floor(hi * nb) && k < nb; k++) cnt[k]++;
            }
            let m = 0;
            for (const c of cnt) m = Math.max(m, c);
            return m;
          };
          kids.push(
            facts([
              ["у них: момент", so ? "$\\tau =$ " + fmt(so.tau, 3) + ", $a =$ " + fmt(so.a, 3) : "—", "ortho"],
              ["у них: наибольшая плотность", fmt(maxDens(so), 2) + " средней"],
              ["у них: потоков в точке", String(streams(so))],
              ["у нас: момент", su ? "$\\tau =$ " + fmt(su.tau, 3) + ", $a =$ " + fmt(su.a, 3) : "—"],
              ["у нас: наибольшая плотность", fmt(maxDens(su), 2) + " средней"],
              ["у нас: потоков в точке", String(streams(su))]
            ]),
            fx(String.raw`x'' + 2\frac{a'}{a}x' = \frac{3\mu}{a^3}\,(x - x_{\text{ранг}})`, String.raw`\text{линейно: } \psi = x - q,\quad \psi'' + 2\frac{a'}{a}\psi' = 4\pi\rho\,\psi`),
            h(
              "div",
              { class: "explain" },
              h("p", null, "В одном измерении тяготение плоского слоя не зависит от расстояния, и движение листов решается точно: сила на лист пропорциональна тому, насколько он обогнал своё место в равномерной раскладке. Пока листы не пересекаются, это линейная теория (вкладка «рост комков»); после пересечения появляются многопотоковые области — одномерные «блины» Зельдовича."),
              h("p", null, "У них мир с пылью и $\\lambda > 0$ сам поворачивает к сжатию, и комки продолжают сгущаться до конца, пока всё не сойдётся в особенность. У нас $\\lambda$ разгоняет расширение и замораживает картину. Двигайте «момент истории» — это одна и та же доля пути в обоих мирах.")
            )
          );
        }
      } else if (st.sub === "pm") {
        const S3 = pmState;
        const pick = (arr) => arr && arr.length ? arr[Math.min(arr.length - 1, Math.floor(st.when * arr.length))] : null;
        const so = S3 && pick(S3.o), su = S3 && pick(S3.u);
        const maxc = (sn) => {
          if (!sn) return 0;
          let m = 0;
          for (const v of sn.img) m = Math.max(m, v);
          return m / sn.perCell;
        };
        kids.push(
          facts([
            ["у них: момент", so ? "$\\tau =$ " + fmt(so.tau, 3) + ", $a =$ " + fmt(so.a, 3) : "—", "ortho"],
            ["у них: среднеквадратичный контраст $\\delta$ на сетке", so ? fmt(so.rms, 3) : "—"],
            ["у них: самая плотная колонка", so ? fmt(maxc(so), 1) + " средней" : "—"],
            ["у нас: момент", su ? "$\\tau =$ " + fmt(su.tau, 3) + ", $a =$ " + fmt(su.a, 3) : "—"],
            ["у нас: среднеквадратичный контраст $\\delta$ на сетке", su ? fmt(su.rms, 3) : "—"],
            ["у нас: самая плотная колонка", su ? fmt(maxc(su), 1) + " средней" : "—"],
            ["счёт", (S3 && S3.done ? "закончен" : "идёт") + (S3 && S3.gpu ? " — видеокарта (WebGL2), 64³" : " — процессор, 32³" + (pmglError ? " (WebGL2: " + pmglError + ")" : ""))]
          ]),
          fx(String.raw`x'' + 2\frac{a'}{a}x' = -\nabla\Phi,\qquad \nabla^2\Phi = \frac{3\mu}{a^3}\,\delta`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Это та же задача, что у космологов нашего мира: частицы пыли в расширяющемся кубе, сила — из уравнения Пуассона на сетке. Медленная механика у Игана ньютонова, и разница снова только в фоне $a(\\tau)$. Начало — приближение Зельдовича со спектром $P(k) \\propto  1/k$ и срезом вдали от масштаба сетки; в линейном режиме контраст растёт как a — это проверено тестом."),
            h("p", null, "В трёх измерениях комки складываются в сеть: блины, нити и узлы. У них мир с пылью и $\\lambda > 0$ поворачивает к сжатию, и сеть продолжает стягиваться до самой особенности; у нас $\\lambda$ замораживает её. Двигайте «момент истории» — это одна и та же доля пути в обоих мирах.")
          ),
          h("p", { class: "model" }, "Сетка и частицы $" + pmN() + "^{3}$ (на видеокарте 64, на процессоре 32), облако в ячейке (CIC), шаг 3 % от $a/a'$, снимки каждые 4 шага. Масштабы меньше двух ячеек не разрешены; столкновений и давления нет.")
        );
      } else if (st.sub === "tides") {
        const { out } = tideSeries(p);
        if (out.length) {
          const pick = out[Math.min(out.length - 1, Math.floor(st.when * out.length))], t = { Kt: pick[1], Ks: pick[2] };
          const R = sphereRadius(p), pure = !(st.mu > 0) && vacuumShape(p) === "S4";
          kids.push(
            facts([
              ["момент", "$\\tau =$ " + fmt(pick[0], 3) + ", $a =$ " + fmt(pick[3], 3)],
              ["K для покоящихся (с пылью)", fmt(t.Kt, 4), "ortho"],
              ["K для бесконечно быстрых", fmt(t.Ks, 4), "ok"],
              t.Kt * t.Ks < 0 ? ["без прилива летит частица со скоростью", fmt(Math.sqrt(-t.Kt / t.Ks), 3)] : null,
              pure ? ["параллельный поток сходится в точку через", "πR/2 = " + fmt(Math.PI * R / 2, 3)] : null
            ]),
            fx(String.raw`J'' = -K(\theta)\,J,\qquad K(\theta) = \cos^2\theta\,K_{\text{вр}} + \sin^2\theta\,K_{\text{пр}}`, String.raw`K_{\text{вр}} = -\frac{a''}{a} = \frac{\mu}{a^3} + \lambda`, String.raw`K_{\text{пр}} = \frac{k - a'^2}{a^2} = \lambda - \frac{2\mu}{a^3}`),
            h(
              "div",
              { class: "explain" },
              h("p", null, "Иган описывает это так: в мире с пылью и космологической постоянной кривизна положительна в направлении времени и отрицательна в трёх других. Свободно падающие частицы, летящие вместе с пылью, сжимаются, а летящие с бесконечной скоростью относительно неё — расходятся. Между ними есть скорость, при которой прилива нет."),
              h("p", null, pure ? "В пустой четырёхсфере кривизна одна во всех плоскостях. Любой параллельный поток частиц сходится в точку через четверть большого круга, а все пути, вышедшие из полюса, снова встречаются на противоположном. Так выглядит судьба вещества у полюсов: оно не исчезает в особенности, а фокусируется и проходит само сквозь себя." : "Приливы отвечают на вопрос о «полюсах» мира с пылью: у a → 0 кривизна вдоль пыли растёт как μ/a³ — это особенность, и поток пыли сходится в неё. Быстрые относительно пыли частицы, наоборот, разносит: для них «конец мира» выглядит иначе.")
            )
          );
        }
      } else {
        const A = aMax(1, p), life = lifetime(1, p), Au = aMax(-1, p);
        kids.push(
          facts([
            ["наибольший размер у них", isFinite(A) ? fmt(A, 4) : "∞", "ortho"],
            ["время жизни у них", isFinite(life) ? fmt(life, 4) : "∞", "ortho"],
            ["у них", endTxt(ho.end)],
            ["у нас", endTxt(hu.end) + (hu.bounce ? " (после отскока)" : "")],
            ["наибольший размер у нас", isFinite(Au) ? fmt(Au, 4) : "∞"]
          ]),
          fx(String.raw`\text{у них: } a'^2 = k + \frac{2\mu}{a} - \lambda a^2`, String.raw`\text{у нас: } \dot a^2 = -k + \frac{2\mu}{a} + \lambda a^2`, String.raw`a \to 0:\ a \propto \tau^{2/3}\ \text{— особенность}`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Пыль — вещество с низкой энтропией: все её мировые линии смотрят примерно в одну сторону. Её плотность растёт как $1/a^{3}$, и у $a = 0$ она бесконечна. Это настоящий Большой взрыв: здесь отказывает сама теория."),
            h("p", null, "Иган считает такую картину возможной, но «искусственной и надуманной»: мировые линии всего вещества должны быть выстроены. При $\\lambda > 0$ и $k = 1$ мир с пылью конечен во времени: взрыв, наибольший размер, сжатие. В нашем мире те же числа дают другой ход — сравните серебро."),
            h("p", null, "Отсюда связь со стрелой времени: в конечном мире энтропия не может расти «вечно». Если у одного полюса порядок, то к другому она обязана идти навстречу — две стрелы времени встречаются (вкладка «Две стрелы»).")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Уравнения — из заметок Игана «Riemannian General Relativity [Extra]», раздел о космологии; $G = 1$. Графики — численное решение."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "cosmos",
      title: "Космос",
      hint: "Форма мира, ось времени, Большой взрыв",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF10, s);
        if (!SUBS.includes(st.sub)) st.sub = "shape";
        if (![1, 0, -1].includes(st.k)) st.k = 1;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/modes/matter.js
  var DEF11 = { sub: "pot", R: 8, lD: 2, lm: 0, ex: 0, seed: 1, mk: "chain", ms: 20, mw: 8, md: 0, mi: 0 };
  var subs = ["pot", "levels", "map", "mol"];
  function createMatter(ctx2) {
    const L = instrument("matter");
    let st = { ...DEF11 };
    const canvas = canvasIn(L.stage);
    let svgOver = null;
    let scanCache = null, specCache = null, mapCache = null, climbCache = null;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const D = () => Math.pow(10, st.lD), m = () => Math.pow(10, st.lm);
    const subSeg = seg([["pot", "заряд и кристалл"], ["levels", "лестница уровней"], ["map", "карта устойчивости"], ["mol", "макромолекула"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const sl = {
      R: slider({ label: "Радиус кластера R (в $\\lambda_{\\text{min}}$)", min: 3, max: 12, step: 0.5, value: st.R, show: (v) => fmt(v, 1), onInput: (v) => {
        st.R = v;
        scanCache = null;
        changed();
      } }),
      lD: slider({ label: "Глубина ямы D (в $m_{\\text{ph}} = \\hbar \\omega_{m}$)", min: -0.3, max: 3, step: 0.01, value: st.lD, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => {
        st.lD = v;
        specCache = climbCache = null;
        changed();
      } }),
      lm: slider({ label: "Масса частицы m (в $m_{\\text{ph}}$)", min: -1.3, max: 1.3, step: 0.01, value: st.lm, show: (u) => fmt(Math.pow(10, u), 3), onInput: (v) => {
        st.lm = v;
        specCache = climbCache = null;
        changed();
      } }),
      ms: slider({ label: "Молекула: число частиц (для листа — сторона квадрата)", min: 3, max: 120, step: 1, value: st.ms, show: (v) => st.mk === "sheet" ? v + "×" + v : String(v), onInput: (v) => {
        st.ms = v;
        molCache = null;
        changed();
      } }),
      mw: slider({ label: "Жёсткость связи: частота ω_b (в $m_{\\text{ph}}$)", min: 0.6, max: 30, step: 0.1, value: st.mw, show: (v) => fmt(v, 1), onInput: (v) => {
        st.mw = v;
        molCache = null;
        changed();
      } }),
      md: slider({ label: "Неупорядоченность: разброс масс ±", min: 0, max: 0.5, step: 0.01, value: st.md, show: (v) => fmt(v * 100, 0) + " %", onInput: (v) => {
        st.md = v;
        molCache = null;
        changed();
      } }),
      mi: slider({ label: "Показать моду № (0 — самая мягкая)", min: 0, max: 60, step: 1, value: st.mi, show: (v) => String(v), onInput: (v) => {
        st.mi = v;
        changed();
      } }),
      ex: slider({ label: "Начальное возбуждение (номер уровня снизу)", min: 0, max: 400, step: 1, value: st.ex, show: (v) => String(v), onInput: (v) => {
        st.ex = v;
        climbCache = null;
        changed();
      } })
    };
    const kindSeg = seg([["chain", "цепь"], ["ring", "кольцо"], ["sheet", "лист"]], st.mk, (v) => {
      st.mk = v;
      if (v === "sheet" && st.ms > 12) st.ms = 8;
      if (v !== "sheet" && st.ms < 8) st.ms = 20;
      sl.ms.querySelector("input").max = v === "sheet" ? "12" : "120";
      sl.ms.set(st.ms);
      molCache = null;
      changed();
    });
    const molPre = h("div", { class: "presets" });
    for (const [t, p] of [
      ["Цепь у предела", { mk: "chain", ms: 25, mw: 8, md: 0 }],
      ["Та же цепь чуть длиннее", { mk: "chain", ms: 27, mw: 8, md: 0 }],
      ["Кольцо вдвое длиннее", { mk: "ring", ms: 50, mw: 8, md: 0 }],
      ["Цепь из 9 при слабых связях", { mk: "chain", ms: 9, mw: 3, md: 0 }],
      ["Лист 9×9 при тех же связях", { mk: "sheet", ms: 9, mw: 3, md: 0 }],
      ["Лист 10×10 — уже излучает", { mk: "sheet", ms: 10, mw: 3, md: 0 }],
      ["Симметричное кольцо", { mk: "ring", ms: 30, mw: 6, md: 0 }],
      ["То же кольцо, массы вразброс", { mk: "ring", ms: 30, mw: 6, md: 0.3 }]
    ])
      molPre.append(h("button", { onclick: () => {
        Object.assign(st, p);
        st.mi = 0;
        kindSeg.set(st.mk);
        sl.ms.querySelector("input").max = st.mk === "sheet" ? "12" : "120";
        pushControls();
        molCache = null;
        changed();
      } }, t));
    const againBtn = h("button", { class: "btn", onclick: () => {
      st.seed = st.seed * 48271 % 2147483647;
      climbCache = null;
      changed();
    } }, "⟳ другой путь");
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Мелкая яма: вылет", { lD: Math.log10(2), lm: 0, ex: 0 }],
      ["Глубокая яма: заперто", { lD: 2, lm: 0, ex: 0 }],
      ["Глубокая, но возбуждена", { lD: 2, lm: 0, ex: 168 }],
      ["Тяжёлая частица", { lD: Math.log10(50), lm: Math.log10(5), ex: 0 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      Object.assign(st, p);
      if (st.sub === "pot") st.sub = "levels";
      pushControls();
      specCache = climbCache = null;
      sync();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Вещество"),
      h("p", { class: "lede" }, "Испускание света разгоняет излучателя, и классическая частица в яме, излучая, раскачивается и вылетает. Иган спасает вещество квантовой механикой: энергия фотона не больше $m_{\\text{ph}}$, а уровни в глубокой яме отстоят дальше."),
      subSeg,
      sl.R,
      presetBox,
      sl.lD,
      sl.lm,
      sl.ex,
      againBtn,
      kindSeg,
      molPre,
      sl.ms,
      sl.mw,
      sl.md,
      sl.mi
    );
    function pushControls() {
      subSeg.set(st.sub);
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function sync() {
      subSeg.set(st.sub);
      sl.R.hidden = st.sub !== "pot";
      sl.lD.hidden = sl.lm.hidden = st.sub === "pot" || st.sub === "mol";
      const mol2 = st.sub === "mol";
      kindSeg.hidden = molPre.hidden = sl.ms.hidden = sl.mw.hidden = sl.md.hidden = sl.mi.hidden = !mol2;
      kindSeg.set(st.mk);
      sl.ms.querySelector("input").max = st.mk === "sheet" ? "12" : "120";
      sl.ex.hidden = againBtn.hidden = st.sub !== "levels";
      presetBox.hidden = st.sub === "pot" || mol2;
      L.note.textContent = {
        pot: "Вверху — энергия двух одноимённых зарядов: у нас отталкивание $1/r$, у них $-\\cos(\\omega_{m} r)/r$ — вблизи притяжение, дальше чередуются гребни и впадины через $\\lambda_{\\text{min}}$. Внизу — глубина ямы в центре кластера решётки A3 (как уложены апельсины) радиуса R в зависимости от расстояния между соседями.",
        levels: "Уровни частицы в яме $U = -D\\cdot \\sin(x)/x$: по горизонтали — момент l, по вертикали — энергия; цвет — вероятность вылета. Стрелки — один путь испусканий, выбранный по скоростям переходов: каждое испускание поднимает частицу на $\\varepsilon \\le  m_{\\text{ph}}$. Скобка — окно, куда может попасть следующий переход.",
        mol: "Молекула как целое: частицы на узлах цепи, кольца или листа, связи — одинаковые пружины. Слева — сама молекула и выбранная мода колебаний, справа — лестница частот всех мод; полоса внизу — частоты до $m_{\\text{ph}}$, куда свет может раскачать моду из основного состояния.",
        map: "Что происходит с основным состоянием при разных массе частицы m и глубине ямы D. Пунктир — $\\hbar \\omega = m_{\\text{ph}}$ для гармонической ямы $(D = 3m)$: выше и левее основное состояние уже не может излучить."
      }[st.sub];
    }
    function full() {
      if (!specCache) {
        const f2 = spectrumFull(D(), m()), R = transitionRates(f2), e = escapeStats(f2, R);
        const bound = f2.states.filter((q) => !q.free).length;
        specCache = { f: f2, R, e, bound };
        sl.ex.querySelector("input").max = String(Math.max(0, bound - 1));
      }
      return specCache;
    }
    const startIndex = () => Math.min(st.ex, Math.max(0, full().bound - 1));
    function getClimb() {
      if (!climbCache) {
        const F = full();
        climbCache = climbWeighted(F.f, F.R, rng(st.seed * 7919 + 13), startIndex());
      }
      return climbCache;
    }
    let molCache = null, molRaf = 0;
    function mol() {
      if (!molCache) {
        const mm = normalModes(st.mk, Math.round(st.ms), st.mw, st.md, 7);
        molCache = { mm, a: assess(mm) };
      }
      return molCache;
    }
    function molLoop() {
      if (L.el.hidden || st.sub !== "mol") {
        molRaf = 0;
        return;
      }
      draw();
      molRaf = requestAnimationFrame(molLoop);
    }
    function drawMol(g2, T, W, H) {
      const { mm, a } = mol(), split = W * 0.6;
      const k = Math.min(st.mi, mm.omega.length - 1), vec = mm.modes[k] || [], w = mm.omega[k] || 0;
      const box = { x: 40, y: 50, w: split - 70, h: H - 120 };
      const ph = performance.now() / 1e3 * 2 * Math.PI * 0.6;
      let mx = 1e-9;
      for (const v of vec) mx = Math.max(mx, Math.abs(v));
      const amp = (st.mk === "sheet" ? 0.35 : 0.3) * Math.min(box.w, box.h) / Math.max(4, Math.sqrt(mm.n)) / mx;
      const P2 = (i, j) => [box.x + mm.nodes[i][0] * box.w, box.y + mm.nodes[i][1] * box.h + (j ? 0 : 0)];
      const disp = (i) => vec.length ? vec[i] * amp * Math.cos(ph) : 0;
      const pos = (i) => {
        const [x, y] = P2(i);
        if (st.mk === "ring") {
          const ang = 2 * Math.PI * i / mm.n;
          return [x + Math.cos(ang) * disp(i), y + Math.sin(ang) * disp(i)];
        }
        return [x, y - disp(i)];
      };
      g2.strokeStyle = T.line;
      g2.lineWidth = 1.4;
      for (const [i, j] of mm.bonds) {
        const p = pos(i), q = pos(j);
        g2.beginPath();
        g2.moveTo(p[0], p[1]);
        g2.lineTo(q[0], q[1]);
        g2.stroke();
      }
      const rr = Math.max(2, Math.min(7, 140 / Math.sqrt(mm.n)));
      for (let i = 0; i < mm.n; i++) {
        const p = pos(i);
        g2.fillStyle = mm.mass[i] > 1.05 ? T.warn : mm.mass[i] < 0.95 ? T.ours : T.ortho;
        g2.beginPath();
        g2.arc(p[0], p[1], rr * Math.sqrt(mm.mass[i]), 0, 2 * Math.PI);
        g2.fill();
      }
      label(g2, T, "мода № " + k + ": ħω = " + fmt(w, 3) + " m_ph" + (w <= 1 ? " — свет раскачает её из покоя" : ""), box.x, 30, w <= 1 ? T.warn : T.ortho);
      const lx = split + 20, lw = W - split - 60, ly = 40, lh = H - 110, wMax = Math.max(1.5, mm.omega[mm.omega.length - 1] * 1.05 || 1.5);
      const Y = (v) => ly + lh - v / wMax * lh;
      g2.fillStyle = T.warn;
      g2.globalAlpha = 0.15;
      g2.fillRect(lx, Y(1), lw, Y(0) - Y(1));
      g2.globalAlpha = 1;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(lx, ly, lw, lh);
      label(g2, T, "частоты мод ħω (в m_ph)", lx, ly - 10, T.dim);
      for (let v = 0; v <= wMax; v += wMax > 20 ? 10 : wMax > 6 ? 2 : 1) label(g2, T, String(v), lx - 26, Y(v) + 4, T.dim);
      label(g2, T, "m_ph", lx + lw + 4, Y(1) + 4, T.warn);
      mm.omega.forEach((v, i) => {
        g2.strokeStyle = i === k ? T.accent : v <= 1 ? T.warn : T.ortho;
        g2.lineWidth = i === k ? 2.5 : 1.2;
        g2.beginPath();
        g2.moveTo(lx + 6, Y(v));
        g2.lineTo(lx + lw - 6, Y(v));
        g2.stroke();
      });
      label(g2, T, a.groundStable ? "основное состояние устойчиво" : "основное состояние излучает", lx, ly + lh + 22, a.groundStable ? T.ok : T.warn);
      label(g2, T, "каналы перетекания: " + a.channels, lx, ly + lh + 42, T.dim);
      if (!svgOver && !molRaf) molRaf = requestAnimationFrame(molLoop);
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "pot") drawPot(g2, T, W, H);
      else if (st.sub === "levels") drawLevels(g2, T, W, H);
      else if (st.sub === "mol") drawMol(g2, T, W, H);
      else drawMap(g2, T, W, H);
    }
    function drawPot(g2, T, W, H) {
      const top = { x: 70, y: 34, w: W - 100, h: (H - 120) * 0.42 };
      const { X, Y } = frame(
        g2,
        T,
        top,
        [0, 4],
        [-1.2, 1.2],
        "r (в λ_min)",
        "энергия пары одноимённых зарядов (в α·m_ph)",
        [[0, "0"], [1, "1"], [2, "2"], [3, "3"], [4, "4"]],
        [[-1, "−1"], [0, "0"], [1, "1"]]
      );
      const po = [], pu = [];
      for (let i = 1; i <= 600; i++) {
        const r = 4 * i / 600;
        po.push([X(r), Y(Math.max(-1.3, pairU(1, r)))]);
        pu.push([X(r), Y(Math.min(1.3, pairU(-1, r)))]);
      }
      curve(g2, pu, T.ours, 1.8);
      curve(g2, po, T.ortho, 2.4);
      label(g2, T, "у нас: отталкивание", X(0.25), Y(1.05), T.ours);
      label(g2, T, "у них: вблизи притяжение", X(0.25), Y(-1.05), T.ortho);
      const bot = { x: 70, y: top.y + top.h + 60, w: W - 100, h: (H - 120) * 0.42 };
      if (!scanCache || scanCache.R !== st.R) scanCache = { R: st.R, pts: scanSpacing(st.R, 0.7, 2, 130) };
      let mx = 1, mn = 0;
      for (const [, d] of scanCache.pts) {
        mx = Math.max(mx, d);
        mn = Math.min(mn, d);
      }
      const fr = frame(
        g2,
        T,
        bot,
        [0.7, 2],
        [mn * 1.1, mx * 1.1],
        "расстояние между соседями d (в λ_min)",
        "глубина ямы в центре кластера D (в α·m_ph)",
        [[0.75, "0,75"], [1, "1"], [BEST_SPACING, "√(3/2)"], [1.5, "1,5"], [2, "2"]],
        [[0, "0"], [mx, fmt(mx, 1)]]
      );
      g2.strokeStyle = T.accent;
      g2.setLineDash([4, 4]);
      g2.beginPath();
      g2.moveTo(fr.X(BEST_SPACING), bot.y);
      g2.lineTo(fr.X(BEST_SPACING), bot.y + bot.h);
      g2.stroke();
      g2.setLineDash([]);
      curve(g2, scanCache.pts.map(([d, v]) => [fr.X(d), fr.Y(v)]), T.ortho, 2.2);
    }
    function drawLevels(g2, T, W, H) {
      const F = full(), Dv = D(), top = WELL_TOP * Dv, ST = F.f.states;
      if (!F.bound) {
        label(g2, T, "В такой яме нет ни одного связанного уровня: частица не удерживается вовсе.", 30, 40, T.warn);
        return;
      }
      const cl = getClimb();
      let lMax = 4;
      for (const q of ST) if (!q.free) lMax = Math.max(lMax, q.l);
      const eLo = ST[0].E, eHi = top;
      const box = { x: 70, y: 30, w: W - 160, h: H - 80 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [-0.5, lMax + 0.5],
        [eLo - (eHi - eLo) * 0.03, eHi + (eHi - eLo) * 0.06],
        "момент l",
        "энергия (в m_ph)",
        [[0, "0"], [Math.round(lMax / 2), String(Math.round(lMax / 2))], [lMax, String(lMax)]],
        [[eLo, fmt(eLo, 1)], [top, fmt(top, 1)]]
      );
      g2.strokeStyle = T.warn;
      g2.setLineDash([5, 4]);
      g2.beginPath();
      g2.moveTo(box.x, Y(top));
      g2.lineTo(box.x + box.w, Y(top));
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "гребень ямы", box.x + 6, Y(top) - 6, T.warn);
      const tw = Math.max(2, Math.min(14, box.w / (lMax + 1) * 0.7));
      for (let i = 0; i < ST.length; i++) {
        const q = ST[i];
        if (q.free || q.l > lMax) continue;
        const P3 = F.e.P[i];
        g2.strokeStyle = P3 < 0.01 ? T.ok : P3 > 0.99 ? T.warn : T.accent;
        g2.globalAlpha = P3 < 0.01 ? 0.55 : 0.95;
        g2.lineWidth = P3 < 0.01 ? 1.2 : 2;
        g2.beginPath();
        g2.moveTo(X(q.l) - tw / 2, Y(q.E));
        g2.lineTo(X(q.l) + tw / 2, Y(q.E));
        g2.stroke();
      }
      g2.globalAlpha = 1;
      const P2 = cl.path.map((i) => ST[i]);
      for (let i = 1; i < P2.length; i++) {
        const b = P2[i];
        if (b.free) {
          arrow(g2, X(P2[i - 1].l), Y(P2[i - 1].E), X(P2[i - 1].l), Y(top) - 18, T.warn, 2, 8);
          label(g2, T, "вылет", X(P2[i - 1].l) + 8, Y(top) - 20, T.warn);
        } else arrow(g2, X(P2[i - 1].l), Y(P2[i - 1].E), X(b.l), Y(b.E), T.ortho, 1.6, 6);
      }
      const last = P2[P2.length - 1].free ? P2[P2.length - 2] : P2[P2.length - 1];
      g2.fillStyle = T.accent;
      g2.beginPath();
      g2.arc(X(P2[0].l), Y(P2[0].E), 4, 0, 2 * Math.PI);
      g2.fill();
      g2.fillStyle = cl.end === "free" ? T.warn : T.ok;
      g2.beginPath();
      g2.arc(X(last.l), Y(last.E), 5, 0, 2 * Math.PI);
      g2.fill();
      const xw = X(last.l) + tw / 2 + 8, eTop = Math.min(last.E + 1, top + (top - eLo) * 0.05);
      g2.strokeStyle = T.accent;
      g2.lineWidth = 2;
      g2.beginPath();
      g2.moveTo(xw, Y(last.E));
      g2.lineTo(xw + 6, Y(last.E));
      g2.lineTo(xw + 6, Y(eTop));
      g2.lineTo(xw, Y(eTop));
      g2.stroke();
      label(g2, T, "ε ≤ m_ph", xw + 10, Y((last.E + eTop) / 2) + 4, T.accent);
      const lx = box.x + box.w + 10;
      label(g2, T, "— заперт", lx, box.y + 14, T.ok);
      label(g2, T, "— может", lx, box.y + 30, T.accent);
      label(g2, T, "  выбраться", lx, box.y + 44, T.accent);
      label(g2, T, "— выберется", lx, box.y + 60, T.warn);
    }
    let mapGeo = null;
    canvas.addEventListener("pointerdown", (e) => {
      if (st.sub !== "map" || !mapGeo) return;
      const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, b = mapGeo.box;
      if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) return;
      const fx2 = (x - b.x) / b.w, fy = 1 - (y - b.y) / b.h;
      st.lm = Math.log10(mapGeo.mR[0]) + fx2 * Math.log10(mapGeo.mR[1] / mapGeo.mR[0]);
      st.lD = Math.max(-0.3, Math.min(3, Math.log10(mapGeo.dR[0]) + fy * Math.log10(mapGeo.dR[1] / mapGeo.dR[0])));
      st.lm = Math.max(-1.3, Math.min(1.3, st.lm));
      specCache = climbCache = winCache = null;
      pushControls();
      changed();
    });
    let winCache = null;
    function win() {
      const k = st.lD + "," + st.lm;
      if (!winCache || winCache.k !== k) winCache = { k, w: groundWindow(D(), m()) };
      return winCache.w;
    }
    function drawWindow(g2, T, box) {
      const w = win();
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(box.x, box.y, box.w, box.h);
      label(g2, T, "окно основного состояния", box.x, box.y - 8, T.dim);
      if (w.E0 === null) {
        label(g2, T, "уровня нет", box.x + 10, box.y + 24, T.dim);
        return;
      }
      const lo = w.E0 - 0.6, hi = Math.min(w.top + 0.3, Math.max(w.E0 + 3.2, w.gap !== null ? w.E0 + w.gap * 1.25 : 0)), Y = (E) => box.y + box.h - (E - lo) / (hi - lo) * box.h;
      g2.fillStyle = T.accent;
      g2.globalAlpha = 0.15;
      g2.fillRect(box.x, Y(Math.min(hi, w.E0 + 1)), box.w, Y(w.E0) - Y(Math.min(hi, w.E0 + 1)));
      g2.globalAlpha = 1;
      if (w.top <= hi) {
        g2.setLineDash([4, 3]);
        g2.strokeStyle = T.warn;
        g2.beginPath();
        g2.moveTo(box.x, Y(w.top));
        g2.lineTo(box.x + box.w, Y(w.top));
        g2.stroke();
        g2.setLineDash([]);
        label(g2, T, "гребень", box.x + box.w - 56, Y(w.top) + 14, T.warn);
      }
      const col = (l, E) => E === w.E0 ? T.ortho : T.ink;
      for (const [l, arr, x0] of [[0, w.l0, 0.12], [1, w.l1, 0.58]]) {
        label(g2, T, "l = " + l, box.x + box.w * x0, box.y + box.h + 16, T.dim);
        for (const E of arr) {
          if (E < lo || E > hi) continue;
          g2.strokeStyle = col(l, E);
          g2.lineWidth = E === w.E0 ? 3 : 2;
          g2.beginPath();
          g2.moveTo(box.x + box.w * x0, Y(E));
          g2.lineTo(box.x + box.w * (x0 + 0.3), Y(E));
          g2.stroke();
        }
      }
      label(g2, T, "m_ph", box.x + 4, Y(w.E0 + 0.5) + 4, T.accent);
    }
    function drawMap(g2, T, W, H) {
      const box = { x: 80, y: 30, w: W - 360, h: H - 80 };
      const mR = [0.05, 20], dR = [0.5, 2e3];
      const { X, Y } = frame(
        g2,
        T,
        box,
        mR,
        dR,
        "масса частицы m (в m_ph), логарифм",
        "глубина ямы D (в m_ph)",
        [[0.1, "0,1"], [1, "1"], [10, "10"]],
        [[1, "1"], [10, "10"], [100, "100"], [1e3, "1000"]],
        { x: true, y: true }
      );
      mapGeo = { box, mR, dR };
      drawWindow(g2, T, { x: box.x + box.w + 60, y: box.y + 30, w: 190, h: box.h - 80 });
      const nx = 70, ny = 50;
      if (!mapCache) {
        mapCache = new Uint8Array(nx * ny);
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const mm = mR[0] * Math.pow(mR[1] / mR[0], (i + 0.5) / nx), dd = dR[0] * Math.pow(dR[1] / dR[0], (j + 0.5) / ny);
          mapCache[j * nx + i] = classify(dd, mm);
        }
      }
      const cw = box.w / nx, ch = box.h / ny, col = [T.grid, T.warn, T.ok];
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        g2.fillStyle = col[mapCache[j * nx + i]];
        g2.globalAlpha = 0.45;
        g2.fillRect(box.x + i * cw, box.y + box.h - (j + 1) * ch, cw + 0.5, ch + 0.5);
      }
      g2.globalAlpha = 1;
      const m0 = Math.max(mR[0], dR[0] / 3), m1 = Math.min(mR[1], dR[1] / 3);
      curve(g2, [[X(m0), Y(3 * m0)], [X(m1), Y(3 * m1)]], T.accent, 1.5, [5, 4]);
      g2.fillStyle = T.ortho;
      g2.beginPath();
      g2.arc(X(m()), Y(D()), 6, 0, 2 * Math.PI);
      g2.fill();
      g2.strokeStyle = T.line;
      g2.stroke();
      label(g2, T, "■ устойчиво", box.x + 10, box.y + 18, T.ok);
      label(g2, T, "■ основное состояние излучает", box.x + 10, box.y + 34, T.warn);
      label(g2, T, "■ уровня нет", box.x + 10, box.y + 50, T.dim);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "pot") {
        let best = null;
        if (scanCache) {
          for (const p of scanCache.pts) if (!best || p[1] > best[1]) best = p;
        }
        kids.push(
          facts([
            ["потенциал заряда у них", "$\\varphi = -q\\cdot \\cos(\\omega_{m} r)/(4\\pi r)$"],
            ["у нас", "$\\varphi = q/(4\\pi r)$"],
            best ? ["самая глубокая яма при R = " + fmt(st.R, 1), "d ≈ " + fmt(best[0], 3) + ", D ≈ " + fmt(best[1], 2) + " α·m_ph", "ortho"] : null,
            ["предел больших кластеров (Иган)", "$d = \\sqrt{3/2}\\cdot \\lambda_{\\text{min}} \\approx  1{,}2247$"]
          ]),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Свет у Игана — волна с наименьшей длиной $\\lambda_{\\text{min}} = 2\\pi/\\omega_{m}$, и поле заряда тоже колеблется с этим шагом. Поэтому одноимённые заряды вблизи притягиваются, а на расстоянии чередуются притяжение и отталкивание. Вещество может состоять из частиц одного знака."),
            h("p", null, "Если заряды уложены в решётку, их вклады в центре складываются в фазе, когда шаг решётки «попадает» в $\\lambda_{\\text{min}}$: самый короткий вектор обратной решётки A3 равен $\\omega_{m}$ при $d = \\sqrt{3/2}\\cdot \\lambda_{\\text{min}}$. Тогда глубина ямы растёт пропорционально радиусу кластера — большие кристаллы держат крепче. На конечном кластере резонанс размыт (край кластера взят мягким); с ростом R пик сужается и подходит к $\\sqrt{3/2}$.")
          )
        );
      } else if (st.sub === "levels") {
        const F = full(), Dv = D(), mv = m(), ST = F.f.states, i0 = startIndex();
        const cl = F.bound ? getClimb() : null;
        let firstLeak = -1;
        for (let i = 0; i < ST.length; i++) if (!ST[i].free && F.e.P[i] > 0) {
          firstLeak = i;
          break;
        }
        let gmax = 0;
        for (const v of F.e.total) gmax = Math.max(gmax, v);
        const g0 = F.bound ? F.e.total[i0] : 0;
        kids.push(
          facts([
            ["D", fmt(Dv, 3) + " $m_{\\text{ph}}$"],
            ["m", fmt(mv, 3) + " $m_{\\text{ph}}$"],
            ["$\\hbar \\omega$ у дна $/ m_{\\text{ph}}$", fmt(omegaOsc(Dv, mv), 3), "ortho"],
            ["связанных уровней", String(F.bound)],
            F.bound ? ["основное состояние", fmt(ST[0].E, 3) + " (гармонически " + fmt(-Dv + 1.5 * omegaOsc(Dv, mv), 3) + ")"] : null,
            F.bound ? ["выбраться можно", firstLeak < 0 ? "ни с какого уровня" : "с " + firstLeak + "-го снизу и выше"] : null,
            F.bound ? ["старт", i0 + "-й уровень: n = " + ST[i0].n + ", l = " + ST[i0].l] : null,
            F.bound ? ["вероятность вылета со старта", fmt(F.e.P[i0] * 100, 2) + " %", F.e.P[i0] > 0.5 ? "warn" : "ok"] : null,
            F.bound && F.e.P[i0] > 0 ? ["ожидаемо фотонов до конца", fmt(F.e.Nph[i0], 2)] : null,
            F.bound ? ["темп испускания со старта", g0 > 0 ? fmt(g0 / gmax, 3) + " от самого быстрого" : "нуль — состояние заперто"] : null,
            cl ? ["этот путь", cl.end === "free" ? "вылет после " + cl.photons.length + " фотонов" : "заперто после " + cl.photons.length + " фотонов", cl.end === "free" ? "warn" : "ok"] : null
          ]),
          fx(String.raw`-\frac{1}{2m}\Bigl(u'' - \frac{l(l+1)}{r^2}u\Bigr) - D\,\frac{\sin r}{r}\,u = E\,u`, String.raw`\Gamma(a\to b) \propto \Bigl|\int u_a\,r\,u_b\,dr\Bigr|^2 A(l\to l')\,\frac{\kappa\,(2\varepsilon^2+1)}{3}`, String.raw`\kappa = \sqrt{1-\varepsilon^2},\quad 0 < \varepsilon \le m_{\text{ph}},\quad \text{переход вверх}`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "У них испускание фотона идёт вместе с переходом частицы вверх. Переход возможен, только если выше есть уровень с моментом $l \\pm  1$ не дальше чем на $m_{\\text{ph}}$, а как часто он идёт, решает дипольный матричный элемент и плотность состояний риманова света. Уровни окрашены вероятностью вылета: из зелёных подняться нельзя вовсе, из красных частица выберется наверняка."),
            h("p", null, "В глубокой яме у дна уровни отстоят на $\\hbar \\omega > m_{\\text{ph}}$, и основное состояние заперто. Выше уровни сгущаются, и с некоторой высоты частица снова может излучать и взбираться до гребня. Устойчивому веществу нужен запас — множитель надёжности S у Игана: иначе тепловое возбуждение поднимет частицу туда, откуда она выбирается сама."),
            h("p", null, "Множитель $\\kappa(2\\varepsilon^{2} + 1)/3$: медленный свет $(\\varepsilon \\to  m_{\\text{ph}})$ почти не испускается — у него нет фазового объёма; мягкие фотоны уносятся в основном продольной модой, поле которой не слабеет с частотой.")
          )
        );
      } else if (st.sub === "map") {
        const c = classify(D(), m()), w = win();
        kids.push(
          facts([
            ["D", fmt(D(), 3)],
            ["m", fmt(m(), 3)],
            ["основное состояние", ["уровня нет", "излучает", "устойчиво"][c], ["", "warn", "ok"][c]],
            w.E0 !== null ? ["$E_{0}$", fmt(w.E0, 3)] : null,
            w.E0 !== null ? ["$\\hbar \\omega$ у дна", fmt(omegaOsc(D(), m()), 3) + " $m_{\\text{ph}}$"] : null,
            w.E0 !== null ? ["ближайший уровень $l = 1$ выше", w.gap === null ? "нет под гребнем" : "+" + fmt(w.gap, 3) + " $m_{\\text{ph}}$", w.gap !== null && w.gap <= 1 ? "warn" : "ok"] : null,
            w.E0 !== null ? ["до гребня", fmt(w.toCrest, 3) + " $m_{\\text{ph}}$", w.toCrest <= 1 ? "warn" : ""] : null
          ]),
          h("div", { class: "presets" }, h("button", { onclick: () => {
            st.sub = "levels";
            sync();
            changed();
          } }, "открыть лестницу этой точки")),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Граница проходит около $\\hbar \\omega = m_{\\text{ph}}$, то есть $D \\approx  3m$: лёгкой частице нужна более глубокая яма. А глубина ямы растёт с размером кристалла (вкладка «заряд и кристалл»): маленькие скопления вещества у Игана неустойчивы, большие кристаллы — устойчивы."),
            h("p", null, "Карта считает только основное состояние и переходы из него $(l = 0 \\to  l = 1)$. Щёлкните по карте, чтобы поставить точку; справа — её окно: основное состояние, полоса шириной $m_{\\text{ph}}$ над ним и уровни $l = 1$. Если в полосу попадает уровень или гребень — фотон испустить можно, и основное состояние излучает.")
          )
        );
      }
      if (st.sub !== "mol") kids.push(h("p", { class: "model" }, "Потенциал заряда — Иган, «Riemannian Electromagnetism [Extra]»; кластер — прямая сумма по узлам. Форма ямы $-D\\cdot \\sin(x)/x$ и критерий «зазор $\\le  m_{\\text{ph}}$» — по «Riemannian Quantum Mechanics»; уровни и функции — численное решение радиального уравнения Шрёдингера; скорости переходов — золотое правило с дипольным элементом и плотностью состояний риманова света (модель, относительные единицы)."));
      if (st.sub === "mol") {
        const { mm, a } = mol(), lim = maxSize(st.mk, st.mw), atoms = atomsAtMax(st.mk, st.mw);
        kids.push(
          facts([
            ["частиц", String(mm.n)],
            ["мод колебаний", String(a.modes) + " (разных частот " + a.distinct + ")"],
            ["самая мягкая мода ħω", fmt(a.soft, 3) + " $m_{\\text{ph}}$", a.groundStable ? "ok" : "warn"],
            ["основное состояние", a.groundStable ? "устойчиво" : "излучает: свет раскачивает мягкие моды", a.groundStable ? "ok" : "warn"],
            ["предел при этой жёсткости", st.mk === "sheet" ? "сторона " + lim + " — " + atoms + " частиц" : lim + " частиц"],
            ["для сравнения: цепь / кольцо / лист", atomsAtMax("chain", st.mw) + " / " + atomsAtMax("ring", st.mw) + " / " + atomsAtMax("sheet", st.mw) + " частиц"],
            ["каналы перетекания $0 < \\omega_{i} - \\omega_{j} \\le  m_{\\text{ph}}$", String(a.channels), a.channels > 2 * a.distinct ? "warn" : ""],
            ["наименьший зазор между частотами", isFinite(a.minGap) ? fmt(a.minGap, 4) + " $m_{\\text{ph}}$" : "—"]
          ]),
          fx(String.raw`\text{цепь: } \omega_k = 2\omega_b\sin\tfrac{k\pi}{2N}`, String.raw`\text{кольцо: } \omega_k = 2\omega_b\sin\tfrac{k\pi}{N}`, String.raw`\omega_{\min} > m_{\text{ph}} \Rightarrow N_{\text{цепи}} \lesssim \pi\,\omega_b/m_{\text{ph}}`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Устойчивость отдельной частицы (лестница уровней) ещё не делает устойчивой молекулу: у неё есть коллективные колебания, и самые мягкие из них медленнее любой связи. Если квант мягкой моды не больше $m_{\\text{ph}}$, молекула в покое испускает свет и раскачивается — так же, как частица в мелкой яме."),
            h("p", null, "Длинная цепь мягче короткой: её нижняя частота падает как $1/N$, и при данной жёсткости цепь не может быть длиннее $\\approx  \\pi \\omega_{b}/m_{\\text{ph}}$. Кольцо вдвое длиннее, потому что у него нет свободных концов. Лист со стороной $n$ так же мягок, как цепь из $n$, но частиц в нём $n^{2}$. Это и есть довод Игана в пользу больших «полимерных, может быть, листовых» молекул: при той же жёсткости лист держит в $\\pi\\omega_{b}$ раз больше вещества, чем цепь."),
            h("p", null, "Возбуждённая молекула опаснее: энергия может перетекать между модами, испуская свет, если разность их частот лежит в $(0, m_{\\text{ph}}]$. Симметрия собирает частоты в одинаковые группы — между равными частотами перетекать нечему. Разброс масс разбивает группы в «чащу» близких уровней, и каналов становится много: у Игана это довод за упорядоченное, почти кристаллическое строение живого вещества.")
          ),
          h("p", { class: "model" }, "Модель наша: одинаковые пружины, одна поляризация смещений, гармоническое приближение, сдвиг молекулы целиком отброшен. Вращение не учтено: его уровни $\\propto J(J+1)$, зазоры растут, и раскачка вращения светом останавливается сама. У Игана — только качественные критерии из раздела «Macromolecules».")
        );
      }
      L.right.replaceChildren(...kids);
    }
    return {
      id: "matter",
      title: "Вещество",
      hint: "Заряд, кристалл, квантовая устойчивость",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        cancelAnimationFrame(molRaf);
        molRaf = 0;
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF11, s);
        if (!subs.includes(st.sub)) st.sub = "pot";
        if (!["chain", "ring", "sheet"].includes(st.mk)) st.mk = "chain";
        specCache = climbCache = scanCache = molCache = null;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/polar.js
  var kOf2 = (phi) => [Math.cos(phi), Math.sin(phi), 0, 0];
  function polVec(mode, phi) {
    if (mode === "y") return [0, 0, 1, 0];
    if (mode === "z") return [0, 0, 0, 1];
    return [-Math.sin(phi), Math.cos(phi), 0, 0];
  }
  function fields(k, A) {
    const F = (a, b) => k[a] * A[b] - k[b] * A[a];
    return { E: [F(0, 1), F(0, 2), F(0, 3)], B: [F(2, 3), F(3, 1), F(1, 2)], At: A[0], As: [A[1], A[2], A[3]] };
  }
  var norm3 = (v) => Math.hypot(v[0], v[1], v[2]);
  function modeFields(mode, phi) {
    return fields(kOf2(phi), polVec(mode, phi));
  }
  function dirOf(theta, psi) {
    return [Math.cos(theta), Math.sin(theta) * Math.cos(psi), Math.sin(theta) * Math.sin(psi)];
  }
  var proj = (w) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? 1 : 0) - w[i] * w[j]));
  var mul = (A, B) => [0, 1, 2].map((i) => [0, 1, 2].map((j) => A[i][0] * B[0][j] + A[i][1] * B[1][j] + A[i][2] * B[2][j]));
  var tr = (A) => A[0][0] + A[1][1] + A[2][2];
  function rhoUnpolarized(sigma) {
    return sigma > 0 ? [[1 / 3, 0, 0], [0, 1 / 3, 0], [0, 0, 1 / 3]] : [[0, 0, 0], [0, 0.5, 0], [0, 0, 0.5]];
  }
  function rhoPure(e) {
    const n = norm3(e) || 1, u = e.map((x) => x / n);
    return [0, 1, 2].map((i) => [0, 1, 2].map((j) => u[i] * u[j]));
  }
  function through(rho, wires) {
    let r = rho;
    const out = [];
    for (const w of wires) {
      const P2 = proj(w);
      r = mul(mul(P2, r), P2);
      out.push(tr(r));
    }
    return { fractions: out, rho: r };
  }
  function eDir(mode) {
    return mode === "y" ? [0, 1, 0] : mode === "z" ? [0, 0, 1] : [1, 0, 0];
  }

  // src/ui/modes/polar.js
  var DEF12 = { sub: "modes", ph: 45, a: 0, mode: "L", inp: "u", n: 2, t1: 90, p1: 0, t2: 90, p2: 90, t3: 0, p3: 0 };
  var MODE_NAME = { y: "поперечная y", z: "поперечная z", L: "продольная" };
  function createPolar(ctx2) {
    const L = instrument("polar");
    let st = { ...DEF12 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, raf = 0, phase = 0, running = false;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["modes", "три моды"], ["filters", "поляроиды"], ["fields", "поля E и B"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const modeSeg = seg([["y", "y"], ["z", "z"], ["L", "продольная"]], st.mode, (v) => {
      st.mode = v;
      changed();
    });
    const inpSeg = seg([["u", "неполяризованный"], ["y", "мода y"], ["z", "мода z"], ["L", "продольная"]], st.inp, (v) => {
      st.inp = v;
      changed();
    });
    const nSeg = seg([["1", "один"], ["2", "два"], ["3", "три"]], String(st.n), (v) => {
      st.n = Number(v);
      sync();
      changed();
    });
    const S3 = (key, label2, min, max) => slider({ label: label2, min, max, step: 1, value: st[key], show: (v) => fmt(v, 0) + "°", onInput: (v) => {
      st[key] = v;
      changed();
    } });
    const sl = {
      ph: S3("ph", "Угол φ на окружности дисперсии (v = tg φ)", 0, 89),
      a: S3("a", "Отсчёт наблюдателя: поворот на угол", -60, 60),
      t1: S3("t1", "1-й поляроид: проволоки под углом к лучу", 0, 90),
      p1: S3("p1", "1-й: азимут вокруг луча (от y)", 0, 180),
      t2: S3("t2", "2-й: угол к лучу", 0, 90),
      p2: S3("p2", "2-й: азимут", 0, 180),
      t3: S3("t3", "3-й: угол к лучу", 0, 90),
      p3: S3("p3", "3-й: азимут", 0, 180)
    };
    const anim = check("волна бежит", true, (v) => {
      running = v;
      if (v) loop();
    });
    running = true;
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Скрещённые поляроиды", { sub: "filters", inp: "u", n: 2, t1: 90, p1: 0, t2: 90, p2: 90 }],
      ["…и третий вдоль луча", { sub: "filters", inp: "u", n: 3, t1: 90, p1: 0, t2: 90, p2: 90, t3: 0, p3: 0 }],
      ["Поляроид вдоль луча", { sub: "filters", inp: "u", n: 1, t1: 0, p1: 0 }],
      ["Бесконечно быстрый свет", { sub: "modes", ph: 89, mode: "y", a: 0 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      st = { ...st, ...p };
      pushControls();
      sync();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Поляризация"),
      h("p", { class: "lede" }, "Свет у них — векторная волна с $|k| = \\omega_{m}$, и вектор поляризации $A_{0}$ перпендикулярен k в четырёхмерии. Перпендикуляров три: два видны поперечными, третий — продольным. В самом четырёхмерии все три равноправны."),
      subSeg,
      presetBox,
      sl.ph,
      modeSeg,
      sl.a,
      anim,
      inpSeg,
      nSeg,
      sl.t1,
      sl.p1,
      sl.t2,
      sl.p2,
      sl.t3,
      sl.p3
    );
    function pushControls() {
      subSeg.set(st.sub);
      modeSeg.set(st.mode);
      inpSeg.set(st.inp);
      nSeg.set(String(st.n));
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function sync() {
      subSeg.set(st.sub);
      const m = st.sub === "modes", f2 = st.sub === "filters";
      sl.ph.hidden = st.sub === "fields" ? false : !m;
      modeSeg.hidden = !m;
      sl.a.hidden = !m;
      anim.hidden = !m;
      inpSeg.hidden = nSeg.hidden = !f2;
      sl.t1.hidden = sl.p1.hidden = !f2;
      sl.t2.hidden = sl.p2.hidden = !(f2 && st.n >= 2);
      sl.t3.hidden = sl.p3.hidden = !(f2 && st.n >= 3);
      L.note.textContent = {
        modes: "Слева — плоскость (t, x): волновой вектор k и продольный вектор поляризации, перпендикулярный k. Справа — луч вдоль x в пространстве: золотые стрелки — электрическое поле, серебряные — магнитное. Поворот отсчёта меняет $\\varphi$, но не меняет вид моды.",
        filters: "Свет проходит цепочку поляроидов — сеток проволок, гасящих электрическое поле вдоль проволок. Столбики — доля прошедших фотонов: золото — у них (три моды), серебро — у нас (две). Поляроид с проволоками вдоль луча у нас ничего не делает.",
        fields: "Амплитуды электрического и магнитного полей моды при единичной амплитуде $A_{0}$, в зависимости от скорости света. У нас для света $E = B$ при любой частоте и продольной моды нет."
      }[st.sub];
      if (m && running) loop();
      else cancelAnimationFrame(raf);
    }
    function loop() {
      cancelAnimationFrame(raf);
      if (!running || st.sub !== "modes" || L.el.hidden) return;
      phase += 0.02;
      draw();
      raf = requestAnimationFrame(loop);
    }
    const wires = () => [[st.t1, st.p1], [st.t2, st.p2], [st.t3, st.p3]].slice(0, st.n).map(([t, p]) => dirOf(t * DEG, p * DEG));
    function rhoIn(sigma) {
      if (st.inp === "u") return rhoUnpolarized(sigma);
      if (st.inp === "L" && sigma < 0) return null;
      return rhoPure(eDir(st.inp));
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "modes") drawModes(g2, T, W, H);
      else if (st.sub === "filters") drawFilters(g2, T, W, H);
      else drawFields(g2, T, W, H);
    }
    const proj2 = (cx, cy, s) => (v) => [cx + s * (v[0] + 0.45 * v[2]), cy - s * (v[1] + 0.3 * v[2])];
    function drawModes(g2, T, W, H) {
      const phi = (st.ph - st.a) * DEG;
      const R0 = Math.min(W * 0.16, H * 0.3), cx = 40 + R0 * 1.3, cy = H * 0.5;
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.arc(cx, cy, R0, 0, 2 * Math.PI);
      g2.stroke();
      arrow(g2, cx, cy + R0 * 1.25, cx, cy - R0 * 1.25, T.axis, 1, 6);
      arrow(g2, cx - R0 * 1.25, cy, cx + R0 * 1.25, cy, T.axis, 1, 6);
      label(g2, T, "t", cx + 6, cy - R0 * 1.2);
      label(g2, T, "x", cx + R0 * 1.2, cy - 8);
      const k = kOf2(phi), eL = polVec("L", phi);
      arrow(g2, cx, cy, cx + R0 * k[1], cy - R0 * k[0], T.accent, 2.4, 9);
      label(g2, T, "k", cx + R0 * k[1] + 6, cy - R0 * k[0] - 4, T.accent);
      arrow(g2, cx, cy, cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0], T.ortho, 2.4, 9);
      label(g2, T, "A₀ продольной", cx + R0 * 0.8 * eL[1] + 6, cy - R0 * 0.8 * eL[0] + 14, T.ortho);
      g2.strokeStyle = T.ortho;
      g2.setLineDash([3, 3]);
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0]);
      g2.lineTo(cx + R0 * 0.8 * eL[1], cy);
      g2.stroke();
      g2.beginPath();
      g2.moveTo(cx + R0 * 0.8 * eL[1], cy - R0 * 0.8 * eL[0]);
      g2.lineTo(cx, cy - R0 * 0.8 * eL[0]);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "v = tg φ = " + (Math.abs(Math.cos(phi)) < 1e-3 ? "∞" : fmt(Math.tan(phi), 3)), cx - R0, cy + R0 * 1.25 + 22);
      label(g2, T, "A₀ = (−sin φ, cos φ) в (t, x): пространственная часть ∥ лучу", cx - R0, cy + R0 * 1.25 + 40);
      const x0 = cx + R0 * 1.6, x1 = W - 40, mid = H * 0.5, sc = Math.min(70, H * 0.16);
      const pr = proj2(0, 0, 1), len = (x1 - x0) / sc;
      const toS = (v) => {
        const p = pr(v);
        return [x0 + p[0] * sc, mid + p[1] * sc];
      };
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      const a0 = toS([0, 0, 0]), a1 = toS([len - 0.5, 0, 0]);
      arrow(g2, a0[0], a0[1], a1[0], a1[1], T.axis, 1, 6);
      label(g2, T, "луч (x)", a1[0] - 40, a1[1] + 18);
      const f2 = modeFields(st.mode, phi), K = 2.5 * Math.sin(phi), Om = 2.5 * Math.cos(phi);
      const n = 34;
      for (let i = 0; i <= n; i++) {
        const x = (len - 1) * i / n, c = Math.cos(K * x - Om * phase * 3);
        const base = toS([x, 0, 0]);
        const E = f2.E.map((q) => q * c), B = f2.B.map((q) => q * c);
        if (st.mode === "L") {
          const xs = x + 0.12 * E[0], s0 = toS([xs, -0.8, 0]), s1 = toS([xs, 0.8, 0]);
          g2.strokeStyle = T.ortho;
          g2.globalAlpha = 0.35 + 0.3 * Math.abs(c);
          g2.lineWidth = 1;
          g2.beginPath();
          g2.moveTo(s0[0], s0[1]);
          g2.lineTo(s1[0], s1[1]);
          g2.stroke();
          g2.globalAlpha = 1;
          const e2 = toS([x + 0.45 * E[0], 0, 0]);
          arrow(g2, base[0], base[1], e2[0], e2[1], T.ortho, 1.8, 5);
        } else {
          const e = toS([x + 0, E[1], E[2]]);
          arrow(g2, base[0], base[1], e[0], e[1], T.ortho, 1.8, 5);
        }
        const bb = toS([x, B[1] * 0.85, B[2] * 0.85]);
        if (Math.hypot(B[1], B[2]) > 0.02) arrow(g2, base[0], base[1], bb[0], bb[1], T.ours, 1.2, 4);
      }
      label(g2, T, "мода: " + MODE_NAME[st.mode] + ";  |E| = " + fmt(norm3(f2.E), 3) + ",  |B| = " + fmt(norm3(f2.B), 3), x0, 30, T.ortho);
    }
    function drawFilters(g2, T, W, H) {
      const ws = wires(), ro = rhoIn(1), ru = rhoIn(-1);
      const fo = ro ? through(ro, ws).fractions : [], fu = ru ? through(ru, ws).fractions : [];
      const n = ws.length, x0 = 70, span = W - 140, cy = H * 0.34, sc = Math.min(60, H * 0.12);
      const pr = proj2(0, 0, 1);
      const pos = (i) => x0 + span * (i + 1) / (n + 1.5);
      g2.strokeStyle = T.axis;
      arrow(g2, x0 - 20, cy, W - 30, cy, T.axis, 1.2, 7);
      label(g2, T, "луч", W - 60, cy + 18);
      label(g2, T, "вход: " + (st.inp === "u" ? "неполяризованный" : MODE_NAME[st.inp]), x0 - 20, cy - sc * 1.3);
      ws.forEach((w, i) => {
        const x = pos(i);
        const c = [[0, -1, -1], [0, 1, -1], [0, 1, 1], [0, -1, 1]].map((v) => {
          const p = pr(v);
          return [x + p[0] * sc * 0.8, cy + p[1] * sc * 0.8];
        });
        g2.strokeStyle = T.line;
        g2.lineWidth = 1.2;
        g2.beginPath();
        g2.moveTo(c[0][0], c[0][1]);
        for (const q of c.slice(1)) g2.lineTo(q[0], q[1]);
        g2.closePath();
        g2.stroke();
        for (let j = -2; j <= 2; j++) {
          const perp2 = Math.abs(w[0]) > 0.9 ? [0, 1, 0] : [0, -w[2], w[1]];
          const pn = Math.hypot(...perp2) || 1;
          const o = perp2.map((q) => q / pn * j * 0.3);
          const p0 = pr([o[0] - w[0] * 0.9, o[1] - w[1] * 0.9, o[2] - w[2] * 0.9]), p1 = pr([o[0] + w[0] * 0.9, o[1] + w[1] * 0.9, o[2] + w[2] * 0.9]);
          g2.strokeStyle = T.accent;
          g2.lineWidth = 1.6;
          g2.beginPath();
          g2.moveTo(x + p0[0] * sc * 0.8, cy + p0[1] * sc * 0.8);
          g2.lineTo(x + p1[0] * sc * 0.8, cy + p1[1] * sc * 0.8);
          g2.stroke();
        }
        label(g2, T, i + 1 + "-й", x - 10, cy + sc * 1.3);
      });
      const bb = { x: x0, y: H * 0.58, w: span, h: H * 0.32 };
      const { X, Y } = frame(g2, T, bb, [0, n + 1], [0, 1], "", "доля прошедших фотонов", [], [[0, "0"], [1 / 3, "1/3"], [0.5, "1/2"], [2 / 3, "2/3"], [1, "1"]]);
      const bw = Math.min(28, bb.w / (n + 1) / 3);
      const all = (arr) => [1].concat(arr);
      [[all(fo), T.ortho, -1, ro], [all(fu), T.ours, 1, ru]].forEach(([arr, col, side, ok]) => {
        if (!ok) return;
        arr.forEach((v, i) => {
          g2.fillStyle = col;
          g2.fillRect(X(i + 0.5) + side * bw * 0.55 - bw / 2, Y(v), bw, Y(0) - Y(v));
          label(g2, T, fmt(v, 3), X(i + 0.5) + side * bw * 0.55 - bw / 2, Y(v) - 4, col);
        });
      });
      for (let i = 0; i <= n; i++) label(g2, T, i === 0 ? "вход" : "после " + i + "-го", X(i + 0.5) - 24, bb.y + bb.h + 16);
      if (!ru) label(g2, T, "у нас продольной моды нет", bb.x + 10, bb.y + 16, T.ours);
    }
    function drawFields(g2, T, W, H) {
      const box = { x: 70, y: 36, w: W * 0.6 - 90, h: H - 100 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [0, 90],
        [0, 1.1],
        "угол φ: 0° — медленный свет, 45° — синий (v = 1), 90° — бесконечно быстрый",
        "амплитуда поля при |A₀| = 1",
        [[0, "0°"], [45, "45°"], [90, "90°"]],
        [[0, "0"], [0.5, "0,5"], [1, "1"]]
      );
      const pts = (fn) => {
        const a = [];
        for (let i = 0; i <= 180; i++) {
          const ph2 = i / 2 * DEG;
          a.push([X(i / 2), Y(fn(ph2))]);
        }
        return a;
      };
      curve(g2, pts(() => 1), T.ortho, 3);
      curve(g2, pts((ph2) => norm3(modeFields("y", ph2).E)), T.ortho, 2, [6, 4]);
      curve(g2, pts((ph2) => norm3(modeFields("y", ph2).B)), T.ours, 2, [6, 4]);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(X(st.ph), box.y);
      g2.lineTo(X(st.ph), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "продольная: |E| = ω_m, B = 0", X(2), Y(1) - 8, T.ortho);
      label(g2, T, "поперечные: |E| = ν = cos φ", X(4), Y(0.85), T.ortho);
      label(g2, T, "поперечные: |B| = κ = sin φ", X(55), Y(0.62), T.ours);
      const ph = st.ph * DEG;
      for (const [v, col] of [[1, T.ortho], [Math.cos(ph), T.ortho], [Math.sin(ph), T.ours]]) {
        g2.fillStyle = col;
        g2.beginPath();
        g2.arc(X(st.ph), Y(v), 5, 0, 2 * Math.PI);
        g2.fill();
      }
      const rx = W * 0.6 + 10, rw = W * 0.4 - 30, ph3 = (H - 60) / 3, sc = Math.min(rw * 0.32, ph3 * 0.34);
      const pr = proj2(0, 0, 1);
      MODE_ORDER.forEach((mode, i) => {
        const f2 = modeFields(mode, ph), cy = 40 + i * ph3 + ph3 * 0.55, cx = rx + rw * 0.28;
        const toS = (v) => {
          const q = pr(v);
          return [cx + q[0] * sc, cy + q[1] * sc];
        };
        const a0 = toS([-0.8, 0, 0]), a1 = toS([1.15, 0, 0]);
        arrow(g2, a0[0], a0[1], a1[0], a1[1], T.axis, 1, 6);
        label(g2, T, "луч", a0[0], a0[1] + 16, T.dim);
        const o = toS([0, 0, 0]), e = toS(f2.E), b = toS(f2.B);
        if (norm3(f2.E) > 1e-3) arrow(g2, o[0], o[1], e[0], e[1], T.ortho, 2.6, 8);
        if (norm3(f2.B) > 1e-3) arrow(g2, o[0], o[1], b[0], b[1], T.ours, 2.6, 8);
        label(g2, T, MODE_NAME[mode], rx, cy - ph3 * 0.42, T.ink);
        const e2 = norm3(f2.E) ** 2, b2 = norm3(f2.B) ** 2;
        label(g2, T, "|E| = " + fmt(Math.sqrt(e2), 2) + ",  |B| = " + fmt(Math.sqrt(b2), 2), rx + rw * 0.66, cy - 6, T.dim);
        label(g2, T, "|E|² − |B|² = " + fmt(e2 - b2, 2), rx + rw * 0.66, cy + 12, e2 - b2 < 0 ? T.warn : T.dim);
      });
    }
    const MODE_ORDER = ["y", "z", "L"];
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "modes") {
        const phi = (st.ph - st.a) * DEG, f2 = modeFields(st.mode, phi), A = polVec(st.mode, phi);
        kids.push(
          facts([
            ["$\\varphi$ в этом отсчёте", fmt(st.ph - st.a, 0) + "°"],
            ["скорость v", Math.abs(Math.cos(phi)) < 1e-3 ? "∞" : fmt(Math.tan(phi), 3)],
            ["мода", MODE_NAME[st.mode], "ortho"],
            ["A₀ (t; x, y, z)", A.map((q) => fmt(q, 3)).join("; ")],
            ["E", f2.E.map((q) => fmt(q, 3)).join("; ")],
            ["B", f2.B.map((q) => fmt(q, 3)).join("; ")]
          ]),
          fx(String.raw`A = A_0\sin(k\cdot x),\quad |k| = \omega_m,\quad A_0\cdot k = 0`, String.raw`F = k\wedge A_0:\qquad E_i = k_tA_i - k_iA_t`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Для луча вдоль x вектор k лежит в плоскости (t, x). Перпендикулярные ему направления — y, z и одно направление в самой плоскости (t, x). Последнее, спроецированное в пространство, смотрит вдоль луча: это продольная мода. У неё есть и временная составляющая $A_{t} = -\\sin \\varphi$."),
            h("p", null, "Электрическое поле продольной моды всегда направлено вдоль луча и равно $\\omega_{m}$, магнитного нет. У поперечных $E = \\cos \\varphi, B = \\sin \\varphi$: медленный свет почти чисто электрический, бесконечно быстрый — чисто магнитный. Поверните отсчёт: $\\varphi$ меняется, вид моды — нет.")
          )
        );
      } else if (st.sub === "filters") {
        const ws = wires(), ro = rhoIn(1), ru = rhoIn(-1);
        const fo = ro ? through(ro, ws).fractions : [], fu = ru ? through(ru, ws).fractions : [];
        kids.push(
          facts([["поляроидов", String(ws.length)], ["прошло у них", fmt(fo[fo.length - 1], 4), "ortho"], ["прошло у нас", ru ? fmt(fu[fu.length - 1], 4) : "— (такой моды нет)"]]),
          fx(String.raw`\rho_{\text{неполяр}} = \tfrac13 I\ (\text{у них}),\qquad \tfrac12(\hat y\hat y^{\mathsf T} + \hat z\hat z^{\mathsf T})\ (\text{у нас})`, String.raw`\text{сетка: } P = I - \hat w\hat w^{\mathsf T}`, String.raw`\text{доля} = \mathrm{Tr}\bigl(P_n\cdots P_1\,\rho\,P_1\cdots P_n\bigr)`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Неполяризованный свет поровну делится между тремя модами: каждая — фотон той же энергии. Один поперечный поляроид пропускает $2/3$, два скрещённых — $1/3$: проходит продольная мода, которой поперечные проволоки не касаются. У нас скрещённые поляроиды тёмные."),
            h("p", null, "Чтобы погасить продольную моду, нужны проволоки вдоль луча (стопка пластин по ходу света). У нас такой поляроид ничего не делает. Два поперечных поляроида под углом $\\chi$: у них $(1 + \\cos ^{2}\\chi)/3$, у нас $\\tfrac12 \\cdot \\cos ^{2}\\chi$.")
          )
        );
      } else {
        const ph = st.ph * DEG;
        kids.push(
          facts([
            ["φ", fmt(st.ph, 0) + "°"],
            ["скорость света $v = \\operatorname{tg} \\varphi$", st.ph >= 89.5 ? "∞" : fmt(Math.tan(ph), 3)],
            ["поперечная: $|E|$", fmt(Math.cos(ph), 3)],
            ["поперечная: $|B|$", fmt(Math.sin(ph), 3)],
            ["поперечная: $|B|/|E|$", st.ph >= 89.5 ? "∞" : fmt(Math.tan(ph), 3) + " $= v$", "ortho"],
            ["продольная: $|E|$", "1"],
            ["продольная: $|B|$", "0"]
          ]),
          h("p", { class: "explain" }, "У поперечной моды отношение магнитного поля к электрическому равно скорости света: медленный красный свет почти чисто электрический, быстрый фиолетовый — почти чисто магнитный, а синий $(v = 1)$ — как наш свет, $|E| = |B|$. Продольная мода чисто электрическая при любой скорости."),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Средняя энергия плоской волны у Игана $\\tfrac12 \\cdot A_{0}^{2}\\cdot \\omega^{2}$ одна для всех трёх мод: они отличаются только тем, как четырёхмерный вектор $A_{0}$ ложится на пространство и время наблюдателя."),
            h("p", null, "Плотность энергии поля у них — $\\tfrac12 (|E|^{2} - |B|^{2} + \\omega^{2}_{m}(|A|^{2} - \\varphi^{2}))$: магнитное поле входит с минусом, и мгновенная плотность бывает отрицательной.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "Моды и поля — по Игану, «Riemannian Electromagnetism» и «[Extra]». Поляроид — идеальная сетка, гасящая составляющую E вдоль проволок (модель)."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "polar",
      title: "Поляризация",
      hint: "Три моды света, поляроиды",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        cancelAnimationFrame(raf);
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF12, s);
        if (!["modes", "filters", "fields"].includes(st.sub)) st.sub = "modes";
        if (!["y", "z", "L"].includes(st.mode)) st.mode = "L";
        if (!["u", "y", "z", "L"].includes(st.inp)) st.inp = "u";
        st.n = Math.max(1, Math.min(3, Math.round(st.n)));
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/gasbvp.js
  var OB = { x: 0.5, y: 0.5, r: 0.2 };
  var S2 = 0.06;
  function reflect(px, py, vx, vy) {
    if (px < 0) {
      px = -px;
      vx = -vx;
    } else if (px > 1) {
      px = 2 - px;
      vx = -vx;
    }
    if (py < 0) {
      py = -py;
      vy = -vy;
    } else if (py > 1) {
      py = 2 - py;
      vy = -vy;
    }
    const dx = px - OB.x, dy = py - OB.y, d = Math.hypot(dx, dy);
    if (d < OB.r) {
      const nx = dx / d, ny = dy / d, vn = vx * nx + vy * ny;
      if (vn < 0) {
        vx -= 2 * vn * nx;
        vy -= 2 * vn * ny;
      }
      const dd = 2 * OB.r - d;
      px = OB.x + nx * dd;
      py = OB.y + ny * dd;
    }
    return [px, py, vx, vy];
  }
  function step2(st, other, eps, dt) {
    const n = st.x.length / 2;
    for (let i = 0; i < n; i++) {
      let fx2 = 0, fy = 0;
      if (other && eps) for (let j = 0; j < other.length / 2; j++) {
        const dx = st.x[2 * i] - other[2 * j], dy = st.x[2 * i + 1] - other[2 * j + 1], r22 = dx * dx + dy * dy;
        if (r22 > 9 * S2 * S2) continue;
        const w = eps * Math.exp(-r22 / (2 * S2 * S2)) / (S2 * S2);
        fx2 += w * dx;
        fy += w * dy;
      }
      st.v[2 * i] += dt * fx2;
      st.v[2 * i + 1] += dt * fy;
      const r = reflect(st.x[2 * i] + dt * st.v[2 * i], st.x[2 * i + 1] + dt * st.v[2 * i + 1], st.v[2 * i], st.v[2 * i + 1]);
      st.x[2 * i] = r[0];
      st.x[2 * i + 1] = r[1];
      st.v[2 * i] = r[2];
      st.v[2 * i + 1] = r[3];
    }
  }
  function run(init, partner, eps, dt, nT, dir) {
    const st = { x: Float64Array.from(init.x), v: Float64Array.from(init.v) };
    if (dir < 0) for (let i = 0; i < st.v.length; i++) st.v[i] = -st.v[i];
    const out = new Array(nT + 1);
    out[dir > 0 ? 0 : nT] = Float64Array.from(st.x);
    for (let s = 1; s <= nT; s++) {
      const tIdx = dir > 0 ? s - 1 : nT - s + 1;
      step2(st, partner ? partner[tIdx] : null, eps, dt);
      out[dir > 0 ? s : nT - s] = Float64Array.from(st.x);
    }
    return out;
  }
  function corner(n, cx, cy, size, speed, R) {
    const x = new Float64Array(2 * n), v = new Float64Array(2 * n);
    for (let i = 0; i < n; i++) {
      x[2 * i] = cx + size * (R() - 0.5);
      x[2 * i + 1] = cy + size * (R() - 0.5);
      const a = 2 * Math.PI * R();
      v[2 * i] = speed * Math.cos(a);
      v[2 * i + 1] = speed * Math.sin(a);
    }
    return { x, v };
  }
  function cgEntropy(pos) {
    const c = new Float64Array(16), n = pos.length / 2;
    for (let i = 0; i < n; i++) c[Math.min(3, Math.floor(pos[2 * i] * 4)) * 4 + Math.min(3, Math.floor(pos[2 * i + 1] * 4))]++;
    let H = 0;
    for (const k of c) if (k) {
      const p = k / n;
      H -= p * Math.log(p);
    }
    return H / Math.log(16);
  }
  function solveTwoArrows({ n = 40, eps = 1e-3, T = 3, dt = 5e-3, iters = 40, relax = 1, R }) {
    const nT = Math.round(T / dt);
    const A0 = corner(n, 0.12, 0.12, 0.16, 1, R), BT = corner(n, 0.88, 0.88, 0.16, 1, R);
    let A = run(A0, null, 0, dt, nT, 1), B = run(BT, null, 0, dt, nT, -1);
    const A0p = { x: Float64Array.from(A0.x), v: A0.v };
    A0p.x[0] += 1e-9;
    const Ap = run(A0p, null, 0, dt, nT, 1);
    let grow = 0;
    for (let i = 0; i < 2 * n; i++) grow = Math.max(grow, Math.abs(Ap[nT][i] - A[nT][i]));
    const res = [];
    let converged = false;
    for (let k = 0; k < iters; k++) {
      const mix = (old, nw) => relax >= 1 ? nw : nw.map((row, t) => row.map((v, i) => old[t][i] + relax * (v - old[t][i])));
      const An = run(A0, B, eps, dt, nT, 1);
      const Am = mix(A, An);
      const Bn = run(BT, Am, eps, dt, nT, -1);
      let d = 0;
      for (let t = 0; t <= nT; t += 4) for (let i = 0; i < 2 * n; i++) d = Math.max(d, Math.abs(An[t][i] - A[t][i]), Math.abs(Bn[t][i] - B[t][i]));
      A = Am;
      B = mix(B, Bn);
      res.push(d);
      if (d < 1e-9) {
        converged = true;
        break;
      }
    }
    const HA = A.map(cgEntropy), HB = B.map(cgEntropy);
    return { A, B, res, converged, HA, HB, nT, dt, lyap: grow / 1e-9 };
  }
  function* convergenceMap({ epsList, TList, n = 24, iters = 25, relax = 1, seed = 1, rngOf }) {
    for (let j = 0; j < TList.length; j++) for (let i = 0; i < epsList.length; i++) {
      const r = solveTwoArrows({ n, eps: epsList[i], T: TList[j], iters, relax, R: rngOf(seed) });
      yield { i, j, converged: r.converged, iters: r.res.length, last: r.res[r.res.length - 1], grow: r.lyap };
    }
  }

  // src/ui/modes/arrows.js
  var DEF13 = { sub: "kac", N: 240, mu: 0.08, g: 2e-3, T: 80, cond: "AB", t: 0, seed: 1, fT: 12, fn: -3, fd: "pulses", ge: -3.5, gT: 3, gt: 0, gw: 1 };
  var FN = 256;
  var FL = 64;
  var FNT = 150;
  function createArrows(ctx2) {
    const L = instrument("arrows");
    let st = { ...DEF13 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, model = null, raf = 0, playing = false, field = null, gas = null;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const rebuild = () => {
      model = null;
      redraw();
      ctx2.onState();
    };
    const refield = () => {
      field = null;
      redraw();
      ctx2.onState();
    };
    function buildField() {
      const R = rng(st.seed * 31 + 5), eps = Math.pow(10, st.fn);
      let a0, aT;
      if (st.fd === "pulses") {
        a0 = packet(FN, FL, FL * 0.3, 1.6, 0.6);
        aT = packet(FN, FL, FL * 0.7, 1.6, 0.6, -1);
      } else {
        a0 = packet(FN, FL, FL * 0.5, 1.6, 0.6);
        aT = noise(FN, R, 0.5);
      }
      for (let i = 0; i < FN; i++) {
        a0[i] += eps * (2 * R() - 1);
        aT[i] += eps * (2 * R() - 1);
      }
      field = { o: solve2(1, a0, aT, FL, st.fT, FNT), u: solve2(-1, a0, aT, FL, st.fT, FNT) };
    }
    const getField = () => {
      if (!field) buildField();
      return field;
    };
    function build() {
      const R = rng(st.seed * 2654435761 % 2147483647 + 7);
      const rg = makeRings(st.N, st.mu, st.g, R);
      const tr2 = trajectories(rg, st.T);
      const sol = solve(tr2, st.N, st.cond, R);
      model = { rg, tr: tr2, sol, ser: series(tr2, sol.c0, st.N) };
    }
    const get = () => {
      if (!model) build();
      return model;
    };
    const subSeg = seg([["kac", "кольца Каца"], ["field", "поле с условиями в прошлом и будущем"], ["gas", "газ в хаотическом бильярде"], ["gasmap", "карта сходимости"]], st.sub, (v) => {
      st.sub = v;
      stop();
      sync();
      redraw();
      ctx2.onState();
    });
    const fdSeg = seg([["pulses", "порядок в начале и в конце"], ["noise", "порядок в начале, хаос в конце"]], st.fd, (v) => {
      st.fd = v;
      refield();
    });
    const fsl = {
      fT: slider({ label: "Длина истории T (в $1/\\omega_{m}$)", min: 2, max: 40, step: 0.01, value: st.fT, show: (v) => fmt(v, 2), onInput: (v) => {
        st.fT = v;
        refield();
      } }),
      fn: slider({ label: "Неточность данных (логарифм)", min: -8, max: 0, step: 0.1, value: st.fn, show: (u) => "10^" + fmt(u, 1), onInput: (v) => {
        st.fn = v;
        refield();
      } })
    };
    const gsl = {
      ge: slider({ label: "Связь газов $\\varepsilon$ (логарифм)", min: -6, max: -1, step: 0.1, value: st.ge, show: (u) => "10^" + fmt(u, 1), onInput: (v) => {
        st.ge = v;
        gas = null;
        redraw();
        ctx2.onState();
      } }),
      gT: slider({ label: "Длина истории T", min: 0.5, max: 6, step: 0.1, value: st.gT, show: (v) => fmt(v, 1), onInput: (v) => {
        st.gT = v;
        gas = null;
        redraw();
        ctx2.onState();
      } }),
      gw: slider({ label: "Смягчение приближений ω (1 — без смягчения)", min: 0.1, max: 1, step: 0.05, value: st.gw, show: (v) => fmt(v, 2), onInput: (v) => {
        st.gw = v;
        gas = null;
        gmap = null;
        redraw();
        ctx2.onState();
      } }),
      gt: slider({ label: "Момент (доля истории)", min: 0, max: 1, step: 0.01, value: st.gt, show: (v) => fmt(v * 100, 0) + " %", onInput: (v) => {
        st.gt = v;
        redraw();
        ctx2.onState();
      } })
    };
    const condSeg = seg([["A", "порядок только в начале (A)"], ["B", "только в конце (B)"], ["AB", "оба условия"]], st.cond, (v) => {
      st.cond = v;
      rebuild();
    });
    const sl = {
      N: slider({ label: "Шаров на кольце N", min: 60, max: 400, step: 10, value: st.N, show: (v) => String(v), onInput: (v) => {
        st.N = v;
        rebuild();
      } }),
      mu: slider({ label: "Доля меток $\\mu$ (перекрашивают шар)", min: 0.01, max: 0.5, step: 5e-3, value: st.mu, show: (v) => fmt(v, 3), onInput: (v) => {
        st.mu = v;
        rebuild();
      } }),
      g: slider({ label: "Связь колец: доля мостов g", min: 0, max: 0.1, step: 5e-4, value: st.g, show: (v) => fmt(v, 4), onInput: (v) => {
        st.g = v;
        rebuild();
      } }),
      T: slider({ label: "Длина истории T (тактов)", min: 10, max: 200, step: 1, value: st.T, show: (v) => String(v), onInput: (v) => {
        st.T = v;
        st.t = Math.min(st.t, v);
        sl.t.querySelector("input").max = String(v);
        rebuild();
      } }),
      t: slider({ label: "Момент t", min: 0, max: st.T, step: 1, value: st.t, show: (v) => String(v), onInput: (v) => {
        st.t = v;
        redraw();
        ctx2.onState();
      } })
    };
    const playBtn = h("button", { class: "btn", onclick: () => playing ? stop() : play() }, "▶ прокрутить");
    const againBtn = h("button", { class: "btn", onclick: () => {
      st.seed = st.seed * 48271 % 2147483647;
      rebuild();
    } }, "⟳ другие кольца");
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Одна стрела", { cond: "A", g: 0.01 }],
      ["Две стрелы, слабая связь", { cond: "AB", g: 1e-3 }],
      ["Две стрелы, сильная связь", { cond: "AB", g: 0.05 }],
      ["Без связи", { cond: "AB", g: 0 }]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      Object.assign(st, p);
      pushControls();
      rebuild();
    } }, t));
    L.left.append(
      h("h2", null, "Две стрелы"),
      h("p", { class: "lede" }, "Стрела времени — не геометрия, а граничное условие: порядок задан с одной стороны истории. Здесь у системы A порядок в начале, у системы B — в конце, и они обмениваются шарами. Можно ли выполнить оба условия сразу?"),
      subSeg,
      presetBox,
      condSeg,
      sl.g,
      sl.mu,
      sl.T,
      sl.N,
      sl.t,
      h("div", { class: "row" }, playBtn, againBtn),
      fdSeg,
      fsl.fT,
      fsl.fn,
      gsl.ge,
      gsl.gT,
      gsl.gw,
      gsl.gt
    );
    const kacEls = [presetBox, condSeg, sl.g, sl.mu, sl.T, sl.N, sl.t, playBtn.parentNode], fieldEls = [fdSeg, fsl.fT, fsl.fn], gasEls = [gsl.ge, gsl.gT, gsl.gt], gasAll = [gsl.gw];
    function sync() {
      subSeg.set(st.sub);
      for (const e of kacEls) e.hidden = st.sub !== "kac";
      for (const e of fieldEls) e.hidden = st.sub !== "field";
      for (const e of gasEls) e.hidden = st.sub !== "gas";
      for (const e of gasAll) e.hidden = st.sub !== "gas" && st.sub !== "gasmap";
      if (st.sub === "gasmap") {
        L.note.textContent = "Где история с двумя стрелами находится. Клетки — связь ε (по горизонтали, логарифм) и длина истории T (по вертикали): зелёные — приближения сошлись (светлее — быстрее), красные — нет. Пунктир — где ε, умноженное на раздувание малого возмущения за T, равно 1.";
        startMap();
        return;
      }
      if (st.sub === "gas") {
        L.note.textContent = "Два газа в квадрате с круглым препятствием (бильярд Синая — хаотичен). Газ A (золото) собран в левом нижнем углу в начале истории, газ B (зелёный) — в правом верхнем в конце. Газы слабо отталкивают друг друга. Историю ищут последовательными приближениями; справа — энтропия обоих газов и невязка по итерациям.";
        return;
      }
      L.note.textContent = st.sub === "kac" ? "" : "Поле ψ(t, x) на отрезке времени [0, T] (по вертикали, время вверх) и по кругу x (по горизонтали): данные заданы внизу (в начале) и вверху (в конце). Слева — ортогональный мир, справа — наш. Внизу — во сколько раз решение усиливает неточность данных в каждой гармонике.";
    }
    function pushControls() {
      subSeg.set(st.sub);
      fdSeg.set(st.fd);
      for (const k of Object.keys(fsl)) fsl[k].set(st[k]);
      for (const k of Object.keys(gsl)) gsl[k].set(st[k]);
      condSeg.set(st.cond);
      sl.t.querySelector("input").max = String(st.T);
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function play() {
      playing = true;
      playBtn.textContent = "❚❚ стоп";
      if (st.t >= st.T) st.t = 0;
      let last = 0;
      const step3 = (ts) => {
        if (!playing) return;
        if (ts - last > 60) {
          last = ts;
          st.t++;
          sl.t.set(st.t);
          draw();
          if (st.t >= st.T) {
            stop();
            passport();
            ctx2.onState();
            return;
          }
        }
        raf = requestAnimationFrame(step3);
      };
      raf = requestAnimationFrame(step3);
    }
    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ прокрутить";
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "field") {
        drawField(g2, T, W, H);
        return;
      }
      if (st.sub === "gas") {
        drawGas(g2, T, W, H);
        return;
      }
      if (st.sub === "gasmap") {
        drawMap(g2, T, W, H);
        return;
      }
      const M2 = get(), N = st.N, t = Math.min(st.t, st.T);
      const cx = W * 0.27, cy = H * 0.5, Ro = Math.min(W * 0.24, H * 0.42), Ri = Ro * 0.72;
      const at = (r, s) => {
        const a = -Math.PI / 2 + 2 * Math.PI * s / N;
        const rr = r ? Ri : Ro;
        return [cx + rr * Math.cos(a), cy + rr * Math.sin(a)];
      };
      for (let s = 0; s < N; s++) {
        const mid = s + 0.5;
        if (M2.rg.br[s]) {
          const p0 = at(0, mid), p1 = at(1, mid);
          g2.strokeStyle = T.accent;
          g2.lineWidth = 1.5;
          g2.beginPath();
          g2.moveTo(p0[0], p0[1]);
          g2.lineTo(p1[0], p1[1]);
          g2.stroke();
        }
        for (const r of [0, 1]) if ((r ? M2.rg.mB : M2.rg.mA)[s]) {
          const p = at(r, mid), q = p;
          const ang = -Math.PI / 2 + 2 * Math.PI * mid / N;
          g2.strokeStyle = T.dim;
          g2.lineWidth = 1;
          g2.beginPath();
          g2.moveTo(p[0] - 4 * Math.cos(ang), p[1] - 4 * Math.sin(ang));
          g2.lineTo(q[0] + 4 * Math.cos(ang), q[1] + 4 * Math.sin(ang));
          g2.stroke();
        }
      }
      const rad = Math.max(1.5, Math.min(4, Math.PI * Ri / N * 0.8));
      const ring = M2.tr.ring[t], site = M2.tr.site[t], par = M2.tr.par[t];
      for (let b = 0; b < 2 * N; b++) {
        const white = (M2.sol.c0[b] ^ par[b]) === 0;
        const p = at(ring[b], site[b]);
        g2.fillStyle = white ? T.ink : T.bg;
        g2.strokeStyle = T.line;
        g2.lineWidth = 0.8;
        g2.beginPath();
        g2.arc(p[0], p[1], rad, 0, 2 * Math.PI);
        g2.fill();
        g2.stroke();
      }
      label(g2, T, "A — внешнее кольцо", 14, 22, T.ortho);
      label(g2, T, "B — внутреннее", 14, 40, T.ok);
      label(g2, T, "t = " + t + " из " + st.T, cx - 30, cy + 4);
      const box = { x: W * 0.56, y: 40, w: W * 0.41, h: H - 110 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [0, st.T],
        [0, 1],
        "такт t",
        "энтропия на шар H (бит); 0 — порядок, 1 — хаос",
        [[0, "0"], [st.T, String(st.T)]],
        [[0, "0"], [0.5, "0,5"], [1, "1"]]
      );
      curve(g2, M2.ser.map((q) => [X(q.t), Y(q.HA)]), T.ortho, 2.2);
      curve(g2, M2.ser.map((q) => [X(q.t), Y(q.HB)]), T.ok, 2.2);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(X(t), box.y);
      g2.lineTo(X(t), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "A", X(1) + 4, Y(M2.ser[0].HA) + (M2.ser[0].HA < 0.5 ? -6 : 16), T.ortho);
      label(g2, T, "B", X(st.T) - 14, Y(M2.ser[st.T].HB) + (M2.ser[st.T].HB < 0.5 ? -6 : 16), T.ok);
    }
    function rgbOf(css) {
      const m = /#([0-9a-f]{6})/i.exec(css);
      if (m) {
        const n = parseInt(m[1], 16);
        return [n >> 16, n >> 8 & 255, n & 255];
      }
      const r = /rgba?\(([^)]+)\)/.exec(css);
      if (r) return r[1].split(",").slice(0, 3).map(Number);
      return [200, 200, 200];
    }
    function heat(g2, T, rows, x, y, w, hgt, scale) {
      const nt = rows.length, n = rows[0].length, c = document.createElement("canvas");
      c.width = n;
      c.height = nt;
      const cg = c.getContext("2d"), img = cg.createImageData(n, nt), bg = rgbOf(T.bg), pos = rgbOf(T.ortho), neg = rgbOf(T.ours);
      for (let it = 0; it < nt; it++) {
        const row = rows[it], yy = nt - 1 - it;
        for (let i = 0; i < n; i++) {
          const v = Math.max(-1, Math.min(1, row[i] / scale)), a = Math.abs(v), col = v >= 0 ? pos : neg, o = 4 * (yy * n + i);
          img.data[o] = bg[0] + (col[0] - bg[0]) * a;
          img.data[o + 1] = bg[1] + (col[1] - bg[1]) * a;
          img.data[o + 2] = bg[2] + (col[2] - bg[2]) * a;
          img.data[o + 3] = 255;
        }
      }
      cg.putImageData(img, 0, 0);
      g2.drawImage(c, x, y, w, hgt);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(x, y, w, hgt);
    }
    function drawField(g2, T, W, H) {
      const F = getField();
      const pw = (W - 120) / 2, ph = (H - 70) * 0.6;
      const scale = 1;
      heat(g2, T, F.o.rows, 50, 34, pw, ph, scale);
      heat(g2, T, F.u.rows, 90 + pw, 34, pw, ph, scale);
      label(g2, T, "ортогональный мир: ∂²ₜψ + ∂²ₓψ + ω²ₘψ = 0", 50, 24, T.ortho);
      label(g2, T, "наш мир: ∂²ₜψ − ∂²ₓψ + ω²ₘψ = 0", 90 + pw, 24, T.ours);
      for (const x0 of [50, 90 + pw]) {
        label(g2, T, "t = 0 (данные)", x0, 34 + ph + 16);
        label(g2, T, "t = T (данные)", x0 + pw - 88, 30);
      }
      const box = { x: 70, y: 34 + ph + 50, w: W - 100, h: H - (34 + ph + 50) - 40 };
      const ks = [], ao = [], au = [];
      for (let j = 0; j <= FN / 2; j++) {
        const k = 2 * Math.PI * j / FL;
        ks.push(k);
        ao.push(F.o.laws[j].amp);
        au.push(F.u.laws[j].amp);
      }
      const kmax = ks[ks.length - 1];
      const { X, Y } = frame(g2, T, box, [0, kmax], [0.5, 1e6], "волновое число k (в ω_m)", "усиление неточности 1/|sin νT| (log)", [[0, "0"], [1, "ω_m"], [5, "5"], [10, "10"]], [[1, "1"], [1e3, "10³"], [1e6, "10⁶"]], { y: true });
      const bar = (arr, col, dx) => {
        g2.fillStyle = col;
        arr.forEach((a, j) => {
          const yv = Math.min(1e6, Math.max(0.5, a));
          g2.fillRect(X(ks[j]) + dx, Y(yv), 2, Y(0.5) - Y(yv));
        });
      };
      bar(au, T.ours, 1);
      bar(ao, T.ortho, -2);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(X(1), box.y);
      g2.lineTo(X(1), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
    }
    function passport() {
      if (st.sub === "field") {
        passportField();
        return;
      }
      if (st.sub === "gas") {
        passportGas();
        return;
      }
      if (st.sub === "gasmap") {
        passportMap();
        return;
      }
      const M2 = get(), s0 = M2.ser[0], sT = M2.ser[st.T], N = st.N;
      const kids = [
        h("h2", null, "Паспорт"),
        facts([
          ["условия", { A: "A упорядочено при $t = 0$", B: "B упорядочено при $t = T$", AB: "A при $t = 0$ и B при $t = T$" }[st.cond]],
          ["A: белых при $t = 0$", fmt(s0.A * 100, 1) + " %", "ortho"],
          ["A: белых при $t = T$", fmt(sT.A * 100, 1) + " %"],
          ["B: белых при $t = 0$", fmt(s0.B * 100, 1) + " %"],
          ["B: белых при $t = T$", fmt(sT.B * 100, 1) + " %", "ok"],
          ["мостов между кольцами", String(M2.rg.br.reduce((x, y) => x + y, 0))],
          st.cond === "AB" ? ["шаров под двумя условиями", String(M2.sol.both)] : null,
          st.cond === "AB" ? ["из них в конфликте", String(M2.sol.conflicts) + " (ожидается ≈ " + fmt(expectedConflicts(st.g, st.T) * N, 0) + ")", M2.sol.conflicts ? "warn" : "ok"] : null,
          ["время забывания $1/(2\\mu)$", fmt(1 / (2 * st.mu), 1) + " тактов"]
        ]),
        fx(String.raw`\text{без мостов: } w(t) = \tfrac12\bigl(1 + (1-2\mu)^t\bigr)`, String.raw`\text{конфликт: шар начал в A, кончил в B, перекрасившись нечётное число раз}`),
        h(
          "div",
          { class: "explain" },
          h("p", null, "Динамика колец обратима: по состоянию в любой момент восстанавливается вся история в обе стороны. Стрелу задаёт только условие — с какой стороны истории назначен порядок. У A энтропия растёт от начала, у B — убывает к концу: для обитателя B его время течёт справа налево."),
          h("p", null, "Траектории шаров от цветов не зависят, поэтому цвет каждого шара — один бит, а условия — уравнения на этот бит. Шар, перешедший из A в B, несёт оба условия; если по дороге он перекрасился нечётное число раз, их не выполнить вместе. Без связи конфликтов нет: две стрелы живут рядом, не мешая. При слабой связи конфликтов мало — стрелы сосуществуют. При сильной обе стрелы стираются: порядок A в начале и порядок B в конце не могут быть выполнены одной историей."),
          h("p", null, "Шульман показал, что при слабой связи стрелы уживаются; Це возражал, что для сильно перемешанного вещества — нет. Модель показывает обе области. Для мира Игана: обращённые звёзды и их свет — слабая связь, и она возможна; тесное смешение вещества двух стрел — сильная, и такой истории может просто не найтись.")
        ),
        h("p", { class: "model" }, "Модель: кольца Каца с двувременными граничными условиями. Постановка — Л. Шульман, «Opposite thermodynamic arrows of time» (1999; у него — связанные «отображения кота»). Выбор истории равновероятен среди всех, удовлетворяющих условиям; конфликтный бит выполняет одно условие из двух наугад.")
      ];
      L.right.replaceChildren(...kids);
    }
    function getGas() {
      if (!gas) gas = solveTwoArrows({ eps: Math.pow(10, st.ge), T: st.gT, relax: st.gw, R: rng(st.seed * 97 + 3) });
      return gas;
    }
    const EPS2 = [-6, -5, -4, -3.5, -3, -2.5, -2, -1].map((u) => Math.pow(10, u)), TS = [0.5, 1, 1.5, 2, 3, 4, 5, 6];
    let gmap = null;
    let mapWorkers = null, mapJob = 0;
    function mapPool() {
      if (mapWorkers !== null) return mapWorkers;
      mapWorkers = [];
      try {
        const src = true ? "(()=>{var x={x:.5,y:.5,r:.2},m=.06;function _(t,o,e,s){t<0?(t=-t,e=-e):t>1&&(t=2-t,e=-e),o<0?(o=-o,s=-s):o>1&&(o=2-o,s=-s);let i=t-x.x,n=o-x.y,a=Math.hypot(i,n);if(a<x.r){let c=i/a,r=n/a,f=e*c+s*r;f<0&&(e-=2*f*c,s-=2*f*r);let h=2*x.r-a;t=x.x+c*h,o=x.y+r*h}return[t,o,e,s]}function $(t,o,e,s){let i=t.x.length/2;for(let n=0;n<i;n++){let a=0,c=0;if(o&&e)for(let f=0;f<o.length/2;f++){let h=t.x[2*n]-o[2*f],u=t.x[2*n+1]-o[2*f+1],d=h*h+u*u;if(d>9*m*m)continue;let y=e*Math.exp(-d/(2*m*m))/(m*m);a+=y*h,c+=y*u}t.v[2*n]+=s*a,t.v[2*n+1]+=s*c;let r=_(t.x[2*n]+s*t.v[2*n],t.x[2*n+1]+s*t.v[2*n+1],t.v[2*n],t.v[2*n+1]);t.x[2*n]=r[0],t.x[2*n+1]=r[1],t.v[2*n]=r[2],t.v[2*n+1]=r[3]}}function v(t,o,e,s,i,n){let a={x:Float64Array.from(t.x),v:Float64Array.from(t.v)};if(n<0)for(let r=0;r<a.v.length;r++)a.v[r]=-a.v[r];let c=new Array(i+1);c[n>0?0:i]=Float64Array.from(a.x);for(let r=1;r<=i;r++){let f=n>0?r-1:i-r+1;$(a,o?o[f]:null,e,s),c[n>0?r:i-r]=Float64Array.from(a.x)}return c}function O(t,o,e,s,i,n){let a=new Float64Array(2*t),c=new Float64Array(2*t);for(let r=0;r<t;r++){a[2*r]=o+s*(n()-.5),a[2*r+1]=e+s*(n()-.5);let f=2*Math.PI*n();c[2*r]=i*Math.cos(f),c[2*r+1]=i*Math.sin(f)}return{x:a,v:c}}function E(t){let o=new Float64Array(16),e=t.length/2;for(let i=0;i<e;i++)o[Math.min(3,Math.floor(t[2*i]*4))*4+Math.min(3,Math.floor(t[2*i+1]*4))]++;let s=0;for(let i of o)if(i){let n=i/e;s-=n*Math.log(n)}return s/Math.log(16)}function j({n:t=40,eps:o=.001,T:e=3,dt:s=.005,iters:i=40,relax:n=1,R:a}){let c=Math.round(e/s),r=O(t,.12,.12,.16,1,a),f=O(t,.88,.88,.16,1,a),h=v(r,null,0,s,c,1),u=v(f,null,0,s,c,-1),d={x:Float64Array.from(r.x),v:r.v};d.x[0]+=1e-9;let y=v(d,null,0,s,c,1),b=0;for(let p=0;p<2*t;p++)b=Math.max(b,Math.abs(y[c][p]-h[c][p]));let P=[],I=!1;for(let p=0;p<i;p++){let A=(l,M)=>n>=1?M:M.map((z,F)=>z.map((D,S)=>l[F][S]+n*(D-l[F][S]))),k=v(r,u,o,s,c,1),w=A(h,k),q=v(f,w,o,s,c,-1),g=0;for(let l=0;l<=c;l+=4)for(let M=0;M<2*t;M++)g=Math.max(g,Math.abs(k[l][M]-h[l][M]),Math.abs(q[l][M]-u[l][M]));if(h=w,u=A(u,q),P.push(g),g<1e-9){I=!0;break}}let T=h.map(E),L=u.map(E);return{A:h,B:u,res:P,converged:I,HA:T,HB:L,nT:c,dt:s,lyap:b/1e-9}}var N=Math.PI/2;var U=Math.PI/180,X=Math.PI/4,G=10*U;function B(t){let o=t>>>0;return()=>{o|=0,o=o+1831565813|0;let e=Math.imul(o^o>>>15,1|o);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}self.onmessage=t=>{let{job:o,i:e,j:s,eps:i,T:n,relax:a,seed:c,n:r,iters:f}=t.data,h=j({n:r,eps:i,T:n,iters:f,relax:a,R:B(c*97+3)});self.postMessage({job:o,i:e,j:s,converged:h.converged,iters:h.res.length,last:h.res[h.res.length-1],grow:h.lyap})};})();\n" : "";
        if (!src || typeof Worker === "undefined") return mapWorkers;
        const url = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
        const k = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1));
        for (let q = 0; q < k; q++) mapWorkers.push(new Worker(url));
      } catch (e) {
        mapWorkers = [];
      }
      return mapWorkers;
    }
    function startMapWorkers(pool) {
      const job = ++mapJob, todo = [];
      for (let j = TS.length - 1; j >= 0; j--) for (let i = 0; i < EPS2.length; i++) todo.push({ i, j });
      const my = { cells: [], done: false, threads: pool.length, pump: () => {
      } };
      let failed = false;
      const feed = (w) => {
        const c = todo.shift();
        if (c) w.postMessage({ job, i: c.i, j: c.j, eps: EPS2[c.i], T: TS[c.j], relax: st.gw, seed: 1, n: 24, iters: 25 });
      };
      for (const w of pool) {
        w.onmessage = (e) => {
          if (e.data.job !== job || gmap !== my) return;
          my.cells.push(e.data);
          feed(w);
          if (my.cells.length === EPS2.length * TS.length) my.done = true;
          if (!L.el.hidden && st.sub === "gasmap") {
            draw();
            passport();
          }
        };
        w.onerror = () => {
          if (failed || gmap !== my) return;
          failed = true;
          for (const x of pool) x.terminate();
          mapWorkers = [];
          gmap = null;
          startMap();
        };
        feed(w);
      }
      gmap = my;
    }
    function startMap() {
      if (gmap) {
        if (!gmap.done) requestAnimationFrame(gmap.pump);
        return;
      }
      const pool = mapPool();
      if (pool.length) {
        startMapWorkers(pool);
        return;
      }
      const my = { cells: [], gen: convergenceMap({ epsList: EPS2, TList: TS, relax: st.gw, rngOf: (sd) => rng(sd * 97 + 3) }), done: false, threads: 0 };
      my.pump = () => {
        if (gmap !== my || L.el.hidden || st.sub !== "gasmap") return;
        const t0 = performance.now();
        while (performance.now() - t0 < 60) {
          const r = my.gen.next();
          if (r.done) {
            my.done = true;
            break;
          }
          my.cells.push(r.value);
        }
        draw();
        passport();
        if (!my.done) requestAnimationFrame(my.pump);
      };
      gmap = my;
      requestAnimationFrame(my.pump);
    }
    function drawMap(g2, T, W, H) {
      startMap();
      const box = { x: 80, y: 40, w: W - 130, h: H - 110 };
      const { X, Y } = frame(
        g2,
        T,
        box,
        [-0.5, EPS2.length - 0.5],
        [-0.5, TS.length - 0.5],
        "связь ε",
        "длина истории T",
        EPS2.map((e, i) => [i, "10^" + fmt(Math.log10(e), 1)]),
        TS.map((t, j) => [j, fmt(t, 1)])
      );
      const cw = box.w / EPS2.length, ch = box.h / TS.length;
      for (const c of gmap ? gmap.cells : []) {
        const x = X(c.i) - cw / 2, y = Y(c.j) - ch / 2;
        g2.fillStyle = c.converged ? T.ok : T.warn;
        g2.globalAlpha = c.converged ? 0.9 - 0.6 * c.iters / 25 : 0.6;
        g2.fillRect(x + 1, y + 1, cw - 2, ch - 2);
        g2.globalAlpha = 1;
        label(g2, T, c.converged ? String(c.iters) : "—", x + cw / 2 - 6, y + ch / 2 + 4, T.ink);
      }
      if (gmap) {
        const pts = [];
        TS.forEach((t, j) => {
          const row = gmap.cells.filter((c) => c.j === j);
          if (!row.length) return;
          const gr = Math.exp(row.reduce((s2, c) => s2 + Math.log(Math.max(1, c.grow)), 0) / row.length);
          const u = -Math.log10(gr);
          const xi = interpIdx(u);
          if (xi !== null) pts.push([X(xi), Y(j)]);
        });
        curve(g2, pts, T.accent, 2, [6, 4]);
      }
    }
    function interpIdx(u) {
      const L2 = EPS2.map((e) => Math.log10(e));
      if (u <= L2[0]) return -0.5;
      if (u >= L2[L2.length - 1]) return L2.length - 0.5;
      for (let i = 0; i < L2.length - 1; i++) if (u >= L2[i] && u <= L2[i + 1]) return i + (u - L2[i]) / (L2[i + 1] - L2[i]);
      return null;
    }
    function passportMap() {
      const cells = gmap ? gmap.cells : [], conv = cells.filter((c) => c.converged).length;
      L.right.replaceChildren(
        h("h2", null, "Паспорт"),
        facts([["посчитано клеток", cells.length + " из " + EPS2.length * TS.length], ["история найдена", conv + " из " + cells.length, "ok"], ["смягчение $\\omega$", fmt(st.gw, 2)], ["счёт", gmap && gmap.threads ? "параллельно, рабочих потоков: " + gmap.threads : "на странице, порциями"]]),
        h(
          "div",
          { class: "explain" },
          h("p", null, "Каждая клетка — отдельный поиск истории с двумя стрелами ($24 + 24$ частицы, до 25 приближений). Чем длиннее история, тем слабее должна быть связь: хаос раздувает влияние партнёра со временем. Пунктир — линия, где связь, умноженная на раздувание малого возмущения за T, равна 1. Настоящая граница лежит намного левее: поиск ломается, когда это произведение порядка $10^{-2}$–$10^{-3}$, — чувствительность сильнее, чем по одному лишь раздуванию."),
          h("p", null, "Смягчение $(\\omega < 1)$ сдвигает границу, но не убирает её. Отражения от препятствия делают зависимость траекторий от партнёра разрывной: малое изменение решает, по какую сторону препятствия пройдёт частица. Там последовательные приближения ходят по кругу — и это то, что можно сказать честно: доказать отсутствие истории этим путём нельзя, но видно, где она перестаёт быть устойчивой к малейшим изменениям условий.")
        )
      );
    }
    function drawGas(g2, T, W, H) {
      const Gs = getGas(), t = Math.round(st.gt * Gs.nT);
      const side = Math.min(W * 0.45, H - 80), bx = 40, by = 40;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1.2;
      g2.strokeRect(bx, by, side, side);
      g2.strokeStyle = T.line;
      g2.beginPath();
      g2.arc(bx + 0.5 * side, by + 0.5 * side, 0.2 * side, 0, 2 * Math.PI);
      g2.stroke();
      for (const [P2, col] of [[Gs.A[t], T.ortho], [Gs.B[t], T.ok]]) {
        g2.fillStyle = col;
        for (let i = 0; i < P2.length / 2; i++) {
          g2.beginPath();
          g2.arc(bx + P2[2 * i] * side, by + (1 - P2[2 * i + 1]) * side, 3.2, 0, 2 * Math.PI);
          g2.fill();
        }
      }
      label(g2, T, "t = " + fmt(t * Gs.dt, 2) + " из " + fmt(st.gT, 1), bx, by - 10);
      const rx = bx + side + 70, rw = W - rx - 30;
      const top = { x: rx, y: 40, w: rw, h: (H - 140) / 2 };
      const fr = frame(g2, T, top, [0, Gs.nT], [0, 1], "t", "грубая энтропия (клетки 4 × 4)", [[0, "0"], [Gs.nT, "T"]], [[0, "0"], [1, "1"]]);
      curve(g2, Gs.HA.map((v, i) => [fr.X(i), fr.Y(v)]), T.ortho, 2.2);
      curve(g2, Gs.HB.map((v, i) => [fr.X(i), fr.Y(v)]), T.ok, 2.2);
      g2.strokeStyle = T.accent;
      g2.setLineDash([3, 4]);
      g2.beginPath();
      g2.moveTo(fr.X(t), top.y);
      g2.lineTo(fr.X(t), top.y + top.h);
      g2.stroke();
      g2.setLineDash([]);
      const bot = { x: rx, y: top.y + top.h + 60, w: rw, h: (H - 140) / 2 };
      const n = Gs.res.length;
      const fb = frame(g2, T, bot, [1, Math.max(2, n)], [1e-12, 10], "итерация", "невязка между приближениями (log)", [[1, "1"], [n, String(n)]], [[1e-12, "10⁻¹²"], [1e-6, "10⁻⁶"], [1, "1"]], { y: true });
      curve(g2, Gs.res.map((v, i) => [fb.X(i + 1), fb.Y(Math.max(1e-12, Math.min(10, v)))]), Gs.converged ? T.ok : T.warn, 2.2);
    }
    function passportGas() {
      const Gs = getGas(), eps = Math.pow(10, st.ge);
      L.right.replaceChildren(
        h("h2", null, "Паспорт"),
        facts([
          ["связь $\\varepsilon$", "10^" + fmt(st.ge, 1)],
          ["длина истории T", fmt(st.gT, 1)],
          ["история найдена", Gs.converged ? "да, за " + Gs.res.length + " приближений" : "нет: за " + Gs.res.length + " приближений невязка " + fmt(Gs.res[Gs.res.length - 1], 3), Gs.converged ? "ok" : "warn"],
          ["A: энтропия в начале / в конце", fmt(Gs.HA[0], 2) + " / " + fmt(Gs.HA[Gs.nT], 2), "ortho"],
          ["B: в начале / в конце", fmt(Gs.HB[0], 2) + " / " + fmt(Gs.HB[Gs.nT], 2), "ok"],
          ["раздувание возмущения за T (без связи)", "×" + fmt(Gs.lyap, 3)],
          ["$\\varepsilon \\times$ раздувание", fmt(eps * Gs.lyap, 3)]
        ]),
        fx(String.raw`A^{(n+1)} = \text{вперёд}\bigl(A(0);\ \text{поле } B^{(n)}\bigr)`, String.raw`B^{(n+1)} = \text{назад}\bigl(B(T);\ \text{поле } A^{(n+1)}\bigr)`, String.raw`\text{невязка} = \max\bigl(|A^{(n+1)} - A^{(n)}|,\ |B^{(n+1)} - B^{(n)}|\bigr)`),
        h(
          "div",
          { class: "explain" },
          h("p", null, "Медленная механика ортогонального мира ньютонова, поэтому это честный газ, а не модель Каца: частицы летят, отражаются от стенок и препятствия, газы отталкивают друг друга. Стрелу каждого газа задаёт только условие: A упорядочен в начале, B — в конце, и энтропия A растёт слева направо, B — справа налево."),
          h("p", null, "Историю, удовлетворяющую обоим условиям, ищут последовательными приближениями. При слабой связи и короткой истории невязка падает до нуля: согласованная история есть. Бильярд хаотичен, и влияние партнёра раздувается со временем; когда «$\\varepsilon \\times$ раздувание» перестаёт быть малым, а отражения начинают переключаться, поиск не сходится — согласованной истории с двумя стрелами либо нет, либо её не найти этим путём."),
          h("p", null, "Это ответ на возражение Це в настоящей механике: для слабо связанных систем Шульман прав, для сильно перемешанных и долго живущих — прав Це. Отсутствие сходимости — не доказательство, что истории нет, а признак того, что она, если есть, неустойчива к малейшему изменению условий.")
        ),
        h("p", { class: "model" }, "40 + 40 частиц, шаг 0,005, отталкивание $\\varepsilon\\cdot e^{-r^{2}/2s^{2}}, s = 0{,}06$; не более 40 приближений, сходимость — невязка $< 10^{-9}$. Энтропия — по заселённости клеток $4 \\times  4$.")
      );
    }
    function passportField() {
      const F = getField(), eps = Math.pow(10, st.fn);
      let res = null;
      for (let j = 0; j <= FN / 2; j++) {
        const l = F.o.laws[j];
        if (l.kind === "osc" && (!res || l.amp > res.amp)) res = { j, ...l };
      }
      let maxU = 0, maxO = 0;
      for (const r of F.u.rows) for (const v of r) maxU = Math.max(maxU, Math.abs(v));
      for (const r of F.o.rows) for (const v of r) maxO = Math.max(maxO, Math.abs(v));
      const nOsc = F.o.laws.filter((l) => l.kind === "osc").length;
      const nextRes = res ? Math.PI * Math.max(1, Math.round(res.nu * st.fT / Math.PI)) / res.nu : null;
      L.right.replaceChildren(
        h("h2", null, "Паспорт"),
        facts([
          ["T", fmt(st.fT, 3)],
          ["неточность данных", "10^" + fmt(st.fn, 1)],
          ["у них: колеблющихся гармоник", String(nOsc) + " из " + FN, "ortho"],
          ["у них: наибольшее усиление", fmt(F.o.ampMax, 3), F.o.ampMax > 100 ? "warn" : "ortho"],
          ["у нас: наибольшее усиление", fmt(F.u.ampMax, 3), F.u.ampMax > 100 ? "warn" : null],
          ["$|\\psi| \\max$ у них / у нас", fmt(maxO, 3) + " / " + fmt(maxU, 3)],
          ["у них при $256 / 4096 / 65536$ гармониках", [256, 4096, 65536].map((n) => fmt(maxAmp(1, n, FL, st.fT), 3)).join(" / "), "ortho"],
          ["у нас при $256 / 4096 / 65536$ гармониках", [256, 4096, 65536].map((n) => fmt(maxAmp(-1, n, FL, st.fT), 3)).join(" / ")],
          res ? ["ближайший резонанс у них", "k = " + fmt(2 * Math.PI * res.j / FL, 3) + ": T = " + fmt(nextRes, 3)] : null
        ]),
        fx(String.raw`\psi_k(t) = \psi_k(0)\,f(T-t) + \psi_k(T)\,f(t)`, String.raw`\text{у них: } k<\omega_m:\ f(s) = \frac{\sin\nu s}{\sin\nu T},\ \ \nu = \sqrt{\omega_m^2 - k^2}`, String.raw`\phantom{\text{у них: }} k>\omega_m:\ f(s) = \frac{\operatorname{sh}\kappa s}{\operatorname{sh}\kappa T} \le 1`, String.raw`\text{у нас: все } k:\ f(s) = \frac{\sin\nu s}{\sin\nu T},\ \ \nu = \sqrt{k^2 + \omega_m^2}`),
        h(
          "div",
          { class: "explain" },
          h("p", null, "Волновое уравнение ортогонального мира эллиптическое. Задать поле и его скорость в начале и считать вперёд нельзя: короткие гармоники растут как $e^{\\kappa t}$ (см. «Волну»). Зато естественна задача с данными на всей границе области — в том числе в будущем. Короткие гармоники тогда затухают от обоих концов внутрь: середина истории «забывает» и начало, и конец."),
          h("p", null, "Колеблющихся гармоник — только $k < \\omega_{m}$, их конечное число. Условия в двух моментах противоречат друг другу лишь в резонансе $\\sin(\\nu T) = 0$ — и то для одной гармоники. Подведите T к резонансу: усиление растёт, и порядок в начале и в конце перестаёт помещаться в одну историю. Это поле — сплошная версия конфликта из колец Каца."),
          h("p", null, "У нас уравнение гиперболическое, и у каждой из бесконечного числа гармоник свой делитель $\\sin(\\nu T)$; при большом k найдутся сколь угодно малые. Поэтому у нас условия «в прошлом и в будущем» вообще некорректны: малейшая неточность данных раздувается. Ортогональный мир, наоборот, для таких условий создан: две стрелы времени здесь — не экзотика, а то, чего требует уравнение.")
        ),
        h("p", { class: "model" }, "Одно измерение пространства, круг длиной " + FL + "$/\\omega_{m}$, " + FN + " гармоник. Решение точное по гармоникам; «неточность» — равномерный шум в данных обоих концов. Цвет: золото — $\\psi > 0$, серебро — $\\psi < 0$, насыщение при $|\\psi| \\ge  1$.")
      );
    }
    return {
      id: "arrows",
      title: "Две стрелы",
      hint: "Вещество с противоположными стрелами времени",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF13, s);
        if (!["kac", "field", "gas", "gasmap"].includes(st.sub)) st.sub = "kac";
        gas = null;
        gmap = null;
        if (!["pulses", "noise"].includes(st.fd)) st.fd = "pulses";
        field = null;
        if (!["A", "B", "AB"].includes(st.cond)) st.cond = "AB";
        st.N = Math.round(Math.max(60, Math.min(400, st.N)));
        st.T = Math.round(Math.max(10, Math.min(200, st.T)));
        st.t = Math.max(0, Math.min(st.T, Math.round(st.t)));
        model = null;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/particles.js
  function vertex(m, M2, orient) {
    if (M2 > 2 * m) return null;
    const half = Math.asin(M2 / (2 * m));
    const pin = [m * Math.cos(orient - half), m * Math.sin(orient - half)];
    const pout = [m * Math.cos(orient + half), m * Math.sin(orient + half)];
    const k = [pout[0] - pin[0], pout[1] - pin[1]];
    return { pin, pout, k, opening: 2 * half };
  }
  var inFrame = (v, a) => [v[0] * Math.cos(a) + v[1] * Math.sin(a), -v[0] * Math.sin(a) + v[1] * Math.cos(a)];
  function story(vx, a) {
    const tin = inFrame(vx.pin, a)[0], tout = inFrame(vx.pout, a)[0], tk = inFrame(vx.k, a)[0];
    const before = [], after = [];
    (tin >= 0 ? before : after).push(tin >= 0 ? "частица" : "античастица");
    (tout >= 0 ? after : before).push(tout >= 0 ? "частица" : "античастица");
    (tk >= 0 ? before : after).push("фотон");
    let name;
    const nb = before.length, hasAnti = before.includes("античастица") || after.includes("античастица");
    if (before.length === 1 && before[0] === "фотон") name = "рождение пары";
    else if (after.length === 1 && after[0] === "фотон") name = "аннигиляция";
    else if (before.includes("фотон")) name = hasAnti ? "античастица поглощает фотон" : "частица поглощает фотон";
    else name = hasAnti ? "античастица испускает фотон" : "частица испускает фотон";
    return { before, after, name, t: { pin: tin, pout: tout, k: tk }, n: nb };
  }
  function isoclinic(alpha, beta) {
    return { thL: (alpha + beta) / 2, thR: (beta - alpha) / 2 };
  }
  function traceSum(m, M2) {
    return 4 * (2 * m * m + M2 * M2);
  }
  function pairRate(sigma, m, M2, alpha = 1) {
    const r = 4 * m * m / (M2 * M2), f2 = (1 + 2 * m * m / (M2 * M2)) * alpha * M2 / 3;
    if (sigma > 0) return r >= 1 ? f2 * Math.sqrt(r - 1) : 0;
    return r <= 1 ? f2 * Math.sqrt(1 - r) : 0;
  }
  function phaseSpace(sigma, m, M2) {
    const E = (q2) => sigma > 0 ? Math.sqrt(Math.max(0, m * m - q2 * q2)) : Math.sqrt(m * m + q2 * q2);
    let lo = 0, hi = sigma > 0 ? m : 10 * (M2 + m), f2 = (q2) => 2 * E(q2) - M2;
    if (f2(lo) * f2(hi) > 0) return 0;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (f2(lo) * f2(mid) <= 0) hi = mid;
      else lo = mid;
    }
    const q = (lo + hi) / 2, h2 = 1e-7 * Math.max(1, q), dfdq = Math.abs(f2(q + h2) - f2(q - h2)) / (2 * h2);
    return 1 / (4 * Math.PI * Math.PI) * 4 * Math.PI * q * q / (4 * E(q) * E(q)) / dfdq;
  }

  // src/ui/modes/particles.js
  var DEF14 = { sub: "vertex", m: 0.8, or: 20, a: 0, al: 0, be: 0 };
  var D2R = Math.PI / 180;
  function createParticles(ctx2) {
    const L = instrument("particles");
    let st = { ...DEF14 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, raf = 0, playing = false;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["vertex", "одна вершина — разные рассказы"], ["rates", "распад фотона в пару"], ["spin", "спин и SO(4)"]], st.sub, (v) => {
      stop();
      st.sub = v;
      sync();
      changed();
    });
    const S3 = (key, label2, min, max, step3, show) => slider({ label: label2, min, max, step: step3, value: st[key], show, onInput: (v) => {
      st[key] = v;
      changed();
    } });
    const deg2 = (v) => fmt(v, 0) + "°";
    const sl = {
      m: S3("m", "Масса заряженной частицы m (масса фотона M = 1)", 0.5, 3, 0.01, (v) => fmt(v, 2)),
      or: S3("or", "Наклон вершины", -180, 180, 1, deg2),
      a: S3("a", "Ось времени наблюдателя", 0, 360, 1, deg2),
      al: S3("al", "Поворот в плоскости (t, x): смена скорости", -720, 720, 1, deg2),
      be: S3("be", "Поворот в плоскости (y, z): обычный поворот", -720, 720, 1, deg2)
    };
    const playBtn = h("button", { class: "btn", onclick: () => playing ? stop() : play() }, "▶ повернуть");
    L.left.append(
      h("h2", null, "Частицы"),
      h("p", { class: "lede" }, "У Игана энергия кванта всегда положительна, а частица это или античастица — решает знак временной составляющей его четырёхвектора относительно оси времени наблюдателя. Смена отсчёта у них — поворот, и этот знак можно повернуть."),
      subSeg,
      sl.m,
      sl.or,
      sl.a,
      sl.al,
      sl.be,
      playBtn
    );
    function pushControls() {
      subSeg.set(st.sub);
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
    }
    function sync() {
      subSeg.set(st.sub);
      const v = st.sub === "vertex";
      sl.m.hidden = st.sub === "spin";
      sl.or.hidden = sl.a.hidden = !v;
      sl.al.hidden = sl.be.hidden = st.sub !== "spin";
      playBtn.hidden = st.sub === "rates";
      if (st.sub === "rates") {
        L.note.textContent = "Темп распада фотона массы M в пару заряженных частиц массы m на древесном уровне, в долях α·M: золото — у них (идёт при M ≤ 2m), серебро — у нас (при M ≥ 2m). Точка — выбранная масса.";
        return;
      }
      L.note.textContent = v ? "Слева — четырёхвекторы вершины в плоскости (t, x): заряженная частица входит с p_in, выходит с p_out, фотон k замыкает треугольник; круг — массовая оболочка. Штрих — ось времени наблюдателя. Справа — та же вершина в отсчёте наблюдателя: ниже черты — «до», выше — «после»." : "Слева — мировая линия, повёрнутая в плоскости (t, x), и пространственная стрелка, повёрнутая в (y, z). Справа — что при этом происходит со спинорами: левый (½, 0) поворачивается на θ_L, правый (0, ½) — на θ_R.";
    }
    function play() {
      playing = true;
      playBtn.textContent = "❚❚ стоп";
      const key = st.sub === "vertex" ? "a" : "al", lim = st.sub === "vertex" ? 360 : 720;
      if (st[key] >= lim) st[key] = st.sub === "vertex" ? 0 : -720;
      const step3 = () => {
        if (!playing) return;
        st[key] += 1;
        if (st[key] > lim) {
          st[key] = lim;
          stop();
        }
        sl[key].set(st[key]);
        draw();
        passport();
        raf = requestAnimationFrame(step3);
      };
      raf = requestAnimationFrame(step3);
    }
    function stop() {
      playing = false;
      cancelAnimationFrame(raf);
      playBtn.textContent = "▶ повернуть";
      ctx2.onState();
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "vertex") drawVertex(g2, T, W, H);
      else if (st.sub === "rates") drawRates(g2, T, W, H);
      else drawSpin(g2, T, W, H);
    }
    const P2 = (cx, cy, s) => (v) => [cx + s * v[1], cy - s * v[0]];
    function drawVertex(g2, T, W, H) {
      const vx = vertex(st.m, 1, st.or * D2R), a = st.a * D2R;
      if (!vx) {
        label(g2, T, "Треугольник не замыкается: нужно M ≤ 2m.", 30, 40, T.warn);
        return;
      }
      const s = Math.min(W * 0.18, H * 0.28) / Math.max(1, st.m), cx = W * 0.25, cy = H * 0.5, p = P2(cx, cy, s);
      g2.strokeStyle = T.grid;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.arc(cx, cy, st.m * s, 0, 2 * Math.PI);
      g2.stroke();
      label(g2, T, "|p| = m", cx + st.m * s * 0.72, cy - st.m * s * 0.72 - 6);
      const ax = [Math.cos(a), Math.sin(a)], L2 = st.m * 1.35;
      g2.strokeStyle = T.accent;
      g2.setLineDash([6, 4]);
      g2.lineWidth = 1.4;
      const e0 = p([-ax[0] * L2, -ax[1] * L2]), e1 = p([ax[0] * L2, ax[1] * L2]);
      g2.beginPath();
      g2.moveTo(e0[0], e0[1]);
      g2.lineTo(e1[0], e1[1]);
      g2.stroke();
      const n0 = p([-ax[1] * L2, ax[0] * L2]), n1 = p([ax[1] * L2, -ax[0] * L2]);
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(n0[0], n0[1]);
      g2.lineTo(n1[0], n1[1]);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "ось времени", e1[0] + 6, e1[1], T.accent);
      const o = p([0, 0]), pi = p(vx.pin), po = p(vx.pout);
      arrow(g2, o[0], o[1], pi[0], pi[1], T.ortho, 2.4, 9);
      label(g2, T, "p_in", pi[0] + 6, pi[1] + 14, T.ortho);
      arrow(g2, o[0], o[1], po[0], po[1], T.ortho, 2.4, 9);
      label(g2, T, "p_out", po[0] + 6, po[1] - 6, T.ortho);
      arrow(g2, pi[0], pi[1], po[0], po[1], T.ok, 2, 8);
      label(g2, T, "k (фотон)", (pi[0] + po[0]) / 2 + 8, (pi[1] + po[1]) / 2, T.ok);
      label(g2, T, "k + p_in = p_out", 20, 24);
      const st2 = story(vx, a), cx2 = W * 0.72, cy2 = H * 0.52, s2 = Math.min(W * 0.2, H * 0.32);
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(cx2 - s2 * 1.2, cy2);
      g2.lineTo(cx2 + s2 * 1.2, cy2);
      g2.stroke();
      label(g2, T, "после", cx2 - s2 * 1.2, cy2 - s2 * 0.95, T.dim);
      label(g2, T, "до", cx2 - s2 * 1.2, cy2 + s2 * 0.95, T.dim);
      arrow(g2, cx2 - s2 * 1.25, cy2 + s2, cx2 - s2 * 1.25, cy2 - s2, T.axis, 1, 6);
      label(g2, T, "t′", cx2 - s2 * 1.25 + 6, cy2 - s2);
      const q = P2(cx2, cy2, s2 / st.m);
      const vin = inFrame(vx.pin, a), vout = inFrame(vx.pout, a), vk = inFrame(vx.k, a);
      const A = q([-vin[0], -vin[1]]), B = q([0, 0]), C2 = q(vout), K0 = q([-vk[0] * st.m, -vk[1] * st.m]);
      const colIn = vin[0] >= 0 ? T.ortho : T.warn, colOut = vout[0] >= 0 ? T.ortho : T.warn;
      arrow(g2, A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, colIn, 2.4, 9);
      g2.strokeStyle = colIn;
      g2.beginPath();
      g2.moveTo(A[0], A[1]);
      g2.lineTo(B[0], B[1]);
      g2.stroke();
      arrow(g2, B[0], B[1], (B[0] + C2[0]) / 2, (B[1] + C2[1]) / 2, colOut, 2.4, 9);
      g2.strokeStyle = colOut;
      g2.beginPath();
      g2.moveTo(B[0], B[1]);
      g2.lineTo(C2[0], C2[1]);
      g2.stroke();
      g2.strokeStyle = T.ok;
      g2.setLineDash([4, 3]);
      g2.lineWidth = 2;
      g2.beginPath();
      g2.moveTo(K0[0], K0[1]);
      g2.lineTo(B[0], B[1]);
      g2.stroke();
      g2.setLineDash([]);
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(B[0], B[1], 4, 0, 2 * Math.PI);
      g2.fill();
      const tag = (vv, nm, P0) => {
        const isP = vv[0] >= 0;
        label(g2, T, nm(isP), P0[0] + 6, P0[1] + (P0[1] < cy2 ? -6 : 14), isP ? T.ortho : T.warn);
      };
      tag(vin, (ok) => ok ? "частица" : "античастица", A);
      tag(vout, (ok) => ok ? "частица" : "античастица", C2);
      label(g2, T, "фотон", K0[0] + 6, K0[1] + (K0[1] < cy2 ? -6 : 14), T.ok);
      g2.font = "17px Spectral, serif";
      g2.fillStyle = T.ink;
      g2.fillText(st2.name, cx2 - g2.measureText(st2.name).width / 2, 30);
      label(g2, T, st2.before.join(" + ") + "  →  " + st2.after.join(" + "), cx2 - s2, 52);
      label(g2, T, "Стрелка на линии — направление заряда: против времени наблюдателя она идёт у античастицы.", 20, H - 14);
    }
    function dial2(g2, T, cx, cy, r, th, title, col) {
      g2.strokeStyle = T.line;
      g2.lineWidth = 1.4;
      g2.beginPath();
      g2.arc(cx, cy, r, 0, 2 * Math.PI);
      g2.stroke();
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.moveTo(cx - r, cy);
      g2.lineTo(cx + r, cy);
      g2.moveTo(cx, cy - r);
      g2.lineTo(cx, cy + r);
      g2.stroke();
      arrow(g2, cx, cy, cx + r * Math.cos(th), cy - r * Math.sin(th), col, 2.6, 10);
      label(g2, T, "+1", cx + r + 6, cy + 4);
      label(g2, T, "−1", cx - r - 22, cy + 4);
      label(g2, T, "+i", cx - 6, cy - r - 6);
      label(g2, T, "−i", cx - 6, cy + r + 16);
      label(g2, T, title, cx - r, cy - r - 26, col);
      const c = Math.cos(th), sn = Math.sin(th);
      label(g2, T, "множитель e^{iθ} = " + fmt(c, 3) + (sn >= 0 ? " + " : " − ") + fmt(Math.abs(sn), 3) + "i", cx - r, cy + r + 36);
    }
    function drawSpin(g2, T, W, H) {
      const al = st.al * D2R, be = st.be * D2R, q = isoclinic(al, be);
      const s = Math.min(W * 0.14, H * 0.2), cx = W * 0.2, cy = H * 0.33, p = P2(cx, cy, s);
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.arc(cx, cy, s, 0, 2 * Math.PI);
      g2.stroke();
      arrow(g2, cx, cy + s * 1.2, cx, cy - s * 1.2, T.axis, 1, 6);
      arrow(g2, cx - s * 1.2, cy, cx + s * 1.2, cy, T.axis, 1, 6);
      label(g2, T, "t", cx + 6, cy - s * 1.15);
      label(g2, T, "x", cx + s * 1.15, cy - 8);
      const w = p([Math.cos(al), Math.sin(al)]);
      const back = Math.cos(al) < 0;
      arrow(g2, cx, cy, w[0], w[1], back ? T.warn : T.ortho, 2.6, 10);
      label(g2, T, back ? "мировая линия обращена: для нас — античастица" : "мировая линия", cx - s, cy + s * 1.5, back ? T.warn : T.ortho);
      const cy3 = H * 0.75;
      g2.strokeStyle = T.grid;
      g2.beginPath();
      g2.arc(cx, cy3, s * 0.7, 0, 2 * Math.PI);
      g2.stroke();
      arrow(g2, cx, cy3, cx + s * 0.7 * Math.cos(be), cy3 - s * 0.7 * Math.sin(be), T.ok, 2.4, 9);
      label(g2, T, "стрелка в плоскости (y, z)", cx - s, cy3 + s * 0.7 + 22, T.ok);
      dial2(g2, T, W * 0.55, H * 0.45, Math.min(W * 0.11, H * 0.2), q.thL, "левый спинор (½, 0): θ_L = (α + β)/2", T.ortho);
      dial2(g2, T, W * 0.83, H * 0.45, Math.min(W * 0.11, H * 0.2), q.thR, "правый спинор (0, ½): θ_R = (β − α)/2", T.accent);
    }
    let ratesRaf = 0, ratesT0 = 0;
    function ratesLoop() {
      if (L.el.hidden || st.sub !== "rates") {
        ratesRaf = 0;
        return;
      }
      draw();
      ratesRaf = requestAnimationFrame(ratesLoop);
    }
    function pairKin(sigma, m) {
      const q2 = sigma > 0 ? m * m - 0.25 : 0.25 - m * m;
      if (q2 < 0) return null;
      const q = Math.sqrt(q2);
      return { q, v: 2 * q };
    }
    function drawPair(g2, T, bx, by, bw, bh) {
      const ko = pairKin(1, st.m), ku = pairKin(-1, st.m);
      const s = Math.min(bw / 2.6, bh * 0.42 / 1.1), half = bh * 0.5;
      [[ko, T.ortho, "у них", bx + bw * 0.25], [ku, T.ours, "у нас", bx + bw * 0.75]].forEach(([k, col, name, cx]) => {
        const y0 = by + half - 18;
        label(g2, T, name, cx - 18, by + 14, col);
        if (!k) {
          label(g2, T, "распада нет", cx - 40, by + half / 2, T.dim);
          return;
        }
        const top = [cx, y0 - s];
        arrow(g2, cx, y0, top[0], top[1], T.accent, 2, 7);
        for (const sg of [1, -1]) {
          const P3 = [cx + sg * k.q * s, y0 - 0.5 * s];
          arrow(g2, cx, y0, P3[0], P3[1], col, 2, 7);
          g2.setLineDash([3, 3]);
          g2.strokeStyle = col;
          g2.beginPath();
          g2.moveTo(P3[0], P3[1]);
          g2.lineTo(top[0], top[1]);
          g2.stroke();
          g2.setLineDash([]);
        }
        label(g2, T, "v = " + fmt(k.v, 2), cx - 26, y0 + 18, col);
        const t = (performance.now() - ratesT0) / 1e3 % 3, ly = by + half + (bh - half) * 0.5, span = bw * 0.22;
        g2.strokeStyle = T.grid;
        g2.beginPath();
        g2.moveTo(cx - span, ly);
        g2.lineTo(cx + span, ly);
        g2.stroke();
        if (t < 0.4) {
          g2.fillStyle = T.accent;
          g2.beginPath();
          g2.arc(cx, ly, 6, 0, 2 * Math.PI);
          g2.fill();
        } else {
          const d = Math.min(span, (t - 0.4) * k.v * span * 0.45);
          for (const sg of [1, -1]) {
            g2.fillStyle = col;
            g2.beginPath();
            g2.arc(cx + sg * d, ly, 5, 0, 2 * Math.PI);
            g2.fill();
          }
        }
      });
      label(g2, T, "фотон в покое → пара (стрелки — энергия-импульс)", bx, by + bh - 4, T.dim);
    }
    function drawRates(g2, T, W, H) {
      const box = { x: 70, y: 40, w: W * 0.6 - 90, h: H - 100 };
      drawPair(g2, T, W * 0.6 + 10, 40, W * 0.4 - 30, H - 80);
      if (!svgOver && !ratesRaf) {
        ratesT0 = ratesT0 || performance.now();
        ratesRaf = requestAnimationFrame(ratesLoop);
      }
      let ymax = 0.5;
      for (let i = 1; i <= 300; i++) {
        const r = 3 * i / 300;
        ymax = Math.max(ymax, pairRate(1, r, 1), pairRate(-1, r, 1));
      }
      ymax = Math.min(ymax, 12);
      const { X, Y } = frame(g2, T, box, [0, 3], [0, ymax], "m/M — масса частиц пары в долях массы фотона", "Γ/(αM)", [[0, "0"], [0.5, "½"], [1, "1"], [2, "2"], [3, "3"]], [[0, "0"], [ymax, fmt(ymax, 1)]]);
      const po = [], pu = [];
      for (let i = 0; i <= 600; i++) {
        const r = 3 * i / 600;
        po.push([X(r), Y(Math.min(ymax, pairRate(1, r, 1)))]);
        pu.push([X(r), Y(Math.min(ymax, pairRate(-1, r, 1)))]);
      }
      curve(g2, pu, T.ours, 2);
      curve(g2, po, T.ortho, 2.6);
      g2.strokeStyle = T.accent;
      g2.setLineDash([4, 4]);
      g2.beginPath();
      g2.moveTo(X(0.5), box.y);
      g2.lineTo(X(0.5), box.y + box.h);
      g2.stroke();
      g2.setLineDash([]);
      label(g2, T, "порог m = M/2", X(0.5) + 6, box.y + 16, T.accent);
      label(g2, T, "у нас: частицы легче M/2", X(0.05), box.y + 34, T.ours);
      label(g2, T, "у них: частицы тяжелее M/2", X(1.2), box.y + 34, T.ortho);
      const yv = pairRate(1, st.m, 1) || pairRate(-1, st.m, 1);
      g2.fillStyle = T.ink;
      g2.beginPath();
      g2.arc(X(Math.min(3, st.m)), Y(Math.min(ymax, yv)), 5, 0, 2 * Math.PI);
      g2.fill();
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "rates") {
        const go2 = pairRate(1, st.m, 1), gu = pairRate(-1, st.m, 1);
        kids.push(
          facts([
            ["m/M", fmt(st.m, 3)],
            ["у них $\\Gamma/(\\alpha M)$", go2 ? fmt(go2, 4) : "0 — распада нет", "ortho"],
            ["у нас $\\Gamma/(\\alpha M)$", gu ? fmt(gu, 4) : "0 — распада нет"],
            ["скорость каждой частицы пары", (pairKin(1, st.m) ? "у них " + fmt(pairKin(1, st.m).v, 3) : "у них —") + (pairKin(-1, st.m) ? ", у нас " + fmt(pairKin(-1, st.m).v, 3) : ", у нас —")],
            ["время жизни фотона $1/\\Gamma$", go2 ? fmt(1 / go2, 3) + " $/(\\alpha M)$" : gu ? fmt(1 / gu, 3) + " $/(\\alpha M)$ (у нас)" : "∞ — свет устойчив"],
            ["след по спинам и поляризациям", "$4(2m^{2} + M^{2}) =$ " + fmt(traceSum(st.m, 1), 4)],
            ["фазовый объём $\\Phi_2$ у них / у нас", fmt(phaseSpace(1, st.m, 1), 4) + " / " + fmt(phaseSpace(-1, st.m, 1), 4)]
          ]),
          fx(String.raw`\sum|\mathcal M|^2 \propto e^2\,\mathrm{Tr}\bigl[(\gamma\!\cdot\!p' + m)\,\gamma\!\cdot\!\varepsilon\,(\gamma\!\cdot\!p + m)\,\gamma\!\cdot\!\varepsilon\bigr] = 4e^2(2m^2 + M^2)`, String.raw`\text{у них: } \Gamma = \frac{\alpha M}{3}\Bigl(1 + \frac{2m^2}{M^2}\Bigr)\sqrt{\frac{4m^2}{M^2} - 1},\quad M \le 2m`, String.raw`\text{у нас: } \Gamma = \frac{\alpha M}{3}\Bigl(1 + \frac{2m^2}{M^2}\Bigr)\sqrt{1 - \frac{4m^2}{M^2}},\quad M \ge 2m`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Вершина $e\\cdot \\psi^\\dagger \\gamma \\psi\\cdot A$ у Игана та же по форме, что у нас, но $\\gamma-$матрицы евклидовы. След по спинам и сумма по трём поляризациям дают $4e^{2}(2m^{2} + M^{2})$. Разница — в кинематике: у нас пара из фотона рождается, только если частицы легче $M/2$; у них — только если тяжелее."),
            h("p", null, "Фазовый объём тоже вывернут. В «покое» фотона у продуктов энергия $M/2$ каждый, а импульс $q = \\sqrt{m^{2} - M^{2}/4}$ растёт с их массой: чем тяжелее частицы, тем быстрее они разлетаются и тем больше места для распада. Поэтому у них темп растёт с m без предела, а у нас обращается в нуль на пороге и на нём же начинается."),
            h("p", null, "Если частицы вещества легче половины массы фотона (по оценке Уилдона фотоны тяжелее частиц вещества), распада нет — свет устойчив. Обратный процесс — аннигиляция пары в один фотон — идёт при тех же условиях.")
          )
        );
        kids.push(h("p", { class: "model" }, "Древесный уровень: $\\Gamma = \\frac{1}{2M}\\cdot\\frac13\\sum|\\mathcal M|^2\\cdot\\Phi_2$ с нормировкой состояний $2E(2\\pi)^3\\delta^3$, как у нас; фазовый объём $\\Phi_2 = q/(4\\pi M)$ выведен для евклидовой оболочки и проверен численным интегралом. Петлевые поправки (порядка $\\alpha^2$) не учтены."));
        L.right.replaceChildren(...kids);
        return;
      }
      if (st.sub === "vertex") {
        const vx = vertex(st.m, 1, st.or * D2R);
        if (!vx) kids.push(h("p", null, "При $M > 2m$ треугольник «m, m, M» не замыкается: такой вершины нет ни для какого наблюдателя."));
        else {
          const sy = story(vx, st.a * D2R);
          const seen = /* @__PURE__ */ new Set();
          for (let d = 0; d < 360; d += 1) seen.add(story(vx, d * D2R).name);
          kids.push(
            facts([
              ["рассказ этого наблюдателя", sy.name, "ortho"],
              ["до", sy.before.join(" + ")],
              ["после", sy.after.join(" + ")],
              ["угол раствора $p_{\\text{in}}, p_{\\text{out}}$", fmt(vx.opening / D2R, 1) + "°"],
              ["рассказов при всех осях", String(seen.size)]
            ]),
            fx(String.raw`k + p_{\text{in}} = p_{\text{out}},\quad |p| = m,\quad |k| = M`, String.raw`\text{треугольник } m, m, M:\quad M \le 2m`, String.raw`E = |k_t| > 0;\quad \operatorname{sign} k_t:\ \text{частица / античастица}`),
            h(
              "div",
              { class: "explain" },
              h("p", null, "Вершина одна, четырёхвекторы одни. Но наблюдатель с другой осью времени делит их на «до» и «после» иначе: у него та же вершина — испускание, поглощение, рождение пары или аннигиляция. Поверните ось на полный круг: рассказов будет " + seen.size + "."),
              h("p", null, "У Игана энергия кванта всегда $|k_{t}| > 0$, а знак $k_{t}$ решает, частица это или античастица с противоположным зарядом; он подчёркивает, что в римановом мире это деление зависит от оси времени наблюдателя. Античастица — частица, мировая линия которой повёрнута за $90^\\circ$."),
              h("p", null, "У нас иначе. Буст не меняет знака временной составляющей, поэтому рассказ один для всех. Свободная частица не может ни испустить, ни поглотить массивный фотон, а рождение пары одним фотоном требует $M \\ge  2m$ — ровно обратное здешнему условию $M \\le  2m$.")
            )
          );
        }
      } else {
        const q = isoclinic(st.al * D2R, st.be * D2R);
        const mod = (x) => (x % 360 + 360) % 360;
        const vecBack = mod(st.al) === 0 && mod(st.be) === 0;
        const signL = Math.cos(q.thL), signR = Math.cos(q.thR);
        kids.push(
          facts([
            ["$\\alpha (t, x)$", fmt(st.al, 0) + "°"],
            ["$\\beta (y, z)$", fmt(st.be, 0) + "°"],
            ["θ_L", fmt(q.thL / D2R, 1) + "°", "ortho"],
            ["θ_R", fmt(q.thR / D2R, 1) + "°"],
            ["векторы вернулись на место", vecBack ? "да" : "нет"],
            vecBack ? ["спиноры", Math.abs(signL + 1) < 1e-9 ? "сменили знак: −1" : "вернулись: +1", Math.abs(signL + 1) < 1e-9 ? "warn" : "ok"] : null
          ]),
          fx(String.raw`SO(4) = \bigl(SU(2)\times SU(2)\bigr)/\mathbb Z_2`, String.raw`x \mapsto q_L\,x\,\bar q_R,\qquad q = e^{i\theta}`, String.raw`\theta_L = \frac{\alpha+\beta}{2},\qquad \theta_R = \frac{\beta-\alpha}{2}`, String.raw`i\gamma^\mu\partial_\mu\psi - m\psi = 0,\qquad \{\gamma^\mu,\gamma^\nu\} = 2\delta^{\mu\nu}`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Группа поворотов четырёхмерия распадается на две независимые группы SU(2) — «левую» и «правую». Спинор Дирака у Игана — сумма левого $(\\tfrac12 , 0)$ и правого $(0, \\tfrac12 )$; каждый чувствует только свою половину поворота."),
            h("p", null, "У нас буст и поворот устроены по-разному: буст некомпактен, его не довести до полного круга. У них «смена скорости» — такой же поворот, как в пространстве. Поверните мировую линию на $360^\\circ$: частица разгоняется до бесконечности, обращается, возвращается — и её спинор меняет знак. Только $720^\\circ$ возвращают всё. На $180^\\circ$ частица становится обращённой, для нас — античастицей."),
            h("p", null, "Поворот в (t, x) поворачивает левый и правый спиноры в разные стороны, пространственный поворот в (y, z) — в одну. По этому знаку спинор отличает «смену скорости» от поворота, хотя для векторов они равноправны.")
          )
        );
      }
      kids.push(h("p", { class: "model" }, "По заметкам Игана «Riemannian Quantum Mechanics [Extra]»: уравнение Дирака с евклидовыми $\\gamma-$матрицами, кванты с $E = |k_{t}|$, деление на частицы и античастицы по знаку $k_{t}$. Вершина показана только по кинематике (законы сохранения), без амплитуд."));
      L.right.replaceChildren(...kids);
    }
    return {
      id: "particles",
      title: "Частицы",
      hint: "Античастицы, рождение пар, спин",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        stop();
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF14, s);
        if (!["vertex", "rates", "spin"].includes(st.sub)) st.sub = "vertex";
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/core/footprint.js
  var TAU = 2 * Math.PI;
  var wrap = (x) => x - Math.floor(x);
  function force(q, i, L, K, c) {
    const a = q[(i + 1) % L], b = q[(i - 1 + L) % L], x = q[i];
    return (K * Math.sin(TAU * x) + c * (Math.sin(TAU * (a - x)) + Math.sin(TAU * (b - x)))) / TAU;
  }
  function stepFwd(q, p, K, c) {
    const L = q.length, F = new Float64Array(L);
    for (let i = 0; i < L; i++) F[i] = force(q, i, L, K, c);
    for (let i = 0; i < L; i++) {
      p[i] += F[i];
      q[i] = wrap(q[i] + p[i]);
    }
  }
  function stepBack(q, p, K, c) {
    const L = q.length;
    for (let i = 0; i < L; i++) q[i] = wrap(q[i] - p[i]);
    const F = new Float64Array(L);
    for (let i = 0; i < L; i++) F[i] = force(q, i, L, K, c);
    for (let i = 0; i < L; i++) p[i] -= F[i];
  }
  function ordered(L, s, seed) {
    const R = rng(seed), q = new Float64Array(L), p = new Float64Array(L);
    for (let i = 0; i < L; i++) {
      q[i] = wrap(s * (R() - 0.5));
      p[i] = s * 0.2 * (R() - 0.5);
    }
    return { q, p };
  }
  function coarseEntropy(q, p) {
    const H = new Float64Array(64), L = q.length;
    for (let i = 0; i < L; i++) H[Math.floor(q[i] * 8) * 8 + Math.floor(wrap(p[i]) * 8)]++;
    let s = 0;
    for (const h2 of H) if (h2 > 0) {
      const P2 = h2 / L;
      s -= P2 * Math.log(P2);
    }
    return s / Math.log(64);
  }
  function history3(arrow2, o, kick2) {
    const { L, T, K, c, s, seed } = o;
    const Q = Array.from({ length: T + 1 }), P2 = Array.from({ length: T + 1 });
    const st = ordered(L, s, seed);
    if (arrow2 > 0) {
      for (let t = 0; t <= T; t++) {
        if (kick2 && t === kick2.t) st.p[kick2.x] += kick2.d;
        Q[t] = Float64Array.from(st.q);
        P2[t] = Float64Array.from(st.p);
        if (t < T) stepFwd(st.q, st.p, K, c);
      }
    } else {
      for (let t = T; t >= 0; t--) {
        if (kick2 && t === kick2.t) st.p[kick2.x] += kick2.d;
        Q[t] = Float64Array.from(st.q);
        P2[t] = Float64Array.from(st.p);
        if (t > 0) stepBack(st.q, st.p, K, c);
      }
    }
    return { Q, P: P2 };
  }
  function footprint(arrow2, o) {
    const base = history3(arrow2, o), kicked = history3(arrow2, o, { t: o.t0, x: o.x0, d: o.delta });
    const map = new Float32Array((o.T + 1) * o.L), S3 = new Float64Array(o.T + 1);
    for (let t = 0; t <= o.T; t++) {
      S3[t] = coarseEntropy(base.Q[t], base.P[t]);
      for (let i = 0; i < o.L; i++) {
        let d = Math.abs(base.Q[t][i] - kicked.Q[t][i]);
        d = Math.min(d, 1 - d);
        const dp = Math.abs(base.P[t][i] - kicked.P[t][i]);
        const v = Math.max(d, dp);
        map[t * o.L + i] = v > 0 ? Math.log10(v) : -20;
      }
    }
    return { map, S: S3 };
  }
  function sides(fp, o, thr = -6) {
    let before = 0, after = 0;
    for (let t = 0; t <= o.T; t++) for (let i = 0; i < o.L; i++) if (fp.map[t * o.L + i] > thr) {
      if (t < o.t0) before++;
      else if (t > o.t0) after++;
    }
    return { before, after };
  }

  // src/ui/modes/life.js
  var DEF15 = { sub: "leaf", lph: 45, Td: 1.5, Tn: 0.05, lg: 0.2, x0: 48, t0: 40, fK: 1.2, fc: 0.5, seed: 2 };
  var SUBS2 = ["leaf", "memory"];
  var P = 10;
  var DAYS = 4;
  var FP = { L: 96, T: 80, s: 0.02, delta: 1e-9 };
  function createLife(ctx2) {
    const L = instrument("life");
    let st = { ...DEF15 };
    const canvas = canvasIn(L.stage);
    let svgOver = null, raf = 0, t0 = 0;
    const redraw = rafThrottle(() => {
      draw();
      passport();
    });
    const changed = () => {
      cache2 = null;
      fcache = null;
      redraw();
      ctx2.onState();
    };
    const subSeg = seg([["leaf", "лист, питающийся свечением"], ["memory", "отпечаток события: память и стрела"]], st.sub, (v) => {
      st.sub = v;
      sync();
      changed();
    });
    const mk = (k, label2, min, max, step3, show) => slider({ label: label2, min, max, step: step3, value: st[k], show: show || ((v) => fmt(v, 2)), onInput: (v) => {
      st[k] = v;
      changed();
    } });
    const sl = {
      lph: mk("lph", "Цвет излучения листа: угол φ на окружности дисперсии", 3, 87, 0.5, (v) => fmt(v, 1) + "° (ε = " + fmt(Math.cos(v * DEG), 3) + " m_ph)"),
      Td: mk("Td", "Небо днём: температура света", 0.02, 5, 0.01, (v) => fmt(v, 2)),
      Tn: mk("Tn", "Небо ночью: температура света", 0.01, 5, 0.01, (v) => fmt(v, 2)),
      lg: mk("lg", "Расход пищи γ (в долях темпа насоса A)", 0, 3, 0.01, (v) => fmt(v, 2)),
      t0: mk("t0", "Момент вмешательства t₀", 8, FP.T - 8, 1, (v) => String(v)),
      x0: mk("x0", "Место вмешательства x₀", 0, FP.L - 1, 1, (v) => String(v)),
      fK: mk("fK", "Хаотичность K", 0.3, 3, 0.05),
      fc: mk("fc", "Связь соседей c", 0, 1.5, 0.05)
    };
    const presetBox = h("div", { class: "presets" });
    const PRE = [
      ["Тёмная ночь, светлый день", { Td: 1.5, Tn: 0.05, lg: 0.2 }],
      ["Белые ночи", { Td: 1.5, Tn: 1.5, lg: 0.2 }],
      ["Вечная ночь", { Td: 0.02, Tn: 0.02, lg: 0.2 }],
      ["Голодный лист: γ > A", { Td: 1.5, Tn: 0.05, lg: 2 }],
      ["Красный свет (почти покой)", { lph: 8 }],
      ["Бесконечно быстрый свет", { lph: 85 }],
      ["Лучший цвет", null]
    ];
    for (const [t, p] of PRE) presetBox.append(h("button", { onclick: () => {
      if (p) Object.assign(st, p);
      else st.lph = Math.acos(bestEps(1, opts())) / DEG;
      st.lph = Math.round(st.lph * 2) / 2;
      pushControls();
      changed();
    } }, t));
    L.left.append(
      h("h2", null, "Жизнь"),
      h("p", { class: "lede" }, "У Игана растения делают пищу, излучая свет в тёмное ночное небо: рождение света прибавляет веществу энергии. Здесь — наша модель такого листа и опыт о том, в какую сторону времени живое может помнить."),
      subSeg,
      sl.lph,
      sl.Td,
      sl.Tn,
      sl.lg,
      presetBox,
      sl.t0,
      sl.x0,
      sl.fK,
      sl.fc
    );
    function pushControls() {
      for (const k of Object.keys(sl)) sl[k].set(st[k]);
      subSeg.set(st.sub);
    }
    function sync() {
      subSeg.set(st.sub);
      const leaf = st.sub === "leaf";
      for (const k of ["lph", "Td", "Tn", "lg"]) sl[k].hidden = !leaf;
      presetBox.hidden = !leaf;
      for (const k of ["t0", "x0", "fK", "fc"]) sl[k].hidden = leaf;
      L.note.textContent = leaf ? "Доля «накормленных» насосов листа за четверо суток: золото — ортогональный мир (кормит испускание), серебро — наш (кормит поглощение). Фон — день и ночь. Внизу — суточная пища по цвету излучения. Время — в единицах $1/A$." : "Слева мир A (порядок в начале истории), справа мир B (порядок в конце). Время идёт вверх. Яркость — насколько история с вмешательством в точке ★ отличается от истории без него (логарифм). Справа от каждой карты — грубая энтропия.";
      if (!raf && !L.el.hidden) {
        t0 = performance.now();
        raf = requestAnimationFrame(loop);
      }
    }
    function loop() {
      if (L.el.hidden) {
        raf = 0;
        return;
      }
      if (st.sub === "leaf") draw();
      raf = requestAnimationFrame(loop);
    }
    const opts = () => ({ eps: Math.cos(st.lph * DEG), Tday: st.Td, Tnight: st.Tn, gamma: st.lg, A0: 1, P, dayFrac: 0.5 });
    let cache2 = null;
    function leafData() {
      if (!cache2) {
        const o = opts();
        const spec = (sg) => {
          const a = [];
          for (let i = 1; i <= 60; i++) {
            const e = i / 61;
            a.push([e, dailyFood(sg, { ...o, eps: e, days: 3 })]);
          }
          return a;
        };
        cache2 = { o, A: leafHistory(1, { ...o, days: DAYS }), U: leafHistory(-1, { ...o, days: DAYS }), sA: spec(1), sU: spec(-1), fA: dailyFood(1, o), fU: dailyFood(-1, o) };
      }
      return cache2;
    }
    let fcache = null;
    function fpData() {
      if (!fcache) {
        const o = { ...FP, K: st.fK, c: st.fc, seed: st.seed, t0: st.t0, x0: st.x0 };
        const A = footprint(1, o), B = footprint(-1, o);
        fcache = { o, A, B, sA: sides(A, o), sB: sides(B, o) };
      }
      return fcache;
    }
    const colorOfPhi = (phi) => {
      const b = band(10 * DEG);
      return isVisible(phi, b) ? cssOfNm(nmOfPhi(phi, b)) : null;
    };
    function drawLeaf(g2, T, W, H) {
      const d = leafData(), split = W * 0.64;
      const box = { x: 60, y: 30, w: split - 80, h: H * 0.5 - 40 };
      const tEnd = DAYS * P;
      const X = (t) => box.x + t / tEnd * box.w;
      for (let i = 0; i < d.A.ts.length; i += 10) {
        if (d.A.day[i] > 0.5) {
          g2.fillStyle = T.grid;
          g2.fillRect(X(d.A.ts[i]), box.y, box.w / d.A.ts.length * 10 + 1, box.h);
        }
      }
      const fr = frame(g2, T, box, [0, tEnd], [0, 1], "время (сутки по " + P + ")", "доля накормленных насосов f", [[0, "0"], [P, "1"], [2 * P, "2"], [3 * P, "3"], [4 * P, "4"]], [[0, "0"], [0.5, "0,5"], [1, "1"]]);
      const pts = (hh) => Array.from(hh.ts, (t, i) => [fr.X(t), fr.Y(hh.f[i])]);
      curve(g2, pts(d.U), T.ours, 2);
      curve(g2, pts(d.A), T.ortho, 2.4);
      label(g2, T, "полосы — день", box.x + 6, box.y + 14, T.dim);
      const tNow = (performance.now() - t0) / 1e3 * 2 % tEnd;
      g2.strokeStyle = T.accent;
      g2.lineWidth = 1;
      g2.beginPath();
      g2.moveTo(fr.X(tNow), box.y);
      g2.lineTo(fr.X(tNow), box.y + box.h);
      g2.stroke();
      const sb = { x: 60, y: H * 0.5 + 40, w: split - 80, h: H * 0.5 - 90 };
      const mx = Math.max(...d.sA.map((p) => p[1]), ...d.sU.map((p) => p[1]), 1e-9);
      const sf = frame(g2, T, sb, [0, 1], [0, mx * 1.1], "ε = ħω/m_ph  (1 — медленный красный край, 0 — бесконечно быстрый свет)", "пища за сутки на насос", [[0, "0"], [0.25, "¼"], [0.5, "½"], [Math.SQRT1_2, "1/√2"], [1, "1"]], []);
      curve(g2, d.sU.map(([e2, v]) => [sf.X(e2), sf.Y(v)]), T.ours, 1.8);
      curve(g2, d.sA.map(([e2, v]) => [sf.X(e2), sf.Y(v)]), T.ortho, 2.2);
      const e = d.o.eps;
      g2.strokeStyle = T.accent;
      g2.beginPath();
      g2.moveTo(sf.X(e), sb.y);
      g2.lineTo(sf.X(e), sb.y + sb.h);
      g2.stroke();
      const sx = split + 10, sw = W - split - 30, sy = 30, sh = H - 60;
      const k = Math.floor(tNow / (d.A.ts[1] - d.A.ts[0])), day = d.A.day[Math.min(k, d.A.day.length - 1)];
      const sky = skyT(tNow, d.o).T, n = occupation(e, sky);
      g2.fillStyle = T.draft ? day > 0.5 ? "#e9e4d2" : "#cfd3dc" : day > 0.5 ? "#2a3550" : "#05070f";
      g2.fillRect(sx, sy, sw, sh * 0.7);
      g2.fillStyle = T.draft ? "#d9cfae" : "#1b1a12";
      g2.fillRect(sx, sy + sh * 0.7, sw, sh * 0.3);
      if (day > 0.5) {
        g2.fillStyle = T.draft ? "#c9a227" : "#f2d27a";
        g2.beginPath();
        g2.arc(sx + sw * 0.8, sy + sh * 0.12, 16, 0, 2 * Math.PI);
        g2.fill();
      } else for (let i = 0; i < 30; i++) {
        g2.fillStyle = T.dim;
        g2.fillRect(sx + i * 73 % 97 / 97 * sw, sy + i * 41 % 89 / 89 * sh * 0.6, 1.5, 1.5);
      }
      const lx = sx + sw / 2, ly = sy + sh * 0.7;
      const fA = d.A.f[Math.min(k, d.A.f.length - 1)], fU = d.U.f[Math.min(k, d.U.f.length - 1)];
      const lc = colorOfPhi(st.lph * DEG) || T.accent;
      g2.fillStyle = T.draft ? "#7a8f4a" : "#3d5a2c";
      g2.beginPath();
      g2.ellipse(lx, ly - 30, 60, 22, -0.25, 0, 2 * Math.PI);
      g2.fill();
      g2.fillStyle = T.ortho;
      g2.globalAlpha = 0.25 + 0.6 * fA;
      g2.beginPath();
      g2.ellipse(lx, ly - 30, 60 * fA, 22 * fA, -0.25, 0, 2 * Math.PI);
      g2.fill();
      g2.globalAlpha = 1;
      g2.strokeStyle = T.ink;
      g2.lineWidth = 1.5;
      g2.beginPath();
      g2.moveTo(lx, ly);
      g2.lineTo(lx, ly - 18);
      g2.stroke();
      const net = modeDensity(1, e) * ((n + 1) * (1 - fA) - n * fA);
      const count = Math.max(0, Math.min(40, Math.round(net * 30)));
      const ph = performance.now() / 1e3;
      for (let i = 0; i < count; i++) {
        const a = -Math.PI / 2 + (i * 0.618 % 1 - 0.5) * 2.2, r = (ph * 0.6 + i * 0.37) % 1 * sh * 0.6;
        g2.fillStyle = lc;
        g2.beginPath();
        g2.arc(lx + Math.cos(a) * r, ly - 30 + Math.sin(a) * r, 2.2, 0, 2 * Math.PI);
        g2.fill();
      }
      label(g2, T, day > 0.5 ? "день" : "ночь", sx + 8, sy + 18, T.draft ? T.ink : "#ddd");
      label(g2, T, "запас у них " + fmt(fA, 2) + ", у нас " + fmt(fU, 2), sx + 8, sy + sh * 0.7 + 22, T.ortho);
      label(g2, T, "заселённость неба n = " + fmt(n, 3), sx + 8, sy + sh * 0.7 + 42, T.dim);
      label(g2, T, "точки — свет, уходящий из листа (у них)", sx + 8, sy + sh * 0.7 + 62, T.dim);
    }
    function heat(g2, T, map, o, box, col) {
      const off = document.createElement("canvas");
      off.width = o.L;
      off.height = o.T + 1;
      const c = off.getContext("2d"), im = c.createImageData(o.L, o.T + 1);
      const rgb = (s) => {
        s = s.trim();
        if (s[0] === "#") {
          const x = s.length === 4 ? s.slice(1).split("").map((c2) => c2 + c2).join("") : s.slice(1, 7);
          return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16));
        }
        const m = s.match(/\d+(\.\d+)?/g);
        return m ? m.slice(0, 3).map(Number) : [128, 128, 128];
      };
      const bg = rgb(getComputedStyle(document.body).getPropertyValue("--board")), fg = rgb(col);
      for (let t = 0; t <= o.T; t++) for (let i = 0; i < o.L; i++) {
        const v = Math.max(0, Math.min(1, (map[t * o.L + i] + 12) / 12)), j = 4 * ((o.T - t) * o.L + i);
        for (let k = 0; k < 3; k++) im.data[j + k] = bg[k] + (fg[k] - bg[k]) * v;
        im.data[j + 3] = 255;
      }
      c.putImageData(im, 0, 0);
      g2.imageSmoothingEnabled = false;
      g2.drawImage(off, box.x, box.y, box.w, box.h);
      g2.imageSmoothingEnabled = true;
      g2.strokeStyle = T.axis;
      g2.lineWidth = 1;
      g2.strokeRect(box.x, box.y, box.w, box.h);
    }
    function drawMemory(g2, T, W, H) {
      const d = fpData(), o = d.o;
      const pw = (W - 120) / 2 - 70, ph = H - 90;
      [[d.A, "мир A: порядок в начале", T.ortho, 40], [d.B, "мир B: порядок в конце", T.ours, 40 + pw + 130]].forEach(([fp, name, col, x]) => {
        const box = { x, y: 40, w: pw, h: ph };
        heat(g2, T, fp.map, o, box, col);
        label(g2, T, name, x, 28, col);
        const ex = box.x + (o.x0 + 0.5) / o.L * box.w, ey = box.y + box.h - (o.t0 + 0.5) / (o.T + 1) * box.h;
        g2.fillStyle = T.accent;
        g2.font = "18px serif";
        g2.fillText("★", ex - 7, ey + 6);
        g2.strokeStyle = T.accent;
        g2.setLineDash([3, 4]);
        g2.beginPath();
        g2.moveTo(box.x, ey);
        g2.lineTo(box.x + box.w, ey);
        g2.stroke();
        g2.setLineDash([]);
        label(g2, T, "время ↑", x - 4, box.y + box.h + 18, T.dim);
        label(g2, T, "узлы →", x + box.w - 44, box.y + box.h + 18, T.dim);
        const sx = box.x + box.w + 12, sw = 46;
        g2.strokeStyle = T.axis;
        g2.strokeRect(sx, box.y, sw, box.h);
        curve(g2, Array.from(fp.S, (s, t) => [sx + s * sw, box.y + box.h - (t + 0.5) / (o.T + 1) * box.h]), col, 1.8);
        label(g2, T, "S", sx + sw / 2 - 4, box.y - 4, T.dim);
      });
    }
    function draw() {
      const { g: g2, W, H } = fitCanvas(canvas, svgOver), T = themeColors();
      g2.fillStyle = T.bg;
      g2.fillRect(0, 0, W, H);
      if (st.sub === "leaf") drawLeaf(g2, T, W, H);
      else drawMemory(g2, T, W, H);
    }
    function passport() {
      const kids = [h("h2", null, "Паспорт")];
      if (st.sub === "leaf") {
        const d = leafData(), o = d.o, nN = occupation(o.eps, o.Tnight), nD = occupation(o.eps, o.Tday);
        const best = bestEps(1, o);
        kids.push(
          facts([
            ["цвет: $\\varepsilon = \\cos\\varphi$", fmt(o.eps, 3) + " $m_{\\text{ph}}$"],
            ["плотность световых мод у них $g(\\varepsilon)$", fmt(modeDensity(1, o.eps), 3)],
            ["запас ночью / днём у них (без расхода)", fmt(steady(1, o.eps, nN), 3) + " / " + fmt(steady(1, o.eps, nD), 3), "ortho"],
            ["запас ночью / днём у нас (без расхода)", fmt(steady(-1, o.eps, nN), 3) + " / " + fmt(steady(-1, o.eps, nD), 3), "ours"],
            ["пища за сутки у них", fmt(d.fA, 4), "ortho"],
            ["пища за сутки у нас", fmt(d.fU, 4), "ours"],
            ["лучший цвет у них при этом небе", "ε = " + fmt(best, 3) + " (φ = " + fmt(Math.acos(best) / DEG, 1) + "°)"],
            ["яркое небо", st.lg > 1 ? "помогает: голодный лист кормит вынужденное испускание" : "мешает: тянет запас к ½"]
          ]),
          fx(String.raw`\text{у них: } \dot f = A\,g(\varepsilon)\,[(n+1)(1-f) - n f] - \gamma f`, String.raw`\text{у нас: } \dot f = A\,g(\varepsilon)\,[n(1-f) - (n+1) f] - \gamma f`, String.raw`n = \frac{1}{e^{\varepsilon/T_{\text{неба}}}-1},\quad g(\varepsilon) = 2\varepsilon\sqrt{1-\varepsilon^2}`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Насос листа переходит из «пусто» в «запасено» на $\\varepsilon$. У нас его поднимает поглощённый свет — растение ловит солнце и ночью только тратит. У них поднимает испускание: свет, рождаясь, прибавляет веществу энергии. Поэтому лист ортогонального мира кормится ночью, а днём, когда небо полно света той же частоты, поглощение отнимает запас."),
            h("p", null, "Без расхода запас приходит к равновесию с небом: $f/(1 - f) = (n + 1)/n = e^{\\varepsilon/T}$. Это и есть отрицательная температура вещества: верхнее состояние заселено гуще нижнего. Холодное тёмное небо даёт $f \\to 1$, сколь угодно яркое — только ½."),
            h("p", null, "Цвет решает дважды: пища с одного фотона — $\\varepsilon$, а темп — плотность световых мод $g(\\varepsilon)$, которая у них обращается в нуль на обоих краях спектра: у медленного красного и у бесконечно быстрого света. Если насос быстр и лист почти всегда сыт, решает $\\varepsilon$ — выгоден свет у красного края. Если насос не поспевает за расходом, пища $\\propto  \\varepsilon\\, g(\\varepsilon) \\propto  \\varepsilon^{2}\\sqrt{1 - \\varepsilon^{2}}$ с максимумом при $\\varepsilon = \\sqrt{2/3}$. Лучший цвет всегда между этими пределами: медленнее синего, но не у самого края — там свету некуда родиться."),
            h("p", null, "Яркое небо ускоряет обмен: вынужденное испускание растёт с $n$ так же, как поглощение. Если лист тратит быстрее, чем насос успевает ($\\gamma > A$), это выгодно, и свет неба его подкармливает; если медленнее — вредно.")
          ),
          h("p", { class: "model" }, "Модель наша: два уровня, коэффициенты Эйнштейна, небо — фотонный газ при $T > 0$ (эссе, § 22). Плотность мод $g$ — из спектра чёрного тела Игана; у нас для сравнения $g \\propto \\varepsilon^{2}$, нормировки разные, сравнивать стоит форму, а не числа. У Игана только факт: растения светятся в ночное небо, чтобы питаться.")
        );
      } else {
        const d = fpData();
        kids.push(
          facts([
            ["мир A: след до события / после", d.sA.before + " / " + d.sA.after, "ortho"],
            ["мир B: след до события / после", d.sB.before + " / " + d.sB.after, "ours"],
            ["энтропия A в начале → в конце", fmt(d.A.S[0], 2) + " → " + fmt(d.A.S[FP.T], 2), "ortho"],
            ["энтропия B в начале → в конце", fmt(d.B.S[0], 2) + " → " + fmt(d.B.S[FP.T], 2), "ours"],
            ["вмешательство", "δp = 10⁻⁹ в узле " + st.x0 + " при t = " + st.t0]
          ]),
          fx(String.raw`p'_i = p_i + F_i(q),\quad q'_i = q_i + p'_i`, String.raw`2\pi F_i = K\sin 2\pi q_i + c\!\sum_{j=i\pm1}\!\sin 2\pi(q_j-q_i)`),
          h(
            "div",
            { class: "explain" },
            h("p", null, "Динамика одна и та же в обе стороны времени, и она хаотична. Стрелу задаёт только граница: мир A упорядочен в начале истории, мир B — в конце. Историю каждого мира считают от того конца, где задан порядок."),
            h("p", null, "Малое вмешательство оставляет след только с одной стороны: у A — после события, у B — до него по нашим часам. Это сторона, где энтропия мира больше, то есть «потом» этого мира. Существо мира B может помнить событие, которое для нас ещё не случилось, и не может помнить того, что для нас уже было."),
            h("p", null, "Память — не свойство времени, а свойство следа: запись о событии лежит там, куда расходится влияние, а влияние расходится от упорядоченной границы. Поэтому вопрос «помнит ли он будущее» не имеет смысла без вопроса «чья стрела».")
          ),
          h("p", { class: "model" }, "Модель наша: решётка из " + FP.L + " связанных стандартных отображений, " + FP.T + " шагов. Миры здесь не взаимодействуют — каково им вместе, показывает «Две стрелы». След — разность двух историй с вмешательством и без, порог заметности $10^{-6}$.")
        );
      }
      L.right.replaceChildren(...kids);
    }
    return {
      id: "life",
      title: "Жизнь",
      hint: "Лист, кормящийся свечением; память и стрела",
      el: L.el,
      activate() {
        sync();
        draw();
        passport();
      },
      deactivate() {
        cancelAnimationFrame(raf);
        raf = 0;
      },
      redraw() {
        if (!L.el.hidden) {
          draw();
          passport();
        }
      },
      getState: () => ({ ...st }),
      setState(s) {
        st = merge(DEF15, s);
        if (!SUBS2.includes(st.sub)) st.sub = "leaf";
        cache2 = fcache = null;
        pushControls();
      },
      exportCanvas: () => canvas,
      exportSvg: () => {
        const s = new SvgContext(canvas.width, canvas.height);
        svgOver = s;
        try {
          draw();
        } finally {
          svgOver = null;
        }
        draw();
        return s.toString();
      }
    };
  }

  // src/ui/main.js
  var ctx = { onState: () => scheduleHash(), go: (id, st) => go(id, st) };
  var MODES = [createAbout, createSign, createLines, createPath, createLight, createWave, createSky, createCollide, createGravity, createHeat, createCosmos, createMatter, createPolar, createParticles, createArrows, createLife, createRiddles].map((f2) => f2(ctx));
  var byId = Object.fromEntries(MODES.map((m) => [m.id, m]));
  var current = null;
  var tabs = document.getElementById("tabs");
  for (const m of MODES) tabs.append(h("button", { role: "tab", "data-mode": m.id, "aria-selected": "false", title: m.hint || "", onclick: () => go(m.id) }, m.title));
  var host = document.getElementById("modes");
  for (const m of MODES) {
    m.el.hidden = true;
    host.append(m.el);
  }
  function go(id, st) {
    const m = byId[id] || byId.about;
    if (current && current !== m) {
      current.deactivate && current.deactivate();
      current.el.hidden = true;
    }
    current = m;
    m.el.hidden = false;
    for (const b of tabs.children) b.setAttribute("aria-selected", String(b.dataset.mode === m.id));
    if (st && m.setState) m.setState(st);
    m.activate && m.activate();
    scheduleHash();
  }
  var hashTimer = 0;
  var writing = false;
  function scheduleHash() {
    clearTimeout(hashTimer);
    hashTimer = setTimeout(() => {
      if (!current) return;
      const hs = encodeState(current.id, current.getState ? current.getState() : {});
      if (location.hash !== hs) {
        writing = true;
        history.replaceState(null, "", hs);
        writing = false;
      }
    }, 250);
  }
  window.addEventListener("hashchange", () => {
    if (writing) return;
    const d = decodeState(location.hash);
    go(d.mode || "about", d.st);
  });
  function setTheme(t) {
    document.body.classList.toggle("theme-night", t === "night");
    document.body.classList.toggle("theme-draft", t === "draft");
    try {
      localStorage.setItem("mo-theme", t);
    } catch (e) {
    }
    document.getElementById("themeBtn").textContent = t === "night" ? "☾" : "☀";
    for (const m of MODES) m.redraw && m.redraw();
  }
  document.getElementById("themeBtn").addEventListener("click", () => setTheme(document.body.classList.contains("theme-night") ? "draft" : "night"));
  document.getElementById("linkBtn").addEventListener("click", async () => {
    const url = location.href.split("#")[0] + encodeState(current.id, current.getState ? current.getState() : {});
    try {
      await navigator.clipboard.writeText(url);
      toast("Ссылка на опыт скопирована");
    } catch (e) {
      prompt("Ссылка на опыт:", url);
    }
  });
  document.getElementById("svgBtn").addEventListener("click", () => {
    let svg = current && current.exportSvg && current.exportSvg(SvgContext);
    if (!svg && current && current.exportCanvas) {
      const c = current.exportCanvas(), s = new SvgContext(c.width, c.height);
      s.drawImage(c, 0, 0, c.width, c.height);
      svg = s.toString();
    }
    if (!svg) {
      toast("В этом режиме векторного снимка нет");
      return;
    }
    const a = document.createElement("a");
    a.download = "mundus-orthogonalis-" + current.id + ".svg";
    a.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2e3);
  });
  document.getElementById("pngBtn").addEventListener("click", () => {
    const c = current && current.exportCanvas && current.exportCanvas();
    if (!c) {
      toast("В этом режиме нечего снимать");
      return;
    }
    const a = document.createElement("a");
    a.download = "mundus-orthogonalis-" + current.id + ".png";
    a.href = c.toDataURL("image/png");
    a.click();
  });
  var help = document.getElementById("help");
  document.getElementById("helpBtn").addEventListener("click", () => help.hidden = false);
  help.addEventListener("click", (e) => {
    if (e.target === help || e.target.hasAttribute("data-close")) help.hidden = true;
  });
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") help.hidden = true;
  });
  window.addEventListener("resize", () => current && current.redraw && current.redraw());
  var theme = "night";
  try {
    theme = localStorage.getItem("mo-theme") || "night";
  } catch (e) {
  }
  setTheme(theme);
  var d0 = decodeState(location.hash);
  go(d0.mode || "about", d0.st);
})();
