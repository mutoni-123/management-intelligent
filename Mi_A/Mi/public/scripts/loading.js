// Create particles
const particlesContainer = document.getElementById('particles');
const particleCount = 20;
        
for (let i = 0; i < particleCount; i++) {
    const particle = document.createElement('div');
    particle.classList.add('particle');
    
    // Random size between 5px and 15px
    const size = Math.random() * 10 + 5;
    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    
    // Random position
    particle.style.left = `${Math.random() * 100}%`;
    particle.style.top = `${Math.random() * 100}%`;
    
    // Random animation duration
    particle.style.animationDuration = `${Math.random() * 10 + 10}s`;
    particle.style.animationDelay = `${Math.random() * 5}s`;
    
    particlesContainer.appendChild(particle);
}

// Check connection and handle redirection
function checkConnectionAndRedirect() {
    const offlineMessage = document.querySelector('.offline-message');
    const offlineIcon = document.querySelector('.offline-icon');
    const onlineIcon = document.querySelector('.online-icon');
    
    if (!navigator.onLine) {
        offlineMessage.style.display = 'block';
        offlineIcon.style.display = 'flex';
        onlineIcon.style.display = 'none';
        return false;
    }
    
    offlineMessage.style.display = 'none';
    offlineIcon.style.display = 'none';
    onlineIcon.style.display = 'flex';
    return true;
}

// Initial check
checkConnectionAndRedirect();

// Set timeout for redirection if online
setTimeout(() => {
    if (checkConnectionAndRedirect()) {
        window.location.href = "pages/index.html";
    }
}, 3000);

// Listen for connection changes
window.addEventListener('online', () => {
    if (checkConnectionAndRedirect()) {
        setTimeout(() => {
            window.location.href = "pages/index.html";
        }, 1000);
    }
});

window.addEventListener('offline', () => {
    checkConnectionAndRedirect();
});