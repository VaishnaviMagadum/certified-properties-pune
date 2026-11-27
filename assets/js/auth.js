/**
 * Certified Properties - Authentication & Session Management
 * Handles Login, Registration, OTP Sign-In, Password Reset, and Route Guarding
 */

(function () {
  const SESSION_KEY = 'cp_active_session_v1';
  const USERS_KEY = 'cp_registered_users_v1';

  const DEFAULT_DEMO_USER = {
    id: 'usr-demo-1',
    name: 'Aarav Kulkarni',
    email: 'client@certifiedproperties.in',
    phone: '+91 98220 45120',
    password: 'Pune@2026',
    role: 'Verified Buyer & Investor',
    city: 'Pune'
  };

  function getStoredUsers() {
    try {
      const raw = localStorage.getItem(USERS_KEY);
      const list = raw ? JSON.parse(raw) : [];
      if (!list.some((u) => u.email.toLowerCase() === DEFAULT_DEMO_USER.email)) {
        list.unshift(DEFAULT_DEMO_USER);
        localStorage.setItem(USERS_KEY, JSON.stringify(list));
      }
      return list;
    } catch {
      return [DEFAULT_DEMO_USER];
    }
  }

  function saveStoredUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function setSession(user, remember = true) {
    const payload = {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone || '+91 9222445513',
      role: user.role || 'Member',
      loggedInAt: new Date().toISOString()
    };
    const serialized = JSON.stringify(payload);
    if (remember) {
      localStorage.setItem(SESSION_KEY, serialized);
      sessionStorage.removeItem(SESSION_KEY);
    } else {
      sessionStorage.setItem(SESSION_KEY, serialized);
      localStorage.removeItem(SESSION_KEY);
    }
    return payload;
  }

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  /* ── Admin credentials ── */
  const ADMIN_KEY = 'cp_admin_credentials_v1';
  const DEFAULT_ADMIN = {
    id: 'usr-admin-1',
    name: 'Admin',
    email: 'admin@certifiedproperties.in',
    password: 'Admin@2026',
    role: 'Administrator',
    phone: '+91 9222445513',
    city: 'Pune'
  };

  function getAdminCreds() {
    try {
      const raw = localStorage.getItem(ADMIN_KEY);
      return raw ? { ...DEFAULT_ADMIN, ...JSON.parse(raw) } : DEFAULT_ADMIN;
    } catch { return DEFAULT_ADMIN; }
  }

  window.CP_AUTH = {
    getSession,
    clearSession,
    DEFAULT_DEMO_USER,

    requireAuth() {
      const session = getSession();
      if (!session) {
        window.location.replace('index.html');
        return null;
      }
      return session;
    },

    loginWithPassword(email, password, remember) {
      const cleanEmail = (email || '').trim().toLowerCase();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, message: 'Password must be at least 6 characters.' };
      }

      /* ── Admin login check ── */
      const admin = getAdminCreds();
      if (cleanEmail === admin.email.toLowerCase()) {
        if (password !== admin.password) {
          return { ok: false, message: 'Incorrect admin password.' };
        }
        setSession({ ...admin, role: 'Administrator' }, remember);
        return { ok: true, user: admin, isAdmin: true };
      }

      const users = getStoredUsers();
      const matched = users.find((u) => u.email.toLowerCase() === cleanEmail);

      if (matched) {
        if (matched.password !== password) {
          return { ok: false, message: 'Incorrect password. Try demo credentials or reset password.' };
        }
        setSession(matched, remember);
        return { ok: true, user: matched };
      }

      // Realistic fallback: allow registered-style quick entry if user enters a valid email + 6+ char password
      // only if they aren't trying the demo email with wrong password
      return {
        ok: false,
        message: 'No account found with that email. Use "Create Account" or click "Fill Demo".'
      };
    },

    registerAccount({ name, email, phone, password }) {
      const cleanName = (name || '').trim();
      const cleanEmail = (email || '').trim().toLowerCase();
      const cleanPhone = (phone || '').trim();

      if (cleanName.length < 2) {
        return { ok: false, message: 'Please enter your full name.' };
      }
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, message: 'Please enter a valid email address.' };
      }
      if (!cleanPhone || cleanPhone.replace(/\D/g, '').length < 10) {
        return { ok: false, message: 'Please enter a valid 10-digit mobile number.' };
      }
      if (!password || password.length < 6) {
        return { ok: false, message: 'Create a password of at least 6 characters.' };
      }

      const users = getStoredUsers();
      if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return { ok: false, message: 'An account with this email already exists. Please sign in.' };
      }

      const newUser = {
        id: 'usr-' + Date.now(),
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        password,
        role: 'Registered Member',
        city: 'Pune'
      };
      users.push(newUser);
      saveStoredUsers(users);
      setSession(newUser, true);
      return { ok: true, user: newUser };
    },

    loginWithOtp(phone, otp) {
      const digits = (phone || '').replace(/\D/g, '');
      if (digits.length < 10) {
        return { ok: false, message: 'Enter a valid 10-digit Indian mobile number.' };
      }
      if ((otp || '').trim() !== '123456') {
        return { ok: false, message: 'Invalid OTP. Use demo OTP 123456 sent to your mobile.' };
      }

      const users = getStoredUsers();
      let user = users.find((u) => (u.phone || '').replace(/\D/g, '').endsWith(digits.slice(-10)));
      if (!user) {
        user = {
          id: 'usr-otp-' + Date.now(),
          name: 'Pune Property Seeker',
          email: `mobile.${digits.slice(-4)}@certifiedproperties.in`,
          phone: '+91 ' + digits.slice(-10),
          password: '',
          role: 'OTP Verified Member'
        };
      }
      setSession(user, true);
      return { ok: true, user };
    }
  };

  // Initialize Login Page Controls when on index.html
  document.addEventListener('DOMContentLoaded', () => {
    const authRoot = document.getElementById('authPortal');
    if (!authRoot) return;

    // If user already has an active session, show quick continue banner or redirect cleanly
    const existing = getSession();
    const continueBanner = document.getElementById('existingSessionBanner');
    if (existing && continueBanner) {
      continueBanner.style.display = 'flex';
      document.getElementById('existingUserName').textContent = existing.name;
      document.getElementById('continueHomeBtn').addEventListener('click', () => {
        window.location.href = 'home.html';
      });
      document.getElementById('switchAccountBtn').addEventListener('click', () => {
        clearSession();
        continueBanner.style.display = 'none';
      });
    }

    const tabs = document.querySelectorAll('.auth-tab');
    const panels = {
      login: document.getElementById('panelLogin'),
      register: document.getElementById('panelRegister'),
      otp: document.getElementById('panelOtp')
    };
    const feedback = document.getElementById('authFeedback');

    function showFeedback(type, msg) {
      feedback.className = 'auth-feedback ' + type;
      feedback.textContent = msg;
    }

    function clearFeedback() {
      feedback.className = 'auth-feedback';
      feedback.textContent = '';
    }

    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        clearFeedback();
        tabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const target = tab.dataset.tab;
        Object.keys(panels).forEach((key) => {
          panels[key].style.display = key === target ? 'block' : 'none';
        });
      });
    });

    // Password Visibility Toggles
    document.querySelectorAll('[data-toggle-password]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const input = document.getElementById(btn.dataset.togglePassword);
        if (!input) return;
        const show = input.type === 'password';
        input.type = show ? 'text' : 'password';
        btn.textContent = show ? 'Hide' : 'Show';
      });
    });

    // Demo Credentials Auto-Fill
    const fillDemoBtn = document.getElementById('fillDemoBtn');
    if (fillDemoBtn) {
      fillDemoBtn.addEventListener('click', () => {
        document.querySelector('.auth-tab[data-tab="login"]').click();
        document.getElementById('loginEmail').value = DEFAULT_DEMO_USER.email;
        document.getElementById('loginPassword').value = DEFAULT_DEMO_USER.password;
        showFeedback('success', 'Demo credentials filled. Click "Sign In to Certified Properties" to enter.');
      });
    }

    // Admin Credentials Auto-Fill
    const fillAdminBtn = document.getElementById('fillAdminBtn');
    if (fillAdminBtn) {
      fillAdminBtn.addEventListener('click', () => {
        document.querySelector('.auth-tab[data-tab="login"]').click();
        document.getElementById('loginEmail').value = 'admin@certifiedproperties.in';
        document.getElementById('loginPassword').value = 'Admin@2026';
        showFeedback('success', 'Admin credentials filled. Click Sign In to open the Admin Dashboard.');
      });
    }

    // Login Form Submit -> Redirects to home.html or admin.html
    document.getElementById('loginForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('loginEmail').value;
      const password = document.getElementById('loginPassword').value;
      const remember = document.getElementById('rememberMe').checked;

      const res = window.CP_AUTH.loginWithPassword(email, password, remember);
      if (!res.ok) {
        showFeedback('error', res.message);
        return;
      }
      if (res.isAdmin) {
        showFeedback('success', `Welcome, ${res.user.name}! Loading Admin Dashboard…`);
        setTimeout(() => { window.location.href = 'admin.html'; }, 650);
      } else {
        showFeedback('success', `Welcome back, ${res.user.name}! Redirecting to Certified Properties...`);
        setTimeout(() => { window.location.href = 'home.html'; }, 650);
      }
    });

    // Register Form Submit -> Redirects to home.html
    document.getElementById('registerForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = window.CP_AUTH.registerAccount({
        name: document.getElementById('regName').value,
        email: document.getElementById('regEmail').value,
        phone: document.getElementById('regPhone').value,
        password: document.getElementById('regPassword').value
      });
      if (!res.ok) {
        showFeedback('error', res.message);
        return;
      }
      showFeedback('success', `Account created for ${res.user.name}! Entering property portal...`);
      setTimeout(() => {
        window.location.href = 'home.html';
      }, 700);
    });

    // OTP Request & Verify
    const sendOtpBtn = document.getElementById('sendOtpBtn');
    const otpStepBox = document.getElementById('otpCodeGroup');
    sendOtpBtn.addEventListener('click', () => {
      const phone = document.getElementById('otpPhone').value.replace(/\D/g, '');
      if (phone.length < 10) {
        showFeedback('error', 'Please enter a valid 10-digit mobile number first.');
        return;
      }
      otpStepBox.style.display = 'block';
      document.getElementById('otpSubmitBtn').style.display = 'inline-flex';
      sendOtpBtn.textContent = 'Resend OTP';
      showFeedback('success', 'Verification OTP sent! For this demo, enter 123456.');
    });

    document.getElementById('otpForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const res = window.CP_AUTH.loginWithOtp(
        document.getElementById('otpPhone').value,
        document.getElementById('otpCode').value
      );
      if (!res.ok) {
        showFeedback('error', res.message);
        return;
      }
      showFeedback('success', 'Mobile verified! Loading Pune Certified Properties...');
      setTimeout(() => {
        window.location.href = 'home.html';
      }, 650);
    });

    // Forgot Password Modal
    const forgotModal = document.getElementById('forgotModal');
    document.getElementById('openForgotBtn').addEventListener('click', () => {
      forgotModal.classList.add('open');
    });
    document.getElementById('closeForgotBtn').addEventListener('click', () => {
      forgotModal.classList.remove('open');
    });
    document.getElementById('forgotForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const mail = document.getElementById('forgotEmail').value.trim();
      if (!mail.includes('@')) return;
      forgotModal.classList.remove('open');
      showFeedback('success', `Password reset instructions dispatched to ${mail}.`);
    });
  });
})();
