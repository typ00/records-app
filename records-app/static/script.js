const API_BASE = "/api/records";

const form = document.getElementById("record-form");
const idField = document.getElementById("record-id");
const nameField = document.getElementById("name");
const emailField = document.getElementById("email");
const notesField = document.getElementById("notes");
const formTitle = document.getElementById("form-title");
const submitBtn = document.getElementById("submit-btn");
const cancelBtn = document.getElementById("cancel-btn");
const formError = document.getElementById("form-error");
const recordsList = document.getElementById("records-list");

function showError(message) {
    formError.textContent = message;
    formError.hidden = false;
}

function clearError() {
    formError.hidden = true;
    formError.textContent = "";
}

function resetForm() {
    form.reset();
    idField.value = "";
    formTitle.textContent = "Add a Record";
    submitBtn.textContent = "Save Record";
    cancelBtn.hidden = true;
    clearError();
}

function formatDate(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString();
}

async function fetchRecords() {
    recordsList.innerHTML = '<p class="empty-state">Loading records...</p>';
    try {
        const res = await fetch(API_BASE);
        if (!res.ok) throw new Error("Failed to load records");
        const records = await res.json();
        renderRecords(records);
    } catch (err) {
        recordsList.innerHTML = `<p class="empty-state">Could not load records: ${err.message}</p>`;
    }
}

function renderRecords(records) {
    if (!records.length) {
        recordsList.innerHTML = '<p class="empty-state">No records yet. Add one above.</p>';
        return;
    }

    recordsList.innerHTML = "";
    for (const record of records) {
        const item = document.createElement("div");
        item.className = "record-item";
        item.innerHTML = `
            <div class="record-info">
                <h3>${escapeHtml(record.name)}</h3>
                ${record.email ? `<p>${escapeHtml(record.email)}</p>` : ""}
                ${record.notes ? `<p>${escapeHtml(record.notes)}</p>` : ""}
                <p>Created: ${formatDate(record.created_at)}</p>
            </div>
            <div class="record-actions">
                <button class="edit-btn" data-id="${record.id}">Edit</button>
                <button class="delete-btn" data-id="${record.id}">Delete</button>
            </div>
        `;
        recordsList.appendChild(item);
    }

    recordsList.querySelectorAll(".edit-btn").forEach((btn) => {
        btn.addEventListener("click", () => startEdit(btn.dataset.id));
    });
    recordsList.querySelectorAll(".delete-btn").forEach((btn) => {
        btn.addEventListener("click", () => deleteRecord(btn.dataset.id));
    });
}

function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
}

async function startEdit(id) {
    try {
        const res = await fetch(`${API_BASE}/${id}`);
        if (!res.ok) throw new Error("Record not found");
        const record = await res.json();

        idField.value = record.id;
        nameField.value = record.name || "";
        emailField.value = record.email || "";
        notesField.value = record.notes || "";

        formTitle.textContent = "Edit Record";
        submitBtn.textContent = "Update Record";
        cancelBtn.hidden = false;
        clearError();
        window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
        showError(err.message);
    }
}

async function deleteRecord(id) {
    if (!confirm("Delete this record?")) return;
    try {
        const res = await fetch(`${API_BASE}/${id}`, { method: "DELETE" });
        if (!res.ok) throw new Error("Failed to delete record");
        await fetchRecords();
    } catch (err) {
        alert(err.message);
    }
}

form.addEventListener("submit", async (e) => {
    e.preventDefault();
    clearError();

    const payload = {
        name: nameField.value.trim(),
        email: emailField.value.trim(),
        notes: notesField.value.trim(),
    };

    if (!payload.name) {
        showError("Name is required.");
        return;
    }

    const id = idField.value;
    const url = id ? `${API_BASE}/${id}` : API_BASE;
    const method = id ? "PUT" : "POST";

    try {
        const res = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });

        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || "Failed to save record");
        }

        resetForm();
        await fetchRecords();
    } catch (err) {
        showError(err.message);
    }
});

cancelBtn.addEventListener("click", resetForm);

fetchRecords();
