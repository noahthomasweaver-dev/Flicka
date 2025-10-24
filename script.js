// MediaTracker Collaborative App
class MediaTracker {
    constructor() {
        this.currentUser = null;
        this.currentGroup = null;
        this.currentSection = 'personal';
        this.currentContent = 'movies';
        this.currentFilter = 'all';
        this.searchQuery = '';
        this.discoveryPage = 1;
        this.discoveryMovies = [];
        
        // Data storage
        this.personalMovies = JSON.parse(localStorage.getItem('personalMovies')) || [];
        this.personalGames = JSON.parse(localStorage.getItem('personalGames')) || [];
        this.groupMovies = JSON.parse(localStorage.getItem('groupMovies')) || [];
        this.groupGames = JSON.parse(localStorage.getItem('groupGames')) || [];
        this.groups = JSON.parse(localStorage.getItem('groups')) || [];
        
        // Load current group from localStorage
        const savedGroup = localStorage.getItem('currentGroup');
        if (savedGroup) {
            this.currentGroup = JSON.parse(savedGroup);
        }
        
        this.init();
    }

    init() {
        this.checkAuth();
        this.bindEvents();
        this.updateUI();
    }

    checkAuth() {
        const savedUser = localStorage.getItem('currentUser');
        if (savedUser) {
            this.currentUser = JSON.parse(savedUser);
            
            // Also check if we have a saved group
            const savedGroup = localStorage.getItem('currentGroup');
            if (savedGroup) {
                this.currentGroup = JSON.parse(savedGroup);
            }
            
            this.showMainContent();
        } else {
            this.showLogin();
        }
    }

    showLogin() {
        document.getElementById('loginSection').style.display = 'flex';
        document.getElementById('mainContent').style.display = 'none';
        document.getElementById('userInfo').style.display = 'none';
    }

    showMainContent() {
        document.getElementById('loginSection').style.display = 'none';
        document.getElementById('mainContent').style.display = 'block';
        document.getElementById('userInfo').style.display = 'block';
        document.getElementById('sidebar').style.display = 'flex';
        document.getElementById('sidebarToggle').style.display = 'block';
        this.updateUserInfo();
        this.renderSidebar();
        this.renderCurrentSection();
    }

    bindEvents() {
        // Login
        document.getElementById('loginForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.login();
        });

        // Navigation
        document.querySelectorAll('[data-section]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.switchSection(e.target.dataset.section);
            });
        });

        document.querySelectorAll('[data-content]').forEach(btn => {
            btn.addEventListener('click', (e) => {
                console.log('Content button clicked:', e.target.dataset.content);
                this.switchContent(e.target.dataset.content);
            });
        });

        // Add buttons
        document.getElementById('addMovieBtn').addEventListener('click', () => {
            this.openAddModal('movie', 'personal');
        });

        document.getElementById('discoverBtn').addEventListener('click', () => {
            this.openDiscoveryModal();
        });

        document.getElementById('discoverGroupBtn').addEventListener('click', () => {
            this.openDiscoveryModal();
        });


        document.getElementById('addGroupMovieBtn').addEventListener('click', () => {
            this.openAddModal('movie', 'group');
        });


        // Group management
        document.getElementById('createGroupBtn').addEventListener('click', () => {
            this.openCreateGroupModal();
        });

        document.getElementById('joinGroupBtn').addEventListener('click', () => {
            this.openJoinGroupModal();
        });


        document.getElementById('logoutBtn').addEventListener('click', () => {
            this.logout();
        });

        // Sidebar events
        document.getElementById('sidebarToggle').addEventListener('click', () => {
            this.toggleSidebar();
        });

        document.getElementById('closeSidebarBtn').addEventListener('click', () => {
            this.collapseSidebar();
        });

        document.getElementById('createGroupSidebarBtn').addEventListener('click', () => {
            this.openCreateGroupModal();
        });

        document.getElementById('createFirstGroupBtn').addEventListener('click', () => {
            this.openCreateGroupModal();
        });

        // Group management events
        document.getElementById('manageGroupBtn').addEventListener('click', () => {
            this.openGroupManagementModal();
        });

        document.getElementById('closeGroupManagementModal').addEventListener('click', () => {
            this.closeGroupManagementModal();
        });

        document.getElementById('cancelGroupManagement').addEventListener('click', () => {
            this.closeGroupManagementModal();
        });

        document.getElementById('groupManagementForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.updateGroup();
        });

        // Discovery modal events
        document.getElementById('closeDiscoveryModal').addEventListener('click', () => {
            this.closeDiscoveryModal();
        });

        document.querySelectorAll('.discovery-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.switchDiscoveryCategory(e.target.dataset.category);
            });
        });

        document.getElementById('viewMoreBtn').addEventListener('click', () => {
            this.loadMoreMovies();
        });

        // Modal events
        this.bindModalEvents();

        // Filter tabs
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        // Filter expand button
        document.getElementById('expandFiltersBtn').addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleAdditionalFilters();
        });

        // Search
        document.getElementById('searchInput').addEventListener('input', (e) => {
            this.setSearchQuery(e.target.value);
        });

        // Smart search
        document.getElementById('itemTitle').addEventListener('input', (e) => {
            this.handleMovieSearch(e.target.value);
        });

        // Status change handler
        document.getElementById('itemStatus').addEventListener('change', (e) => {
            const ratingGroup = document.getElementById('ratingGroup');
            const releaseDateGroup = document.getElementById('releaseDateGroup');
            const type = document.getElementById('itemType').value;
            
            if (e.target.value === 'watched' || e.target.value === 'completed') {
                ratingGroup.style.display = 'block';
            } else {
                ratingGroup.style.display = 'none';
            }
            
            // Show release date for upcoming games
            if (type === 'game' && e.target.value === 'upcoming') {
                releaseDateGroup.style.display = 'block';
            } else {
                releaseDateGroup.style.display = 'none';
            }
        });

        // Close search dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.search-container')) {
                this.closeSearchDropdown();
            }
        });
    }

    bindModalEvents() {
        // Add item modal
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelBtn').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('addForm').addEventListener('submit', (e) => {
            console.log('Form submit event triggered');
            e.preventDefault();
            
            // Check if form is valid
            const form = document.getElementById('addForm');
            if (!form.checkValidity()) {
                console.log('Form validation failed');
                form.reportValidity();
                return;
            }
            
            console.log('Form is valid, calling addItem');
            try {
                this.addItem();
                console.log('addItem completed successfully');
            } catch (error) {
                console.error('Error in addItem:', error);
            }
        });

        // Details modal
        document.getElementById('closeDetailsModal').addEventListener('click', () => {
            this.closeDetailsModal();
        });

        // Create group modal
        document.getElementById('closeCreateGroupModal').addEventListener('click', () => {
            this.closeCreateGroupModal();
        });

        document.getElementById('cancelCreateGroup').addEventListener('click', () => {
            this.closeCreateGroupModal();
        });

        document.getElementById('createGroupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.createGroup();
        });

        // Join group modal
        document.getElementById('closeJoinGroupModal').addEventListener('click', () => {
            this.closeJoinGroupModal();
        });

        document.getElementById('cancelJoinGroup').addEventListener('click', () => {
            this.closeJoinGroupModal();
        });

        document.getElementById('joinGroupForm').addEventListener('submit', (e) => {
            e.preventDefault();
            this.joinGroup();
        });

        // Group created modal
        document.getElementById('closeGroupCreatedModal').addEventListener('click', () => {
            this.closeGroupCreatedModal();
        });

        document.getElementById('copyInviteCode').addEventListener('click', () => {
            this.copyInviteCode();
        });

        // Group info modal
        document.getElementById('closeGroupInfoModal').addEventListener('click', () => {
            this.closeGroupInfoModal();
        });

        document.getElementById('copyGroupInfoInviteCode').addEventListener('click', () => {
            this.copyGroupInfoInviteCode();
        });

        document.getElementById('leaveGroupBtn').addEventListener('click', () => {
            this.leaveGroup();
        });

        // Close modals on outside click
        document.querySelectorAll('.modal').forEach(modal => {
            modal.addEventListener('click', (e) => {
                if (e.target === modal) {
                    modal.classList.remove('active');
                }
            });
        });
    }

    login() {
        const username = document.getElementById('username').value.trim();
        if (!username) return;

        this.currentUser = {
            id: Date.now().toString(),
            username: username,
            joinedAt: new Date().toISOString()
        };

        localStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        this.showMainContent();
    }

    logout() {
        this.currentUser = null;
        this.currentGroup = null;
        localStorage.removeItem('currentUser');
        this.showLogin();
    }

    updateUserInfo() {
        if (this.currentUser) {
            document.getElementById('userName').textContent = `Welcome, ${this.currentUser.username}!`;
        }
    }

    switchSection(section) {
        this.currentSection = section;
        
        // Update navigation
        document.querySelectorAll('[data-section]').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.section === section) {
                btn.classList.add('active');
            }
        });

        // Update UI based on current group status
        this.updateUI();

        this.renderCurrentSection();
    }

    switchContent(content) {
        console.log('Switching content to:', content);
        this.currentContent = content;
        
        // Update navigation
        document.querySelectorAll('[data-content]').forEach(btn => {
            btn.classList.remove('active');
            if (btn.dataset.content === content) {
                btn.classList.add('active');
            }
        });

        this.renderCurrentSection();
    }

    renderCurrentSection() {
        const sectionId = `${this.currentSection}-${this.currentContent}`;
        
        // Hide all sections
        document.querySelectorAll('.section').forEach(section => {
            section.classList.remove('active');
        });

        // Show current section
        const currentSection = document.getElementById(sectionId);
        if (currentSection) {
            currentSection.classList.add('active');
            console.log('Successfully activated section:', sectionId);
        } else {
            console.error('Section not found:', sectionId);
            // Fallback: try to find any section with the current content
            const fallbackSection = document.querySelector(`[id*="${this.currentContent}"]`);
            if (fallbackSection) {
                fallbackSection.classList.add('active');
                console.log('Using fallback section:', fallbackSection.id);
            }
        }

        // Update group movies title if in group section
        if (this.currentSection === 'group' && this.currentGroup) {
            const groupTitle = document.getElementById('groupMoviesTitle');
            if (groupTitle) {
                groupTitle.textContent = `${this.currentGroup.name} Movies`;
            }
        } else if (this.currentSection === 'group') {
            const groupTitle = document.getElementById('groupMoviesTitle');
            if (groupTitle) {
                groupTitle.textContent = 'Group Movies';
            }
        }

        // Debug: Log current state
        console.log('Rendering section:', this.currentSection, 'Content:', this.currentContent, 'Group:', this.currentGroup);

        // Render movies
        this.renderMovies();
    }

    renderMovies() {
        const gridId = `${this.currentSection}MoviesGrid`;
        const grid = document.getElementById(gridId);
        if (!grid) {
            console.error('Movies grid not found:', gridId);
            return;
        }

        const movies = this.currentSection === 'personal' ? this.personalMovies : this.groupMovies;
        const filteredMovies = this.getFilteredItems(movies);

        if (filteredMovies.length === 0) {
            grid.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-film"></i>
                    <h3>No movies found</h3>
                    <p>Add your first movie to get started!</p>
                </div>
            `;
            return;
        }

        // Show loading state
        grid.innerHTML = `
            <div class="loading">
                <div class="spinner"></div>
                Loading movies...
            </div>
        `;

        // Create cards with async poster loading
        if (this.currentSection === 'group') {
            this.createGroupMovieCards(filteredMovies).then(cards => {
                grid.innerHTML = cards.join('');
            });
        } else {
            this.createMovieCards(filteredMovies).then(cards => {
                grid.innerHTML = cards.join('');
            });
        }
    }


    async createMovieCards(movies) {
        const cardPromises = movies.map(movie => this.createMovieCard(movie));
        return await Promise.all(cardPromises);
    }

    async createGroupMovieCards(movies) {
        const cardPromises = movies.map(movie => this.createGroupMovieCard(movie));
        return await Promise.all(cardPromises);
    }

    async createMovieCard(movie) {
        const posterUrl = await this.getMoviePosterUrl(movie.title, movie.year);
        const rottenTomatoesRating = await this.getRottenTomatoesRating(movie.title, movie.year);
        
        return `
            <div class="item-card" onclick="app.showDetails('movie', '${movie.id}')">
                <div class="item-poster">
                    ${posterUrl ? `<img src="${posterUrl}" alt="${movie.title}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="placeholder" style="display: none;">
                        <i class="fas fa-film"></i>
                        <span>${movie.title}</span>
                    </div>` : `
                    <div class="placeholder">
                        <i class="fas fa-film"></i>
                        <span>${movie.title}</span>
                    </div>`}
                </div>
                <div class="item-info">
                    <h3 class="item-title">${movie.title}</h3>
                    <div class="item-meta">
                        <span class="item-year">${movie.year || 'N/A'}</span>
                        <span class="item-genre">${movie.genre || 'Unknown'}</span>
                    </div>
                    ${rottenTomatoesRating ? `
                        <div class="item-rating">
                            <span class="rating-stars">🍅</span>
                            <span class="rating-text">Rotten Tomatoes: ${rottenTomatoesRating}%</span>
                        </div>
                    ` : ''}
                    ${movie.rating ? `
                        <div class="item-rating">
                            <span class="rating-stars">${'★'.repeat(Math.floor(movie.rating / 2))}${'☆'.repeat(5 - Math.floor(movie.rating / 2))}</span>
                            <span class="rating-text">Your Rating: ${movie.rating}/10</span>
                        </div>
                    ` : ''}
                    <div class="item-status status-${movie.status}">${this.getStatusText(movie.status)}</div>
                    ${movie.notes ? `<div class="item-notes">${movie.notes}</div>` : ''}
                    ${movie.addedBy ? `
                        <div class="item-user">
                            <div class="user-avatar">${movie.addedBy.username.charAt(0).toUpperCase()}</div>
                            <span>Added by ${movie.addedBy.username}</span>
                        </div>
                    ` : ''}
                    ${movie.rating && movie.ratedBy ? `
                        <div class="user-rating">
                            <span class="rating-by">Rated by ${movie.ratedBy.username}</span>
                        </div>
                    ` : ''}
                    <div class="item-actions">
                        <button class="btn btn-primary" onclick="event.stopPropagation(); app.editItem('movie', '${movie.id}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-danger" onclick="event.stopPropagation(); app.deleteItem('movie', '${movie.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }


    getFilteredItems(items) {
        let filtered = items;

        // Apply search filter
        if (this.searchQuery) {
            filtered = filtered.filter(item => 
                item.title.toLowerCase().includes(this.searchQuery) ||
                item.genre.toLowerCase().includes(this.searchQuery) ||
                (item.notes && item.notes.toLowerCase().includes(this.searchQuery))
            );
        }

        // Apply status filter for personal sections
        if (this.currentSection === 'personal' && this.currentFilter !== 'all') {
            filtered = filtered.filter(item => item.status === this.currentFilter);
        }

        // Apply genre filter for group sections
        if (this.currentSection === 'group' && this.currentFilter !== 'all') {
            if (this.currentFilter === 'favorites') {
                // Filter by favorites
                filtered = filtered.filter(item => {
                    return item.favorites && item.favorites.includes(this.currentUser.id);
                });
            } else {
                // Filter by genre
                filtered = filtered.filter(item => {
                    if (!item.genre) return false;
                    const genres = item.genre.toLowerCase().split(',').map(g => g.trim());
                    return genres.includes(this.currentFilter.toLowerCase());
                });
            }
        }

        return filtered;
    }

    setFilter(filter) {
        this.currentFilter = filter;
        
        // Update filter tabs
        document.querySelectorAll('.filter-tab').forEach(tab => {
            tab.classList.remove('active');
            if (tab.dataset.filter === filter) {
                tab.classList.add('active');
            }
        });

        // Close additional filters if they're open
        this.closeAdditionalFilters();

        // Re-render current section
        this.renderCurrentSection();
    }

    toggleAdditionalFilters() {
        const filters = document.getElementById('additionalFilters');
        const btn = document.getElementById('expandFiltersBtn');
        const icon = document.getElementById('expandIcon');
        
        if (filters.classList.contains('show')) {
            this.closeAdditionalFilters();
        } else {
            filters.classList.add('show');
            btn.classList.add('active');
            icon.style.transform = 'rotate(180deg)';
        }
    }

    closeAdditionalFilters() {
        const filters = document.getElementById('additionalFilters');
        const btn = document.getElementById('expandFiltersBtn');
        const icon = document.getElementById('expandIcon');
        
        filters.classList.remove('show');
        btn.classList.remove('active');
        icon.style.transform = 'rotate(0deg)';
    }

    setSearchQuery(query) {
        this.searchQuery = query.toLowerCase();
        this.renderCurrentSection();
    }

    openAddModal(type, scope) {
        const modal = document.getElementById('addModal');
        const title = document.getElementById('modalTitle');
        const statusSelect = document.getElementById('itemStatus');
        
        // Clear form
        document.getElementById('addForm').reset();
        document.getElementById('ratingGroup').style.display = 'none';
        this.closeSearchDropdown();
        
        // Store scope for later use
        document.getElementById('addForm').dataset.scope = scope;
        
        title.textContent = `Add Movie to ${scope === 'personal' ? 'My Lists' : 'Group'}`;
        statusSelect.innerHTML = `
            <option value="need-to-watch">Need to Watch</option>
            <option value="watched">Watched</option>
        `;
        
        modal.classList.add('active');
        document.getElementById('itemTitle').focus();
    }

    closeModal() {
        console.log('Closing modal');
        document.getElementById('addModal').classList.remove('active');
        
        // Clear form
        document.getElementById('addForm').reset();
        this.closeSearchDropdown();
    }

    closeDetailsModal() {
        document.getElementById('detailsModal').classList.remove('active');
    }

    addItem() {
        console.log('addItem called');
        const formData = new FormData(document.getElementById('addForm'));
        const scope = document.getElementById('addForm').dataset.scope;
        const type = 'movie';
        
        // Check each element individually to find the null one
        const titleEl = document.getElementById('itemTitle');
        const yearEl = document.getElementById('itemYear');
        const genreEl = document.getElementById('itemGenre');
        const statusEl = document.getElementById('itemStatus');
        const ratingEl = document.getElementById('itemRating');
        const notesEl = document.getElementById('itemNotes');
        
        console.log('Form elements found:', {
            title: !!titleEl,
            year: !!yearEl,
            genre: !!genreEl,
            status: !!statusEl,
            rating: !!ratingEl,
            notes: !!notesEl
        });
        
        if (!titleEl) {
            console.error('itemTitle element not found');
            return;
        }
        if (!yearEl) {
            console.error('itemYear element not found');
            return;
        }
        if (!genreEl) {
            console.error('itemGenre element not found');
            return;
        }
        if (!statusEl) {
            console.error('itemStatus element not found');
            return;
        }
        if (!ratingEl) {
            console.error('itemRating element not found');
            return;
        }
        if (!notesEl) {
            console.error('itemNotes element not found');
            return;
        }
        
        console.log('Form data:', {
            scope: scope,
            type: type,
            title: titleEl.value,
            year: yearEl.value,
            genre: genreEl.value,
            status: statusEl.value,
            rating: ratingEl.value,
            notes: notesEl.value
        });
        
        // Check if required fields are filled
        if (!titleEl.value.trim()) {
            console.error('Title is required but empty');
            alert('Please enter a title');
            return;
        }
        
        const item = {
            id: Date.now().toString(),
            title: titleEl.value,
            year: yearEl.value,
            genre: genreEl.value,
            status: statusEl.value,
            rating: ratingEl.value,
            notes: notesEl.value,
            dateAdded: new Date().toISOString(),
            addedBy: this.currentUser
        };


        if (item.rating) {
            item.ratedBy = this.currentUser;
        }

        console.log('Adding item to:', scope, 'Content:', this.currentContent);
        
        if (scope === 'personal') {
            this.personalMovies.push(item);
            localStorage.setItem('personalMovies', JSON.stringify(this.personalMovies));
            console.log('Added to personal movies');
        } else {
            this.groupMovies.push(item);
            localStorage.setItem('groupMovies', JSON.stringify(this.groupMovies));
            console.log('Added to group movies');
        }

        console.log('Closing modal and rendering...');
        this.closeModal();
        this.renderCurrentSection();
    }

    // Group Management Methods
    openCreateGroupModal() {
        document.getElementById('createGroupModal').classList.add('active');
        document.getElementById('groupName').focus();
    }

    closeCreateGroupModal() {
        document.getElementById('createGroupModal').classList.remove('active');
    }

    createGroup() {
        const groupName = document.getElementById('groupName').value.trim();
        const groupDescription = document.getElementById('groupDescription').value.trim();
        
        if (!groupName) return;

        const group = {
            id: Date.now().toString(),
            name: groupName,
            description: groupDescription,
            inviteCode: this.generateInviteCode(),
            createdBy: this.currentUser,
            members: [this.currentUser],
            createdAt: new Date().toISOString()
        };

        this.groups.push(group);
        this.currentGroup = group;
        localStorage.setItem('groups', JSON.stringify(this.groups));
        localStorage.setItem('currentGroup', JSON.stringify(this.currentGroup));

        this.closeCreateGroupModal();
        this.showGroupCreatedModal(group);
        this.updateUI();
        
        // Force refresh the current section to show group data
        this.renderCurrentSection();
    }

    openJoinGroupModal() {
        document.getElementById('joinGroupModal').classList.add('active');
        document.getElementById('inviteCode').focus();
    }

    closeJoinGroupModal() {
        document.getElementById('joinGroupModal').classList.remove('active');
    }

    joinGroup() {
        const inviteCode = document.getElementById('inviteCode').value.trim();
        
        if (!inviteCode) return;

        const group = this.groups.find(g => g.inviteCode === inviteCode);
        
        if (!group) {
            alert('Invalid invite code. Please check and try again.');
            return;
        }

        if (group.members.find(m => m.id === this.currentUser.id)) {
            alert('You are already a member of this group.');
            this.closeJoinGroupModal();
            return;
        }

        group.members.push(this.currentUser);
        this.currentGroup = group;
        localStorage.setItem('groups', JSON.stringify(this.groups));
        localStorage.setItem('currentGroup', JSON.stringify(this.currentGroup));

        this.closeJoinGroupModal();
        this.updateUI();
        this.renderCurrentSection();
        alert(`Welcome to ${group.name}!`);
    }

    showGroupCreatedModal(group) {
        document.getElementById('createdGroupName').textContent = group.name;
        document.getElementById('displayInviteCode').value = group.inviteCode;
        document.getElementById('groupCreatedModal').classList.add('active');
    }

    closeGroupCreatedModal() {
        document.getElementById('groupCreatedModal').classList.remove('active');
    }

    copyInviteCode() {
        const inviteCode = document.getElementById('displayInviteCode');
        inviteCode.select();
        document.execCommand('copy');
        
        const button = document.getElementById('copyInviteCode');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-check"></i> Copied!';
        button.style.background = '#28a745';
        
        setTimeout(() => {
            button.innerHTML = originalText;
            button.style.background = '';
        }, 2000);
    }

    generateInviteCode() {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let result = '';
        for (let i = 0; i < 8; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        return result;
    }

    updateUI() {
        // Update group navigation
        const groupNavBtn = document.getElementById('groupNavBtn');
        
        if (this.currentGroup) {
            groupNavBtn.style.display = 'block';
            
            // Update group nav button active state
            if (this.currentSection === 'group') {
                groupNavBtn.classList.add('active');
            } else {
                groupNavBtn.classList.remove('active');
            }
        } else {
            groupNavBtn.style.display = 'none';
            if (this.currentSection === 'group') {
                this.switchSection('personal');
            }
        }

        // Update sidebar
        this.renderSidebar();
    }

    // Smart Search Methods (same as before)
    async handleMovieSearch(query) {
        const dropdown = document.getElementById('searchDropdown');
        
        if (query.length < 2) {
            this.closeSearchDropdown();
            return;
        }

        if (this.currentContent !== 'movies') {
            this.closeSearchDropdown();
            return;
        }

        dropdown.innerHTML = `
            <div class="search-loading">
                <div class="spinner"></div>
                Searching movies...
            </div>
        `;
        dropdown.classList.add('active');

        try {
            const results = await this.searchMovies(query);
            this.displaySearchResults(results);
        } catch (error) {
            console.log('Search error:', error);
            dropdown.innerHTML = `
                <div class="search-no-results">
                    Error searching movies. Please try again.
                </div>
            `;
        }
    }

    async searchMovies(query) {
        const apiKey = API_CONFIG.OMDB_API_KEY;
        if (!apiKey || apiKey === 'your_omdb_api_key_here') {
            return [];
        }

        try {
            const response = await fetch(`https://www.omdbapi.com/?s=${encodeURIComponent(query)}&type=movie&apikey=${apiKey}`);
            const data = await response.json();
            
            if (data.Response === 'True' && data.Search) {
                return data.Search.slice(0, 5);
            }
            return [];
        } catch (error) {
            console.log('API error:', error);
            return [];
        }
    }

    displaySearchResults(results) {
        const dropdown = document.getElementById('searchDropdown');
        
        if (results.length === 0) {
            dropdown.innerHTML = `
                <div class="search-no-results">
                    No movies found. Try a different search term.
                </div>
            `;
            return;
        }

        dropdown.innerHTML = results.map(movie => `
            <div class="search-result" onclick="app.selectMovie('${movie.imdbID}')">
                <div class="search-result-poster">
                    ${movie.Poster && movie.Poster !== 'N/A' ? 
                        `<img src="${movie.Poster}" alt="${movie.Title}" onerror="this.parentElement.innerHTML='<i class=\\"fas fa-film\\"></i>'">` : 
                        '<i class="fas fa-film"></i>'
                    }
                </div>
                <div class="search-result-info">
                    <div class="search-result-title">${movie.Title}</div>
                    <div class="search-result-meta">
                        <span class="search-result-year">${movie.Year}</span>
                        <span class="search-result-rating">${movie.Type}</span>
                    </div>
                </div>
            </div>
        `).join('');
    }

    async selectMovie(imdbID) {
        const apiKey = API_CONFIG.OMDB_API_KEY;
        if (!apiKey || apiKey === 'your_omdb_api_key_here') {
            this.closeSearchDropdown();
            return;
        }

        try {
            const response = await fetch(`https://www.omdbapi.com/?i=${imdbID}&apikey=${apiKey}`);
            const movie = await response.json();
            
            if (movie.Response === 'True') {
                this.populateMovieForm(movie);
            }
        } catch (error) {
            console.log('Error fetching movie details:', error);
        }
        
        this.closeSearchDropdown();
    }

    populateMovieForm(movie) {
        document.getElementById('itemTitle').value = movie.Title || '';
        document.getElementById('itemYear').value = movie.Year || '';
        document.getElementById('itemGenre').value = movie.Genre || '';
        
        const currentYear = new Date().getFullYear();
        const movieYear = parseInt(movie.Year);
        if (movieYear >= currentYear - 1) {
            document.getElementById('itemStatus').value = 'need-to-watch';
        }
    }

    closeSearchDropdown() {
        const dropdown = document.getElementById('searchDropdown');
        dropdown.classList.remove('active');
        dropdown.innerHTML = '';
    }

    // API Methods (same as before)
    async getMoviePosterUrl(title, year) {
        try {
            const apiKey = API_CONFIG.OMDB_API_KEY;
            if (!apiKey || apiKey === 'your_omdb_api_key_here') {
                return null;
            }
            
            const response = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(title)}&y=${year}&apikey=${apiKey}&plot=short`);
            const data = await response.json();
            
            if (data.Response === 'True' && data.Poster && data.Poster !== 'N/A') {
                return data.Poster;
            }
        } catch (error) {
            console.log('Error fetching movie poster:', error);
        }
        return null;
    }

    async getRottenTomatoesRating(title, year) {
        try {
            const apiKey = API_CONFIG.OMDB_API_KEY;
            if (!apiKey || apiKey === 'your_omdb_api_key_here') {
                return null;
            }
            
            const response = await fetch(`https://www.omdbapi.com/?t=${encodeURIComponent(title)}&y=${year}&apikey=${apiKey}&plot=short`);
            const data = await response.json();
            
            if (data.Response === 'True' && data.Ratings) {
                const rtRating = data.Ratings.find(rating => rating.Source === 'Rotten Tomatoes');
                if (rtRating) {
                    return rtRating.Value.replace('%', '');
                }
            }
        } catch (error) {
            console.log('Error fetching Rotten Tomatoes rating:', error);
        }
        return null;
    }

    getStatusText(status) {
        const statusMap = {
            'need-to-watch': 'Need to Watch',
            'watched': 'Watched',
            'want-to-play': 'Want to Play',
            'playing': 'Currently Playing',
            'completed': 'Completed'
        };
        return statusMap[status] || status;
    }

    showDetails(type, id) {
        const items = this.currentSection === 'personal' 
            ? (type === 'movie' ? this.personalMovies : this.personalGames)
            : (type === 'movie' ? this.groupMovies : this.groupGames);
        const item = items.find(i => i.id === id);
        
        if (!item) return;

        const modal = document.getElementById('detailsModal');
        const title = document.getElementById('detailsTitle');
        const content = document.getElementById('detailsContent');

        title.textContent = item.title;
        
        content.innerHTML = `
            <div class="details-content">
                <div class="details-poster">
                    <div class="placeholder">
                        <i class="fas fa-${type === 'movie' ? 'film' : 'gamepad'}"></i>
                        <span>${item.title}</span>
                    </div>
                </div>
                <div class="details-info">
                    <h4>${item.title}</h4>
                    <div class="details-meta">
                        <div class="meta-item">
                            <div class="meta-label">Year</div>
                            <div class="meta-value">${item.year || 'N/A'}</div>
                        </div>
                        <div class="meta-item">
                            <div class="meta-label">Genre</div>
                            <div class="meta-value">${item.genre || 'Unknown'}</div>
                        </div>
                        <div class="meta-item">
                            <div class="meta-label">Status</div>
                            <div class="meta-value">${this.getStatusText(item.status)}</div>
                        </div>
                        ${item.rating ? `
                        <div class="meta-item">
                            <div class="meta-label">Your Rating</div>
                            <div class="meta-value">${item.rating}/10</div>
                        </div>
                        ` : ''}
                    </div>
                    ${item.notes ? `
                        <div class="meta-item" style="grid-column: 1 / -1; text-align: left;">
                            <div class="meta-label">Notes</div>
                            <div class="meta-value" style="font-weight: normal;">${item.notes}</div>
                        </div>
                    ` : ''}
                    ${item.addedBy ? `
                        <div class="meta-item" style="grid-column: 1 / -1; text-align: left;">
                            <div class="meta-label">Added by</div>
                            <div class="meta-value" style="font-weight: normal;">
                                <div class="user-avatar" style="display: inline-block; margin-right: 0.5rem;">${item.addedBy.username.charAt(0).toUpperCase()}</div>
                                ${item.addedBy.username}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;

        modal.classList.add('active');
    }

    editItem(type, id) {
        const items = this.currentSection === 'personal' 
            ? (type === 'movie' ? this.personalMovies : this.personalGames)
            : (type === 'movie' ? this.groupMovies : this.groupGames);
        const item = items.find(i => i.id === id);
        
        if (!item) return;

        // Pre-fill the form
        document.getElementById('itemTitle').value = item.title;
        document.getElementById('itemYear').value = item.year || '';
        document.getElementById('itemGenre').value = item.genre || '';
        document.getElementById('itemStatus').value = item.status;
        document.getElementById('itemRating').value = item.rating || '';
        document.getElementById('itemNotes').value = item.notes || '';

        // Show rating field if applicable
        if (item.status === 'watched' || item.status === 'completed') {
            document.getElementById('ratingGroup').style.display = 'block';
        }

        // Open modal
        this.openAddModal(type, this.currentSection);
        
        // Store the item ID for updating
        document.getElementById('addForm').dataset.editId = id;
    }

    deleteItem(type, id) {
        if (!confirm('Are you sure you want to delete this item?')) return;

        if (this.currentSection === 'personal') {
            if (type === 'movie') {
                this.personalMovies = this.personalMovies.filter(m => m.id !== id);
                localStorage.setItem('personalMovies', JSON.stringify(this.personalMovies));
            } else {
                this.personalGames = this.personalGames.filter(g => g.id !== id);
                localStorage.setItem('personalGames', JSON.stringify(this.personalGames));
            }
        } else {
            if (type === 'movie') {
                this.groupMovies = this.groupMovies.filter(m => m.id !== id);
                localStorage.setItem('groupMovies', JSON.stringify(this.groupMovies));
            } else {
                this.groupGames = this.groupGames.filter(g => g.id !== id);
                localStorage.setItem('groupGames', JSON.stringify(this.groupGames));
            }
        }

        this.renderCurrentSection();
    }

    // Group Info Modal Methods
    openGroupInfoModal(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;

        document.getElementById('groupInfoName').textContent = group.name;
        document.getElementById('groupInfoDescription').textContent = group.description || 'No description provided';
        document.getElementById('groupInfoInviteCode').value = group.inviteCode;
        document.getElementById('groupCreatorName').textContent = group.createdBy.username;
        
        // Show manage button only for creators
        const manageBtn = document.getElementById('manageGroupBtn');
        const isCreator = group.createdBy.id === this.currentUser.id;
        manageBtn.style.display = isCreator ? 'block' : 'none';
        
        // Store the group ID for management
        document.getElementById('groupInfoModal').dataset.groupId = groupId;
        
        // Populate members list
        this.populateMembersList(group);
        
        document.getElementById('groupInfoModal').classList.add('active');
    }

    closeGroupInfoModal() {
        document.getElementById('groupInfoModal').classList.remove('active');
    }

    populateMembersList(group) {
        const membersList = document.getElementById('groupMembersList');
        const currentUser = this.currentUser;
        
        membersList.innerHTML = group.members.map(member => {
            const isCurrentUser = member.id === currentUser.id;
            const isCreator = member.id === group.createdBy.id;
            
            return `
                <div class="member-item ${isCurrentUser ? 'current-user' : ''}">
                    <div class="member-avatar">${member.username.charAt(0).toUpperCase()}</div>
                    <div class="member-info">
                        <div class="member-name">
                            ${member.username}
                            ${isCurrentUser ? ' (You)' : ''}
                        </div>
                        <div class="member-role">
                            ${isCreator ? 'Group Creator' : 'Member'}
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    copyGroupInfoInviteCode() {
        const inviteCode = document.getElementById('groupInfoInviteCode');
        inviteCode.select();
        document.execCommand('copy');
        
        const button = document.getElementById('copyGroupInfoInviteCode');
        const originalText = button.innerHTML;
        button.innerHTML = '<i class="fas fa-check"></i> Copied!';
        button.style.background = '#28a745';
        
        setTimeout(() => {
            button.innerHTML = originalText;
            button.style.background = '';
        }, 2000);
    }

    leaveGroup() {
        if (!confirm('Are you sure you want to leave this group? You will lose access to all group lists.')) {
            return;
        }

        // Remove user from group
        this.currentGroup.members = this.currentGroup.members.filter(member => member.id !== this.currentUser.id);
        
        // Update groups in localStorage
        const groupIndex = this.groups.findIndex(g => g.id === this.currentGroup.id);
        if (groupIndex !== -1) {
            this.groups[groupIndex] = this.currentGroup;
            localStorage.setItem('groups', JSON.stringify(this.groups));
        }

        // Clear current group
        this.currentGroup = null;
        localStorage.removeItem('currentGroup');
        
        // Clear group data
        this.groupMovies = [];
        this.groupGames = [];
        localStorage.setItem('groupMovies', JSON.stringify(this.groupMovies));
        localStorage.setItem('groupGames', JSON.stringify(this.groupGames));

        this.closeGroupInfoModal();
        this.updateUI();
        this.renderCurrentSection();
        
        alert('You have left the group.');
    }

    // Sidebar Methods
    renderSidebar() {
        const groupsList = document.getElementById('groupsList');
        const noGroupsMessage = document.getElementById('noGroupsMessage');
        
        // Get all groups the user is a member of
        const userGroups = this.groups.filter(group => 
            group.members.some(member => member.id === this.currentUser.id)
        );

        if (userGroups.length === 0) {
            groupsList.style.display = 'none';
            noGroupsMessage.style.display = 'block';
            return;
        }

        groupsList.style.display = 'block';
        noGroupsMessage.style.display = 'none';

        groupsList.innerHTML = userGroups.map(group => {
            const isCurrentGroup = this.currentGroup && this.currentGroup.id === group.id;
            const isCreator = group.createdBy.id === this.currentUser.id;
            const memberCount = group.members.length;
            
            return `
                <div class="group-card ${isCurrentGroup ? 'active' : ''}">
                    <div class="group-card-content" onclick="app.switchToGroup('${group.id}')">
                        <div class="group-card-header">
                            <h4 class="group-name">${group.name}</h4>
                            <span class="group-role">${isCreator ? 'Creator' : 'Member'}</span>
                        </div>
                        ${group.description ? `<p class="group-description">${group.description}</p>` : ''}
                        <div class="group-meta">
                            <div class="group-members">
                                <i class="fas fa-users"></i>
                                <span>${memberCount} member${memberCount !== 1 ? 's' : ''}</span>
                            </div>
                            <div class="group-creator-info">
                                <small>Created by ${group.createdBy.username}</small>
                            </div>
                        </div>
                    </div>
                    <div class="group-card-actions">
                        <button class="group-info-btn" onclick="event.stopPropagation(); app.openGroupInfoModal('${group.id}')" title="Group Info">
                            <i class="fas fa-info-circle"></i>
                        </button>
                        ${isCreator ? `
                            <button class="group-manage-btn" onclick="event.stopPropagation(); app.openGroupManagementModal('${group.id}')" title="Manage Group">
                                <i class="fas fa-cog"></i>
                            </button>
                        ` : ''}
                        <button class="group-leave-btn" onclick="event.stopPropagation(); app.leaveGroupFromSidebar('${group.id}')" title="Leave Group">
                            <i class="fas fa-sign-out-alt"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    }

    switchToGroup(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;

        this.currentGroup = group;
        localStorage.setItem('currentGroup', JSON.stringify(this.currentGroup));
        
        // Switch to group section
        this.switchSection('group');
        this.updateUI();
    }

    leaveGroupFromSidebar(groupId) {
        if (!confirm('Are you sure you want to leave this group?')) return;

        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;

        // Remove user from group
        group.members = group.members.filter(member => member.id !== this.currentUser.id);
        
        // Update groups in localStorage
        localStorage.setItem('groups', JSON.stringify(this.groups));

        // If this was the current group, clear it
        if (this.currentGroup && this.currentGroup.id === groupId) {
            this.currentGroup = null;
            localStorage.removeItem('currentGroup');
            
            // Clear group data
            this.groupMovies = [];
            this.groupGames = [];
            localStorage.setItem('groupMovies', JSON.stringify(this.groupMovies));
            localStorage.setItem('groupGames', JSON.stringify(this.groupGames));
            
            // Switch to personal section
            this.switchSection('personal');
        }

        this.updateUI();
        this.renderCurrentSection();
    }

    // Sidebar Toggle Methods
    toggleSidebar() {
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.toggle('collapsed');
    }

    collapseSidebar() {
        const sidebar = document.getElementById('sidebar');
        sidebar.classList.add('collapsed');
    }

    // Group Management Methods
    openGroupManagementModal(groupId) {
        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;

        document.getElementById('manageGroupName').value = group.name;
        document.getElementById('manageGroupDescription').value = group.description || '';
        document.getElementById('groupManagementModal').dataset.groupId = groupId;
        document.getElementById('groupManagementModal').classList.add('active');
    }

    closeGroupManagementModal() {
        document.getElementById('groupManagementModal').classList.remove('active');
    }

    updateGroup() {
        const groupId = document.getElementById('groupManagementModal').dataset.groupId;
        const group = this.groups.find(g => g.id === groupId);
        if (!group) return;

        const newName = document.getElementById('manageGroupName').value.trim();
        const newDescription = document.getElementById('manageGroupDescription').value.trim();
        
        if (!newName) return;

        // Update group
        group.name = newName;
        group.description = newDescription;
        
        // Update in groups array
        const groupIndex = this.groups.findIndex(g => g.id === groupId);
        if (groupIndex !== -1) {
            this.groups[groupIndex] = group;
            localStorage.setItem('groups', JSON.stringify(this.groups));
            
            // Update current group if it's the one being edited
            if (this.currentGroup && this.currentGroup.id === groupId) {
                this.currentGroup = group;
                localStorage.setItem('currentGroup', JSON.stringify(this.currentGroup));
            }
        }

        this.closeGroupManagementModal();
        this.updateUI();
        this.renderCurrentSection();
        
        alert('Group updated successfully!');
    }

    // Discovery Modal Methods
    openDiscoveryModal() {
        document.getElementById('discoveryModal').classList.add('active');
        this.loadDiscoveryMovies('trending');
    }

    closeDiscoveryModal() {
        document.getElementById('discoveryModal').classList.remove('active');
    }

    switchDiscoveryCategory(category) {
        // Update active tab
        document.querySelectorAll('.discovery-tab').forEach(tab => {
            tab.classList.remove('active');
        });
        document.querySelector(`[data-category="${category}"]`).classList.add('active');
        
        // Load movies for this category
        this.loadDiscoveryMovies(category);
    }

    async loadDiscoveryMovies(category) {
        const grid = document.getElementById('discoveryGrid');
        const viewMoreBtn = document.getElementById('viewMoreBtn');
        
        // Reset pagination
        this.discoveryPage = 1;
        this.discoveryMovies = [];
        
        grid.innerHTML = '<div class="loading">Loading movies...</div>';
        viewMoreBtn.style.display = 'none';

        try {
            let movies = [];
            
            console.log(`Loading ${category} movies...`);
            
            switch(category) {
                case 'trending':
                    movies = await this.getTrendingMovies();
                    break;
                case 'popular':
                    movies = await this.getPopularMovies();
                    break;
                case 'new-releases':
                    movies = await this.getNewReleases();
                    break;
                case 'top-rated':
                    movies = await this.getTopRatedMovies();
                    break;
            }

            console.log(`Loaded ${movies.length} movies for ${category}`);
            
            // Show first 12 movies
            this.discoveryMovies = movies;
            const initialMovies = movies.slice(0, 12);
            this.displayDiscoveryMovies(initialMovies);
            
            // Show View More button if there are more movies
            if (movies.length > 12) {
                viewMoreBtn.style.display = 'block';
            }
        } catch (error) {
            console.error('Error loading discovery movies:', error);
            grid.innerHTML = '<div class="error">Failed to load movies. Please try again.</div>';
        }
    }

    async getTrendingMovies() {
        try {
            console.log('Fetching trending movies from API...');
            // Fetch multiple pages of trending movies for more content
            const pages = [1, 2, 3, 4, 5]; // Fetch 5 pages = 100 movies
            const allMovies = [];
            
            for (const page of pages) {
                console.log(`Fetching page ${page}...`);
                const response = await fetch(`https://api.themoviedb.org/3/trending/movie/week?api_key=${OMDB_API_KEY}&page=${page}`);
                const data = await response.json();
                console.log(`Page ${page} returned ${data.results.length} movies`);
                allMovies.push(...data.results);
            }
            
            console.log(`Total movies fetched: ${allMovies.length}`);
            return allMovies.slice(0, 100).map(movie => ({
                title: movie.title,
                year: movie.release_date ? movie.release_date.split('-')[0] : 'N/A',
                rating: movie.vote_average.toFixed(1),
                poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : this.getDefaultPoster(movie.title)
            }));
        } catch (error) {
            console.error('Error fetching trending movies:', error);
            console.log('Using fallback trending movies...');
            // Fallback to static list if API fails
            return this.getFallbackTrendingMovies();
        }
    }

    getFallbackTrendingMovies() {
        // Fallback static list if API fails
        return [
            { title: 'Oppenheimer', year: '2023', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg' },
            { title: 'Barbie', year: '2023', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/iuFNMS8U5cb6xfzi51Dbkovj7vM.jpg' },
            { title: 'Spider-Man: Across the Spider-Verse', year: '2023', rating: '8.6', poster: 'https://image.tmdb.org/t/p/w500/8Vt6mWEReuy4Of61Lnj5Xj704m8.jpg' },
            { title: 'Guardians of the Galaxy Vol. 3', year: '2023', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/5YZbUmjbMa3ClvSW1W7mG0PzSyf.jpg' },
            { title: 'Fast X', year: '2023', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/fiVW06jE5zZ1Gj6TzJxjTQFfFM2.jpg' },
            { title: 'The Little Mermaid', year: '2023', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/ym1dQOkCjFcE4pXFCok6XLH1Zym.jpg' },
            { title: 'Wonka', year: '2023', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/qhb1qOilapbafLDKttEijIspESd.jpg' },
            { title: 'Aquaman and the Lost Kingdom', year: '2023', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/8xV47NDujd1jHjNe4ORCgWQ1a2u.jpg' },
            { title: 'Napoleon', year: '2023', rating: '6.4', poster: 'https://image.tmdb.org/t/p/w500/jE5o7i9d6Y6fgI2kjUJHKdlxWRg.jpg' },
            { title: 'The Marvels', year: '2023', rating: '6.0', poster: 'https://image.tmdb.org/t/p/w500/9GBhzXMFjgcZ3FdR9w3bUMMTps5.jpg' },
            { title: 'Wish', year: '2023', rating: '6.0', poster: 'https://image.tmdb.org/t/p/w500/6AbZbj5NUQPPKsj9r7xQaQfE7wE.jpg' },
            { title: 'The Hunger Games: The Ballad of Songbirds & Snakes', year: '2023', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/mBaXZ1RjDKKE4zZfEMOa5mHdOmr.jpg' },
            { title: 'Dune: Part Two', year: '2024', rating: '8.3', poster: 'https://image.tmdb.org/t/p/w500/8g18L5UkfyFk01kLhIZlV7PcEHN.jpg' },
            { title: 'Deadpool & Wolverine', year: '2024', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/fX8rV4jUKFQUY1Lvfclk7MkB7jP.jpg' },
            { title: 'Inside Out 2', year: '2024', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/2vFuG6bWGyBu4F9By6wtf0RdKnu.jpg' },
            { title: 'Gladiator II', year: '2024', rating: '7.5', poster: 'https://image.tmdb.org/t/p/w500/7VHj6xQzw9jPLu2S3kAT3NKi9YT.jpg' },
            { title: 'Top Gun: Maverick', year: '2022', rating: '8.3', poster: 'https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg' },
            { title: 'Avatar: The Way of Water', year: '2022', rating: '7.6', poster: 'https://image.tmdb.org/t/p/w500/t6HIqrRAclMCA60NsSmeqe9RmNV.jpg' },
            { title: 'Black Panther: Wakanda Forever', year: '2022', rating: '6.7', poster: 'https://image.tmdb.org/t/p/w500/sv1xJUazXeYqALzczSZ3O6nkH75.jpg' },
            { title: 'Thor: Love and Thunder', year: '2022', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/pIkRyD18kl4FhoCNQuWxWu5cBLM.jpg' },
            { title: 'Doctor Strange in the Multiverse of Madness', year: '2022', rating: '6.9', poster: 'https://image.tmdb.org/t/p/w500/9Gtg2DzBhmYamXBS1hKAhiwbBKS.jpg' },
            { title: 'Jurassic World Dominion', year: '2022', rating: '5.6', poster: 'https://image.tmdb.org/t/p/w500/kAVRgw7GmgKX8jwIbVeKuaq8UO.jpg' },
            { title: 'Lightyear', year: '2022', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/ox4goZd9B7QeIKl5EWXppw3U7W8.jpg' },
            { title: 'Minions: The Rise of Gru', year: '2022', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/wKiOkZTN9lUUUNZLmtnwubZYONg.jpg' },
            { title: 'Sonic the Hedgehog 2', year: '2022', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/6DrHO1jr3qVrViUO6s6kFiAGM2.jpg' },
            { title: 'The Batman', year: '2022', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/b0PlSFdDwbyK0cf5RxwDpaOJQvQ.jpg' },
            { title: 'Uncharted', year: '2022', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/rJHC1RUORuUhtfNb4Npclx0xnOf.jpg' },
            { title: 'Elvis', year: '2022', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/qBOKWqAFbveO4vJ7TWeO9KzgfN.jpg' },
            { title: 'Nope', year: '2022', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/AcKVlJlNx16q9XW75We7vpjvjH5.jpg' },
            { title: 'Bullet Train', year: '2022', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/tVxDe01Zy3kZqaZRNiXFGDICdZk.jpg' },
            { title: 'The Northman', year: '2022', rating: '7.0', poster: 'https://image.tmdb.org/t/p/w500/zhLKlUaF1SEpO58ppHIAyENkwgw.jpg' },
            { title: 'Everything Everywhere All at Once', year: '2022', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/w3LxiVYdWWRVsEV3OQ5FNhxte4f.jpg' },
            { title: 'The Menu', year: '2022', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/fPtUgMcLIboqlTlPrq0bQpKK8eq.jpg' },
            { title: 'Glass Onion: A Knives Out Mystery', year: '2022', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/vDGr1YdrlfbU9wxTOdpf3zChmv9.jpg' },
            { title: 'Black Adam', year: '2022', rating: '5.1', poster: 'https://image.tmdb.org/t/p/w500/pFlaoHTZeyNkue83PJziIYOTgrG.jpg' },
            { title: 'Smile', year: '2022', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/67M4a2QjdXjvT3Tp7T9p1tvZcSc.jpg' },
            { title: 'Halloween Ends', year: '2022', rating: '5.0', poster: 'https://image.tmdb.org/t/p/w500/3uDwqxeb0kX1icI9FE3tU9Zf8gC.jpg' },
            { title: 'Black Phone', year: '2022', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/p9f7CqJ4M6v3t6o1C1i4vVO5VAm.jpg' },
            { title: 'Prey', year: '2022', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/ujr5pztc1oitbe7ViMUOilFaJ7s.jpg' },
            { title: 'The Woman King', year: '2022', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/438QXt1u3WXb4vXjA8D3HZqhboO.jpg' },
            { title: 'Don\'t Worry Darling', year: '2022', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/5gzzkR7y3hnY8AD1wXjCnVlMba5.jpg' },
            { title: 'Ticket to Paradise', year: '2022', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/62HCnUTziyWcpDaBO2i1DX17ljH.jpg' },
            { title: 'Where the Crawdads Sing', year: '2022', rating: '7.0', poster: 'https://image.tmdb.org/t/p/w500/andDlD8nDdS8v6TzBJ3Df4qy4j1.jpg' },
            { title: 'The Lost City', year: '2022', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/neMZH82Stu91d3iqvLdNQfqy4u1.jpg' },
            { title: 'Fantastic Beasts: The Secrets of Dumbledore', year: '2022', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/jrgifaYeUtTnaH7NF5Drkgjg2MB.jpg' },
            { title: 'Morbius', year: '2022', rating: '5.2', poster: 'https://image.tmdb.org/t/p/w500/6JjfSchsU6daXk2AKX8EEBjO3Fm.jpg' },
            { title: 'Ambulance', year: '2022', rating: '5.5', poster: 'https://image.tmdb.org/t/p/w500/zT5ynZ0UR6HFfWQSRf2UPKd6XLD.jpg' },
            { title: 'The Unbearable Weight of Massive Talent', year: '2022', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/8QkbUXEdWXu7uY9q2i4a3UoARrY.jpg' },
            { title: 'Death on the Nile', year: '2022', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/kVr5zIAFSPRQ57Y1yS9fDgR6qXh.jpg' },
            { title: 'The 355', year: '2022', rating: '5.5', poster: 'https://image.tmdb.org/t/p/w500/rtGDOeG9LzoerkDGZF9dnVeLppL.jpg' },
            { title: 'Moonfall', year: '2022', rating: '5.2', poster: 'https://image.tmdb.org/t/p/w500/odVv1sqVs0KxBXiA8bhI64P8P4w.jpg' },
            { title: 'Jackass Forever', year: '2022', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/ugIdyvtAzvPQXhpycnudJz2t6XM.jpg' },
            { title: 'Scream', year: '2022', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/1m3W6cpgwuIyjtg5nSnPx7yFjXU.jpg' },
            { title: 'The King\'s Man', year: '2022', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/aq4Pwv5Xeuvj6Hjtx7eQFQf4pN5.jpg' },
            { title: 'The Matrix Resurrections', year: '2021', rating: '5.7', poster: 'https://image.tmdb.org/t/p/w500/8c4a8kE7PizaGQQnditMmI1xbRp.jpg' },
            { title: 'Spider-Man: No Way Home', year: '2021', rating: '8.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'No Time to Die', year: '2021', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/iUgygt3fscRoKWCV1d0C7FbM9TR.jpg' },
            { title: 'Dune', year: '2021', rating: '8.0', poster: 'https://image.tmdb.org/t/p/w500/d5NXSklXo0qyIYkgV94XAgMIckC.jpg' },
            { title: 'Shang-Chi and the Legend of the Ten Rings', year: '2021', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1BIoJGKbXjdFDAfUEiA2sl0PEDX.jpg' },
            { title: 'Eternals', year: '2021', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/6AdXwFTRTAzggD2QUTt5B7JFGKL.jpg' },
            { title: 'Black Widow', year: '2021', rating: '6.7', poster: 'https://image.tmdb.org/t/p/w500/qAZ0pzat24kLdO3o8ejmbLxyOac.jpg' },
            { title: 'Free Guy', year: '2021', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/xmbU4JTUm8rsdtn7Y3Fcm30GpeT.jpg' },
            { title: 'Cruella', year: '2021', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/wToO8opxkGwKgSfJ1JK8tGvkG6U.jpg' },
            { title: 'A Quiet Place Part II', year: '2021', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/4q2hz2m8hubgvijz8EzTpUsCYxF.jpg' },
            { title: 'F9', year: '2021', rating: '5.2', poster: 'https://image.tmdb.org/t/p/w500/bOFaAXmWWXC3Rmv4t2SgJMgW76T.jpg' },
            { title: 'Godzilla vs. Kong', year: '2021', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/pgqgaUx1cJb5oIOQQ3ANfhSfvfD.jpg' },
            { title: 'Jungle Cruise', year: '2021', rating: '6.6', poster: 'https://image.tmdb.org/t/p/w500/9dKCd55IuTT5QRs989m9Qlb7d2B.jpg' },
            { title: 'The Suicide Squad', year: '2021', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/kb4s0ML0iVZlG6wALQaPZvwL2Ye.jpg' },
            { title: 'Venom: Let There Be Carnage', year: '2021', rating: '5.9', poster: 'https://image.tmdb.org/t/p/w500/1MJNcPZy46hIy2PoS9oEb9u6gOf.jpg' },
            { title: 'Ghostbusters: Afterlife', year: '2021', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/sg4xJaufDiQl7caFEskBtQXfD4x.jpg' },
            { title: 'The Conjuring: The Devil Made Me Do It', year: '2021', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/xbSuFiJbbBWCkyCCKIMfuDCA4yG.jpg' },
            { title: 'In the Heights', year: '2021', rating: '7.5', poster: 'https://image.tmdb.org/t/p/w500/woTQx9Q4bCMaESynDEIEC4jqgtO.jpg' },
            { title: 'The French Dispatch', year: '2021', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/4wE8Vf6sgkcvOe8JKU7e8tU3UuH.jpg' },
            { title: 'West Side Story', year: '2021', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/3A8ca8WOBacBuj4IuRp6QD6aDbD.jpg' },
            { title: 'The Last Duel', year: '2021', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/4LrL40XecjGLRpX5I2gzMTUt04l.jpg' },
            { title: 'House of Gucci', year: '2021', rating: '6.4', poster: 'https://image.tmdb.org/t/p/w500/vHla3Ej2m53pMlPSeUaIK4X0DAn.jpg' },
            { title: 'Nightmare Alley', year: '2021', rating: '7.0', poster: 'https://image.tmdb.org/t/p/w500/mXLKaKaCJ5nKZvsWrE2BG1k8WZV.jpg' },
            { title: 'Licorice Pizza', year: '2021', rating: '7.0', poster: 'https://image.tmdb.org/t/p/w500/jD98aUKHQZNAmrk0wQQ9wmNQPnP.jpg' },
            { title: 'Belfast', year: '2021', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/y2Ca1neKke2mGPMaHzlCNDVZqsK.jpg' },
            { title: 'King Richard', year: '2021', rating: '7.5', poster: 'https://image.tmdb.org/t/p/w500/4j0fHjmmq5c8O5cH5zJ3Z1vqIUp.jpg' },
            { title: 'CODA', year: '2021', rating: '8.0', poster: 'https://image.tmdb.org/t/p/w500/BzVjmm8l23bPsjioNvnbKsrY8cd.jpg' },
            { title: 'The Power of the Dog', year: '2021', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/7ycp8aLLcfmBclI9ApnIhphj2Y4.jpg' },
            { title: 'Don\'t Look Up', year: '2021', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/3jJxPqtr0Nv1Bf8YG7ynkGg4FZz.jpg' },
            { title: 'The Tragedy of Macbeth', year: '2021', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/9dKCd55IuTT5QRs989m9Qlb7d2B.jpg' },
            { title: 'Spencer', year: '2021', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Green Knight', year: '2021', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/if4hw3Ou5Sav9Em7WWHj66mnywp.jpg' },
            { title: 'The Card Counter', year: '2021', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Many Saints of Newark', year: '2021', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Cry Macho', year: '2021', rating: '5.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Eyes of Tammy Faye', year: '2021', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Respect', year: '2021', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Stillwater', year: '2021', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Last Letter from Your Lover', year: '2021', rating: '6.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Tomorrow War', year: '2021', rating: '6.6', poster: 'https://image.tmdb.org/t/p/w500/34OGjFEbHq0F31nB4aHx8jT2b8y.jpg' },
            { title: 'Red Notice', year: '2021', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/lAXONuqg41NwUMuzMiFvicDET9Y.jpg' },
            { title: 'The Harder They Fall', year: '2021', rating: '6.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Tick, Tick... Boom!', year: '2021', rating: '7.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Mitchells vs. the Machines', year: '2021', rating: '7.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Luca', year: '2021', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Encanto', year: '2021', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Raya and the Last Dragon', year: '2021', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Soul', year: '2020', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Tenet', year: '2020', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Wonder Woman 1984', year: '2020', rating: '5.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Mulan', year: '2020', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The New Mutants', year: '2020', rating: '5.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Bill & Ted Face the Music', year: '2020', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Old Guard', year: '2020', rating: '6.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Enola Holmes', year: '2020', rating: '6.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Trial of the Chicago 7', year: '2020', rating: '7.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Da 5 Bloods', year: '2020', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Midnight Sky', year: '2020', rating: '5.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'News of the World', year: '2020', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Prom', year: '2020', rating: '5.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Ma Rainey\'s Black Bottom', year: '2020', rating: '6.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'One Night in Miami', year: '2020', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The United States vs. Billie Holiday', year: '2021', rating: '6.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Judas and the Black Messiah', year: '2021', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Minari', year: '2021', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Sound of Metal', year: '2020', rating: '7.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Nomadland', year: '2020', rating: '7.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Father', year: '2020', rating: '8.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Promising Young Woman', year: '2020', rating: '7.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Mank', year: '2020', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Trial of the Chicago 7', year: '2020', rating: '7.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Borat Subsequent Moviefilm', year: '2020', rating: '6.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Hamilton', year: '2020', rating: '8.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Palm Springs', year: '2020', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Invisible Man', year: '2020', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Onward', year: '2020', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Sonic the Hedgehog', year: '2020', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Bad Boys for Life', year: '2020', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Birds of Prey', year: '2020', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Call of the Wild', year: '2020', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Dolittle', year: '2020', rating: '5.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Gentlemen', year: '2020', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: '1917', year: '2019', rating: '8.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Joker', year: '2019', rating: '8.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Once Upon a Time in Hollywood', year: '2019', rating: '7.6', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Avengers: Endgame', year: '2019', rating: '8.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Lion King', year: '2019', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Toy Story 4', year: '2019', rating: '7.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Frozen II', year: '2019', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Captain Marvel', year: '2019', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Spider-Man: Far From Home', year: '2019', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Aladdin', year: '2019', rating: '7.0', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'John Wick: Chapter 3 - Parabellum', year: '2019', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Fast & Furious Presents: Hobbs & Shaw', year: '2019', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'It Chapter Two', year: '2019', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Jumanji: The Next Level', year: '2019', rating: '6.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Maleficent: Mistress of Evil', year: '2019', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Terminator: Dark Fate', year: '2019', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Zombieland: Double Tap', year: '2019', rating: '6.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Addams Family', year: '2019', rating: '5.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Gemini Man', year: '2019', rating: '5.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Doctor Sleep', year: '2019', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Charlie\'s Angels', year: '2019', rating: '4.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Good Liar', year: '2019', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Ford v Ferrari', year: '2019', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Knives Out', year: '2019', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Little Women', year: '2019', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Marriage Story', year: '2019', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Irishman', year: '2019', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Jojo Rabbit', year: '2019', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Parasite', year: '2019', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Joker', year: '2019', rating: '8.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: '1917', year: '2019', rating: '8.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Avengers: Endgame', year: '2019', rating: '8.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Lion King', year: '2019', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Toy Story 4', year: '2019', rating: '7.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Frozen II', year: '2019', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Captain Marvel', year: '2019', rating: '6.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Spider-Man: Far From Home', year: '2019', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Aladdin', year: '2019', rating: '7.0', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'John Wick: Chapter 3 - Parabellum', year: '2019', rating: '7.4', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Fast & Furious Presents: Hobbs & Shaw', year: '2019', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'It Chapter Two', year: '2019', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Jumanji: The Next Level', year: '2019', rating: '6.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Maleficent: Mistress of Evil', year: '2019', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Terminator: Dark Fate', year: '2019', rating: '6.2', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Zombieland: Double Tap', year: '2019', rating: '6.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Addams Family', year: '2019', rating: '5.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Gemini Man', year: '2019', rating: '5.7', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Doctor Sleep', year: '2019', rating: '6.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Charlie\'s Angels', year: '2019', rating: '4.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Good Liar', year: '2019', rating: '6.3', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Ford v Ferrari', year: '2019', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Knives Out', year: '2019', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Little Women', year: '2019', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Marriage Story', year: '2019', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'The Irishman', year: '2019', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Jojo Rabbit', year: '2019', rating: '7.9', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' },
            { title: 'Parasite', year: '2019', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/1g0dhYtq4irTY1GPXvft6k4YLjm.jpg' }
        ];
    }

    async getPopularMovies() {
        try {
            console.log('Fetching popular movies from API...');
            // Fetch multiple pages of popular movies for more content
            const pages = [1, 2, 3, 4, 5]; // Fetch 5 pages = 100 movies
            const allMovies = [];
            
            for (const page of pages) {
                console.log(`Fetching popular page ${page}...`);
                const response = await fetch(`https://api.themoviedb.org/3/movie/popular?api_key=${OMDB_API_KEY}&page=${page}`);
                const data = await response.json();
                console.log(`Popular page ${page} returned ${data.results.length} movies`);
                allMovies.push(...data.results);
            }
            
            console.log(`Total popular movies fetched: ${allMovies.length}`);
            return allMovies.slice(0, 100).map(movie => ({
                title: movie.title,
                year: movie.release_date ? movie.release_date.split('-')[0] : 'N/A',
                rating: movie.vote_average.toFixed(1),
                poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : this.getDefaultPoster(movie.title)
            }));
        } catch (error) {
            console.error('Error fetching popular movies:', error);
            console.log('Using fallback popular movies...');
            return this.getFallbackPopularMovies();
        }
    }

    getFallbackPopularMovies() {
        return [
            { title: 'The Dark Knight', year: '2008', rating: '9.0', poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
            { title: 'Inception', year: '2010', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg' },
            { title: 'Pulp Fiction', year: '1994', rating: '8.9', poster: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg' },
            { title: 'The Godfather', year: '1972', rating: '9.2', poster: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg' },
            { title: 'Forrest Gump', year: '1994', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg' },
            { title: 'The Matrix', year: '1999', rating: '8.7', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
            { title: 'Interstellar', year: '2014', rating: '8.6', poster: 'https://image.tmdb.org/t/p/w500/rAiYTfKGqDCRIIqo664sY9XZIvQ.jpg' },
            { title: 'The Lord of the Rings: The Fellowship of the Ring', year: '2001', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg' },
            { title: 'Fight Club', year: '1999', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg' },
            { title: 'Goodfellas', year: '1990', rating: '8.7', poster: 'https://image.tmdb.org/t/p/w500/aKuFiU82f5DK84T6qP87T3F2oW3.jpg' },
            { title: 'The Silence of the Lambs', year: '1991', rating: '8.6', poster: 'https://image.tmdb.org/t/p/w500/uS9m8OBk1A8eM9I042bx8XXpqAq.jpg' },
            { title: 'Se7en', year: '1995', rating: '8.6', poster: 'https://image.tmdb.org/t/p/w500/69Sns8WoET6CfaYlIkHbla4l7nC.jpg' },
            { title: 'The Lion King', year: '1994', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/sKCr78MXSLixwZ7NQxw17j1qfUo.jpg' },
            { title: 'Gladiator', year: '2000', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/ehGpN04mLJIrSnxcZyk0vhHiig6.jpg' },
            { title: 'The Departed', year: '2006', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/nT97ifVT2J1yMQme040HiYUsxUq.jpg' },
            { title: 'The Prestige', year: '2006', rating: '8.5', poster: 'https://image.tmdb.org/t/p/w500/5MXyQfz8xUP3dIFPTubhTsbFY6N.jpg' }
        ];
    }

    async getNewReleases() {
        try {
            // Fetch multiple pages of new releases for more content
            const pages = [1, 2, 3, 4, 5]; // Fetch 5 pages = 100 movies
            const allMovies = [];
            
            for (const page of pages) {
                const response = await fetch(`https://api.themoviedb.org/3/movie/now_playing?api_key=${OMDB_API_KEY}&page=${page}`);
                const data = await response.json();
                allMovies.push(...data.results);
            }
            
            return allMovies.slice(0, 100).map(movie => ({
                title: movie.title,
                year: movie.release_date ? movie.release_date.split('-')[0] : 'N/A',
                rating: movie.vote_average.toFixed(1),
                poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : this.getDefaultPoster(movie.title)
            }));
        } catch (error) {
            console.error('Error fetching new releases:', error);
            return this.getFallbackNewReleases();
        }
    }

    getFallbackNewReleases() {
        return [
            { title: 'Dune: Part Two', year: '2024', rating: '8.3', poster: 'https://image.tmdb.org/t/p/w500/8g18L5UkfyFk01kLhIZlV7PcEHN.jpg' },
            { title: 'Deadpool & Wolverine', year: '2024', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/fX8rV4jUKFQUY1Lvfclk7MkB7jP.jpg' },
            { title: 'Inside Out 2', year: '2024', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/2vFuG6bWGyBu4F9By6wtf0RdKnu.jpg' },
            { title: 'Gladiator II', year: '2024', rating: '7.5', poster: 'https://image.tmdb.org/t/p/w500/7VHj6xQzw9jPLu2S3kAT3NKi9YT.jpg' },
            { title: 'Wonka', year: '2023', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/qhb1qOilapbafLDKttEijIspESd.jpg' },
            { title: 'The Hunger Games: The Ballad of Songbirds & Snakes', year: '2023', rating: '7.2', poster: 'https://image.tmdb.org/t/p/w500/mBaXZ1RjDKKE4zZfEMOa5mHdOmr.jpg' },
            { title: 'Napoleon', year: '2023', rating: '6.4', poster: 'https://image.tmdb.org/t/p/w500/jE5o7i9d6Y6fgI2kjUJHKdlxWRg.jpg' },
            { title: 'Aquaman and the Lost Kingdom', year: '2023', rating: '6.1', poster: 'https://image.tmdb.org/t/p/w500/8xV47NDujd1jHjNe4ORCgWQ1a2u.jpg' },
            { title: 'The Marvels', year: '2023', rating: '6.0', poster: 'https://image.tmdb.org/t/p/w500/9GBhzXMFjgcZ3FdR9w3bUMMTps5.jpg' },
            { title: 'Wish', year: '2023', rating: '6.0', poster: 'https://image.tmdb.org/t/p/w500/6AbZbj5NUQPPKsj9r7xQaQfE7wE.jpg' },
            { title: 'Killers of the Flower Moon', year: '2023', rating: '7.6', poster: 'https://image.tmdb.org/t/p/w500/dB6Krk806zeqd0YNy0xKTxPzqzF.jpg' },
            { title: 'Poor Things', year: '2023', rating: '8.0', poster: 'https://image.tmdb.org/t/p/w500/kCGlIMHnOm8JPXq3rXM6c5wMxcT.jpg' },
            { title: 'The Holdovers', year: '2023', rating: '7.8', poster: 'https://image.tmdb.org/t/p/w500/1M876Kj8Vfz9F4gLhOKz9FziQ3t.jpg' },
            { title: 'Past Lives', year: '2023', rating: '8.1', poster: 'https://image.tmdb.org/t/p/w500/k3waqVXsqv9Z1KINOVuZWUSzrO5.jpg' },
            { title: 'Saltburn', year: '2023', rating: '7.1', poster: 'https://image.tmdb.org/t/p/w500/qjhahNLSZ705B5JP92YMEIGocQJ.jpg' },
            { title: 'The Boy and the Heron', year: '2023', rating: '7.6', poster: 'https://image.tmdb.org/t/p/w500/jDQPkgzerGophKRRn7MKm071vCU.jpg' }
        ];
    }

    async getTopRatedMovies() {
        try {
            // Fetch multiple pages of top-rated movies for more content
            const pages = [1, 2, 3, 4, 5]; // Fetch 5 pages = 100 movies
            const allMovies = [];
            
            for (const page of pages) {
                const response = await fetch(`https://api.themoviedb.org/3/movie/top_rated?api_key=${OMDB_API_KEY}&page=${page}`);
                const data = await response.json();
                allMovies.push(...data.results);
            }
            
            return allMovies.slice(0, 100).map(movie => ({
                title: movie.title,
                year: movie.release_date ? movie.release_date.split('-')[0] : 'N/A',
                rating: movie.vote_average.toFixed(1),
                poster: movie.poster_path ? `https://image.tmdb.org/t/p/w500${movie.poster_path}` : this.getDefaultPoster(movie.title)
            }));
        } catch (error) {
            console.error('Error fetching top-rated movies:', error);
            return this.getFallbackTopRatedMovies();
        }
    }

    getDefaultPoster(title) {
        // Create a colorful gradient poster based on movie title
        const colors = [
            'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
            'linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)',
            'linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)',
            'linear-gradient(135deg, #fa709a 0%, #fee140 100%)',
            'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
            'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)',
            'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)'
        ];
        
        const hash = title.split('').reduce((a, b) => {
            a = ((a << 5) - a) + b.charCodeAt(0);
            return a & a;
        }, 0);
        
        const colorIndex = Math.abs(hash) % colors.length;
        const gradient = colors[colorIndex];
        
        // Create a data URL for a gradient poster
        return `data:image/svg+xml;base64,${btoa(`
            <svg width="300" height="450" xmlns="http://www.w3.org/2000/svg">
                <defs>
                    <linearGradient id="grad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style="stop-color:#667eea;stop-opacity:1" />
                        <stop offset="100%" style="stop-color:#764ba2;stop-opacity:1" />
                    </linearGradient>
                </defs>
                <rect width="100%" height="100%" fill="url(#grad)"/>
                <text x="50%" y="50%" font-family="Arial, sans-serif" font-size="16" font-weight="bold" 
                      text-anchor="middle" dominant-baseline="middle" fill="white" opacity="0.8">
                    ${title.length > 20 ? title.substring(0, 17) + '...' : title}
                </text>
                <text x="50%" y="60%" font-family="Arial, sans-serif" font-size="12" 
                      text-anchor="middle" dominant-baseline="middle" fill="white" opacity="0.6">
                    Movie Poster
                </text>
            </svg>
        `)}`;
    }

    getFallbackTopRatedMovies() {
        return [
            { title: 'The Shawshank Redemption', year: '1994', rating: '9.3', poster: 'https://image.tmdb.org/t/p/w500/q6y0Go1tsGEsmtFryDOJo3dEmqu.jpg' },
            { title: 'The Godfather', year: '1972', rating: '9.2', poster: 'https://image.tmdb.org/t/p/w500/3bhkrj58Vtu7enYsRolD1fZdja1.jpg' },
            { title: 'The Dark Knight', year: '2008', rating: '9.0', poster: 'https://image.tmdb.org/t/p/w500/qJ2tW6WMUDux911r6m7haRef0WH.jpg' },
            { title: '12 Angry Men', year: '1957', rating: '9.0', poster: 'https://image.tmdb.org/t/p/w500/ow3wq89wM8qd5X7hWKxiRfsFf9B.jpg' },
            { title: 'Schindler\'s List', year: '1993', rating: '8.9', poster: 'https://image.tmdb.org/t/p/w500/sF1U4EUQS8YHUYjNl3pMGNIQyr0.jpg' },
            { title: 'The Lord of the Rings: The Return of the King', year: '2003', rating: '8.9', poster: 'https://image.tmdb.org/t/p/w500/rCzpDGLbOoPwLjy3OAm5NUPOTrC.jpg' },
            { title: 'Pulp Fiction', year: '1994', rating: '8.9', poster: 'https://image.tmdb.org/t/p/w500/d5iIlFn5s0ImszYzBPb8JPIfbXD.jpg' },
            { title: 'The Good, the Bad and the Ugly', year: '1966', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/bX2xnavhMYjWDoZp1VM6VnU1xwe.jpg' },
            { title: 'Forrest Gump', year: '1994', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg' },
            { title: 'Fight Club', year: '1999', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg' },
            { title: 'Inception', year: '2010', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/9gk7adHYeDvHkCSEqAvQNLV5Uge.jpg' },
            { title: 'The Lord of the Rings: The Fellowship of the Ring', year: '2001', rating: '8.8', poster: 'https://image.tmdb.org/t/p/w500/6oom5QYQ2yQTMJIbnvbkBL9cHo6.jpg' },
            { title: 'Star Wars: Episode V - The Empire Strikes Back', year: '1980', rating: '8.7', poster: 'https://image.tmdb.org/t/p/w500/2l05cFWJacyIsTpsqSgH0wQXe4V.jpg' },
            { title: 'The Matrix', year: '1999', rating: '8.7', poster: 'https://image.tmdb.org/t/p/w500/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg' },
            { title: 'Goodfellas', year: '1990', rating: '8.7', poster: 'https://image.tmdb.org/t/p/w500/aKuFiU82f5DK84T6qP87T3F2oW3.jpg' },
            { title: 'One Flew Over the Cuckoo\'s Nest', year: '1975', rating: '8.7', poster: 'https://image.tmdb.org/t/p/w500/3jknDxZX2jO8Icz0Kd9O1bwyJfh.jpg' }
        ];
    }

    displayDiscoveryMovies(movies) {
        const grid = document.getElementById('discoveryGrid');
        
        grid.innerHTML = movies.map(movie => `
            <div class="discovery-movie">
                <div class="discovery-movie-poster">
                    <img src="${movie.poster}" alt="${movie.title}" onerror="this.style.display='none'">
                </div>
                <div class="discovery-movie-info">
                    <h4 class="discovery-movie-title">${movie.title}</h4>
                    <div class="discovery-movie-year">${movie.year}</div>
                    <div class="discovery-movie-rating">
                        <i class="fas fa-star"></i>
                        ${movie.rating}/10
                    </div>
                </div>
                <div class="discovery-movie-actions">
                    <button class="discovery-add-btn" onclick="app.addDiscoveryMovie('${movie.title}', ${movie.year}, '${movie.rating}')">
                        <i class="fas fa-plus"></i>
                        Add to List
                    </button>
                    <button class="discovery-favorite-btn" onclick="app.toggleFavorite('${movie.title}')">
                        <i class="fas fa-heart"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    loadMoreMovies() {
        const currentMovies = document.querySelectorAll('.discovery-movie').length;
        const nextMovies = this.discoveryMovies.slice(currentMovies, currentMovies + 12);
        
        if (nextMovies.length > 0) {
            const grid = document.getElementById('discoveryGrid');
            const newMoviesHTML = nextMovies.map(movie => `
                <div class="discovery-movie">
                    <div class="discovery-movie-poster">
                        <img src="${movie.poster}" alt="${movie.title}" onerror="this.style.display='none'">
                    </div>
                    <div class="discovery-movie-info">
                        <h4 class="discovery-movie-title">${movie.title}</h4>
                        <div class="discovery-movie-year">${movie.year}</div>
                        <div class="discovery-movie-rating">
                            <i class="fas fa-star"></i>
                            ${movie.rating}/10
                        </div>
                    </div>
                    <div class="discovery-movie-actions">
                        <button class="discovery-add-btn" onclick="app.addDiscoveryMovie('${movie.title}', ${movie.year}, '${movie.rating}')">
                            <i class="fas fa-plus"></i>
                            Add to List
                        </button>
                        <button class="discovery-favorite-btn" onclick="app.toggleFavorite('${movie.title}')">
                            <i class="fas fa-heart"></i>
                        </button>
                    </div>
                </div>
            `).join('');
            
            grid.insertAdjacentHTML('beforeend', newMoviesHTML);
            
            // Hide View More button if we've shown all movies
            const totalShown = currentMovies + nextMovies.length;
            if (totalShown >= this.discoveryMovies.length) {
                document.getElementById('viewMoreBtn').style.display = 'none';
            }
        }
    }

    addDiscoveryMovie(title, year, rating) {
        // Pre-fill the add movie form with discovery data
        document.getElementById('itemTitle').value = title;
        document.getElementById('itemYear').value = year;
        
        // Close discovery modal and open add modal
        this.closeDiscoveryModal();
        this.openAddModal('movie', 'personal');
        
        // Show success message
        this.showNotification(`Added ${title} to your list!`, 'success');
    }

    toggleFavorite(title) {
        // Toggle favorite status
        const btn = event.target.closest('.discovery-favorite-btn');
        btn.classList.toggle('favorited');
        
        const isFavorited = btn.classList.contains('favorited');
        this.showNotification(
            isFavorited ? `Added ${title} to favorites!` : `Removed ${title} from favorites!`, 
            'info'
        );
    }

    showNotification(message, type = 'info') {
        // Create notification element
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
                <span>${message}</span>
            </div>
        `;
        
        // Add to page
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Remove after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    // Group Movie Favorites
    toggleGroupMovieFavorite(movieId) {
        const movie = this.groupMovies.find(m => m.id === movieId);
        if (!movie) return;

        // Initialize favorites array if it doesn't exist
        if (!movie.favorites) {
            movie.favorites = [];
        }

        const userId = this.currentUser.id;
        const isFavorited = movie.favorites.includes(userId);

        if (isFavorited) {
            // Remove from favorites
            movie.favorites = movie.favorites.filter(id => id !== userId);
            this.showNotification('Removed from favorites', 'info');
        } else {
            // Add to favorites
            movie.favorites.push(userId);
            this.showNotification('Added to favorites!', 'success');
        }

        // Save to localStorage
        localStorage.setItem('groupMovies', JSON.stringify(this.groupMovies));

        // Re-render the current section to update the UI
        this.renderCurrentSection();
    }

    // Enhanced Group Card Creation with Rating Buttons
    async createGroupMovieCard(movie) {
        const posterUrl = await this.getMoviePosterUrl(movie.title, movie.year);
        const rottenTomatoesRating = await this.getRottenTomatoesRating(movie.title, movie.year);
        const isFavorited = movie.favorites && movie.favorites.includes(this.currentUser.id);
        
        return `
            <div class="item-card" onclick="app.showDetails('movie', '${movie.id}')">
                <div class="item-poster">
                    ${posterUrl ? `<img src="${posterUrl}" alt="${movie.title}" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';">
                    <div class="placeholder" style="display: none;">
                        <i class="fas fa-film"></i>
                        <span>${movie.title}</span>
                    </div>` : `
                    <div class="placeholder">
                        <i class="fas fa-film"></i>
                        <span>${movie.title}</span>
                    </div>`}
                    <button class="favorite-btn ${isFavorited ? 'favorited' : ''}" 
                            onclick="event.stopPropagation(); app.toggleGroupMovieFavorite('${movie.id}')"
                            title="${isFavorited ? 'Remove from favorites' : 'Add to favorites'}">
                        <i class="fas fa-star"></i>
                    </button>
                </div>
                <div class="item-info">
                    <h3 class="item-title">${movie.title}</h3>
                    <div class="item-meta">
                        <span class="item-year">${movie.year || 'N/A'}</span>
                        <span class="item-genre">${movie.genre || 'Unknown'}</span>
                    </div>
                    ${rottenTomatoesRating ? `
                        <div class="item-rating">
                            <span class="rating-stars">🍅</span>
                            <span class="rating-text">Rotten Tomatoes: ${rottenTomatoesRating}%</span>
                        </div>
                    ` : ''}
                    <div class="rating-slider-container">
                        <label class="rating-label">Your Rating:</label>
                        <div class="rating-slider">
                            <input type="range" min="1" max="10" value="${movie.userRatings && movie.userRatings[this.currentUser.id] ? movie.userRatings[this.currentUser.id] : 5}" 
                                   class="rating-range" 
                                   id="rating-${movie.id}"
                                   oninput="app.updateRatingDisplay('${movie.id}', this.value)"
                                   onclick="event.stopPropagation()">
                            <div class="rating-value" id="rating-value-${movie.id}">${movie.userRatings && movie.userRatings[this.currentUser.id] ? movie.userRatings[this.currentUser.id] : '5'}/10</div>
                        </div>
                        <button class="rate-btn" onclick="event.stopPropagation(); app.rateItem('movie', '${movie.id}', document.getElementById('rating-${movie.id}').value)">
                            <i class="fas fa-star"></i>
                            Rate
                        </button>
                    </div>
                    ${movie.addedBy ? `
                        <div class="item-user">
                            <div class="user-avatar">${movie.addedBy.username.charAt(0).toUpperCase()}</div>
                            <span>Added by ${movie.addedBy.username}</span>
                        </div>
                    ` : ''}
                    ${movie.notes ? `<div class="item-notes">${movie.notes}</div>` : ''}
                    <div class="item-actions">
                        <button class="btn btn-primary" onclick="event.stopPropagation(); app.editItem('movie', '${movie.id}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-danger" onclick="event.stopPropagation(); app.deleteItem('movie', '${movie.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    </div>
                </div>
            </div>
        `;
    }


    updateRatingDisplay(itemId, value) {
        const ratingValue = document.getElementById(`rating-value-${itemId}`);
        if (ratingValue) {
            ratingValue.textContent = `${value}/10`;
        }
    }

    rateItem(type, itemId, rating) {
        const items = this.currentSection === 'personal' 
            ? (type === 'movie' ? this.personalMovies : this.personalGames)
            : (type === 'movie' ? this.groupMovies : this.groupGames);
        
        const item = items.find(i => i.id === itemId);
        if (!item) return;

        // Initialize userRatings if it doesn't exist
        if (!item.userRatings) {
            item.userRatings = {};
        }

        // Set user's rating
        item.userRatings[this.currentUser.id] = parseInt(rating);

        // Save to localStorage
        if (this.currentSection === 'personal') {
            if (type === 'movie') {
                localStorage.setItem('personalMovies', JSON.stringify(this.personalMovies));
            } else {
                localStorage.setItem('personalGames', JSON.stringify(this.personalGames));
            }
        } else {
            if (type === 'movie') {
                localStorage.setItem('groupMovies', JSON.stringify(this.groupMovies));
            } else {
                localStorage.setItem('groupGames', JSON.stringify(this.groupGames));
            }
        }

        // Update button to show it's been rated
        const rateBtn = document.querySelector(`[onclick*="${itemId}"]`);
        if (rateBtn) {
            rateBtn.classList.add('rated');
            rateBtn.innerHTML = '<i class="fas fa-check"></i> Rated';
        }

        // Show success message
        this.showRatingSuccess(rating);
    }

    showRatingSuccess(rating) {
        // Create a temporary success message
        const successMsg = document.createElement('div');
        successMsg.className = 'rating-success';
        successMsg.innerHTML = `
            <div class="rating-success-content">
                <i class="fas fa-star"></i>
                <span>Rated ${rating}/10!</span>
            </div>
        `;
        
        // Add styles
        successMsg.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: linear-gradient(135deg, #28a745, #20c997);
            color: white;
            padding: 1rem 1.5rem;
            border-radius: 8px;
            box-shadow: 0 4px 15px rgba(40, 167, 69, 0.3);
            z-index: 1000;
            animation: slideInRight 0.3s ease;
        `;
        
        document.body.appendChild(successMsg);
        
        // Remove after 2 seconds
        setTimeout(() => {
            successMsg.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => {
                document.body.removeChild(successMsg);
            }, 300);
        }, 2000);
    }
}

// Initialize the app
const app = new MediaTracker();