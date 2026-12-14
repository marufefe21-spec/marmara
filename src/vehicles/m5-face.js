export function roundel(c, x, y, r) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.beginPath();
  c.arc(0, 0, 1, 0, Math.PI * 2);
  c.fillStyle = "#080e19";
  c.fill();
  c.strokeStyle = "#d8e3ef";
  c.lineWidth = 0.061;
  c.stroke();
  for (let j = 0; j < 4; j++) {
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, 0.683, 0, Math.PI / 2);
    c.fillStyle = j % 2 ? "white" : "#1383df";
    c.fill();
    c.rotate(Math.PI / 2);
  }
  c.font = "bold .25px Arial";
  c.textAlign = "center";
  c.fillStyle = "white";
  for (const [i, l] of [..."BMW"].entries()) {
    c.save();
    c.rotate((i - 1) * 0.56);
    c.fillText(l, 0, -0.73);
    c.restore();
  }
  c.restore();
}
export function badge(c, x, y, size) {
  c.save();
  c.translate(x, y);
  c.transform(size, 0, -size * 0.33, size, 0, 0);
  for (const [i, color] of ["#45bafb", "#2340ac", "#f02139"].entries()) {
    c.fillStyle = color;
    c.fillRect(i * 11, -30, 10, 30);
  }
  c.fillStyle = "#f1f7ff";
  c.font = "900 41px Arial";
  c.textAlign = "left";
  c.fillText("M5", 35, 0);
  c.restore();
}
export function panel(c, rear, path, oval, silver) {
  const ink = "#070c14";
  for (const s of [-1, 1]) {
    c.save();
    c.scale(s, 1);
    if (rear) {
      path("M-3 43 H552 L783 29 814 43 571 61 H-3Z", "#09132177");
      path("M-2 492 H388 L519 271 547 83", "transparent", "#101a2d", 5);
      path("M218 115 L836 82 846 203 726 235 293 218Z", "#230818", ink, 9);
      path("M249 127 L840 97 840 129 275 154Z", "#c20c26");
      path("M286 168 L756 148 838 137 840 195 747 219 312 208Z", "#840c24");
      path("M330 167 L757 157 690 186 373 188Z", "#181727");
      path("M520 102 L505 226", "transparent", ink, 7);
      path("M-2 284 H271 L348 318 306 454 H-3Z", "#07192c61");
      path(
        "M-3 613 L281 607 411 552 692 577 804 384 839 382 839 800 H-3Z",
        ink,
      );
      path("M-4 652 L269 650 392 591 421 614 295 694 H-4Z", "#323843");
      path("M793 418 L819 405 767 556 740 574Z", "#ec122c");
      for (let i = 0; i < 3; i++)
        path("M" + (66 + i * 120) + " 680 l25 -12 21 132 h-53Z", "#2d3440");
    } else {
      const kidney = path(
        "M25 166 Q25 144 60 144 L315 130 Q361 129 376 169 L430 313 Q442 348 397 367 L296 413 56 416 25 384Z",
        ink,
        "#121a25",
        17,
      );
      c.save();
      c.clip(kidney);
      for (let i = 0; i < 6; i++)
        path(
          "M-4 " + (164 + i * 47) + " l455 -14 0 18 -455 16Z",
          "#273140",
          "#090f18",
          5,
        );
      path("M25 147 L278 139 76 409 H18Z", "#7890a322");
      c.restore();
      path(
        "M26 384 L26 166 Q26 144 57 144 L320 131 Q357 131 372 169 L426 317 Q436 346 396 364 L296 411 H55",
        "transparent",
        "#adbdce",
        7,
      );
      path("M394 158 L841 65 844 208 692 259 456 259Z", ink, ink, 11);
      path("M427 170 L839 85 840 180 693 239 477 240Z", "#384654");
      for (const x of [524, 683]) {
        oval(x + 29, 182, 53, 47, ink);
        oval(x + 29, 182, 33, 30, silver);
        oval(x + 29, 182, 26, 25, "#172538");
        oval(x + 33, 169, 18, 8, "#7aa2c2");
      }
      path("M-3 457 H352 L542 754 H-3Z", ink);
      for (let j = 0; j < 6; j++)
        path(
          "M-4 " + (485 + j * 43) + " h" + (354 + j * 26) + " l9 12 H-4Z",
          "#293443",
        );
      path("M422 449 L727 359 832 349 828 702 632 741Z", ink);
      path("M483 468 L758 393 698 620Z", "#242c36");
      path("M531 485 L721 433 681 581Z", "#080b12");
      path("M781 369 L812 356 802 666 714 697Z", "#303948");
      path("M-5 733 L424 733 535 704 614 732 839 692 V800 H-5Z", "#0b1019");
      path(
        "M-2 756 H444 L545 733 605 752 830 720",
        "transparent",
        "#475567",
        7,
      );
    }
    c.restore();
  }
  c.save();
  c.translate(0, rear ? 171 : 65);
  c.scale(1, rear ? 1 : 1.18);
  roundel(c, 0, 0, rear ? 49 : 34);
  c.restore();
  badge(c, rear ? 319 : 201, rear ? 284 : 247, rear ? 1.02 : 0.92);
}
export function face({
  outside,
  bumper,
  rear,
  block,
  mesh,
  chrome,
  black,
  beam,
  tail,
  stroke,
  patch,
}) {
  for (const s of [-1, 1]) {
    const point = (x, y, d = 0.009) =>
      bumper(0.5 + (s * x) / 1680, 1 - y / 800, d);
    const line = (x, y, x2, y2, r, m) =>
      stroke(
        outside,
        m,
        (u) => point(x + (x2 - x) * u, y + (y2 - y) * u),
        r,
        12,
      );
    if (rear) {
      line(261, 139, 826, 110, 0.011, tail);
      line(319, 199, 736, 207, 0.009, tail);
      line(736, 207, 834, 177, 0.009, tail);
      // Twin rolled tips on either side of a finned diffuser.
      for (const x of [0.497, 0.633]) {
        const p = point(x * 930, 672, 0.006);
        const ring = (u, v, r, d) => [
          s * x + r * Math.cos(2 * Math.PI * u),
          0.331 + r * Math.sin(2 * Math.PI * u),
          p[2] - 0.045 + (d + 0.021) * v,
        ];
        patch(outside, black, 28, 2, (u, v) => ring(u, v, 0.061, 0.057));
        patch(outside, chrome, 28, 1, (u, v) =>
          ring(u, 1, 0.059 - 0.009 * v, 0.057),
        );
        patch(outside, black, 28, 1, (u, v) => ring(u, 1, 0.05 * v, 0.053));
      }
    } else {
      for (const x of [493, 646]) {
        line(x - 22, 167, x + 15, 232, 0.014, beam);
        line(x + 15, 232, x + 80, 223, 0.011, beam);
      }
      line(27, 165, 27, 380, 0.006, beam);
      line(56, 143, 319, 131, 0.005, beam);
      line(372, 172, 424, 316, 0.005, beam);
      line(54, 416, 293, 411, 0.006, chrome);
      line(3, 762, 435, 762, 0.009, black);
    }
  }
}
