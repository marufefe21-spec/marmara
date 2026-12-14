export function emblem(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  const g = ctx.createLinearGradient(-r, -r, r, r);
  ["#ffffff", "#9baebf", "#ffffff", "#718699", "#f6ffff"].forEach((c, i) =>
    g.addColorStop(i / 4, c),
  );
  ctx.strokeStyle = g;
  ctx.lineWidth = 0.088 * r;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.944, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-0.13 * r, 0.075 * r);
    ctx.lineTo(0, -r * 0.94);
    ctx.lineTo(r * 0.13, 0.075 * r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#526475";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -0.92 * r);
    ctx.lineTo(0.13 * r, 0.074 * r);
    ctx.fill();
    ctx.rotate((Math.PI * 2) / 3);
  }
  ctx.restore();
}

export function claPanel(c, rear, path, oval, silver) {
  const ink = "#0a101a";
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    if (rear) {
      path("M-3 40 Q510 34 838 9 L840 28 Q452 59 -3 51Z", ink);
      path(
        "M0 457 Q262 446 389 421 L469 218 705 34",
        "transparent",
        "#414957",
        5,
      );
      path(
        "M235 196 Q328 127 437 109 L814 66 Q855 66 838 170 L748 226 Q502 222 235 196Z",
        "#60051a",
        "#300b19",
        8,
      );
      path("M301 179 L430 132 821 87 783 158 722 188 439 187Z", "#ed233c");
      path("M349 174 L456 146 785 110 727 163 472 177Z", "#83112b");
      path("M504 189 L721 178 698 202 559 204Z", silver);
      path("M798 113 L756 167 722 175 756 119Z", "#ff916b");
      path("M493 198 L546 93", "transparent", ink, 7);
      path("M615 524 L787 482 778 514 620 544Z", "#ae0924", ink);
      path("M-4 601 L350 595 Q493 608 600 632 L840 551 840 800H-4Z", ink);
      for (let i = 0; i < 4; i++)
        path("M" + i * 94 + " 639 l15 0 23 150 -28 0Z", "#26313b");
      path("M391 659 L734 650 L708 740 L406 745Z", "#11161c", silver, 13);
      path("M543 662 L555 741", "transparent", "#717780", 7);
    } else {
      const mask = path(
        "M-4 94 Q313 89 397 113 Q439 120 409 218 L380 402 Q370 465 280 467 L-4 465Z",
        ink,
        silver,
        11,
      );
      c.save();
      c.clip(mask);
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 11; j++) {
          c.save();
          c.translate(j * 42 + (i % 2) * 21, 117 + i * 37);
          path("M0 -13 L3 -1 12 8 0 4 -12 8 -3 -1Z", "#afbac6");
          c.restore();
        }
      c.restore();
      path("M60 226 L415 228 405 249 53 268Z", silver);
      path("M437 149 L531 105 834 47 805 171 642 221 495 233Z", ink, silver, 7);
      path("M454 149 L529 116 819 65 803 99 540 136 480 170Z", "#f0fdff");
      for (const x of [560, 681]) {
        oval(x, 171 - (x - 560) * 0.22, 45, 38, "#526375");
        oval(x, 171 - (x - 560) * 0.22, 33, 28, "#1e2d39");
        oval(x - 6, 165 - (x - 560) * 0.22, 16, 15, "#c8deef");
      }
      path("M794 143 L820 112 815 138 782 163Z", "#ffb557");
      path("M458 384 L821 289 L825 755 535 704Z", ink);
      for (let j = 0; j < 4; j++)
        path("M518 " + (441 + 61 * j) + " l244 -41 12 14 -232 47Z", "#343f4b");
      path("M-3 537 L383 517 487 708 -3 753Z", ink);
      for (let j = 0; j < 4; j++)
        path("M-3 " + (572 + 37 * j) + " l383 -11 10 10 -393 13Z", "#243039");
      path("M-4 750 L840 699 840 781 -4 800Z", "#161822");
      path("M-1 753 L811 705", "transparent", silver, 9);
    }
    c.restore();
  }
  c.save();
  c.translate(0, rear ? 168 : 246);
  c.scale(1, rear ? 1 : 1.39);
  oval(0, 0, rear ? 57 : 117, rear ? 57 : 117, ink);
  emblem(c, 0, 0, rear ? 54 : 110);
  c.restore();
  if (rear) {
    c.font = "bold 35px Arial";
    c.fillStyle = "#ebf4ff";
    c.fillText("CLA 200", -494, 302);
  } else emblem(c, 0, 54, 27);
}
