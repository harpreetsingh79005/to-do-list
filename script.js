// Global variables
let currentSection = 'current';
let items = JSON.parse(localStorage.getItem('portfolioItems')) || {
    todo: [],
    current: [],
    planned: [],
    completed: []
};

let userPersonal = JSON.parse(localStorage.getItem('userPersonal')) || {
    name: 'Harpreet Singh',
    bio: 'Web Developer & Learner',
    about: '',
    email: '',
    location: '',
    personalPic: null
};

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    loadItems();
    setupEventListeners();
    loadUserPersonal(); // Load personal info on startup
});

function initializeApp() {
    // Set up sidebar navigation
    const sidebarLinks = document.querySelectorAll('.sidebar-menu a');
    sidebarLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = this.getAttribute('href').substring(1);
            
            // Update active state
            sidebarLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            // Handle different navigation targets
            if (target === 'add-item') {
                openAddModal('todo');
            } else if (target === 'settings') {
                showSettings();
            } else {
                scrollToSection(target);
            }
        });
    });
}

function setupEventListeners() {
    // Modal close button
    const closeBtn = document.querySelector('.close');
    closeBtn.addEventListener('click', closeModal);
    
    // Close modal when clicking outside
    window.addEventListener('click', function(e) {
        const addModal = document.getElementById('addModal');
        const detailsModal = document.getElementById('detailsModal');
        const profileModal = document.getElementById('profileModal');
        if (e.target === addModal) {
            closeModal();
        }
        if (e.target === detailsModal) {
            console.log('Clicked outside details modal'); // Debug log
            closeDetailsModal();
        }
        if (e.target === profileModal) {
            closeProfileModal();
        }
    });
    
    // Form submission
    const form = document.getElementById('addItemForm');
    form.addEventListener('submit', handleFormSubmit);
    
    // Personal form submission
    const personalForm = document.getElementById('personalForm');
    personalForm.addEventListener('submit', savePersonal);
    
    // Profile form submission
    const profileForm = document.getElementById('profileForm');
    profileForm.addEventListener('submit', saveProfile);
    
    // Progress bar update
    const progressInput = document.getElementById('itemProgress');
    const progressValue = document.getElementById('progressValue');
    progressInput.addEventListener('input', function() {
        progressValue.textContent = this.value + '%';
    });
}

function openAddModal(section) {
    currentSection = section;
    const modal = document.getElementById('addModal');
    modal.style.display = 'block';
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
    
    // Reset form
    document.getElementById('addItemForm').reset();
    document.getElementById('progressValue').textContent = '0%';
    
    // Update modal title based on section
    const modalTitle = modal.querySelector('h2');
    const sectionNames = {
        'todo': 'Add New Task',
        'current': 'Add Current Item',
        'planned': 'Add Planned Item',
        'completed': 'Add Completed Item'
    };
    modalTitle.textContent = sectionNames[section] || 'Add New Item';
    
    // Show/hide certificate field based on section
    const certificateField = document.getElementById('certificateField');
    if (section === 'completed') {
        certificateField.style.display = 'block';
    } else {
        certificateField.style.display = 'none';
    }
    
    // Scroll modal content to top when opening
    const modalContent = modal.querySelector('.modal-content');
    if (modalContent) {
        modalContent.scrollTop = 0;
    }
}

function closeModal() {
    const modal = document.getElementById('addModal');
    modal.style.display = 'none';
    
    // Restore body scroll when modal is closed
    document.body.style.overflow = 'auto';
}

function handleFormSubmit(e) {
    e.preventDefault();
    
    const form = document.getElementById('addItemForm');
    const isEditing = form.dataset.editId;
    
    const formData = {
        title: document.getElementById('itemTitle').value,
        description: document.getElementById('itemDescription').value,
        link: document.getElementById('itemLink').value,
        image: document.getElementById('itemImage').value,
        progress: parseInt(document.getElementById('itemProgress').value),
        certificate: currentSection === 'completed' ? document.getElementById('itemCertificate').value : ''
    };
    
    if (isEditing) {
        // Update existing item
        const editId = form.dataset.editId;
        const editSection = form.dataset.editSection;
        
        // If moving from current to completed, ask for certificate
        if (editSection === 'current' && currentSection === 'completed') {
            const certificate = prompt('Please enter the certificate URL (optional):');
            formData.certificate = certificate || '';
        }
        
        updateItem(editId, editSection, formData);
        showNotification('Item updated successfully!', 'success');
    } else {
        // Add new item
        formData.id = Date.now().toString();
        formData.dateAdded = new Date().toISOString();
        
        // Add to appropriate section
        items[currentSection].push(formData);
        
        // Check if current item reaches 100% and ask to move to completed
        if (currentSection === 'current' && formData.progress === 100) {
            setTimeout(() => {
                if (confirm(`"${formData.title}" has reached 100% progress. Would you like to move it to Completed section?`)) {
                    moveItem(formData.id, 'current', 'completed');
                    showNotification('Item moved to Completed!', 'success');
                }
            }, 500);
        }
        
        showNotification('Item added successfully!', 'success');
    }
    
    // Save to localStorage
    saveItems();
    
    // Reload items
    loadItems();
    
    // Close modal
    closeModal();
    
    // Reset form data
    delete form.dataset.editId;
    delete form.dataset.editSection;
}

function loadItems() {
    // Load todo items
    loadSectionItems('todo');
    // Load current items
    loadSectionItems('current');
    loadSectionItems('planned');
    loadSectionItems('completed');
}

function loadSectionItems(section) {
    const container = document.getElementById(`${section}-cards`);
    const sectionItems = items[section];
    
    if (sectionItems.length === 0) {
        container.innerHTML = createEmptyState(section);
        return;
    }
    
    container.innerHTML = sectionItems.map(item => createCard(item, section)).join('');
    
    // Add event listeners to cards
    addCardEventListeners(section);
}

function createEmptyState(section) {
    const emptyStates = {
        'todo': {
            icon: 'fas fa-tasks',
            title: 'No Tasks',
            description: 'Add tasks you need to complete'
        },
        'current': {
            icon: 'fas fa-play-circle',
            title: 'No Current Items',
            description: 'Add items you are currently working on'
        },
        'planned': {
            icon: 'fas fa-clock',
            title: 'No Planned Items',
            description: 'Add items you plan to work on'
        },
        'completed': {
            icon: 'fas fa-check-circle',
            title: 'No Completed Items',
            description: 'Add items you have completed'
        }
    };
    
    const state = emptyStates[section];
    return `
        <div class="empty-state">
            <i class="${state.icon}"></i>
            <h3>${state.title}</h3>
            <p>${state.description}</p>
        </div>
    `;
}

function createCard(item, section) {
    const progressBar = item.progress > 0 ? `
        <div class="progress-bar">
            <div class="progress-fill" style="width: ${item.progress}%"></div>
        </div>
        <div class="progress-text">${item.progress}% Complete</div>
    ` : '';
    
    const image = item.image ? `<img src="${item.image}" alt="${item.title}" class="card-image" onerror="this.style.display='none'">` : '';
    
    const actions = createCardActions(item, section);
    
    return `
        <div class="card" data-id="${item.id}">
            ${image}
            <div class="card-content">
                <h3>${item.title}</h3>
                <p>${item.description || 'No description provided'}</p>
                ${progressBar}
                <div class="card-actions">
                    ${actions}
                </div>
            </div>
        </div>
    `;
}

function createCardActions(item, section) {
    let actions = '';
    
    // Add details view button for all sections
    actions += `<button class="card-btn btn-primary" onclick="showItemDetails('${item.id}', '${section}')">
        <i class="fas fa-eye"></i> View Details
    </button>`;
    
    if (item.link) {
        actions += `<a href="${item.link}" target="_blank" class="card-btn btn-secondary">
            <i class="fas fa-external-link-alt"></i> External Link
        </a>`;
    }
    
    if (item.certificate) {
        actions += `<a href="${item.certificate}" target="_blank" class="card-btn btn-secondary">
            <i class="fas fa-certificate"></i> Certificate
        </a>`;
    }
    
    actions += `
        <button class="card-btn btn-secondary" onclick="editItem('${item.id}', '${section}')">
            <i class="fas fa-edit"></i> Edit
        </button>
        <button class="card-btn btn-secondary" onclick="deleteItem('${item.id}', '${section}')">
            <i class="fas fa-trash"></i> Delete
        </button>
    `;
    
    // Add move buttons for current and planned items
    if (section === 'current') {
        actions += `
            <button class="card-btn btn-primary" onclick="moveItem('${item.id}', '${section}', 'completed')">
                <i class="fas fa-check"></i> Mark Complete
            </button>
        `;
    } else if (section === 'planned') {
        actions += `
            <button class="card-btn btn-primary" onclick="moveItem('${item.id}', '${section}', 'current')">
                <i class="fas fa-play"></i> Start
            </button>
        `;
    }
    
    // Add quick progress update for current items
    if (section === 'current' && item.progress < 100) {
        actions += `
            <button class="card-btn btn-secondary" onclick="quickProgressUpdate('${item.id}', '${section}')">
                <i class="fas fa-plus"></i> Update Progress
            </button>
        `;
    }
    
    return actions;
}

function addCardEventListeners(section) {
    const cards = document.querySelectorAll(`#${section}-cards .card`);
    cards.forEach(card => {
        card.addEventListener('click', function(e) {
            if (!e.target.closest('.card-btn')) {
                // Card click handler if needed
            }
        });
    });
}

function editItem(itemId, section) {
    const item = items[section].find(i => i.id === itemId);
    if (!item) return;
    
    currentSection = section;
    openAddModal(section);
    
    // Fill form with item data
    document.getElementById('itemTitle').value = item.title;
    document.getElementById('itemDescription').value = item.description || '';
    document.getElementById('itemLink').value = item.link || '';
    document.getElementById('itemImage').value = item.image || '';
    document.getElementById('itemProgress').value = item.progress;
    document.getElementById('itemCertificate').value = item.certificate || '';
    document.getElementById('progressValue').textContent = item.progress + '%';
    
    // Show/hide certificate field based on section
    const certificateField = document.getElementById('certificateField');
    if (section === 'completed') {
        certificateField.style.display = 'block';
    } else {
        certificateField.style.display = 'none';
    }
    
    // Update form to handle edit
    const form = document.getElementById('addItemForm');
    form.dataset.editId = itemId;
    form.dataset.editSection = section;
    
    // Update submit button
    const submitBtn = form.querySelector('button[type="submit"]');
    submitBtn.textContent = 'Update Item';
}

function updateItem(itemId, section, updatedData) {
    const itemIndex = items[section].findIndex(i => i.id === itemId);
    if (itemIndex === -1) return;
    
    // Update the item
    items[section][itemIndex] = { ...items[section][itemIndex], ...updatedData };
    
    // Check if current item reaches 100% and ask to move to completed
    if (section === 'current' && updatedData.progress === 100) {
        setTimeout(() => {
            if (confirm(`"${updatedData.title || items[section][itemIndex].title}" has reached 100% progress. Would you like to move it to Completed section?`)) {
                moveItem(itemId, 'current', 'completed');
                showNotification('Item moved to Completed!', 'success');
            }
        }, 500);
    }
    
    saveItems();
    loadItems();
}

function deleteItem(itemId, section) {
    if (confirm('Are you sure you want to delete this item?')) {
        items[section] = items[section].filter(item => item.id !== itemId);
        saveItems();
        loadItems();
        showNotification('Item deleted successfully!', 'success');
    }
}

function moveItem(itemId, fromSection, toSection) {
    const item = items[fromSection].find(i => i.id === itemId);
    if (!item) return;
    
    // Remove from current section
    items[fromSection] = items[fromSection].filter(i => i.id !== itemId);
    
    // Add to new section
    items[toSection].push(item);
    
    saveItems();
    loadItems();
    
    const messages = {
        'current-completed': 'Item marked as completed!',
        'planned-current': 'Item moved to current!'
    };
    
    const message = messages[`${fromSection}-${toSection}`] || 'Item moved successfully!';
    showNotification(message, 'success');
}

function saveItems() {
    localStorage.setItem('portfolioItems', JSON.stringify(items));
}

function scrollToSection(sectionId) {
    const section = document.getElementById(sectionId);
    if (section) {
        section.scrollIntoView({ behavior: 'smooth' });
    }
}

function showSettings() {
    alert('Settings feature coming soon!');
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#4CAF50' : '#2196F3'};
        color: white;
        padding: 15px 20px;
        border-radius: 10px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        z-index: 3000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// Add CSS animations for notifications
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

function showItemDetails(itemId, section) {
    console.log('showItemDetails called with:', itemId, section); // Debug log
    
    const item = items[section].find(i => i.id === itemId);
    if (!item) {
        console.error('Item not found:', itemId, section); // Debug log
        return;
    }
    
    const modal = document.getElementById('detailsModal');
    const detailsContainer = document.getElementById('itemDetails');
    
    if (!modal || !detailsContainer) {
        console.error('Modal elements not found'); // Debug log
        return;
    }
    
    // Format date
    const dateAdded = new Date(item.dateAdded);
    const formattedDate = dateAdded.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    // Create details HTML
    const detailsHTML = `
        <div class="item-detail-header">
            <h2>${item.title}</h2>
            <p>${getSectionDisplayName(section)}</p>
        </div>
        
        ${item.image ? `<img src="${item.image}" alt="${item.title}" class="item-detail-image" onerror="this.style.display='none'">` : ''}
        
        <div class="item-detail-content">
            <div class="item-detail-section">
                <h3><i class="fas fa-info-circle"></i> Description</h3>
                <p>${item.description || 'No description provided'}</p>
            </div>
            
            <div class="item-detail-progress">
                <h3><i class="fas fa-chart-line"></i> Progress</h3>
                <div class="progress-detail">
                    <div class="progress-detail-fill" style="width: ${item.progress}%"></div>
                </div>
                <div class="progress-detail-text">${item.progress}% Complete</div>
            </div>
            
            ${item.link ? `
                <div class="item-detail-section">
                    <h3><i class="fas fa-link"></i> External Link</h3>
                    <p><a href="${item.link}" target="_blank" style="color: #00d4ff; text-decoration: none;">${item.link}</a></p>
                </div>
            ` : ''}
            
            ${item.certificate ? `
                <div class="item-detail-section">
                    <h3><i class="fas fa-certificate"></i> Certificate</h3>
                    <p><a href="${item.certificate}" target="_blank" style="color: #00d4ff; text-decoration: none;">View Certificate</a></p>
                </div>
            ` : ''}
        </div>
        
        <div class="item-detail-actions">
            <button class="item-detail-btn btn-primary" onclick="editItem('${item.id}', '${section}'); closeDetailsModal();">
                <i class="fas fa-edit"></i> Edit Item
            </button>
            ${section === 'current' && item.progress < 100 ? `
                <button class="item-detail-btn btn-secondary" onclick="quickProgressUpdate('${item.id}', '${section}'); closeDetailsModal();">
                    <i class="fas fa-plus"></i> Update Progress
                </button>
            ` : ''}
            ${section === 'current' ? `
                <button class="item-detail-btn btn-primary" onclick="moveItem('${item.id}', '${section}', 'completed'); closeDetailsModal();">
                    <i class="fas fa-check"></i> Mark Complete
                </button>
            ` : ''}
            ${section === 'planned' ? `
                <button class="item-detail-btn btn-primary" onclick="moveItem('${item.id}', '${section}', 'current'); closeDetailsModal();">
                    <i class="fas fa-play"></i> Start Item
                </button>
            ` : ''}
        </div>
        
        <div class="item-detail-date">
            Added on ${formattedDate}
        </div>
    `;
    
    detailsContainer.innerHTML = detailsHTML;
    modal.style.display = 'block';
    
    console.log('Modal should now be visible'); // Debug log
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
}

function closeDetailsModal() {
    console.log('closeDetailsModal called'); // Debug log
    const modal = document.getElementById('detailsModal');
    if (modal) {
        modal.style.display = 'none';
        console.log('Modal hidden'); // Debug log
    } else {
        console.error('Details modal not found'); // Debug log
    }
    
    // Restore body scroll when modal is closed
    document.body.style.overflow = 'auto';
}

function getSectionDisplayName(section) {
    const sectionNames = {
        'current': 'Currently Working On',
        'planned': 'Planned & Next',
        'completed': 'Completed'
    };
    return sectionNames[section] || section;
}

function quickProgressUpdate(itemId, section) {
    const item = items[section].find(i => i.id === itemId);
    if (!item) return;
    
    const currentProgress = item.progress;
    const newProgress = prompt(`Update progress for "${item.title}" (current: ${currentProgress}%):`, currentProgress);
    
    if (newProgress !== null && !isNaN(newProgress)) {
        const progress = Math.min(100, Math.max(0, parseInt(newProgress)));
        
        if (progress === 100) {
            if (confirm(`"${item.title}" has reached 100%! Would you like to move it to Completed section?`)) {
                moveItem(itemId, section, 'completed');
                showNotification('Item moved to Completed!', 'success');
            } else {
                updateItem(itemId, section, { progress });
                showNotification('Progress updated to 100%!', 'success');
            }
        } else {
            updateItem(itemId, section, { progress });
            showNotification(`Progress updated to ${progress}%!`, 'success');
        }
    }
}

// Personal Info and About Me Functions
function loadUserPersonal() {
    // Load from localStorage to ensure we have the latest data
    const storedPersonal = JSON.parse(localStorage.getItem('userPersonal'));
    if (storedPersonal) {
        userPersonal = storedPersonal;
    }
    
    // Update the display elements
    const nameElement = document.getElementById('personalName');
    const bioElement = document.getElementById('personalBio');
    const mainPicElement = document.getElementById('personalPic');
    const sidebarPicElement = document.getElementById('sidebarProfilePic');
    
    if (nameElement) nameElement.textContent = userPersonal.name;
    if (bioElement) bioElement.textContent = userPersonal.bio;
    if (mainPicElement && userPersonal.personalPic) {
        mainPicElement.src = userPersonal.personalPic;
    }
    if (sidebarPicElement && userPersonal.personalPic) {
        sidebarPicElement.src = userPersonal.personalPic;
    }
    
    console.log('Loaded user personal info:', userPersonal);
}

function openPersonalModal() {
    const modal = document.getElementById('personalModal');
    modal.style.display = 'block';
    
    // Fill form with current personal data
    document.getElementById('personalNameInput').value = userPersonal.name;
    document.getElementById('personalBioInput').value = userPersonal.bio;
    document.getElementById('personalAbout').value = userPersonal.about;
    document.getElementById('personalEmail').value = userPersonal.email;
    document.getElementById('personalLocation').value = userPersonal.location;
    
    if (userPersonal.personalPic) {
        document.getElementById('personalPreview').src = userPersonal.personalPic;
    }
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
}

function closePersonalModal() {
    const modal = document.getElementById('personalModal');
    modal.style.display = 'none';
    
    // Restore body scroll when modal is closed
    document.body.style.overflow = 'auto';
}

function previewPersonalPic(input) {
    const fileSelectedText = document.getElementById('fileSelectedText');
    const uploadBtn = document.getElementById('uploadPicBtn');
    
    if (input.files && input.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            document.getElementById('personalPreview').src = e.target.result;
            // Show file name
            fileSelectedText.textContent = `Selected: ${input.files[0].name}`;
            fileSelectedText.classList.add('has-file');
            // Enable upload button
            uploadBtn.disabled = false;
        };
        reader.readAsDataURL(input.files[0]);
    } else {
        // Reset if no file selected
        fileSelectedText.textContent = 'No file selected';
        fileSelectedText.classList.remove('has-file');
        uploadBtn.disabled = true;
    }
}

function uploadProfilePic() {
    const fileInput = document.getElementById('personalPicInput');
    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            userPersonal.personalPic = e.target.result;
            saveUserPersonal();
            loadUserPersonal(); // Load and display the updated info
            showNotification('Profile picture updated successfully!', 'success');
            
            // Reset the file input and UI
            fileInput.value = '';
            document.getElementById('fileSelectedText').textContent = 'No file selected';
            document.getElementById('fileSelectedText').classList.remove('has-file');
            document.getElementById('uploadPicBtn').disabled = true;
        };
        reader.readAsDataURL(fileInput.files[0]);
    }
}

function savePersonal(e) {
    e.preventDefault();
    
    const formData = {
        name: document.getElementById('personalNameInput').value,
        bio: document.getElementById('personalBioInput').value,
        about: document.getElementById('personalAbout').value,
        email: document.getElementById('personalEmail').value,
        location: document.getElementById('personalLocation').value
    };
    
    // Update personal data (no new image through form submission)
    Object.assign(userPersonal, formData);
    saveUserPersonal();
    loadUserPersonal(); // Make sure this is called
    closePersonalModal();
    showNotification('Personal info updated successfully!', 'success');
}

function saveUserPersonal() {
    localStorage.setItem('userPersonal', JSON.stringify(userPersonal));
    // Also update the global userPersonal object
    userPersonal = JSON.parse(localStorage.getItem('userPersonal')) || userPersonal;
}

function showAboutMe() {
    const modal = document.getElementById('aboutMeModal');
    const content = document.getElementById('aboutMeContent');
    
    const aboutHTML = `
        <div class="about-content">
            <img src="${userPersonal.personalPic || 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 100 100\'%3E%3Ccircle cx=\'50\' cy=\'35\' r=\'20\' fill=\'%2300d4ff\'/%3E%3Ccircle cx=\'50\' cy=\'80\' r=\'30\' fill=\'%2300d4ff\'/%3E%3C/svg%3E'}" alt="Personal Picture" class="about-profile-pic">
            <h2 class="about-name">${userPersonal.name}</h2>
            <p class="about-bio">${userPersonal.bio}</p>
        </div>
        
        ${userPersonal.about ? `
            <div class="about-section">
                <h3><i class="fas fa-user"></i> About Me</h3>
                <p>${userPersonal.about}</p>
            </div>
        ` : ''}
        
        ${userPersonal.email || userPersonal.location ? `
            <div class="about-section">
                <h3><i class="fas fa-info-circle"></i> Contact Information</h3>
                <div class="about-contact">
                    ${userPersonal.email ? `
                        <div class="contact-item">
                            <i class="fas fa-envelope"></i>
                            <span>${userPersonal.email}</span>
                        </div>
                    ` : ''}
                    ${userPersonal.location ? `
                        <div class="contact-item">
                            <i class="fas fa-map-marker-alt"></i>
                            <span>${userPersonal.location}</span>
                        </div>
                    ` : ''}
                </div>
            </div>
        ` : ''}
        
        <div class="about-section">
            <h3><i class="fas fa-graduation-cap"></i> Learning Journey</h3>
            <p>Track your progress across ${items.todo.length + items.current.length + items.planned.length + items.completed.length} items.</p>
            <p>You have ${items.todo.length} tasks to do, currently working on ${items.current.length} items, planning ${items.planned.length} items, and completed ${items.completed.length} items.</p>
        </div>
    `;
    
    content.innerHTML = aboutHTML;
    modal.style.display = 'block';
    
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
}

function closeAboutMeModal() {
    const modal = document.getElementById('aboutMeModal');
    modal.style.display = 'none';
    
    // Restore body scroll when modal is closed
    document.body.style.overflow = 'auto';
}

// Export functions for global access
window.openAddModal = openAddModal;
window.closeModal = closeModal;
window.editItem = editItem;
window.deleteItem = deleteItem;
window.moveItem = moveItem;
window.quickProgressUpdate = quickProgressUpdate;
window.showItemDetails = showItemDetails;
window.closeDetailsModal = closeDetailsModal;
window.openPersonalModal = openPersonalModal;
window.closePersonalModal = closePersonalModal;
window.previewPersonalPic = previewPersonalPic;
window.showAboutMe = showAboutMe;
window.closeAboutMeModal = closeAboutMeModal;

// Test function for debugging
window.testDetailsModal = function() {
    console.log('Testing details modal...');
    const testItem = {
        id: 'test123',
        title: 'Test Item',
        description: 'This is a test item for debugging',
        progress: 75,
        dateAdded: new Date().toISOString(),
        link: 'https://example.com',
        image: ''
    };
    
    // Temporarily add to items for testing
    items.current.push(testItem);
    
    showItemDetails('test123', 'current');
};

// Profile data structure
let userProfile = JSON.parse(localStorage.getItem('userProfile')) || {
    fullName: 'Harpreet Singh',
    username: 'harpreet',
    email: '',
    bio: 'Web Developer & Learner',
    profilePic: null
};

// Profile Modal Functions
function openProfileModal() {
    const modal = document.getElementById('profileModal');
    modal.style.display = 'block';
    
    // Fill form with current profile data
    document.getElementById('fullName').value = userProfile.fullName;
    document.getElementById('username').value = userProfile.username;
    document.getElementById('email').value = userProfile.email;
    document.getElementById('bio').value = userProfile.bio;
    
    // Set profile preview
    const previewImg = document.getElementById('profilePreview');
    if (userProfile.profilePic) {
        previewImg.src = userProfile.profilePic;
    }
    
    // Prevent body scroll
    document.body.style.overflow = 'hidden';
}

function closeProfileModal() {
    const modal = document.getElementById('profileModal');
    modal.style.display = 'none';
    
    // Restore body scroll
    document.body.style.overflow = 'auto';
}

function previewProfileImage(input) {
    if (input.files && input.files[0]) {
        // Check file type
        const file = input.files[0];
        const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        
        if (!validTypes.includes(file.type)) {
            showNotification('Please select a valid image file (JPEG, PNG, GIF, WEBP)', 'error');
            return;
        }
        
        // Check file size (max 5MB)
        if (file.size > 5 * 1024 * 1024) {
            showNotification('Image size must be less than 5MB', 'error');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = function(e) {
            try {
                document.getElementById('profilePreview').src = e.target.result;
                // Also update the main profile icon temporarily
                document.getElementById('profileIcon').src = e.target.result;
                showNotification('Image preview updated!', 'success');
            } catch (error) {
                console.error('Error loading image:', error);
                showNotification('Error loading image. Please try another file.', 'error');
            }
        };
        
        reader.onerror = function() {
            showNotification('Error reading file. Please try again.', 'error');
        };
        
        reader.readAsDataURL(file);
    }
}

function saveProfile(e) {
    e.preventDefault();
    
    try {
        // Get form data
        const formData = {
            fullName: document.getElementById('fullName').value.trim(),
            username: document.getElementById('username').value.trim(),
            email: document.getElementById('email').value.trim(),
            bio: document.getElementById('bio').value.trim()
        };
        
        // Validate required fields
        if (!formData.fullName || !formData.username || !formData.email) {
            showNotification('Please fill in all required fields', 'error');
            return;
        }
        
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(formData.email)) {
            showNotification('Please enter a valid email address', 'error');
            return;
        }
        
        // Handle profile picture
        const fileInput = document.getElementById('profilePicInput');
        
        if (fileInput.files && fileInput.files[0]) {
            const file = fileInput.files[0];
            
            // Validate file
            const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            if (!validTypes.includes(file.type)) {
                showNotification('Please select a valid image file', 'error');
                return;
            }
            
            if (file.size > 5 * 1024 * 1024) {
                showNotification('Image size must be less than 5MB', 'error');
                return;
            }
            
            const reader = new FileReader();
            reader.onload = function(e) {
                try {
                    userProfile.profilePic = e.target.result;
                    Object.assign(userProfile, formData);
                    saveUserProfile();
                    updateProfileDisplay();
                    closeProfileModal();
                    showNotification('Profile updated successfully!', 'success');
                } catch (error) {
                    console.error('Error saving profile:', error);
                    showNotification('Error saving profile. Please try again.', 'error');
                }
            };
            
            reader.onerror = function() {
                showNotification('Error reading image file. Please try again.', 'error');
            };
            
            reader.readAsDataURL(file);
        } else {
            // Update profile data (no new image)
            Object.assign(userProfile, formData);
            saveUserProfile();
            updateProfileDisplay();
            closeProfileModal();
            showNotification('Profile updated successfully!', 'success');
        }
    } catch (error) {
        console.error('Error in saveProfile:', error);
        showNotification('An unexpected error occurred. Please try again.', 'error');
    }
}
function saveUserProfile() {
    try {
        localStorage.setItem('userProfile', JSON.stringify(userProfile));
        console.log('Profile saved successfully:', userProfile);
        return true;
    } catch (error) {
        console.error('Error saving to localStorage:', error);
        showNotification('Error saving profile data. Storage may be full.', 'error');
        return false;
    }
}

function updateProfileDisplay() {
    // Update the profile icon in the sidebar
    const profileIcon = document.getElementById('profileIcon');
    if (userProfile.profilePic) {
        profileIcon.src = userProfile.profilePic;
    }
    
    // Update the profile label to show the user's name
    const profileLabel = document.querySelector('.profile-label');
    profileLabel.textContent = userProfile.fullName;
    
    // Also update the preview in the modal for next time
    const previewImg = document.getElementById('profilePreview');
    if (userProfile.profilePic) {
        previewImg.src = userProfile.profilePic;
    }
}

// Update the existing loadUserPersonal function to also load profile data
function loadUserPersonal() {
    // Load profile data
    const storedProfile = JSON.parse(localStorage.getItem('userProfile'));
    if (storedProfile) {
        userProfile = storedProfile;
        updateProfileDisplay();
    }
    
    // Load personal info for other sections
    const storedPersonal = JSON.parse(localStorage.getItem('userPersonal'));
    if (storedPersonal) {
        userPersonal = storedPersonal;
    }
    
    console.log('Loaded user profile:', userProfile);
    console.log('Loaded user personal info:', userPersonal);
} 