// Enhanced Course Player with Google Drive Support
class CoursePlayer {
    constructor() {
        this.courseId = null;
        this.course = null;
        this.currentVideoIndex = 0;
        this.videos = [];
        this.watchedVideos = [];
        this.notes = {};
        this.enrollment = null;
        this.init();
    }

    async init() {
        // Check authentication
        if (!auth.isAuthenticated() || auth.user.role !== 'student') {
            window.location.href = '/';
            return;
        }

        // Get course ID from URL
        const urlParams = new URLSearchParams(window.location.search);
        this.courseId = urlParams.get('id');
        
        if (!this.courseId) {
            this.showError('No course specified');
            return;
        }

        this.initializeUI();
        await this.loadCourse();
    }

    initializeUI() {
        // Set user name
        const userName = document.getElementById('userName');
        if (userName && auth.user) {
            userName.textContent = `${auth.user.firstName} ${auth.user.lastName}`;
        }

        // Logout button
        const logoutBtn = document.getElementById('logoutBtn');
        if (logoutBtn) {
            logoutBtn.addEventListener('click', () => auth.logout());
        }

        // Load saved notes
        this.loadNotes();

        // Enhanced keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
            
            switch(e.key) {
                case 'ArrowLeft':
                    e.preventDefault();
                    this.previousVideo();
                    this.showKeyboardHelp();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.nextVideo();
                    this.showKeyboardHelp();
                    break;
                case ' ':
                    e.preventDefault();
                    this.markVideoComplete();
                    this.showKeyboardHelp();
                    break;
                case 'f':
                case 'F':
                    e.preventDefault();
                    this.toggleFullscreen();
                    break;
                case '?':
                    e.preventDefault();
                    this.toggleKeyboardHelp();
                    break;
                case 'Escape':
                    if (document.fullscreenElement) {
                        document.exitFullscreen();
                    }
                    this.hideKeyboardHelp();
                    break;
            }
        });

        // Fullscreen change listener
        document.addEventListener('fullscreenchange', () => {
            const videoSection = document.querySelector('.video-section');
            const fullscreenBtn = document.getElementById('fullscreenBtn');
            
            if (document.fullscreenElement) {
                videoSection.classList.add('fullscreen-mode');
                if (fullscreenBtn) fullscreenBtn.innerHTML = '⛶ Exit Fullscreen';
            } else {
                videoSection.classList.remove('fullscreen-mode');
                if (fullscreenBtn) fullscreenBtn.innerHTML = '⛶ Fullscreen';
            }
        });
    }

    async loadCourse() {
        try {
            console.log('📚 Loading course:', this.courseId);
            
            // Load course details
            const course = await auth.apiCall(`/courses/${this.courseId}`);
            this.course = course;
            this.videos = course.videoLinks || [];
            
            console.log('✅ Course loaded:', course.title);
            console.log('🎥 Videos found:', this.videos.length);

            // Load user's progress for this course
            await this.loadProgress();

            // Initialize UI
            this.updateCourseHeader();
            this.renderVideoPlaylist();
            
            // Load first video or resume from last watched
            const lastWatchedIndex = this.getLastWatchedVideo();
            this.loadVideo(lastWatchedIndex);

        } catch (error) {
            console.error('❌ Error loading course:', error);
            this.showError('Failed to load course: ' + error.message);
        }
    }

    async loadProgress() {
        try {
            // Get user's enrolled courses
            const response = await auth.apiCall('/users/my-courses');
            const myCourses = response.courses || response || [];
            
            this.enrollment = myCourses.find(course => 
                (course.courseId === this.courseId) || 
                (course.courseId && course.courseId._id === this.courseId)
            );

            if (this.enrollment) {
                console.log('📊 Enrollment found:', this.enrollment);
            }

            // Load watched videos (using localStorage as primary storage)
            const watchedKey = `watched_${this.courseId}_${auth.user.id}`;
            this.watchedVideos = JSON.parse(localStorage.getItem(watchedKey) || '[]');
            
        } catch (error) {
            console.error('⚠️ Error loading progress:', error);
            this.watchedVideos = [];
        }
    }

    updateCourseHeader() {
        if (!this.course) return;

        // Course info
        document.getElementById('courseTitle').textContent = this.course.title;
        document.getElementById('courseDuration').textContent = `📹 ${this.videos.length} videos`;
        document.getElementById('courseCategory').textContent = `📚 ${this.course.category || 'General'}`;
        
        // Enrollment date
        if (this.enrollment && this.enrollment.enrolledAt) {
            const enrollDate = new Date(this.enrollment.enrolledAt).toLocaleDateString();
            document.getElementById('enrollmentDate').textContent = `📅 Enrolled ${enrollDate}`;
        }

        // Progress calculation
        const completedVideos = this.watchedVideos.length;
        const totalVideos = this.videos.length;
        const progressPercent = totalVideos > 0 ? Math.round((completedVideos / totalVideos) * 100) : 0;

        document.getElementById('progressText').textContent = `${progressPercent}% Complete`;
        document.getElementById('progressDetails').textContent = `${completedVideos} of ${totalVideos} videos completed`;
        document.getElementById('overallProgressBar').style.width = `${progressPercent}%`;
    }

    renderVideoPlaylist() {
        const container = document.getElementById('videoPlaylist');
        const countElement = document.getElementById('playlistCount');
        
        if (!this.videos.length) {
            container.innerHTML = '<p style="color: #6b7280; text-align: center; padding: 20px;">No videos available</p>';
            countElement.textContent = '0 videos';
            return;
        }

        countElement.textContent = `${this.videos.length} videos`;

        const videosHtml = this.videos.map((video, index) => {
            const isWatched = this.watchedVideos.includes(index);
            const isActive = index === this.currentVideoIndex;
            
            return `
                <div class="video-item ${isActive ? 'active' : ''} ${isWatched ? 'completed' : ''}" 
                     onclick="coursePlayer.loadVideo(${index})"
                     data-video-index="${index}">
                    <div class="video-thumbnail">${isWatched ? '' : index + 1}</div>
                    <div class="video-details">
                        <h4 class="video-item-title" title="${video.title}">${video.title}</h4>
                        <p class="video-item-duration">${video.duration || 'Duration varies'}</p>
                    </div>
                </div>
            `;
        }).join('');

        container.innerHTML = videosHtml;
    }

    loadVideo(index) {
        if (index < 0 || index >= this.videos.length) return;

        this.currentVideoIndex = index;
        const video = this.videos[index];

        console.log('🎬 Loading video:', video.title);

        // Update current video info
        document.getElementById('currentVideoTitle').textContent = video.title;
        document.getElementById('currentVideoMeta').textContent = 
            `Video ${index + 1} of ${this.videos.length} • ${video.duration || 'Duration varies'}`;

        // Update video counter
        document.getElementById('videoCounter').textContent = `${index + 1} / ${this.videos.length}`;

        // Load video player
        this.loadVideoPlayer(video.url);

        // Update mark complete button
        const markCompleteBtn = document.getElementById('markCompleteBtn');
        const isWatched = this.watchedVideos.includes(index);
        
        if (isWatched) {
            markCompleteBtn.innerHTML = '✓ Completed';
            markCompleteBtn.style.background = '#10b981';
            markCompleteBtn.disabled = false;
        } else {
            markCompleteBtn.innerHTML = '✓ Mark Complete';
            markCompleteBtn.style.background = '#3b82f6';
            markCompleteBtn.disabled = false;
        }

        // Update navigation buttons with enhanced styling
        const prevBtn = document.getElementById('prevBtn');
        const nextBtn = document.getElementById('nextBtn');
        
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === this.videos.length - 1;
        
        // Visual feedback for disabled buttons
        if (prevBtn.disabled) {
            prevBtn.style.opacity = '0.5';
            prevBtn.style.cursor = 'not-allowed';
        } else {
            prevBtn.style.opacity = '1';
            prevBtn.style.cursor = 'pointer';
        }
        
        if (nextBtn.disabled) {
            nextBtn.style.opacity = '0.5';
            nextBtn.style.cursor = 'not-allowed';
        } else {
            nextBtn.style.opacity = '1';
            nextBtn.style.cursor = 'pointer';
        }

        // Re-render playlist to update active state
        this.renderVideoPlaylist();

        // Load notes for this video
        this.loadVideoNotes(index);

        // Save last watched video
        localStorage.setItem(`lastVideo_${this.courseId}_${auth.user.id}`, index.toString());
    }

    loadVideoPlayer(url) {
        const playerWrapper = document.getElementById('videoPlayerWrapper');
        
        if (!url) {
            playerWrapper.innerHTML = `
                <div class="video-placeholder">
                    <h3>📹 No Video URL Available</h3>
                    <p>This video doesn't have a valid URL</p>
                </div>
            `;
            return;
        }

        console.log('🎥 Loading video URL:', url);

        // Detect video platform and handle accordingly
        const videoType = this.detectVideoType(url);
        
        switch (videoType) {
            case 'google-drive':
                this.loadGoogleDriveVideo(url);
                break;
            case 'youtube':
                this.loadEmbeddedVideo(this.getYouTubeEmbedUrl(url));
                break;
            case 'vimeo':
                this.loadEmbeddedVideo(this.getVimeoEmbedUrl(url));
                break;
            default:
                this.loadDirectLinkVideo(url);
                break;
        }
    }

    detectVideoType(url) {
        if (url.includes('drive.google.com') || url.includes('docs.google.com')) {
            return 'google-drive';
        } else if (url.includes('youtube.com') || url.includes('youtu.be')) {
            return 'youtube';
        } else if (url.includes('vimeo.com')) {
            return 'vimeo';
        } else if (url.match(/\.(mp4|webm|ogg|mov)$/i)) {
            return 'direct-video';
        } else {
            return 'external-link';
        }
    }

    loadGoogleDriveVideo(url) {
        const playerWrapper = document.getElementById('videoPlayerWrapper');
        const currentVideo = this.videos[this.currentVideoIndex];
        
        // Extract file ID from Google Drive URL
        let fileId = null;
        
        // Handle different Google Drive URL formats
        if (url.includes('/file/d/')) {
            fileId = url.split('/file/d/')[1].split('/')[0];
        } else if (url.includes('id=')) {
            fileId = url.split('id=')[1].split('&')[0];
        } else if (url.includes('/d/')) {
            fileId = url.split('/d/')[1].split('/')[0];
        }

        if (fileId) {
            // Try multiple embedding approaches
            const embedUrl = `https://drive.google.com/file/d/${fileId}/preview`;
            const directUrl = `https://drive.google.com/uc?export=download&id=${fileId}`;
            
            playerWrapper.innerHTML = `
                <div class="google-drive-video-container" style="position: relative; height: 450px;">
                    <iframe 
                        id="gdriveIframe"
                        class="video-iframe" 
                        src="${embedUrl}"
                        allow="autoplay; fullscreen"
                        allowfullscreen
                        style="border: none; width: 100%; height: 100%;">
                    </iframe>
                    <div id="gdriveError" class="video-placeholder" style="display: none; position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: #000;">
                        <div style="color: white; text-align: center; padding: 60px 20px;">
                            <div style="font-size: 4rem; margin-bottom: 16px;">🎥</div>
                            <h3>${currentVideo.title}</h3>
                            <p>This Google Drive video needs to be opened in a new tab</p>
                            <div style="display: flex; gap: 12px; justify-content: center; margin-top: 20px; flex-wrap: wrap;">
                                <a href="${url}" target="_blank" class="open-video-btn">
                                    📂 Open in Google Drive
                                </a>
                                <a href="${embedUrl}" target="_blank" class="open-video-btn" style="background: #059669;">
                                    🎬 Preview Mode
                                </a>
                            </div>
                            <div style="margin-top: 20px; font-size: 0.875rem; opacity: 0.8;">
                                <p>💡 Tip: After watching, come back and mark this video as complete</p>
                                <p>🔒 Some videos may require permission to view</p>
                            </div>
                        </div>
                    </div>
                </div>
            `;
            
            // Enhanced error detection and fallback
            setTimeout(() => {
                const iframe = document.getElementById('gdriveIframe');
                const errorDiv = document.getElementById('gdriveError');
                
                if (iframe && errorDiv) {
                    let fallbackTriggered = false;
                    
                    // Multiple ways to detect iframe loading issues
                    iframe.onerror = () => {
                        if (!fallbackTriggered) {
                            fallbackTriggered = true;
                            iframe.style.display = 'none';
                            errorDiv.style.display = 'flex';
                            errorDiv.style.alignItems = 'center';
                            errorDiv.style.justifyContent = 'center';
                        }
                    };
                    
                    // Check if iframe content loaded after delay
                    setTimeout(() => {
                        try {
                            if (!fallbackTriggered && iframe.contentDocument === null) {
                                // Cross-origin is expected for Google Drive, so this is normal
                                console.log('✅ Google Drive video embedded (cross-origin restrictions normal)');
                            }
                        } catch (e) {
                            // Cross-origin error is actually a good sign for Google Drive
                            console.log('✅ Google Drive video loaded with expected cross-origin behavior');
                        }
                    }, 2000);
                    
                    // Additional fallback check after longer delay
                    setTimeout(() => {
                        if (!fallbackTriggered && iframe.offsetHeight < 100) {
                            fallbackTriggered = true;
                            iframe.style.display = 'none';
                            errorDiv.style.display = 'flex';
                            errorDiv.style.alignItems = 'center';
                            errorDiv.style.justifyContent = 'center';
                            console.log('⚠️ Google Drive iframe appears too small, showing fallback');
                        }
                    }, 5000);
                }
            }, 100);
        } else {
            this.loadDirectLinkVideo(url);
        }
    }

    loadEmbeddedVideo(embedUrl) {
        const playerWrapper = document.getElementById('videoPlayerWrapper');
        
        playerWrapper.innerHTML = `
            <iframe 
                class="video-iframe" 
                src="${embedUrl}" 
                allow="autoplay; encrypted-media; picture-in-picture" 
                allowfullscreen>
            </iframe>
        `;
    }

    loadDirectLinkVideo(url) {
        const playerWrapper = document.getElementById('videoPlayerWrapper');
        const currentVideo = this.videos[this.currentVideoIndex];
        
        playerWrapper.innerHTML = `
            <div class="video-placeholder">
                <div style="font-size: 4rem; margin-bottom: 16px;">🎥</div>
                <h3>${currentVideo.title}</h3>
                <p>Click the button below to watch this video</p>
                <a href="${url}" target="_blank" class="open-video-btn">
                    🔗 Open Video
                </a>
                <div style="margin-top: 20px; font-size: 0.875rem; opacity: 0.8;">
                    <p>💡 Tip: After watching, come back and mark this video as complete</p>
                </div>
            </div>
        `;
    }

    getYouTubeEmbedUrl(url) {
        // Convert YouTube URL to embeddable format
        if (url.includes('youtube.com/watch?v=')) {
            const videoId = url.split('v=')[1].split('&')[0];
            return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
        }
        
        if (url.includes('youtu.be/')) {
            const videoId = url.split('youtu.be/')[1].split('?')[0];
            return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1`;
        }

        return url;
    }

    getVimeoEmbedUrl(url) {
        // Convert Vimeo URL to embeddable format
        if (url.includes('vimeo.com/')) {
            const videoId = url.split('vimeo.com/')[1].split('?')[0];
            return `https://player.vimeo.com/video/${videoId}`;
        }

        return url;
    }

    async markVideoComplete() {
        const index = this.currentVideoIndex;
        const video = this.videos[index];
        const markCompleteBtn = document.getElementById('markCompleteBtn');
        
        if (this.watchedVideos.includes(index)) {
            // Allow un-marking completion
            this.watchedVideos = this.watchedVideos.filter(i => i !== index);
            markCompleteBtn.innerHTML = '✓ Mark Complete';
            markCompleteBtn.style.background = '#3b82f6';
            this.showNotification(`"${video.title}" marked as incomplete`, 'info');
        } else {
            // Mark as complete
            this.watchedVideos.push(index);
            markCompleteBtn.innerHTML = '✓ Completed';
            markCompleteBtn.style.background = '#10b981';
            this.showNotification(`"${video.title}" completed! 🎉`, 'success');
            
            // Auto-advance to next video after 2 seconds
            setTimeout(() => {
                if (index < this.videos.length - 1) {
                    this.nextVideo();
                }
            }, 2000);
        }

        try {
            // Save to localStorage
            const watchedKey = `watched_${this.courseId}_${auth.user.id}`;
            localStorage.setItem(watchedKey, JSON.stringify(this.watchedVideos));

            // Track on backend
            await auth.apiCall(`/courses/${this.courseId}/watch/${index}`, { method: 'POST' });
            console.log('✅ Video progress synced with server');

        } catch (error) {
            console.warn('⚠️ Failed to sync with server:', error.message);
        }

        // Update UI
        this.updateCourseHeader();
        this.renderVideoPlaylist();
    }

    nextVideo() {
        if (this.currentVideoIndex < this.videos.length - 1) {
            this.loadVideo(this.currentVideoIndex + 1);
        } else {
            this.showNotification('🎓 Course completed! Great job!', 'success');
        }
    }

    previousVideo() {
        if (this.currentVideoIndex > 0) {
            this.loadVideo(this.currentVideoIndex - 1);
        } else {
            this.showNotification('📍 You\'re at the first video', 'info');
        }
    }

    toggleFullscreen() {
        const videoSection = document.querySelector('.video-section');
        
        if (!document.fullscreenElement) {
            videoSection.requestFullscreen().then(() => {
                videoSection.classList.add('fullscreen-mode');
                document.getElementById('fullscreenBtn').innerHTML = '⛶ Exit Fullscreen';
                this.showNotification('🔍 Entered fullscreen mode. Press ESC to exit', 'info');
            }).catch(err => {
                console.error('Error entering fullscreen:', err);
                this.showNotification('❌ Fullscreen not supported on this device', 'error');
            });
        } else {
            document.exitFullscreen().then(() => {
                videoSection.classList.remove('fullscreen-mode');
                document.getElementById('fullscreenBtn').innerHTML = '⛶ Fullscreen';
            });
        }
    }

    getLastWatchedVideo() {
        const lastVideoKey = `lastVideo_${this.courseId}_${auth.user.id}`;
        const lastVideo = localStorage.getItem(lastVideoKey);
        return lastVideo ? parseInt(lastVideo) : 0;
    }

    // Notes functionality
    loadNotes() {
        const notesKey = `notes_${this.courseId}_${auth.user.id}`;
        this.notes = JSON.parse(localStorage.getItem(notesKey) || '{}');
    }

    loadVideoNotes(videoIndex) {
        const textarea = document.getElementById('notesTextarea');
        textarea.value = this.notes[videoIndex] || '';
    }

    saveNotes() {
        const textarea = document.getElementById('notesTextarea');
        const videoIndex = this.currentVideoIndex;
        
        this.notes[videoIndex] = textarea.value;
        
        const notesKey = `notes_${this.courseId}_${auth.user.id}`;
        localStorage.setItem(notesKey, JSON.stringify(this.notes));
        
        console.log('💾 Notes saved for video', videoIndex);
    }

    clearNotes() {
        if (confirm('Clear notes for this video?')) {
            const textarea = document.getElementById('notesTextarea');
            textarea.value = '';
            delete this.notes[this.currentVideoIndex];
            
            const notesKey = `notes_${this.courseId}_${auth.user.id}`;
            localStorage.setItem(notesKey, JSON.stringify(this.notes));
            
            this.showNotification('Notes cleared', 'info');
        }
    }

    showNotification(message, type = 'info') {
        // Create notification element if it doesn't exist
        let notification = document.getElementById('notification');
        if (!notification) {
            notification = document.createElement('div');
            notification.id = 'notification';
            notification.style.cssText = `
                position: fixed;
                top: 80px;
                right: 20px;
                padding: 16px 20px;
                border-radius: 12px;
                color: white;
                font-weight: 500;
                z-index: 1000;
                max-width: 400px;
                opacity: 0;
                transform: translateX(100px);
                transition: all 0.3s ease;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
                backdrop-filter: blur(10px);
            `;
            document.body.appendChild(notification);
        }

        const colors = {
            success: 'linear-gradient(135deg, #10b981, #047857)',
            error: 'linear-gradient(135deg, #ef4444, #dc2626)',
            info: 'linear-gradient(135deg, #3b82f6, #1e40af)',
            warning: 'linear-gradient(135deg, #f59e0b, #d97706)'
        };
        
        notification.style.background = colors[type] || colors.info;
        notification.textContent = message;
        
        // Show notification with slide-in animation
        setTimeout(() => {
            notification.style.opacity = '1';
            notification.style.transform = 'translateX(0)';
        }, 100);
        
        // Hide after 4 seconds
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100px)';
        }, 4000);
    }

    showError(message) {
        const playerWrapper = document.getElementById('videoPlayerWrapper');
        playerWrapper.innerHTML = `
            <div class="video-placeholder">
                <div style="font-size: 4rem; margin-bottom: 16px; color: #ef4444;">⚠️</div>
                <h3>Error Loading Course</h3>
                <p>${message}</p>
                <a href="student-dashboard.html" class="open-video-btn" style="margin-top: 20px;">
                    ← Back to Dashboard
                </a>
            </div>
        `;

        // Also update course title
        document.getElementById('courseTitle').textContent = 'Error Loading Course';
    }

    showKeyboardHelp() {
        const help = document.getElementById('keyboardHelp');
        if (help) {
            help.classList.add('show');
            
            clearTimeout(this.helpTimeout);
            this.helpTimeout = setTimeout(() => {
                help.classList.remove('show');
            }, 3000);
        }
    }

    hideKeyboardHelp() {
        const help = document.getElementById('keyboardHelp');
        if (help) {
            help.classList.remove('show');
            clearTimeout(this.helpTimeout);
        }
    }

    toggleKeyboardHelp() {
        const help = document.getElementById('keyboardHelp');
        
        if (help && help.classList.contains('show')) {
            this.hideKeyboardHelp();
        } else if (help) {
            help.classList.add('show');
        }
    }
}

// Global instance
let coursePlayer;

// Initialize when DOM loads
document.addEventListener('DOMContentLoaded', () => {
    coursePlayer = new CoursePlayer();
});