const API_BASE = 'https://api-project-2025.onrender.com/api';

// Estado global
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

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    loadAllData();
    setupEventListeners();
});

function setupEventListeners() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.getAttribute('data-tab');
            switchTab(tabName);
        });
    });

    // Forms
    document.getElementById('userForm').addEventListener('submit', handleUserSubmit);
    document.getElementById('levelForm').addEventListener('submit', handleLevelSubmit);
    document.getElementById('sessionForm').addEventListener('submit', handleSessionSubmit);
}

// Funciones de Tabs
function switchTab(tabName) {
    // Ocultar todos los tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Mostrar tab seleccionado
    document.getElementById(tabName).classList.add('active');
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
}

// Cargar datos
async function loadAllData() {
    try {
        await Promise.all([
            loadUsers(),
            loadLevels(),
            loadSessions()
        ]);
    } catch (error) {
        console.error('Error loading data:', error);
        alert('Error al cargar los datos');
    }
}

async function loadUsers() {
    const response = await fetch(`${API_BASE}/users`);
    currentState.users = await response.json();
    renderUsers();
}

async function loadLevels() {
    const response = await fetch(`${API_BASE}/levels`);
    currentState.levels = await response.json();
    renderLevels();
}

async function loadSessions() {
    const response = await fetch(`${API_BASE}/sessions`);
    const sessions = await response.json();
    
    // Enriquecer sesiones con datos de usuario y nivel
    currentState.sessions = await Promise.all(sessions.map(async session => {
        const user = currentState.users.find(u => u.id === session.user_id) || {};
        const level = currentState.levels.find(l => l.id === session.level_id) || {};
        return {
            ...session,
            username: user.username || 'N/A',
            levelName: level.name || 'N/A'
        };
    }));
    
    renderSessions();
}

// Renderizar tablas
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

function renderLevels() {
    const tbody = document.getElementById('levelsTableBody');
    tbody.innerHTML = '';

    currentState.levels.forEach(level => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${level.id}</td>
            <td>${level.name}</td>
            <td>${level.time_limit}s</td>
            <td>${level.base_score}</td>
            <td class="${level.active ? 'status-active' : 'status-inactive'}">
                ${level.active ? 'Activo' : 'Inactivo'}
            </td>
            <td>
                <button class="btn btn-primary" onclick="editLevel(${level.id})">✏️ Editar</button>
                <button class="btn btn-danger" onclick="deleteLevel(${level.id})">🗑️ Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

function renderSessions() {
    const tbody = document.getElementById('sessionsTableBody');
    tbody.innerHTML = '';

    currentState.sessions.forEach(session => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${session.id}</td>
            <td>${session.username}</td>
            <td>${session.levelName}</td>
            <td>${session.score}</td>
            <td class="${session.completed ? 'status-active' : 'status-inactive'}">
                ${session.completed ? 'Sí' : 'No'}
            </td>
            <td>${session.date_played ? new Date(session.date_played).toLocaleDateString() : 'N/A'}</td>
            <td>
                <button class="btn btn-primary" onclick="editSession(${session.id})">✏️ Editar</button>
                <button class="btn btn-danger" onclick="deleteSession(${session.id})">🗑️ Eliminar</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}

// Funciones para Usuarios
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

    if (password) {
        formData.password = password;
    }

    try {
        let response;
        if (userId) {
            // Actualizar usuario
            response = await fetch(`${API_BASE}/users/${userId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            // Crear usuario
            response = await fetch(`${API_BASE}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }

        if (response.ok) {
            closeUserModal();
            await loadUsers();
            alert(userId ? 'Usuario actualizado correctamente' : 'Usuario creado correctamente');
        } else {
            throw new Error('Error en la operación');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar el usuario');
    }
}

function editUser(id) {
    const user = currentState.users.find(u => u.id === id);
    if (user) {
        openUserModal(user);
    }
}

async function deleteUser(id) {
    if (confirm('¿Estás seguro de que quieres eliminar este usuario?')) {
        try {
            const response = await fetch(`${API_BASE}/users/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                await loadUsers();
                alert('Usuario eliminado correctamente');
            } else {
                throw new Error('Error al eliminar');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al eliminar el usuario');
        }
    }
}

// Funciones para Niveles (similar estructura)
function openLevelModal(level = null) {
    const modal = document.getElementById('levelModal');
    const title = document.getElementById('levelModalTitle');
    
    if (level) {
        title.textContent = 'Editar Nivel';
        document.getElementById('levelId').value = level.id;
        document.getElementById('levelName').value = level.name;
        document.getElementById('timeLimit').value = level.time_limit;
        document.getElementById('baseScore').value = level.base_score;
        document.getElementById('levelActive').checked = level.active;
    } else {
        title.textContent = 'Nuevo Nivel';
        document.getElementById('levelForm').reset();
        document.getElementById('levelId').value = '';
    }
    
    modal.style.display = 'block';
}

function closeLevelModal() {
    document.getElementById('levelModal').style.display = 'none';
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

    try {
        let response;
        if (levelId) {
            response = await fetch(`${API_BASE}/levels/${levelId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            response = await fetch(`${API_BASE}/levels`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }

        if (response.ok) {
            closeLevelModal();
            await loadLevels();
            alert(levelId ? 'Nivel actualizado correctamente' : 'Nivel creado correctamente');
        } else {
            throw new Error('Error en la operación');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar el nivel');
    }
}

function editLevel(id) {
    const level = currentState.levels.find(l => l.id === id);
    if (level) {
        openLevelModal(level);
    }
}

async function deleteLevel(id) {
    if (confirm('¿Estás seguro de que quieres eliminar este nivel?')) {
        try {
            const response = await fetch(`${API_BASE}/levels/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                await loadLevels();
                alert('Nivel eliminado correctamente');
            } else {
                throw new Error('Error al eliminar');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al eliminar el nivel');
        }
    }
}

// Funciones para Sesiones
function openSessionModal(session = null) {
    const modal = document.getElementById('sessionModal');
    const title = document.getElementById('sessionModalTitle');
    
    // Llenar selects
    const userSelect = document.getElementById('sessionUserId');
    const levelSelect = document.getElementById('sessionLevelId');
    
    userSelect.innerHTML = '<option value="">Seleccionar usuario</option>';
    levelSelect.innerHTML = '<option value="">Seleccionar nivel</option>';
    
    currentState.users.forEach(user => {
        const option = document.createElement('option');
        option.value = user.id;
        option.textContent = user.username;
        userSelect.appendChild(option);
    });
    
    currentState.levels.forEach(level => {
        const option = document.createElement('option');
        option.value = level.id;
        option.textContent = level.name;
        levelSelect.appendChild(option);
    });

    if (session) {
        title.textContent = 'Editar Sesión';
        document.getElementById('sessionId').value = session.id;
        document.getElementById('sessionUserId').value = session.user_id;
        document.getElementById('sessionLevelId').value = session.level_id;
        document.getElementById('sessionScore').value = session.score;
        document.getElementById('sessionCompleted').checked = session.completed;
    } else {
        title.textContent = 'Nueva Sesión';
        document.getElementById('sessionForm').reset();
        document.getElementById('sessionId').value = '';
    }
    
    modal.style.display = 'block';
}

function closeSessionModal() {
    document.getElementById('sessionModal').style.display = 'none';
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

    try {
        let response;
        if (sessionId) {
            response = await fetch(`${API_BASE}/sessions/${sessionId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        } else {
            response = await fetch(`${API_BASE}/sessions`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
        }

        if (response.ok) {
            closeSessionModal();
            await loadSessions();
            alert(sessionId ? 'Sesión actualizada correctamente' : 'Sesión creada correctamente');
        } else {
            throw new Error('Error en la operación');
        }
    } catch (error) {
        console.error('Error:', error);
        alert('Error al guardar la sesión');
    }
}

function editSession(id) {
    const session = currentState.sessions.find(s => s.id === id);
    if (session) {
        openSessionModal(session);
    }
}

async function deleteSession(id) {
    if (confirm('¿Estás seguro de que quieres eliminar esta sesión?')) {
        try {
            const response = await fetch(`${API_BASE}/sessions/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                await loadSessions();
                alert('Sesión eliminada correctamente');
            } else {
                throw new Error('Error al eliminar');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error al eliminar la sesión');
        }
    }
}

// Búsqueda
function searchUsers() {
    const searchTerm = document.getElementById('searchUsers').value.toLowerCase();
    const filteredUsers = currentState.users.filter(user => 
        user.username.toLowerCase().includes(searchTerm)
    );
    
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';

    filteredUsers.forEach(user => {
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
