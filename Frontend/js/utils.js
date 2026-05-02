const utils = {
    showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerText = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 4000);
    },

    setLoading(isLoading) {
        const loader = document.getElementById('loader');
        if (isLoading) loader.classList.remove('hidden');
        else loader.classList.add('hidden');
    },

    renderTemplate(templateId, containerId) {
        const template = document.getElementById(templateId);
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        container.appendChild(template.content.cloneNode(true));
    },

    formatDuration(minutes) {
        const h = Math.floor(minutes / 60);
        const m = minutes % 60;
        return h > 0 ? `${h}h ${m}m` : `${m}m`;
    },

    formatTimeLeft(seconds) {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s.toString().padStart(2, '0')}`;
    },

    setupTabs() {
        // Global listener for all tabs to handle dynamic content
        if (window._tabsInitialized) return;
        
        document.addEventListener('click', (e) => {
            const btn = e.target.closest('.tab-btn');
            if (!btn) return;
            
            const targetId = btn.getAttribute('data-target');
            const tabsContainer = btn.closest('.tabs');
            if (!tabsContainer) return;
            
            const parent = tabsContainer.parentElement;
            
            // Update buttons
            tabsContainer.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            
            // Update content
            parent.querySelectorAll('.tab-content').forEach(c => {
                if (c.parentElement === parent) { // Only direct siblings to avoid nested tab issues
                    c.classList.remove('active');
                }
            });
            
            const targetContent = parent.querySelector(`#${targetId}`);
            if (targetContent) targetContent.classList.add('active');
        });
        
        window._tabsInitialized = true;
    }
};
