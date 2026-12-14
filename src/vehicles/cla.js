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
      path("M-3 24 Q421 25 690 29 L659 36 Q462 33 -3 32Z", "#151a24");
      path(
        "M-3 383 Q243 385 409 360 Q442 343 473 243 L636 44",
        "transparent",
        "#222832",
        5,
      );
      path(
        "M213 138 L785 89 Q839 89 844 95 L844 211 691 254 458 211 278 198Z",
        "#53081b",
        "#2f0b16",
        8,
      );
      path("M247 147 L809 100 813 138 673 216 453 183 281 179Z", "#d90d27");
      path("M343 158 L766 125 662 187 470 161Z", "#621125");
      path("M465 188 L665 223 808 157 701 244Z", silver);
      path("M465 229 L559 103", "transparent", ink, 6);
      path(
        "M-2 398 Q544 388 739 434 Q814 461 824 603 L795 578 Q773 457 699 454 Q343 413 -2 420Z",
        "#0c12214d",
      );
      path(
        "M-3 447 L274 451 Q338 450 364 526 L396 583 Q271 559 -3 573Z",
        "#0b12254a",
      );
      path("M617 571 Q721 557 788 525 L773 552 615 589Z", "#9a0c20", ink, 4);
      path(
        "M-4 608 Q252 577 383 610 Q563 652 840 594 L840 800 H-4Z",
        "#181c24",
      );
      for (let i = 0; i < 4; i++)
        path("M" + i * 83 + " 650 l16 0 18 148 -30 0Z", "#0b0d12");
      path(
        "M366 720 Q361 653 418 652 L627 662 Q713 670 733 749 Q693 766 423 747 Q378 743 366 720Z",
        "#06090e",
        "#444a52",
        10,
      );
      path(
        "M394 710 Q391 677 426 677 L625 686 Q669 691 687 722Z",
        "#12151a",
        ink,
        4,
      );
    } else {
      const grille = path(
        "M-4 91 Q277 93 373 116 Q414 127 447 312 Q462 422 335 456 Q196 473 -4 471Z",
        "#060a11",
        "#7d8994",
        9,
      );
      c.save();
      c.clip(grille);
      for (let i = 0; i < 6; i++)
        path("M-5 " + (150 + i * 56) + " l452 5 0 8 -452 -4Z", "#232832");
      for (let j = 0; j < 7; j++) {
        const x = 36 + j * 61;
        c.save();
        c.translate(x, 0);
        path(
          "M-4 90 L8 90 Q" +
            (12 + x * 0.069) +
            " 250 " +
            (0.087 * x + 8) +
            " 477 L" +
            (0.087 * x - 4) +
            " 477Z",
          silver,
        );
        c.restore();
      }
      c.restore();
      path(
        "M457 170 Q588 128 788 67 L844 68 844 178 702 303 505 272Z",
        "#0d1623",
        "#060917",
        10,
      );
      path("M484 177 L838 84 819 159 696 275 521 246Z", "#455365");
      path("M494 185 L614 155 594 238 531 234Z", "#131c2b");
      path("M534 190 L580 178 572 226 543 227Z", silver);
      oval(685, 183, 66, 76, "#1b222e");
      oval(685, 183, 51, 61, silver);
      oval(686, 184, 41, 49, "#132236");
      oval(675, 161, 26, 18, "#92aec4");
      path("M484 187 L506 250 698 285 840 152 706 299 498 269Z", "#d8edfb");
      path(
        "M452 444 Q657 393 771 413 Q838 431 833 645 Q833 715 783 710 L607 693Z",
        ink,
      );
      for (let j = 0; j < 3; j++)
        path(
          "M" +
            (485 + 41 * j) +
            " " +
            (485 + 69 * j) +
            " L796 " +
            (471 + 69 * j) +
            " l7 18 -" +
            (294 - j * 41) +
            " 7Z",
          "#344052",
        );
      oval(695, 560, 16, 20, "#69727e");
      oval(695, 560, 11, 15, "#12171f");
      const intake = path(
        "M-3 514 Q216 516 354 526 Q405 533 509 713 L-3 699Z",
        ink,
      );
      c.save();
      c.clip(intake);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 20; j++) {
          c.strokeStyle = "#364150";
          c.lineWidth = 3;
          c.strokeRect(j * 27 + (i % 2) * 13, 526 + i * 21, 25, 19);
        }
      c.restore();
      path(
        "M-3 706 Q229 700 446 734 Q679 757 839 716 L840 780 0 767Z",
        "#101620",
      );
    }
    c.restore();
  }
  c.save();
  c.translate(0, rear ? 198 : 276);
  c.scale(1, rear ? 1 : 1.39);
  oval(0, 0, rear ? 57 : 114, rear ? 57 : 117, ink);
  emblem(c, 0, 0, rear ? 54 : 106);
  c.restore();
  if (rear) {
    c.font = "bold 35px Arial";
    c.fillStyle = "#ebf4ff";
    c.fillText("CLA 200", -438, 318);
  } else emblem(c, 0, 54, 27);
}
