const teacher = {
    async init() {
        try {
            utils.setLoading(true);
            const exams = await api.get('/exam');
            const grid = document.getElementById('teacher-exams-grid');
            grid.innerHTML = '';
            
            exams.forEach(ex => {
                grid.innerHTML += `
                    <div class="card">
                        <h3>${ex.title}</h3>
                        <div class="card-meta">
                            <span>⏱ ${ex.duration} mins</span>
                            <span>❓ ${ex.questions.length} questions</span>
                        </div>
                        <div style="display: flex; gap: 0.5rem; flex-direction: column;">
                            <a href="#grade-submissions/${ex.id}" class="btn btn-outline btn-block">View Submissions</a>
                            <a href="#edit-exam/${ex.id}" class="btn btn-outline btn-block">Edit Exam</a>
                        </div>
                    </div>
                `;
            });
            if(exams.length === 0) {
                grid.innerHTML = '<p style="grid-column: 1/-1;">No exams created yet. Click "Create New Exam" to begin.</p>';
            }

            // Bind group form
            const createGroupForm = document.getElementById('create-group-form');
            if(createGroupForm) {
                createGroupForm.onsubmit = (e) => this.createGroup(e);
            }

            this.loadGroups();

        } catch(err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async renderGrading(examId) {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="dashboard-header">
                <h1>Exam Submissions</h1>
                <a href="#dashboard" class="btn btn-outline">Back to Dashboard</a>
            </div>
            <div id="subs-list" class="grid"></div>
        `;
        
        try {
            utils.setLoading(true);
            const subs = await api.get(`/submission/exam/${examId}`);
            const list = document.getElementById('subs-list');
            
            if(subs.length === 0) {
                list.innerHTML = '<p>No submissions yet.</p>';
            } else {
                subs.forEach(s => {
                    list.innerHTML += `
                        <div class="card">
                            <h3>${s.userFullName}</h3>
                            <div class="card-meta">
                                <span>Score: ${s.score ?? 'Pending Grade'}</span>
                            </div>
                            <a href="#results/${s.id}" class="btn btn-primary btn-block">Grade / View</a>
                        </div>
                    `;
                });
            }
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async renderCreateEdit(examId) {
        const main = document.getElementById('main-content');
        main.innerHTML = `
            <div class="dashboard-header">
                <h1>${examId ? 'Edit Exam' : 'Create New Exam'}</h1>
                <a href="#dashboard" class="btn btn-outline">Cancel</a>
            </div>
            <div class="exam-container" style="max-width: 1000px;">
                <div class="card" style="margin-bottom: 2rem;">
                    <div class="grid" style="grid-template-columns: 2fr 1fr;">
                        <div class="form-group">
                            <label>Exam Title</label>
                            <input type="text" id="ex-title" placeholder="e.g. Final Math Exam" required>
                        </div>
                        <div class="form-group">
                            <label>Duration (minutes)</label>
                            <input type="number" id="ex-duration" value="60" min="1" required>
                        </div>
                    </div>
                </div>

                <div id="questions-area"></div>
                
                <button onclick="examEditor.addQuestionUI()" class="btn btn-outline btn-block" style="margin-bottom: 1rem; border-style: dashed; padding: 1.5rem;">+ Add New Question</button>
                <button onclick="teacher.saveExam(${examId})" class="btn btn-primary btn-block" style="padding: 1rem; font-size: 1.1rem;">${examId ? 'Update Exam' : 'Publish Exam'}</button>
            </div>
        `;

        examEditor.init();

        if (examId) {
            try {
                utils.setLoading(true);
                const ex = await api.get(`/exam/${examId}`);
                document.getElementById('ex-title').value = ex.title;
                document.getElementById('ex-duration').value = ex.duration;
                ex.questions.forEach(q => examEditor.addQuestionUI(q));
            } catch (err) {
                utils.showToast(err.message, 'error');
            } finally {
                utils.setLoading(false);
            }
        } else {
            examEditor.addQuestionUI(); // Add one empty question by default
        }
    },

    async saveExam(examId) {
        const title = document.getElementById('ex-title').value;
        const duration = parseInt(document.getElementById('ex-duration').value);
        
        if(!title) {
            utils.showToast('Please provide an exam title', 'error');
            return;
        }

        let questions;
        try {
            questions = examEditor.questions.map(id => {
                const el = document.getElementById(`editor-q-${id}`);
                const type = parseInt(el.querySelector('.q-type').value);
                const qText = el.querySelector('.q-text').value.trim();
                const qImage = el.querySelector('.q-image').value;
                const q = {
                    text: qText,
                    imageUrl: qImage || null,
                    type: type,
                    points: parseInt(el.querySelector('.q-points').value),
                    allowMathInput: el.querySelector('.q-math').checked,
                    correctAnswer: el.querySelector('.q-correct').value,
                    options: []
                };

                if (!qText && !qImage) {
                    throw new Error('Each question must have text or an image.');
                }

                if (type === 0) {
                    el.querySelectorAll('.opt-input').forEach(optEl => {
                        const optText = optEl.querySelector('.opt-text').value.trim();
                        const optImage = optEl.querySelector('.opt-image').value;
                        if (!optText && !optImage) {
                            throw new Error('Each option must have text or an image.');
                        }
                        q.options.push({
                            text: optText,
                            imageUrl: optImage || null,
                            isCorrect: optEl.querySelector('.opt-correct').checked
                        });
                    });
                }
                return q;
            });
        } catch (err) {
            utils.showToast(err.message, 'error');
            return;
        }

        try {
            utils.setLoading(true);
            if (examId) {
                await api.put(`/exam/${examId}`, { title, duration, questions });
                utils.showToast('Exam updated successfully!', 'success');
            } else {
                await api.post('/exam', { title, duration, questions });
                utils.showToast('Exam created successfully!', 'success');
            }
            window.location.hash = '#dashboard';
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    // --- GROUPS LOGIC ---
    currentManageGroupId: null,

    async loadGroups() {
        try {
            const groups = await api.get('/groups');
            console.log("Teacher Dashboard - Loading Groups:", groups);
            const grid = document.getElementById('teacher-groups-grid');
            if (!grid) {
                console.warn("teacher-groups-grid element not found in DOM");
                return;
            }
            grid.innerHTML = '';
            
            if (!Array.isArray(groups) || groups.length === 0) {
                grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 2rem;">No groups found.</p>';
                return;
            }

            groups.forEach(g => {
                // Defensive checks for properties
                const name = g.name || 'Unnamed Group';
                const sCount = g.studentCount || 0;
                const eCount = g.examCount || 0;
                const exams = g.assignedExams || [];
                
                const examsList = exams.length > 0 
                    ? exams.map(ex => `<span class="badge badge-primary" style="font-size: 0.7rem; margin-right: 4px;">${ex.name || 'Unknown'}</span>`).join('') 
                    : '<span style="font-size: 0.8rem; color: var(--text-muted);">No exams assigned yet.</span>';

                grid.innerHTML += `
                    <div class="card fade-in">
                        <h3>${name}</h3>
                        <div class="card-meta">
                            <span>👥 ${sCount} Students</span>
                            <span>📝 ${eCount} Exams</span>
                        </div>
                        <div style="margin-bottom: 1rem;">
                            <p style="font-size: 0.85rem; font-weight: 600; margin-bottom: 0.5rem; color: var(--text-muted);">Assigned Exams:</p>
                            <div style="display: flex; flex-wrap: wrap; gap: 4px;">
                                ${examsList}
                            </div>
                        </div>
                        <div style="display: flex; gap: 0.5rem; margin-top: auto;">
                            <button class="btn btn-primary" style="flex: 2;" onclick="teacher.openManageGroupModal(${g.id}, '${name.replace(/'/g, "\\'")}')">Manage</button>
                            <button class="btn btn-outline" style="flex: 1; color: var(--error); border-color: var(--error);" onclick="teacher.deleteGroup(${g.id})">Delete</button>
                        </div>
                    </div>
                `;
            });
        } catch (err) {
            console.error("Error in loadGroups:", err);
            utils.showToast(err.message, 'error');
        }
    },

    openCreateGroupModal() {
        document.getElementById('create-group-modal').classList.remove('hidden');
    },

    closeModals() {
        document.getElementById('create-group-modal').classList.add('hidden');
        document.getElementById('manage-group-modal').classList.add('hidden');
        this.currentManageGroupId = null;
    },

    async createGroup(e) {
        e.preventDefault();
        const name = document.getElementById('group-name').value;
        try {
            utils.setLoading(true);
            await api.post('/groups', { name });
            utils.showToast('Group created successfully!');
            this.closeModals();
            this.loadGroups();
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async openManageGroupModal(id, name) {
        this.currentManageGroupId = id;
        document.getElementById('manage-group-title').innerText = `Manage Group: ${name}`;
        document.getElementById('manage-group-modal').classList.remove('hidden');
        
        // Reset search
        document.getElementById('student-search').value = '';
        document.getElementById('student-search-results').classList.add('hidden');
        
        await this.loadGroupMembers(id);
        await this.loadGroupExams(id);
        await this.loadExamsForSelect();
    },

    async loadGroupMembers(groupId) {
        try {
            const members = await api.get(`/groups/${groupId}/students`);
            const list = document.getElementById('group-members-list');
            list.innerHTML = '';
            members.forEach(m => {
                list.innerHTML += `
                    <li style="display: flex; justify-content: space-between; align-items: center; padding: 0.8rem; border-bottom: 1px solid var(--border);">
                        <span>${m.fullName} (${m.email})</span>
                        <button class="btn btn-outline" style="padding: 0.2rem 0.5rem; color: var(--error); border-color: var(--error); font-size: 0.8rem;" onclick="teacher.removeStudentFromGroup(${m.id})">Remove</button>
                    </li>`;
            });
            if(members.length === 0) list.innerHTML = '<li>No members yet.</li>';
        } catch (err) {
            console.error(err);
        }
    },

    async loadGroupExams(groupId) {
        try {
            const exams = await api.get(`/groups/${groupId}/exams`);
            const list = document.getElementById('group-exams-list');
            list.innerHTML = '';
            exams.forEach(ex => {
                list.innerHTML += `
                    <li style="padding: 0.8rem; border-bottom: 1px solid var(--border);">
                        <span>${ex.name}</span>
                    </li>`;
            });
            if(exams.length === 0) list.innerHTML = '<li>No exams assigned yet.</li>';
        } catch (err) {
            console.error(err);
        }
    },

    async searchStudents() {
        const query = document.getElementById('student-search').value;
        if (!query || query.length < 2) {
            utils.showToast('Enter at least 2 characters to search', 'error');
            return;
        }

        try {
            const students = await api.get(`/user/students?search=${query}`);
            const resultsDiv = document.getElementById('student-search-results');
            resultsDiv.innerHTML = '';
            resultsDiv.classList.remove('hidden');

            students.forEach(s => {
                const div = document.createElement('div');
                div.className = 'search-result-item';
                div.innerHTML = `
                    <span>${s.fullName} (${s.email})</span>
                    <button class="btn btn-primary" style="padding: 0.2rem 0.5rem; font-size: 0.8rem;" onclick="teacher.addStudentToGroup(${s.id})">Add</button>
                `;
                resultsDiv.appendChild(div);
            });

            if (students.length === 0) {
                resultsDiv.innerHTML = '<div class="search-result-item">No students found.</div>';
            }
        } catch (err) {
            utils.showToast(err.message, 'error');
        }
    },

    async addStudentToGroup(studentId) {
        if (!this.currentManageGroupId) return;
        try {
            await api.post(`/groups/${this.currentManageGroupId}/students`, { studentIds: [studentId] });
            utils.showToast('Student added successfully');
            this.loadGroupMembers(this.currentManageGroupId);
            document.getElementById('student-search-results').classList.add('hidden');
            this.loadGroups(); // Update counter
        } catch (err) {
            utils.showToast(err.message, 'error');
        }
    },

    async loadExamsForSelect() {
        try {
            const exams = await api.get('/exam');
            const select = document.getElementById('exam-select');
            select.innerHTML = '<option value="">-- Choose Exam --</option>';
            exams.forEach(ex => {
                select.innerHTML += `<option value="${ex.id}">${ex.title}</option>`;
            });
        } catch (err) {
            console.error(err);
        }
    },

    async assignExamToGroup() {
        const examId = document.getElementById('exam-select').value;
        if (!examId || !this.currentManageGroupId) return;

        try {
            utils.setLoading(true);
            await api.post(`/groups/${this.currentManageGroupId}/assign-exam`, { examId: parseInt(examId) });
            utils.showToast('Exam assigned successfully!');
            this.loadGroupExams(this.currentManageGroupId);
            this.loadGroups(); // Update counter
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async deleteGroup(id) {
        if (!confirm('Are you sure you want to delete this group? All student assignments will be removed.')) return;
        try {
            utils.setLoading(true);
            await api.delete(`/groups/${id}`);
            utils.showToast('Group deleted successfully');
            this.loadGroups();
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async removeStudentFromGroup(studentId) {
        if (!this.currentManageGroupId) return;
        if (!confirm('Remove this student from the group?')) return;
        
        try {
            utils.setLoading(true);
            await api.delete(`/groups/${this.currentManageGroupId}/students/${studentId}`);
            utils.showToast('Student removed from group');
            this.loadGroupMembers(this.currentManageGroupId);
            this.loadGroups(); // Update counter
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    }
};
