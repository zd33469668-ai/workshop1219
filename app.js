/**
 * 서울상수초등학교 · AI·에듀테크 활용 약속
 * 순수 JavaScript 앱 로직 (app.js)
 *
 * - React, 빌드 도구, 외부 서버, API 키를 사용하지 않습니다.
 * - 이름, 서명, 진행 상황은 어디에도 저장하거나 전송하지 않습니다.
 *   (localStorage / sessionStorage / cookie / fetch 미사용)
 */

(function () {
  "use strict";

  const DATA = window.APP_DATA;
  const STAGE_WIDTH = 1280;
  const STAGE_HEIGHT = 800;

  // 메모리 전용 상태 (새로고침하거나 창을 닫으면 모두 초기화됩니다)
  const state = {
    view: "start", // start | hub | gallery | mission-gallery | comic | description | mission | promises | badge | loading | certificate
    currentValueIndex: 0,
    checkedPromises: createInitialPromiseChecks(),
    earnedBadges: createInitialBadgeState(),
    missionAnswers: {}, // { [valueId]: choiceIndex }
    missionOrder: {}, // { [valueId]: number[] | Array<number|null> }
    missionWrong: {}, // { [valueId]: boolean }
    missionReturnView: "description", // description | mission-gallery
    galleryMissionStore: {
      missionAnswers: {},
      missionOrder: {},
      missionWrong: {},
    },
    missionShakeKey: "", // "${valueId}:${choiceIndex}" when wrong answer clicked
    suppressDropClick: false,
    studentName: "",
    signatureDataUrl: "",
    signatureHasInk: false,
    loadingProgress: 0,
    loadingTimer: null,
    comicPanelIndex: 0,
    comicReturnView: "description", // description | gallery
    comicTimer: null,
    comicAudio: null,
    soundEnabled: true,
    toastTimer: null,
    validationError: "",
    errorField: "", // "" | "name" | "sig" | "both"
  };

  function getMissionStore() {
    return state.missionReturnView === "mission-gallery"
      ? state.galleryMissionStore
      : state;
  }

  function createInitialPromiseChecks() {
    const map = {};
    DATA.values.forEach((value) => {
      map[value.id] = value.promises.map(() => false);
    });
    return map;
  }

  function createInitialBadgeState() {
    const map = {};
    DATA.values.forEach((value) => {
      map[value.id] = false;
    });
    return map;
  }

  // DOM 참조
  const stageEl = document.getElementById("stage");
  const screenRoot = document.getElementById("screen-root");
  const taskbarEl = document.getElementById("taskbar");
  const toastEl = document.getElementById("toast");
  const soundBtnEl = document.getElementById("global-sound-btn");

  // ---------- 초기화 ----------

  function applyThemeFromData() {
    if (!DATA.theme) return;
    const root = document.documentElement;
    const mapping = {
      "--desktop-bg": DATA.theme.desktopBg,
      "--desktop-grid": DATA.theme.desktopGrid,
      "--ink": DATA.theme.ink,
      "--accent": DATA.theme.accent,
      "--title-blue": DATA.theme.titleBlue,
      "--title-yellow": DATA.theme.titleYellow,
      "--title-mint": DATA.theme.titleMint,
      "--title-lilac": DATA.theme.titleLilac,
      "--title-peach": DATA.theme.titlePeach,
    };
    Object.keys(mapping).forEach((key) => {
      if (mapping[key]) root.style.setProperty(key, mapping[key]);
    });
  }

  function updateStageScale() {
    const pad = 16;
    const availW = Math.max(320, window.innerWidth - pad);
    const availH = Math.max(240, window.innerHeight - pad);
    const scale = Math.min(availW / STAGE_WIDTH, availH / STAGE_HEIGHT, 1.35);
    stageEl.style.setProperty("--stage-scale", String(scale));
  }

  // ---------- 유틸리티 ----------

  function escapeHtml(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function hasComic(value) {
    return Boolean(
      value.comic &&
        value.comic.enabled &&
        Array.isArray(value.comic.panels) &&
        value.comic.panels.length > 0 &&
        value.comic.panels.some((p) => p && p.image)
    );
  }

  function hasMission(value) {
    return Boolean(
      value.mission &&
        value.mission.enabled &&
        (value.mission.question || value.mission.title || value.mission.instruction) &&
        Array.isArray(value.mission.choices) &&
        value.mission.choices.length > 0
    );
  }

  function getActiveSteps(value) {
    const steps = [];
    if (hasComic(value)) steps.push("comic");
    steps.push("description");
    if (hasMission(value)) steps.push("mission");
    steps.push("promises");
    steps.push("badge");
    return steps;
  }

  function getStepLabel(step) {
    const labels = {
      comic: "만화",
      description: "설명",
      mission: "미션",
      promises: "약속",
      badge: "배지",
    };
    return labels[step] || step;
  }

  function getEarnedCount() {
    return DATA.values.filter((v) => state.earnedBadges[v.id]).length;
  }

  function allBadgesEarned() {
    return getEarnedCount() === DATA.values.length;
  }

  function formatKoreanDate(date) {
    const d = date || new Date();
    return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
  }

  function showToast(message) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    state.toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  function stopLoadingTimer() {
    if (state.loadingTimer) {
      clearInterval(state.loadingTimer);
      state.loadingTimer = null;
    }
  }

  function stopComicTimer() {
    if (state.comicTimer) {
      clearTimeout(state.comicTimer);
      state.comicTimer = null;
    }
  }

  function stopComicAudio() {
    if (state.comicAudio) {
      try {
        state.comicAudio.onended = null;
        state.comicAudio.onerror = null;
        state.comicAudio.onloadedmetadata = null;
        state.comicAudio.pause();
        state.comicAudio.currentTime = 0;
      } catch (_) {}
      state.comicAudio = null;
    }
  }

  function updateSoundButton() {
    if (!soundBtnEl) return;
    soundBtnEl.setAttribute("aria-pressed", state.soundEnabled ? "true" : "false");
    soundBtnEl.setAttribute(
      "aria-label",
      state.soundEnabled ? "소리 켜짐 (눌러서 끄기)" : "소리 꺼짐 (눌러서 켜기)"
    );
    soundBtnEl.classList.toggle("is-off", !state.soundEnabled);
    soundBtnEl.textContent = state.soundEnabled ? "🔊 소리 켜짐" : "🔇 소리 꺼짐";
  }

  function setComicProgressDuration(durationMs) {
    const fill = screenRoot.querySelector(".comic-progress__seg.is-active .comic-progress__fill");
    if (!fill) return;
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      fill.style.animation = "none";
      fill.style.transform = "scaleX(1)";
      return;
    }
    fill.style.animation = "none";
    void fill.offsetWidth;
    fill.style.animation = `comic-bar-fill ${durationMs}ms linear forwards`;
  }

  function getComicPanels(value) {
    if (!value || !value.comic || !Array.isArray(value.comic.panels)) return [];
    return value.comic.panels.filter((p) => p && p.image).slice(0, 4);
  }

  function advanceComicPanel(panels) {
    stopComicTimer();
    stopComicAudio();
    if (state.view !== "comic") return;
    if (state.comicPanelIndex < panels.length - 1) {
      state.comicPanelIndex += 1;
      render();
    } else {
      navigate(state.comicReturnView || "description");
    }
  }

  function scheduleComicTimer(panels, durationMs) {
    stopComicTimer();
    setComicProgressDuration(durationMs);
    state.comicTimer = setTimeout(() => {
      advanceComicPanel(panels);
    }, durationMs);
  }

  function startComicPlayback(value) {
    stopComicTimer();
    stopComicAudio();
    const panels = getComicPanels(value);
    if (panels.length === 0) {
      navigate("description");
      return;
    }
    const durationMs =
      value.comic && Number(value.comic.durationMs) > 0
        ? Number(value.comic.durationMs)
        : 5000;
    const panel = panels[state.comicPanelIndex];

    if (!state.soundEnabled || !panel || !panel.audio) {
      scheduleComicTimer(panels, durationMs);
      return;
    }

    if (typeof Audio === "undefined") {
      scheduleComicTimer(panels, durationMs);
      return;
    }

    let settled = false;
    const audio = new Audio(panel.audio);
    state.comicAudio = audio;

    const fallbackToTimer = () => {
      if (settled || state.view !== "comic" || state.comicAudio !== audio) return;
      settled = true;
      stopComicAudio();
      scheduleComicTimer(panels, durationMs);
    };

    audio.onloadedmetadata = () => {
      if (settled || state.view !== "comic" || state.comicAudio !== audio) return;
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setComicProgressDuration(Math.round(audio.duration * 1000) + 450);
      }
    };

    audio.onended = () => {
      if (settled || state.view !== "comic" || state.comicAudio !== audio) return;
      settled = true;
      state.comicAudio = null;
      stopComicTimer();
      state.comicTimer = setTimeout(() => {
        advanceComicPanel(panels);
      }, 450);
    };

    audio.onerror = fallbackToTimer;

    try {
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(fallbackToTimer);
      }
    } catch (_) {
      fallbackToTimer();
    }
  }

  // ---------- 공통 조각 렌더러 ----------

  function renderAiCredit(show) {
    if (!show) return "";
    return `<p class="ai-credit">${escapeHtml(DATA.aiCreditText || "생성형 AI로 제작")}</p>`;
  }

  function renderEmblem(sizeClass) {
    const emb = DATA.schoolEmblem || { image: "", label: "교표", alt: "교표" };
    const cls = ["emblem-box", sizeClass || "", emb.image ? "emblem-box--has-img" : ""]
      .filter(Boolean)
      .join(" ");
    if (emb.image) {
      return `
        <div class="${cls}">
          <img src="${escapeHtml(emb.image)}" alt="${escapeHtml(emb.alt || emb.label)}" />
        </div>
      `;
    }
    return `
      <div class="${cls}" aria-label="${escapeHtml(emb.alt || emb.label)}">
        <span class="emblem-box__label">${escapeHtml(emb.label || "교표")}</span>
      </div>
    `;
  }

  function renderBadgeSlot(value, extraClass, earnedOverride) {
    const isEarned =
      typeof earnedOverride === "boolean"
        ? earnedOverride
        : Boolean(state.earnedBadges[value.id]);
    const badge = value.badge || { image: "", label: value.name + " 배지" };
    const hasImg = Boolean(badge.image);
    const bgStyle =
      isEarned && !hasImg ? `style="background:${escapeHtml(value.tintColor)};"` : "";
    const statusClass = isEarned ? "is-earned" : "is-locked";
    const imgClass = hasImg ? "badge-slot--img" : "";
    const ariaState = isEarned ? "획득함" : "아직 얻지 못함";

    let inner = "";
    if (hasImg) {
      inner = `<img src="${escapeHtml(badge.image)}" alt="${escapeHtml(
        badge.alt || badge.label
      )}" />`;
    } else {
      inner = `<span class="badge-slot__name">${escapeHtml(badge.label)}</span>`;
    }

    return `
      <div class="badge-slot ${statusClass} ${imgClass} ${extraClass || ""}" ${bgStyle} aria-label="${escapeHtml(
        badge.label
      )} (${ariaState})">
        ${inner}
      </div>
    `;
  }

  function renderBadgeCredit() {
    const anyAiBadge = DATA.values.some(
      (v) => v.badge && v.badge.image && v.badge.aiGenerated
    );
    if (!anyAiBadge) return "";
    return `<p class="ai-credit">${escapeHtml(
      DATA.badgeAiCreditText || "배지 그림: 생성형 AI로 제작"
    )}</p>`;
  }

  function valueAccentStyle(value) {
    return `data-value="${escapeHtml(
      value.id
    )}" style="--value-accent:${escapeHtml(value.accentColor)};--value-accent-text:${escapeHtml(
      value.accentTextColor || "#FFFFFF"
    )};--value-tint:${escapeHtml(value.tintColor)};"`;
  }

  function renderTitlebar(title, bgColor, closeToHub) {
    const bgStyle = bgColor ? `style="background:${escapeHtml(bgColor)};"` : "";
    const closeEl = closeToHub
      ? `<button type="button" class="win-ctrl" data-action="go-hub" aria-label="가치 목록으로 돌아가기">×</button>`
      : `<span class="win-ctrl" aria-hidden="true">×</span>`;

    return `
      <div class="y2k-titlebar" ${bgStyle}>
        <span class="y2k-titlebar-text">${escapeHtml(title)}</span>
        <div class="y2k-titlebar-controls">
          <span class="win-ctrl" aria-hidden="true">_</span>
          <span class="win-ctrl" aria-hidden="true">□</span>
          ${closeEl}
        </div>
      </div>
    `;
  }

  function renderSparkles(positions) {
    return positions
      .map(
        (p) =>
          `<span class="sparkle ${p.size || ""} ${p.color || ""} ${
            p.anim ? "sparkle--anim" : ""
          }" style="${p.style}" aria-hidden="true"></span>`
      )
      .join("");
  }

  function renderStepBar(value, activeStep) {
    const steps = getActiveSteps(value);
    const activeIndex = steps.indexOf(activeStep);
    const crumbs = steps
      .map((step, idx) => {
        const cls =
          idx === activeIndex
            ? "step-crumb is-active"
            : idx < activeIndex
              ? "step-crumb is-done"
              : "step-crumb";
        return `<span class="${cls}">${idx + 1}. ${escapeHtml(getStepLabel(step))}</span>`;
      })
      .join('<span aria-hidden="true">›</span>');

    return `
      <div class="step-bar">
        <h2 class="step-value-label">${value.order}. ${escapeHtml(value.name)}</h2>
        <div class="step-crumbs" aria-label="진행 단계">${crumbs}</div>
      </div>
    `;
  }

  // ---------- 하단 작업 표시줄 ----------

  function renderTaskbar() {
    const earnedCount = getEarnedCount();
    let locationText = `${DATA.schoolName} · ${DATA.appTitle}`;
    if (state.view === "hub") {
      locationText = `가치 고르기 (${earnedCount}/${DATA.values.length})`;
    } else if (state.view === "mission" && state.missionReturnView === "mission-gallery") {
      const value = DATA.values[state.currentValueIndex];
      locationText = `${value.name} · 미션 체험`;
    } else if (
      state.view === "comic" ||
      state.view === "description" ||
      state.view === "mission" ||
      state.view === "promises" ||
      state.view === "badge"
    ) {
      const value = DATA.values[state.currentValueIndex];
      locationText = `${value.name} · ${getStepLabel(state.view)}`;
    } else if (state.view === "gallery") {
      locationText = "만화 모아보기";
    } else if (state.view === "mission-gallery") {
      locationText = "미션 모아보기";
    } else if (state.view === "loading") {
      locationText = "다짐서 준비 중";
    } else if (state.view === "certificate") {
      locationText = "다짐서 완성";
    }

    const isComicPlaying = state.view === "comic";
    const trayButtons = DATA.values
      .map((value, idx) => {
        const earned = Boolean(state.earnedBadges[value.id]);
        const bgStyle = earned ? `style="background:${escapeHtml(value.tintColor)};"` : "";
        const img =
          value.badge && value.badge.image
            ? `<img src="${escapeHtml(value.badge.image)}" alt="" />`
            : "";
        return `
          <button
            type="button"
            class="tray-badge-btn ${earned ? "is-earned" : "is-locked"}"
            ${bgStyle}
            data-action="open-value"
            data-index="${idx}"
            title="${escapeHtml(value.name)} (${earned ? "획득함" : "미획득"})"
            ${isComicPlaying ? "disabled" : ""}
          >
            ${img}
            <span>${escapeHtml(value.name)}</span>
          </button>
        `;
      })
      .join("");

    taskbarEl.innerHTML = `
      <div class="taskbar-left">
        <button type="button" class="y2k-btn taskbar-start-btn" data-action="go-start">
          처음으로
        </button>
        <span class="taskbar-location">${escapeHtml(locationText)}</span>
      </div>
      <div class="taskbar-badges" aria-label="모은 배지 ${earnedCount}개">
        <span class="taskbar-badges-label">배지 ${earnedCount}/5</span>
        ${trayButtons}
      </div>
    `;
  }

  // ---------- 개별 화면 렌더러 ----------

  function renderStartScreen() {
    const badgePreviews = DATA.values
      .map(
        (v) => `
          <div class="start-badge-unit">
            ${renderBadgeSlot(v, "start-badge-item", true)}
            <span
              class="start-badge-name"
              style="background:${escapeHtml(v.accentColor)};color:${escapeHtml(
                v.accentTextColor || "#FFFFFF"
              )};"
            >${escapeHtml(v.name)}</span>
          </div>
        `
      )
      .join("");

    const sparkles = renderSparkles([
      { size: "sparkle--lg", color: "sparkle--yellow", anim: true, style: "top: 96px; left: 66px;" },
      { size: "sparkle--sm", anim: true, style: "top: 184px; left: 108px;" },
      { size: "sparkle--lg", anim: true, style: "bottom: 64px; right: 74px;" },
      { size: "sparkle--sm", color: "sparkle--yellow", style: "top: 120px; right: 92px;" },
    ]);

    return `
      ${sparkles}
      <p class="guideline-banner">${escapeHtml(DATA.guidelineNotice)}</p>
      <section class="y2k-window start-window" aria-label="시작 화면">
        ${renderTitlebar("promise.exe", DATA.theme.titleBlue, false)}
        <div class="y2k-body start-body">
          <div class="start-school-row">
            ${renderEmblem()}
            ${
              DATA.schoolEmblem && DATA.schoolEmblem.image && DATA.schoolEmblem.aiGenerated
                ? renderAiCredit(true)
                : ""
            }
            <p class="start-school-name">${escapeHtml(DATA.schoolName)}</p>
          </div>
          <div>
            <h1 class="start-title">${escapeHtml(DATA.appTitle)}</h1>
            <p class="start-subtitle">${escapeHtml(DATA.startSubtitle)}</p>
          </div>
          <div class="start-badges-col">
            <div class="start-badges-strip" aria-label="5대 핵심 가치 배지 미리보기">
              ${badgePreviews}
            </div>
            ${renderBadgeCredit()}
          </div>
          <div class="start-actions">
            <div class="start-actions-row">
              <button type="button" class="y2k-btn y2k-btn--yellow is-pulse" data-action="go-hub">
                시작하기
              </button>
              ${
                DATA.values.every((v) => hasComic(v))
                  ? `<button type="button" class="y2k-btn" data-action="go-gallery">만화 모아보기</button>`
                  : ""
              }
              ${
                DATA.values.every((v) => hasMission(v))
                  ? `<button type="button" class="y2k-btn y2k-btn--mint" data-action="go-mission-gallery">미션 모아보기</button>`
                  : ""
              }
            </div>
            <p class="start-privacy-note">
              이름, 서명, 진행 상황은 어디에도 저장되거나 전송되지 않아요.
            </p>
          </div>
        </div>
      </section>
    `;
  }

  function renderGalleryScreen() {
    const cards = DATA.values
      .map((value, idx) => {
        const firstPanel = getComicPanels(value)[0] || {};
        return `
          <button
            type="button"
            class="gallery-card"
            data-action="open-gallery-comic"
            data-index="${idx}"
            style="--value-accent:${escapeHtml(value.accentColor)};--value-tint:${escapeHtml(value.tintColor)};"
            aria-label="${escapeHtml(value.name)} 4컷 만화 보기"
          >
            <span class="gallery-thumb-wrap">
              <img
                class="gallery-thumb"
                src="${escapeHtml(firstPanel.image || "")}"
                alt="${escapeHtml(value.name)} 만화 첫 장면"
              />
            </span>
            <span class="gallery-card-name">${value.order}. ${escapeHtml(value.name)}</span>
            <span class="gallery-card-cta">만화 보기</span>
          </button>
        `;
      })
      .join("");

    return `
      <section class="y2k-window lesson-window gallery-window" aria-label="만화 모아보기">
        ${renderTitlebar("comics.exe", DATA.theme.titleYellow, false)}
        <div class="y2k-body lesson-body gallery-body">
          <div class="gallery-header">
            <h1 class="gallery-heading">5가지 약속 만화 모아보기</h1>
            <p class="gallery-sub">보고 싶은 만화를 골라 바로 감상해요. 배지 진행에는 영향을 주지 않아요.</p>
          </div>
          <div class="gallery-grid">
            ${cards}
          </div>
          <p class="comic-credit">${escapeHtml(
            DATA.comicAiCreditText || "그림·목소리: 생성형 AI로 제작"
          )}</p>
          <div class="gallery-footer">
            <button type="button" class="y2k-btn" data-action="go-start">처음으로</button>
          </div>
        </div>
      </section>
    `;
  }

  function getMissionTypeLabel(type) {
    const map = {
      order: "순서 맞히기",
      "multi-select": "도구 켜기",
      "chat-reply": "말 바꾸기",
      "privacy-hide": "가리기",
      "match-drop": "출처 붙이기",
    };
    return map[type] || "상황 미션";
  }

  function renderMissionGalleryScreen() {
    const cards = DATA.values
      .map((value, idx) => {
        const m = value.mission || {};
        return `
          <button
            type="button"
            class="gallery-card mission-gallery-card"
            data-action="open-gallery-mission"
            data-index="${idx}"
            style="--value-accent:${escapeHtml(value.accentColor)};--value-tint:${escapeHtml(value.tintColor)};"
            aria-label="${escapeHtml(value.name)} 미션 체험하기"
          >
            <span class="mission-gallery-thumb" aria-hidden="true">
              <span class="mission-gallery-emoji-ring">
                <span class="mission-gallery-emoji">${escapeHtml(m.emoji || "⭐")}</span>
              </span>
              <span class="mission-gallery-kind">${escapeHtml(getMissionTypeLabel(m.type))}</span>
            </span>
            <span class="gallery-card-name">${value.order}. ${escapeHtml(value.name)}</span>
            <span class="mission-gallery-title">${escapeHtml(m.title || "")}</span>
            <span class="gallery-card-cta">바로 해 보기 ›</span>
          </button>
        `;
      })
      .join("");

    return `
      <section class="y2k-window lesson-window gallery-window" aria-label="미션 모아보기">
        ${renderTitlebar("missions.exe", DATA.theme.titleMint, false)}
        <div class="y2k-body lesson-body gallery-body">
          <div class="gallery-header">
            <h1 class="gallery-heading">5가지 상황 미션 모아보기</h1>
            <p class="gallery-sub">해 보고 싶은 미션을 골라 바로 체험해요. 배지 진행에는 영향을 주지 않아요.</p>
          </div>
          <div class="gallery-grid">
            ${cards}
          </div>
          <div class="gallery-footer">
            <button type="button" class="y2k-btn" data-action="go-start">처음으로</button>
          </div>
        </div>
      </section>
    `;
  }

  function renderHubScreen() {
    const earnedCount = getEarnedCount();
    const ready = allBadgesEarned();
    const firstLockedIndex = DATA.values.findIndex((v) => !state.earnedBadges[v.id]);

    const spotButtons = DATA.values
      .map((value, idx) => {
        const done = Boolean(state.earnedBadges[value.id]);
        const pulseSpot = !ready && idx === firstLockedIndex ? "is-pulse" : "";
        return `
          <button
            type="button"
            class="hub-spot-btn hub-spot-btn--${idx} ${done ? "is-done" : ""} ${pulseSpot}"
            data-action="open-value"
            data-index="${idx}"
            aria-label="${value.order}. ${escapeHtml(value.name)} (${
              done ? "배지 획득 완료" : "살펴보기"
            })"
          >
            ${renderBadgeSlot(value, "hub-spot-badge")}
            <span class="hub-spot-label">
              <span class="hub-spot-name">${escapeHtml(value.name)}</span>
              <span class="hub-spot-status">${done ? "획득 완료" : "살펴보기"}</span>
            </span>
          </button>
        `;
      })
      .join("");

    return `
      <div class="hub-map" aria-label="5대 핵심 가치 선택">
        <div class="hub-topbar">
          <div>
            <h1 class="hub-heading">5가지 핵심 가치</h1>
            <p class="hub-sub">그림 속 5개의 자리를 차례대로 눌러 배지를 모두 모아 보세요.</p>
          </div>
          <span class="hub-progress-text">모은 배지 ${earnedCount} / 5</span>
        </div>

        ${spotButtons}

        <p class="hub-badge-credit">${escapeHtml(
          DATA.badgeAiCreditText || "배지 그림: 생성형 AI로 제작"
        )}</p>

        <div class="hub-footer">
          <p class="hub-footer-hint">
            ${
              ready
                ? "배지 5개를 모두 모았어요! 이제 다짐서를 만들어 보세요."
                : `다짐서 버튼은 배지 5개를 모두 모으면 열려요. (${earnedCount}/5)`
            }
          </p>
          <button
            type="button"
            class="y2k-btn ${ready ? "y2k-btn--accent is-pulse" : ""}"
            data-action="start-loading"
            ${ready ? "" : "disabled"}
          >
            다짐서 만들기
          </button>
        </div>
      </div>
    `;
  }

  function renderComicScreen(value) {
    const panels = getComicPanels(value);
    const currentIndex = Math.min(
      Math.max(0, state.comicPanelIndex),
      Math.max(0, panels.length - 1)
    );
    const panel = panels[currentIndex] || {};
    const bubblePos = panel.bubbleClass || `comic-bubble--pos-${currentIndex + 1}`;
    const hasSpeech = Boolean(panel.text);

    const speechHtml = hasSpeech
      ? `
        <div class="comic-speech-bubble ${escapeHtml(bubblePos)}">
          ${
            panel.speaker
              ? `<span class="comic-speech-speaker">${escapeHtml(panel.speaker)}</span>`
              : ""
          }
          <span class="comic-speech-text">${escapeHtml(panel.text)}</span>
        </div>
      `
      : "";

    const creditHtml = value.comic.aiGenerated
      ? `<p class="comic-credit">${escapeHtml(
          DATA.comicAiCreditText || "그림·목소리: 생성형 AI로 제작"
        )}</p>`
      : "";

    const progressSegments = panels
      .map((_, i) => {
        const segClass =
          i < currentIndex ? "is-done" : i === currentIndex ? "is-active" : "";
        return `
          <div class="comic-progress__seg ${segClass}">
            <span class="comic-progress__fill"></span>
          </div>
        `;
      })
      .join("");

    return `
      <section class="y2k-window lesson-window" ${valueAccentStyle(value)} aria-label="${escapeHtml(value.name)} 만화">
        ${renderTitlebar(`${value.filePrefix}_comic.exe`, value.titlebarColor, false)}
        <div class="y2k-body lesson-body comic-single-body">
          <div class="comic-single-stage">
            <img
              class="comic-single-img"
              src="${escapeHtml(panel.image || "")}"
              alt="${escapeHtml(panel.alt || `${value.name} 만화`)}"
            />
            ${speechHtml}
          </div>
          ${creditHtml}
          <div class="comic-progress" aria-hidden="true">
            ${progressSegments}
          </div>
        </div>
      </section>
    `;
  }

  function renderDescriptionIllustration(valueId) {
    switch (valueId) {
      case "agency":
        return `
          <svg class="desc-illust-svg" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="70" cy="62" r="46" fill="#FFF3A1" stroke="#2D1E46" stroke-width="3.5"/>
            <path d="M22 30L26 22L30 30L38 34L30 38L26 46L22 38L14 34L22 30Z" fill="#FF5C8A" stroke="#2D1E46" stroke-width="2.5"/>
            <path d="M114 26L117 20L120 26L126 29L120 32L117 38L114 32L108 29L114 26Z" fill="#C8F7DC" stroke="#2D1E46" stroke-width="2.5"/>
            <path d="M70 22L81 46L107 49L88 67L93 93L70 80L47 93L52 67L33 49L59 46L70 22Z" fill="#FF7EA5" stroke="#2D1E46" stroke-width="3.5" stroke-linejoin="round"/>
            <circle cx="62" cy="58" r="3.5" fill="#2D1E46"/>
            <circle cx="78" cy="58" r="3.5" fill="#2D1E46"/>
            <path d="M64 67C67 71 73 71 76 67" stroke="#2D1E46" stroke-width="3" stroke-linecap="round"/>
            <circle cx="55" cy="63" r="3.5" fill="#FFF3A1"/>
            <circle cx="85" cy="63" r="3.5" fill="#FFF3A1"/>
          </svg>
        `;
      case "purpose":
        return `
          <svg class="desc-illust-svg" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <circle cx="74" cy="62" r="44" fill="#FFFFFF" stroke="#1E2952" stroke-width="3.5"/>
            <circle cx="74" cy="62" r="30" fill="#BDEFFF" stroke="#1E2952" stroke-width="3"/>
            <circle cx="74" cy="62" r="16" fill="#FDE047" stroke="#1E2952" stroke-width="3"/>
            <circle cx="74" cy="62" r="6" fill="#38BDF8" stroke="#1E2952" stroke-width="2.5"/>
            <path d="M22 92C34 86 44 76 52 68" stroke="#1E2952" stroke-width="3" stroke-dasharray="5 5" stroke-linecap="round"/>
            <path d="M98 20L122 14L114 38L106 28L98 20Z" fill="#FF6B8B" stroke="#1E2952" stroke-width="3" stroke-linejoin="round"/>
            <path d="M74 62L106 28" stroke="#1E2952" stroke-width="4" stroke-linecap="round"/>
            <path d="M24 26L27 20L30 26L36 29L30 32L27 38L24 32L18 29L24 26Z" fill="#FDE047" stroke="#1E2952" stroke-width="2.2"/>
          </svg>
        `;
      case "inclusion":
        return `
          <svg class="desc-illust-svg" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M20 76C20 44 42 22 70 22C98 22 120 44 120 76" stroke="#FF8FA3" stroke-width="9" stroke-linecap="round"/>
            <path d="M29 76C29 49 47 31 70 31C93 31 111 49 111 76" stroke="#FFF3A1" stroke-width="8" stroke-linecap="round"/>
            <path d="M38 76C38 54 52 40 70 40C88 40 102 54 102 76" stroke="#6EE7B7" stroke-width="7" stroke-linecap="round"/>
            <circle cx="48" cy="76" r="18" fill="#FFD4DF" stroke="#1D3A2F" stroke-width="3.2"/>
            <circle cx="92" cy="76" r="18" fill="#BDEFFF" stroke="#1D3A2F" stroke-width="3.2"/>
            <circle cx="43" cy="74" r="2.6" fill="#1D3A2F"/>
            <circle cx="53" cy="74" r="2.6" fill="#1D3A2F"/>
            <path d="M44 82C46 85 50 85 52 82" stroke="#1D3A2F" stroke-width="2.6" stroke-linecap="round"/>
            <circle cx="87" cy="74" r="2.6" fill="#1D3A2F"/>
            <circle cx="97" cy="74" r="2.6" fill="#1D3A2F"/>
            <path d="M88 82C90 85 94 85 96 82" stroke="#1D3A2F" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M70 60C66 54 57 56 57 64C57 71 70 79 70 79C70 79 83 71 83 64C83 56 74 54 70 60Z" fill="#2EC486" stroke="#1D3A2F" stroke-width="2.8" stroke-linejoin="round"/>
          </svg>
        `;
      case "safety":
        return `
          <svg class="desc-illust-svg" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <path d="M70 16L110 30V60C110 85 92 100 70 108C48 100 30 85 30 60V30L70 16Z" fill="#FACC15" stroke="#231942" stroke-width="3.8" stroke-linejoin="round"/>
            <path d="M70 26L100 37V60C100 79 86 91 70 98C54 91 40 79 40 60V37L70 26Z" fill="#FFF9DB" stroke="#231942" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M59 56V49C59 43 64 38 70 38C76 38 81 43 81 49V56" stroke="#231942" stroke-width="3.8" stroke-linecap="round"/>
            <rect x="53" y="55" width="34" height="27" rx="7" fill="#7DD3FC" stroke="#231942" stroke-width="3.2"/>
            <circle cx="64" cy="66" r="2.6" fill="#231942"/>
            <circle cx="76" cy="66" r="2.6" fill="#231942"/>
            <path d="M65 73C68 76 72 76 75 73" stroke="#231942" stroke-width="2.6" stroke-linecap="round"/>
            <path d="M20 30L23 24L26 30L32 33L26 36L23 42L20 36L14 33L20 30Z" fill="#FFFFFF" stroke="#231942" stroke-width="2.2"/>
            <path d="M118 82L121 76L124 82L130 85L124 88L121 94L118 88L112 85L118 82Z" fill="#C8F7DC" stroke="#231942" stroke-width="2.2"/>
          </svg>
        `;
      case "transparency":
      default:
        return `
          <svg class="desc-illust-svg" viewBox="0 0 140 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <rect x="24" y="22" width="76" height="82" rx="12" fill="#FFFFFF" stroke="#231942" stroke-width="3.5"/>
            <line x1="38" y1="42" x2="74" y2="42" stroke="#C4B5FD" stroke-width="5" stroke-linecap="round"/>
            <line x1="38" y1="58" x2="82" y2="58" stroke="#DDD6FE" stroke-width="5" stroke-linecap="round"/>
            <rect x="36" y="72" width="44" height="18" rx="6" fill="#C8F7DC" stroke="#231942" stroke-width="2.5"/>
            <circle cx="94" cy="64" r="22" fill="#BDEFFF" fill-opacity="0.72" stroke="#231942" stroke-width="3.5"/>
            <line x1="110" y1="80" x2="124" y2="96" stroke="#8B5CF6" stroke-width="8" stroke-linecap="round"/>
            <line x1="110" y1="80" x2="124" y2="96" stroke="#231942" stroke-width="3" stroke-linecap="round"/>
            <path d="M94 52L97 59L105 60L99 65L101 73L94 69L87 73L89 65L83 60L91 59L94 52Z" fill="#FFF3A1" stroke="#231942" stroke-width="2.2" stroke-linejoin="round"/>
            <path d="M22 18L25 12L28 18L34 21L28 24L25 30L22 24L16 21L22 18Z" fill="#E1D4FF" stroke="#231942" stroke-width="2.2"/>
          </svg>
        `;
    }
  }

  function renderDescriptionScreen(value) {
    const steps = getActiveSteps(value);
    const hasPrevComic = steps.indexOf("comic") !== -1;
    const nextStep = steps[steps.indexOf("description") + 1];
    const nextLabel = nextStep === "mission" ? "미션 하러 가기" : "약속 체크하러 가기";
    const isEarned = Boolean(state.earnedBadges[value.id]);

    const points = Array.isArray(value.descriptionPoints) ? value.descriptionPoints : [];
    const pointsHtml = points.length
      ? `
        <div class="desc-points-grid" aria-label="${escapeHtml(value.name)} 핵심 다짐 안내">
          ${points
            .map(
              (pt, idx) => `
                <div class="desc-point-card desc-point-card--${idx + 1}">
                  <span class="desc-point-emoji" aria-hidden="true">${escapeHtml(pt.emoji || "★")}</span>
                  <span class="desc-point-label">${escapeHtml(pt.label || "")}</span>
                </div>
              `
            )
            .join("")}
        </div>
      `
      : "";

    const audioHtml = value.descriptionAudio
      ? `
        <div class="audio-wrap">
          <audio controls src="${escapeHtml(value.descriptionAudio)}"></audio>
          ${renderAiCredit(value.descriptionAudioAiGenerated)}
        </div>
      `
      : "";

    return `
      <section class="y2k-window lesson-window lesson-window--desc" ${valueAccentStyle(value)} aria-label="${escapeHtml(value.name)} 설명">
        ${renderTitlebar(`${value.filePrefix}_info.txt`, value.titlebarColor, true)}
        <div class="y2k-body lesson-body desc-screen-body">
          ${renderStepBar(value, "description")}
          <div class="desc-layout">
            <div class="desc-side">
              <div class="desc-badge-stage">
                ${renderBadgeSlot(value, "desc-badge-preview")}
              </div>
              ${
                value.badge && value.badge.image && value.badge.aiGenerated
                  ? `<p class="ai-credit">${escapeHtml(
                      DATA.badgeAiCreditText || "배지 그림: 생성형 AI로 제작"
                    )}</p>`
                  : ""
              }
              <p class="desc-badge-caption">${
                isEarned ? "이미 모은 멋진 배지예요!" : "약속을 지키면 얻는 배지!"
              }</p>
            </div>
            <div class="desc-content">
              <div class="desc-hero-row">
                <div class="desc-hero-copy">
                  <p class="desc-kicker">${value.order}번째 가치 · ${escapeHtml(value.name)} 알아보기</p>
                  <h3 class="desc-headline">${escapeHtml(
                    value.descriptionTitle || `${value.name}의 뜻을 알아봐요!`
                  )}</h3>
                  ${
                    value.descriptionCaption
                      ? `<p class="desc-caption">${escapeHtml(value.descriptionCaption)}</p>`
                      : ""
                  }
                </div>
                <div class="desc-illust">
                  ${renderDescriptionIllustration(value.id)}
                </div>
              </div>
              <p class="desc-text">${escapeHtml(value.description)}</p>
              ${pointsHtml}
              <div class="desc-meta-row">
                ${
                  value.descriptionSource
                    ? `<p class="desc-source">${escapeHtml(value.descriptionSource)}</p>`
                    : ""
                }
                ${audioHtml}
              </div>
            </div>
          </div>
          <div class="lesson-nav">
            <button
              type="button"
              class="y2k-btn"
              data-action="${hasPrevComic ? "prev-step" : "go-hub"}"
            >
              ${hasPrevComic ? "이전(만화)" : "가치 목록"}
            </button>
            <button type="button" class="y2k-btn y2k-btn--value is-pulse" data-action="next-step">
              ${nextLabel}
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderMissionResultBox(m, isComplete, hasWrong, idleHtml) {
    const isGallery = state.missionReturnView === "mission-gallery";
    let resultInner = "";
    let resultCls = "mission-result-box";

    if (isComplete) {
      resultCls += " is-complete is-pop-in";
      const actionsHtml = isGallery
        ? `
          <div class="mission-gallery-done-actions">
            <button type="button" class="y2k-btn y2k-btn--sm" data-action="retry-mission">
              다시 하기
            </button>
            <button type="button" class="y2k-btn y2k-btn--value is-pulse" data-action="go-mission-gallery">
              미션 목록
            </button>
          </div>
        `
        : `
          <button
            type="button"
            class="y2k-btn y2k-btn--value is-pulse"
            data-action="next-step"
          >
            ${escapeHtml(m.nextButtonText || "약속 보러 가기")}
          </button>
        `;
      resultInner = `
        <div class="mission-result-text">
          <p class="mission-result-title">${escapeHtml(m.completeTitle || "미션 완료!")}</p>
          <p class="mission-result-desc">${escapeHtml(m.learnedPoint || "")}</p>
        </div>
        ${actionsHtml}
      `;
    } else if (hasWrong) {
      resultCls += " is-hint is-pop-in";
      resultInner = `
        <div class="mission-result-text">
          <p class="mission-result-desc">💡 ${escapeHtml(m.wrongHint || "")}</p>
        </div>
      `;
    } else {
      resultInner = `
        <div class="mission-result-text">
          <p class="mission-result-idle">${idleHtml}</p>
        </div>
      `;
    }

    return `<div class="${resultCls}" aria-live="polite">${resultInner}</div>`;
  }

  function renderMissionShell(value, m, barStepText, deviceInnerHtml, resultBoxHtml) {
    const isGallery = state.missionReturnView === "mission-gallery";
    const topBarHtml = isGallery
      ? `
        <div class="step-bar">
          <h2 class="step-value-label">${value.order}. ${escapeHtml(value.name)} 미션 체험</h2>
          <div class="step-crumbs">배지 진행에 영향 없음</div>
        </div>
      `
      : renderStepBar(value, "mission");
    const backAction = isGallery ? "go-mission-gallery" : "prev-step";
    const backLabel = isGallery ? "미션 목록" : "이전(설명)";

    return `
      <section class="y2k-window lesson-window lesson-window--mission lesson-window--mission-${escapeHtml(
        m.type || "default"
      )}" ${valueAccentStyle(value)} aria-label="${escapeHtml(value.name)} 상황 미션">
        ${renderTitlebar(`${value.filePrefix}_mission.exe`, value.titlebarColor, !isGallery)}
        <div class="y2k-body lesson-body mission-situational-body">
          ${topBarHtml}

          <div class="mission-header-block">
            <div class="mission-title-row">
              <span class="mission-tag">${escapeHtml(m.badgeLabel || "미션")}</span>
              <h2 class="mission-title-text">${escapeHtml(m.title || m.question)}</h2>
              <button type="button" class="y2k-btn y2k-btn--sm mission-back-inline" data-action="${backAction}">
                ${backLabel}
              </button>
            </div>
            <p class="mission-situation-text">${escapeHtml(m.situation || "")}</p>
            <p class="mission-instruction-text"><span aria-hidden="true">👉</span> ${escapeHtml(
              m.instruction || ""
            )}</p>
          </div>

          <div class="dibot-device-card" aria-label="디벗 화면">
            <div class="dibot-device-bar">
              <span class="dibot-device-bar__title">
                <span class="dibot-cam-dot" aria-hidden="true"></span>
                ${escapeHtml(m.deviceHeader || "디벗 화면")}
              </span>
              <span class="dibot-device-bar__step">${escapeHtml(barStepText)}</span>
            </div>
            ${deviceInnerHtml}
          </div>

          ${resultBoxHtml}
        </div>
      </section>
    `;
  }

  function renderOrderMissionScreen(value) {
    const m = value.mission;
    const store = getMissionStore();
    const choices = m.choices || [];
    const placed = Array.isArray(store.missionOrder[value.id])
      ? store.missionOrder[value.id]
      : [];
    const total = choices.length;
    const nextOrder = placed.length + 1;
    const isComplete = placed.length >= total;
    const hasWrong = Boolean(store.missionWrong[value.id]);

    const slotsHtml = Array.from({ length: total }, (_, slotIdx) => {
      const choiceIdx = placed[slotIdx];
      const item = typeof choiceIdx === "number" ? choices[choiceIdx] : null;
      const isCurrentTarget = !isComplete && slotIdx === placed.length;
      const slotCls = item
        ? "dibot-slot is-filled"
        : isCurrentTarget
          ? "dibot-slot is-target"
          : "dibot-slot";
      const arrowHtml =
        slotIdx < total - 1
          ? `<span class="dibot-slot-arrow ${
              item ? "is-done" : ""
            }" aria-hidden="true">➜</span>`
          : "";

      return `
        <div class="${slotCls}">
          <span class="dibot-slot__num">${slotIdx + 1}번째</span>
          ${
            item
              ? `<span class="dibot-slot__val"><span class="dibot-slot__emoji" aria-hidden="true">${escapeHtml(
                  item.emoji
                )}</span>${escapeHtml(item.shortLabel || item.text)}</span>`
              : `<span class="dibot-slot__empty">${
                  isCurrentTarget ? "👇 여기 고르기" : "빈칸"
                }</span>`
          }
        </div>
        ${arrowHtml}
      `;
    }).join("");

    const cardsHtml = choices
      .map((choice, idx) => {
        const placedPos = placed.indexOf(idx);
        const isPlaced = placedPos !== -1;
        const isWrongNow = state.missionShakeKey === `${value.id}:${idx}`;
        let cls = "mission-order-card";
        if (isPlaced) cls += " is-correct";
        if (isWrongNow) cls += " is-wrong is-shake";

        const badgeText = isPlaced ? `${placedPos + 1}번째 ✓` : "누르기";

        return `
          <button
            type="button"
            class="${cls}"
            data-action="pick-order-mission"
            data-choice="${idx}"
            ${isPlaced || isComplete ? "disabled" : ""}
            aria-label="${escapeHtml(choice.text)}${
              isPlaced ? ` (${placedPos + 1}번째 완료)` : ""
            }"
          >
            <span class="mission-order-card__icon" aria-hidden="true">
              <span class="mission-order-card__emoji">${escapeHtml(choice.emoji || "📌")}</span>
            </span>
            <span class="mission-order-card__text">${escapeHtml(choice.text)}</span>
            <span class="mission-order-card__badge">${escapeHtml(badgeText)}</span>
          </button>
        `;
      })
      .join("");

    const deviceInner = `
      <div class="dibot-slots-row dibot-slots-row--arrows" aria-label="순서 칸">${slotsHtml}</div>
      <div class="mission-order-grid">${cardsHtml}</div>
    `;
    const resultBox = renderMissionResultBox(
      m,
      isComplete,
      hasWrong,
      `지금 <strong>${nextOrder}번째</strong>로 알맞은 카드를 눌러 보세요. (틀려도 다시 고를 수 있어요)`
    );

    return renderMissionShell(
      value,
      m,
      isComplete ? `${total}/${total} 완료` : `${nextOrder}번째 고르는 중`,
      deviceInner,
      resultBox
    );
  }

  function renderMultiSelectMissionScreen(value) {
    const m = value.mission;
    const store = getMissionStore();
    const choices = m.choices || [];
    const targetCount = choices.filter((c) => c.correct).length;
    const pickedList = Array.isArray(store.missionOrder[value.id])
      ? store.missionOrder[value.id]
      : [];
    const isComplete = pickedList.length >= targetCount;
    const hasWrong = Boolean(store.missionWrong[value.id]);

    const lampsHtml = Array.from({ length: targetCount }, (_, i) => {
      const lit = i < pickedList.length;
      return `<span class="dibot-goal-lamp ${lit ? "is-lit" : ""}" aria-hidden="true">${
        lit ? "★" : "☆"
      }</span>`;
    }).join("");

    const cardsHtml = choices
      .map((choice, idx) => {
        const isPicked = pickedList.includes(idx);
        const isWrongNow = state.missionShakeKey === `${value.id}:${idx}`;
        let cls = "mission-order-card mission-five-card mission-app-card";
        if (isPicked) cls += " is-correct";
        if (isWrongNow) cls += " is-wrong is-shake";

        return `
          <button
            type="button"
            class="${cls}"
            data-action="pick-multi-mission"
            data-choice="${idx}"
            ${isPicked || isComplete ? "disabled" : ""}
            aria-label="${escapeHtml(choice.text)}${isPicked ? " (켜짐)" : " (꺼짐)"}"
          >
            <span class="mission-order-card__icon" aria-hidden="true">
              <span class="mission-order-card__emoji">${escapeHtml(choice.emoji || "📱")}</span>
            </span>
            <span class="mission-order-card__text">${escapeHtml(choice.text)}</span>
            <span class="dibot-toggle ${isPicked ? "is-on" : ""}" aria-hidden="true">
              <span class="dibot-toggle__track"><span class="dibot-toggle__knob"></span></span>
              <span class="dibot-toggle__text">${isPicked ? "ON" : "OFF"}</span>
            </span>
          </button>
        `;
      })
      .join("");

    const deviceInner = `
      <div class="dibot-goal-strip">
        <span class="dibot-goal-strip__text">🎯 오늘의 수업 목표: <strong>배추흰나비의 한살이</strong> 공부에 꼭 필요한 앱만 켜기</span>
        <span class="dibot-goal-lamps" aria-label="켜진 공부 도구 ${pickedList.length}/${targetCount}">${lampsHtml}</span>
      </div>
      <div class="mission-five-grid">${cardsHtml}</div>
    `;
    const resultBox = renderMissionResultBox(
      m,
      isComplete,
      hasWrong,
      `스위치를 눌러 공부에 꼭 필요한 도구 <strong>${targetCount}개</strong>만 켜 보세요. (${pickedList.length}/${targetCount})`
    );

    return renderMissionShell(
      value,
      m,
      isComplete ? `${targetCount}/${targetCount} 켜짐` : `${pickedList.length}/${targetCount} 켜짐`,
      deviceInner,
      resultBox
    );
  }

  function renderChatReplyMissionScreen(value) {
    const m = value.mission;
    const store = getMissionStore();
    const choices = m.choices || [];
    const pickedIdx = store.missionAnswers[value.id];
    const pickedChoice = typeof pickedIdx === "number" ? choices[pickedIdx] : null;
    const isComplete = Boolean(pickedChoice && pickedChoice.correct);
    const hasWrong = Boolean(store.missionWrong[value.id]);

    const incoming = m.chatIncoming || { speaker: "친구", emoji: "🙋", text: "" };
    const replyBubbleHtml = isComplete
      ? `
        <div class="dibot-chat-msg dibot-chat-msg--me is-sent is-pop-in">
          <span class="dibot-chat-bubble dibot-chat-bubble--sent">
            <span class="dibot-chat-who">지우 · 다정한 말로 바꿔 보냈어요 ✓</span>
            <span class="dibot-chat-body">${escapeHtml(pickedChoice.text)}</span>
          </span>
          <span class="dibot-chat-avatar" aria-hidden="true">${escapeHtml(
            pickedChoice.emoji || "😊"
          )}</span>
        </div>
      `
      : `
        <div class="dibot-chat-msg dibot-chat-msg--me">
          <span class="dibot-chat-bubble dibot-chat-bubble--draft">
            <span class="dibot-chat-who">⚠️ 고쳐야 할 말 (아직 보내지 않았어요)</span>
            <span class="dibot-chat-body dibot-chat-draft-strike">"야, 너는 느리니까 그냥 구경만 해."</span>
            <span class="dibot-chat-draft-cue">👇 아래에서 다정한 답장을 눌러 바꿔 보내요!</span>
          </span>
          <span class="dibot-chat-avatar" aria-hidden="true">✏️</span>
        </div>
      `;

    const cardsHtml = choices
      .map((choice, idx) => {
        const isPicked = pickedIdx === idx && choice.correct;
        const isWrongNow = state.missionShakeKey === `${value.id}:${idx}`;
        let cls = "mission-order-card";
        if (isPicked) cls += " is-correct";
        if (isWrongNow) cls += " is-wrong is-shake";
        const badgeText = isPicked ? "전송 ✓" : "보내기";

        return `
          <button
            type="button"
            class="${cls}"
            data-action="pick-chat-mission"
            data-choice="${idx}"
            ${isComplete ? "disabled" : ""}
            aria-label="${escapeHtml(choice.text)}"
          >
            <span class="mission-order-card__icon" aria-hidden="true">
              <span class="mission-order-card__emoji">${escapeHtml(choice.emoji || "💬")}</span>
            </span>
            <span class="mission-order-card__text">${escapeHtml(choice.text)}</span>
            <span class="mission-order-card__badge">${escapeHtml(badgeText)}</span>
          </button>
        `;
      })
      .join("");

    const deviceInner = `
      <div class="dibot-chat-thread" aria-label="모둠 채팅방 대화">
        <div class="dibot-chat-msg dibot-chat-msg--other">
          <span class="dibot-chat-avatar" aria-hidden="true">${escapeHtml(
            incoming.emoji || "🙋"
          )}</span>
          <span class="dibot-chat-bubble">
            <span class="dibot-chat-who">${escapeHtml(incoming.speaker)}</span>
            <span class="dibot-chat-body">${escapeHtml(incoming.text)}</span>
          </span>
        </div>
        ${replyBubbleHtml}
      </div>
      <div class="mission-order-grid">${cardsHtml}</div>
    `;
    const resultBox = renderMissionResultBox(
      m,
      isComplete,
      hasWrong,
      "속상한 말을 대신해 친구와 함께할 수 있는 답장 하나를 눌러 보세요."
    );

    return renderMissionShell(
      value,
      m,
      isComplete ? "전송 완료" : "답장 고치는 중",
      deviceInner,
      resultBox
    );
  }

  function renderPrivacyHideMissionScreen(value) {
    const m = value.mission;
    const store = getMissionStore();
    const choices = m.choices || [];
    const targetCount = choices.filter((c) => c.correct).length;
    const hiddenList = Array.isArray(store.missionOrder[value.id])
      ? store.missionOrder[value.id]
      : [];
    const isComplete = hiddenList.length >= targetCount;
    const hasWrong = Boolean(store.missionWrong[value.id]);

    const cardsHtml = choices
      .map((choice, idx) => {
        const isHidden = hiddenList.includes(idx);
        const isWrongNow = state.missionShakeKey === `${value.id}:${idx}`;
        let cls = "mission-order-card mission-five-card mission-photo-card";
        if (isHidden) cls += " is-correct is-masked";
        if (isWrongNow) cls += " is-wrong is-shake";
        const badgeText = isHidden ? "🔒 가림 ✓" : "가리기";
        const displayEmoji = isHidden ? "🙈" : choice.emoji || "📷";
        const displayText = isHidden
          ? `${choice.shortLabel || "개인정보"} 안전하게 가렸어요!`
          : choice.text;

        return `
          <button
            type="button"
            class="${cls}"
            data-action="pick-privacy-mission"
            data-choice="${idx}"
            ${isHidden || isComplete ? "disabled" : ""}
            aria-label="${escapeHtml(choice.text)}${isHidden ? " (가리기 완료)" : ""}"
          >
            <span class="mission-order-card__icon" aria-hidden="true">
              <span class="mission-order-card__emoji">${escapeHtml(displayEmoji)}</span>
            </span>
            <span class="mission-order-card__text">${escapeHtml(displayText)}</span>
            <span class="mission-order-card__badge">${escapeHtml(badgeText)}</span>
          </button>
        `;
      })
      .join("");

    const deviceInner = `
      <div class="dibot-photo-frame" aria-label="사진 미리보기">
        <svg class="dibot-photo-scenery" viewBox="0 0 960 220" preserveAspectRatio="none" aria-hidden="true">
          <rect width="960" height="220" fill="#D9F3FF"/>
          <circle cx="860" cy="48" r="28" fill="#FDE047"/>
          <ellipse cx="140" cy="48" rx="52" ry="20" fill="#FFFFFF" fill-opacity="0.88"/>
          <ellipse cx="460" cy="38" rx="64" ry="22" fill="#FFFFFF" fill-opacity="0.88"/>
          <path d="M0 165 Q240 130 480 160 T960 150 L960 220 L0 220 Z" fill="#C8F7DC"/>
          <path d="M0 185 Q300 160 640 188 T960 175 L960 220 L0 220 Z" fill="#9AE6B4"/>
        </svg>
        <div class="dibot-photo-banner">
          <span class="dibot-photo-banner__title">${escapeHtml(
            m.sceneTitle || "📸 사진 미리보기"
          )}</span>
          <span class="dibot-photo-banner__count">🔒 가린 개인정보 ${hiddenList.length} / ${targetCount}</span>
        </div>
        <div class="mission-five-grid">${cardsHtml}</div>
      </div>
    `;
    const resultBox = renderMissionResultBox(
      m,
      isComplete,
      hasWrong,
      `사진 속 개인정보 <strong>${targetCount}곳</strong>을 찾아 눌러 가려 보세요. (틀려도 다시 찾을 수 있어요)`
    );

    return renderMissionShell(
      value,
      m,
      isComplete ? `${targetCount}/${targetCount} 가림 완료` : `${hiddenList.length}/${targetCount} 가림`,
      deviceInner,
      resultBox
    );
  }

  function renderMatchDropMissionScreen(value) {
    const m = value.mission;
    const store = getMissionStore();
    const choices = m.choices || [];
    const slots = Array.isArray(m.slots) ? m.slots : [];
    const rawPlaced = store.missionOrder[value.id];
    const placed =
      Array.isArray(rawPlaced) && rawPlaced.length === slots.length
        ? rawPlaced
        : slots.map(() => null);
    const filledCount = placed.filter((v) => typeof v === "number").length;
    const isComplete = slots.length > 0 && filledCount >= slots.length;
    const hasWrong = Boolean(store.missionWrong[value.id]);
    const activeSlotIdx = placed.findIndex((v) => typeof v !== "number");

    const slotsHtml = slots
      .map((slotDef, idx) => {
        const choiceIdx = placed[idx];
        const item = typeof choiceIdx === "number" ? choices[choiceIdx] : null;
        const isCurrentTarget = !isComplete && idx === activeSlotIdx;
        const slotCls = item
          ? "dibot-drop-slot is-filled"
          : isCurrentTarget
            ? "dibot-drop-slot is-target"
            : "dibot-drop-slot";

        return `
          <div class="${slotCls}" data-drop-slot="${slotDef.slot}">
            <div class="dibot-drop-slot__head">
              <span class="dibot-drop-slot__badge-icon" aria-hidden="true">${escapeHtml(
                slotDef.emoji || "📄"
              )}</span>
              <div class="dibot-drop-slot__info">
                <span class="dibot-drop-slot__title">${escapeHtml(slotDef.title)}</span>
                <span class="dibot-drop-slot__detail">${escapeHtml(slotDef.detail)}</span>
              </div>
            </div>
            <div class="dibot-drop-slot__zone">
              ${
                item
                  ? `<span class="dibot-slot__val"><span class="dibot-slot__emoji" aria-hidden="true">${escapeHtml(
                      item.emoji
                    )}</span>${escapeHtml(item.text)}</span>`
                  : `<span class="dibot-slot__empty">${
                      isCurrentTarget
                        ? "👆 아래 꼬리표를 끌어오거나 누르기"
                        : "여기에 꼬리표 붙이기"
                    }</span>`
              }
            </div>
          </div>
        `;
      })
      .join("");

    const cardsHtml = choices
      .map((choice, idx) => {
        const matchedIdx = placed.indexOf(idx);
        const isPlaced = matchedIdx !== -1;
        const isWrongNow = state.missionShakeKey === `${value.id}:${idx}`;
        let cls = "mission-order-card is-draggable-card";
        if (isPlaced) cls += " is-correct";
        if (isWrongNow) cls += " is-wrong is-shake";
        const badgeText = isPlaced ? "붙임 ✓" : "붙이기";

        return `
          <button
            type="button"
            class="${cls}"
            data-action="pick-drop-mission"
            data-choice="${idx}"
            ${isPlaced || isComplete ? "disabled" : ""}
            aria-label="${escapeHtml(choice.text)}${isPlaced ? " (붙이기 완료)" : ""}"
          >
            <span class="mission-drag-dots" aria-hidden="true">⋮⋮</span>
            <span class="mission-order-card__icon" aria-hidden="true">
              <span class="mission-order-card__emoji">${escapeHtml(choice.emoji || "🏷️")}</span>
            </span>
            <span class="mission-order-card__text">${escapeHtml(choice.text)}</span>
            <span class="mission-order-card__badge">${escapeHtml(badgeText)}</span>
          </button>
        `;
      })
      .join("");

    const deviceInner = `
      <div class="dibot-slide-slots" aria-label="발표 자료 칸">${slotsHtml}</div>
      <div class="mission-order-grid">${cardsHtml}</div>
    `;
    const resultBox = renderMissionResultBox(
      m,
      isComplete,
      hasWrong,
      `어울리는 꼬리표를 위 발표 칸으로 <strong>끌어다 놓거나 눌러서</strong> 붙여 보세요. (${filledCount}/${slots.length})`
    );

    return renderMissionShell(
      value,
      m,
      isComplete ? `${slots.length}/${slots.length} 완료` : `${filledCount}/${slots.length} 붙임`,
      deviceInner,
      resultBox
    );
  }

  function renderMissionScreen(value) {
    const type = value.mission && value.mission.type;
    if (type === "order") return renderOrderMissionScreen(value);
    if (type === "multi-select") return renderMultiSelectMissionScreen(value);
    if (type === "chat-reply") return renderChatReplyMissionScreen(value);
    if (type === "privacy-hide") return renderPrivacyHideMissionScreen(value);
    if (type === "match-drop") return renderMatchDropMissionScreen(value);

    const store = getMissionStore();
    const picked = store.missionAnswers[value.id];
    const choicesHtml = value.mission.choices
      .map((choice, idx) => {
        let cls = "mission-choice-btn";
        if (picked === idx) {
          cls += choice.correct ? " is-correct" : " is-wrong";
          if (!choice.correct && state.missionShakeKey === `${value.id}:${idx}`) {
            cls += " is-shake";
          }
        }
        return `
          <button
            type="button"
            class="${cls}"
            data-action="pick-mission"
            data-choice="${idx}"
          >
            ${idx + 1}. ${escapeHtml(choice.text)}
          </button>
        `;
      })
      .join("");

    const mediaHtml = value.mission.image
      ? `
        <div class="mission-media">
          <img src="${escapeHtml(value.mission.image)}" alt="${escapeHtml(
            value.name
          )} 상황 미션 그림" />
          ${renderAiCredit(value.mission.aiGenerated)}
        </div>
      `
      : "";

    const feedback =
      typeof picked === "number" && value.mission.choices[picked]
        ? value.mission.choices[picked].feedback || ""
        : "";

    const canAdvance = typeof picked === "number";

    return `
      <section class="y2k-window lesson-window" ${valueAccentStyle(value)} aria-label="${escapeHtml(value.name)} 상황 미션">
        ${renderTitlebar(`${value.filePrefix}_mission.exe`, value.titlebarColor, true)}
        <div class="y2k-body lesson-body">
          ${renderStepBar(value, "mission")}
          <div class="mission-layout">
            <p class="mission-question">${escapeHtml(value.mission.question)}</p>
            ${mediaHtml}
            <div class="mission-choices">${choicesHtml}</div>
            <p class="mission-feedback">${escapeHtml(feedback)}</p>
          </div>
          <div class="lesson-nav">
            <button type="button" class="y2k-btn" data-action="prev-step">이전(설명)</button>
            <button
              type="button"
              class="y2k-btn y2k-btn--value ${canAdvance ? "is-pulse" : ""}"
              data-action="next-step"
              ${canAdvance ? "" : "disabled"}
            >
              약속 체크하러 가기
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderPromisesScreen(value) {
    const checks = state.checkedPromises[value.id];
    const checkedCount = checks.filter(Boolean).length;
    const allChecked = checkedCount === value.promises.length;

    const listHtml = value.promises
      .map((promise, idx) => {
        const checked = Boolean(checks[idx]);
        return `
          <button
            type="button"
            class="promise-item ${checked ? "is-checked" : ""}"
            role="checkbox"
            aria-checked="${checked ? "true" : "false"}"
            data-action="toggle-promise"
            data-promise-index="${idx}"
          >
            <span class="promise-checkbox" aria-hidden="true">${checked ? "✓" : ""}</span>
            <span class="promise-text-wrap">
              <span class="promise-num">약속 ${idx + 1}</span>
              <span class="promise-text">${escapeHtml(promise.text)}</span>
              ${
                promise.source
                  ? `<span class="promise-source">${escapeHtml(promise.source)}</span>`
                  : ""
              }
            </span>
            <span class="promise-state">${checked ? "체크 완료" : "눌러서 체크"}</span>
          </button>
        `;
      })
      .join("");

    return `
      <section class="y2k-window lesson-window" ${valueAccentStyle(value)} aria-label="${escapeHtml(value.name)} 약속 체크">
        ${renderTitlebar(`${value.filePrefix}_check.exe`, value.titlebarColor, true)}
        <div class="y2k-body lesson-body">
          ${renderStepBar(value, "promises")}
          <p class="promise-intro">
            아래 3가지 약속을 읽고 모두 체크하면 <strong>${escapeHtml(
              value.badge.label
            )}</strong>를 받을 수 있어요. (${checkedCount}/3)
          </p>
          <div class="promise-list">
            ${listHtml}
          </div>
          <div class="lesson-nav">
            <button type="button" class="y2k-btn" data-action="prev-step">이전</button>
            <button
              type="button"
              class="y2k-btn y2k-btn--value ${allChecked ? "is-pulse" : ""}"
              data-action="earn-badge"
              ${allChecked ? "" : "disabled"}
            >
              ${allChecked ? "배지 받기" : `3개 모두 체크 (${checkedCount}/3)`}
            </button>
          </div>
        </div>
      </section>
    `;
  }

  function renderBadgeScreen(value) {
    const earnedCount = getEarnedCount();
    const ready = allBadgesEarned();
    const nextIndex = DATA.values.findIndex((v) => !state.earnedBadges[v.id]);

    const sparkles = renderSparkles([
      { size: "sparkle--lg", color: "sparkle--yellow", anim: true, style: "top: 120px; left: 168px;" },
      { size: "sparkle--sm", anim: true, style: "top: 230px; left: 126px;" },
      { size: "sparkle--lg", anim: true, style: "top: 140px; right: 170px;" },
      { size: "sparkle--sm", color: "sparkle--yellow", anim: true, style: "bottom: 180px; right: 148px;" },
    ]);

    const primaryBtn = ready
      ? `<button type="button" class="y2k-btn y2k-btn--accent is-pulse" data-action="start-loading">다짐서 만들기</button>`
      : `<button type="button" class="y2k-btn y2k-btn--yellow is-pulse" data-action="open-value" data-index="${nextIndex}">다음 가치 보기</button>`;

    const burstColors = [
      value.accentColor,
      "#FFF3A1",
      "#BDEFFF",
      "#FFD4DF",
      "#C8F7DC",
      "#FFFFFF",
    ];
    const burstParticles = Array.from({ length: 12 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 12;
      const dist = i % 2 === 0 ? 158 : 126;
      const dx = Math.round(Math.cos(angle) * dist);
      const dy = Math.round(Math.sin(angle) * dist);
      const color = burstColors[i % burstColors.length];
      const rot = (i * 30) % 360;
      const shape = i % 3 === 0 ? "badge-burst__piece--star" : "badge-burst__piece--dot";
      return `<span class="badge-burst__piece ${shape}" style="--dx:${dx}px;--dy:${dy}px;--rot:${rot}deg;--piece-color:${color};"></span>`;
    }).join("");

    return `
      ${sparkles}
      <section class="y2k-window badge-popup" ${valueAccentStyle(value)} aria-label="배지 획득">
        ${renderTitlebar("badge.exe", value.titlebarColor, true)}
        <div class="y2k-body badge-popup-body">
          <h1 class="badge-popup-headline">★ 배지를 모았어요! ★</h1>
          <div class="badge-popup-stage">
            <div class="badge-burst" aria-hidden="true">
              <span class="badge-burst__ring"></span>
              ${burstParticles}
            </div>
            ${renderBadgeSlot(value, "badge-popup-box", true)}
            ${
              value.badge && value.badge.image && value.badge.aiGenerated
                ? `<p class="ai-credit">${escapeHtml(
                    DATA.badgeAiCreditText || "배지 그림: 생성형 AI로 제작"
                  )}</p>`
                : ""
            }
          </div>
          <p class="badge-popup-desc">
            <strong>${escapeHtml(value.name)}</strong> 약속을 모두 지켰어요. (모은 배지 ${earnedCount}/5)
          </p>
          <div class="badge-popup-actions">
            <button type="button" class="y2k-btn" data-action="go-hub">다른 가치 보기</button>
            ${primaryBtn}
          </div>
        </div>
      </section>
    `;
  }

  function renderLoadingScreen() {
    const filledBlocks = Math.round((state.loadingProgress / 100) * 12);
    const blocks = Array.from({ length: 12 }, (_, i) => {
      return `<div class="loading-block ${i < filledBlocks ? "is-filled" : ""}"></div>`;
    }).join("");

    return `
      <section class="y2k-window loading-window" aria-label="다짐서 준비 중">
        ${renderTitlebar("loading...", DATA.theme.titlePeach, false)}
        <div class="y2k-body loading-body">
          <p class="loading-text">다짐서 만드는 중 ${state.loadingProgress}%</p>
          <div class="loading-bar" role="progressbar" aria-valuenow="${state.loadingProgress}" aria-valuemin="0" aria-valuemax="100">
            ${blocks}
          </div>
        </div>
      </section>
    `;
  }

  function renderCertificateScreen() {
    const todayText = formatKoreanDate();
    const badgesRow = DATA.values
      .map((v) => renderBadgeSlot(v, "cert-mini-badge", true))
      .join("");

            const valueBoxes = DATA.values
              .map((v) => {
                const items = v.promises
                  .map(
                    (p, idx) =>
                      `<li><span class="num" style="color:${escapeHtml(
                        v.accentColor
                      )};">${idx + 1}.</span><span>${escapeHtml(p.text)}</span></li>`
                  )
                  .join("");
                return `
                  <div class="cert-value-box">
                    <div class="cert-value-box__head" style="background:${escapeHtml(v.titlebarColor)};">
                      ${v.order}. ${escapeHtml(v.name)}
                    </div>
                    <ul class="cert-value-box__list">${items}</ul>
                  </div>
                `;
              })
              .join("");

            const sigThumbInner = state.signatureDataUrl
              ? `<img src="${state.signatureDataUrl}" alt="서명 미리보기" />`
              : `<span>서명 자리</span>`;

            const nameErr = state.errorField === "name" || state.errorField === "both";
            const sigErr = state.errorField === "sig" || state.errorField === "both";

            return `
              <div class="cert-layout">
                <section class="y2k-window cert-preview-window" aria-label="다짐서 미리보기">
                  ${renderTitlebar("my_promise.png", DATA.theme.titleBlue, true)}
                  <div class="y2k-body cert-preview-body">
                    <div class="cert-top">
                      <div class="cert-school-group">
                        ${renderEmblem("emblem-box--sm")}
                        <div class="cert-school-text">
                          <p class="cert-school-name">${escapeHtml(DATA.schoolName)}</p>
                          <h1 class="cert-title">${escapeHtml(DATA.certificateTitle)}</h1>
                        </div>
                      </div>
                      <div class="cert-badges-col">
                        <div class="cert-badges-row" aria-label="모은 배지 5개">
                          ${badgesRow}
                        </div>
                        <p class="cert-badges-credit">${escapeHtml(
                          DATA.badgeAiCreditText || "배지 그림: 생성형 AI로 제작"
                        )}</p>
                      </div>
                    </div>

            <div class="cert-promises-grid">
              ${valueBoxes}
              <div class="cert-pledge-card">
                <p class="cert-pledge-card__title">나의 다짐</p>
                <p class="cert-pledge-card__text">${escapeHtml(DATA.pledgeStatement)}</p>
              </div>
            </div>

            <div class="cert-bottom">
              <span class="cert-date">${escapeHtml(todayText)}</span>
              <div class="cert-sign-preview">
                <span class="cert-name-line">
                  이름:
                  <span id="cert-name-preview" class="cert-name-value">${escapeHtml(
                    state.studentName
                  )}</span>
                </span>
                <div id="cert-sig-preview" class="cert-sig-thumb">${sigThumbInner}</div>
              </div>
            </div>
          </div>
        </section>

        <section class="y2k-window" aria-label="이름과 서명 입력">
          ${renderTitlebar("sign.exe", DATA.theme.titleYellow, false)}
          <div class="y2k-body cert-controls-body">
            <div class="field-group">
              <label class="field-label" for="student-name-input">
                <span>이름 쓰기</span>
              </label>
              <input
                id="student-name-input"
                type="text"
                class="y2k-input ${nameErr ? "is-error" : ""}"
                maxlength="16"
                placeholder="이름을 입력하세요"
                value="${escapeHtml(state.studentName)}"
                autocomplete="off"
              />
            </div>

            <div class="field-group">
              <div class="field-label">
                <span>손가락·마우스 서명</span>
              </div>
              <div id="sig-pad-wrap" class="sig-pad-wrap ${sigErr ? "is-error" : ""}">
                <canvas id="sig-canvas" width="520" height="270" aria-label="서명 그리기 영역"></canvas>
                <span id="sig-placeholder" class="sig-placeholder" ${
                  state.signatureHasInk ? 'style="display:none;"' : ""
                }>여기에 서명해 주세요</span>
              </div>
              <div class="sig-actions">
                <button type="button" class="y2k-btn y2k-btn--sm" data-action="clear-sig">
                  서명 지우기
                </button>
              </div>
            </div>

            <p id="cert-warning" class="inline-warning" role="alert">${escapeHtml(
              state.validationError
            )}</p>

            <p class="privacy-box">
              이름과 서명은 기기에 저장하거나<br />밖으로 보내지 않아요.
            </p>

            <div class="cert-action-buttons">
              <button type="button" class="y2k-btn y2k-btn--accent is-pulse" data-action="download-png">
                PNG로 내려받기
              </button>
              <div class="cert-sub-buttons">
                <button type="button" class="y2k-btn y2k-btn--sm" data-action="go-hub">
                  돌아가기
                </button>
                <button type="button" class="y2k-btn y2k-btn--sm" data-action="reset-all">
                  처음부터
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;
  }

  // ---------- 메인 렌더 ----------

  function render() {
    let html = "";
    const currentValue = DATA.values[state.currentValueIndex];

    switch (state.view) {
      case "start":
        html = renderStartScreen();
        break;
      case "hub":
        html = renderHubScreen();
        break;
      case "gallery":
        html = renderGalleryScreen();
        break;
      case "mission-gallery":
        html = renderMissionGalleryScreen();
        break;
      case "comic":
        html = renderComicScreen(currentValue);
        break;
      case "description":
        html = renderDescriptionScreen(currentValue);
        break;
      case "mission":
        html = renderMissionScreen(currentValue);
        break;
      case "promises":
        html = renderPromisesScreen(currentValue);
        break;
      case "badge":
        html = renderBadgeScreen(currentValue);
        break;
      case "loading":
        html = renderLoadingScreen();
        break;
      case "certificate":
        html = renderCertificateScreen();
        break;
      default:
        html = renderStartScreen();
    }

    const isStart = state.view === "start";
    const isVividBg = state.view === "hub";
    stageEl.classList.toggle("stage--start", isStart);
    stageEl.classList.toggle("stage--vivid", isVividBg);
    stageEl.classList.toggle("stage--soft", !isStart && !isVividBg);

    screenRoot.innerHTML = html;
    renderTaskbar();
    updateSoundButton();

    if (state.view === "certificate") {
      setupCertificateInputs();
    } else if (state.view === "comic") {
      startComicPlayback(currentValue);
    } else if (state.view === "mission") {
      setupMissionDragAndDrop(currentValue);
    }
  }

  // ---------- 화면 전환 액션 ----------

  function navigate(view) {
    if (view !== "loading") stopLoadingTimer();
    if (view !== "comic") {
      stopComicTimer();
      stopComicAudio();
    }
    cleanupMissionDragGhost();
    state.view = view;
    if (view !== "mission") state.missionShakeKey = "";
    if (view !== "certificate") {
      state.validationError = "";
      state.errorField = "";
    }
    render();
  }

  function openValue(index) {
    if (index < 0 || index >= DATA.values.length) return;
    state.currentValueIndex = index;
    state.comicPanelIndex = 0;
    state.comicReturnView = "description";
    state.missionReturnView = "description";
    const steps = getActiveSteps(DATA.values[index]);
    // 만화와 미션이 비어 있으면 자동으로 '설명'부터 시작합니다.
    navigate(steps[0]);
  }

  function openGalleryComic(index) {
    if (index < 0 || index >= DATA.values.length) return;
    if (!hasComic(DATA.values[index])) return;
    state.currentValueIndex = index;
    state.comicPanelIndex = 0;
    state.comicReturnView = "gallery";
    navigate("comic");
  }

  function openGalleryMission(index) {
    if (index < 0 || index >= DATA.values.length) return;
    const value = DATA.values[index];
    if (!hasMission(value)) return;
    state.currentValueIndex = index;
    state.missionReturnView = "mission-gallery";
    delete state.galleryMissionStore.missionAnswers[value.id];
    delete state.galleryMissionStore.missionOrder[value.id];
    delete state.galleryMissionStore.missionWrong[value.id];
    state.missionShakeKey = "";
    navigate("mission");
  }

  function moveStep(delta) {
    const value = DATA.values[state.currentValueIndex];
    const steps = getActiveSteps(value);
    const idx = steps.indexOf(state.view);
    const target = steps[idx + delta];
    if (target) navigate(target);
  }

  function startLoadingSequence() {
    if (!allBadgesEarned()) return;
    stopLoadingTimer();
    state.loadingProgress = 0;
    navigate("loading");

    const increments = [16, 33, 50, 67, 83, 100];
    let step = 0;
    state.loadingTimer = setInterval(() => {
      if (step >= increments.length) {
        stopLoadingTimer();
        navigate("certificate");
        return;
      }
      state.loadingProgress = increments[step];
      step += 1;
      render();
    }, 220);
  }

  function resetAll() {
    stopLoadingTimer();
    stopComicTimer();
    stopComicAudio();
    cleanupMissionDragGhost();
    state.currentValueIndex = 0;
    state.comicPanelIndex = 0;
    state.comicReturnView = "description";
    state.missionReturnView = "description";
    state.checkedPromises = createInitialPromiseChecks();
    state.earnedBadges = createInitialBadgeState();
    state.missionAnswers = {};
    state.missionOrder = {};
    state.missionWrong = {};
    state.galleryMissionStore = {
      missionAnswers: {},
      missionOrder: {},
      missionWrong: {},
    };
    state.missionShakeKey = "";
    state.studentName = "";
    state.signatureDataUrl = "";
    state.signatureHasInk = false;
    state.loadingProgress = 0;
    state.validationError = "";
    state.errorField = "";
    navigate("start");
    showToast("처음 화면으로 돌아갔어요.");
  }

  // ---------- 드래그 & 드롭 (손가락·마우스 공용) ----------

  let activeDragGhost = null;

  function cleanupMissionDragGhost() {
    if (activeDragGhost && activeDragGhost.parentNode) {
      activeDragGhost.parentNode.removeChild(activeDragGhost);
    }
    activeDragGhost = null;
  }

  function applyDropChoiceToSlot(value, choiceIndex, targetSlotNum) {
    const m = value.mission;
    const choices = m.choices || [];
    const slots = Array.isArray(m.slots) ? m.slots : [];
    const chosen = choices[choiceIndex];
    if (!chosen || !slots.length) return;

    const store = getMissionStore();
    const rawPlaced = store.missionOrder[value.id];
    const placed =
      Array.isArray(rawPlaced) && rawPlaced.length === slots.length
        ? rawPlaced.slice()
        : slots.map(() => null);

    if (placed.includes(choiceIndex)) return;

    let slotIdx = -1;
    if (typeof targetSlotNum === "number") {
      slotIdx = slots.findIndex((s) => s.slot === targetSlotNum);
    } else {
      slotIdx = placed.findIndex((v) => typeof v !== "number");
    }
    if (slotIdx === -1 || typeof placed[slotIdx] === "number") return;

    const expectedSlotNum = slots[slotIdx].slot;
    if (chosen.slot === expectedSlotNum) {
      placed[slotIdx] = choiceIndex;
      store.missionOrder[value.id] = placed;
      store.missionWrong[value.id] = false;
      state.missionShakeKey = "";
    } else {
      store.missionWrong[value.id] = true;
      state.missionShakeKey = `${value.id}:${choiceIndex}`;
    }
    render();
  }

  function setupMissionDragAndDrop(value) {
    if (!value || !value.mission || value.mission.type !== "match-drop") return;
    const cards = screenRoot.querySelectorAll(".is-draggable-card:not(:disabled)");
    const dropSlots = screenRoot.querySelectorAll("[data-drop-slot]");
    if (!cards.length || !dropSlots.length) return;

    cards.forEach((card) => {
      card.addEventListener("pointerdown", (startEv) => {
        if (startEv.button && startEv.button !== 0) return;
        const choiceIndex = Number(card.getAttribute("data-choice"));
        const startX = startEv.clientX;
        const startY = startEv.clientY;
        let dragging = false;
        let hoveredSlot = null;

        const rect = card.getBoundingClientRect();
        const offsetX = startX - rect.left;
        const offsetY = startY - rect.top;

        function clearHover() {
          dropSlots.forEach((el) => el.classList.remove("is-drag-over"));
          hoveredSlot = null;
        }

        function updateHover(clientX, clientY) {
          clearHover();
          for (let i = 0; i < dropSlots.length; i += 1) {
            const slotEl = dropSlots[i];
            const sr = slotEl.getBoundingClientRect();
            if (
              clientX >= sr.left &&
              clientX <= sr.right &&
              clientY >= sr.top &&
              clientY <= sr.bottom
            ) {
              if (!slotEl.classList.contains("is-filled")) {
                slotEl.classList.add("is-drag-over");
                hoveredSlot = slotEl;
              }
              break;
            }
          }
        }

        function onMove(moveEv) {
          const dx = moveEv.clientX - startX;
          const dy = moveEv.clientY - startY;
          if (!dragging && Math.hypot(dx, dy) >= 8) {
            dragging = true;
            cleanupMissionDragGhost();
            const ghost = card.cloneNode(true);
            ghost.classList.add("mission-drag-ghost");
            ghost.style.width = `${rect.width}px`;
            ghost.style.height = `${rect.height}px`;
            document.body.appendChild(ghost);
            activeDragGhost = ghost;
            card.classList.add("is-dragging-src");
          }
          if (dragging && activeDragGhost) {
            activeDragGhost.style.left = `${moveEv.clientX - offsetX}px`;
            activeDragGhost.style.top = `${moveEv.clientY - offsetY}px`;
            updateHover(moveEv.clientX, moveEv.clientY);
          }
        }

        function onEnd(endEv) {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onEnd);
          window.removeEventListener("pointercancel", onEnd);
          card.classList.remove("is-dragging-src");
          cleanupMissionDragGhost();

          if (dragging) {
            state.suppressDropClick = true;
            setTimeout(() => {
              state.suppressDropClick = false;
            }, 0);
            const targetSlotNum = hoveredSlot
              ? Number(hoveredSlot.getAttribute("data-drop-slot"))
              : null;
            clearHover();
            if (targetSlotNum) {
              applyDropChoiceToSlot(value, choiceIndex, targetSlotNum);
            }
          } else {
            clearHover();
          }
        }

        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onEnd);
        window.addEventListener("pointercancel", onEnd);
      });
    });
  }

  // ---------- 이름 · 서명 패드 설정 ----------

  function setupCertificateInputs() {
    const nameInput = document.getElementById("student-name-input");
    const namePreview = document.getElementById("cert-name-preview");
    const sigCanvas = document.getElementById("sig-canvas");
    const sigWrap = document.getElementById("sig-pad-wrap");
    const sigPlaceholder = document.getElementById("sig-placeholder");
    const sigPreview = document.getElementById("cert-sig-preview");
    const warningEl = document.getElementById("cert-warning");

    if (nameInput) {
      nameInput.addEventListener("input", () => {
        state.studentName = nameInput.value;
        if (namePreview) namePreview.textContent = state.studentName;
        if (state.studentName.trim()) {
          nameInput.classList.remove("is-error");
          if (state.errorField === "name") {
            state.errorField = "";
            state.validationError = "";
            if (warningEl) warningEl.textContent = "";
          } else if (state.errorField === "both") {
            state.errorField = "sig";
            state.validationError = "서명을 그려 주세요.";
            if (warningEl) warningEl.textContent = state.validationError;
          }
        }
      });
    }

    if (!sigCanvas) return;
    const ctx = sigCanvas.getContext("2d");
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 6;
    ctx.strokeStyle = DATA.theme.ink || "#231942";

    // 기존 메모리 서명이 있으면 복원
    if (state.signatureDataUrl) {
      const restoreImg = new Image();
      restoreImg.onload = () => {
        ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
        ctx.drawImage(restoreImg, 0, 0, sigCanvas.width, sigCanvas.height);
      };
      restoreImg.src = state.signatureDataUrl;
    }

    let drawing = false;

    function getCanvasPoint(event) {
      const rect = sigCanvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * (sigCanvas.width / rect.width),
        y: (event.clientY - rect.top) * (sigCanvas.height / rect.height),
      };
    }

    function commitSignaturePreview() {
      state.signatureDataUrl = sigCanvas.toDataURL("image/png");
      if (sigPreview) {
        sigPreview.innerHTML = `<img src="${state.signatureDataUrl}" alt="서명 미리보기" />`;
      }
      if (sigPlaceholder) sigPlaceholder.style.display = "none";
      if (sigWrap) sigWrap.classList.remove("is-error");
      if (state.errorField === "sig") {
        state.errorField = "";
        state.validationError = "";
        if (warningEl) warningEl.textContent = "";
      } else if (state.errorField === "both") {
        state.errorField = "name";
        state.validationError = "이름을 입력해 주세요.";
        if (warningEl) warningEl.textContent = state.validationError;
      }
    }

    sigCanvas.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      sigCanvas.setPointerCapture(event.pointerId);
      drawing = true;
      const pt = getCanvasPoint(event);
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
      ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
      ctx.stroke();
      state.signatureHasInk = true;
      if (sigPlaceholder) sigPlaceholder.style.display = "none";
    });

    sigCanvas.addEventListener("pointermove", (event) => {
      if (!drawing) return;
      event.preventDefault();
      const pt = getCanvasPoint(event);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
    });

    const endStroke = () => {
      if (!drawing) return;
      drawing = false;
      ctx.closePath();
      commitSignaturePreview();
    };

    sigCanvas.addEventListener("pointerup", endStroke);
    sigCanvas.addEventListener("pointercancel", endStroke);
    sigCanvas.addEventListener("pointerleave", endStroke);
  }

  function clearSignature() {
    state.signatureDataUrl = "";
    state.signatureHasInk = false;
    const sigCanvas = document.getElementById("sig-canvas");
    const sigPlaceholder = document.getElementById("sig-placeholder");
    const sigPreview = document.getElementById("cert-sig-preview");
    if (sigCanvas) {
      const ctx = sigCanvas.getContext("2d");
      ctx.clearRect(0, 0, sigCanvas.width, sigCanvas.height);
    }
    if (sigPlaceholder) sigPlaceholder.style.display = "flex";
    if (sigPreview) sigPreview.innerHTML = "<span>서명 자리</span>";
  }

  // ---------- 다짐서 PNG 생성 (1280×800 가로 상장형) ----------

  function loadImageSafe(src) {
    return new Promise((resolve) => {
      if (!src) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const chars = Array.from(String(text || ""));
    let line = "";
    let currentY = y;
    let linesDrawn = 0;

    for (let i = 0; i < chars.length; i += 1) {
      const testLine = line + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, currentY);
        linesDrawn += 1;
        line = chars[i];
        currentY += lineHeight;
        if (maxLines && linesDrawn >= maxLines - 1) {
          break;
        }
      } else {
        line = testLine;
      }
    }
    if (line && (!maxLines || linesDrawn < maxLines)) {
      ctx.fillText(line, x, currentY);
    }
  }

  function drawContainedImage(ctx, img, x, y, w, h) {
    const ratio = Math.min(w / img.width, h / img.height);
    const drawW = img.width * ratio;
    const drawH = img.height * ratio;
    const offsetX = x + (w - drawW) / 2;
    const offsetY = y + (h - drawH) / 2;
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  }

  async function downloadCertificatePng() {
    const nameTrimmed = state.studentName.trim();
    if (!nameTrimmed && !state.signatureHasInk) {
      state.errorField = "both";
      state.validationError = "이름과 서명을 모두 입력해 주세요.";
      render();
      return;
    }
    if (!nameTrimmed) {
      state.errorField = "name";
      state.validationError = "이름을 입력해 주세요.";
      render();
      return;
    }
    if (!state.signatureHasInk) {
      state.errorField = "sig";
      state.validationError = "서명을 그려 주세요.";
      render();
      return;
    }

    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {
        // 오프라인 폰트 폴백 무시
      }
    }

    const canvas = document.createElement("canvas");
    canvas.width = STAGE_WIDTH;
    canvas.height = STAGE_HEIGHT;
    const ctx = canvas.getContext("2d");

    const ink = DATA.theme.ink || "#231942";
    const bg = DATA.theme.desktopBg || "#FFE4F0";
    const grid = DATA.theme.desktopGrid || "#F6C4DC";
    const pixelFont = '"DungGeunMo", "Galmuri11", "Malgun Gothic", monospace';
    const bodyFont = '"Gowun Dodum", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';

    // 1. 핑크 모눈 바탕
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1.5;
    for (let x = 0; x <= canvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = 0; y <= canvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // 2. 메인 Y2K 상장 창 + 딱딱한 그림자
    const winX = 44;
    const winY = 34;
    const winW = 1192;
    const winH = 732;

    ctx.fillStyle = ink;
    ctx.fillRect(winX + 8, winY + 8, winW, winH);
    ctx.fillStyle = "#FFFEFE";
    ctx.fillRect(winX, winY, winW, winH);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(winX, winY, winW, winH);

    // 제목바
    ctx.fillStyle = DATA.theme.titleBlue || "#BDEFFF";
    ctx.fillRect(winX, winY, winW, 52);
    ctx.strokeRect(winX, winY, winW, 52);

    ctx.fillStyle = ink;
    ctx.font = `24px ${pixelFont}`;
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillText(
      `${DATA.schoolName} · ${DATA.certificateTitle}`,
      winX + 24,
      winY + 26
    );

    // 오른쪽 장식 창 버튼
    ["_", "□", "×"].forEach((sym, i) => {
      const bx = winX + winW - 122 + i * 36;
      const by = winY + 11;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(bx, by, 30, 30);
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx, by, 30, 30);
      ctx.fillStyle = ink;
      ctx.font = `18px ${pixelFont}`;
      ctx.textAlign = "center";
      ctx.fillText(sym, bx + 15, by + 15);
    });

    // 안쪽 내용 배경
    ctx.fillStyle = "#FFF7FB";
    ctx.fillRect(winX + 2, winY + 54, winW - 4, winH - 56);

    // 3. 상단: 교표 + 학교명/제목 + 모은 배지 5개
    const emblemImg = await loadImageSafe(DATA.schoolEmblem.image);
    const embX = winX + 34;
    const embY = winY + 76;
    const embSize = 84;
    ctx.fillStyle = emblemImg ? "#FFFFFF" : "#E2E4EA";
    ctx.fillRect(embX, embY, embSize, embSize);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ink;
    ctx.strokeRect(embX, embY, embSize, embSize);
    if (emblemImg) {
      drawContainedImage(ctx, emblemImg, embX + 4, embY + 4, embSize - 8, embSize - 8);
      if (DATA.schoolEmblem.aiGenerated) {
        ctx.fillStyle = "#6B7280";
        ctx.font = `11px ${bodyFont}`;
        ctx.textAlign = "center";
        ctx.fillText(DATA.aiCreditText, embX + embSize / 2, embY + embSize + 13);
      }
    } else {
      ctx.fillStyle = "#4B5563";
      ctx.font = `20px ${pixelFont}`;
      ctx.textAlign = "center";
      ctx.fillText(DATA.schoolEmblem.label || "교표", embX + embSize / 2, embY + embSize / 2);
    }

    ctx.textAlign = "left";
    ctx.fillStyle = "#4A3F6B";
    ctx.font = `24px ${pixelFont}`;
    ctx.fillText(DATA.schoolName, embX + embSize + 20, embY + 24);
    ctx.fillStyle = ink;
    ctx.font = `36px ${pixelFont}`;
    ctx.fillText(DATA.certificateTitle, embX + embSize + 20, embY + 62);

    // 배지 5개 (오른쪽 상단)
    const badgeImages = await Promise.all(
      DATA.values.map((v) => loadImageSafe(v.badge && v.badge.image))
    );
    const bSize = 80;
    const bGap = 10;
    const badgesStartX = winX + winW - 34 - (bSize * 5 + bGap * 4);
    const badgesY = winY + 78;

    DATA.values.forEach((v, i) => {
      const bx = badgesStartX + i * (bSize + bGap);
      if (badgeImages[i]) {
        drawContainedImage(ctx, badgeImages[i], bx, badgesY - 4, bSize, bSize);
      } else {
        ctx.fillStyle = v.tintColor;
        ctx.fillRect(bx, badgesY, bSize, bSize);
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = ink;
        ctx.strokeRect(bx, badgesY, bSize, bSize);
        ctx.fillStyle = ink;
        ctx.font = `15px ${pixelFont}`;
        ctx.textAlign = "center";
        drawWrappedText(ctx, v.badge.label, bx + bSize / 2, badgesY + 32, bSize - 10, 20, 2);
      }
    });

    if (DATA.values.some((v) => v.badge && v.badge.image && v.badge.aiGenerated)) {
      ctx.fillStyle = "#6B7280";
      ctx.font = `11px ${bodyFont}`;
      ctx.textAlign = "center";
      ctx.fillText(
        DATA.badgeAiCreditText || "배지 그림: 생성형 AI로 제작",
        badgesStartX + (bSize * 5 + bGap * 4) / 2,
        badgesY + bSize + 10
      );
    }

    // 구분선
    ctx.strokeStyle = ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(winX + 34, winY + 184);
    ctx.lineTo(winX + winW - 34, winY + 184);
    ctx.stroke();

    // 4. 약속 15개 (3열 × 2행: 가치 5개 + 나의 다짐 카드, 출처 없이 약속 문장만)
    const gridX = winX + 34;
    const gridY = winY + 202;
    const gridGap = 16;
    const boxW = (winW - 68 - gridGap * 2) / 3;
    const boxH = 198;

    DATA.values.forEach((v, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = gridX + col * (boxW + gridGap);
      const by = gridY + row * (boxH + gridGap);

      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(bx, by, boxW, boxH);
      ctx.lineWidth = 3;
      ctx.strokeStyle = ink;
      ctx.strokeRect(bx, by, boxW, boxH);

      ctx.fillStyle = v.titlebarColor;
      ctx.fillRect(bx, by, boxW, 36);
      ctx.strokeRect(bx, by, boxW, 36);

      ctx.fillStyle = ink;
      ctx.font = `19px ${pixelFont}`;
      ctx.textAlign = "left";
      ctx.fillText(`${v.order}. ${v.name}`, bx + 14, by + 19);

      ctx.textBaseline = "top";
      v.promises.forEach((p, pIdx) => {
        const py = by + 44 + pIdx * 50;
        ctx.fillStyle = v.accentColor || DATA.theme.accent || "#7B61FF";
        ctx.font = `bold 14px ${pixelFont}`;
        ctx.fillText(`${pIdx + 1}.`, bx + 11, py + 1);
        ctx.fillStyle = ink;
        ctx.font = `13px ${bodyFont}`;
        drawWrappedText(ctx, p.text, bx + 30, py, boxW - 40, 16, 3);
      });
      ctx.textBaseline = "middle";
    });

    // 6번째 칸: 나의 다짐
    const pledgeX = gridX + 2 * (boxW + gridGap);
    const pledgeY = gridY + (boxH + gridGap);
    ctx.fillStyle = DATA.theme.titleYellow || "#FFF3A1";
    ctx.fillRect(pledgeX, pledgeY, boxW, boxH);
    ctx.lineWidth = 3;
    ctx.strokeStyle = ink;
    ctx.strokeRect(pledgeX, pledgeY, boxW, boxH);

    ctx.fillStyle = "#4A3F6B";
    ctx.font = `20px ${pixelFont}`;
    ctx.textAlign = "center";
    ctx.fillText("나의 다짐", pledgeX + boxW / 2, pledgeY + 46);

    ctx.fillStyle = ink;
    ctx.font = `bold 19px ${bodyFont}`;
    ctx.textBaseline = "top";
    drawWrappedText(
      ctx,
      DATA.pledgeStatement,
      pledgeX + boxW / 2,
      pledgeY + 76,
      boxW - 40,
      28,
      4
    );
    ctx.textBaseline = "middle";

    // 5. 하단: 날짜 + 이름 + 서명 + 가이드라인 출처
    const footY = winY + winH - 102;
    ctx.save();
    ctx.setLineDash([8, 6]);
    ctx.strokeStyle = "#CBB8D8";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(winX + 34, footY);
    ctx.lineTo(winX + winW - 34, footY);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.font = `24px ${pixelFont}`;
    ctx.fillText(formatKoreanDate(), winX + 34, footY + 44);

    ctx.fillStyle = "#6B7280";
    ctx.font = `13px ${bodyFont}`;
    ctx.fillText(DATA.guidelineNotice, winX + 34, footY + 76);

    // 이름
    ctx.textAlign = "left";
    ctx.fillStyle = ink;
    ctx.font = `bold 24px ${bodyFont}`;
    ctx.fillText("이름:", winX + 680, footY + 48);
    ctx.font = `bold 28px ${bodyFont}`;
    ctx.textAlign = "center";
    ctx.fillText(nameTrimmed, winX + 835, footY + 46);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(winX + 748, footY + 66);
    ctx.lineTo(winX + 922, footY + 66);
    ctx.stroke();

    // 서명 박스
    const sigBoxX = winX + 960;
    const sigBoxY = footY + 14;
    const sigBoxW = 198;
    const sigBoxH = 72;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(sigBoxX, sigBoxY, sigBoxW, sigBoxH);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sigBoxX, sigBoxY, sigBoxW, sigBoxH);

    const sigImg = await loadImageSafe(state.signatureDataUrl);
    if (sigImg) {
      drawContainedImage(ctx, sigImg, sigBoxX + 4, sigBoxY + 4, sigBoxW - 8, sigBoxH - 8);
    }

    // PNG 다운로드 실행
    try {
      const dataUrl = canvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `${DATA.schoolName}_AI에듀테크_활용약속_다짐서.png`;
      link.href = dataUrl;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast("다짐서 PNG를 내려받았어요!");
    } catch (_) {
      showToast("PNG 저장 중 문제가 생겼어요. 다시 시도해 주세요.");
    }
  }

  // ---------- 전역 클릭 이벤트 위임 ----------

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-action]");
    if (!target || target.disabled) return;

    const action = target.getAttribute("data-action");
    switch (action) {
      case "go-start":
        navigate("start");
        break;
      case "go-hub":
        navigate("hub");
        break;
      case "go-gallery":
        navigate("gallery");
        break;
      case "go-mission-gallery":
        navigate("mission-gallery");
        break;
      case "open-gallery-comic":
        openGalleryComic(Number(target.getAttribute("data-index")));
        break;
      case "open-gallery-mission":
        openGalleryMission(Number(target.getAttribute("data-index")));
        break;
      case "retry-mission":
        openGalleryMission(state.currentValueIndex);
        break;
      case "open-value":
        openValue(Number(target.getAttribute("data-index")));
        break;
      case "next-step":
        moveStep(1);
        break;
      case "prev-step":
        moveStep(-1);
        break;
      case "pick-mission": {
        const value = DATA.values[state.currentValueIndex];
        const store = getMissionStore();
        const choiceIndex = Number(target.getAttribute("data-choice"));
        const chosen = value.mission.choices[choiceIndex];
        store.missionAnswers[value.id] = choiceIndex;
        state.missionShakeKey =
          chosen && !chosen.correct ? `${value.id}:${choiceIndex}` : "";
        render();
        break;
      }
      case "pick-order-mission": {
        const value = DATA.values[state.currentValueIndex];
        const store = getMissionStore();
        const choiceIndex = Number(target.getAttribute("data-choice"));
        const choices = value.mission.choices || [];
        const chosen = choices[choiceIndex];
        if (!chosen) break;
        const placed = Array.isArray(store.missionOrder[value.id])
          ? store.missionOrder[value.id].slice()
          : [];
        if (placed.includes(choiceIndex)) break;

        const expectedOrder = placed.length + 1;
        if (chosen.order === expectedOrder) {
          placed.push(choiceIndex);
          store.missionOrder[value.id] = placed;
          store.missionWrong[value.id] = false;
          state.missionShakeKey = "";
        } else {
          store.missionWrong[value.id] = true;
          state.missionShakeKey = `${value.id}:${choiceIndex}`;
        }
        render();
        break;
      }
      case "pick-multi-mission":
      case "pick-privacy-mission": {
        const value = DATA.values[state.currentValueIndex];
        const store = getMissionStore();
        const choiceIndex = Number(target.getAttribute("data-choice"));
        const choices = value.mission.choices || [];
        const chosen = choices[choiceIndex];
        if (!chosen) break;
        const pickedList = Array.isArray(store.missionOrder[value.id])
          ? store.missionOrder[value.id].slice()
          : [];
        if (pickedList.includes(choiceIndex)) break;

        if (chosen.correct) {
          pickedList.push(choiceIndex);
          store.missionOrder[value.id] = pickedList;
          store.missionWrong[value.id] = false;
          state.missionShakeKey = "";
        } else {
          store.missionWrong[value.id] = true;
          state.missionShakeKey = `${value.id}:${choiceIndex}`;
        }
        render();
        break;
      }
      case "pick-chat-mission": {
        const value = DATA.values[state.currentValueIndex];
        const store = getMissionStore();
        const choiceIndex = Number(target.getAttribute("data-choice"));
        const choices = value.mission.choices || [];
        const chosen = choices[choiceIndex];
        if (!chosen) break;
        store.missionAnswers[value.id] = choiceIndex;
        if (chosen.correct) {
          store.missionWrong[value.id] = false;
          state.missionShakeKey = "";
        } else {
          store.missionWrong[value.id] = true;
          state.missionShakeKey = `${value.id}:${choiceIndex}`;
        }
        render();
        break;
      }
      case "pick-drop-mission": {
        if (state.suppressDropClick) break;
        const value = DATA.values[state.currentValueIndex];
        const choiceIndex = Number(target.getAttribute("data-choice"));
        applyDropChoiceToSlot(value, choiceIndex, undefined);
        break;
      }
      case "toggle-promise": {
        const value = DATA.values[state.currentValueIndex];
        const pIdx = Number(target.getAttribute("data-promise-index"));
        state.checkedPromises[value.id][pIdx] = !state.checkedPromises[value.id][pIdx];
        render();
        break;
      }
      case "earn-badge": {
        const value = DATA.values[state.currentValueIndex];
        const allChecked = state.checkedPromises[value.id].every(Boolean);
        if (!allChecked) return;
        state.earnedBadges[value.id] = true;
        navigate("badge");
        break;
      }
      case "start-loading":
        startLoadingSequence();
        break;
      case "clear-sig":
        clearSignature();
        break;
      case "download-png":
        downloadCertificatePng();
        break;
      case "reset-all":
        resetAll();
        break;
      case "toggle-sound": {
        state.soundEnabled = !state.soundEnabled;
        updateSoundButton();
        if (state.view === "comic") {
          const value = DATA.values[state.currentValueIndex];
          startComicPlayback(value);
        }
        break;
      }
      default:
        break;
    }
  });

  // 키보드 접근성 (Enter로 시작 등 자연스러운 조작)
  window.addEventListener("resize", updateStageScale);

  // 시작!
  applyThemeFromData();
  updateStageScale();
  render();
})();
