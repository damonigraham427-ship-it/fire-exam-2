(function () {
  var EXAMS = [
    { id: 1, label: 'Practice Exam 1', file: 'pamphlet-1.json' },
    { id: 2, label: 'Practice Exam 2', file: 'pamphlet-2.json' },
    { id: 3, label: 'Practice Exam 3', file: 'pamphlet-3.json' },
    { id: 4, label: 'Practice Exam 4', file: 'pamphlet-4.json' }
  ];
  var state = { exam: 1, data: null, sec: 0, page: 0 };

  function crossed() {
    try { return JSON.parse(localStorage.getItem('pamphletCrossed') || '[]'); } catch (e) { return []; }
  }
  function setCrossed(list) {
    localStorage.setItem('pamphletCrossed', JSON.stringify(list));
    if (window.examSync) examSync.saveSoon();
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  function renderExamButtons() {
    var w = document.getElementById('pm-exams');
    w.innerHTML = '';
    EXAMS.forEach(function (e) {
      var b = document.createElement('button');
      b.className = 'pm-exam-btn' + (state.exam === e.id ? ' on' : '');
      b.textContent = e.label;
      b.onclick = function () { loadExam(e.id); };
      w.appendChild(b);
    });
  }

  function loadExam(id) {
    state.exam = id; state.sec = 0; state.page = 0;
    renderExamButtons();
    var meta = EXAMS.filter(function (e) { return e.id === id; })[0];
    fetch(meta.file, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (d) {
      state.data = d; render();
    });
  }

  function section() { return state.data.sections[state.sec]; }
  function pageItem() { return section().pages[state.page]; }

  function render() {
    if (!state.data) return;
    var sec = section();
    document.getElementById('pm-sec-label').textContent = sec.name + ' (' + (state.sec + 1) + ' of ' + state.data.sections.length + ')';
    document.getElementById('pm-sec-prev').disabled = state.sec <= 0;
    document.getElementById('pm-sec-next').disabled = state.sec >= state.data.sections.length - 1;
    var it = pageItem();
    var isX = crossed().indexOf(it.id) >= 0;
    var box = document.getElementById('pm-page');
    box.className = 'pm-page' + (isX ? ' crossed' : '');
    var h = '<button class="pm-x" id="pm-x" title="Cross out this page">&times;</button><div class="pm-body">';
    if (it.kind === 'reading') {
      h += '<p class="pm-qn">' + esc(it.title) + '</p><div class="pm-read">' + esc(it.text) + '</div>';
    } else if (it.kind === 'illustration') {
      h += '<p class="pm-qn">' + esc(it.title) + '</p>';
      if (it.svg) h += '<div class="pm-fig"><img src="' + it.svg + '" alt=""></div>';
    } else {
      h += '<p class="pm-qn">Question ' + it.n + '</p>';
      if (it.directions) h += '<p class="pm-dir">' + esc(it.directions) + '</p>';
      if (it.passage) h += '<div class="pm-read pm-dir" style="border-left:3px solid #8884;padding-left:10px">' + esc(it.passage) + '</div>';
      if (it.stem) h += '<p class="pm-stem">' + esc(it.stem) + '</p>';
      if (it.table) {
        h += '<table class="pm-table"><tr>' + it.table.head.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr>' +
          it.table.rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
      }
      if (it.svg) h += '<div class="pm-fig"><img src="' + it.svg + '" alt=""></div>';
      if (it.choices && it.choices.length) {
        h += '<ul class="pm-choices">' + it.choices.map(function (c, i) {
          return '<li>(' + 'ABCDE'[i] + ') ' + esc(c) + '</li>';
        }).join('') + '</ul>';
      }
    }
    h += '</div>';
    box.innerHTML = h;
    document.getElementById('pm-x').onclick = function () {
      var list = crossed();
      var i = list.indexOf(it.id);
      if (i >= 0) list.splice(i, 1); else list.push(it.id);
      setCrossed(list); render();
    };
    document.getElementById('pm-count').textContent = 'Page ' + (state.page + 1) + ' of ' + sec.pages.length;
    document.getElementById('pm-prev').disabled = state.page <= 0;
    document.getElementById('pm-next').disabled = state.page >= sec.pages.length - 1;
  }

  document.getElementById('pm-prev').onclick = function () { if (state.page > 0) { state.page--; render(); } };
  document.getElementById('pm-next').onclick = function () { if (state.page < section().pages.length - 1) { state.page++; render(); } };
  document.getElementById('pm-sec-prev').onclick = function () { if (state.sec > 0) { state.sec--; state.page = 0; render(); } };
  document.getElementById('pm-sec-next').onclick = function () { if (state.sec < state.data.sections.length - 1) { state.sec++; state.page = 0; render(); } };
  if (window.examSync) examSync.onRemote(function () { render(); });
  loadExam(1);
})();
