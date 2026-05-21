import { initializeApp } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-analytics.js";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore.js";

const loginCard = document.querySelector('.login-card');
const dashboardSidebar = document.querySelector('.sidebar');

const firebaseConfig = {
    apiKey: "AIzaSyAzbkWbMPZcU1BgzzeprX4XKbesXl9Kowg",
    authDomain: "app-dev-id-b4ae6.firebaseapp.com",
    projectId: "app-dev-id-b4ae6",
    storageBucket: "app-dev-id-b4ae6.firebasestorage.app",
    messagingSenderId: "102198222058",
    appId: "1:102198222058:web:4230eaccf55341f2ca0b93",
    measurementId: "G-21QPT26KYC"
};

let firebaseApp;
let firebaseAuth;
let firebaseDb;

function isFirebaseConfigured() {
    return firebaseConfig.apiKey
        && !firebaseConfig.apiKey.includes('YOUR_')
        && firebaseConfig.authDomain
        && !firebaseConfig.authDomain.includes('YOUR_');
}

function initFirebase() {
    if (firebaseApp) {
        return true;
    }

    if (!isFirebaseConfigured()) {
        return false;
    }

    try {
        firebaseApp = initializeApp(firebaseConfig);
        firebaseAuth = getAuth(firebaseApp);
        firebaseDb = getFirestore(firebaseApp);

        try {
            getAnalytics(firebaseApp);
        } catch (analyticsError) {
            console.warn('Firebase analytics not available:', analyticsError);
        }

        return true;
    } catch (error) {
        console.error('Firebase initialization failed:', error);
        return false;
    }
}

async function ensureUserDoc(user, role) {
    if (!firebaseDb || !user?.uid) {
        return role;
    }

    const userRef = doc(firebaseDb, 'users', user.uid);
    try {
        const snapshot = await getDoc(userRef);
        if (snapshot.exists()) {
            const data = snapshot.data();
            if (data && data.role) {
                return data.role;
            }
        }

        await setDoc(userRef, {
            email: user.email || '',
            role
        }, { merge: true });
        return role;
    } catch (error) {
        console.warn('Firestore user document failed:', error);
        return role;
    }
}

async function setupAuthStateListener() {
    if (!initFirebase()) {
        return;
    }

    onAuthStateChanged(firebaseAuth, async (user) => {
        if (user) {
            const storedRole = localStorage.getItem('userRole') || 'student';
            const role = await ensureUserDoc(user, storedRole);
            localStorage.setItem('userEmail', user.email || '');
            localStorage.setItem('userRole', role);
            localStorage.setItem('firebaseAuthenticated', 'true');
        } else {
            localStorage.setItem('firebaseAuthenticated', 'false');
            if (!document.querySelector('.login-card')) {
                window.location.href = 'login.html';
            }
        }
    });
}

function getDashboardContent() {
    return document.querySelector('.content, .content-area, .dashboard-view');
}

function animateEntry() {
    if (!loginCard) return;
    loginCard.classList.add('animate-entry');
}

function animateDashboard() {
    const sidebar = document.querySelector('.sidebar');
    const content = getDashboardContent();

    if (!sidebar || !content) return;

    sidebar.style.opacity = '0';
    sidebar.style.transform = 'translateX(-24px)';
    content.style.opacity = '0';
    content.style.transform = 'translateY(10px)';

    requestAnimationFrame(() => {
        sidebar.style.transition = 'opacity 0.55s ease-out, transform 0.55s ease-out';
        content.style.transition = 'opacity 0.65s ease-out, transform 0.65s ease-out';
        sidebar.style.opacity = '1';
        sidebar.style.transform = 'translateX(0)';
        content.style.opacity = '1';
        content.style.transform = 'translateY(0)';
    });
}

function showDashboard() {
    const dashboardContent = getDashboardContent();
    if (!dashboardContent) return;

    dashboardContent.innerHTML = `
        <div class="search-container">
            <div class="search-bar">
                <i class="fa-solid fa-magnifying-glass"></i>
                <input type="text" placeholder="Search projects...">
            </div>
        </div>
        <section class="featured-section">
            <h2>Featured Project</h2>
            <p>Find your most important works here.</p>
        </section>
    `;
}

function showArchive() {
    const dashboardContent = getDashboardContent();
    if (!dashboardContent) return;

    dashboardContent.innerHTML = `
        <section class="featured-section">
            <h2>Lootbag Projects</h2>
            <p>Here you can view Lootbag projects.</p>
            <div class="button-container">
                <button class="btn btn-download"><i class="fa-solid fa-download"></i> Download Selection</button>
                <button class="btn btn-rename"><i class="fa-solid fa-pen"></i> Rename</button>
            </div>
            <div class="archive-display">
                <div class="empty-state">No Uploaded Files</div>
            </div>
        </section>
    `;

    // If a user email is stored, show it instead of the generic empty state
    const archiveDisplay = document.querySelector('.archive-display');
    const email = localStorage.getItem('userEmail');
    if (archiveDisplay && email) {
        archiveDisplay.innerHTML = `<div class="empty-state">${email}</div>`;
    }

    setupArchiveHandlers();
}

function setupArchiveHandlers() {
    const downloadBtn = document.querySelector('.btn-download');
    const renameBtn = document.querySelector('.btn-rename');
    const searchInput = document.querySelector('input[placeholder*="Search"]');

    if (downloadBtn) {
        downloadBtn.addEventListener('click', () => {
            alert('Download functionality - Selected archived files will be downloaded.');
        });
    }

    if (renameBtn) {
        renameBtn.addEventListener('click', () => {
            const archiveDisplay = document.querySelector('.archive-display');
            const fileName = prompt('Enter the new filename for the selected archive item:');
            if (!fileName) return;
            if (archiveDisplay) {
                archiveDisplay.innerHTML = `<div class="empty-state">Renamed to ${fileName}</div>`;
                setTimeout(() => {
                    archiveDisplay.innerHTML = '<div class="empty-state">No Uploaded Files</div>';
                }, 2000);
            }
        });
    }

    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const query = e.target.value.toLowerCase();
            filterArchiveContent(query);
        });
    }
}

function filterArchiveContent(query) {
    const archiveDisplay = document.querySelector('.archive-display');
    if (!archiveDisplay) return;

    if (query.trim() === '') {
        archiveDisplay.innerHTML = '<div class="empty-state">No Uploaded Files</div>';
    } else {
        archiveDisplay.innerHTML = `<p>Search results for "${query}"</p>`;
    }
}

function showUpload() {
    const dashboardContent = getDashboardContent();
    if (!dashboardContent) return;

    dashboardContent.innerHTML = `
        <section class="featured-section">
            <h2>Upload Project</h2>
            <form id="uploadForm">
                <div class="input-group">
                    <label for="projectName">Project Name</label>
                    <input type="text" id="projectName" required>
                </div>
                <div class="input-group">
                    <label for="projectFile">Project File</label>
                    <input type="file" id="projectFile" required>
                </div>
                <button type="submit" class="btn">Upload</button>
            </form>
        </section>
    `;

    const uploadForm = document.getElementById('uploadForm');
    if (uploadForm) {
        uploadForm.addEventListener('submit', (e) => {
            e.preventDefault();
            alert('Project uploaded successfully!');
            showDashboard();
        });
    }
}

function redirectToLogin() {
    window.location.href = 'login.html';
}

function getStoredUser() {
    return {
        email: localStorage.getItem('userEmail') || '',
        role: localStorage.getItem('userRole') || ''
    };
}

function getRequiredRoleForPage() {
    const page = window.location.pathname.split('/').pop().toLowerCase();
    if (page === 'login.html' || page === 'admin-portal.html') {
        return null;
    }
    if (page.includes('admin') || page === 'gradebook.html' || page === 'feedback.html') {
        return 'admin';
    }
    return 'student';
}

function ensureAuthenticatedPage(requiredRole = null) {
    if (document.querySelector('.login-card')) return true;
    const { email, role } = getStoredUser();

    if (!email || !role) {
        redirectToLogin();
        return false;
    }

    if (requiredRole && role !== requiredRole) {
        redirectToLogin();
        return false;
    }

    return true;
}

async function signOutUser() {
    if (initFirebase()) {
        try {
            await signOut(firebaseAuth);
        } catch (error) {
            console.warn('Firebase sign-out failed:', error);
        }
    }

    localStorage.removeItem('userEmail');
    localStorage.removeItem('userRole');
    localStorage.removeItem('firebaseAuthenticated');
}

async function logout() {
    if (!confirm('Are you sure you want to exit the application?')) return;
    await signOutUser();
    redirectToLogin();
}

function setActiveNavItem(link) {
    if (!dashboardSidebar || !link) return;

    const activeItem = dashboardSidebar.querySelector('li.active, a.active');
    if (activeItem) {
        activeItem.classList.remove('active');
    }

    const parentLi = link.closest('li');
    if (parentLi) {
        parentLi.classList.add('active');
    } else {
        link.classList.add('active');
    }
}

function setupDashboard() {
    const dashboardContent = getDashboardContent();
    if (!dashboardSidebar || !dashboardContent) return;

    animateDashboard();

    const navLinks = dashboardSidebar.querySelectorAll('a');
    navLinks.forEach((link) => {
        link.addEventListener('click', (e) => {
            const targetPage = link.getAttribute('href');
            const currentPage = window.location.pathname.split('/').pop().toLowerCase();

            if (targetPage && targetPage.toLowerCase() === currentPage) {
                e.preventDefault();
                const text = link.textContent.trim().toLowerCase();
                if (text.includes('dashboard')) {
                    showDashboard();
                    setActiveNavItem(link);
                } else if (text.includes('archive') || text.includes('lootbag')) {
                    showArchive();
                    setActiveNavItem(link);
                } else if (text.includes('upload')) {
                    showUpload();
                    setActiveNavItem(link);
                } else if (text.includes('log out') || text.includes('logout')) {
                    logout();
                }
            }
        });
    });

    const currentPage = window.location.pathname.split('/').pop().toLowerCase();
    const initialLink = dashboardSidebar.querySelector(`a[href="${currentPage}"]`) || Array.from(navLinks).find((link) => {
        const text = link.textContent.trim().toLowerCase();
        if (currentPage === 'dashboard.html') return text.includes('dashboard');
        if (currentPage === 'lootbag.html') return text.includes('archive') || text.includes('lootbag');
        if (currentPage === 'upload.html') return text.includes('upload');
        return false;
    });

    if (initialLink) {
        setActiveNavItem(initialLink);
    }

    if (currentPage === 'archive.html' || currentPage === 'lootbag.html') {
        setupArchiveHandlers();
    }
}

async function uploadFileToLootbag(fileData) {
    // Backend removed — provide a local stub that returns an ID.
    return 'local-' + Date.now();
}

async function displayUserFiles() {
    const archiveDisplay = document.querySelector('.archive-display');
    if (!archiveDisplay) return;
    const email = localStorage.getItem('userEmail');
    if (email) {
        archiveDisplay.innerHTML = `<div class="empty-state-box">${email}</div>`;
        return;
    }
    archiveDisplay.innerHTML = '<div class="empty-state-box">File listing requires a backend (removed).</div>';
}

// Function to handle the "Upload"
function handleLocalUpload() {
    const fileInput = document.getElementById('fileInput');
    const container = document.getElementById('recentUploadsContainer');

    if (!fileInput || fileInput.files.length === 0) {
        alert("Please select a file first!");
        return;
    }

    const file = fileInput.files[0];
    const uploadDate = new Date().toLocaleDateString();

    // 1. Create a "Project" object
        const ownerEmail = localStorage.getItem('userEmail') || '';
        const newSubmission = {
            id: 's' + Date.now(),
            name: file.name,
            date: uploadDate,
            status: "Pending",
            owner: ownerEmail
        };

    // 2. Get existing uploads from localStorage or start a new list
    let uploads = JSON.parse(localStorage.getItem('ccs_uploads')) || [];
    
    // 3. Add the new one to the list
    uploads.push(newSubmission);
    
    // 4. Save back to localStorage
    localStorage.setItem('ccs_uploads', JSON.stringify(uploads));

    alert("File successfully added to the Lootbag!");
    displayUploads(); // Refresh the list
}

// Function to show the uploads on the screen
function displayUploads() {
    const container = document.getElementById('recentUploadsContainer');
    if (!container) return;
    const uploads = JSON.parse(localStorage.getItem('ccs_uploads')) || [];

    if (uploads.length === 0) {
        container.innerHTML = "No Upload Yet";
        return;
    }

    // Clear the box and show the files
    container.innerHTML = "<h3>Recently Vaulted:</h3>";
    uploads.forEach((item, index) => {
        container.innerHTML += `
            <div style="background: white; margin: 10px 0; padding: 10px; border-radius: 8px; border-left: 5px solid #e87a2d; text-align: left; display: flex; justify-content: space-between;">
                <span><strong>${item.name}</strong> <br> <small>${item.date}</small></span>
                <span style="color: #e87a2d;">${item.status}</span>
            </div>
        `;
    });
}
// --- Admin / Gradebook helpers ---
function getAllUploads() {
    return JSON.parse(localStorage.getItem('ccs_uploads' ) || '[]');
}

function saveAllUploads(list) {
    localStorage.setItem('ccs_uploads', JSON.stringify(list));
}

function adminNotifyPending() {
    const uploads = getAllUploads();
    const pending = uploads.filter(u => u.status === 'Pending');
    if (pending.length > 0) {
        // simple alert to notify admin
        alert(`There are ${pending.length} pending uploads to review in Gradebook.`);
        // also add a small banner if on admin dashboard
        const bannerArea = document.querySelector('.dashboard-view .featured-section');
        if (bannerArea) {
            const banner = document.createElement('div');
            banner.className = 'admin-pending-banner';
            banner.style.cssText = 'background:#fff3e0;padding:12px;border-left:4px solid #e87a2d;margin-bottom:12px;border-radius:6px;';
            banner.textContent = `${pending.length} pending uploads — review in Gradebook.`;
            bannerArea.prepend(banner);
        }
    }
}

function renderGradebook() {
    const table = document.querySelector('.table-data-placeholder');
    if (!table) return;
    const uploads = getAllUploads();
    table.innerHTML = '';
    uploads.forEach((u) => {
        const row = document.createElement('div');
        row.className = 'gradebook-row';
        row.style.cssText = 'display:flex;align-items:center;gap:12px;padding:10px;border-bottom:1px solid #eee;';
        row.innerHTML = `
            <div style="flex:1">${u.owner || 'N/A'}</div>
            <div style="flex:2">${u.name}</div>
            <div style="flex:1">${u.status}</div>
            <div style="flex:1">
                <button onclick="approveUpload('${u.id}')" style="margin-right:6px;background:#5a6d7a;color:#fff;padding:6px;border-radius:6px;border:none;">Approve</button>
                <button onclick="rejectUpload('${u.id}')" style="background:#e87a2d;color:#fff;padding:6px;border-radius:6px;border:none;">Reject</button>
            </div>
        `;
        table.appendChild(row);
    });
    if (typeof updateDecisionVisibility === 'function') updateDecisionVisibility();
}

window.approveUpload = function(id) {
    const uploads = getAllUploads();
    const idx = uploads.findIndex(u => u.id === id);
    if (idx === -1) return alert('Upload not found');
    uploads[idx].status = 'Approved';
    saveAllUploads(uploads);
    const feedbacks = JSON.parse(localStorage.getItem('ccs_feedback') || '[]');
    feedbacks.push({ id: id, name: uploads[idx].name, owner: uploads[idx].owner, feedback: 'Approved', date: new Date().toLocaleString() });
    localStorage.setItem('ccs_feedback', JSON.stringify(feedbacks));
    renderGradebook();
    alert('Upload approved. Feedback recorded.');
}

window.rejectUpload = function(id) {
    const uploads = getAllUploads();
    const idx = uploads.findIndex(u => u.id === id);
    if (idx === -1) return alert('Upload not found');
    uploads[idx].status = 'Rejected';
    saveAllUploads(uploads);
    const feedbacks = JSON.parse(localStorage.getItem('ccs_feedback') || '[]');
    feedbacks.push({ id: id, name: uploads[idx].name, owner: uploads[idx].owner, feedback: 'Rejected', date: new Date().toLocaleString() });
    localStorage.setItem('ccs_feedback', JSON.stringify(feedbacks));
    renderGradebook();
    alert('Upload rejected. Feedback recorded.');
}

function renderFeedbackPage() {
    const feedbacks = JSON.parse(localStorage.getItem('ccs_feedback') || '[]');
    const cols = document.querySelectorAll('.feedback-column .column-content');
    if (!cols || cols.length < 3) return;
    cols.forEach(c => c.innerHTML = '');
    feedbacks.forEach(f => {
        cols[0].innerHTML += `<div class="fb-item">${f.name}</div>`;
        cols[1].innerHTML += `<div class="fb-item">${f.owner || 'N/A'}</div>`;
        cols[2].innerHTML += `<div class="fb-item">${f.feedback} <br><small>${f.date}</small></div>`;
    });
}

function createMessageElement(container) {
    let messageEl = container.querySelector('.login-message');
    if (messageEl) return messageEl;

    messageEl = document.createElement('p');
    messageEl.className = 'login-message';
    messageEl.style.margin = '0 0 20px';
    messageEl.style.fontSize = '0.95rem';
    messageEl.style.minHeight = '22px';

    const form = container.querySelector('form');
    if (form) {
        container.insertBefore(messageEl, form);
    } else {
        container.prepend(messageEl);
    }

    return messageEl;
}

function setupLogin() {
    if (!loginCard) return;

    const form = loginCard.querySelector('form');
    const loginBtn = loginCard.querySelector('button[type="submit"], .login-button, .login-btn');
    const messageEl = createMessageElement(loginCard);

    if (!loginBtn) return;
    animateEntry();

    const notify = (text, type) => {
        messageEl.textContent = text;
        messageEl.style.color = type === 'error' ? '#d32f2f' : '#2e7d32';
        if (type === 'error') {
            loginCard.classList.add('shake-effect');
            setTimeout(() => loginCard.classList.remove('shake-effect'), 500);
        }
    };

    const authenticateUser = async (email, password, role) => {
        if (initFirebase()) {
            try {
                const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
                const user = credential.user;
                const finalRole = await ensureUserDoc(user, role);
                localStorage.setItem('userEmail', user.email || email);
                localStorage.setItem('userRole', finalRole);
                return;
            } catch (error) {
                throw error;
            }
        }

        localStorage.setItem('userEmail', email);
        localStorage.setItem('userRole', role);
    };

    const submitHandler = async (e) => {
        if (e) e.preventDefault();

        try {
            const usernameInput = loginCard.querySelector('input[type="text"]');
            const passwordInput = loginCard.querySelector('input[type="password"]');
            const username = usernameInput?.value.trim() || '';
            const password = passwordInput?.value || '';
            let email = 'user@gordoncollege.edu.ph';

            if (username) {
                email = username.includes('@') ? username : `${username}@gordoncollege.edu.ph`;
            }

            const currentPage = window.location.pathname.split('/').pop().toLowerCase();
            const isAdminLogin = currentPage.includes('admin');
            const role = isAdminLogin ? 'admin' : 'student';

            await authenticateUser(email, password, role);

            if (isAdminLogin) {
                window.location.href = 'admin-dashboard.html';
            } else {
                window.location.href = 'dashboard.html';
            }
        } catch (error) {
            const message = error?.message || 'Sign-in failed. Please try again.';
            notify(message, 'error');
        }
    };

    if (form) {
        form.addEventListener('submit', submitHandler);
    } else {
        loginBtn.addEventListener('click', submitHandler);
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    const requiredRole = getRequiredRoleForPage();
    ensureAuthenticatedPage(requiredRole);
    await setupAuthStateListener();

    if (document.querySelector('.login-card')) setupLogin();
    if (document.querySelector('.sidebar')) setupDashboard();
    if (document.getElementById('recentUploadsContainer')) displayUploads();
    // Admin-specific render/notifications
    if (document.querySelector('.gradebook-view')) renderGradebook();
    if (document.querySelector('.feedback-view')) renderFeedbackPage();
    if (document.querySelector('.dashboard-view') && document.querySelector('.featured-section')) adminNotifyPending();
});

function showLogoutModal() {
    const modal = document.getElementById('logoutModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeLogoutModal() {
    const modal = document.getElementById('logoutModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function showAdminLogout() {
    const modal = document.getElementById('adminLogoutModal');
    if (modal) {
        modal.style.display = 'flex';
    }
}

function closeAdminLogout() {
    const modal = document.getElementById('adminLogoutModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

async function adminLogout() {
    await signOutUser();
    redirectToLogin();
}

document.addEventListener('click', function(event) {
    const logoutModal = document.getElementById('logoutModal');
    if (logoutModal && event.target === logoutModal) {
        closeLogoutModal();
    }

    const adminModal = document.getElementById('adminLogoutModal');
    if (adminModal && event.target === adminModal) {
        closeAdminLogout();
    }
});