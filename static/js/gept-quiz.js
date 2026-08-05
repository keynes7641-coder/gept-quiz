document.addEventListener('DOMContentLoaded', () => {
  // Application State
  const state = {
    level: 'elementary', // elementary, intermediate, high_intermediate
    quizType: 'c2e', // c2e (中翻英), e2c (英翻中), spelling (單字測驗)
    questionCount: 10,
    wordBank: [],
    questions: [],
    currentIndex: 0,
    userAnswers: [],
    cumulative: {
      elementary: { correct: 0, total: 0 },
      intermediate: { correct: 0, total: 0 },
      high_intermediate: { correct: 0, total: 0 }
    }
  };

  // DOM Elements
  const settingsSection = document.getElementById('settings-section');
  const quizSection = document.getElementById('quiz-section');
  const summarySection = document.getElementById('summary-section');

  const levelSelect = document.getElementById('level-select');
  const typeSelect = document.getElementById('type-select');
  const countSelect = document.getElementById('count-select');
  const btnStart = document.getElementById('btn-start');
  const btnResetScores = document.getElementById('btn-reset-scores');

  // Stats Elements
  const statElemValue = document.getElementById('stat-elem-value');
  const statElemPercent = document.getElementById('stat-elem-percent');
  const statInterValue = document.getElementById('stat-inter-value');
  const statInterPercent = document.getElementById('stat-inter-percent');
  const statHighValue = document.getElementById('stat-high-value');
  const statHighPercent = document.getElementById('stat-high-percent');

  // Quiz Elements
  const quizProgressText = document.getElementById('quiz-progress-text');
  const progressBarFill = document.getElementById('progress-bar-fill');
  const promptPos = document.getElementById('prompt-pos');
  const promptText = document.getElementById('prompt-text');
  const mcOptionsContainer = document.getElementById('mc-options-container');
  const spellingContainer = document.getElementById('spelling-container');
  const spellingInput = document.getElementById('spelling-input');
  const btnSubmitSpelling = document.getElementById('btn-submit-spelling');
  const feedbackBanner = document.getElementById('feedback-banner');
  const feedbackStatusText = document.getElementById('feedback-status-text');
  const feedbackCorrectAnswer = document.getElementById('feedback-correct-answer');
  const btnNext = document.getElementById('btn-next');

  // Summary Elements
  const summaryScoreText = document.getElementById('summary-score-text');
  const summaryPercentageText = document.getElementById('summary-percentage-text');
  const reviewTableBody = document.getElementById('review-table-body');
  const btnRestart = document.getElementById('btn-restart');
  const btnExportTxt = document.getElementById('btn-export-txt');
  const btnExportDocx = document.getElementById('btn-export-docx');
  const btnExportXlsx = document.getElementById('btn-export-xlsx');
  const btnExportPdf = document.getElementById('btn-export-pdf');

  // Load Cumulative Scores from LocalStorage
  function loadCumulativeScores() {
    const saved = localStorage.getItem('gept_cumulative_scores_v1');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        state.cumulative = { ...state.cumulative, ...parsed };
      } catch (e) {
        console.error('Failed to parse saved scores:', e);
      }
    }
    updateScoreboardUI();
  }

  function saveCumulativeScores() {
    localStorage.setItem('gept_cumulative_scores_v1', JSON.stringify(state.cumulative));
    updateScoreboardUI();
  }

  function updateScoreboardUI() {
    const calc = (item) => {
      const pct = item.total > 0 ? ((item.correct / item.total) * 100).toFixed(1) : '0.0';
      return { text: `${item.correct} / ${item.total}`, pct: `(${pct}%)` };
    };

    const elem = calc(state.cumulative.elementary);
    statElemValue.textContent = elem.text;
    statElemPercent.textContent = elem.pct;

    const inter = calc(state.cumulative.intermediate);
    statInterValue.textContent = inter.text;
    statInterPercent.textContent = inter.pct;

    const high = calc(state.cumulative.high_intermediate);
    statHighValue.textContent = high.text;
    statHighPercent.textContent = high.pct;
  }

  // Load Word Bank JSON based on level
  async function loadWordBank(level) {
    const fileNameMap = {
      elementary: 'elementary.json',
      intermediate: 'intermediate.json',
      high_intermediate: 'high_intermediate.json'
    };
    try {
      let res = await fetch(`data/${fileNameMap[level]}`).catch(() => null);
      if (!res || !res.ok) {
        res = await fetch(`./data/${fileNameMap[level]}`);
      }
      if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
      const data = await res.json();
      state.wordBank = data;
      return data;
    } catch (err) {
      console.error('Failed to load word bank:', err);
      alert('載入單字庫失敗，請重試！');
      return [];
    }
  }

  // Shuffle Array Helper
  function shuffle(array) {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Generate Questions
  function generateQuestions() {
    const bank = state.wordBank;
    const shuffledBank = shuffle(bank);
    const count = Math.min(state.questionCount, shuffledBank.length);
    const selected = shuffledBank.slice(0, count);

    state.questions = selected.map(targetItem => {
      // Pick 3 distractors from wordBank excluding targetItem
      const otherItems = bank.filter(b => b.word.toLowerCase() !== targetItem.word.toLowerCase());
      const shuffledOthers = shuffle(otherItems).slice(0, 3);
      const options = shuffle([targetItem, ...shuffledOthers]);

      return {
        target: targetItem,
        options: options
      };
    });

    state.currentIndex = 0;
    state.userAnswers = [];
  }

  // Start Quiz Event
  btnStart.addEventListener('click', async () => {
    state.level = levelSelect.value;
    state.quizType = typeSelect.value;
    state.questionCount = parseInt(countSelect.value, 10);

    btnStart.disabled = true;
    btnStart.textContent = '載入單字庫中...';

    await loadWordBank(state.level);
    btnStart.disabled = false;
    btnStart.textContent = '開始測驗';

    if (state.wordBank.length === 0) return;

    generateQuestions();

    settingsSection.classList.add('hidden');
    summarySection.classList.add('hidden');
    quizSection.classList.remove('hidden');

    renderCurrentQuestion();
  });

  // Render Current Question
  function renderCurrentQuestion() {
    const q = state.questions[state.currentIndex];
    const total = state.questions.length;
    const qNum = state.currentIndex + 1;

    quizProgressText.textContent = `第 ${qNum} / ${total} 題`;
    progressBarFill.style.width = `${(qNum / total) * 100}%`;

    feedbackBanner.className = 'feedback-banner';
    feedbackBanner.style.display = 'none';
    btnNext.classList.add('hidden');

    promptPos.textContent = q.target.pos || '詞性';

    if (state.quizType === 'c2e') {
      // 中翻英：題目顯中文，選項為英文
      promptText.textContent = q.target.meaning;
      mcOptionsContainer.classList.remove('hidden');
      spellingContainer.classList.add('hidden');
      renderMCOptions(q, 'word');
    } else if (state.quizType === 'e2c') {
      // 英翻中：題目顯英文，選項為中文
      promptText.textContent = q.target.word;
      mcOptionsContainer.classList.remove('hidden');
      spellingContainer.classList.add('hidden');
      renderMCOptions(q, 'meaning');
    } else if (state.quizType === 'spelling') {
      // 單字測驗：題目顯中文，填空輸入英文
      promptText.textContent = q.target.meaning;
      mcOptionsContainer.classList.add('hidden');
      spellingContainer.classList.remove('hidden');
      spellingInput.value = '';
      spellingInput.disabled = false;
      btnSubmitSpelling.disabled = false;
      spellingInput.focus();
    }
  }

  // Render Multiple Choice Options
  function renderMCOptions(question, displayKey) {
    mcOptionsContainer.innerHTML = '';
    const keys = ['A', 'B', 'C', 'D'];

    question.options.forEach((opt, idx) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.innerHTML = `<span class="option-key">${keys[idx]}</span><span>${opt[displayKey]}</span>`;
      btn.addEventListener('click', () => handleMCAnswer(idx));
      mcOptionsContainer.appendChild(btn);
    });
  }

  // Handle MC Answer Selection
  function handleMCAnswer(selectedIndex) {
    const q = state.questions[state.currentIndex];
    const optionBtns = mcOptionsContainer.querySelectorAll('.option-btn');

    // Disable all options
    optionBtns.forEach(btn => btn.disabled = true);

    const selectedOption = q.options[selectedIndex];
    const isCorrect = selectedOption.word.toLowerCase() === q.target.word.toLowerCase();

    // Mark buttons correct/incorrect
    q.options.forEach((opt, idx) => {
      if (opt.word.toLowerCase() === q.target.word.toLowerCase()) {
        optionBtns[idx].classList.add('correct');
      }
      if (idx === selectedIndex && !isCorrect) {
        optionBtns[idx].classList.add('incorrect');
      }
    });

    const userAnsStr = state.quizType === 'c2e' ? selectedOption.word : selectedOption.meaning;
    const correctAnsStr = state.quizType === 'c2e' ? q.target.word : q.target.meaning;

    recordAnswer(isCorrect, userAnsStr, correctAnsStr);
    showFeedback(isCorrect, q.target.word, q.target.meaning);
  }

  // Handle Spelling Answer Submission
  function handleSpellingAnswer() {
    const q = state.questions[state.currentIndex];
    const userVal = spellingInput.value.trim();

    if (!userVal) return;

    spellingInput.disabled = true;
    btnSubmitSpelling.disabled = true;

    const isCorrect = userVal.toLowerCase() === q.target.word.toLowerCase();

    recordAnswer(isCorrect, userVal, q.target.word);
    showFeedback(isCorrect, q.target.word, q.target.meaning);
  }

  btnSubmitSpelling.addEventListener('click', handleSpellingAnswer);
  spellingInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleSpellingAnswer();
  });

  // Record Answer & Update Cumulative Scores
  function recordAnswer(isCorrect, userAnswer, correctAnswer) {
    const q = state.questions[state.currentIndex];
    state.userAnswers.push({
      question: q,
      isCorrect,
      userAnswer,
      correctAnswer
    });

    state.cumulative[state.level].total += 1;
    if (isCorrect) {
      state.cumulative[state.level].correct += 1;
    }
    saveCumulativeScores();
  }

  // Display Feedback Banner
  function showFeedback(isCorrect, targetWord, targetMeaning) {
    feedbackBanner.className = 'feedback-banner ' + (isCorrect ? 'correct' : 'incorrect');
    feedbackBanner.style.display = 'block';

    if (isCorrect) {
      feedbackStatusText.innerHTML = '🎉 答對了！好棒！';
      feedbackCorrectAnswer.innerHTML = `<strong>${targetWord}</strong> (${targetMeaning})`;
    } else {
      feedbackStatusText.innerHTML = '❌ 答錯了！請看正確答案：';
      feedbackCorrectAnswer.innerHTML = `正確答案為：<strong>${targetWord}</strong> — ${targetMeaning}`;
    }

    btnNext.classList.remove('hidden');
    btnNext.focus();
  }

  // Next Question Button Event
  btnNext.addEventListener('click', () => {
    state.currentIndex += 1;
    if (state.currentIndex < state.questions.length) {
      renderCurrentQuestion();
    } else {
      renderSummary();
    }
  });

  // Render Quiz Summary Page
  function renderSummary() {
    quizSection.classList.add('hidden');
    summarySection.classList.remove('hidden');

    const total = state.userAnswers.length;
    const correctCount = state.userAnswers.filter(a => a.isCorrect).length;
    const pct = total > 0 ? ((correctCount / total) * 100).toFixed(1) : '0.0';

    summaryScoreText.textContent = `${correctCount} / ${total}`;
    summaryPercentageText.textContent = `得分答對率：${pct}%`;

    // Render Review Table
    reviewTableBody.innerHTML = '';
    state.userAnswers.forEach((ans, idx) => {
      const tr = document.createElement('tr');
      const target = ans.question.target;

      let promptStr = '';
      if (state.quizType === 'c2e' || state.quizType === 'spelling') {
        promptStr = `${target.meaning} (${target.pos})`;
      } else {
        promptStr = `${target.word} (${target.pos})`;
      }

      tr.innerHTML = `
        <td>${idx + 1}</td>
        <td><strong>${promptStr}</strong></td>
        <td>${ans.userAnswer}</td>
        <td><strong>${ans.correctAnswer}</strong></td>
        <td>
          <span class="status-tag ${ans.isCorrect ? 'correct' : 'incorrect'}">
            ${ans.isCorrect ? '✓ 正確' : '✗ 錯誤'}
          </span>
        </td>
      `;
      reviewTableBody.appendChild(tr);
    });
  }

  // Restart Quiz Button
  btnRestart.addEventListener('click', () => {
    summarySection.classList.add('hidden');
    settingsSection.classList.remove('hidden');
  });

  // Reset Scoreboard Button
  btnResetScores.addEventListener('click', () => {
    if (confirm('確定要清空累計成績紀錄嗎？')) {
      state.cumulative = {
        elementary: { correct: 0, total: 0 },
        intermediate: { correct: 0, total: 0 },
        high_intermediate: { correct: 0, total: 0 }
      };
      saveCumulativeScores();
    }
  });

  // ==================== Export Functions ====================

  // Level Chinese Name Map
  const levelNames = {
    elementary: '初級',
    intermediate: '中級',
    high_intermediate: '中高級'
  };

  // 1. Export TXT
  btnExportTxt.addEventListener('click', () => {
    let txt = `=======================================\n`;
    txt += `  GEPT 全民英檢單字測驗結果總結報告\n`;
    txt += `=======================================\n`;
    txt += `測驗級別：${levelNames[state.level]}\n`;
    txt += `測驗類型：${typeSelect.options[typeSelect.selectedIndex].text}\n`;
    txt += `總答對數：${summaryScoreText.textContent}\n`;
    txt += `答對率  ：${summaryPercentageText.textContent}\n`;
    txt += `---------------------------------------\n\n`;
    txt += `詳細題目與答題明細：\n\n`;

    state.userAnswers.forEach((ans, idx) => {
      const t = ans.question.target;
      txt += `[第 ${idx + 1} 題] ${ans.isCorrect ? '【正確】' : '【錯誤】'}\n`;
      txt += `  單字：${t.word}\n`;
      txt += `  詞性：${t.pos}\n`;
      txt += `  釋義：${t.meaning}\n`;
      txt += `  您的回答：${ans.userAnswer}\n`;
      txt += `  正確答案：${ans.correctAnswer}\n\n`;
    });

    const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
    saveAsBlob(blob, `GEPT_Quiz_Result_${formatTimestamp()}.txt`);
  });

  // 2. Export Excel (XLSX)
  btnExportXlsx.addEventListener('click', () => {
    if (typeof XLSX === 'undefined') {
      alert('Excel 匯出元件載入中，請稍後再試！');
      return;
    }

    const data = [
      ['GEPT 全民英檢單字測驗結果總結報告'],
      ['測驗級別', levelNames[state.level]],
      ['測驗類型', typeSelect.options[typeSelect.selectedIndex].text],
      ['總成績', summaryScoreText.textContent],
      ['答對率', summaryPercentageText.textContent],
      [],
      ['題號', '題目/單字', '詞性', '中文釋義', '您的回答', '正確答案', '結果']
    ];

    state.userAnswers.forEach((ans, idx) => {
      const t = ans.question.target;
      data.push([
        idx + 1,
        t.word,
        t.pos,
        t.meaning,
        ans.userAnswer,
        ans.correctAnswer,
        ans.isCorrect ? '正確' : '錯誤'
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, '測驗結果');
    XLSX.writeFile(wb, `GEPT_Quiz_Result_${formatTimestamp()}.xlsx`);
  });

  // 3. Export Word (DOCX)
  btnExportDocx.addEventListener('click', () => {
    if (typeof docx === 'undefined') {
      alert('Word 匯出元件載入中，請稍後再試！');
      return;
    }

    const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, AlignmentType, Header } = docx;

    const tableRows = [
      new TableRow({
        children: [
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "題號", bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "英文單字", bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "詞性", bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "中文釋義", bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "您的回答", bold: true })] })] }),
          new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: "結果", bold: true })] })] }),
        ]
      })
    ];

    state.userAnswers.forEach((ans, idx) => {
      const t = ans.question.target;
      tableRows.push(
        new TableRow({
          children: [
            new TableCell({ children: [new Paragraph(String(idx + 1))] }),
            new TableCell({ children: [new Paragraph(t.word)] }),
            new TableCell({ children: [new Paragraph(t.pos)] }),
            new TableCell({ children: [new Paragraph(t.meaning)] }),
            new TableCell({ children: [new Paragraph(ans.userAnswer)] }),
            new TableCell({ children: [new Paragraph(ans.isCorrect ? "正確" : "錯誤")] }),
          ]
        })
      );
    });

    const doc = new Document({
      sections: [{
        properties: {},
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: "GEPT 全民英檢單字測驗結果總結", bold: true, size: 36 })
            ],
            alignment: AlignmentType.CENTER
          }),
          new Paragraph({ text: `測驗級別：${levelNames[state.level]}` }),
          new Paragraph({ text: `測驗類型：${typeSelect.options[typeSelect.selectedIndex].text}` }),
          new Paragraph({ text: `答對題數：${summaryScoreText.textContent}` }),
          new Paragraph({ text: `答對率：${summaryPercentageText.textContent}` }),
          new Paragraph({ text: "" }),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows
          })
        ]
      }]
    });

    Packer.toBlob(doc).then(blob => {
      saveAsBlob(blob, `GEPT_Quiz_Result_${formatTimestamp()}.docx`);
    });
  });

  // 4. Export PDF
  btnExportPdf.addEventListener('click', () => {
    if (typeof html2pdf === 'undefined') {
      alert('PDF 匯出元件載入中，請稍後再試！');
      return;
    }

    const element = document.createElement('div');
    element.style.padding = '20px';
    element.style.fontFamily = 'Noto Sans TC, sans-serif';
    element.style.color = '#333';
    element.style.backgroundColor = '#fff';

    let tableHtml = `
      <table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; margin-top:15px; font-size:12px;">
        <thead>
          <tr style="background-color:#f2f2f2;">
            <th>題號</th>
            <th>英文單字</th>
            <th>詞性</th>
            <th>中文釋義</th>
            <th>您的回答</th>
            <th>正確答案</th>
            <th>結果</th>
          </tr>
        </thead>
        <tbody>
    `;

    state.userAnswers.forEach((ans, idx) => {
      const t = ans.question.target;
      tableHtml += `
        <tr>
          <td>${idx + 1}</td>
          <td>${t.word}</td>
          <td>${t.pos}</td>
          <td>${t.meaning}</td>
          <td>${ans.userAnswer}</td>
          <td>${ans.correctAnswer}</td>
          <td style="color:${ans.isCorrect ? 'green' : 'red'}; font-weight:bold;">${ans.isCorrect ? '正確' : '錯誤'}</td>
        </tr>
      `;
    });

    tableHtml += `</tbody></table>`;

    element.innerHTML = `
      <h2 style="text-align:center; color:#1e293b;">GEPT 全民英檢單字測驗結果報告</h2>
      <hr />
      <p><strong>測驗級別：</strong>${levelNames[state.level]}</p>
      <p><strong>測驗類型：</strong>${typeSelect.options[typeSelect.selectedIndex].text}</p>
      <p><strong>總答對題數：</strong>${summaryScoreText.textContent}</p>
      <p><strong>答對率：</strong>${summaryPercentageText.textContent}</p>
      ${tableHtml}
    `;

    const opt = {
      margin:       10,
      filename:     `GEPT_Quiz_Result_${formatTimestamp()}.pdf`,
      image:        { type: 'jpeg', quality: 0.98 },
      html2canvas:  { scale: 2 },
      jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    html2pdf().set(opt).from(element).save();
  });

  // Helper Utilities
  function saveAsBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function formatTimestamp() {
    const d = new Date();
    return d.toISOString().replace(/[-:T.]/g, '').slice(0, 14);
  }

  // Initialize
  loadCumulativeScores();
});
