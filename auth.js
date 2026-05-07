class AuthSystem {
    constructor() {
        this.currentUser = null;
        this.init();
    }

    async init() {
        await this.checkIfAdminExists();
        this.setupEventListeners();
    }

    async checkIfAdminExists() {
        try {
            const snapshot = await db.collection('users').where('role', '==', 'admin').get();

            if (snapshot.empty) {
                // No admin - show admin setup
                document.getElementById('adminSetupSection').style.display = 'block';
            } else {
                // Admin exists - show admin login
                document.getElementById('adminLoginSection').style.display = 'block';
            }
        } catch (error) {
            console.error('Error checking admin:', error);
            document.getElementById('adminLoginSection').style.display = 'block';
        }
    }

    setupEventListeners() {
        // Admin setup form
        document.getElementById('adminSetupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createAdmin();
        });

        // Admin login form
        document.getElementById('adminLoginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.adminLogin();
        });

        // Switch to employee view
        document.getElementById('switchToEmployee').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('adminLoginSection').style.display = 'none';
            document.getElementById('employeeLoginSection').style.display = 'block';
            this.loadEmployees();
        });

        // Switch to admin view
        document.getElementById('switchToAdmin').addEventListener('click', (e) => {
            e.preventDefault();
            document.getElementById('employeeLoginSection').style.display = 'none';
            document.getElementById('adminLoginSection').style.display = 'block';
        });

        // Logout buttons (on all pages)
        document.addEventListener('click', (e) => {
            if (e.target.closest('#logoutBtnHeader')) {
                e.preventDefault();
                this.logout();
            }
        });
    }

    async createAdmin() {
        const name = document.getElementById('adminName').value.trim();
        const email = document.getElementById('adminEmail').value.trim().toLowerCase();
        const password = document.getElementById('adminPassword').value;
        const confirm = document.getElementById('adminConfirmPassword').value;

        if (!name || !email || !password) {
            this.showError('Please fill in all fields');
            return;
        }
        if (password.length < 6) {
            this.showError('Password must be at least 6 characters');
            return;
        }
        if (password !== confirm) {
            this.showError('Passwords do not match');
            return;
        }

        try {
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            await userCredential.user.updateProfile({ displayName: name });

            await db.collection('users').doc(userCredential.user.uid).set({
                name, email, role: 'admin',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            this.setCurrentUser(userCredential.user.uid, name, email, 'admin');
            this.showSuccess('Admin account created!');
            setTimeout(() => { window.location.href = 'index.html'; }, 1500);
        } catch (error) {
            this.showError(error.message);
        }
    }

    async adminLogin() {
        const email = document.getElementById('adminLoginEmail').value.trim().toLowerCase();
        const password = document.getElementById('adminLoginPassword').value;

        if (!email || !password) {
            this.showError('Please fill in all fields');
            return;
        }

        try {
            if (auth.currentUser) await auth.signOut();
            const result = await auth.signInWithEmailAndPassword(email, password);

            // Check if user is admin
            const userDoc = await db.collection('users').doc(result.user.uid).get();
            if (!userDoc.exists || userDoc.data().role !== 'admin') {
                await auth.signOut();
                this.showError('This account is not an admin. Please use employee login.');
                return;
            }

            const userData = userDoc.data();
            this.setCurrentUser(result.user.uid, userData.name, email, 'admin');
            this.showSuccess('Welcome Admin!');
            setTimeout(() => { window.location.href = 'index.html'; }, 1000);
        } catch (error) {
            if (error.code === 'auth/user-not-found') this.showError('Admin not found');
            else if (error.code === 'auth/wrong-password') this.showError('Incorrect password');
            else this.showError(error.message);
        }
    }

    async loadEmployees() {
        const container = document.getElementById('employeeList');

        try {
            const snapshot = await db.collection('users').where('role', '!=', 'admin').get();

            if (snapshot.empty) {
                container.innerHTML = '<p style="text-align:center;color:#6b7280;padding:20px;">No employees found. Contact admin.</p>';
                return;
            }

            container.innerHTML = snapshot.docs.map(doc => {
                const emp = doc.data();
                const roleLabel = emp.role === 'manager' ? 'Manager' : 'Cashier';
                const roleColor = emp.role === 'manager' ? '#d97706' : '#2563eb';

                // Escape single quotes for inline onclick params
                const safeName = String(emp.name || '').replace(/'/g, "\\'");
                const safeEmail = String(emp.email || '').replace(/'/g, "\\'");
                const safeRole = String(emp.role || '').replace(/'/g, "\\'");

                return `
                    <div class="employee-card" onclick="authSystem.employeeLogin('${doc.id}', '${safeName}', '${safeEmail}', '${safeRole}')" style="
                        padding: 15px;
                        background: white;
                        border: 2px solid #e5e7eb;
                        border-radius: 10px;
                        margin-bottom: 8px;
                        cursor: pointer;
                        transition: all 0.2s;
                        display: flex;
                        align-items: center;
                        gap: 12px;
                    " onmouseover="this.style.borderColor='#dc2626';this.style.background='#fef2f2';" onmouseout="this.style.borderColor='#e5e7eb';this.style.background='white';">
                        <div style="width: 45px; height: 45px; border-radius: 50%; background: #fee2e2; display: flex; align-items: center; justify-content: center; font-size: 20px; color: #dc2626;">
                            <i class="fas fa-user"></i>
                        </div>
                        <div style="flex: 1;">
                            <div style="font-weight: 600; font-size: 15px;">${safeName}</div>
                            <span style="font-size: 12px; color: ${roleColor}; font-weight: 600;">${roleLabel}</span>
                        </div>
                        <i class="fas fa-chevron-right" style="color: #9ca3af;"></i>
                    </div>
                `;
            }).join('');
        } catch (error) {
            container.innerHTML = '<p style="text-align:center;color:#dc2626; padding:20px;">Error loading employees.</p>';
        }
    }

    async employeeLogin(uid, name, email, role) {
        // Employee login (no password needed in this flow)
        try {
            if (auth.currentUser) await auth.signOut();
            this.setCurrentUser(uid, name, email, role);
            this.showSuccess(`Welcome ${name}!`);
            setTimeout(() => { window.location.href = 'index.html'; }, 1000);
        } catch (error) {
            this.showError('Login failed. Try again.');
        }
    }

    setCurrentUser(uid, name, email, role) {
        this.currentUser = { id: uid, name, email, role };
        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        localStorage.setItem('cashierName', name);
    }

    async logout() {
        if (confirm('Are you sure you want to logout?')) {
            try {
                if (auth.currentUser) await auth.signOut();
            } catch (e) {}
            localStorage.removeItem('currentUser');
            localStorage.removeItem('cashierName');
            window.location.href = 'login.html';
        }
    }

    showError(message) {
        const el = document.getElementById('authError');
        const s = document.getElementById('authSuccess');
        if (el) { el.textContent = message; el.classList.add('show'); }
        if (s) s.classList.remove('show');
        setTimeout(() => { if (el) el.classList.remove('show'); }, 4000);
    }

    showSuccess(message) {
        const el = document.getElementById('authSuccess');
        const e = document.getElementById('authError');
        if (el) { el.textContent = message; el.classList.add('show'); }
        if (e) e.classList.remove('show');
    }
}

const authSystem = new AuthSystem();

