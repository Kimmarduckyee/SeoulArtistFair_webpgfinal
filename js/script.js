$(document).ready(function () {
  // =========================================
  // 1. 눈 깜빡임 애니메이션 (4초 대기 후 1 -> 2 -> 3 -> 2 -> 1)
  // =========================================
  const blinkSequence = [
    { src: "./assets/ticket_left_1.png", delay: 4000 },
    { src: "./assets/ticket_left_2.png", delay: 90 },
    { src: "./assets/ticket_left_3.png", delay: 110 },
    { src: "./assets/ticket_left_2.png", delay: 90 },
  ];

  blinkSequence.forEach((frame) => {
    const img = new Image();
    img.src = frame.src;
  });

  // 브로슈어 이미지 프리로드
  ["./assets/cover.png", "./assets/page12.png", "./assets/page34.png"].forEach(
    (src) => {
      const img = new Image();
      img.src = src;
    },
  );

  let step = 0;
  function playBlink() {
    const current = blinkSequence[step];
    $(".ticket_left").attr("src", current.src);
    step = (step + 1) % blinkSequence.length;
    setTimeout(playBlink, current.delay);
  }
  playBlink();

  // =========================================
  // 2. 커스텀 마우스 포인터 & 패럴랙스 + 부드러운 화면 줌 루프
  // =========================================
  const $cursor = $(".custom-cursor");
  const $shakeStage = $(".shake-stage");
  let mouseX = 0;
  let mouseY = 0;
  let currentX = 0;
  let currentY = 0;

  let targetZoom = 1;
  let currentZoom = 1;

  $(document).on("mousemove", function (e) {
    $cursor.show().css({
      left: e.clientX + "px",
      top: e.clientY + "px",
    });

    mouseX = e.clientX / window.innerWidth - 0.5;
    mouseY = e.clientY / window.innerHeight - 0.5;
  });

  $(document).on("mouseleave", function () {
    $cursor.hide();
  });

  function animateStage() {
    currentX += (mouseX - currentX) * 0.08;
    currentY += (mouseY - currentY) * 0.08;

    $(".parallax-wrap").each(function () {
      const speed = parseFloat($(this).data("speed")) || 10;
      const moveX = -currentX * speed;
      const moveY = -currentY * speed;
      $(this).css("transform", `translate3d(${moveX}px, ${moveY}px, 0)`);
    });

    currentZoom += (targetZoom - currentZoom) * 0.12;
    $shakeStage.css("--zoom", currentZoom.toFixed(4));

    requestAnimationFrame(animateStage);
  }
  animateStage();

  // =========================================
  // 3. 티켓 드래그 뜯기(줌 연출) + 덜렁덜렁 + 종이꽃가루 + 도장 + 퇴장
  // =========================================
  const $rightBox = $(".ticket_right_box");
  const $rightBack = $(".ticket_right_back");
  const $leftTicket = $(".ticket_left");
  const $leftBack = $(".ticket_left_back");

  let isDragging = false;
  let isTorn = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let baseProgress = 0;
  let currentProgress = 0;
  let dangleAnimId = null;

  function applyTearTransform(progress, extraDeg = 0) {
    const rotDeg = progress * 28 + extraDeg;
    const txVw = progress * 1.6;
    const tyVh = progress * 2.0;

    $rightBox.css({
      "--rot": `${rotDeg}deg`,
      "--tx": `${txVw}vw`,
      "--ty": `${tyVh}vh`,
    });

    $rightBack.css({
      "--rot": `${rotDeg * 1.08}deg`,
      "--tx": `${txVw * 1.15}vw`,
      "--ty": `${tyVh * 1.15}vh`,
    });
  }

  function triggerStampShake(intensity = 4.5) {
    const sx = (Math.random() - 0.5) * 2 * intensity;
    const sy = (Math.random() - 0.5) * 2 * intensity;
    $shakeStage.css({
      "--shake-x": `${sx.toFixed(1)}px`,
      "--shake-y": `${sy.toFixed(1)}px`,
    });
  }

  function resetShake() {
    $shakeStage.css({
      "--shake-x": "0px",
      "--shake-y": "0px",
    });
  }

  function startDangle(restingProgress) {
    if (dangleAnimId) cancelAnimationFrame(dangleAnimId);
    const startTime = performance.now();

    function dangleLoop(now) {
      if (isDragging || isTorn) return;
      const elapsed = (now - startTime) / 1000;

      const swingDecay =
        Math.sin(elapsed * 13) * 5.5 * Math.exp(-elapsed * 2.4);
      const gentleSway = Math.sin(elapsed * 2.6) * (1.2 * restingProgress);

      applyTearTransform(restingProgress, swingDecay + gentleSway);
      dangleAnimId = requestAnimationFrame(dangleLoop);
    }

    dangleAnimId = requestAnimationFrame(dangleLoop);
  }

  $rightBox.on("mousedown touchstart", function (e) {
    if (isTorn) return;
    e.preventDefault();

    if (dangleAnimId) {
      cancelAnimationFrame(dangleAnimId);
      dangleAnimId = null;
    }

    isDragging = true;
    const point = e.type === "touchstart" ? e.originalEvent.touches[0] : e;
    dragStartX = point.clientX;
    dragStartY = point.clientY;
  });

  $(document).on("mousemove touchmove", function (e) {
    if (!isDragging || isTorn) return;

    const point = e.type === "touchmove" ? e.originalEvent.touches[0] : e;
    const dx = point.clientX - dragStartX;
    const dy = point.clientY - dragStartY;

    const pullPixels = Math.max(0, dx * 0.7 + dy * 0.85);
    const maxPull = window.innerWidth * 0.13;

    currentProgress = Math.min(1, baseProgress + pullPixels / maxPull);
    applyTearTransform(currentProgress);

    targetZoom = 1 + currentProgress * 0.09;

    if (currentProgress >= 1) {
      isDragging = false;
      completeTearSequence();
    }
  });

  $(document).on("mouseup touchend", function () {
    if (!isDragging || isTorn) return;
    isDragging = false;

    if (currentProgress > 0.03 && currentProgress < 1) {
      baseProgress = currentProgress;
      startDangle(baseProgress);
    }
  });

  // =========================================
  // 4. 절취선 종이꽃가루 연출
  // =========================================
  function spawnTearConfetti() {
    const $layer = $(".confetti-layer");
    const rect = $rightBox[0].getBoundingClientRect();
    const seamX = rect.left;
    const seamTop = rect.top + rect.height * 0.1;
    const seamHeight = rect.height * 0.8;

    const colors = [
      "#ea509a",
      "#67d2ff",
      "#fbebc3",
      "#ff9ecd",
      "#ffffff",
      "#ffe066",
    ];
    const pieceCount = 42;

    for (let i = 0; i < pieceCount; i++) {
      const $piece = $('<div class="confetti-piece"></div>');
      const startX = seamX + (Math.random() - 0.5) * 14;
      const startY = seamTop + Math.random() * seamHeight;
      const color = colors[Math.floor(Math.random() * colors.length)];
      const sizeW = 6 + Math.random() * 6;
      const sizeH = 4 + Math.random() * 5;

      $piece.css({
        left: `${startX}px`,
        top: `${startY}px`,
        width: `${sizeW}px`,
        height: `${sizeH}px`,
        backgroundColor: color,
      });

      $layer.append($piece);

      const vx = (Math.random() - 0.5) * 260;
      const vy = -60 - Math.random() * 140;
      const gravity = 320 + Math.random() * 140;
      const rotSpeed = (Math.random() - 0.5) * 720;
      const duration = 1.2 + Math.random() * 0.6;
      const born = performance.now();

      function animatePiece(now) {
        const t = (now - born) / 1000;
        if (t >= duration) {
          $piece.remove();
          return;
        }

        const x = vx * t + Math.sin(t * 9 + i) * 12;
        const y = vy * t + 0.5 * gravity * t * t;
        const rot = rotSpeed * t;
        const opacity =
          t > duration * 0.65
            ? 1 - (t - duration * 0.65) / (duration * 0.35)
            : 1;

        $piece.css({
          transform: `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg)`,
          opacity: opacity,
        });

        requestAnimationFrame(animatePiece);
      }

      requestAnimationFrame(animatePiece);
    }
  }

  // =========================================
  // 5. 완전히 뜯어진 후 전체 시퀀스 실행
  // =========================================
  function completeTearSequence() {
    if (isTorn) return;
    isTorn = true;

    targetZoom = 1;

    $(".tearplease").css("opacity", "0");
    spawnTearConfetti();

    $leftTicket.addClass("ticket-aligning").css({
      "--tx": "-2vw",
      "--ty": "0vh",
    });
    $leftBack.addClass("ticket-aligning").css({
      "--tx": "-2vw",
      "--ty": "0vh",
    });

    $rightBox.addClass("ticket-aligning").css({
      "--tx": "3vw",
      "--ty": "0vh",
      "--rot": "0deg",
    });
    $rightBack.addClass("ticket-aligning").css({
      "--tx": "3vw",
      "--ty": "0vh",
      "--rot": "0deg",
    });

    setTimeout(function () {
      $(".stamp").addClass("stamped");

      triggerStampShake(5);
      setTimeout(() => triggerStampShake(3), 45);
      setTimeout(resetShake, 100);
    }, 450);

    setTimeout(function () {
      $leftTicket.addClass("ticket-exit-down");
      $leftBack.addClass("ticket-exit-down");
      $rightBox.addClass("ticket-exit-down");
      $rightBack.addClass("ticket-exit-down");

      setTimeout(function () {
        $(".date").addClass("exit-down");
      }, 250);

      // 티켓과 날짜가 완전히 내려간 뒤(2.8초 후) 표지가 올라옴
      setTimeout(function () {
        startBookEntranceSequence();
      }, 2800);
    }, 2050);
  }

  // =========================================
  // 6. 책 표지(cover.png) 등장 -> 1.5초 후 자동 펼침 -> COVER / PAGE 1-2 / PAGE 3-4 전환
  // =========================================
  const $bookStage = $("#bookStage");
  const $sheetCover = $("#sheetCover");
  const $sheetInner = $("#sheetInner");
  const $bookControls = $("#bookControls");
  const $btnPrev = $("#btnPrevPage");
  const $btnNext = $("#btnNextPage");
  const $pageIndicator = $("#pageIndicator");

  let bookReady = false;
  // 0 = COVER (닫힘), 1 = PAGE 1-2, 2 = PAGE 3-4
  let currentState = 0;
  let hideTimer = null;

  // 드래그 상태
  let activeDragSheet = null; // "cover" | "inner" | null
  let pageDragStartX = 0;
  let pageDragMoved = false;
  let coverAngle = 0; // 0deg(닫힘) ~ -180deg(열림)
  let innerAngle = 0; // 0deg(2p) ~ -180deg(3p)

  // 표지 장(Sheet 1) 각도 제어 (정지 시 Z=0px로 모든 페이지 크기·높이 통일)
  function setCoverAngle(deg, smooth = false) {
    coverAngle = Math.max(-180, Math.min(0, deg));
    const progress = Math.abs(coverAngle) / 180;
    const midPeak = Math.sin(progress * Math.PI);
    const stageTx = -75 + 25 * progress;
    const zDepth = midPeak * 28;

    if (smooth) {
      $sheetCover.addClass("smooth-turn");
      $bookStage.addClass("smooth-stage");
    } else {
      $sheetCover.removeClass("smooth-turn");
      $bookStage.removeClass("smooth-stage");
    }

    $bookStage.css("--book-tx", `${stageTx.toFixed(2)}%`);
    $sheetCover.css({
      visibility: "visible",
      "z-index": 20,
      transform: `translateZ(${zDepth.toFixed(2)}px) rotateY(${coverAngle}deg)`,
      "--fold-shadow": midPeak.toFixed(3),
      "--fold-light": midPeak.toFixed(3),
    });

    $sheetInner.css({
      "z-index": 5,
      transform: "translateZ(0px) rotateY(0deg)",
    });

    if (progress > 0.5) {
      $bookStage.addClass("is-spread");
    } else {
      $bookStage.removeClass("is-spread");
    }
  }

  // 내지 장(Sheet 2: Page 2 <-> Page 3) 각도 제어 (정지 시 Z=0px로 좌우 페이지 높이 100% 일치)
  function setInnerAngle(deg, smooth = false) {
    innerAngle = Math.max(-180, Math.min(0, deg));
    const progress = Math.abs(innerAngle) / 180;
    const midPeak = Math.sin(progress * Math.PI);
    const zDepth = midPeak * 28;

    if (smooth) {
      $sheetInner.addClass("smooth-turn");
    } else {
      $sheetInner.removeClass("smooth-turn");
    }

    $sheetCover.css({
      "z-index": 5,
      transform: "translateZ(0px) rotateY(-180deg)",
    });

    $sheetInner.css({
      visibility: "visible",
      "z-index": 25,
      transform: `translateZ(${zDepth.toFixed(2)}px) rotateY(${innerAngle}deg)`,
      "--fold-shadow": midPeak.toFixed(3),
      "--fold-light": midPeak.toFixed(3),
    });
  }

  // 우측 컨트롤 바 문구 및 버튼 활성화 동기화
  function updateBookControls(state) {
    if (state === 0) {
      $pageIndicator.text("COVER");
      $btnPrev.text("◀ COVER").prop("disabled", true);
      $btnNext.text("PAGE 1-2 ▶").prop("disabled", false);
    } else if (state === 1) {
      $pageIndicator.text("PAGE 1 - 2");
      $btnPrev.text("◀ COVER").prop("disabled", false);
      $btnNext.text("PAGE 3-4 ▶").prop("disabled", false);
    } else if (state === 2) {
      $pageIndicator.text("PAGE 3 - 4");
      $btnPrev.text("◀ PAGE 1-2").prop("disabled", false);
      $btnNext.text("PAGE 3-4 ▶").prop("disabled", true);
    }
  }

  // 특정 상태로 확정 전환 (0: COVER, 1: PAGE 1-2, 2: PAGE 3-4)
  function goToBookState(targetState) {
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }

    currentState = targetState;
    updateBookControls(targetState);

    if (targetState === 0) {
      $sheetCover.css("visibility", "visible");
      setCoverAngle(0, true);

      hideTimer = setTimeout(() => {
        if (currentState === 0 && !activeDragSheet) {
          $sheetInner.css("visibility", "hidden");
        }
      }, 1020);
    } else if (targetState === 1) {
      $sheetCover.css("visibility", "visible");
      $sheetInner.css("visibility", "visible");

      if (Math.abs(innerAngle) > 1) {
        setInnerAngle(0, true);
      } else {
        setCoverAngle(-180, true);
      }
    } else if (targetState === 2) {
      $sheetInner.css("visibility", "visible");
      setInnerAngle(-180, true);

      hideTimer = setTimeout(() => {
        if (currentState === 2 && !activeDragSheet) {
          $sheetCover.css("visibility", "hidden");
        }
      }, 1020);
    }
  }

  // 초기 등장 시퀀스
  function startBookEntranceSequence() {
    $sheetCover.css({
      visibility: "visible",
      "z-index": 20,
      transform: "translateZ(0px) rotateY(0deg)",
    });
    $sheetInner.css({
      visibility: "hidden",
      "z-index": 5,
      transform: "translateZ(0px) rotateY(0deg)",
    });

    // 1) 닫힌 표지가 아래에서 중앙으로 올라옴 (1.15초 소요)
    $bookStage
      .addClass("is-active smooth-stage")
      .css({ "--book-tx": "-75%", "--book-ty": "-50%" });

    // 2) 표지가 다 올라온 시점(1.15초) + 1.5초 뒤(= 2.65초 후) 오른쪽으로 이동하며 Page 1-2로 펼쳐짐
    setTimeout(function () {
      goToBookState(1);

      setTimeout(function () {
        bookReady = true;
        $bookControls.addClass("visible");
      }, 1050);
    }, 2650);
  }

  // 우측 세로 버튼 클릭 이벤트
  $btnPrev.on("click", function () {
    if (!bookReady) return;
    if (currentState > 0) goToBookState(currentState - 1);
  });

  $btnNext.on("click", function () {
    if (!bookReady) return;
    if (currentState < 2) goToBookState(currentState + 1);
  });

  // 키보드 좌우 화살표 지원
  $(document).on("keydown", function (e) {
    if (!bookReady) return;
    if (e.key === "ArrowRight" && currentState < 2) {
      goToBookState(currentState + 1);
    } else if (e.key === "ArrowLeft" && currentState > 0) {
      goToBookState(currentState - 1);
    }
  });

  // =========================================
  // 7. 책 스테이지 좌/우 영역 기반 드래그 & 클릭 넘김
  // =========================================
  $bookStage.on("mousemove", function (e) {
    if (!bookReady || activeDragSheet) return;
    const rect = this.getBoundingClientRect();
    const isRightHalf = e.clientX >= rect.left + rect.width / 2;

    if (isRightHalf && currentState < 2) {
      $bookStage.addClass("hover-right").removeClass("hover-left");
    } else if (!isRightHalf && currentState > 0) {
      $bookStage.addClass("hover-left").removeClass("hover-right");
    } else {
      $bookStage.removeClass("hover-right hover-left");
    }
  });

  $bookStage.on("mouseleave", function () {
    $bookStage.removeClass("hover-right hover-left");
  });

  $bookStage.on("mousedown touchstart", function (e) {
    if (!bookReady) return;
    e.preventDefault();

    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }

    const point = e.type === "touchstart" ? e.originalEvent.touches[0] : e;
    const rect = this.getBoundingClientRect();
    const isRightHalf = point.clientX >= rect.left + rect.width / 2;

    if (currentState === 0) {
      activeDragSheet = "cover";
      $sheetInner.css("visibility", "visible");
    } else if (currentState === 1) {
      if (isRightHalf) {
        activeDragSheet = "inner";
      } else {
        activeDragSheet = "cover";
      }
    } else if (currentState === 2) {
      if (!isRightHalf) {
        activeDragSheet = "inner";
        $sheetCover.css("visibility", "visible");
      } else {
        return;
      }
    }

    pageDragMoved = false;
    pageDragStartX = point.clientX;
    $sheetCover.removeClass("smooth-turn");
    $sheetInner.removeClass("smooth-turn");
    $bookStage.removeClass("smooth-stage hover-right hover-left");
  });

  $(document).on("mousemove touchmove", function (e) {
    if (!activeDragSheet || !bookReady) return;

    const point = e.type === "touchmove" ? e.originalEvent.touches[0] : e;
    const dx = point.clientX - pageDragStartX;
    if (Math.abs(dx) > 6) pageDragMoved = true;

    const pageWidth = ($bookStage.outerWidth() || 700) / 2;

    if (activeDragSheet === "cover") {
      if (currentState === 0) {
        const ratio = Math.max(0, Math.min(1, -dx / (pageWidth * 1.1)));
        setCoverAngle(-180 * ratio, false);
      } else if (currentState === 1) {
        const ratio = Math.max(0, Math.min(1, dx / (pageWidth * 1.1)));
        setCoverAngle(-180 + 180 * ratio, false);
      }
    } else if (activeDragSheet === "inner") {
      if (currentState === 1) {
        const ratio = Math.max(0, Math.min(1, -dx / (pageWidth * 1.1)));
        setInnerAngle(-180 * ratio, false);
      } else if (currentState === 2) {
        const ratio = Math.max(0, Math.min(1, dx / (pageWidth * 1.1)));
        setInnerAngle(-180 + 180 * ratio, false);
      }
    }
  });

  $(document).on("mouseup touchend", function () {
    if (!activeDragSheet) return;
    const sheet = activeDragSheet;
    activeDragSheet = null;

    if (sheet === "cover") {
      if (!pageDragMoved) {
        goToBookState(currentState === 0 ? 1 : 0);
        return;
      }

      if (currentState === 0) {
        goToBookState(coverAngle <= -45 ? 1 : 0);
      } else {
        goToBookState(coverAngle >= -135 ? 0 : 1);
      }
    } else if (sheet === "inner") {
      if (!pageDragMoved) {
        goToBookState(currentState === 1 ? 2 : 1);
        return;
      }

      if (currentState === 1) {
        goToBookState(innerAngle <= -45 ? 2 : 1);
      } else {
        goToBookState(innerAngle >= -135 ? 1 : 2);
      }
    }
  });
});
