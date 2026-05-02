const admin = {
    async init() {
        utils.setupTabs();
        await this.loadUsers();
        await this.loadExams();
        
        // Re-use teacher's group logic
        const createGroupForm = document.getElementById('create-group-form');
        if(createGroupForm) {
            createGroupForm.onsubmit = (e) => teacher.createGroup(e);
        }
        await teacher.loadGroups();
    },

    async loadUsers() {
        try {
            utils.setLoading(true);
            const users = await api.get('/user');
            const tbody = document.querySelector('#users-table tbody');
            tbody.innerHTML = '';
            
            users.forEach(u => {
                tbody.innerHTML += `
                    <tr>
                        <td>${u.id}</td>
                        <td>${u.fullName}</td>
                        <td>${u.email}</td>
                        <td><span style="padding: 4px 8px; border-radius: 4px; background: rgba(99,102,241,0.2);">${auth.getRoleName(u.role)}</span></td>
                        <td>
                            <button class="btn btn-outline" style="padding: 4px 8px;" onclick="admin.editUser(${u.id})">Edit</button>
                            <button class="btn btn-outline" style="padding: 4px 8px; color: var(--error);" onclick="admin.deleteUser(${u.id})">Delete</button>
                        </td>
                    </tr>
                `;
            });
        } catch(err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async loadExams() {
        try {
            const exams = await api.get('/exam');
            const grid = document.getElementById('admin-exams-grid');
            grid.innerHTML = '';
            
            exams.forEach(ex => {
                grid.innerHTML += `
                    <div class="card">
                        <h3>${ex.title}</h3>
                        <div class="card-meta">
                            <span>⏱ ${ex.duration} mins</span>
                            <span>❓ ${ex.questions.length} Qs</span>
                        </div>
                        <button onclick="admin.deleteExam(${ex.id})" class="btn btn-outline btn-block" style="color: var(--error);">Delete Exam</button>
                    </div>
                `;
            });
        } catch(err) {
            utils.showToast(err.message, 'error');
        }
    },

    async deleteUser(id) {
        if(id === auth.user.id) {
            utils.showToast('Cannot delete yourself', 'error');
            return;
        }
        if(!confirm('Delete this user permanently?')) return;
        
        try {
            await api.delete(`/user/${id}`);
            utils.showToast('User deleted', 'success');
            this.loadUsers();
        } catch(err) {
            utils.showToast(err.message, 'error');
        }
    },

    async deleteExam(id) {
        if(!confirm('Delete this exam permanently?')) return;
        try {
            await api.delete(`/exam/${id}`);
            utils.showToast('Exam deleted', 'success');
            this.loadExams();
        } catch(err) {
            utils.showToast(err.message, 'error');
        }
    },

    async editUser(id) {
        try {
            utils.setLoading(true);
            const user = await api.get(`/user/${id}`);
            document.getElementById('edit-user-id').value = user.id;
            document.getElementById('edit-user-name').value = user.fullName;
            document.getElementById('edit-user-email').value = user.email;
            document.getElementById('edit-user-role').value = user.role;
            document.getElementById('edit-user-password').value = '';
            
            document.getElementById('user-modal').classList.remove('hidden');
            
            const form = document.getElementById('user-edit-form');
            form.onsubmit = async (e) => {
                e.preventDefault();
                await this.saveUserEdit();
            };
        } catch(err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    async saveUserEdit() {
        const id = document.getElementById('edit-user-id').value;
        const payload = {
            fullName: document.getElementById('edit-user-name').value,
            email: document.getElementById('edit-user-email').value,
            role: parseInt(document.getElementById('edit-user-role').value)
        };
        
        const pwd = document.getElementById('edit-user-password').value;
        if(pwd) payload.password = pwd;

        try {
            await api.put(`/user/${id}`, payload);
            utils.showToast('User updated', 'success');
            this.closeModal();
            this.loadUsers();
        } catch(err) {
            utils.showToast(err.message, 'error');
        }
    },

    closeModal() {
        document.getElementById('user-modal').classList.add('hidden');
    }
};
