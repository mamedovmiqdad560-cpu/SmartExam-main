const student = {
    async init() {
        try {
            utils.setLoading(true);
            const exams = await api.get('/exam');
            const grid = document.getElementById('student-exams-grid');
            grid.innerHTML = '';
            
            const subs = await api.get('/submission/student');
            const completedExamIds = new Set(subs.map(s => s.examId));

            exams.forEach(ex => {
                const isCompleted = completedExamIds.has(ex.id);
                grid.innerHTML += `
                    <div class="card fade-in ${isCompleted ? 'completed' : ''}">
                        ${isCompleted ? '<div class="badge badge-success" style="position: absolute; top: 10px; right: 10px;">Completed</div>' : ''}
                        <h3>${ex.title}</h3>
                        <div class="card-meta">
                            <span>⏱ ${ex.duration} mins</span>
                            <span>❓ ${ex.questions.length} questions</span>
                        </div>
                        ${isCompleted 
                            ? `<button class="btn btn-block" disabled style="background: var(--bg-dark); color: var(--text-muted); cursor: not-allowed;">Already Taken</button>` 
                            : `<a href="#take-exam/${ex.id}" class="btn btn-primary btn-block">Start Exam</a>`}
                    </div>
                `;
            });
            if(exams.length === 0) grid.innerHTML = '<p>No exams available at the moment.</p>';

            const subGrid = document.getElementById('student-subs-grid');
            subGrid.innerHTML = '';
            
            subs.forEach(s => {
                subGrid.innerHTML += `
                    <div class="card fade-in">
                        <h3>${s.examTitle}</h3>
                        <div class="card-meta">
                            <span>📅 ${new Date(s.submittedAt).toLocaleDateString()}</span>
                            <span style="color: var(--primary); font-weight: 600;">🏆 Score: ${s.score ?? 'Pending'}</span>
                        </div>
                        <a href="#results/${s.id}" class="btn btn-outline btn-block">View Details</a>
                    </div>
                `;
            });
            if(subs.length === 0) subGrid.innerHTML = '<p>You have not completed any exams yet.</p>';
        } catch(err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    // Exam Taker Variables
    currentExam: null,
    currentSubmissionId: null,
    timer: null,
    timeLeft: 0,
    answers: [],
    violationCount: 0,

    async renderTaking(examId) {
        const main = document.getElementById('main-content');
        try {
            utils.setLoading(true);
            const ex = await api.get(`/exam/${examId}`);
            this.currentExam = ex;
            const sub = await api.post(`/submission/start/${examId}`);
            this.currentSubmissionId = sub.submissionId;
            this.timeLeft = ex.duration * 60;
            this.answers = ex.questions.map(q => ({ questionId: q.id, selectedOptionId: null, textAnswer: '' }));
            this.violationCount = 0;

            this.startTimer();
            this.setupAntiCheat();
            this.renderExamUI();
        } catch (err) {
            utils.showToast(err.message, 'error');
            window.location.hash = '#dashboard';
        } finally {
            utils.setLoading(false);
        }
    },

    renderExamUI() {
        const main = document.getElementById('main-content');
        let html = `
            <div class="timer-bar" id="exam-timer">Time Left: ${utils.formatTimeLeft(this.timeLeft)}</div>
            <div class="exam-container fade-in" style="max-width: 1100px;">
                <h1 style="margin-bottom: 2rem; font-family: var(--font-heading);">${this.currentExam.title}</h1>
        `;

        this.currentExam.questions.forEach((q, i) => {
            html += `
                <div class="question-card" id="q-${q.id}">
                    <h3>Question ${i + 1} <span style="font-size: 0.9rem; color: var(--text-muted); font-weight: normal; margin-left: 0.5rem;">(${q.points} points)</span></h3>
                    <p style="margin: 1.5rem 0; font-size: 1.1rem; line-height: 1.6;">${q.text}</p>
                    ${q.imageUrl ? `<img src="${q.imageUrl}" alt="Question visual" class="zoomable-image" style="max-width: 360px; max-height: 220px; border:1px solid var(--border); border-radius: 8px; margin-bottom: 1rem; cursor: zoom-in;">` : ''}
                    
                    ${this.renderQuestionInput(q, i)}
                </div>
            `;
        });

        html += `
                <button id="submit-exam-btn" class="btn btn-primary btn-block" style="padding: 1.2rem; font-size: 1.1rem; margin-top: 2rem;">Submit Exam</button>
            </div>
        `;
        main.innerHTML = html;

        main.querySelectorAll('.zoomable-image').forEach(img => {
            img.addEventListener('click', () => this.openImageViewer(img.src));
        });
        document.getElementById('submit-exam-btn').addEventListener('click', () => this.submit());
    },

    renderQuestionInput(q, index) {
        if (q.type === 0) { // MCQ
            let html = '<div class="options-list">';
            q.options.forEach(opt => {
                html += `<div class="option-item" onclick="student.selectOption(${index}, ${opt.id}, this)">
                            <div style="display: flex; align-items: center; gap: 0.8rem;">
                                <div class="opt-circle" style="width: 20px; height: 20px; border-radius: 50%; border: 2px solid var(--border);"></div>
                                <div style="display:flex; flex-direction:column; gap:0.35rem;">
                                    ${opt.text ? `<span>${opt.text}</span>` : ''}
                                    ${opt.imageUrl ? `<img src="${opt.imageUrl}" alt="Option visual" class="zoomable-image" style="max-width: 180px; max-height: 100px; border:1px solid var(--border); border-radius: 6px; cursor: zoom-in;">` : ''}
                                </div>
                            </div>
                         </div>`;
            });
            html += '</div>';
            return html;
        } else if (q.type === 1) { // Short Answer
            return `
                ${q.allowMathInput ? this.renderMathToolbar(`text-ans-${index}`) : ''}
                <input type="text" id="text-ans-${index}" oninput="student.updateText(${index}, this.value)" placeholder="Type your exact answer here..." style="font-size: 1.1rem; padding: 1rem;">
            `;
        } else { // Essay
            return `<textarea rows="8" oninput="student.updateText(${index}, this.value)" placeholder="Write your detailed essay here..." style="min-height: 180px; resize: none; overflow-x: auto; overflow-y: auto; white-space: pre; word-wrap: normal;"></textarea>`;
        }
    },

    renderMathToolbar(targetId) {
        const symbols = ['+', '-', '*', '/', '^', '√', 'π', '(', ')'];
        let html = '<div style="display: flex; gap: 0.5rem; margin-bottom: 0.8rem; flex-wrap: wrap;">';
        symbols.forEach(s => {
            html += `<button type="button" class="btn btn-outline" style="padding: 0.3rem 0.8rem; font-family: monospace; font-size: 1.2rem;" onclick="document.getElementById('${targetId}').value += '${s}'; document.getElementById('${targetId}').dispatchEvent(new Event('input'))">${s}</button>`;
        });
        html += '</div>';
        return html;
    },

    selectOption(qIndex, optId, el) {
        this.answers[qIndex].selectedOptionId = optId;
        const parent = el.parentElement;
        parent.querySelectorAll('.option-item').forEach(item => {
            item.classList.remove('selected');
            item.querySelector('.opt-circle').style.borderColor = 'var(--border)';
            item.querySelector('.opt-circle').style.background = 'transparent';
        });
        el.classList.add('selected');
        el.querySelector('.opt-circle').style.borderColor = 'white';
        el.querySelector('.opt-circle').style.background = 'white';
    },

    updateText(qIndex, text) {
        this.answers[qIndex].textAnswer = text;
    },

    openImageViewer(src) {
        this.closeImageViewer();

        const overlay = document.createElement('div');
        overlay.id = 'image-viewer-overlay';
        overlay.style = 'position:fixed; inset:0; background:rgba(0,0,0,0.9); z-index:10000; display:flex; align-items:center; justify-content:center; overflow:hidden;';

        const img = document.createElement('img');
        img.src = src;
        img.alt = 'Zoomed image';
        img.style = 'max-width:none; max-height:none; width:auto; height:auto; cursor:grab; transform: translate(0px, 0px) scale(1); transform-origin:center center; user-select:none;';

        const closeBtn = document.createElement('button');
        closeBtn.innerText = 'Close';
        closeBtn.className = 'btn btn-outline';
        closeBtn.style = 'position:absolute; top:20px; right:20px; z-index:10001;';
        closeBtn.onclick = () => this.closeImageViewer();

        let scale = 1;
        let tx = 0;
        let ty = 0;
        let dragging = false;
        let lastX = 0;
        let lastY = 0;

        const applyTransform = () => {
            img.style.transform = `translate(${tx}px, ${ty}px) scale(${scale})`;
        };

        overlay.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.1 : -0.1;
            scale = Math.min(5, Math.max(0.4, scale + delta));
            applyTransform();
        }, { passive: false });

        img.addEventListener('mousedown', (e) => {
            dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            img.style.cursor = 'grabbing';
        });

        const upHandler = () => {
            dragging = false;
            img.style.cursor = 'grab';
        };

        const moveHandler = (e) => {
            if (!dragging) return;
            tx += (e.clientX - lastX);
            ty += (e.clientY - lastY);
            lastX = e.clientX;
            lastY = e.clientY;
            applyTransform();
        };

        window.addEventListener('mouseup', upHandler);
        window.addEventListener('mousemove', moveHandler);
        this._imageViewerMouseUpHandler = upHandler;
        this._imageViewerMouseMoveHandler = moveHandler;

        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) this.closeImageViewer();
        });

        const escHandler = (e) => {
            if (e.key === 'Escape') this.closeImageViewer();
        };
        window.addEventListener('keydown', escHandler);
        this._imageViewerEscHandler = escHandler;

        overlay.appendChild(img);
        overlay.appendChild(closeBtn);
        document.body.appendChild(overlay);
    },

    closeImageViewer() {
        const overlay = document.getElementById('image-viewer-overlay');
        if (overlay) overlay.remove();
        if (this._imageViewerEscHandler) {
            window.removeEventListener('keydown', this._imageViewerEscHandler);
            this._imageViewerEscHandler = null;
        }
        if (this._imageViewerMouseUpHandler) {
            window.removeEventListener('mouseup', this._imageViewerMouseUpHandler);
            this._imageViewerMouseUpHandler = null;
        }
        if (this._imageViewerMouseMoveHandler) {
            window.removeEventListener('mousemove', this._imageViewerMouseMoveHandler);
            this._imageViewerMouseMoveHandler = null;
        }
    },

    startTimer() {
        if (this.timer) clearInterval(this.timer);
        this.timer = setInterval(() => {
            this.timeLeft--;
            const el = document.getElementById('exam-timer');
            if (el) el.innerText = `Time Left: ${utils.formatTimeLeft(this.timeLeft)}`;
            
            if (this.timeLeft <= 0) {
                utils.showToast('Time is up! Auto-submitting exam...', 'warning');
                this.submit(true);
            }
        }, 1000);
    },

    setupAntiCheat() {
        // Reset count
        this.violationCount = 0;

        // Tab switch / Window hidden
        document.onvisibilitychange = () => {
            if (document.hidden && this.currentExam) {
                this.handleViolation('Tab switch detected');
            }
        };

        // Window blur (focus lost)
        window.onblur = () => {
            if (this.currentExam) {
                this.handleViolation('Window focus lost');
            }
        };

        // Right click disabled
        document.oncontextmenu = (e) => {
            if (this.currentExam) {
                e.preventDefault();
                this.handleViolation('Right click is disabled');
            }
        };

        // Print Screen / Copy / Paste / Print / DevTools keys
        window.onkeydown = (e) => {
            if (!this.currentExam) return;
            
            const isCtrl = e.ctrlKey || e.metaKey;
            const key = e.key.toLowerCase();

            if (key === 'printscreen' || (isCtrl && (key === 'p' || key === 'c' || key === 'v' || key === 's')) || e.key === 'F12') {
                e.preventDefault();
                this.handleViolation(`Forbidden key activity: ${e.key}`);
            }
        };
    },

    handleViolation(reason) {
        this.violationCount++;
        if (this.violationCount >= 2) {
            utils.showToast(`CRITICAL VIOLATION: ${reason}. Auto-submitting exam...`, 'error');
            this.submit(true);
        } else {
            utils.showToast(`WARNING: ${reason}! This is your only warning.`, 'error');
            this.showWarningOverlay(reason);
        }
    },

    showWarningOverlay(reason) {
        if (document.getElementById('violation-overlay')) return;
        
        const overlay = document.createElement('div');
        overlay.id = 'violation-overlay';
        overlay.style = "position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(239, 68, 68, 0.95); z-index: 9999; display: flex; align-items: center; justify-content: center; color: white; text-align: center; font-family: sans-serif; padding: 2rem;";
        overlay.innerHTML = `
            <div>
                <h1 style="font-size: 3.5rem; margin-bottom: 1rem; color: white;">⚠️ WARNING</h1>
                <p style="font-size: 1.5rem; margin-bottom: 2rem; max-width: 600px;">
                    ${reason}<br><br>
                    Leaving the exam page or suspicious activity is strictly prohibited.<br>
                    <strong>This is your FINAL warning.</strong><br>
                    The next violation will result in immediate auto-submission.
                </p>
                <button class="btn btn-outline" style="border-color: white; color: white; padding: 1rem 3rem; font-size: 1.2rem; background: transparent; border: 2px solid white; cursor: pointer; border-radius: 8px;" onclick="this.parentElement.parentElement.remove()">I Understand</button>
            </div>
        `;
        document.body.appendChild(overlay);
    },

    async submit(isAuto = false) {
        if (!isAuto && !confirm('Are you sure you want to submit your exam?')) return;
        
        clearInterval(this.timer);
        document.onvisibilitychange = null;
        window.onblur = null;
        window.onkeydown = null;
        document.oncontextmenu = null;
        const overlay = document.getElementById('violation-overlay');
        if (overlay) overlay.remove();
        
        utils.setLoading(true);
        try {
            await api.post(`/submission/submit/${this.currentSubmissionId}`, { answers: this.answers });
            utils.showToast('Exam submitted successfully!', 'success');
            this.currentExam = null;
            window.location.hash = '#dashboard';
        } catch (err) {
            utils.showToast(err.message, 'error');
            utils.setLoading(false);
        }
    },

    async renderResults(subId) {
        const main = document.getElementById('main-content');
        try {
            utils.setLoading(true);
            const res = await api.get(`/submission/${subId}`);
            let html = `
                <div class="dashboard-header">
                    <h1>Results: ${res.examTitle}</h1>
                    <div style="background: rgba(99,102,241,0.2); border: 1px solid var(--primary); padding: 0.8rem 1.5rem; border-radius: 20px; font-weight: 600; font-size: 1.2rem; color: var(--primary);">
                        Total Score: ${res.score ?? 'Pending'}
                    </div>
                </div>
                <div class="exam-container" style="max-width: 900px;">
            `;

            res.answers.forEach((a, i) => {
                const isEssay = a.questionType === 'Essay';
                html += `
                    <div class="question-card fade-in">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 1rem;">
                            <h3 style="margin: 0;">Question ${i + 1}</h3>
                            <span style="background: var(--bg-dark); padding: 0.3rem 0.8rem; border-radius: 12px; font-weight: 600;">
                                Score: <span style="color: ${a.scoreAwarded === a.maxPoints ? 'var(--success)' : (a.scoreAwarded === 0 ? 'var(--error)' : 'var(--text-main)')}">${a.scoreAwarded ?? '?'}</span> / ${a.maxPoints}
                            </span>
                        </div>
                        <p style="margin: 1.5rem 0; font-size: 1.05rem;">${a.questionText}</p>
                        <div style="padding: 1.2rem; background: rgba(0,0,0,0.3); border-radius: 8px; border-left: 4px solid var(--border);">
                            <strong style="color: var(--text-muted); display: block; margin-bottom: 0.5rem;">Your Answer:</strong> 
                            ${a.textAnswer || (a.selectedOptionId ? '(Option Selected)' : '<span style="color: var(--error)">No answer provided</span>')}
                        </div>
                        ${isEssay && auth.user.role > 0 ? `
                            <div style="margin-top: 1.5rem; border-top: 1px dashed var(--border); padding-top: 1.5rem;">
                                <label style="display: block; margin-bottom: 0.5rem; font-weight: 600;">Grade Essay (Points):</label>
                                <div style="display: flex; gap: 1rem;">
                                    <input type="number" id="grade-${a.id}" value="${a.scoreAwarded ?? 0}" max="${a.maxPoints}" min="0" style="max-width: 150px;">
                                    <button onclick="student.saveGrade(${a.id}, ${subId})" class="btn btn-primary">Save Grade</button>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                `;
            });

            html += `
                </div>
                <div style="text-align: center; margin-top: 2rem;">
                    <a href="#dashboard" class="btn btn-outline" style="padding: 1rem 3rem;">Back to Dashboard</a>
                </div>
            `;
            main.innerHTML = html;
        } catch (err) {
            utils.showToast(err.message, 'error');
            window.location.hash = '#dashboard';
        } finally {
            utils.setLoading(false);
        }
    },

    async saveGrade(answerId, subId) {
        const score = document.getElementById(`grade-${answerId}`).value;
        try {
            utils.setLoading(true);
            await api.post('/submission/grade', { answerId, scoreAwarded: parseInt(score) });
            utils.showToast('Grade saved successfully', 'success');
            this.renderResults(subId); // Refresh
        } catch (err) {
            utils.showToast(err.message, 'error');
            utils.setLoading(false);
        }
    }
};
