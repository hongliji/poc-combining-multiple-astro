export interface QuizHint {
  en: string;
  zh?: string;
}

export interface QuizQuestion {
  id: number;
  skill: string;
  question: string;
  options: string[];
  correctIndex: number;
  hint?: QuizHint;
  explanation: string;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function initQuizApp(): void {
  const dataEl = document.getElementById('quiz-data');
  const questionsContainer = document.getElementById('questions-container');
  const headerAnswered = document.getElementById('header-answered');
  const headerScore = document.getElementById('header-score');
  const bottomProgressText = document.getElementById('bottom-progress-text');
  const btnSubmit = document.getElementById('btn-submit') as HTMLButtonElement | null;
  const btnReset = document.getElementById('btn-reset') as HTMLButtonElement | null;
  const btnRestartSummary = document.getElementById('btn-restart-summary') as HTMLButtonElement | null;
  const warningBanner = document.getElementById('warning-banner');
  const warningText = document.getElementById('warning-text');
  const btnForceSubmit = document.getElementById('btn-force-submit') as HTMLButtonElement | null;
  const btnDismissWarning = document.getElementById('btn-dismiss-warning') as HTMLButtonElement | null;
  const scoreSummary = document.getElementById('score-summary');
  const passageToggleBtn = document.getElementById('passage-toggle') as HTMLButtonElement | null;
  const passageBody = document.getElementById('passage-body');
  const passageChevron = document.getElementById('passage-chevron');

  if (
    !dataEl ||
    !questionsContainer ||
    !headerAnswered ||
    !headerScore ||
    !bottomProgressText ||
    !btnSubmit ||
    !btnReset ||
    !warningBanner ||
    !warningText ||
    !btnForceSubmit ||
    !btnDismissWarning ||
    !scoreSummary
  ) {
    return;
  }

  let quizQuestions: QuizQuestion[] = [];
  try {
    quizQuestions = JSON.parse(dataEl.textContent || '[]') as QuizQuestion[];
  } catch (error) {
    console.error('Failed to parse quiz data payload:', error);
    return;
  }

  const userSelections = new Map<number, number>();
  const hintsOpened = new Set<number>();
  const highlightedUnanswered = new Set<number>();
  let isSubmitted = false;

  function showBanner(el: HTMLElement): void {
    el.classList.remove('hidden');
    el.classList.add('flex');
  }

  function hideBanner(el: HTMLElement): void {
    el.classList.add('hidden');
    el.classList.remove('flex');
  }

  if (passageToggleBtn && passageBody) {
    passageToggleBtn.addEventListener('click', () => {
      const isCurrentlyOpen = passageToggleBtn.getAttribute('aria-expanded') === 'true';
      const nextOpen = !isCurrentlyOpen;
      passageToggleBtn.setAttribute('aria-expanded', String(nextOpen));
      passageBody.classList.toggle('hidden', !nextOpen);
      passageToggleBtn.classList.toggle('border-b', nextOpen);
      passageToggleBtn.classList.toggle('border-indigo-100', nextOpen);
      if (passageChevron) {
        passageChevron.classList.toggle('rotate-180', nextOpen);
      }
    });
  }

  function updateProgressUI(): void {
    const answeredCount = userSelections.size;
    const total = quizQuestions.length;
    headerAnswered!.textContent = `${answeredCount} / ${total}`;

    if (!isSubmitted) {
      headerScore!.textContent = '—';
      if (answeredCount === total) {
        bottomProgressText!.innerHTML = `<i class="fa-solid fa-circle-check text-emerald-500"></i><span>All ${total} questions answered! Ready to submit.</span>`;
      } else {
        bottomProgressText!.innerHTML = `<i class="fa-solid fa-circle-info text-indigo-500"></i><span>Answered ${answeredCount} of ${total} questions.</span>`;
      }
    }
  }

  function renderQuiz(): void {
    questionsContainer!.innerHTML = quizQuestions
      .map((q, idx) => {
        const selectedIdx = userSelections.get(q.id);
        const isHintOpen = hintsOpened.has(q.id);
        const correctLetter = OPTION_LETTERS[q.correctIndex] ?? String(q.correctIndex + 1);

        const optionsHtml = q.options
          .map((optText, optIdx) => {
            const letter = OPTION_LETTERS[optIdx] ?? String(optIdx + 1);
            let labelClasses =
              'flex items-start gap-3 p-3.5 rounded-xl border-2 transition select-none';
            let letterClasses =
              'w-7 h-7 rounded-full border-2 flex items-center justify-center font-bold text-xs shrink-0 transition';
            let statusBadge = '';

            if (isSubmitted) {
              if (optIdx === q.correctIndex) {
                labelClasses +=
                  ' border-emerald-500 bg-emerald-50 text-emerald-900 cursor-default';
                letterClasses += ' bg-emerald-500 border-emerald-500 text-white';
                statusBadge =
                  '<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-xs font-bold shrink-0 mt-0.5"><i class="fa-solid fa-check mr-1"></i>Correct</span>';
              } else if (selectedIdx === optIdx && optIdx !== q.correctIndex) {
                labelClasses += ' border-rose-500 bg-rose-50 text-rose-900 cursor-default';
                letterClasses += ' bg-rose-500 border-rose-500 text-white';
                statusBadge =
                  '<span class="px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-xs font-bold shrink-0 mt-0.5"><i class="fa-solid fa-xmark mr-1"></i>Your Choice</span>';
              } else {
                labelClasses +=
                  ' border-slate-200 bg-white text-slate-500 cursor-default opacity-80';
                letterClasses += ' border-slate-200 bg-slate-100 text-slate-500';
              }
            } else if (selectedIdx === optIdx) {
              labelClasses +=
                ' border-indigo-500 bg-indigo-50 text-slate-900 cursor-pointer';
              letterClasses += ' bg-indigo-600 border-indigo-600 text-white';
            } else {
              labelClasses +=
                ' border-slate-200 bg-white text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/40 cursor-pointer';
              letterClasses += ' border-slate-300 bg-slate-100 text-slate-600';
            }

            return `
              <label class="${labelClasses}" for="q${q.id}_opt${optIdx}">
                <input
                  type="radio"
                  class="sr-only option-radio"
                  name="question_${q.id}"
                  id="q${q.id}_opt${optIdx}"
                  value="${optIdx}"
                  data-question-id="${q.id}"
                  data-option-index="${optIdx}"
                  ${selectedIdx === optIdx ? 'checked' : ''}
                  ${isSubmitted ? 'disabled' : ''}
                />
                <span class="${letterClasses}">${escapeHtml(letter)}</span>
                <span class="text-sm sm:text-base leading-snug pt-0.5 flex-grow">${escapeHtml(optText)}</span>
                ${statusBadge}
              </label>
            `;
          })
          .join('');

        const hintButtonHtml = q.hint
          ? `
            <button
              type="button"
              class="text-xs transition flex items-center gap-1 cursor-pointer ${
                isHintOpen
                  ? 'text-amber-600 font-semibold'
                  : 'text-slate-400 hover:text-indigo-600'
              }"
              data-toggle-hint="${q.id}"
              aria-expanded="${String(isHintOpen)}"
              aria-controls="hint_${q.id}"
            >
              <i class="fa-regular fa-lightbulb"></i>
              <span>${isHintOpen ? 'Hide Hint' : 'Show Hint'}</span>
            </button>
          `
          : '';

        const hintBoxHtml =
          q.hint && isHintOpen
            ? `
              <div class="mt-4 p-3.5 bg-amber-50 text-amber-800 text-xs sm:text-sm rounded-xl border border-amber-200/60 flex items-start gap-2" id="hint_${q.id}">
                <i class="fa-solid fa-circle-info text-amber-500 mt-0.5 shrink-0"></i>
                <div>
                  <div><strong>Reading Clue:</strong> ${escapeHtml(q.hint.en)}</div>
                  ${q.hint.zh ? `<div class="mt-1 opacity-90">${escapeHtml(q.hint.zh)}</div>` : ''}
                </div>
              </div>
            `
            : '';

        let explanationHtml = '';
        if (isSubmitted) {
          const isUserCorrect = selectedIdx === q.correctIndex;
          const statusTitle = isUserCorrect
            ? 'Correct!'
            : selectedIdx === undefined
              ? `Unanswered — Correct Answer: (${correctLetter})`
              : `Incorrect — Correct Answer: (${correctLetter})`;

          const boxClasses = isUserCorrect
            ? 'mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm'
            : 'mt-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm';

          const statusIcon = isUserCorrect
            ? '<i class="fa-solid fa-circle-check text-emerald-600"></i>'
            : '<i class="fa-solid fa-circle-xmark text-rose-600"></i>';

          explanationHtml = `
            <div class="${boxClasses}">
              <div class="font-bold flex items-center gap-1.5 mb-1">
                ${statusIcon}
                <span>${escapeHtml(statusTitle)}</span>
              </div>
              <div class="leading-relaxed">${escapeHtml(q.explanation)}</div>
            </div>
          `;
        }

        const isHighlighted = !isSubmitted && highlightedUnanswered.has(q.id);
        const cardClasses = isHighlighted
          ? 'bg-white rounded-2xl p-6 shadow-sm border border-amber-400 ring-2 ring-amber-200 transition hover:shadow-md'
          : 'bg-white rounded-2xl p-6 shadow-sm border border-slate-200 transition hover:shadow-md';

        return `
          <article class="${cardClasses}" id="qcard_${q.id}">
            <div class="flex items-center justify-between gap-3 mb-3 flex-wrap">
              <div class="flex items-center gap-2.5">
                <span class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-bold">
                  Q${idx + 1}
                </span>
                <span class="text-xs font-semibold text-slate-400 uppercase tracking-wide">
                  ${escapeHtml(q.skill)}
                </span>
              </div>
              ${hintButtonHtml}
            </div>

            <div class="text-slate-800 leading-relaxed font-semibold text-base sm:text-lg mb-4">
              ${escapeHtml(q.question)}
            </div>

            <div class="space-y-2.5" role="radiogroup" aria-label="Question ${idx + 1} options">
              ${optionsHtml}
            </div>

            ${hintBoxHtml}
            ${explanationHtml}
          </article>
        `;
      })
      .join('');

    updateProgressUI();
  }

  function gradeQuiz(): void {
    isSubmitted = true;
    highlightedUnanswered.clear();
    hideBanner(warningBanner!);

    let correctCount = 0;
    for (const q of quizQuestions) {
      if (userSelections.get(q.id) === q.correctIndex) {
        correctCount++;
      }
    }

    const total = quizQuestions.length;
    const percentage = total > 0 ? Math.round((correctCount / total) * 100) : 0;

    headerScore!.textContent = `${correctCount} / ${total}`;
    bottomProgressText!.innerHTML = `<i class="fa-solid fa-trophy text-amber-500"></i><span>Quiz graded! You scored ${correctCount} out of ${total} (${percentage}%).</span>`;
    btnSubmit!.disabled = true;

    const percentEl = document.getElementById('summary-percent');
    const fractionEl = document.getElementById('summary-fraction');
    const statCorrectEl = document.getElementById('stat-correct');
    const statIncorrectEl = document.getElementById('stat-incorrect');
    const statHintsEl = document.getElementById('stat-hints');
    const headingEl = document.getElementById('summary-heading');
    const feedbackEl = document.getElementById('summary-feedback');

    if (percentEl) percentEl.textContent = `${percentage}%`;
    if (fractionEl) fractionEl.textContent = `${correctCount} / ${total} Correct`;
    if (statCorrectEl) statCorrectEl.textContent = String(correctCount);
    if (statIncorrectEl) statIncorrectEl.textContent = String(total - correctCount);
    if (statHintsEl) statHintsEl.textContent = String(hintsOpened.size);

    if (headingEl && feedbackEl) {
      if (percentage === 100) {
        headingEl.textContent = 'Outstanding! Perfect Score!';
        feedbackEl.textContent =
          'You mastered every main idea, detail, inference, and vocabulary item in this quiz.';
      } else if (percentage >= 75) {
        headingEl.textContent = 'Great Job on Your Comprehension!';
        feedbackEl.textContent =
          'You understood most of the material well. Check any highlighted explanations above to review missed details.';
      } else if (percentage >= 50) {
        headingEl.textContent = 'Good Effort — Keep Practicing!';
        feedbackEl.textContent =
          'Review the explanations above, then click Reset Quiz to try again.';
      } else {
        headingEl.textContent = 'Keep Reading & Exploring!';
        feedbackEl.textContent =
          'Use the reading passage at the top and the hints on each question to guide your next attempt.';
      }
    }

    renderQuiz();
    scoreSummary!.classList.remove('hidden');
    scoreSummary!.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetQuiz(): void {
    userSelections.clear();
    hintsOpened.clear();
    highlightedUnanswered.clear();
    isSubmitted = false;

    hideBanner(warningBanner!);
    scoreSummary!.classList.add('hidden');
    btnSubmit!.disabled = false;

    renderQuiz();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  questionsContainer.addEventListener('change', (event) => {
    if (isSubmitted) return;
    const target = event.target as HTMLInputElement | null;
    if (!target || !target.matches('input.option-radio')) return;

    const questionId = Number(target.dataset.questionId);
    const optionIndex = Number(target.dataset.optionIndex);
    if (Number.isNaN(questionId) || Number.isNaN(optionIndex)) return;

    userSelections.set(questionId, optionIndex);
    highlightedUnanswered.delete(questionId);

    if (userSelections.size === quizQuestions.length) {
      hideBanner(warningBanner);
    }

    renderQuiz();
  });

  questionsContainer.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const hintBtn = target?.closest<HTMLButtonElement>('button[data-toggle-hint]');
    if (!hintBtn) return;

    const questionId = Number(hintBtn.dataset.toggleHint);
    if (Number.isNaN(questionId)) return;

    if (hintsOpened.has(questionId)) {
      hintsOpened.delete(questionId);
    } else {
      hintsOpened.add(questionId);
    }

    renderQuiz();
  });

  btnSubmit.addEventListener('click', () => {
    if (isSubmitted) return;

    const unanswered = quizQuestions.filter((q) => !userSelections.has(q.id));
    if (unanswered.length > 0) {
      highlightedUnanswered.clear();
      unanswered.forEach((q) => highlightedUnanswered.add(q.id));
      renderQuiz();

      warningText.textContent = `You have ${unanswered.length} unanswered question${unanswered.length > 1 ? 's' : ''} (highlighted in amber). Grade anyway?`;
      showBanner(warningBanner);
      warningBanner.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      gradeQuiz();
    }
  });

  btnForceSubmit.addEventListener('click', gradeQuiz);

  btnDismissWarning.addEventListener('click', () => {
    hideBanner(warningBanner);
  });

  btnReset.addEventListener('click', resetQuiz);
  if (btnRestartSummary) {
    btnRestartSummary.addEventListener('click', resetQuiz);
  }

  renderQuiz();
}
