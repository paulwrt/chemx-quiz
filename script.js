(() => {
  "use strict";

  const QUESTIONS = [
    {
      title: "Chem-X as Driver for Efficiency",
      text: "Switching from manual paperwork to the Chem-X data space allows for more comprehensive reporting with significantly less effort. What is the direct result of this 'Data-Centric' shift?",
      answers: [
        "Higher administrative costs",
        "Lower costs and automated sustainability tracking",
        "More printers but less paper needed at the office"
      ],
      correctIndex: 1,
      popup:
        "Chem-X helps companies exchange data more efficiently across the value chain. This reduces manual effort and supports more reliable sustainability reporting."
    },
    {
      title: "Global Standards for Global Supply Chains",
      text: "To ensure your material data doesn't get 'lost in translation' when moving between different industries, what is the core secret of the Chem-X ecosystem?",
      answers: [
        "A secret code only for chemists",
        "Interoperability through global standardization",
        "Sending data via physical USB sticks"
      ],
      correctIndex: 1,
      popup:
        "Chem-X uses shared standards so information can be understood across different industries. That makes data exchange more scalable, trustworthy, and future-ready."
    },
    {
      title: "Chem-X as Foundational Enabler",
      text: "The EU’s Digital Product Passport (DPP) will soon be a legal requirement for most products. How does Chem-X support the chemical industry in this transition?",
      answers: [
        "It provides a temporary delay",
        "It acts as the enabler that makes the DPP technically possible",
        "It replaces the need for any passports"
      ],
      correctIndex: 1,
      popup:
        "Chem-X helps material data move from suppliers into downstream product systems. This creates the digital foundation needed for future Digital Product Passport requirements."
    },
    {
      title: "The Innovation Hub of Chem-X",
      text: "Chem-X is designed for the entire value chain. How does the project ensure that Small and Medium Enterprises (SMEs) can join and connect to large end-customer segments like the semiconductor or automotive industry?",
      answers: [
        "Through simple standards and low-entry barriers",
        "By requiring a 2-year training course",
        "Only companies with 5,000+ employees can join"
      ],
      correctIndex: 0,
      popup:
        "Chem-X lowers technical barriers so smaller companies can participate more easily. This helps SMEs connect their innovation to major industrial ecosystems."
    }
  ];

  const SCREEN = {
    START: "start",
    QUESTION: "question",
    RESULT: "result"
  };

  const HASH = {
    START: "#start",
    RESULT: "#result",
    question(index) {
      return `#question-${index + 1}`;
    }
  };

  const FEEDBACK = {
    success: "Correct. Data point validated.",
    error: "Not quite. Please try again."
  };

  const SELECTORS = {
    startScreen: "start-screen",
    quizScreen: "quiz-screen",
    resultScreen: "result-screen",
    startBtn: "start-btn",
    questionCounter: "question-counter",
    questionTitle: "question-title",
    questionText: "question-text",
    answers: "answers",
    feedback: "feedback",
    progressText: "progress-text",
    progressFill: "progress-fill",
    popupOverlay: "popup-overlay",
    popupText: "popup-text",
    popupClose: "popup-close",
    timestamp: "timestamp"
  };

  const state = {
    currentQuestionIndex: 0,
    validatedCount: 0,
    completedAt: "",
    isLocked: false,
    activePopupTimer: null,
    activeResetTimer: null
  };

  const els = getDomReferences();

  if (!els) {
    return;
  }

  validateQuestions(QUESTIONS);
  bindEvents();
  initialize();

  function getDomReferences() {
    const refs = {};

    for (const [key, id] of Object.entries(SELECTORS)) {
      refs[key] = document.getElementById(id);
    }

    const missing = Object.entries(refs)
      .filter(([, element]) => !element)
      .map(([key]) => key);

    if (missing.length > 0) {
      console.error(
        "[Chem-X Quiz] Missing required DOM elements:",
        missing.join(", ")
      );
      return null;
    }

    return refs;
  }

  function validateQuestions(questions) {
    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("[Chem-X Quiz] QUESTIONS must be a non-empty array.");
    }

    questions.forEach((question, index) => {
      const hasValidAnswers =
        Array.isArray(question.answers) && question.answers.length >= 2;

      const hasValidCorrectIndex =
        Number.isInteger(question.correctIndex) &&
        question.correctIndex >= 0 &&
        question.correctIndex < question.answers.length;

      if (
        typeof question.title !== "string" ||
        typeof question.text !== "string" ||
        typeof question.popup !== "string" ||
        !hasValidAnswers ||
        !hasValidCorrectIndex
      ) {
        throw new Error(
          `[Chem-X Quiz] Invalid question configuration at index ${index}.`
        );
      }
    });
  }

  function bindEvents() {
    els.startBtn.addEventListener("click", onStartClick);
    els.popupClose.addEventListener("click", onPopupClose);
    window.addEventListener("popstate", onPopState);

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && isPopupOpen()) {
        onPopupClose();
      }
    });
  }

  function initialize() {
    const historyState = normalizeHistoryState(window.history.state);
    const hashState = parseHash(window.location.hash);
    const initialState = historyState || hashState || createStartState();

    applyState(initialState, { syncHistory: true, replace: true });
  }

  function onStartClick() {
    resetTimers();

    state.currentQuestionIndex = 0;
    state.validatedCount = 0;
    state.completedAt = "";
    state.isLocked = false;

    const nextState = createQuestionState(0, 0);
    applyState(nextState, { syncHistory: true, replace: false });
  }

  function onAnswerClick(answerIndex, buttonElement) {
    if (state.isLocked) {
      return;
    }

    const currentQuestion = QUESTIONS[state.currentQuestionIndex];
    if (!currentQuestion) {
      console.error("[Chem-X Quiz] No question found for current index.");
      return;
    }

    state.isLocked = true;
    clearFeedback();
    setAnswersDisabled(true);

    const allButtons = getAnswerButtons();
    allButtons.forEach((button) => {
      button.classList.remove("wrong", "correct");
    });

    const isCorrect = answerIndex === currentQuestion.correctIndex;

    if (isCorrect) {
      buttonElement.classList.add("correct");
      setFeedback(FEEDBACK.success);
      els.popupText.textContent = currentQuestion.popup;

      state.activePopupTimer = window.setTimeout(() => {
        state.activePopupTimer = null;
        openPopup();
      }, 350);

      return;
    }

    buttonElement.classList.add("wrong");
    setFeedback(FEEDBACK.error);

    state.activeResetTimer = window.setTimeout(() => {
      state.activeResetTimer = null;
      buttonElement.classList.remove("wrong");
      setAnswersDisabled(false);
      clearFeedback();
      state.isLocked = false;
    }, 900);
  }

  function onPopupClose() {
    if (!isPopupOpen() && !state.isLocked) {
      return;
    }

    closePopup();

    const nextValidatedCount = Math.min(
      state.validatedCount + 1,
      QUESTIONS.length
    );
    const nextQuestionIndex = state.currentQuestionIndex + 1;

    state.validatedCount = nextValidatedCount;
    state.currentQuestionIndex = nextQuestionIndex;
    state.isLocked = false;

    if (nextQuestionIndex < QUESTIONS.length) {
      applyState(createQuestionState(nextQuestionIndex, nextValidatedCount), {
        syncHistory: true,
        replace: false
      });
      return;
    }

    const completedAt = new Date().toLocaleString("de-DE");
    state.completedAt = completedAt;

    applyState(createResultState(completedAt), {
      syncHistory: true,
      replace: false
    });
  }

  function onPopState(event) {
    resetTimers();

    const nextState = normalizeHistoryState(event.state) || createStartState();
    applyState(nextState, { syncHistory: false, replace: true });
  }

  function applyState(nextState, options = {}) {
    const { syncHistory = false, replace = false } = options;
    const normalized = normalizeHistoryState(nextState) || createStartState();

    resetTransientUi();
    syncRuntimeState(normalized);
    render(normalized);

    if (syncHistory) {
      const url = getUrlForState(normalized);

      if (replace) {
        window.history.replaceState(normalized, "", url);
      } else {
        window.history.pushState(normalized, "", url);
      }
    }
  }

  function render(currentState) {
    switch (currentState.screen) {
      case SCREEN.START:
        renderStartScreen();
        break;
      case SCREEN.QUESTION:
        renderQuestionScreen(currentState.questionIndex, currentState.validatedCount);
        break;
      case SCREEN.RESULT:
        renderResultScreen(currentState.completedAt);
        break;
      default:
        renderStartScreen();
        break;
    }
  }

  function renderStartScreen() {
    showOnlyScreen(SCREEN.START);
    updateProgress(0);
    clearFeedback();
    closePopup();
  }

  function renderQuestionScreen(questionIndex, validatedCount) {
    const question = QUESTIONS[questionIndex];

    if (!question) {
      console.warn("[Chem-X Quiz] Invalid question index. Falling back to start.");
      applyState(createStartState(), { syncHistory: true, replace: true });
      return;
    }

    showOnlyScreen(SCREEN.QUESTION);
    closePopup();
    clearFeedback();
    updateProgress(validatedCount);
    renderQuestion(questionIndex, question);
  }

  function renderResultScreen(completedAt) {
    showOnlyScreen(SCREEN.RESULT);
    closePopup();
    clearFeedback();
    updateProgress(QUESTIONS.length);
    els.timestamp.textContent = completedAt || new Date().toLocaleString("de-DE");
  }

  function renderQuestion(questionIndex, question) {
    els.questionCounter.textContent = `Question ${questionIndex + 1}`;
    els.questionTitle.textContent = question.title;
    els.questionText.textContent = question.text;
    els.answers.innerHTML = "";

    question.answers.forEach((answerText, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "answer-btn";
      button.setAttribute("data-answer-index", String(index));
      button.setAttribute(
        "aria-label",
        `Answer ${index + 1}: ${answerText}`
      );

      const letter = document.createElement("span");
      letter.className = "answer-letter";
      letter.textContent = getAnswerLetter(index);

      const text = document.createElement("span");
      text.className = "answer-text";
      text.textContent = answerText;

      button.append(letter, text);
      button.addEventListener("click", () => onAnswerClick(index, button));

      els.answers.appendChild(button);
    });
  }

  function updateProgress(validatedCount) {
    const safeValidatedCount = clamp(validatedCount, 0, QUESTIONS.length);
    const progressPercent =
      QUESTIONS.length === 0 ? 0 : (safeValidatedCount / QUESTIONS.length) * 100;

    els.progressText.textContent = `${safeValidatedCount} / ${QUESTIONS.length} validated`;
    els.progressFill.style.width = `${progressPercent}%`;
    els.progressFill.setAttribute("aria-valuenow", String(safeValidatedCount));
  }

  function showOnlyScreen(screen) {
    els.startScreen.classList.toggle("hidden", screen !== SCREEN.START);
    els.quizScreen.classList.toggle("hidden", screen !== SCREEN.QUESTION);
    els.resultScreen.classList.toggle("hidden", screen !== SCREEN.RESULT);
  }

  function openPopup() {
    els.popupOverlay.classList.remove("hidden");
  }

  function closePopup() {
    els.popupOverlay.classList.add("hidden");
  }

  function isPopupOpen() {
    return !els.popupOverlay.classList.contains("hidden");
  }

  function setFeedback(message) {
    els.feedback.textContent = message;
  }

  function clearFeedback() {
    els.feedback.textContent = "";
  }

  function setAnswersDisabled(disabled) {
    getAnswerButtons().forEach((button) => {
      button.disabled = disabled;
    });
  }

  function getAnswerButtons() {
    return Array.from(els.answers.querySelectorAll(".answer-btn"));
  }

  function resetTransientUi() {
    resetTimers();
    state.isLocked = false;
    closePopup();
    clearFeedback();
  }

  function resetTimers() {
    if (state.activePopupTimer !== null) {
      window.clearTimeout(state.activePopupTimer);
      state.activePopupTimer = null;
    }

    if (state.activeResetTimer !== null) {
      window.clearTimeout(state.activeResetTimer);
      state.activeResetTimer = null;
    }
  }

  function syncRuntimeState(nextState) {
    state.currentQuestionIndex =
      typeof nextState.questionIndex === "number"
        ? nextState.questionIndex
        : 0;

    state.validatedCount =
      typeof nextState.validatedCount === "number"
        ? nextState.validatedCount
        : 0;

    state.completedAt =
      typeof nextState.completedAt === "string" ? nextState.completedAt : "";
  }

  function normalizeHistoryState(rawState) {
    if (!rawState || typeof rawState !== "object") {
      return null;
    }

    if (rawState.screen === SCREEN.START) {
      return createStartState();
    }

    if (rawState.screen === SCREEN.QUESTION) {
      const questionIndex = clamp(
        Number(rawState.questionIndex),
        0,
        QUESTIONS.length - 1
      );
      const validatedCount = clamp(
        Number(rawState.validatedCount),
        0,
        QUESTIONS.length
      );

      return createQuestionState(questionIndex, validatedCount);
    }

    if (rawState.screen === SCREEN.RESULT) {
      return createResultState(
        typeof rawState.completedAt === "string" ? rawState.completedAt : ""
      );
    }

    return null;
  }

  function parseHash(hash) {
    if (!hash) {
      return null;
    }

    if (hash === HASH.START) {
      return createStartState();
    }

    if (hash === HASH.RESULT) {
      return createResultState("");
    }

    const match = /^#question-(\d+)$/.exec(hash);
    if (!match) {
      return null;
    }

    const oneBasedIndex = Number(match[1]);
    if (!Number.isInteger(oneBasedIndex) || oneBasedIndex < 1) {
      return null;
    }

    const questionIndex = clamp(oneBasedIndex - 1, 0, QUESTIONS.length - 1);
    const validatedCount = clamp(questionIndex, 0, QUESTIONS.length);

    return createQuestionState(questionIndex, validatedCount);
  }

  function createStartState() {
    return {
      screen: SCREEN.START
    };
  }

  function createQuestionState(questionIndex, validatedCount) {
    return {
      screen: SCREEN.QUESTION,
      questionIndex: clamp(questionIndex, 0, QUESTIONS.length - 1),
      validatedCount: clamp(validatedCount, 0, QUESTIONS.length)
    };
  }

  function createResultState(completedAt) {
    return {
      screen: SCREEN.RESULT,
      validatedCount: QUESTIONS.length,
      completedAt:
        typeof completedAt === "string" ? completedAt : ""
    };
  }

  function getUrlForState(appState) {
    switch (appState.screen) {
      case SCREEN.START:
        return HASH.START;
      case SCREEN.QUESTION:
        return HASH.question(appState.questionIndex);
      case SCREEN.RESULT:
        return HASH.RESULT;
      default:
        return HASH.START;
    }
  }

  function getAnswerLetter(index) {
    return String.fromCharCode(65 + index);
  }

  function clamp(value, min, max) {
    if (!Number.isFinite(value)) {
      return min;
    }
    return Math.min(Math.max(value, min), max);
  }
})();