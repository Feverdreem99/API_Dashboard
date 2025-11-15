const API_BASE = 'https://api-project-2025.onrender.com/api';
const API_SECRET = "0d829d8087ea62278221c88c4f1e5f88"; 

async function secureFetch(url, options = {}) {
    options.headers = {
        ...options.headers,
        "Authorization": "Bearer " + API_SECRET,
        "Content-Type": "application/json"
    };

    const res = await fetch(url, options);

    if (res.status === 401 || res.status === 403) {
        alert("Acceso denegado. Token inválido.");
        console.error(" Token incorrecto en request:", url);
        return null;
    }

    return res;
}

let currentState = {
    users: [],
    levels: [],
    sessions: [],
    currentPage: {
        users: 1,
        levels: 1,
        sessions: 1
    }
};

document.addEventListener('DOMContentLoaded', function () {
    loadAllData();
    setupEventListeners();
});


function setupEventListeners() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            switchTab(tabName);
        });
    });

    document.getElementById('userForm').addEventListener('submit', handleUserSubmit);
    document.getElementById('levelForm').addEventListener('submit', handleLevelSubmit);
    document.getElementById('sessionForm').addEventListener('submit', handleSessionSubmit);
}

function switchTab(tabName) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

    document.getElementById(tabName).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

async function loadAllData() {
    try {
        await Promise.all([
            loadUsers(),
            loadLevels(),
            loadSessions()
        ]);
    } catch (err) {
        console.error(err);
        alert("Error cargando datos del servidor.");
    }
}

async function loadUsers() {
    const res = await secureFetch(`${API_BASE}/users`);
    if (!res) return;

    currentState.users = await res.json();
    renderUsers();
}

async function loadLevels() {
    const res = await secureFetch(`${API_BASE}/levels`);
    if (!res) return;

    currentState.levels = await res.json();
    renderLevels();
}

async function loadSessions() {
    const res = await secureFetch(`${API_BASE}/sessions`);
    if (!res) return;

    const sessions = await res.json();

    currentState.sessions = sessions.map(session => {
        const user = currentState.users.find(u => u.id === session.user_id) || {};
        const level = currentState.levels.find(l => l.id === session.level_id) || {};
        return {
            ...session,
            username: user.username || 'N/A',
            levelName: level.name || 'N/A'
        };
    });

    renderSessions();
}

function renderUsers() {
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';

    currentState.users.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" class="user-checkbox" value="${user.id}"></td>
            <td>${user.id}</td>
            <td>${user.username}</td>
            <td>${user.global_score}</td>
            <td class="${user.active ? 'status-active' : 'status-inactive'}">
                ${user.active ? 'Activo' : 'Inactivo'}
            </td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-primary" onclick="editUser(${user.id})">✏️ Editar</button>
                <button class="btn btn-danger" onclick="deleteUser(${user.id})">🗑️ Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function openUserModal(user = null) {
    const modal = document.getElementById('userModal');
    const title = document.getElementById('userModalTitle');
    const form = document.getElementById('userForm');

    if (user) {
        title.textContent = 'Editar Usuario';
        document.getElementById('userId').value = user.id;
        document.getElementById('username').value = user.username;
        document.getElementById('globalScore').value = user.global_score;
        document.getElementById('userActive').checked = user.active;
        document.getElementById('password').required = false;
    } else {
        title.textContent = 'Nuevo Usuario';
        form.reset();
        document.getElementById('userId').value = '';
        document.getElementById('password').required = true;
    }

    modal.style.display = 'block';
}

function closeUserModal() {
    document.getElementById('userModal').style.display = 'none';
}

async function handleUserSubmit(e) {
    e.preventDefault();

    const formData = {
        username: document.getElementById('username').value,
        global_score: parseInt(document.getElementById('globalScore').value) || 0,
        active: document.getElementById('userActive').checked ? 1 : 0
    };

    const userId = document.getElementById('userId').value;
    const password = document.getElementById('password').value;
    if (password) formData.password = password;

    let url = `${API_BASE}/users`;
    let method = "POST";

    if (userId) {
        url = `${API_BASE}/users/${userId}`;
        method = "PUT";
    }

    const res = await secureFetch(url, {
        method,
        body: JSON.stringify(formData)
    });

    if (!res || !res.ok) {
        alert("Error guardando usuario.");
        return;
    }

    closeUserModal();
    await loadUsers();
    alert(userId ? "Usuario actualizado" : "Usuario creado");
}

async function deleteUser(id) {
    if (!confirm("¿Eliminar usuario?")) return;

    const res = await secureFetch(`${API_BASE}/users/${id}`, { method: "DELETE" });

    if (!res || !res.ok) {
        alert("Error eliminando usuario.");
        return;
    }

    await loadUsers();
    alert("Usuario eliminado.");
}

async function handleLevelSubmit(e) {
    e.preventDefault();

    const formData = {
        name: document.getElementById('levelName').value,
        time_limit: parseInt(document.getElementById('timeLimit').value),
        base_score: parseInt(document.getElementById('baseScore').value),
        active: document.getElementById('levelActive').checked ? 1 : 0
    };

    const levelId = document.getElementById('levelId').value;

    let url = `${API_BASE}/levels`;
    let method = "POST";

    if (levelId) {
        url = `${API_BASE}/levels/${levelId}`;
        method = "PUT";
    }

    const res = await secureFetch(url, {
        method,
        body: JSON.stringify(formData)
    });

    if (!res || !res.ok) {
        alert("Error guardando nivel.");
        return;
    }

    closeLevelModal();
    await loadLevels();
    alert(levelId ? "Nivel actualizado" : "Nivel creado");
}

async function deleteLevel(id) {
    if (!confirm("¿Eliminar nivel?")) return;

    const res = await secureFetch(`${API_BASE}/levels/${id}`, { method: "DELETE" });

    if (!res || !res.ok) {
        alert("Error eliminando nivel.");
        return;
    }

    await loadLevels();
    alert("Nivel eliminado.");
}


async function handleSessionSubmit(e) {
    e.preventDefault();

    const formData = {
        user_id: parseInt(document.getElementById('sessionUserId').value),
        level_id: parseInt(document.getElementById('sessionLevelId').value),
        score: parseInt(document.getElementById('sessionScore').value),
        completed: document.getElementById('sessionCompleted').checked ? 1 : 0
    };

    const sessionId = document.getElementById('sessionId').value;

    let url = `${API_BASE}/sessions`;
    let method = "POST";

    if (sessionId) {
        url = `${API_BASE}/sessions/${sessionId}`;
        method = "PUT";
    }

    const res = await secureFetch(url, {
        method,
        body: JSON.stringify(formData)
    });

    if (!res || !res.ok) {
        alert("Error guardando sesión.");
        return;
    }

    closeSessionModal();
    await loadSessions();
    alert(sessionId ? "Sesión actualizada" : "Sesión creada");
}

async function deleteSession(id) {
    if (!confirm("¿Eliminar sesión?")) return;

    const res = await secureFetch(`${API_BASE}/sessions/${id}`, { method: "DELETE" });

    if (!res || !res.ok) {
        alert("Error eliminando sesión.");
        return;
    }

    await loadSessions();
    alert("Sesión eliminada.");
}

function searchUsers() {
    const term = document.getElementById('searchUsers').value.toLowerCase();
    const results = currentState.users.filter(u => u.username.toLowerCase().includes(term));

    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = "";

    results.forEach(user => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td><input type="checkbox" value="${user.id}"></td>
            <td>${user.id}</td>
            <td>${user.username}</td>
            <td>${user.global_score}</td>
            <td>${user.active ? "Activo" : "Inactivo"}</td>
            <td>${new Date(user.created_at).toLocaleDateString()}</td>
        `;
        tbody.appendChild(row);
    });
}
