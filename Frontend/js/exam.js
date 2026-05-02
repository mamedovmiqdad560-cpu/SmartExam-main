const examEditor = {
    questions: [],

    init() {
        this.questions = [];
    },

    addQuestionUI(data = null) {
        const area = document.getElementById('questions-area');
        const qId = Date.now() + Math.floor(Math.random() * 1000);
        this.questions.push(qId);
        
        const div = document.createElement('div');
        div.className = 'question-card fade-in';
        div.id = `editor-q-${qId}`;
        
        const type = data ? data.type : 0;
        
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between; margin-bottom: 1rem;">
                <h3 style="margin: 0;">Question</h3>
                <button class="btn btn-outline" style="color: var(--error); padding: 0.2rem 0.5rem;" onclick="examEditor.removeQuestion(${qId})">Remove</button>
            </div>
            <div class="form-group">
                <input type="text" class="q-text" placeholder="Enter question text here..." value="${data ? data.text : ''}">
                <label style="display:block; margin-top:0.8rem;">Question Image (optional)</label>
                <input type="file" class="q-image-file" accept="image/*" onchange="examEditor.handleQuestionImageUpload(${qId}, this)">
                <input type="hidden" class="q-image" value="${data && data.imageUrl ? data.imageUrl : ''}">
                <div class="q-image-preview" style="margin-top:0.6rem;">
                    ${data && data.imageUrl ? `<img src="${data.imageUrl}" alt="Question image" style="max-width:260px; max-height:180px; border:1px solid var(--border); border-radius:8px;">` : ''}
                </div>
                <button type="button" class="btn btn-outline q-image-remove ${data && data.imageUrl ? '' : 'hidden'}" style="margin-top:0.6rem; padding:0.3rem 0.6rem;" onclick="examEditor.removeQuestionImage(${qId})">Remove Image</button>
            </div>
            <div class="grid" style="grid-template-columns: 1fr 1fr 1fr;">
                <div class="form-group">
                    <label>Type</label>
                    <select class="q-type" onchange="examEditor.toggleOptionsUI(${qId})">
                        <option value="0" ${type === 0 ? 'selected' : ''}>Multiple Choice</option>
                        <option value="1" ${type === 1 ? 'selected' : ''}>Short Answer</option>
                        <option value="2" ${type === 2 ? 'selected' : ''}>Essay</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Points</label>
                    <input type="number" class="q-points" value="${data ? data.points : 10}" min="1" required>
                </div>
                <div class="form-group q-math-group ${type === 1 ? '' : 'hidden'}">
                    <label>Allow Math Toolbar</label>
                    <input type="checkbox" class="q-math" style="width: auto; margin-top: 0.8rem;" ${data && data.allowMathInput ? 'checked' : ''}>
                </div>
            </div>
            
            <div id="options-area-${qId}" class="options-area ${type === 0 ? '' : 'hidden'}">
                <label style="display: block; margin-bottom: 0.5rem;">Options (Check the correct one)</label>
                <div class="opt-list" id="opt-list-${qId}"></div>
                <button type="button" class="btn btn-outline" style="margin-top: 0.5rem; font-size: 0.8rem;" onclick="examEditor.addOptionUI(${qId})">+ Add Option</button>
            </div>
            
            <div id="short-ans-area-${qId}" class="${type === 1 ? '' : 'hidden'}">
                <label>Correct Answer (for auto-grading)</label>
                <input type="text" class="q-correct" placeholder="e.g. 4 or 0.333" value="${data && data.correctAnswer ? data.correctAnswer : ''}">
            </div>
        `;
        area.appendChild(div);

        if (data && data.type === 0 && data.options) {
            data.options.forEach(opt => this.addOptionUI(qId, opt));
        } else if (type === 0) {
            this.addOptionUI(qId);
            this.addOptionUI(qId);
        }
    },

    removeQuestion(qId) {
        document.getElementById(`editor-q-${qId}`).remove();
        this.questions = this.questions.filter(id => id !== qId);
    },

    addOptionUI(qId, optData = null) {
        const list = document.getElementById(`opt-list-${qId}`);
        const div = document.createElement('div');
        div.style.display = 'flex';
        div.style.gap = '0.5rem';
        div.style.marginBottom = '0.5rem';
        div.className = 'opt-input fade-in';
        div.innerHTML = `
            <input type="radio" name="opt-correct-${qId}" class="opt-correct" style="width: 20px;" ${optData && optData.isCorrect ? 'checked' : ''}>
            <input type="text" class="opt-text" placeholder="Option text" value="${optData ? optData.text : ''}">
            <input type="file" class="opt-image-file" accept="image/*" onchange="examEditor.handleOptionImageUpload(this)">
            <input type="hidden" class="opt-image" value="${optData && optData.imageUrl ? optData.imageUrl : ''}">
            ${this.renderOptionMedia(optData && optData.imageUrl ? optData.imageUrl : '')}
            <button type="button" class="btn btn-outline" style="color: var(--error); padding: 0 0.5rem;" onclick="this.parentElement.remove()">✕</button>
        `;
        list.appendChild(div);
    },

    renderOptionMedia(imageUrl) {
        if (!imageUrl) {
            return '<div class="opt-image-preview hidden"></div><button type="button" class="btn btn-outline opt-image-remove hidden" style="padding: 0 0.4rem;" onclick="examEditor.removeOptionImage(this)">Remove</button>';
        }
        return `<div class="opt-image-preview"><img src="${imageUrl}" alt="Option image" style="max-width: 80px; max-height: 50px; border-radius: 6px; border: 1px solid var(--border);"></div><button type="button" class="btn btn-outline opt-image-remove" style="padding: 0 0.4rem;" onclick="examEditor.removeOptionImage(this)">Remove</button>`;
    },

    async handleQuestionImageUpload(qId, input) {
        if (!input.files || !input.files[0]) return;
        const dataUrl = await this.fileToDataUrl(input.files[0]);
        const root = document.getElementById(`editor-q-${qId}`);
        root.querySelector('.q-image').value = dataUrl;
        root.querySelector('.q-image-preview').innerHTML = `<img src="${dataUrl}" alt="Question image" style="max-width:260px; max-height:180px; border:1px solid var(--border); border-radius:8px;">`;
        root.querySelector('.q-image-remove').classList.remove('hidden');
    },

    removeQuestionImage(qId) {
        const root = document.getElementById(`editor-q-${qId}`);
        root.querySelector('.q-image').value = '';
        root.querySelector('.q-image-file').value = '';
        root.querySelector('.q-image-preview').innerHTML = '';
        root.querySelector('.q-image-remove').classList.add('hidden');
    },

    async handleOptionImageUpload(input) {
        if (!input.files || !input.files[0]) return;
        const dataUrl = await this.fileToDataUrl(input.files[0]);
        const parent = input.parentElement;
        parent.querySelector('.opt-image').value = dataUrl;
        const preview = parent.querySelector('.opt-image-preview');
        preview.innerHTML = `<img src="${dataUrl}" alt="Option image" style="max-width: 80px; max-height: 50px; border-radius: 6px; border: 1px solid var(--border);">`;
        preview.classList.remove('hidden');
        parent.querySelector('.opt-image-remove').classList.remove('hidden');
    },

    removeOptionImage(btn) {
        const parent = btn.parentElement;
        parent.querySelector('.opt-image').value = '';
        parent.querySelector('.opt-image-file').value = '';
        const preview = parent.querySelector('.opt-image-preview');
        preview.innerHTML = '';
        preview.classList.add('hidden');
        btn.classList.add('hidden');
    },

    fileToDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    },

    toggleOptionsUI(qId) {
        const type = parseInt(document.querySelector(`#editor-q-${qId} .q-type`).value);
        const optArea = document.getElementById(`options-area-${qId}`);
        const shortArea = document.getElementById(`short-ans-area-${qId}`);
        const mathGroup = document.querySelector(`#editor-q-${qId} .q-math-group`);

        if (type === 0) {
            optArea.classList.remove('hidden');
            shortArea.classList.add('hidden');
            mathGroup.classList.add('hidden');
        } else if (type === 1) {
            optArea.classList.add('hidden');
            shortArea.classList.remove('hidden');
            mathGroup.classList.remove('hidden');
        } else {
            optArea.classList.add('hidden');
            shortArea.classList.add('hidden');
            mathGroup.classList.add('hidden');
        }
    }
};
