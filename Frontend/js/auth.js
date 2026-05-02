const auth = {
    user: null,

    init() {
        const savedUser = localStorage.getItem('user');
        if (savedUser) {
            this.user = JSON.parse(savedUser);
            this.updateNav();
        }

        const profileBtn = document.getElementById('user-name');
        if (profileBtn) {
            profileBtn.addEventListener('click', () => this.openProfileModal());
        }

        const profileForm = document.getElementById('profile-form');
        if (profileForm) {
            profileForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                await this.saveProfile();
            });
        }
    },

    async login(email, password) {
        const res = await api.post('/auth/login', { email, password });
        this.saveSession(res);
        utils.showToast(`Welcome, ${res.fullName}!`);
        app.navigate('dashboard');
    },

    async register(fullName, email, password, role) {
        const res = await api.post('/auth/register', { fullName, email, password, role: parseInt(role) });
        this.saveSession(res);
        utils.showToast('Account created successfully!');
        app.navigate('dashboard');
    },

    saveSession(res) {
        this.user = { id: res.userId, name: res.fullName, role: res.role };
        localStorage.setItem('token', res.token);
        localStorage.setItem('user', JSON.stringify(this.user));
        this.updateNav();
    },

    logout() {
        this.user = null;
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        this.updateNav();
        app.navigate('login');
    },

    updateNav() {
        const nav = document.getElementById('nav-user');
        const nameSpan = document.getElementById('user-name');
        if (this.user) {
            nav.classList.remove('hidden');
            nameSpan.innerText = `${this.user.name} (${this.getRoleName(this.user.role)})`;
        } else {
            nav.classList.add('hidden');
        }
    },

    async openProfileModal() {
        if (!this.user) return;
        try {
            utils.setLoading(true);
            const me = await api.get('/user/me');
            document.getElementById('profile-name').value = me.fullName || '';
            document.getElementById('profile-email').value = me.email || '';
            document.getElementById('profile-password').value = '';
            document.getElementById('profile-modal').classList.remove('hidden');
        } catch (err) {
            utils.showToast(err.message, 'error');
        } finally {
            utils.setLoading(false);
        }
    },

    closeProfileModal() {
        document.getElementById('profile-modal').classList.add('hidden');
    },

    async saveProfile() {
        const payload = {
            fullName: document.getElementById('profile-name').value.trim(),
            email: document.getElementById('profile-email').value.trim()
        };
        const password = document.getElementById('profile-password').value;
        if (password) {
            if (password.length < 6) {
                utils.showToast('Password must be at least 6 characters', 'error');
                return;
            }
            payload.password = password;
        }

        try {
            const updated = await api.put('/user/me', payload);
            this.user = { ...this.user, name: updated.fullName };
            localStorage.setItem('user', JSON.stringify(this.user));
            this.updateNav();
            this.closeProfileModal();
            utils.showToast('Profile updated successfully', 'success');
        } catch (err) {
            utils.showToast(err.message, 'error');
        }
    },

    getRoleName(role) {
        return ['Student', 'Teacher', 'Admin'][role];
    },

    isLoggedIn() { return !!this.user; }
};

document.getElementById('logout-btn').addEventListener('click', () => auth.logout());
