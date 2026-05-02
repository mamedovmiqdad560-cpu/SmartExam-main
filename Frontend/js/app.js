const app = {
    init() {
        auth.init();
        utils.setupTabs(); // Initialize tab logic once
        window.addEventListener('hashchange', () => this.handleRoute());
        this.handleRoute();
    },

    handleRoute() {
        const hash = window.location.hash || '#';
        const [path, param] = hash.substring(1).split('/');
        
        utils.setLoading(true);
        const main = document.getElementById('main-content');
        main.innerHTML = ''; // Clear current view

        if (!auth.isLoggedIn() && path !== 'register') {
            utils.renderTemplate('login-template', 'main-content');
            this.bindLogin();
            utils.setLoading(false);
            return;
        }

        switch(path) {
            case 'login':
                utils.renderTemplate('login-template', 'main-content');
                this.bindLogin();
                break;
            case 'register':
                utils.renderTemplate('register-template', 'main-content');
                this.bindRegister();
                break;
            case 'dashboard':
                this.routeDashboard();
                break;
            case 'take-exam':
                student.renderTaking(param);
                break;
            case 'create-exam':
                teacher.renderCreateEdit(null);
                break;
            case 'edit-exam':
                teacher.renderCreateEdit(param);
                break;
            case 'results':
                student.renderResults(param);
                break;
            case 'grade-submissions':
                teacher.renderGrading(param);
                break;
            default:
                if (auth.isLoggedIn()) {
                    window.location.hash = '#dashboard';
                } else {
                    window.location.hash = '#login';
                }
                break;
        }
        utils.setLoading(false);
    },

    navigate(path) {
        window.location.hash = `#${path}`;
    },

    routeDashboard() {
        const role = auth.user.role;
        if (role === 2) {
            utils.renderTemplate('admin-template', 'main-content');
            admin.init();
        } else if (role === 1) {
            utils.renderTemplate('teacher-template', 'main-content');
            teacher.init();
        } else {
            utils.renderTemplate('student-template', 'main-content');
            student.init();
        }
    },

    bindLogin() {
        const form = document.getElementById('login-form');
        if(!form) return;
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('login-email').value;
            const password = document.getElementById('login-password').value;
            try {
                await auth.login(email, password);
            } catch (err) {
                utils.showToast(err.message, 'error');
            }
        });
    },

    bindRegister() {
        const form = document.getElementById('register-form');
        if(!form) return;
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const name = document.getElementById('reg-name').value;
            const email = document.getElementById('reg-email').value;
            const password = document.getElementById('reg-password').value;
            const role = document.getElementById('reg-role').value;
            
            if (password.length < 6) {
                utils.showToast('Password must be at least 6 characters', 'error');
                return;
            }

            try {
                await auth.register(name, email, password, role);
            } catch (err) {
                utils.showToast(err.message, 'error');
            }
        });
    }
};

window.onload = () => app.init();
